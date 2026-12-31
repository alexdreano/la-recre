//! Le ballon : vol, effet, vent, rebonds, poteaux, filet et seaux. Ni image ni son. La ligne de but est en z = 0, le tireur du côté de +z, y monte. Mètres et secondes.
use libm::{hypot, sqrt};
pub type P = [f64; 3];
/// demi-largeur et hauteur du but, rayon des poteaux, profondeur du filet en bas et en haut, distance du tir, pesanteur, pas de calcul
pub const L: f64 = 2.7; pub const H: f64 = 2.2; pub const RP: f64 = 0.07; pub const FOND: f64 = 1.55; pub const HAUT: f64 = 0.75; pub const POINT: f64 = 10.; pub const G: f64 = 9.8; pub const PAS: f64 = 1. / 240.;
pub fn borne(v: f64, a: f64, b: f64) -> f64 { v.min(b).max(a) } pub fn b01(v: f64) -> f64 { borne(v, 0., 1.) } pub fn mel(a: f64, b: f64, t: f64) -> f64 { a + (b - a) * t } pub fn signe(v: f64) -> f64 { if v > 0. { 1. } else if v < 0. { -1. } else { 0. } } pub fn long(v: P) -> f64 { sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) }
/// hasard rejouable : le ralenti refait exactement le même tir
#[derive(Clone, Copy, Debug)] pub struct Alea(pub u64);
impl Alea { pub fn graine(g: u64) -> Alea { Alea(g % 2147483646 + 1) } pub fn un(&mut self) -> f64 { self.0 = (self.0 * 16807 + 11) % 2147483647; self.0 as f64 / 2147483647. } pub fn entre(&mut self, a: f64, b: f64) -> f64 { a + (b - a) * self.un() } pub fn parmi(&mut self, n: usize) -> usize { (self.un() * n as f64) as usize } pub fn cote(&mut self) -> f64 { if self.un() < 0.5 { -1. } else { 1. } } }

/// rayon, frein de l'air, rebond, accroche, effet, prise au vent, ce qu'il bouscule
#[derive(Clone, Copy)] pub struct Genre { pub r: f64, k: f64, e: f64, mu: f64, mag: f64, vent: f64, poids: f64 }
pub const BALLON: usize = 0; pub const PLAGE: usize = 1; pub const PASTEQUE: usize = 2; pub const NEIGE: usize = 3;
pub const BALLES: [Genre; 4] = [Genre { r: 0.2, k: 0.013, e: 0.62, mu: 0.5, mag: 1., vent: 1., poids: 1. }, Genre { r: 0.3, k: 0.062, e: 0.78, mu: 0.35, mag: 1.5, vent: 2.1, poids: 0.5 }, Genre { r: 0.26, k: 0.007, e: 0.26, mu: 0.7, mag: 0.6, vent: 0.45, poids: 2.4 }, Genre { r: 0.23, k: 0.02, e: 0.08, mu: 0.8, mag: 0.8, vent: 0.8, poids: 1.2 }];
/// rebond, freinage quand il roule : pré, plage, neige, nuit
pub const SOLS: [(f64, f64); 4] = [(1., 0.55), (0.55, 1.6), (0.5, 1.1), (1., 0.55)];

/// un volume que le ballon touche : une capsule, avec sa vitesse et son rebond
#[derive(Clone, Copy, Debug)] pub struct Corps { pub id: u8, pub a: P, pub b: P, pub r: f64, pub v: P, pub e: f64, pub prend: bool, pub fixe: bool }
pub const MUR: u8 = 200; pub const BEC: u8 = 201; pub const GANTS: u8 = 202; pub const AUTRE: u8 = 199;
pub fn corps(id: u8, a: P, b: P, r: f64) -> Corps { Corps { id, a, b, r, v: [0.; 3], e: 0.42, prend: false, fixe: false } }
#[derive(Clone, Copy, Debug)] pub enum Ev { Sol(f64), Cadre { barre: bool, f: f64 }, Arret { id: u8, f: f64 }, Mur(f64), Pris(u8), But { x: f64 }, Dehors, Filet(f64), Seau(f64), Cible { x: f64, y: f64, d: f64, r: f64 } }

