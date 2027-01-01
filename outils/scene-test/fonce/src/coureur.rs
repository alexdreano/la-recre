//! Les coureurs. Cinq animaux en baskets, vus de dos le plus souvent ; un seul squelette, des gestes à chacun.
use libm::{cos, exp, hypot, sin}; use std::f64::consts::PI; use vivant::*;
pub const ANIMAUX: [&str; 5] = ["autruche", "lama", "pingouin", "herisson", "kangourou"]; pub const CHAPEAUX: [&str; 8] = ["fleurs", "paille", "pasteque", "bonnet", "lunettes", "haut", "cuisinier", "couronne"];
#[derive(Clone, Copy, PartialEq)] enum Glisse { Assis, Ventre, Boule }
/// h : hauteur des hanches ; l : longueur des pattes ; w : écart ; a : foulée ; g : sens du genou ; cou : attache, milieu, tête, tête baissée, rayons
struct Espece { h: f64, l: f64, w: f64, a: f64, leve: f64, g: f64, vite: f64, dandine: f64, glisse: Glisse, bond: bool, jambe: [f64; 3], n: usize, cou: [V; 4], rc: [f64; 3], chapeau: f64, bras: f64, repos: f64, bat: f64, oreille: f64, queue: Option<[f64; 4]> }
const BASE: Espece = Espece { h: 0., l: 0., w: 0., a: 0., leve: 0., g: -1., vite: 1., dandine: 1., glisse: Glisse::Assis, bond: false, jambe: [0.; 3], n: 6, cou: [V(0., 0., 0.); 4], rc: [0.; 3], chapeau: 1., bras: 0., repos: 0., bat: 0., oreille: 0., queue: None };
const ESPECES: [Espece; 5] = [
    Espece { h: 0.98, l: 1.12, w: 0.15, a: 0.52, leve: 0.5, g: 1., jambe: [0.17, 0.085, 0.05], n: 18, cou: [V(0., 0.3, -0.4), V(0., 0.52, -0.72), V(0., 1.12, -0.6), V(0., 0.22, -1.3)], rc: [0.17, 0.085, 0.07], chapeau: 0.95, bras: 0.3, repos: 0.16, bat: 1., ..BASE },
    Espece { h: 0.66, l: 0.8, w: 0.17, a: 0.42, leve: 0.4, jambe: [0.15, 0.1, 0.075], n: 12, cou: [V(0., 0.6, -0.08), V(0., 0.82, -0.16), V(0., 1.14, -0.14), V(0., 0.38, -0.72)], rc: [0.19, 0.145, 0.13], chapeau: 1.05, bras: 0.5, repos: 0.2, oreille: 0.22, ..BASE },
    Espece { h: 0.36, l: 0.42, w: 0.17, a: 0.27, leve: 0.22, vite: 1.35, dandine: 2.4, glisse: Glisse::Ventre, jambe: [0.13, 0.1, 0.075], cou: [V(0., 0.72, 0.), V(0., 0.8, 0.), V(0., 0.9, -0.01), V(0., 0.9, -0.01)], rc: [0.26, 0.26, 0.24], chapeau: 1.35, bras: 0.62, repos: 0.42, bat: 0.8, ..BASE },
    Espece { h: 0.34, l: 0.4, w: 0.16, a: 0.3, leve: 0.24, vite: 1.4, glisse: Glisse::Boule, jambe: [0.11, 0.085, 0.07], cou: [V(0., 0.62, -0.05), V(0., 0.7, -0.06), V(0., 0.8, -0.07), V(0., 0.7, -0.1)], rc: [0.22, 0.2, 0.2], chapeau: 1.2, bras: 0.54, repos: 0.4, oreille: 0.5, ..BASE },
    Espece { h: 0.56, l: 0.84, w: 0.17, a: 0.46, leve: 0.3, bond: true, jambe: [0.19, 0.12, 0.07], n: 8, cou: [V(0., 0.66, -0.1), V(0., 0.8, -0.13), V(0., 0.92, -0.16), V(0., 0.42, -0.62)], rc: [0.16, 0.13, 0.13], chapeau: 0.95, bras: 0.56, repos: 0.3, oreille: 0.3, queue: Some([0.19, 0.12, 0.07, 0.035]), ..BASE },
];
const LONG_QUEUE: f64 = 0.95;
#[derive(Clone, Copy, PartialEq, Debug, Default)] pub enum Mode { #[default] Pret, Court, Tombe }
/// ce que la course dit de lui. `f` : secondes depuis la chute ; `dur` : tombé contre un mur
#[derive(Clone, Copy, Default)] pub struct Etat { pub x: f64, pub y: f64, pub vy: f64, pub v: f64, pub sol: bool, pub gl: f64, pub vol: f64, pub melon: f64, pub mode: Mode, pub f: f64, pub dur: bool, pub grace: f64, pub joie: bool }
/// un membre souple, redessiné à chaque image, et son pelage
struct Tube { n: usize, k: usize, mailles: Vec<N>, c: Vec<[f64; 4]> }
fn cat(a: f64, b: f64, c: f64, d: f64, t: f64) -> f64 { 0.5 * (2. * b + (c - a) * t + (2. * a - 5. * b + 4. * c - d) * t * t + (3. * b - a - 3. * c + d) * t * t * t) }
impl Tube {
    fn nouveau(n: usize, k: usize, corps: N, poil: Option<N>) -> Tube { Tube { n, k, mailles: std::iter::once(corps).chain(poil).collect(), c: vec![[0.; 4]; n + 1] } }
    /// p : des points et leur rayon ; la courbe passe par tous
    fn forme(&mut self, m: &mut Monde, p: &[[f64; 4]]) {
        let (n, k) = (self.n, self.k); let l = p.len() - 1; for i in 0..=n { let s = i as f64 / n as f64 * l as f64; let a = (s as usize).min(l - 1); let t = s - a as f64; let (d, b, c, e) = (p[a.saturating_sub(1)], p[a], p[a + 1], p[(a + 2).min(l)]); self.c[i] = std::array::from_fn(|j| cat(d[j], b[j], c[j], e[j], t)); }
        let mut po = Vec::with_capacity((n + 1) * (k + 1) * 3); let mut no = Vec::with_capacity((n + 1) * (k + 1) * 3);
        for i in 0..=n { let (a, b, o) = (self.c[i.saturating_sub(1)], self.c[(i + 1).min(n)], self.c[i]); let t = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let lg = t.long(); let lg = if lg > 0. { lg } else { 1. }; let dr = (b[3] - a[3]) / lg; let t = t * (1. / lg); let q = hypot(t.1, t.2); let q = if q > 0. { q } else { 1. }; let s = V(0., -t.2 / q, t.1 / q); let u = t.croix(s); let r = o[3].max(0.); let w = 1. / hypot(1., dr);
            for j in 0..=k { let f = j as f64 / k as f64 * 2. * PI; let d = u * cos(f) + s * sin(f); po.extend([(o[0] + d.0 * r) as f32, (o[1] + d.1 * r) as f32, (o[2] + d.2 * r) as f32]); let v = (d - t * dr) * w; no.extend([v.0 as f32, v.1 as f32, v.2 as f32]); } }
        for x in &self.mailles { let f = m.forme_de(*x); f.sommets("position").copy_from_slice(&po); f.sommets("normal").copy_from_slice(&no); }
    }
}
/// milieu d'un membre plié, du côté de vz (devant : -1, derrière : 1)
fn pli(a: V, b: V, l: f64, vz: f64) -> V { let d = b - a; let q = d.dot(d); let q = if q > 0. { q } else { 1. }; let h = (l * l - q).max(0.).sqrt() / 2.; let k = vz * d.2 / q; let n = V(-d.0 * k, -d.1 * k, vz - d.2 * k); let g = n.long(); (a + b) * 0.5 + n * (h / if g > 0. { g } else { 1. }) }
#[derive(Clone, Copy, Default)] struct Fondus { air: f64, gl: f64, vol: f64, mel: f64, pret: f64 }
pub struct Bete { pub espece: usize, g: N, r: N, corps: N, tete: N, queue: Option<N>, pieds: Vec<N>, bras: Vec<N>, roule: Option<N>, par: N, tourni: N, etoiles: Vec<N>, chapeaux: Vec<N>, yeux: Vec<(N, N)>, oreilles: Vec<N>, cou: Tube, pattes: Vec<Tube>, qt: Option<Tube>, k: Fondus, ph: f64, t: f64, xl: f64, vx: f64, th: V, dv: V, clin: f64, prochain: f64, sec: f64, tour: f64, bosse: f64, vq: f64, aq: f64, ba: f64 }
fn vers(k: &mut f64, oui: bool, dt: f64, w: f64) -> f64 { *k += (oui as i32 as f64 - *k) * amorti(dt, w); *k }
impl Bete {
    pub fn nouvelle(m: &mut Monde, i: usize) -> Bete {
        let nom = ANIMAUX[i]; let e = &ESPECES[i]; let n = |x: &str| m.n(&format!("A.{nom}.{x}")); let c = |x: &str| m.cherche(&format!("A.{nom}.{x}")); let l = |x: &str| m.liste(&format!("A.{nom}.{x}")); let poils = l("poilPattes"); let pattes: Vec<Tube> = l("pattes").into_iter().enumerate().map(|(i, p)| Tube::nouveau(12, 10, p, poils.get(i).copied())).collect();
        let b = Bete { espece: i, g: n("g"), r: n("r"), corps: n("corps"), tete: n("tete"), queue: c("queue"), pieds: l("pieds"), bras: l("bras"), roule: c("roule"), par: n("par"), tourni: n("tourni"), etoiles: l("etoiles"), chapeaux: CHAPEAUX.iter().map(|k| n(&format!("chapeaux.{k}"))).collect(), yeux: (0..2).map(|k| (n(&format!("yeux.{k}.g")), n(&format!("yeux.{k}.p")))).collect(), oreilles: l("oreilles"), cou: Tube::nouveau(e.n, 14, n("cou"), c("poilCou")), pattes, qt: c("qt").map(|q| Tube::nouveau(12, 12, q, c("poilQueue"))), k: Fondus { pret: 1., ..Default::default() }, ph: 0., t: 0., xl: 0., vx: 0., th: e.cou[2], dv: V(0., 0., 0.), clin: 0., prochain: 2., sec: 0., tour: 0., bosse: 0., vq: 0., aq: 0., ba: 0. };
        m[b.tete].ordre = *b"YXZ"; m[b.corps].ordre = *b"YXZ"; b
    }
    pub fn montrer(&self, m: &mut Monde, oui: bool) { m[self.g].vu = oui; }
    pub fn chapeau(&self, m: &mut Monde, c: Option<usize>) { for (i, n) in self.chapeaux.iter().enumerate() { m[*n].vu = c == Some(i); } }
    pub fn pose(&mut self, vy: f64) { self.bosse = (0.05 + vy * 0.013).min(0.24); } pub fn sursaut(&mut self) { self.sec = 0.5; }
    /// où il a fini sa chute, devant ou derrière
    pub fn recul(&self, m: &Monde) -> f64 { m[self.r].p.2 }
    pub fn vivre(&mut self, m: &mut Monde, dt: f64, s: &Etat, de: &mut De) {
        let e = &ESPECES[self.espece]; self.t += dt; let t = self.t; let (court, chute) = (s.mode == Mode::Court, s.mode == Mode::Tombe); let v = s.v; if dt > 0. { let w = borne((s.x - self.xl) / dt, -16., 16.); self.vx += (w - self.vx) * amorti(dt, 14.); } self.xl = s.x; let vx = self.vx; let oui = |b: bool| if b { 1. } else { 0. };
        let k = &mut self.k; let air = vers(&mut k.air, court && !s.sol && s.vol <= 0., dt, 16.); let gl = vers(&mut k.gl, court && s.gl > 0., dt, if s.gl > 0. { 26. } else { 16. }); let vol = vers(&mut k.vol, court && s.vol > 0., dt, 9.); let me = vers(&mut k.mel, court && s.melon > 0., dt, 9.); let pret = vers(&mut k.pret, !court && !chute, dt, 7.);
        let cad = if court { (1.35 + v * 0.062) * e.vite * if e.bond { 0.72 } else { 1. } * if s.melon > 0. { 1.5 } else { 1. } } else { 1.5 * if e.bond { 0.8 } else { 1. } } * PI * 2.; self.ph += dt * cad * (1. - air * 0.72) * (1. - gl); let ph = self.ph; let sp = sin(ph); let ampl = mel(mel(1. + (v * 0.008).min(0.35), 0.26, pret), 0.5, me) * (1. - air) * (1. - gl) * (1. - vol);
        self.bosse -= self.bosse * amorti(dt, 9.); m[self.g].p = V(s.x, s.y, 0.); let (mut rp, mut rr, mut re) = (V(0., 0., 0.), V(0., 0., 0.), V(1., 1., 1.)); let (mut assis, mut y0) = (0., 0.);
        /* chute : contre un mur, il s'aplatit puis glisse ; sinon il culbute, et finit assis, sonné, tourné vers nous */
        if chute { let f = s.f; if s.dur { let a = doux(0., 0.07, f); let b = doux(0.42, 0.8, f); let q = a * (1. - b); rp.2 = -0.35 * q + 1.3 * b; re = V(mel(1., 1.2, q), mel(1., 1.2, q), mel(1., 0.26, q)); y0 = 0.35 * q + sin(b * PI).abs() * 0.3; rr.1 = PI * doux(0.45, 0.85, f); assis = b; }
            else { let u = b01(f / 0.85); y0 = sin(u * PI) * 1.25 + if f > 0.85 { sin(((f - 0.85) / 0.32).min(1.) * PI).abs() * 0.28 } else { 0. }; rp.2 = -2.9 * doux(0., 1., u); rp.1 = 0.5 * sin(u * PI); assis = doux(0.62, 0.85, f); if u < 1. { rr.0 = -u * PI * 4.; } rr.1 = PI * doux(0.55, 0.95, f); } }
        rp.1 += y0; { let r = &mut m[self.r]; r.p = rp; r.r = rr; r.e = re; }
        let ventre = e.glisse == Glisse::Ventre; let saute = if e.bond { sin(ph).max(0.) } else { cos(ph).abs() }; let bob = if e.bond { saute * 0.3 } else { (saute - 0.5) * 0.12 * (0.5 + e.h * 0.5) } * mel(1., 0.5, pret) * (1. - air) * (1. - gl) * (1. - vol); let resp = sin(t * 2.6) * 0.012; let mut yb = e.h + bob + resp - self.bosse; yb = mel(yb, 0.33, gl); yb = mel(yb, 0.24, assis); yb = mel(yb, e.h + 0.05, vol);
        let pen = mel(if court { -0.2 - (v * 0.006).min(0.16) } else { -0.02 }, if ventre { -1.42 } else { 0.5 }, gl) * (1. - vol) + air * borne(s.vy * 0.028, -0.3, 0.3) + assis * 0.28; let roul = -vx * 0.032 * (1. - assis) + sp * 0.055 * e.dandine * (1. - air) * (1. - gl) * mel(1., 0.6, pret) + sin(t * 1.8) * 0.16 * vol + sin(ph * 0.5) * 0.1 * me; let lac = -vx * 0.035 + cos(ph) * 0.08 * oui(!e.bond) * ampl;
        let cp = V(0., yb, 0.); let q = euler(V(pen, lac, roul), *b"YXZ"); { let c = &mut m[self.corps]; c.p = cp; c.r = V(pen, lac, roul); } let pt = |p: V| qtourne(q, p) + cp;
        /* tête : elle suit le corps avec un peu de retard, et garde l'horizon */
        let [ca, cm, ct, cb] = e.cou; let bas = if ventre { 0. } else { gl }; let mut t3 = ct.vers(cb, bas) + V(0., sin(ph * 2. + 1.) * 0.035 * ampl, cos(ph * 2.) * 0.03 * ampl); if bas > 0.01 { t3 = qtourne(qaxe(V(1., 0., 0.), -0.45 * bas), t3); } let t3 = pt(t3);
        if dt > 0. { self.dv = (self.dv + (t3 - self.th) * (dt * 420.)) * exp(-dt * 24.); self.th += self.dv * dt; let d = self.th - t3; if d.long() > 0.22 { self.th = t3 + d.unit() * 0.22; } } if assis > 0.5 && s.f > 0.9 { self.th.0 += sin(t * 5.) * 0.012; } let th = self.th;
        { let o = &mut m[self.tete]; o.p = th; o.r = V(if ventre { gl * -0.15 } else { 0. } + pen * 0.12 + air * 0.1 + sin(ph * 2.) * 0.04 * ampl + assis * (0.1 + sin(t * 5.) * 0.08), lac * 0.3 - vx * 0.03, roul * 0.3 + assis * sin(t * 5. + 1.) * 0.16 + pret * sin(t * 1.1) * 0.06); }
        { let (a, b) = (pt(ca), pt(cm)); self.cou.forme(m, &[[a.0, a.1, a.2, e.rc[0]], [b.0, mel(b.1, (a.1 + th.1) / 2., bas), mel(b.2, (a.2 + th.2) / 2., bas), e.rc[1]], [th.0, th.1 + 0.03, th.2 + 0.01, e.rc[2]]]); }
        /* pattes */
        for i in 0..2 {
            let c = i as f64 * 2. - 1.; let p = ph + if i == 0 { 0. } else if e.bond { 0.25 } else { PI }; let (sw, cz) = (sin(p), cos(p)); let mut fx = c * e.w * 0.92; let mut fy = sw.max(0.) * e.leve * ampl * if pret > 0.5 { 0.7 } else { 1. }; let mut fz = cz * e.a * ampl + 0.02; let mut rx = if sw > 0. { -1.5 * sw * (0.5 + 0.5 * cz) + 0.4 * sw * (0.5 - 0.5 * cz) } else { 0.3 * (-cz).max(0.) - 0.25 * cz.max(0.) } * ampl; let dos = if e.bond { 0. } else { c * 0.5 };
            let l = e.l; fy = mel(fy, yb - l * (0.52 + 0.1 * dos), air); fz = mel(fz, if e.bond { 0.05 } else { -c * 0.34 } * l, air); rx = mel(rx, if e.bond { -0.5 } else { c * 0.35 - 0.35 }, air); // en l'air
            if ventre { fy = mel(fy, 0.34, gl); fz = mel(fz, 0.5, gl); rx = mel(rx, -1.7, gl); } else { fy = mel(fy, 0.05, gl); fz = mel(fz, -0.62 - c * 0.1, gl); rx = mel(rx, 0.5, gl); fx = mel(fx, c * (e.w + 0.06), gl); }
            if vol > 0.01 { fy = mel(fy, yb - l * 0.84, vol); fz = mel(fz, 0.1 + sin(t * 3. + c) * 0.16, vol); rx = mel(rx, -0.5, vol); } if assis > 0.01 { fy = mel(fy, 0.06, assis); fz = mel(fz, -(l * 0.8).min(0.72), assis); fx = mel(fx, c * (e.w + 0.13), assis); rx = mel(rx, 1.15, assis); }
            let a = pt(V(c * e.w, -0.02, 0.)); let b = V(fx, fy + 0.14 * cos(rx), fz + 0.14 * sin(rx) + 0.02); let g = pli(a, b, l * 0.97, e.g); let r = e.jambe; self.pattes[i].forme(m, &[[a.0, a.1, a.2, r[0]], [g.0, g.1, g.2, r[1]], [b.0, b.1, b.2, r[2]]]); let o = &mut m[self.pieds[i]]; o.p = V(fx, fy, fz); o.r = V(rx, -c * 0.1 + lac * 0.5, roul * 0.3);
            /* bras, ou ailes */
            if i == 0 { self.ba += (oui(s.joie) - self.ba) * amorti(dt, 8.); } let bat = e.bat * 0.55 * sin(t * 26.) * air; let mut rz = e.repos + ampl * 0.12 + air * (1.25 + bat) + me * (1.2 + 0.35 * sin(ph + c)) + vx.abs() * 0.045; let mut rx = if e.bond { 0.5 } else { c * sp * 0.95 * if e.g > 0. { 0.3 } else { 1. } } * ampl; rz = mel(rz, 0.9, gl * 0.8); rx = mel(rx, 1., gl * 0.8); rz = mel(rz, 2.72, vol); rx = mel(rx, 0., vol); rz = mel(rz, 0.55, assis); rz = mel(rz, 2.5 + 0.3 * sin(t * 12.), self.ba * (1. - assis)); m[self.bras[i]].r = V(rx, 0., c * rz);
        }
        /* queue et oreilles : un ressort */
        if dt > 0. { let but = if court { (v * 0.03).min(0.9) } else { 0. } + s.vy * -0.05 * air + bob * 2.; self.vq += (but - self.aq) * dt * 160.; self.vq *= exp(-dt * 9.); self.aq = borne(self.aq + self.vq * dt, -0.9, 1.3); } let aq = self.aq;
        if let Some(n) = self.queue { m[n].r = V(-aq * 0.5 + sin(ph * 2.) * 0.09 * ampl, sin(ph) * 0.2 * ampl - vx * 0.03, 0.); } for (i, n) in self.oreilles.iter().enumerate() { let c = i as f64 * 2. - 1.; m[*n].r = V(aq * 0.75 + sin(t * 1.7 + c) * 0.05, 0., -c * (e.oreille + aq * 0.2) - vx * 0.02); }
        if let (Some(tu), Some(r)) = (&mut self.qt, e.queue) { let a = pt(V(0., 0.08, 0.3)); let h = -0.1 - aq * 0.16 + bob * -0.7; let l = [(0., 0.), (0.33, -0.02), (0.68, h * 0.6), (1., h * 0.5 + 0.14)]; let p: [[f64; 4]; 4] = std::array::from_fn(|i| { let (u, y) = l[i]; [a.0 + sin(ph * 0.5 + u * 2.) * 0.05 * u - vx * 0.025 * u, (0.09 + r[i] * 0.4).max(a.1 + y), a.2 - 0.1 + u * LONG_QUEUE * (1. - assis * 0.2), r[i]] }); tu.forme(m, &p); }
        if let Some(b) = self.roule { let r = gl > 0.5; m[b].vu = r; for n in [self.corps, self.tete, self.cou.mailles[0]].into_iter().chain(self.pattes.iter().map(|p| p.mailles[0])).chain(self.pieds.iter().copied()) { m[n].vu = !r; } if r { self.tour += dt * v * 2.4; let o = &mut m[b]; o.p = V(0., 0.4, 0.); o.r.0 = -self.tour; } }
        { let o = &mut m[self.par]; o.vu = vol > 0.03; o.p = V(0., yb + e.bras + if e.bat > 0. { 0.1 } else { 0.18 }, -0.1); o.taille(vol.max(0.01)); o.r = V(0., 0., roul * 0.6); }
        // le tournis : des étoiles autour de la tête après une chute
        let sonne = chute && s.f > 0.95; m[self.tourni].vu = sonne; if sonne { let o = &mut m[self.tourni]; o.p = V(th.0, th.1 + 0.4 + 0.1 * e.chapeau, th.2); o.r.1 = t * 3.4; for (i, n) in self.etoiles.iter().enumerate() { let a = i as f64 / 5. * PI * 2.; let o = &mut m[*n]; o.p = V(cos(a) * 0.36, sin(t * 6. + i as f64 * 2.) * 0.05, sin(a) * 0.36); o.r.1 = -a + PI / 2.; o.taille(doux(0.95, 1.2, s.f)); } }
        /* yeux */
        self.prochain -= dt; if self.prochain < 0. { self.clin = 0.16; self.prochain = de.entre(1.6, 4.8); } self.clin -= dt; self.sec -= dt; let kc = if chute { if s.f < 0.9 { 0.95 } else { 0.42 + 0.1 * sin(t * 7.) } } else if self.sec > 0. || self.clin <= 0. { 0. } else { sin(self.clin / 0.16 * PI) }; for (g, p) in &self.yeux { m[*p].r.0 = 0.98 - 2.42 * kc; m[*g].taille(if self.sec > 0. { 1.18 } else { 1. }); }
        m[self.g].vu = !(s.grace > 0. && sin(t * 38.) > 0.35);
    }
}
