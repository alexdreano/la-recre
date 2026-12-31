//! Les huit gardiens : chacun avance avec `tick` et donne ses `corps`, les volumes que le ballon touche. `betes.rs` dessine exactement ces volumes : ce qui paraît passer passe, ce qui paraît touché l'est.
use crate::ballon::*; use libm::{atan2, cos, exp, hypot, sin, sqrt}; use std::f64::consts::PI;
pub const CANARDS: usize = 0; pub const PARESSEUX: usize = 1; pub const TAUPE: usize = 2; pub const HERISSON: usize = 3; pub const GIRAFE: usize = 4; pub const CRABE: usize = 5; pub const PELICAN: usize = 6; pub const PIEUVRE: usize = 7;
pub const NOMS: [&str; 8] = ["canards", "paresseux", "taupe", "herisson", "girafe", "crabe", "pelican", "pieuvre"]; pub const TROUS: [f64; 5] = [-2.12, -1.06, 0., 1.06, 2.12];
fn vers(a: f64, b: f64, m: f64) -> f64 { a + borne(b - a, -m, m) } fn ou1(v: f64) -> f64 { if v == 0. { 1. } else { v } }
#[derive(Clone, Copy, Default, Debug)] pub struct Canard { pub x: f64, pub y: f64, pub vy: f64, pub h: f64, pub r: f64, pub dx: f64, pub dir: f64, saut: bool }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Terrier { Haut, Rentre, Sous, Tremble }
#[derive(Clone, Copy, Default, Debug)] pub struct Bras { pub a: f64, pub x: f64, pub y: f64 }
/// l'état d'un gardien, copiable : le ralenti le remet tel quel. Chaque espèce n'emploie que ses champs
#[derive(Clone, Debug)] pub struct Gardien { pub nom: usize, pub n: f64, g: Alea, pub t: f64, pub touche: f64, vit: f64, reac: f64, lit: f64, flou: f64, er: Option<[f64; 2]>, presse: f64,
    pub x: f64, pub y: f64, pub vx: f64, pub vy: f64, pub h: f64, pub a: f64, pub ph: f64, att: f64, but: f64, pub va: f64, pub dir: f64, saut: bool, pub vol: bool,
    pub tour: bool, k: u32, pub l: [Canard; 5], pub chute: f64, cx: f64, pub pen: f64, // canards
    pub dodo: bool, pub bras: [f64; 2], // paresseux
    pub i: usize, pub vers: usize, pub et: Terrier, pub main: [f64; 2], // taupe
    pub rot: f64, pub boule: f64, pub pied: [f64; 2], pub p: [[f64; 2]; 2], pub aile: f64, pub bec: f64, pub gobe: f64, pub b: [Bras; 8], pris: [usize; 2], fig: usize }