#[derive(Clone, Debug)] pub struct Ballon { pub genre: usize, pub r: f64, pub p: P, pub v: P, pub w: P, pub t: f64, pub but: bool, pub dehors: bool, pub touche: u32, pub pris: Option<u8>, pub barre: bool, pub dernier: Option<u8>, pub passe: [f64; 2], pub filet: Option<f64>,
    // ce que le match en retient
    pub courbe: f64, pub poteau: bool, pub pont: bool, pub zp: f64, pub att: Option<f64>, pub fin: Option<f64> }
impl Ballon {
    pub fn nouveau(genre: usize, x: f64) -> Ballon { let r = BALLES[genre].r; Ballon { genre, r, p: [x, r, POINT], v: [0.; 3], w: [0.; 3], t: 0., but: false, dehors: false, touche: 0, pris: None, barre: false, dernier: None, passe: [0.; 2], filet: None, courbe: 0., poteau: false, pont: false, zp: f64::NAN, att: None, fin: None } }
    /// choc contre une surface : `n` vers le ballon, `vs` sa vitesse. Le frottement change la vitesse et la rotation. Rend la force du choc
    fn choc(&mut self, n: P, e: f64, mu: f64, vs: P) -> f64 {
        let r = self.r; let (v, w) = (&mut self.v, &mut self.w); let (rx, ry, rz) = (v[0] - vs[0], v[1] - vs[1], v[2] - vs[2]); let vn = rx * n[0] + ry * n[1] + rz * n[2]; if vn >= 0. { return 0.; } let j = -(1. + e) * vn;
        let cx = rx - vn * n[0] - r * (w[1] * n[2] - w[2] * n[1]); let cy = ry - vn * n[1] - r * (w[2] * n[0] - w[0] * n[2]); let cz = rz - vn * n[2] - r * (w[0] * n[1] - w[1] * n[0]); let c = long([cx, cy, cz]); let f = if c > 1e-6 { (mu * j / c).min(0.4) } else { 0. }; let (tx, ty, tz) = (-cx * f, -cy * f, -cz * f);
        v[0] += n[0] * j + tx; v[1] += n[1] * j + ty; v[2] += n[2] * j + tz; let q = -1.5 / r; w[0] += q * (n[1] * tz - n[2] * ty); w[1] += q * (n[2] * tx - n[0] * tz); w[2] += q * (n[0] * ty - n[1] * tx); -vn
    }
    fn sortir(&mut self, n: P, d: f64) { for k in 0..3 { self.p[k] += n[k] * d; } }
    /// un pas de temps. `vent` : sur le côté ; `sol` : rebond et freinage
    pub fn pas(&mut self, vent: f64, sol: (f64, f64), volumes: &[Corps], ev: &mut Vec<Ev>, dt: f64) {
        let g = BALLES[self.genre]; self.t += dt; if self.pris.is_some() { return; } let r = self.r;
        let s = long(self.v); let k = g.k * s; let m = 0.021 * g.mag; let [vx, vy, vz] = self.v; { let w = self.w; let v = &mut self.v; v[0] += (-k * vx + m * (w[1] * vz - w[2] * vy) + if self.but { 0. } else { vent * g.vent }) * dt; v[1] += (-k * vy + m * (w[2] * vx - w[0] * vz) - G) * dt; v[2] += (-k * vz + m * (w[0] * vy - w[1] * vx)) * dt; } let q = 1. - 0.25 * dt; for w in &mut self.w { *w *= q; }
        let z0 = self.p[2]; for i in 0..3 { self.p[i] += self.v[i] * dt; }
        // sol
        if self.p[1] < r { self.p[1] = r; if self.v[1] < -0.55 { let f = self.choc([0., 1., 0.], g.e * sol.0, g.mu, [0.; 3]); ev.push(Ev::Sol(f)); } else { self.v[1] = self.v[1].max(0.); self.choc([0., 1., 0.], 0., g.mu, [0.; 3]); let v = &mut self.v; let h = hypot(v[0], v[2]); let a = (1. - sol.1 * (0.6 + h * 0.25) * dt / h.max(0.05)).max(0.); v[0] *= a; v[2] *= a; self.w[0] = v[2] / r; self.w[2] = -v[0] / r; } }
        // montants
        if self.p[2].abs() < 0.5 { let (x, y) = (L + RP, H + RP); for (barre, a, c) in [(false, [-x, 0., 0.], [-x, y, 0.]), (false, [x, 0., 0.], [x, y, 0.]), (true, [-x, y, 0.], [x, y, 0.])] { let (d, n) = contact(self.p, r, a, c, RP); if d > 0. { self.sortir(n, d); let f = self.choc(n, g.e * 0.95 + 0.08, 0.3, [0.; 3]); if f > 0.3 { self.barre = barre; ev.push(Ev::Cadre { barre, f }); } } } }
        // gardien, mur : une surface qui avance pousse le ballon
        for c in volumes { let (d, n) = contact(self.p, r, c.a, c.b, c.r); if d <= 0. { continue; } if c.prend && !self.but && self.v[2] < 0. { self.pris = Some(c.id); self.touche += 1; ev.push(Ev::Pris(c.id)); return; } self.sortir(n, d); if self.p[1] < r { self.p[1] = r; } let f = self.choc(n, c.e, 0.4, c.v); if f > 0.25 { if !c.fixe { self.touche += 1; } self.dernier = Some(c.id); ev.push(if c.fixe { Ev::Mur(f) } else { Ev::Arret { id: c.id, f } }); } }
        // la ligne : le ballon doit la passer tout entier
        if !self.but && !self.dehors && self.p[2] < -r && z0 >= -r { let p = self.p; self.passe = [p[0], p[1]]; if p[0].abs() < L && p[1] < H { self.but = true; ev.push(Ev::But { x: p[0] }); } else { self.dehors = true; ev.push(Ev::Dehors); } }
        // filet : souple, il se gonfle, freine et rend un peu
        if self.p[2] < 0. && (self.but || self.dehors) {
            let y = borne(self.p[1], 0., H); let fond = profondeur(y); if self.but { let p = self.p; let i = hypot(1., (FOND - HAUT) / H); let (nz, ny) = (1. / i, -(FOND - HAUT) / H / i); self.tirer([0., ny, nz], (-p[2] - fond + r * 0.6) / i, s, ev, dt); self.tirer([1., 0., 0.], -p[0] - L + r * 0.6, s, ev, dt); self.tirer([-1., 0., 0.], p[0] - L + r * 0.6, s, ev, dt); self.tirer([0., -1., 0.], p[1] - H + r * 0.6, s, ev, dt); }
            else if self.p[2] > -fond - r { let p = self.p; let ax = p[0].abs(); if p[1] < H - 0.1 && ax > L - 0.3 && ax < L + r { self.tirer([signe(p[0]), 0., 0.], L + r * 0.8 - ax, s, ev, dt); } else if ax < L + r && p[1] > H - 0.5 && p[1] < H + r { self.tirer([0., 1., 0.], H + r - p[1], s, ev, dt); } }
        }
    }
    fn tirer(&mut self, n: P, d: f64, s: f64, ev: &mut Vec<Ev>, dt: f64) { if d <= 0. { return; } let v = &mut self.v; let vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; let a = 150. * d * if vn > 0. { 0.3 } else { 1. } - if vn > 0. { 5. } else { 10. } * vn; if a > 0. { for k in 0..3 { v[k] += n[k] * a * dt; } } let h = 1. - 3.2 * dt; for k in v.iter_mut() { *k *= h; } if self.filet.is_none() { self.filet = Some(self.t); ev.push(Ev::Filet(s)); } }
}
/// du ballon à une capsule : enfoncement et normale
pub fn contact(p: P, r: f64, a: P, b: P, rayon: f64) -> (f64, P) { let u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; let l = u[0] * u[0] + u[1] * u[1] + u[2] * u[2]; let t = if l > 0. { b01(((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1] + (p[2] - a[2]) * u[2]) / l) } else { 0. }; let q = [p[0] - a[0] - u[0] * t, p[1] - a[1] - u[1] * t, p[2] - a[2] - u[2] * t]; let d = long(q); let d = if d == 0. { 1e-6 } else { d }; (r + rayon - d, [q[0] / d, q[1] / d, q[2] / d]) }
/// du filet, selon la hauteur
pub fn profondeur(y: f64) -> f64 { mel(FOND, HAUT, b01(y / H)) }

