//! La bille : petits pas de temps, contacts francs, batteurs qui poussent vraiment. Aucun dessin ici.
use crate::plateau::*; use libm::{atan2, cos, hypot, sin}; use vivant::*;
pub const PAS: f64 = 1. / 960.;
/// un bond dans les airs, sans contact, jusqu'à un point du plateau
#[derive(Clone, Copy, Debug)] pub struct Vol { x0: f64, y0: f64, h0: f64, x: f64, y: f64, d: f64, haut: f64, t: f64, vx: f64, vy: f64 }
#[derive(Clone, Copy, Debug)] pub enum Mode { Libre, Rail { s: f64, vs: f64, dx: f64, dy: f64 }, Vol(Vol), /// portée par la grande roue
    Tenu }
/// en grande roue : depuis quand, dans quelle nacelle, et où en était la roue
#[derive(Clone, Copy, Debug)] pub struct Voyage { pub t: f64, pub n: Option<usize>, pub a: f64 }
#[derive(Clone, Copy, Debug)] pub struct Bille { pub id: u32, pub x: f64, pub y: f64, pub h: f64, pub vx: f64, pub vy: f64, pub couloir: bool, pub mode: Mode, ax: f64, ay: f64, fige: f64, coups: f64, /// part toute seule du lanceur
    pub auto: bool, pub roue: Option<Voyage> }
impl Bille { pub fn libre(&self) -> bool { matches!(self.mode, Mode::Libre) } }
#[derive(Clone, Copy, Debug)] pub struct Bat { pub s: f64, pub a: f64, pub w: f64, pub on: bool, attend: u32 }
#[derive(Clone, Copy, Debug, Default)] pub struct Cible { pub bas: bool, pub leve: bool }
/// ce qui vient d'arriver : à quelle bille, où
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Quoi { Lance(f64), Batteur { v: f64, monte: bool }, Mur(f64), Borne, Fronde(usize), Billes, /// laquelle, combien de son stand sont couchées
    Cible(usize, usize), Bumper(usize, f64), Lettre(usize), Rampe, Roue, Trampo(usize), /// combien de billes restent
    Perdue(usize), Coincee, Sortie, Secousse }
#[derive(Clone, Copy, Debug)] pub struct Fait { pub quoi: Quoi, pub id: u32, pub x: f64, pub y: f64, pub h: f64 }
pub struct Physique { pub billes: Vec<Bille>, pub bat: [Bat; 2], pub cibles: [Cible; 6], pub trampo: [bool; 2], pub t: f64, reste: f64, pub faits: Vec<Fait>, parois: Vec<Trait>, traits: [Trait; 6], pub rail: Rail, de: De, suite: u32 }