const AUCUN: usize = 99;
impl Gardien {
    pub fn nouveau(nom: usize, n: f64, graine: u64) -> Gardien {
        let mut s = Gardien { nom, n, g: Alea::graine(graine), t: 0., touche: 0., vit: 1. + 0.085 * n / (1. + n * 0.055), reac: mel(0.36, 0.17, 1. - exp(-n * 0.1)), lit: 1. - exp(-n * 0.08), flou: mel(1., 0.45, 1. - exp(-n * 0.1)), er: None, presse: 1., x: 0., y: 0., vx: 0., vy: 0., h: 0., a: 0., ph: 0., att: 0., but: 0., va: 0., dir: 1., saut: false, vol: false, tour: false, k: 0, l: [Canard::default(); 5], chute: 0., cx: 0., pen: 0., dodo: false, bras: [0.; 2], i: 2, vers: 2, et: Terrier::Haut, main: [0.; 2], rot: 0., boule: 0., pied: [-0.44, 0.44], p: [[-0.75, 0.85], [0.75, 0.85]], aile: 0., bec: 0., gobe: 0., b: [Bras::default(); 8], pris: [AUCUN; 2], fig: 0 };
        for _ in 0..5 { s.g.un(); } s.t = s.g.un() * 40.;
        match nom { CANARDS => { for (i, c) in s.l.iter_mut().enumerate() { *c = Canard { h: if i > 0 { 0.38 } else { 0.78 }, r: if i > 0 { 0.2 } else { 0.32 }, dir: 1., ..Default::default() }; } s.ph = s.g.entre(0., 6.); } PARESSEUX => { s.but = 1.; s.bras = [-0.78, 0.3]; s.att = 1.; } TAUPE => { s.h = 1.; s.att = 1.; } HERISSON | PELICAN => s.ph = s.g.entre(0., 6.), GIRAFE => { s.a = 0.5; s.ph = s.g.entre(0., 6.); s.att = 1.; } PIEUVRE => for (i, q) in s.b.iter_mut().enumerate() { q.a = mel(-1.95, 1.95, i as f64 / 7.); q.x = sin(q.a) * 1.3; q.y = 0.7 + cos(q.a) * 1.1; }, _ => {} } if nom == PELICAN { s.y = 1.2; }
        s.neuf(); s
    }
    /// au repos, pour tirer à son tour
    pub fn tireur(nom: usize) -> Gardien { let mut s = Gardien::nouveau(nom, 0., 7); s.t = 0.; s.x = 0.; if nom == CANARDS { s.tour = false; s.pen = 0.; } s }
    pub fn neuf(&mut self) {
        let s = self; match s.nom {
            CANARDS => { s.tour = s.k % 2 == 1; s.k += 1; s.chute = 0.; for c in &mut s.l { c.y = 0.; c.vy = 0.; c.saut = false; c.dx = 0.; } s.cx = 0.; s.pen = 0.; }
            PARESSEUX => { s.but = s.g.entre(-1.55, 1.55); s.att = s.g.entre(0.6, 1.8); s.dodo = false; s.presse = s.g.entre(0., 1.5); }
            TAUPE => { s.saut = false; s.vy = 0.; s.att = s.g.entre(0.5, 1.); if s.et != Terrier::Haut { s.att = 0.3; } }
            HERISSON => { s.y = 0.; s.vx = 0.; s.vy = 0.; s.vol = false; s.att = s.g.entre(0.4, 1.2); s.dir = s.g.cote(); }
            GIRAFE => s.att = s.g.entre(0.4, 1.4), CRABE => { s.dir = s.g.cote(); s.att = s.g.entre(0.5, 1.4); s.y = 0.; s.vy = 0.; }
            PELICAN => { s.gobe = 0.; s.att = 0.; } _ => { s.pris = [AUCUN; 2]; s.fig = s.g.parmi(3); }
        } s.touche = 0.;
    }
    /// ce que le gardien croit voir : rien avant sa réaction, puis une prévision un peu fausse, qui s'affine quand le ballon approche
    fn voit(&mut self, b: Option<&Ballon>) -> Option<Vue> { let Some(b) = b else { self.er = None; return None }; if b.but || b.t < self.reac * self.presse { return None; } let mut v = prevoir(b, 0.35, self.lit)?; if self.er.is_none() { let x = self.g.entre(-1.5, 1.5) * self.flou; self.er = Some([x, self.g.entre(-0.9, 0.9) * self.flou]); } let e = self.er.unwrap(); let k = v.t.min(0.8); v.x += e[0] * k; v.y = (v.y + e[1] * k).max(0.15); Some(v) }
    pub fn tick(&mut self, dt: f64, b: Option<&Ballon>) {
        self.t += dt; if self.touche > 0. { self.touche += dt; } let v = self.voit(b); let s = self; let vi = s.vit; let t = s.t; let libre = b.is_none();
        match s.nom {
            // la famille canard se promène en file, ou s'empile en tour
            CANARDS => { s.ph += dt * 0.95 * vi * if v.is_some() { 0.5 } else { 1. }; for i in 0..5 { let mut c = s.l[i]; let fi = i as f64;
                if !s.tour { let u = s.ph - fi * 0.34; let x = 2.15 * sin(u); c.dir = ou1(signe(cos(u))); if let Some(v) = v { let d = v.x - (x + c.dx); if d.abs() < 1.15 { c.dx += borne(d, -1., 1.) * (dt * 60. * 0.02 * 1.9 * vi).min(1.); } if !c.saut && d.abs() < 0.75 && v.t < 0.34 && v.y > c.h * 0.8 { c.saut = true; c.vy = sqrt(2. * 9.8 * (v.y - c.h * 0.55).max(0.05)).min(if i > 0 { 3.7 } else { 5.1 }); } } c.x = borne(x + c.dx, -L + c.r, L - c.r); c.vy -= 9.8 * dt; c.y = (c.y + c.vy * dt).max(0.); if c.y == 0. { c.vy = c.vy.max(0.); } }
                else { if i == 0 { let but = v.map_or(1.5 * sin(s.ph * 0.8), |v| v.x); s.cx = vers(s.cx, but, dt * if v.is_some() { 1.9 } else { 1.5 } * vi); s.pen += ((0.42 * sin(s.ph * 1.9) + v.map_or(0., |v| borne(v.x - s.cx, -0.5, 0.5) * 0.7)) - s.pen) * (dt * 5.).min(1.); c.x = s.cx; c.y = 0.; } else { let h = 0.66 + (fi - 1.) * 0.37; let u = h / 2.; c.x = s.cx + s.pen * u * u * 1.15; c.y = h; } c.dir = if cos(s.ph * 0.8) > 0. { 1. } else { -1. }; if s.chute > 0. && i > 0 { c.y = (c.y - s.chute * s.chute * 5.).max(0.); c.x += if i % 2 == 1 { 1. } else { -1. } * s.chute * 0.5; } } s.l[i] = c; } if s.chute > 0. { s.chute = (s.chute + dt).min(1.); } }
            // le paresseux, suspendu à la barre, glisse et se balance sans jamais se presser
            PARESSEUX => { if v.is_some() { s.dodo = false; } else if libre { s.att -= dt; if s.att < 0. { if s.dodo { s.dodo = false; s.but = s.g.entre(-1.6, 1.6); s.att = s.g.entre(1.6, 3.); } else { s.dodo = true; s.att = s.g.entre(1., 1.8) / vi; } } }
                let but = v.map_or(s.but, |v| borne(v.x, -1.7, 1.7)); if !s.dodo { s.x = vers(s.x, but, dt * if v.is_some() { 1.05 } else { 0.62 } * vi); } let av = v.map_or(0.1 * sin(if libre { t * 0.9 } else { 0. }), |v| borne((v.x - s.x) * 0.5, -0.55, 0.55)); s.a = vers(s.a, av, dt * 0.8 * vi);
                let (cx, cy) = (s.x + sin(s.a) * 1.1, H + 0.02 - cos(s.a) * 1.1); let d = v.map_or([(if s.x > 0.15 { -0.78 } else if s.x < -0.15 { 0.78 } else { signe(s.bras[0]) * 0.78 }) + 0.1 * sin(t * 0.5), 0.3 + 0.22 * sin(t * 1.1)], |v| [v.x - cx, v.y - cy]); let l = ou1(hypot(d[0], d[1])); let k = l.min(1.26) / l; let vb = if v.is_some_and(|v| v.y < 0.7) { 3.1 } else { 2.6 }; for i in 0..2 { s.bras[i] = vers(s.bras[i], d[i] * k, dt * vb * vi); } }
            // la taupe a cinq trous. La terre tremble là où elle va sortir
            TAUPE => { let x = TROUS; s.att -= dt; if let Some(v) = v.filter(|_| !s.vol) { let mut m = 0; for i in 0..5 { if (x[i] - v.x).abs() < (x[m] - v.x).abs() { m = i; } } if m != s.vers && (v.x - x[s.vers]).abs() > 0.78 && v.t > 0.12 { s.vers = m; if s.et == Terrier::Haut { s.et = Terrier::Rentre; } } }
                match s.et { Terrier::Haut => { s.h = (s.h + dt * 6.5 * vi).min(1.); if libre && s.att < 0. { let k = loop { let k = s.g.parmi(5); if k != s.i { break k; } }; s.vers = k; s.et = Terrier::Rentre; } } Terrier::Rentre => { s.h -= dt * 6. * vi; if s.h <= 0. { s.h = 0.; s.et = Terrier::Sous; } } Terrier::Sous => { s.x = vers(s.x, x[s.vers], dt * if libre { 3. } else { 5.6 } * vi); if (s.x - x[s.vers]).abs() < 1e-12 { s.x = x[s.vers]; s.et = Terrier::Tremble; s.att = if libre { 0.42 / vi } else { 0.02 }; } } Terrier::Tremble => if s.att < 0. { s.i = s.vers; s.et = Terrier::Haut; s.att = s.g.entre(0.9, 1.7) / vi; } }
                if let Some(v) = v.filter(|_| s.et == Terrier::Haut && s.h > 0.7) { if !s.saut && v.y > 1.05 && (v.x - s.x).abs() < 0.75 && v.t < 0.3 { s.saut = true; s.vy = sqrt(19.6 * (v.y - 0.85).max(0.05)).min(4.5); } s.main[0] = vers(s.main[0], borne(v.x - s.x, -0.85, 0.85), dt * 4. * vi); s.main[1] = vers(s.main[1], borne(v.y - 0.6 - s.y, -0.35, 0.6), dt * 4. * vi); } else { s.main[0] = vers(s.main[0], 0., dt * 2.); s.main[1] = vers(s.main[1], 0.1 * sin(t * 6.), dt * 2.); }
                s.vy -= 9.8 * dt; s.y = (s.y + s.vy * dt).max(0.); if s.y == 0. { s.vy = 0.; } }
            // le hérisson roule, bondit d'un coup, et ne peut plus changer d'avis
            HERISSON => { let x0 = s.x; if libre { s.ph += dt * 1.25 * vi * s.boule; let c = if sin(t * 0.55 * vi + 2.) > -0.35 { 1. } else { 0. }; s.boule = vers(s.boule, c, dt * 5.); s.x = vers(s.x, 1.95 * sin(s.ph), dt * 4.); }
                else { s.boule = vers(s.boule, 1., dt * 9.); if let Some(v) = v.filter(|_| !s.vol) { let t = (v.t - 0.02).max(0.12); let m = 4.1 * vi; s.vx = borne((v.x - s.x) / t, -m, m); s.vy = borne((v.y.max(0.42) - 0.42 - s.y) / t + 4.9 * t, 0., 6.2); s.vol = true; } if s.vol { s.x += s.vx * dt; s.vy -= 9.8 * dt; s.y += s.vy * dt; if s.y < 0. { s.y = 0.; s.vy *= -0.35; s.vx *= 0.8; } s.x = borne(s.x, -L + 0.4, L - 0.4); } } s.rot -= (s.x - x0) / 0.42; }
            // la girafe : un très long cou qui balaie l'air, et des jambes bien écartées
            GIRAFE => { if libre { s.ph += dt * 1.35 * vi; s.att -= dt; if s.att < 0. { s.but = s.g.entre(-0.75, 0.75); s.att = s.g.entre(1.2, 2.4); } } let but = v.map_or(1.25 * sin(s.ph), |v| borne(atan2(v.x - s.x, (v.y - 0.98).max(-0.6)), -1.95, 1.95)); s.x = vers(s.x, v.map_or(s.but, |v| borne(v.x, -1.3, 1.3)), dt * if v.is_some() { 1.35 } else { 0.7 } * vi);
                let m = if v.is_some() { 3.6 } else { 2.4 } * vi; s.va = vers(s.va, borne((but - s.a) * 9., -m, m), dt * 34. * vi); s.a += s.va * dt; for i in 0..2 { let k = if i > 0 { 1. } else { -1. }; let mut w = k * 0.44; if let Some(v) = v { if v.y < 0.85 && (signe(ou1(v.x - s.x)) == k || (v.x - s.x).abs() < 0.4) { w = borne(v.x - s.x, -1.15, 1.15); } } s.pied[i] = vers(s.pied[i], w, dt * v.map_or(2.6, |v| if (v.x - s.x).abs() > 0.5 { 2.1 } else { 0.5 }) * vi); } }
            // le crabe : le plus rapide sur le côté, mais il ne sait pas sauter
            CRABE => { let w; if let Some(v) = v { let d = v.x - s.x; let m = 3.5 * vi; w = if d.abs() < 0.12 { 0. } else { borne(d * 9., -m, m) }; } else { if s.x.abs() > 1.75 { s.dir = -signe(s.x); } if libre { s.att -= dt; if s.att < 0. { s.dir *= -1.; s.att = s.g.entre(0.6, 1.6); } } w = s.dir * 1.9 * vi; } s.vx = vers(s.vx, w, dt * 13. * vi); s.x = borne(s.x + s.vx * dt, -L + 0.5, L - 0.5); if s.x.abs() >= L - 0.5 { s.vx = 0.; }
                if let Some(v) = v { if s.y == 0. && v.y > 1.4 && (v.x - s.x).abs() < 0.7 && v.t < 0.24 { s.vy = 2.9; } } s.vy -= 9.8 * dt; s.y = (s.y + s.vy * dt).max(0.); if s.y == 0. { s.vy = 0.; } for i in 0..2 { let k = if i > 0 { 1. } else { -1. }; let mut bx = k * (0.72 + 0.06 * sin(t * 5.)); let mut by = 0.92 + 0.16 * sin(t * 5. + i as f64 * PI); if let Some(v) = v { if signe(ou1(v.x - s.x)) == k || (v.x - s.x).abs() < 0.35 { bx = borne(v.x - s.x, -1.15, 1.15); by = borne(v.y, 0.2, 1.22); if signe(bx) != k { bx = k * 0.12; } } } s.p[i][0] = vers(s.p[i][0], bx, dt * 3.4 * vi); s.p[i][1] = vers(s.p[i][1], by, dt * 3.4 * vi); } }
            // le pélican vole et gobe tout ce qui passe devant son bec, mais descend mal
            PELICAN => { let (bx, by) = v.map_or((1.35 * sin(s.ph), 1.25 + 0.38 * sin(s.ph * 1.7 + 1.)), |v| (v.x, borne(v.y + 0.05, 0.52, 1.95))); if libre { s.ph += dt * 0.95 * vi; } let o = v.is_some(); s.aile += dt * if o { 17. } else { 9. }; let m = if o { 3.5 } else { 1.8 } * vi; let md = if o { 1.9 } else { 1.2 } * vi; s.vx = vers(s.vx, borne((bx - s.x) * 7., -m, m), dt * 15. * vi); s.vy = vers(s.vy, borne((by - s.y) * 7., -md, m * 0.8), dt * 13. * vi); s.x = borne(s.x + s.vx * dt, -L + 0.5, L - 0.5); s.y += s.vy * dt; s.bec = vers(s.bec, if o { 1. } else { 0.12 + 0.1 * sin(t * 2.) }, dt * 7.); if s.gobe > 0. { s.gobe += dt; } }
            // la pieuvre a huit bras, mais n'en pense que deux à la fois
            _ => { let y0 = 0.72; s.x = vers(s.x, v.map_or(0.55 * sin(t * 0.6), |v| borne(v.x * 0.5, -0.7, 0.7)), dt * 0.5 * vi); if let Some(v) = v.filter(|_| s.pris[0] == AUCUN) { let mut o: Vec<(f64, usize)> = s.b.iter().enumerate().map(|(i, q)| (hypot(s.x + q.x - v.x, q.y - v.y), i)).collect(); o.sort_by(|a, b| a.0.total_cmp(&b.0)); s.pris = [o[0].1, o[1].1]; }
                for i in 0..8 { let fi = i as f64; let q = &mut s.b[i]; let w = q.a * 1.04 + 0.2 * sin(t * 0.8) * if i % 2 == 1 { -1. } else { 1. } + 0.26 * sin(t * 1.15 + match s.fig { 0 => 0., 1 => fi * 0.9, _ => fi * PI }); let l = 1.42 + 0.2 * sin(t * 1.7 + fi * 2.1); let mut bx = sin(w) * l * 1.12; let mut by = y0 + cos(w) * l * 0.92; let mut m = 1.5; if let (Some(v), Some(k)) = (v, s.pris.iter().position(|p| *p == i)) { bx = v.x - s.x + if k > 0 { 0.22 * signe(ou1(q.x)) } else { 0. }; by = v.y - if k > 0 { 0.12 } else { 0. }; let d = hypot(bx, by - y0); let n = (1.95 / d).min(1.); bx *= n; by = y0 + (by - y0) * n; m = if k > 0 { 1.7 } else { 2.5 }; } by = borne(by, 0.14, 2.15); let d = ou1(hypot(bx - q.x, by - q.y)); let g = (m * vi * dt / d).min(1.); q.x += (bx - q.x) * g; q.y += (by - q.y) * g; } }
        }
    }
    pub fn choque(&mut self, id: u8) { if self.touche == 0. { self.touche = 0.001; } if self.nom == CANARDS && self.tour && self.chute == 0. { self.chute = 0.01; } if self.nom == PELICAN && id == BEC && self.gobe == 0. { self.gobe = 0.001; } }
    /// le cou de la girafe : quatre points, du poitrail au museau
    pub fn cou(&self) -> [P; 4] { let (s, c) = (sin(self.a), cos(self.a)); let x = self.x; [[x, 1.02, 0.4], [x + s * 0.5, 1.02 + c.max(0.1) * 0.62, 0.46], [x + s * 1.02, 1.02 + c * 0.9 - (1. - s.abs()) * 0.06, 0.52], [x + s * 1.36, 1.0 + c * 1.0 - 0.02, 0.62]] }
    /// un bras de pieuvre : de l'épaule au bout, en passant par un coude souple
    pub fn bras_de(&self, q: &Bras) -> [P; 3] { let (sx, sy) = (self.x + borne(q.x, -0.5, 0.5) * 0.55, 0.55 + borne(q.y - 0.7, -0.4, 0.6) * 0.25); let (ex, ey) = (self.x + q.x, q.y); let d = ou1(hypot(ex - sx, ey - sy)); let h = (1.75 - d).max(0.) * 0.28; let (nx, ny) = (-(ey - sy) / d * signe(ou1(q.x)), (ex - sx).abs() / d); [[sx, sy, 0.42], [(sx + ex) / 2. + nx * h * 0.4, ((sy + ey) / 2. + ny * h * 0.7).max(0.12), 0.5], [ex, ey, 0.58]] }
    pub fn corps(&self, r: &mut Vec<Corps>) {
        let s = self; let (x, y) = (s.x, s.y); let a = AUTRE; match s.nom {
            CANARDS => for (i, c) in s.l.iter().enumerate() { r.push(corps(i as u8, [c.x, c.y + c.r * 0.9, 0.3], [c.x, c.y + c.h - c.r * 0.62, 0.3], c.r * 0.95)); },
            PARESSEUX => { let (sa, ca) = (sin(s.a), cos(s.a)); let p = |l: f64| [x + sa * l, H + 0.02 - ca * l, 0.42]; let c = p(1.1); r.push(Corps { e: 0.3, ..corps(a, p(0.72), p(1.3), 0.44) }); r.push(Corps { e: 0.3, ..corps(a, p(0.42), p(0.42), 0.3) }); r.push(corps(a, p(0.05), p(0.4), 0.12)); r.push(Corps { e: 0.3, ..corps(a, c, [c[0] + s.bras[0], c[1] + s.bras[1], 0.5], 0.13) }); }
            TAUPE => { if s.h < 0.15 { return; } let y = y - 0.95 * (1. - s.h); let [mx, my] = s.main; r.push(corps(a, [x, y + 0.2, 0.42], [x, y + 0.66, 0.42], 0.34)); for k in [-1., 1.] { let g = if signe(ou1(mx)) == k { 1. } else { 0.35 }; r.push(corps(a, [x + k * 0.3, y + 0.55, 0.5], [x + k * 0.5 + mx * g, y + 0.72 + my.max(-0.4) * if g > 0.5 { 1. } else { 0.5 }, 0.55], 0.15)); } }
            HERISSON => { let c = [x, y + 0.45, 0.35]; r.push(Corps { e: 1.02, v: [s.vx * 0.4, 0., 1.5], ..corps(a, c, c, 0.45) }); }
            GIRAFE => { let c = s.cou(); r.push(corps(a, [x - 0.2, 0.95, 0.3], [x + 0.2, 0.95, 0.3], 0.28)); r.push(corps(a, c[0], c[1], 0.14)); r.push(corps(a, c[1], c[2], 0.12)); r.push(Corps { v: [s.va * 0.5, 0., 1.], ..corps(a, c[2], c[3], 0.21) }); for k in 0..2 { r.push(corps(a, [x + if k > 0 { 0.2 } else { -0.2 }, 0.85, 0.3], [x + s.pied[k], 0.08, 0.34], 0.085)); } }
            CRABE => { r.push(corps(a, [x - 0.36, y + 0.5, 0.32], [x + 0.36, y + 0.5, 0.32], 0.31)); for p in s.p { r.push(corps(a, [x + p[0], y + p[1], 0.5], [x + p[0] * 1.08, y + p[1] + 0.14, 0.5], 0.23)); } for (i, p) in s.p.iter().enumerate() { r.push(corps(a, [x + if i > 0 { 0.5 } else { -0.5 }, y + 0.55, 0.4], [x + p[0] * 0.92, y + p[1] - 0.08, 0.48], 0.08)); } }
            PELICAN => { let f = sin(s.aile) * 0.32; r.push(Corps { prend: s.bec > 0.3, ..corps(BEC, [x, y + 0.06, 0.82], [x, y - 0.06, 0.62], 0.3 + 0.05 * s.bec) }); r.push(corps(a, [x, y - 0.05, 0.3], [x, y + 0.3, 0.25], 0.3)); for k in [-1., 1.] { r.push(Corps { e: 0.2, ..corps(a, [x + k * 0.25, y + 0.12, 0.22], [x + k * 1.02, y + 0.2 + f, 0.22], 0.1) }); } }
            _ => { r.push(Corps { e: 0.3, ..corps(a, [x, 0.62, 0.3], [x, 0.98, 0.25], 0.42) }); for q in &s.b { let [p, m, e] = s.bras_de(q); r.push(Corps { e: 0.25, ..corps(a, p, m, 0.09) }); r.push(Corps { e: 0.25, ..corps(a, m, e, 0.07) }); r.push(Corps { e: 0.3, ..corps(a, e, e, 0.13) }); } }
        }
    }
}