/* ── Le tir : de la cible voulue à la vitesse de départ. Le vent n'y est jamais compris : au joueur de le deviner ── */
pub fn vitesse(force: f64) -> f64 { mel(11.5, 23., borne(force, 0., 1.4)) }
/// `cible` : dans le plan du but ; `force` de 0 à 1 ; `courbe` de -1 à 1 (positive : le ballon part à droite puis revient à gauche)
pub fn tir(genre: usize, cible: [f64; 2], force: f64, courbe: f64, x0: f64) -> Ballon {
    let g = BALLES[genre]; let vt = vitesse(force) * [1., 0.92, 0.9, 1.][genre]; let t = POINT / vt; let tx = cible[0]; let rase = cible[1] < 0.42; let ty = cible[1].max(g.r); let w = [if rase { -14. } else { mel(5., 14., b01(force)) * if g.mag > 0.5 { 1. } else { 0.5 } }, courbe * 64. * mel(1.25, 0.85, b01(force)), 0.]; let mut v = [(tx - x0) / t, if rase { 0.35 } else { (ty - g.r) / t + G * t / 2. }, -vt]; let mut rien = vec![];
    for _ in 0..9 { let mut c = Ballon::nouveau(genre, x0); c.v = v; c.w = w; let mut n = 0; while c.p[2] > 0. && c.t < 3. && n < 900 { n += 1; if !rase { c.p[1] += 50.; } c.pas(0., SOLS[0], &[], &mut rien, PAS); if !rase { c.p[1] -= 50.; } } rien.clear(); if c.t >= 3. { break; } v[0] -= (c.p[0] - tx) / c.t; if !rase { v[1] -= (c.p[1] - ty) / c.t; } }
    let mut b = Ballon::nouveau(genre, x0); b.v = v; b.w = w; b
}
#[derive(Clone, Copy, Debug)] pub struct Vue { pub x: f64, pub y: f64, pub t: f64 }
/// où le ballon passera à la distance `z`, si rien ne le touche ; `lecture` : part de l'effet que l'on devine
pub fn prevoir(b: &Ballon, z: f64, lecture: f64) -> Option<Vue> { let vz = b.v[2]; if vz > -0.5 { return None; } let t = (b.p[2] - z) / -vz; let m = 0.021 * BALLES[b.genre].mag; if t < 0. { return None; } let ax = m * (b.w[1] * vz) * lecture; let ay = m * (-b.w[0] * vz) * lecture - G; let mut y = b.p[1] + b.v[1] * t + ay * t * t / 2.; if y < b.r { y = b.r + ((b.r - y) * 0.25).min(0.3); } Some(Vue { x: b.p[0] + b.v[0] * t + ax * t * t / 2., y, t }) }