/// choc contre une surface de normale (nx, ny), qui avance à (sx, sy) ; rend la vitesse du choc
#[allow(clippy::too_many_arguments)] fn choc(b: &mut Bille, nx: f64, ny: f64, pen: f64, e: f64, sx: f64, sy: f64) -> f64 {
    b.x += nx * pen; b.y += ny * pen; let (rx, ry) = (b.vx - sx, b.vy - sy); let vn = rx * nx + ry * ny; if vn >= 0. { return 0.; }
    let k = if vn > -1.2 { 0. } else { e }; let f = 0.012; b.vx -= (1. + k) * vn * nx; b.vy -= (1. + k) * vn * ny; let (tx, ty) = (-ny, nx); let vt = rx * tx + ry * ty; b.vx -= vt * f * tx; b.vy -= vt * f * ty; -vn
}
/// contre une paroi ; aucun : pas de contact
fn trait_(b: &mut Bille, s: &Trait) -> Option<f64> {
    let (dx, dy) = (s.b.0 - s.a.0, s.b.1 - s.a.1); let u = b01(((b.x - s.a.0) * dx + (b.y - s.a.1) * dy) / (dx * dx + dy * dy)); let (nx, ny) = (b.x - s.a.0 - dx * u, b.y - s.a.1 - dy * u); let d2 = nx * nx + ny * ny; let r = s.r + RB; if d2 >= r * r { return None; }
    if let Some((x, y)) = s.sens { let c = (b.x - s.a.0) * x + (b.y - s.a.1) * y; if c < 0. || b.vx * x + b.vy * y > 0. { return None; } let v = choc(b, x, y, r - c, s.e, 0., 0.); return (v > 0.).then_some(v); }
    let d = d2.sqrt().max(1e-6); Some(choc(b, nx / d, ny / d, r - d, s.e, 0., 0.))
}
impl Physique {
    pub fn nouvelle(graine: u64) -> Physique { let bat = |s| Bat { s, a: BATTEUR.bas, w: 0., on: false, attend: 0 }; Physique { billes: vec![], bat: [bat(-1.), bat(1.)], cibles: Default::default(), trampo: [true; 2], t: 0., reste: 0., faits: vec![], parois: parois(), traits: std::array::from_fn(cible), rail: Rail::nouveau(), de: De::nouveau(graine), suite: 0 } }
    pub fn bille(&mut self, x: f64, mut y: f64) -> &mut Bille { while self.billes.iter().any(|b| hypot(b.x - x, b.y - y) < 2. * RB) { y += 0.6; } self.suite += 1; self.billes.push(Bille { id: self.suite, x, y, h: RB, vx: 0., vy: 0., couloir: x > 5.2, mode: Mode::Libre, ax: x, ay: y, fige: 0., coups: 0., auto: false, roue: None }); self.billes.last_mut().unwrap() }
    pub fn trouve(&mut self, id: u32) -> Option<&mut Bille> { self.billes.iter_mut().find(|b| b.id == id) }
    /// la bille posée sur le lanceur
    pub fn attend(&self) -> Option<&Bille> { self.billes.iter().find(|b| b.libre() && b.x > 5.2 && b.y < DEPART.1 + 0.1 && b.vy.abs() < 1.) }
    pub fn lancer(&mut self, id: u32, force: f64) { let Some(b) = self.trouve(id) else { return }; b.vy = 20.5 + 10.5 * force; b.vx = 0.; let b = *b; self.dire(&b, Quoi::Lance(force)); }
    #[allow(clippy::too_many_arguments)] pub fn vol(b: &mut Bille, x: f64, y: f64, d: f64, haut: f64, vx: f64, vy: f64) { b.mode = Mode::Vol(Vol { x0: b.x, y0: b.y, h0: b.h, x, y, d, haut, t: 0., vx, vy }); b.vx = 0.; b.vy = 0.; }
    fn dire(&mut self, b: &Bille, quoi: Quoi) { self.faits.push(Fait { quoi, id: b.id, x: b.x, y: b.y, h: b.h }); }
    fn mur(&mut self, b: &Bille, v: f64) { if v > 4. { self.dire(b, Quoi::Mur(v)); } }
    /// ajoute du temps ; puis un appel à `un` par petit pas, tant qu'il rend vrai
    pub fn ajouter(&mut self, dt: f64) { self.reste = (self.reste + dt).min(0.1); }
    fn batteur(&mut self, b: &mut Bille, i: usize) {
        let f = self.bat[i]; let q = &BATTEUR; let (px, cx, cy) = (f.s * q.x, -f.s * cos(f.a), sin(f.a)); let (qx, qy) = (b.x - px, b.y - q.y); let u = b01((qx * cx + qy * cy) / q.l); let (nx, ny) = (qx - cx * u * q.l, qy - cy * u * q.l); let d = hypot(nx, ny).max(1e-6); let r = RB + q.r0 + (q.r1 - q.r0) * u; if d >= r { return; }
        let w = -f.s * f.w; let (x, y) = (cx * u * q.l, cy * u * q.l); let v = choc(b, nx / d, ny / d, r - d, if f.w > 0. { 0.28 } else { 0.34 }, -w * y, w * x); if v > 3. { self.dire(b, Quoi::Batteur { v, monte: f.w > 0. }); }
    }
    fn replacer(b: &mut Bille) { (b.x, b.y) = DEPART; b.couloir = true; (b.vx, b.vy) = (0., 0.); b.fige = 0.; b.coups = 0.; b.mode = Mode::Libre; b.auto = true; }
    /// une bille qui roule ; faux : elle est perdue
    fn libre(&mut self, b: &mut Bille, dt: f64) -> bool {
        b.vy -= G * dt; let v = hypot(b.vx, b.vy); let k = (1. - 0.06 * dt).min(VMAX / if v > 0. { v } else { 1. }); b.vx *= k; b.vy *= k; let y0 = b.y; b.x += b.vx * dt; b.y += b.vy * dt; b.h = RB;
        if b.x < GAUCHE + RB { let p = GAUCHE + RB - b.x; let v = choc(b, 1., 0., p, 0.42, 0., 0.); self.mur(b, v); } if b.x > DROITE - RB { let p = b.x - DROITE + RB; let v = choc(b, -1., 0., p, 0.3, 0., 0.); self.mur(b, v); }
        if b.y > 12.2 { b.couloir = false; } else if b.y < 12. { if b.couloir { if b.x < 5.2 + RB { let p = 5.2 + RB - b.x; let v = choc(b, 1., 0., p, 0.3, 0., 0.); self.mur(b, v); } } else if b.x > 5. - RB { let p = b.x - 5. + RB; let v = choc(b, -1., 0., p, 0.42, 0., 0.); self.mur(b, v); } }
        if b.y > ARCHE.1 { let (dx, dy) = (b.x - ARCHE.0, b.y - ARCHE.1); let d = hypot(dx, dy); let m = ARCHE.2 - RB; if d > m { let v = choc(b, -dx / d, -dy / d, d - m, 0.25, 0., 0.); self.mur(b, v); } }
        for i in 0..self.parois.len() { let s = self.parois[i]; let Some(v) = trait_(b, &s) else { continue }; if s.nom == Nom::Fronde && v > 2.2 { let l = hypot(1.9, 0.95); b.vx += -s.cote * 1.9 / l * 9.; b.vy += 0.95 / l * 9. + self.de.entre(-1., 1.); self.dire(b, Quoi::Fronde((s.cote > 0.) as usize)); } else if s.nom == Nom::Borne && v > 1. { self.dire(b, Quoi::Borne); } else { self.mur(b, v); } }
        for i in 0..6 { let c = self.cibles[i]; if c.bas && c.leve { let (x, y) = CIBLES[i]; let pres = |q: &Bille| hypot(q.x - x, q.y - y) < 1.; if !pres(b) && !self.billes.iter().any(|q| q.id != b.id && pres(q)) { self.cibles[i] = Cible::default(); } } else if !c.bas && trait_(b, &self.traits[i]).is_some_and(|v| v > 0.8) { self.cibles[i].bas = true; let k = i / 3 * 3; let n = self.cibles[k..k + 3].iter().filter(|c| c.bas).count(); self.dire(b, Quoi::Cible(i, n)); } }
        for (i, q) in BUMPERS.iter().enumerate() { let (dx, dy) = (b.x - q.0, b.y - q.1); let d = hypot(dx, dy).max(1e-6); let m = q.2 + RB; if d >= m { continue; } choc(b, dx / d, dy / d, m - d, 0.5, 0., 0.); let a = atan2(dy, dx) + self.de.entre(-0.12, 0.12); let k = if i > 0 { 12.5 } else { 14. }; b.vx = b.vx * 0.45 + cos(a) * k; b.vy = b.vy * 0.45 + sin(a) * k; self.dire(b, Quoi::Bumper(i, a)); }
        for i in 0..2 { self.batteur(b, i); }
        for (i, l) in LETTRES.iter().enumerate() { if (y0 >= l.1) != (b.y >= l.1) && (b.x - l.0).abs() < 0.55 { self.dire(b, Quoi::Lettre(i)); } }
        if b.y > RAMPE.1 + 0.4 && b.y < RAMPE.1 + 2. && (b.x - RAMPE.0).abs() < 0.5 && b.vy > 0. { let p = self.rail.pts[0]; b.mode = Mode::Rail { s: 0., vs: borne(v * 0.7, 8., 13.), dx: b.x - p[0], dy: b.y - p[1] }; self.dire(b, Quoi::Rampe); return true; }
        if b.y > GARE.1 + 0.8 && b.y < GARE.1 + 2. && (b.x - GARE.0).abs() < 0.5 { b.mode = Mode::Tenu; (b.vx, b.vy) = (0., 0.); b.roue = Some(Voyage { t: 0., n: None, a: 0. }); self.dire(b, Quoi::Roue); return true; }
        for (i, t) in TRAMPO.iter().enumerate() { if self.trampo[i] && b.vy < 0. && (b.x - t.0).abs() < 0.5 && b.y < t.1 + RB && b.y > t.1 - 0.3 { self.trampo[i] = false; let s = t.0.signum(); let x = s * (1.2 - self.de.entre(0.6, 1.6)); Self::vol(b, x, 8.6, 0.85, 2.6, 0., -1.); self.dire(b, Quoi::Trampo(i)); } }
        if b.y < 0.35 && b.x < 5. { return false; }
        if !(b.x.abs() < 7. && b.y > -1. && b.y < 19.) { self.dire(b, Quoi::Sortie); Self::replacer(b); return true; } // ne doit jamais arriver
        // bille immobile : une petite secousse, puis retour au lanceur
        if (b.x - b.ax).abs() + (b.y - b.ay).abs() > 0.6 { b.ax = b.x; b.ay = b.y; b.fige = 0.; b.coups = (b.coups - dt).max(0.); }
        else if !(b.x > 5.2 && b.y < 2.) && !self.bat.iter().any(|f| f.on) { b.fige += dt; if b.fige > 2.5 { b.fige = 0.; b.coups += 1.; if b.coups > 3. { self.dire(b, Quoi::Coincee); Self::replacer(b); } else { b.vx += self.de.entre(-6., 6.); b.vy += self.de.entre(5., 10.); self.dire(b, Quoi::Secousse); } } } true
    }
    pub fn un(&mut self) -> bool {
        if self.reste < PAS { return false; } self.reste -= PAS; let dt = PAS; self.t += dt; let q = &BATTEUR;
        for f in &mut self.bat { let but = if f.on { q.haut } else { q.bas }; if f.a == but { f.w = 0.; } else { f.w = if f.on { q.monte } else { -q.descend }; f.a += f.w * dt; if if f.on { f.a >= but } else { f.a <= but } { f.a = but; } } }
        let mut i = 0; while i < self.billes.len() {
            let mut b = self.billes[i]; match b.mode {
                Mode::Libre => if !self.libre(&mut b, dt) { self.billes.remove(i); let n = self.billes.len(); self.dire(&b, Quoi::Perdue(n)); continue; }
                Mode::Rail { mut s, mut vs, dx, dy } => { b.couloir = false; let h0 = b.h; s += vs * dt; let [x, y, h] = self.rail.sur(s); let q = (1. - s / 1.2).max(0.); b.x = x + dx * q; b.y = y + dy * q; b.h = h + (RB + 0.05) * s.min(1.); vs = borne(vs + (h0 - b.h) * 1.7 + (11. - vs) * 0.5 * dt, 8.5, 17.); b.mode = if s >= self.rail.long { b.vx = 0.; b.vy = -5.; Mode::Libre } else { Mode::Rail { s, vs, dx, dy } }; }
                Mode::Vol(mut v) => { b.couloir = false; v.t += dt; let u = (v.t / v.d).min(1.); b.x = v.x0 + (v.x - v.x0) * u; b.y = v.y0 + (v.y - v.y0) * u; b.h = v.h0 + (RB - v.h0) * u + 4. * v.haut * u * (1. - u); b.mode = if u >= 1. { b.vx = v.vx; b.vy = v.vy; Mode::Libre } else { Mode::Vol(v) }; }
                Mode::Tenu => {}
            } self.billes[i] = b; i += 1;
        }
        for i in 0..self.billes.len() { for j in i + 1..self.billes.len() { let (mut a, mut b) = (self.billes[i], self.billes[j]); if !a.libre() || !b.libre() { continue; } let (dx, dy) = (b.x - a.x, b.y - a.y); let d = hypot(dx, dy); if d >= 2. * RB { continue; } let (nx, ny) = if d > 0. { (dx / d, dy / d) } else { (1., 0.) }; let p = (2. * RB - d) / 2.; a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p; let v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if v < 0. { let k = v * 0.92; a.vx += k * nx; a.vy += k * ny; b.vx -= k * nx; b.vy -= k * ny; if v < -3. { self.dire(&a, Quoi::Billes); } } self.billes[i] = a; self.billes[j] = b; } } true
    }
    /// joueur automatique : lève le batteur quand la bille arrive dessus. À appeler une fois par image
    pub fn robot(&mut self, adresse: f64) { let t = self.t; for f in &mut self.bat { let b = self.billes.iter().find(|b| b.libre() && b.x * f.s > -0.25 && b.x.abs() < 2.3 && b.y < 3.5 && b.y > 1.4 && b.vy < 4.); if f.attend > 0 { f.attend -= 1; f.on = f.attend > 6; } else if b.is_some_and(|b| b.x.abs() < 1.5 + 0.3 * sin(t * 7.)) && self.de.un() < 0.55 * adresse { f.on = true; f.attend = 16; } else { f.on = false; } } }
}