/* ── Quand ils tirent à leur tour : chacun son style ── */
#[derive(Clone, Copy, Debug)] pub struct LeurTir { pub cible: [f64; 2], pub force: f64, pub courbe: f64, pub elan: f64, pub passes: f64, pub depart: f64, pub feinte: f64 }
pub fn leur_tir(nom: usize, n: f64, o: &mut Alea) -> LeurTir {
    let d = 1. - exp(-n * 0.2); let cote = o.cote(); let large = mel(1.35, 2.35, d); let f = |f: f64| f + 0.15 + d * 0.28 + n * 0.006; let mut t = LeurTir { cible: [0.; 2], force: 0., courbe: 0., elan: 0., passes: 0., depart: 0., feinte: 0. }; let mut vise = |o: &mut Alea, x: f64, y: [f64; 2], fo: [f64; 2]| { t.cible = [cote * o.entre(x, large), 0.]; t.cible[1] = if y[0] == y[1] { y[0] } else { o.entre(y[0], y[1]) }; t.force = f(o.entre(fo[0], fo[1])); };
    match nom {
        CANARDS => { vise(o, 0.3, [0.2, 1.1], [0.1, 0.25]); t.elan = 1.7; t.passes = 2. + o.parmi(3) as f64; } // le ballon passe de l'un à l'autre
        PARESSEUX => { vise(o, 0.4, [0.5, 1.8], [0., 0.1]); t.courbe = o.entre(-0.3, 0.3); t.elan = o.entre(1.6, 3.); } // l'élan le plus long du monde
        TAUPE => { vise(o, 0.5, [0.2, 0.5], [0.2, 0.35]); t.elan = 1.4; t.depart = o.entre(-1.6, 1.6); } // on ne sait pas d'où il part
        HERISSON => { vise(o, 0.4, [0.2, 0.2], [0.3, 0.45]); t.elan = 1.3; } // au ras du sol
        GIRAFE => { vise(o, 0.3, [1.3, 1.9], [0.15, 0.3]); t.courbe = o.entre(-0.3, 0.3); t.elan = 1.4; } // des têtes, toujours en hauteur
        CRABE => { vise(o, 0.6, [0.3, 1.3], [0.25, 0.4]); t.courbe = cote * o.entre(-0.2, 0.2); t.elan = 1.2; t.feinte = -cote; } // il fait mine d'aller de l'autre côté
        PELICAN => { vise(o, 0.2, [0.6, 1.8], [0.2, 0.4]); t.elan = 1.5; } // il crache
        _ => { vise(o, 0.5, [0.3, 1.8], [0.25, 0.4]); t.courbe = o.cote() * o.entre(0.45, 0.9); t.elan = 1.6; t.feinte = -o.cote(); } // tout en effet
    } t
}

