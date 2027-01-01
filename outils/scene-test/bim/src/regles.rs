//! Les règles des onze duels, sans aucun affichage. Le joueur 0 est à gauche (x < 0), le joueur 1 à droite. Tout est symétrique : personne n'a d'avantage.
//! `pas(dt, [e0, e1])` : les boutons tenus de chacun. `b.ev` : ce qui vient d'arriver, pour l'image et le son.
use libm::{atan2, cos, exp, hypot, sin, sqrt}; use std::f64::consts::PI;
pub const DT: f64 = 1. / 120.;
fn borne(v: f64, a: f64, b: f64) -> f64 { v.min(b).max(a) } fn b01(v: f64) -> f64 { borne(v, 0., 1.) } fn tour(a: f64) -> f64 { atan2(sin(a), cos(a)) }
/// un tirage qui se rejoue à l'identique
pub struct Alea(u32); impl Alea { pub fn nouveau(g: u32) -> Alea { Alea(g) }
    pub fn un(&mut self) -> f64 { self.0 = self.0.wrapping_add(0x6D2B79F5); let g = self.0; let t = (g ^ (g >> 15)).wrapping_mul(1 | g); let t = t.wrapping_add((t ^ (t >> 7)).wrapping_mul(61 | t)) ^ t; (t ^ (t >> 14)) as f64 / 4294967296. }
    pub fn h(&mut self, a: f64, b: f64) -> f64 { a + self.un() * (b - a) }
    /// imprécision d'un robot, en cloche
    fn flou(&mut self, s: f64) -> f64 { (self.un() + self.un() + self.un() - 1.5) * s * 1.15 } }
/// les deux boutons d'un joueur, tenus ou non
#[derive(Clone, Copy, Default, PartialEq, Debug)] pub struct Main { pub g: bool, pub d: bool } const RIEN: Main = Main { g: false, d: false }; const OUI: Main = Main { g: false, d: true };
/// n, nd : bouton qui vient d'être enfoncé ; b : l'un des deux est tenu
#[derive(Clone, Copy, Default)] pub struct Geste { pub g: bool, pub d: bool, pub b: bool, pub nd: bool, pub n: bool }
/// ce qui vient d'arriver au joueur i (−1 : aux deux) ; f : force ; j : qualité ; k : numéro ; v : valeur
#[derive(Clone, Copy, Default, Debug)] pub struct Evt { pub q: &'static str, pub i: i32, pub f: f64, pub j: f64, pub k: usize, pub v: f64, pub x: f64, pub y: f64, pub z: f64 }
/// ce que tous les duels ont en commun ; but : points pour gagner ; reste : le répit après un point
pub struct Base { pub r: Alea, pub t: f64, pub pts: [i32; 2], pub fini: bool, pub gagnant: i32, /// qui vient de marquer
    pub dernier: i32, pub ev: Vec<Evt>, pub reste: f64, pub but: i32, pub duree: f64, souffle: f64, av: [Main; 2] }