/* ── Les seaux : posés, empilés, ils basculent quand on les touche ou quand leur appui s'en va ── */
pub const SEAU_R: f64 = 0.24; pub const SEAU_H: f64 = 0.44;
#[derive(Clone, Debug)] pub struct Seau { pub x: f64, pub y: f64, pub z: f64, v: P, pub rx: f64, pub rz: f64, wx: f64, wz: f64, w: bool, pub tombe: bool }
pub fn seau(x: f64, y: f64, z: f64) -> Seau { Seau { x, y, z, v: [0.; 3], rx: 0., rz: 0., wx: 0., wz: 0., w: false, tombe: false } }
pub fn passe_seaux(l: &mut [Seau], mut b: Option<&mut Ballon>, dt: f64, ev: &mut Vec<Ev>) {
    let (r, h) = (SEAU_R, SEAU_H); for i in 0..l.len() {
        if let Some(b) = b.as_deref_mut().filter(|b| b.pris.is_none()) { let s = &mut l[i]; let cy = s.y + h / 2.; let (d, n) = contact(b.p, b.r, [s.x, cy - 0.08, s.z], [s.x, cy + 0.08, s.z], r * 0.98); if d > 0. { let m = BALLES[b.genre].poids; let f = b.v[0] * n[0] + b.v[1] * n[1] + b.v[2] * n[2]; if f < 0. { let i = -f * m / (m + 0.7) * 1.3; s.v[0] -= n[0] * i; s.v[1] -= n[1] * i * 0.5 - 1.2; s.v[2] -= n[2] * i; b.v[0] += n[0] * i * 0.7 / m; b.v[1] += n[1] * i * 0.4 / m; b.v[2] += n[2] * i * 0.7 / m; ev.push(Ev::Seau(i)); } s.tombe = true; } }
        if l[i].tombe { let s = &mut l[i]; s.v[1] -= G * dt; s.x += s.v[0] * dt; s.y += s.v[1] * dt; s.z += s.v[2] * dt; if !s.w { s.w = true; s.wx = if s.v[2] != 0. { s.v[2] * 2.4 } else { 1. }; s.wz = -s.v[0] * 2.4; } s.rx += s.wx * dt; s.rz += s.wz * dt;
            if s.y < 0. { s.y = 0.; if s.v[1] < -1. { ev.push(Ev::Seau(-s.v[1] * 0.5)); } s.v[1] *= -0.35; s.v[0] *= 0.6; s.v[2] *= 0.6; s.wx *= 0.5; s.wz *= 0.5; if s.v[1].abs() < 0.6 { let q = std::f64::consts::FRAC_PI_2; let c = |a: f64| (a / q + 0.5).floor() * q; let but = if s.rx.abs() + s.rz.abs() >= 0.5 && s.rx.abs() > s.rz.abs() { signe(s.rx) * (c(s.rx) / 1.5708).abs().max(1.) * 1.5708 } else { 0. }; s.rx += (but - s.rx) * 0.3; s.wx *= 0.5; s.wz *= 0.5; } } if s.z < -1.1 { s.z = -1.1; s.v[2] *= -0.2; } }
        else { let (x, y, z) = (l[i].x, l[i].y, l[i].z); let appui = y < 0.02 || l.iter().enumerate().any(|(j, o)| j != i && !o.tombe && (o.y + h - y).abs() < 0.05 && (o.x - x).abs() < r * 1.6); if !appui { l[i].tombe = true; ev.push(Ev::Seau(1.)); } for j in 0..l.len() { if j != i && l[j].tombe && long(l[j].v) > 1.4 && long([l[j].x - x, l[j].y - y, l[j].z - z]) < r * 2. { let v = l[j].v; let s = &mut l[i]; s.tombe = true; s.v[0] += v[0] * 0.45; s.v[2] += v[2] * 0.45; s.v[1] += 0.6; l[j].v[0] *= 0.6; l[j].v[2] *= 0.6; ev.push(Ev::Seau(1.4)); } } }
    }
}