/* ── Tes gants : deux paumes côte à côte, qui suivent le doigt sans jamais se téléporter ── */
#[derive(Clone, Copy, Debug)] pub struct Gants { pub x: f64, pub y: f64, pub vx: f64, pub vy: f64, pub bx: f64, pub by: f64, pub plonge: f64 }
impl Gants {
    pub fn nouveaux() -> Gants { Gants { x: 0., y: 1., vx: 0., vy: 0., bx: 0., by: 1., plonge: 0. } }
    pub fn bouge(&mut self, dt: f64) { let g = self; let m: f64 = 6.4 * if g.plonge > 0. { 1.7 } else { 1. }; let (dx, dy) = (g.bx - g.x, g.by - g.y); let d = hypot(dx, dy); let v = m.min(d * 22.); let (wx, wy) = if d > 0. { (dx / d * v, dy / d * v) } else { (0., 0.) }; let k = 1. - exp(-dt * 40.); g.plonge = (g.plonge - dt).max(0.); g.vx += (wx - g.vx) * k; g.vy += (wy - g.vy) * k; g.x = borne(g.x + g.vx * dt, -L - 0.1, L + 0.1); g.y = borne(g.y + g.vy * dt, 0.22, H + 0.1); }
    /// bien au milieu, on attrape ; sinon on repousse
    pub fn corps(&self, b: &Ballon) -> Corps { let d = hypot(b.p[0] - self.x, b.p[1] - self.y); Corps { prend: d < 0.27, e: 0.5, v: [self.vx * 0.5, self.vy * 0.5, 3.], ..corps(GANTS, [self.x - 0.2, self.y, 0.35], [self.x + 0.2, self.y, 0.35], 0.27) } }
}