impl Base {
    fn dit(&mut self, q: &'static str, i: i32) { self.ev.push(Evt { q, i, ..Evt::default() }); } fn dire(&mut self, e: Evt) { self.ev.push(e); }
    fn point(&mut self, i: usize, v: f64) { self.pts[i] += 1; self.dernier = i as i32; self.dire(Evt { q: "point", i: i as i32, v, ..Evt::default() }); self.reste = self.souffle; }
    fn finir(&mut self) { self.fini = true; let [a, b] = self.pts; self.gagnant = if a > b { 0 } else if b > a { 1 } else { -1 }; self.dit("fin", self.gagnant); }
    /// celui qui est le plus loin gagne ; trop près l'un de l'autre, égalité
    fn devant(&mut self, a: f64, b: f64, marge: f64) { if (a - b).abs() > marge { self.pts[(a <= b) as usize] = 1; } self.finir(); }
}
/// ce que retient un robot d'une fois sur l'autre
#[derive(Clone, Default)] pub struct Memo { lache: f64, w: Option<f64>, e: Option<f64>, k: Option<i64>, a: Option<f64>, sot: Option<bool>, g: f64, vu: bool, fin: f64, s: Option<f64>, b: f64, c: Option<usize>, v: Option<f64>, p: Option<f64>, peur: f64, bt: Main }
pub trait Regle { fn manche(&mut self, _: &mut Base) {} fn jeu(&mut self, b: &mut Base, dt: f64, e: &[Geste; 2]); fn repos(&mut self, _: &mut Base, _: f64) {} fn robot(&mut self, b: &mut Base, i: usize, n: usize, m: &mut Memo) -> Main; }
macro_rules! duels { ($($n:ident $id:literal $but:literal $duree:literal $souffle:literal),* $(,)?) => {
    pub enum Jeu { $($n($n)),* } pub const NOMS: [&str; 11] = [$($id),*];
    impl Duel { pub fn nouveau(id: usize, graine: u32) -> Duel { let mut b = Base { r: Alea::nouveau(graine), t: 0., pts: [0; 2], fini: false, gagnant: -1, dernier: -1, ev: vec![], reste: 0., but: i32::MAX, duree: 0., souffle: 1.9, av: [RIEN; 2] }; let mut k = 0; $( if id == k { b.but = $but; b.duree = $duree; b.souffle = $souffle; let j = Jeu::$n($n::nouveau(&mut b)); return Duel { id, b, j }; } k += 1; )* panic!("duel {k}") } fn sorte(&mut self) -> (&mut Base, &mut dyn Regle) { (&mut self.b, match &mut self.j { $(Jeu::$n(x) => x),* }) } }
} }
// l'ordre est celui de la fiche de choix
duels! { Tambour "tambour" 3 40. 1.9, Corde "corde" 999 36. 1.9, Canards "canards" 999 32. 1.9, Oreillers "oreillers" 2 42. 1.9, Sacs "sacs" 999 45. 1.9, Chaise "chaise" 3 70. 2.1, Lucioles "lucioles" 999 34. 1.9, Tarte "tarte" 3 60. 2.2, Luge "luge" 999 48. 1.9, Ballon "ballon" 3 60. 2., Neige "neige" 999 50. 1.9 }
pub struct Duel { pub id: usize, pub b: Base, pub j: Jeu }
impl Duel {
    pub fn pas(&mut self, dt: f64, m: [Main; 2]) {
        let (b, j) = self.sorte(); if b.fini { return; } b.t += dt; let e: [Geste; 2] = std::array::from_fn(|i| { let (a, m) = (b.av[i], m[i]); let nd = m.d && !a.d; Geste { g: m.g, d: m.d, b: m.g || m.d, nd, n: nd || m.g && !a.g } }); b.av = m;
        if b.reste > 0. { b.reste -= dt; j.repos(b, dt); if b.reste <= 0. { b.reste = 0.; if b.pts[0] >= b.but || b.pts[1] >= b.but { b.finir(); } else { j.manche(b); } } return; } j.jeu(b, dt, &e); if !b.fini && b.reste <= 0. && b.t >= b.duree { b.finir(); }
    }
    /// ce que ferait un robot de niveau n (0 à 2)
    pub fn robot(&mut self, i: usize, n: usize, m: &mut Memo) -> Main { let (b, j) = self.sorte(); j.robot(b, i, n, m) }
}
fn qui(i: usize) -> f64 { if i > 0 { 1. } else { -1. } }

/* ── 1. Le tambour : de gros oiseaux ronds tournent sur eux-mêmes ; tenir charge l'élan, lâcher fonce ── */
/// a : cap (0 vers +z, PI/2 vers +x) ; s : sens où il tourne ; c : élan
#[derive(Clone, Copy, Default)] pub struct Oiseau { pub x: f64, pub z: f64, pub vx: f64, pub vz: f64, pub a: f64, pub s: f64, pub c: f64, pub tient: bool, pub tombe: f64 }
#[derive(Default)] pub struct Tambour { pub o: [Oiseau; 2] }
impl Tambour { pub const R: f64 = 2.75; pub const PETIT: f64 = 0.62; fn nouveau(b: &mut Base) -> Self { let mut t = Self::default(); t.manche(b); t } }
impl Regle for Tambour {
    fn manche(&mut self, b: &mut Base) { self.o = [-1., 1.].map(|s| Oiseau { x: s * 1.45, a: -s * PI / 2., s: -s, ..Oiseau::default() }); b.dit("manche", -1); }
    fn jeu(&mut self, b: &mut Base, dt: f64, e: &[Geste; 2]) {
        let r = Self::PETIT; let k = 1. + b.t * 0.012;
        for (i, o) in self.o.iter_mut().enumerate() { if e[i].n && !o.tient { o.tient = true; o.c = 0.; b.dit("charge", i as i32); }
            if o.tient { o.c = (o.c + dt * 1.35).min(1.); if !e[i].b { let v = (2.6 + 5.2 * o.c) * k; o.vx += sin(o.a) * v; o.vz += cos(o.a) * v; b.dire(Evt { q: "elan", i: i as i32, f: o.c, ..Evt::default() }); o.tient = false; o.c = 0.; o.s = -o.s; } } else { o.a = tour(o.a + o.s * dt * 2.5); }
            let f = exp(-dt * if o.tient { 3.4 } else { 2.1 }); o.vx *= f; o.vz *= f; o.x += o.vx * dt; o.z += o.vz * dt; }
        let [p, q] = &mut self.o; let (dx, dz) = (q.x - p.x, q.z - p.z); let l = hypot(dx, dz).max(1e-6); if l < 2. * r { let (nx, nz) = (dx / l, dz / l); let u = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz; let e = (2. * r - l) / 2.; p.x -= nx * e; p.z -= nz * e; q.x += nx * e; q.z += nz * e; if u > 0. { let j = u * 0.98 + 0.5; p.vx -= nx * j; p.vz -= nz * j; q.vx += nx * j; q.vz += nz * j; b.dire(Evt { q: "choc", i: -1, f: b01(u / 8.), x: (p.x + q.x) / 2., z: (p.z + q.z) / 2., ..Evt::default() }); } }
        let t = self.o.map(|o| hypot(o.x, o.z) > Self::R + 0.12); tomber(b, t, 1.9, |i| self.o[i].tombe = 1e-6);
    }
    fn repos(&mut self, _: &mut Base, dt: f64) { for o in &mut self.o { if o.tombe > 0. { o.tombe += dt; } let f = exp(-dt * if o.tombe > 0. { 0.8 } else { 3. }); o.vx *= f; o.vz *= f; o.x += o.vx * dt; o.z += o.vz * dt; o.tient = false; o.c = 0.; } }
    fn robot(&mut self, b: &mut Base, i: usize, n: usize, m: &mut Memo) -> Main {
        let (o, q) = (self.o[i], self.o[1 - i]); let bord = hypot(o.x, o.z) > 1.75; if b.reste > 0. { return RIEN; } if m.lache > 0. { if o.c < m.lache { return OUI; } m.lache = 0.; m.w = Some(b.t + [0.75, 0.35, 0.12][n] * b.r.un()); return RIEN; } if b.t < m.w.unwrap_or(0.3) { return RIEN; }
        let (cx, cz) = if bord { (-o.x, -o.z) } else { (q.x + q.vx * 0.15 - o.x, q.z + q.vz * 0.15 - o.z) }; let e = *m.e.get_or_insert_with(|| b.r.flou([0.5, 0.27, 0.13][n])); if tour(atan2(cx, cz) - o.a + e).abs() < 0.05 { m.e = None; m.lache = if bord { 0.2 } else { borne(hypot(cx, cz) * 0.2 + b.r.un() * [0.5, 0.4, 0.3][n], 0.25, 0.95) }; return OUI; } RIEN
    }
}
/// l'un tombe, l'autre marque ; les deux : on recommence
fn tomber(b: &mut Base, t: [bool; 2], nul: f64, mut chute: impl FnMut(usize)) { if !t[0] && !t[1] { return; } for i in 0..2 { if t[i] { chute(i); b.dit("chute", i as i32); } } if t[0] && t[1] { b.dit("nul", -1); b.reste = nul; } else { b.point(t[0] as usize, 0.); } }

/* ── 2. La corde : tirer quand le cercle se referme, au-dessus de la boue ── */
/// p : −1, le joueur 0 a gagné ; 1, le joueur 1
pub struct Corde { pub p: f64, pub v: f64, pub coup: [f64; 2], pub glisse: [f64; 2], pub battre: f64, per: f64, k: i64, fait: [bool; 2], sonne: i64 }
impl Corde { fn nouveau(_: &mut Base) -> Self { Corde { p: 0., v: 0., coup: [0.; 2], glisse: [0.; 2], battre: 1.5, per: 0.95, k: 0, fait: [false; 2], sonne: -1 } }
    /// place du cercle : 1 au loin, 0 quand il faut tirer
    pub fn cercle(&self, t: f64) -> f64 { (self.battre - t) / self.per } }
impl Regle for Corde {
    fn jeu(&mut self, b: &mut Base, dt: f64, e: &[Geste; 2]) {
        for i in 0..2 { self.coup[i] = (self.coup[i] - dt * 2.6).max(0.); self.glisse[i] = (self.glisse[i] - dt * 2.2).max(0.); if e[i].n && !self.fait[i] { self.fait[i] = true; let d = (b.t - self.battre).abs(); let f = if d < 0.06 { 1. } else if d < 0.12 { 0.72 } else if d < 0.19 { 0.42 } else { 0. }; if f > 0. { self.v += qui(i) * f * 0.3; self.coup[i] = f; b.dire(Evt { q: "tire", i: i as i32, f, ..Evt::default() }); } else { self.v -= qui(i) * 0.07; self.glisse[i] = 1.; b.dit("glisse", i as i32); } } }
        if b.t > self.battre + 0.2 { self.per = (self.per * 0.975).max(0.56); self.battre += self.per; self.k += 1; self.fait = [false; 2]; } else if b.t > self.battre && self.sonne != self.k { self.sonne = self.k; b.dit("temps", -1); }
        self.p += self.v * dt * 2.3; self.v *= exp(-dt * 2.3); let g = (self.p > 0.) as usize; if self.p.abs() >= 1. { b.pts[g] = 1; b.dit("plouf", 1 - g as i32); b.finir(); } else if b.t >= b.duree { if self.p.abs() > 0.1 { b.pts[g] = 1; } b.finir(); }
    }
    fn robot(&mut self, b: &mut Base, _: usize, n: usize, m: &mut Memo) -> Main { if m.k != Some(self.k) { m.k = Some(self.k); m.a = Some(self.battre + b.r.flou([0.21, 0.14, 0.085][n]) + if b.r.un() < [0.1, 0.04, 0.01][n] { 0.3 } else { 0. }); } let a = m.a.unwrap(); Main { g: false, d: b.t >= a && b.t < a + 0.07 } }
}

/* ── 3. Les canards : ils tournent dans le bassin, on plonge l'hameçon au bon moment ── */
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Prise { Jaune, Or, Crabe }
/// la : balancement ; pris : par qui ; n : temps avant de revenir ; vu : il sort de l'eau
#[derive(Clone, Copy)] pub struct Canard { pub t: Prise, pub la: f64, pub pris: Option<usize>, n: f64, pub vu: f64, age: f64 }
#[derive(Clone, Copy, PartialEq)] pub enum Fil { Haut, Bas, Monte } #[derive(Clone, Copy)] pub struct Ligne { pub ph: Fil, pub u: f64, pub prise: Option<Prise>, pub pince: f64 }
pub struct Canards { pub a: f64, pub w: f64, sens: f64, vise: f64, tour: f64, pub c: Vec<Canard>, pub l: [Ligne; 2] }
impl Canards { pub const R: f64 = 1.95; pub const N: usize = 9;
    fn genre(b: &mut Base) -> Prise { let x = b.r.un(); if x < 0.16 { Prise::Crabe } else if x < 0.29 { Prise::Or } else { Prise::Jaune } }
    fn nouveau(b: &mut Base) -> Self { let a = b.r.h(0., 6.); let sens = if b.r.un() < 0.5 { 1. } else { -1. }; let c = (0..Self::N).map(|_| Canard { t: Self::genre(b), la: b.r.h(0., 1.), pris: None, n: 0., vu: 1., age: 0. }).collect(); Canards { a, w: 0., sens, vise: 0.75, tour: 7., c, l: [Ligne { ph: Fil::Haut, u: 0., prise: None, pince: 0. }; 2] } }
    pub fn angle(&self, j: usize) -> f64 { self.a + j as f64 / Self::N as f64 * 2. * PI } }
impl Regle for Canards {
    fn jeu(&mut self, b: &mut Base, dt: f64, e: &[Geste; 2]) {
        self.tour -= dt; if self.tour < 0. { self.tour = b.r.h(4., 7.); if b.r.un() < 0.55 { self.sens = -self.sens; b.dit("courant", -1); } self.vise = b.r.h(0.65, 1.) + b.t * 0.012; } self.w += (self.vise * self.sens - self.w) * (1. - exp(-dt * 1.4)); self.a += self.w * dt;
        for j in 0..Self::N { let x = cos(self.angle(j)); let c = &mut self.c[j]; if c.pris.is_some() { c.n -= dt; if c.n < 0. && x.abs() < 0.35 { c.pris = None; c.t = Self::genre(b); c.vu = 0.; } } else { c.vu = (c.vu + dt * 2.).min(1.); c.age = if c.t == Prise::Crabe { c.age + dt } else { 0. }; if c.age > 7. && x.abs() < 0.3 { c.t = Self::genre(b); c.age = 0.; c.vu = 0.; } } }
        for i in 0..2 { let q = if i > 0 { 0. } else { PI }; let mut l = self.l[i]; if l.pince > 0. { self.l[i].pince -= dt; continue; } match l.ph {
            Fil::Haut => if e[i].n { l.ph = Fil::Bas; l.u = 0.; b.dit("lance", i as i32); }
            Fil::Bas => { l.u += dt / 0.24; if l.u >= 1. { l.u = 1.; l.ph = Fil::Monte; let (mut m, mut p) = (0.4, None); for j in 0..Self::N { if self.c[j].pris.is_none() { let d = tour(self.angle(j) - q).abs() * Self::R; if d < m { m = d; p = Some(j); } } }
                if let Some(j) = p { let c = &mut self.c[j]; c.pris = Some(i); c.n = 1.5; l.prise = Some(c.t); let v = match c.t { Prise::Or => 3, Prise::Crabe => -1, _ => 1 }; b.pts[i] = (b.pts[i] + v).max(0); if v < 0 { l.pince = 0.9; } b.dire(Evt { q: if v < 0 { "crabe" } else { "prise" }, i: i as i32, v: v as f64, ..Evt::default() }); } else { l.prise = None; b.dit("rate", i as i32); } } }
            Fil::Monte => { l.u -= dt / if l.prise.is_some() { 0.5 } else { 0.62 }; if l.u <= 0. { l.u = 0.; l.ph = Fil::Haut; l.prise = None; } }
        } self.l[i] = l; }
    }
    fn robot(&mut self, b: &mut Base, i: usize, n: usize, m: &mut Memo) -> Main {
        let l = self.l[i]; let q = if i > 0 { 0. } else { PI }; if l.ph != Fil::Haut || l.pince > 0. { m.e = None; return RIEN; } let e = *m.e.get_or_insert_with(|| b.r.flou([0.62, 0.36, 0.2][n])); if b.t < m.w.unwrap_or(0.) { return RIEN; } let mut r = RIEN;
        for j in 0..Self::N { let c = self.c[j]; if c.pris.is_none() && (c.t != Prise::Crabe || *m.sot.get_or_insert_with(|| b.r.un() < [0.3, 0.12, 0.03][n])) { let d = tour(self.angle(j) + self.w * 0.24 - q) * Self::R + e; if d.abs() < 0.05 { r = OUI; m.w = Some(b.t + [0.9, 0.5, 0.15][n] * b.r.un() + 0.3); m.sot = None; } } } r
    }
}

/* ── 4. Les oreillers : frapper déséquilibre, parer renvoie, tenir la parade fatigue ── */
#[derive(Clone, Copy, PartialEq, Default)] pub enum Coup { #[default] Rien, Arme, Suite }
/// q : déséquilibre, tombe à 1 ; tg : depuis quand il pare ; dos : recul
#[derive(Clone, Copy, Default)] pub struct Lutteur { pub q: f64, pub ph: Coup, pub u: f64, pub garde: f64, tg: f64, pub sonne: f64, pub tombe: f64, pub dos: f64 }
#[derive(Default)] pub struct Oreillers { pub o: [Lutteur; 2] } impl Oreillers { pub const ARME: f64 = 0.36; pub const SUITE: f64 = 0.34; fn nouveau(b: &mut Base) -> Self { let mut t = Self::default(); t.manche(b); t } }
impl Regle for Oreillers {
    fn manche(&mut self, b: &mut Base) { self.o = Default::default(); b.dit("manche", -1); }
    fn jeu(&mut self, b: &mut Base, dt: f64, e: &[Geste; 2]) {
        let mut touche = [false; 2]; for (i, o) in self.o.iter_mut().enumerate() { o.dos *= exp(-dt * 5.); if o.sonne > 0. { o.sonne -= dt; o.garde = (o.garde - dt * 8.).max(0.); continue; }
            match o.ph { Coup::Arme => { o.u += dt; if o.u >= Self::ARME { o.ph = Coup::Suite; o.u = 0.; touche[i] = true; } } Coup::Suite => { o.u += dt; if o.u >= Self::SUITE { o.ph = Coup::Rien; } } _ => if e[i].nd { o.ph = Coup::Arme; o.u = 0.; o.garde = 0.; b.dit("arme", i as i32); } }
            let g = o.ph == Coup::Rien && e[i].g; o.garde = b01(o.garde + if g { dt * 14. } else { -dt * 10. }); o.tg = if g { o.tg + dt } else { 0. }; if o.tg > 0.55 { o.q += dt * 0.3; } else if o.ph == Coup::Rien && !g { o.q = (o.q - dt * 0.075).max(0.); } }
        let recul = |o: &mut Lutteur, d: f64| { o.q += d; o.dos = 1.; };
        if touche[0] && touche[1] { for o in &mut self.o { recul(o, 0.1); o.sonne = 0.2; } b.dit("double", -1); }
        else if touche[0] || touche[1] { let i = touche[1] as usize; let j = 1 - i; if self.o[j].garde > 0.5 { let o = &mut self.o[i]; recul(o, 0.22); o.sonne = 0.5; o.ph = Coup::Rien; self.o[j].tg = 0.; b.dit("pare", j as i32); } else { let o = &mut self.o[j]; recul(o, 0.34); if o.ph == Coup::Arme { o.ph = Coup::Rien; } o.sonne = 0.22; b.dit("touche", j as i32); } }
        let t = self.o.map(|o| o.q >= 1.); tomber(b, t, 2., |i| self.o[i].tombe = 1e-6);
    }
    fn repos(&mut self, _: &mut Base, dt: f64) { for o in &mut self.o { if o.tombe > 0. { o.tombe += dt; } o.garde = (o.garde - dt * 6.).max(0.); o.dos *= exp(-dt * 5.); if o.ph != Coup::Rien { o.u += dt; if o.u > 0.4 { o.ph = Coup::Rien; } } } }
    fn robot(&mut self, b: &mut Base, i: usize, n: usize, m: &mut Memo) -> Main {
        let (o, q) = (self.o[i], self.o[1 - i]); if b.reste > 0. || o.sonne > 0. { m.g = 0.; return RIEN; }
        if q.ph == Coup::Arme && !m.vu { m.vu = true; m.g = if b.r.un() < [0.25, 0.5, 0.85][n] { b.t + [0.26, 0.21, 0.13][n] + b.r.un() * 0.1 } else { 0. }; m.fin = b.t + 0.55; } if q.ph != Coup::Arme { m.vu = false; } if m.g > 0. && b.t >= m.g { if b.t < m.fin { return Main { g: o.ph == Coup::Rien, d: false }; } m.g = 0.; }
        if o.ph != Coup::Rien || m.g > 0. { return RIEN; } let mut w = m.w.unwrap_or_else(|| b.t + 0.5 + b.r.un() * [1.5, 1.1, 0.6][n]); if n == 2 && (q.sonne > 0.12 || q.ph == Coup::Suite && q.u < 0.1) { w = w.min(b.t + 0.08); } m.w = Some(w); if b.t >= w { m.w = Some(b.t + 0.35 + b.r.un() * [1.5, 1.1, 0.6][n]); return OUI; } RIEN
    }
}

/* ── 5. La course en sac : rebondir pile à l'arrivée au sol donne de l'élan ; appuyer en l'air fait trébucher ── */
/// air : où en est le saut ; x0, lg : départ et longueur ; tr : trébuche ; gr : grimpe la haie ; arr : heure d'arrivée
#[derive(Clone, Copy, Default)] pub struct Sauteur { pub x: f64, pub air: f64, pub x0: f64, pub lg: f64, pub sol: f64, pub elan: f64, pub tr: f64, pub gr: f64, pub haie: usize, attend: bool, rate: bool, pub arr: f64 }
#[derive(Default)] pub struct Sacs { pub o: [Sauteur; 2] }
impl Sacs { pub const L: f64 = 46.; pub const HAIES: [f64; 4] = [12., 22., 32., 40.]; pub const VOL: f64 = 0.44; fn nouveau(_: &mut Base) -> Self { Self::default() }
    fn saute(&mut self, b: &mut Base, i: usize, q: i32) {
        let autre = self.o[1 - i].x; let o = &mut self.o[i]; o.elan = match q { 2 => (o.elan + 1.).min(6.), 1 => (o.elan - 1.).max(0.), _ => 0. }; o.lg = 1. + 0.16 * o.elan + if q > 0 { borne((autre - o.x - 1.5) * 0.07, 0., 0.4) } else { 0. }; o.x0 = o.x;
        if let Some(h) = Self::HAIES.get(o.haie).filter(|h| o.x + o.lg > **h - 0.3) { if o.elan >= 2. { o.lg = o.lg.max(h + 0.4 - o.x); o.haie += 1; b.dit("haie", i as i32); } else { o.x = h - 0.4; o.gr = 0.75; o.elan = 0.; b.dit("grimpe", i as i32); return; } } o.air = 1e-6; o.attend = false; b.dire(Evt { q: "saut", i: i as i32, j: q as f64, k: o.elan as usize, ..Evt::default() });
    } }
impl Regle for Sacs {
    fn jeu(&mut self, b: &mut Base, dt: f64, e: &[Geste; 2]) {
        for i in 0..2 { let o = &mut self.o[i]; if o.arr > 0. { continue; } if o.tr > 0. { o.tr -= dt; o.sol = 0.; continue; } if o.gr > 0. { o.gr -= dt; if o.gr <= 0. { o.x = Self::HAIES[o.haie] + 0.35; o.haie += 1; o.sol = 0.; } continue; }
            if o.air > 0. { o.air += dt / Self::VOL; o.x = o.x0 + o.lg * o.air.min(1.); if e[i].n { if o.air > 0.76 { o.attend = true; } else if o.air > 0.12 { o.rate = true; } } if o.air >= 1. { o.air = 0.; o.sol = 0.; b.dit("pose", i as i32); if o.x >= Self::L { o.arr = b.t; b.dit("arrive", i as i32); continue; } if o.rate { o.rate = false; o.attend = false; o.tr = 0.7; o.elan = 0.; b.dit("trebuche", i as i32); } else if o.attend { self.saute(b, i, 2); } } }
            else { o.sol += dt; let s = o.sol; if e[i].n { self.saute(b, i, if s < 0.13 { 2 } else if s < 0.34 { 1 } else { 0 }); } } }
        let [p, q] = self.o; if p.arr > 0. && q.arr > 0. { b.devant(p.x, q.x, 0.02 - 1e-12); } else if p.arr > 0. || q.arr > 0. { b.pts[(p.arr <= 0.) as usize] = 1; b.finir(); } else if b.t >= b.duree { b.devant(p.x, q.x, 0.5); }
    }
    fn robot(&mut self, b: &mut Base, i: usize, n: usize, m: &mut Memo) -> Main {
        let o = self.o[i]; if o.tr > 0. || o.gr > 0. { m.a = None; return RIEN; } if o.air > 0. && m.s != Some(o.x0) { m.s = Some(o.x0); m.a = Some(b.t + (1. - o.air) * Self::VOL + 0.03 + b.r.flou([0.3, 0.17, 0.1][n]) + if b.r.un() < [0.12, 0.05, 0.015][n] { -0.2 } else { 0. }); } if o.air == 0. && m.a.is_none() { m.a = Some(b.t + 0.15 + b.r.un() * 0.15); }
        match m.a { Some(a) if b.t >= a => { if b.t > a + 0.06 { m.a = if o.air > 0. { Some(1e9) } else { None }; } Main { g: false, d: b.t < a + 0.05 } } _ => RIEN }
    }
}

/* ── 6. La chaise : on tourne en musique ; quand elle s'arrête, le premier assis marque ── */
/// joue : la musique ; assis : qui (2 : les deux) ; sol : temps par terre
pub struct Chaise { pub a: f64, pub n: i64, mus: f64, tm: f64, pub joue: bool, pub ralenti: f64, faux: f64, pub assis: i32, pub sol: [f64; 2], stop: f64 }
impl Chaise { pub const R: f64 = 1.75; fn nouveau(b: &mut Base) -> Self { let mut t = Chaise { a: 0., n: 0, mus: 0., tm: 0., joue: true, ralenti: 0., faux: -1., assis: -1, sol: [0.; 2], stop: 0. }; t.manche(b); t } }
impl Regle for Chaise {
    fn manche(&mut self, b: &mut Base) { self.n += 1; self.mus = b.r.h(2.6, 6.4) + if b.r.un() < 0.25 { 1.6 } else { 0. }; self.tm = 0.; self.joue = true; self.ralenti = 0.; self.faux = if self.n > 1 && b.r.un() < 0.6 { b.r.h(1.4, self.mus - 0.8) } else { -1. }; self.assis = -1; self.sol = [0.; 2]; b.dit("musique", -1); }
    fn jeu(&mut self, b: &mut Base, dt: f64, e: &[Geste; 2]) {
        self.tm += dt; for s in &mut self.sol { *s = (*s - dt).max(0.); }
        if self.joue { if self.faux > 0. && self.tm > self.faux { self.faux = -1.; self.ralenti = 0.75; b.dit("ralenti", -1); } self.ralenti = (self.ralenti - dt).max(0.); self.a += dt * if self.ralenti > 0. { 0.35 } else { 1.25 + self.n as f64 * 0.12 }; for i in 0..2 { if e[i].n && self.sol[i] == 0. { self.sol[i] = 1.15; b.dit("tropTot", i as i32); } } if self.tm >= self.mus { self.joue = false; self.stop = b.t; b.dit("silence", -1); } return; }
        let [x, y] = [0, 1].map(|i| e[i].n && self.sol[i] <= 0.); if x && y { b.dit("nul", -1); self.assis = 2; b.reste = 1.7; } else if x || y { self.assis = y as i32; b.dit("assis", self.assis); b.point(self.assis as usize, 0.); } else if b.t - self.stop > 5. { b.dit("nul", -1); b.reste = 1.4; }
    }
    fn robot(&mut self, b: &mut Base, i: usize, n: usize, m: &mut Memo) -> Main {
        if b.reste > 0. || self.sol[i] > 0. { return RIEN; } if self.joue { m.a = None; if self.ralenti > 0. && m.k != Some(self.n) { m.k = Some(self.n); if b.r.un() < [0.35, 0.2, 0.1][n] { m.b = b.t + 0.25; } } if m.b > 0. && b.t > m.b { m.b = 0.; return OUI; } return RIEN; }
        m.b = 0.; let a = *m.a.get_or_insert_with(|| b.t + [0.52, 0.36, 0.25][n] + b.r.un() * [0.32, 0.2, 0.13][n]); if b.t >= a { if b.t < a + 0.1 { return OUI; } m.a = Some(b.t + 0.1); } RIEN
    }
}

/* ── 7. Les lucioles : on court tout seul, on tourne à gauche ou à droite ── */
#[derive(Clone, Copy, Default)] pub struct Coureur { pub x: f64, pub z: f64, pub a: f64, pub v: f64, pub sonne: f64, pub prend: f64 }
/// ne : elle naît ; or : la grosse, qui vaut trois ; partie : attrapée pour de bon
#[derive(Clone, Copy, Default)] pub struct Luciole { pub x: f64, pub z: f64, pub a: f64, da: f64, pub or: bool, pub ne: f64, pub y: f64, pub partie: bool }
pub struct Lucioles { pub o: [Coureur; 2], pub l: Vec<Luciole>, or: f64 }
impl Lucioles { pub const R: f64 = 4.1;
    fn nouveau(b: &mut Base) -> Self { let mut t = Lucioles { o: [-1., 1.].map(|s| Coureur { x: s * 2.6, a: -s * PI / 2., ..Coureur::default() }), l: vec![], or: 11. }; for _ in 0..6 { let l = t.neuve(b, false); t.l.push(l); } t }
    fn neuve(&self, b: &mut Base, or: bool) -> Luciole { let mut k = 0; let (x, z) = loop { let a = b.r.h(0., 2. * PI); let r = sqrt(b.r.un()) * 3.7; let (x, z) = (cos(a) * r, sin(a) * r); k += 1; if k >= 20 || !self.o.iter().any(|o| hypot(o.x - x, o.z - z) < 1.3) { break (x, z); } }; let (x, z) = if or { (0., 0.) } else { (x, z) }; Luciole { x, z, a: b.r.h(0., 7.), da: 0., or, ne: 0., y: b.r.h(0.75, 1.15), partie: false } } }
impl Regle for Lucioles {
    fn jeu(&mut self, b: &mut Base, dt: f64, e: &[Geste; 2]) {
        for (i, o) in self.o.iter_mut().enumerate() { o.prend = (o.prend - dt * 3.).max(0.); if o.sonne > 0. { o.sonne -= dt; o.v *= exp(-dt * 6.); } else { let deux = e[i].g && e[i].d; o.v += (if deux { 1.2 } else { 2.75 } - o.v) * (1. - exp(-dt * 5.)); if !deux { o.a += (e[i].g as i32 - e[i].d as i32) as f64 * dt * 3.5; } } o.x += sin(o.a) * o.v * dt; o.z += cos(o.a) * o.v * dt; let l = hypot(o.x, o.z); if l > Self::R { o.x *= Self::R / l; o.z *= Self::R / l; let d = tour(atan2(-o.x, -o.z) - o.a); if d.abs() > 1.35 { o.a += d.signum() * dt * 3.2; } } }
        let [p, q] = &mut self.o; let (dx, dz) = (q.x - p.x, q.z - p.z); let l = hypot(dx, dz).max(1e-6); if l < 0.72 { let k = (0.72 - l) / 2. / l; p.x -= dx * k; p.z -= dz * k; q.x += dx * k; q.z += dz * k; if p.sonne <= 0. && q.sonne <= 0. && p.v + q.v > 2.5 { for o in [&mut *p, &mut *q] { o.sonne = 0.42; o.v = -2.2; } b.dire(Evt { q: "choc", i: -1, x: (p.x + q.x) / 2., z: (p.z + q.z) / 2., f: 0.5, ..Evt::default() }); } }
        self.or -= dt; if self.or < 0. { self.or = 11.; let l = self.neuve(b, true); self.l.push(l); b.dit("or", -1); }
        for j in (0..self.l.len()).rev() { let mut l = self.l[j]; if l.partie { continue; } l.ne = (l.ne + dt * 1.6).min(1.); l.da += (b.r.un() - 0.5) * dt * 40.; l.da *= exp(-dt * 2.); l.a += l.da * dt; let v = if l.or { 1.35 } else { 0.55 }; l.x += sin(l.a) * v * dt; l.z += cos(l.a) * v * dt; let q = hypot(l.x, l.z); if q > 3.7 { l.x *= 3.7 / q; l.z *= 3.7 / q; l.a = atan2(-l.x, -l.z) + (b.r.un() - 0.5); }
            if l.ne >= 1. { let d = self.o.map(|o| if o.sonne > 0. { 9. } else { hypot(o.x + sin(o.a) * 0.6 - l.x, o.z + cos(o.a) * 0.6 - l.z) }); let i = if d[0] < d[1] { 0 } else if d[1] < d[0] { 1 } else { (b.r.un() >= 0.5) as usize }; if d[i] < 0.5 { let v = if l.or { 3 } else { 1 }; b.pts[i] += v; self.o[i].prend = 1.; b.dire(Evt { q: "attrape", i: i as i32, v: v as f64, x: l.x, z: l.z, y: l.y, ..Evt::default() }); if l.or { l.partie = true; } else { l = self.neuve(b, false); } } } self.l[j] = l; }
    }
    fn robot(&mut self, b: &mut Base, i: usize, n: usize, m: &mut Memo) -> Main {
        let o = self.o[i]; let cap = |l: &Luciole| atan2(l.x - o.x, l.z - o.z) - o.a; let dist = |l: &Luciole| hypot(l.x - o.x, l.z - o.z);
        if b.t > m.w.unwrap_or(0.) { m.w = Some(b.t + [0.42, 0.24, 0.12][n]); let mut d = 99.; m.c = None; for (j, l) in self.l.iter().enumerate() { if l.partie { continue; } let k = (dist(l) + tour(cap(l)).abs() * 0.7) * if l.or { 0.5 } else { 1. } + b.r.un() * [2.4, 1., 0.3][n]; if k < d { d = k; m.c = Some(j); } } m.e = Some(b.r.flou([0.8, 0.4, 0.15][n])); }
        let Some(c) = m.c.map(|j| &self.l[j]) else { return RIEN }; let d = tour(cap(c) + m.e.unwrap_or(0.)); let gauche = d > 0.; let mut r = RIEN; if d.abs() > 0.16 { r = Main { g: gauche, d: !gauche }; } if n > 0 && dist(c) < 1.2 && d.abs() > 1.2 { r = Main { g: true, d: true }; } if r.g && r.d && (b.t * 6.) as i64 % 2 != 0 { r = Main { g: gauche, d: !gauche }; } r
    }
}

/* ── 8. La tarte : la renvoyer pile au bon moment, de plus en plus vite ── */
#[derive(Clone, Copy, Default)] pub struct Cible { pub bras: f64, pub rate: f64, pub creme: f64, pub frappe: f64 }
/// vers : à qui elle va ; u : où elle en est ; vol : durée du vol ; de : qui l'a renvoyée
pub struct Tarte { pub vers: usize, temps: f64, pub vol: f64, pub u: f64, n: i64, pub haut: f64, pub de: i32, pub o: [Cible; 2] }
impl Tarte { fn nouveau(b: &mut Base) -> Self { let vers = (b.r.un() >= 0.5) as usize; let mut t = Tarte { vers, temps: 0., vol: 0., u: 0., n: 0, haut: 0., de: -1, o: Default::default() }; t.manche(b); t } }
impl Regle for Tarte {
    fn manche(&mut self, b: &mut Base) { let vers = 1 - self.vers; *self = Tarte { vers, temps: 1.25, vol: 1.5, u: 0., n: 0, haut: 1.6, de: -1, o: Default::default() }; b.dit("sert", vers as i32); }
    fn jeu(&mut self, b: &mut Base, dt: f64, e: &[Geste; 2]) {
        self.u += dt / self.vol; let reste = (1. - self.u) * self.vol; for o in &mut self.o { o.bras = (o.bras - dt * 3.2).max(0.); o.frappe = (o.frappe - dt * 3.).max(0.); if o.rate > 0. { o.rate -= dt; } }
        for i in 0..2 { if e[i].n && self.o[i].rate <= 0. { let o = &mut self.o[i]; o.bras = 1.; if i != self.vers || reste > 0.19 { o.rate = 0.42; b.dit("vide", i as i32); } else { let q = if reste.abs() < 0.075 { 2 } else { (reste > 0.) as usize }; self.n += 1; self.temps = (self.temps * 0.925).max(0.46); self.vol = self.temps * [1., 1.22, 0.8][q]; self.haut = [0.9, 1.7, 0.35][q]; self.u = 0.; self.de = i as i32; self.vers = 1 - i; o.frappe = 1.; b.dire(Evt { q: "renvoie", i: i as i32, j: q as f64, k: self.n as usize, ..Evt::default() }); return; } } }
        if reste < -0.13 { let i = self.vers; self.o[i].creme = 1.; b.dit("creme", i as i32); b.point(1 - i, 0.); }
    }
    fn robot(&mut self, b: &mut Base, i: usize, n: usize, m: &mut Memo) -> Main { if b.reste > 0. || self.vers != i { m.k = Some(-1); return RIEN; } if m.k != Some(self.n) { m.k = Some(self.n); let vite = b01((1. - self.vol) * 1.1); m.a = Some(b.t + (1. - self.u) * self.vol + b.r.flou([0.21, 0.145, 0.105][n] * (1. + vite * [0.7, 0.75, 0.8][n])) + if b.r.un() < [0.07, 0.03, 0.01][n] { 0.3 } else { 0. }); } let a = m.a.unwrap(); Main { g: false, d: b.t >= a && b.t < a + 0.06 } }
}

/* ── 9. La luge : deux boutons pour tourner, une pente en miroir, éviter les sapins ── */
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Sorte { Sapin, Neige, Roche } #[derive(Clone, Copy)] pub struct Obstacle { pub x: f64, pub y: f64, pub t: Sorte }
/// c : de combien elle tourne ; vus, pris : les obstacles et les flocons déjà touchés
#[derive(Clone, Default)] pub struct Lugeur { pub x: f64, pub y: f64, pub v: f64, pub c: f64, pub choc: f64, pub bonus: f64, vus: Vec<bool>, pub pris: Vec<bool> }
pub struct Luge { pub o: [Lugeur; 2], pub obs: Vec<Obstacle>, pub fl: Vec<[f64; 2]>, tc: f64 }
impl Luge { pub const L: f64 = 270.; pub const W: f64 = 5.2;
    /// la pente est la même des deux côtés : chaque obstacle a son reflet
    fn nouveau(b: &mut Base) -> Self {
        let (mut obs, mut fl, mut y, mut k) = (vec![], vec![], 26., 0); while y < Self::L - 14. { let x = b.r.h(0.9, 4.7); let q = b.r.un(); let t = if q < 0.5 { Sorte::Sapin } else if q < 0.78 { Sorte::Neige } else { Sorte::Roche }; if b.r.un() < 0.28 { obs.push(Obstacle { x: 0., y, t }); } else { obs.push(Obstacle { x, y, t }); obs.push(Obstacle { x: -x, y, t }); } if k % 2 > 0 { let f = b.r.h(0.8, 4.4); fl.push([f, y + 4.5]); fl.push([-f, y + 4.5]); } y += b.r.h(8.5, 12.) - y * 0.009; k += 1; }
        Luge { o: [-1., 1.].map(|s| Lugeur { x: s * 1.6, vus: vec![false; obs.len()], pris: vec![false; fl.len()], ..Lugeur::default() }), obs, fl, tc: 0. }
    } }
impl Regle for Luge {
    fn jeu(&mut self, b: &mut Base, dt: f64, e: &[Geste; 2]) {
        // l'écart est relevé avant de bouger : sinon le second joueur profiterait d'un pas d'avance
        let ecart = self.o[1].y - self.o[0].y; for (i, o) in self.o.iter_mut().enumerate() { let d = (e[i].d as i32 - e[i].g as i32) as f64; let av = if i > 0 { -ecart } else { ecart }; o.c += (d - o.c) * (1. - exp(-dt * 7.)); if o.choc > 0. { o.choc -= dt; o.v += (3. - o.v) * (1. - exp(-dt * 5.)); } else { o.bonus = (o.bonus - dt).max(0.); o.v += ((11.2 + if o.bonus > 0. { 4.2 } else { 0. } + borne(av * 0.16, 0., 1.5)) * (1. - o.c.abs() * 0.05) - o.v) * (1. - exp(-dt * 1.7)); } o.x += o.c * 5.4 * dt * b01(o.v / 7.); o.y += o.v * dt; if o.x.abs() > Self::W { o.x = o.x.signum() * Self::W; o.v *= exp(-dt * 1.6); }
            for (k, q) in self.obs.iter().enumerate() { if o.choc <= 0. && !o.vus[k] && (q.y - o.y).abs() < 0.7 && (q.x - o.x).abs() < if q.t == Sorte::Sapin { 0.82 } else { 0.9 } { o.vus[k] = true; o.choc = 0.85; o.bonus = 0.; b.dire(Evt { q: "choc", i: i as i32, k, ..Evt::default() }); } } for (k, f) in self.fl.iter().enumerate() { if !o.pris[k] && (f[1] - o.y).abs() < 0.8 && (f[0] - o.x).abs() < 0.95 { o.pris[k] = true; o.bonus = 1.1; b.dire(Evt { q: "flocon", i: i as i32, k, ..Evt::default() }); } } }
        let [p, q] = &mut self.o; if (p.y - q.y).abs() < 1.5 && (p.x - q.x).abs() < 1.05 { let d = (1.05 - (p.x - q.x).abs()) / 2. * if p.x < q.x { 1. } else { -1. }; p.x -= d; q.x += d; if b.t > self.tc { self.tc = b.t + 0.5; b.dit("coude", -1); } p.c -= d * 2.; q.c += d * 2.; }
        if p.y >= Self::L || q.y >= Self::L { let egal = p.y >= Self::L && q.y >= Self::L; b.devant(p.y, q.y, if egal { 0.02 - 1e-12 } else { -1. }); } else if b.t >= b.duree { b.devant(p.y, q.y, 0.5); }
    }
    fn robot(&mut self, b: &mut Base, i: usize, n: usize, m: &mut Memo) -> Main {
        let o = &self.o[i]; if b.t < m.w.unwrap_or(0.) { return m.bt; } m.w = Some(b.t + [0.3, 0.2, 0.07][n]); let vue = [7., 9.5, 15.][n]; let (mut cible, mut mieux) = (0., 1e9);
        for k in -10..=10 { let x = k as f64 * qui(i) * 0.48; let mut c = (x - o.x).abs() * 0.28 + b.r.un() * [1.5, 0.9, 0.1][n]; for q in &self.obs { let d = q.y - o.y; if d > -0.5 && d < vue && (q.x - x).abs() < 1.3 { c += (1.35 - (q.x - x).abs()) * 14. / (1. + d * 0.15); } if d > 0. && d < 4. && (q.x - o.x) * (q.x - x) < 0. { c += 3.; } } for f in &self.fl { let d = f[1] - o.y; if d > 0. && d < vue && (f[0] - x).abs() < 0.8 { c -= [0.6, 1.1, 2.4][n]; } } if x.abs() > 4.6 { c += 1.; } if c < mieux { mieux = c; cible = x; } }
        let d = cible - o.x - o.c * 0.5; m.bt = Main { g: d < -0.25, d: d > 0.25 }; m.bt
    }
}

/* ── 10. Le ballon : souffler le plus gros sans qu'il éclate ; lâcher, c'est faire le nœud ── */
#[derive(Clone, Copy, PartialEq)] pub enum Air { Pret, Souffle, Noue, Pan } /// v : grosseur ; tr : tremblement, tout près d'éclater
#[derive(Clone, Copy)] pub struct Gonfle { pub v: f64, pub ph: Air, pub tr: f64 }
pub struct Ballon { lim: f64, tm: f64, pub o: [Gonfle; 2] } impl Ballon { fn nouveau(b: &mut Base) -> Self { let mut t = Ballon { lim: 0., tm: 0., o: [Gonfle { v: 0.12, ph: Air::Pret, tr: 0. }; 2] }; t.manche(b); t } }
impl Regle for Ballon {
    fn manche(&mut self, b: &mut Base) { self.lim = b.r.h(0.5, 1.); self.tm = 0.; self.o = [Gonfle { v: 0.12, ph: Air::Pret, tr: 0. }; 2]; b.dit("manche", -1); }
    fn jeu(&mut self, b: &mut Base, dt: f64, e: &[Geste; 2]) {
        self.tm += dt; for (i, o) in self.o.iter_mut().enumerate() { let q = match o.ph { Air::Pret if e[i].n => { o.ph = Air::Souffle; "souffle" } Air::Pret if self.tm > 4. => { o.ph = Air::Noue; "noue" } Air::Souffle => { o.v += dt * (0.2 + 0.1 * o.v); o.tr = b01((o.v - self.lim + 0.2) / 0.2); if o.v >= self.lim { o.ph = Air::Pan; "pan" } else if !e[i].b { o.ph = Air::Noue; "noue" } else { continue } } _ => continue }; b.dire(Evt { q, i: i as i32, v: o.v, ..Evt::default() }); }
        let f = |o: &Gonfle| matches!(o.ph, Air::Noue | Air::Pan); let [p, q] = &self.o; if f(p) && f(q) { let v = |o: &Gonfle| if o.ph == Air::Pan { -1. } else { o.v }; let (x, y) = (v(p), v(q)); if (x - y).abs() < 0.004 { b.dit("nul", -1); b.reste = 1.8; } else { b.point((x <= y) as usize, x.max(y)); } }
    }
    fn robot(&mut self, b: &mut Base, i: usize, n: usize, m: &mut Memo) -> Main {
        let (o, q) = (self.o[i], self.o[1 - i]); if b.reste > 0. { m.v = None; m.p = None; return RIEN; } if o.ph == Air::Pret { m.v = None; let w = *m.w.get_or_insert_with(|| b.t + 0.25 + b.r.un() * 0.4); return Main { g: false, d: b.t > w }; } m.w = None;
        let v = *m.v.get_or_insert_with(|| { let [x, y] = [[0.3, 1.], [0.5, 1.1], [1.1, 1.2]][n]; b.r.h(x, y) }); let p = *m.p.get_or_insert_with(|| { let [x, y] = [[0.1, 1.5], [0.4, 1.2], [0.66, 1.04]][n]; b.r.h(x, y) }); if o.ph != Air::Souffle { return RIEN; }
        let mut but = v; if q.ph == Air::Noue { but = (q.v + 0.03).max(0.2).min(if n > 0 { 2. } else { v.max(0.3) }); } else if q.ph == Air::Pan { but = 0.; } if o.tr > p && !(q.ph == Air::Noue && q.v > o.v) { but = 0.; } Main { g: false, d: o.v < but }
    }
}

/* ── 11. Un, deux, trois, neige : avancer dans le dos du hibou, ne plus bouger quand il regarde ── */
#[derive(Clone, Copy, PartialEq)] pub enum Hibou { Dos, Tourne, Voit } #[derive(Clone, Copy, Default)] pub struct Marcheur { pub x: f64, pub v: f64, pub vu: f64, pub x0: f64 }
pub struct Neige { pub o: [Marcheur; 2], pub ph: Hibou, pub u: f64, pub d: f64, n: i64 } impl Neige { pub const L: f64 = 13.; fn nouveau(b: &mut Base) -> Self { Neige { o: Default::default(), ph: Hibou::Dos, u: 0., d: b.r.h(1.6, 2.6), n: 0 } } }
impl Regle for Neige {
    fn jeu(&mut self, b: &mut Base, dt: f64, e: &[Geste; 2]) {
        self.u += dt; if self.u >= self.d { self.u = 0.; match self.ph { Hibou::Dos => { self.ph = Hibou::Tourne; self.d = (0.55 - self.n as f64 * 0.02).max(0.34); b.dit("tourne", -1); } Hibou::Tourne => { self.ph = Hibou::Voit; self.d = b.r.h(0.8, 1.5); self.n += 1; b.dit("voit", -1); } Hibou::Voit => { self.ph = Hibou::Dos; self.d = b.r.h(0.9, 2.7); b.dit("dos", -1); } } }
        for (i, o) in self.o.iter_mut().enumerate() { if o.vu > 0. { o.vu -= dt; o.x = (o.x0 - 2.4 * b01((0.9 - o.vu) / 0.7)).max(0.); o.v = 0.; continue; } let t = e[i].b; o.v += (if t { 1.75 } else { 0. } - o.v) * (1. - exp(-dt * if t { 4. } else { 11. })); if !t && o.v < 0.03 { o.v = 0.; } o.x += o.v * dt; if self.ph == Hibou::Voit && self.u > 0.06 && o.v > 0.3 { o.vu = 0.9; o.x0 = o.x; o.v = 0.; b.dit("vu", i as i32); } }
        let [p, q] = self.o; if p.x >= Self::L || q.x >= Self::L { b.devant(p.x, q.x, 0.004); } else if b.t >= b.duree { b.devant(p.x, q.x, 0.3); }
    }
    fn robot(&mut self, b: &mut Base, _: usize, n: usize, m: &mut Memo) -> Main { let d = match self.ph {
        Hibou::Dos => { if m.k != Some(self.n) { m.k = Some(self.n); m.a = Some(b.t + [0.5, 0.28, 0.16][n] * (0.6 + b.r.un() * 0.8)); m.s = None; m.peur = if b.r.un() < [0.35, 0.3, 0.1][n] { b.t + b.r.h(0.8, 1.7) } else { 1e9 }; } b.t >= m.a.unwrap() && b.t < m.peur }
        Hibou::Tourne => { let s = *m.s.get_or_insert_with(|| b.t + [0.3, 0.235, 0.19][n] + b.r.un() * [0.32, 0.22, 0.16][n]); b.t < s && b.t < m.peur } Hibou::Voit => m.s.is_some_and(|s| b.t < s) }; Main { g: false, d } }
}
