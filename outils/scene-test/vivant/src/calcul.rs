//! Matrices et rotations comme Three.js les compte : colonnes, angles d'Euler dans l'ordre demandé.
use scene_paf::geo::V; use libm::{cos, sin};
pub type M = [f64; 16]; pub type Q = [f64; 4]; pub const UN: M = [1., 0., 0., 0., 0., 1., 0., 0., 0., 0., 1., 0., 0., 0., 0., 1.];
pub fn mul(a: &M, b: &M) -> M { let mut r = [0.; 16]; for c in 0..4 { for l in 0..4 { r[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3]; } } r }
pub fn qmul(a: Q, b: Q) -> Q { [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] + a[1] * b[3] + a[2] * b[0] - a[0] * b[2], a[3] * b[2] + a[2] * b[3] + a[0] * b[1] - a[1] * b[0], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]] }
pub fn qaxe(u: V, a: f64) -> Q { let s = sin(a / 2.); [u.0 * s, u.1 * s, u.2 * s, cos(a / 2.)] }
/// ordre : « XYZ », « YXZ »…
pub fn euler(r: V, ordre: [u8; 3]) -> Q { let f = |o: u8| match o { b'X' => qaxe(V(1., 0., 0.), r.0), b'Y' => qaxe(V(0., 1., 0.), r.1), _ => qaxe(V(0., 0., 1.), r.2) }; qmul(qmul(f(ordre[0]), f(ordre[1])), f(ordre[2])) }
pub fn qentre(a: Q, b: Q, t: f64) -> Q { let mut b = b; let mut c: f64 = (0..4).map(|k| a[k] * b[k]).sum(); if c < 0. { c = -c; b = b.map(|v| -v); } let (x, y) = if c > 0.9995 { (1. - t, t) } else { let o = libm::acos(c); let s = sin(o); (sin((1. - t) * o) / s, sin(t * o) / s) }; let q: Q = std::array::from_fn(|k| a[k] * x + b[k] * y); let l = q.iter().map(|v| v * v).sum::<f64>().sqrt(); q.map(|v| v / l) }
/// la rotation qui mène de `a` à `b` (unitaires)
pub fn qvers(a: V, b: V) -> Q { let r = a.dot(b) + 1.; let q = if r < 1e-8 { if a.0.abs() > a.2.abs() { [-a.1, a.0, 0., 0.] } else { [0., -a.2, a.1, 0.] } } else { let c = a.croix(b); [c.0, c.1, c.2, r] }; let l = q.iter().map(|v| v * v).sum::<f64>().sqrt(); q.map(|v| v / l) }
pub fn qtourne(q: Q, v: V) -> V { let u = V(q[0], q[1], q[2]); let t = u.croix(v) * 2.; v + t * q[3] + u.croix(t) }
pub fn composer(p: V, [x, y, z, w]: Q, e: V) -> M { let (xx, xy, xz, yy, yz, zz, wx, wy, wz) = (x * x * 2., x * y * 2., x * z * 2., y * y * 2., y * z * 2., z * z * 2., w * x * 2., w * y * 2., w * z * 2.); [(1. - yy - zz) * e.0, (xy + wz) * e.0, (xz - wy) * e.0, 0., (xy - wz) * e.1, (1. - xx - zz) * e.1, (yz + wx) * e.1, 0., (xz + wy) * e.2, (yz - wx) * e.2, (1. - xx - yy) * e.2, 0., p.0, p.1, p.2, 1.] }
pub fn qmatrice(m: &M) -> Q { let v = |c: usize| V(m[c * 4], m[c * 4 + 1], m[c * 4 + 2]).unit(); let (a, b, c) = (v(0), v(1), v(2)); let t = a.0 + b.1 + c.2; if t > 0. { let s = 0.5 / (t + 1.).sqrt(); [(b.2 - c.1) * s, (c.0 - a.2) * s, (a.1 - b.0) * s, 0.25 / s] } else if a.0 > b.1 && a.0 > c.2 { let s = 2. * (1. + a.0 - b.1 - c.2).sqrt(); [0.25 * s, (b.0 + a.1) / s, (c.0 + a.2) / s, (b.2 - c.1) / s] } else if b.1 > c.2 { let s = 2. * (1. + b.1 - a.0 - c.2).sqrt(); [(b.0 + a.1) / s, 0.25 * s, (c.1 + b.2) / s, (c.0 - a.2) / s] } else { let s = 2. * (1. + c.2 - a.0 - b.1).sqrt(); [(c.0 + a.2) / s, (c.1 + b.2) / s, 0.25 * s, (a.1 - b.0) / s] } }
pub fn inverse(m: &M) -> M { let mut a = *m; let mut r = UN; for c in 0..4 { let mut p = c; for l in c + 1..4 { if a[c * 4 + l].abs() > a[c * 4 + p].abs() { p = l; } } if a[c * 4 + p].abs() < 1e-300 { return UN; } for k in 0..4 { a.swap(k * 4 + c, k * 4 + p); r.swap(k * 4 + c, k * 4 + p); } let d = 1. / a[c * 4 + c]; for k in 0..4 { a[k * 4 + c] *= d; r[k * 4 + c] *= d; } for l in 0..4 { if l != c { let f = a[c * 4 + l]; for k in 0..4 { a[k * 4 + l] -= f * a[k * 4 + c]; r[k * 4 + l] -= f * r[k * 4 + c]; } } } } r }
pub fn point(m: &M, v: V) -> V { let w = m[3] * v.0 + m[7] * v.1 + m[11] * v.2 + m[15]; V(m[0] * v.0 + m[4] * v.1 + m[8] * v.2 + m[12], m[1] * v.0 + m[5] * v.1 + m[9] * v.2 + m[13], m[2] * v.0 + m[6] * v.1 + m[10] * v.2 + m[14]) * (1. / w) }
pub fn lieu(m: &M) -> V { V(m[12], m[13], m[14]) }
/// regarde vers −z, comme une caméra
pub fn regarder(de: V, vers: V, haut: V) -> Q { let mut z = de - vers; if z.long() < 1e-9 { z = V(0., 0., 1.); } let z = z.unit(); let mut x = haut.croix(z); if x.long() < 1e-6 { x = haut.croix(V(z.0, z.1, z.2 + 1e-4).unit()); if x.long() < 1e-6 { x = V(1., 0., 0.); } } let x = x.unit(); let y = z.croix(x); qmatrice(&[x.0, x.1, x.2, 0., y.0, y.1, y.2, 0., z.0, z.1, z.2, 0., 0., 0., 0., 1.]) }
pub fn perspective(fov: f64, aspect: f64, pres: f64, loin: f64, zoom: f64) -> M { let h = libm::tan(fov.to_radians() / 2.) / zoom; [1. / (h * aspect), 0., 0., 0., 0., 1. / h, 0., 0., 0., 0., -(loin + pres) / (loin - pres), -1., 0., 0., -2. * loin * pres / (loin - pres), 0.] }
pub fn droite(g: f64, d: f64, h: f64, b: f64, pres: f64, loin: f64) -> M { [2. / (d - g), 0., 0., 0., 0., 2. / (h - b), 0., 0., 0., 0., -2. / (loin - pres), 0., -(d + g) / (d - g), -(h + b) / (h - b), -(loin + pres) / (loin - pres), 1.] }
pub fn f(m: &M) -> [f32; 16] { m.map(|v| v as f32) }
/// les six plans d'une vue
#[derive(Clone, Copy)] pub struct Champ([[f64; 4]; 6]);
impl Champ { pub fn de(m: &M) -> Champ { Champ(std::array::from_fn(|i| { let s = if i % 2 == 0 { 1. } else { -1. }; let a = i / 2; let q: [f64; 4] = std::array::from_fn(|c| m[c * 4 + 3] + s * m[c * 4 + a]); let l = (q[0] * q[0] + q[1] * q[1] + q[2] * q[2]).sqrt().max(1e-12); q.map(|v| v / l) })) } pub fn touche(&self, c: V, r: f64) -> bool { self.0.iter().all(|p| p[0] * c.0 + p[1] * c.1 + p[2] * c.2 + p[3] >= -r) } }
/// une couleur « #rrggbb », en lumière ; `brute` : ses nombres tels quels
pub fn teinte(c: &str) -> [f64; 3] { brute(c).map(|v| if v <= 0.04045 { v / 12.92 } else { libm::pow((v + 0.055) / 1.055, 2.4) }) }
/// « #ffcc00 » ou « #fc0 »
pub fn brute(c: &str) -> [f64; 3] { let c = c.trim_start_matches('#'); let n = u32::from_str_radix(c, 16).unwrap_or(0xff00ff); let n = if c.len() == 3 { (n >> 8 & 15) * 0x110000 + (n >> 4 & 15) * 0x1100 + (n & 15) * 0x11 } else { n }; [16, 8, 0].map(|k| (n >> k & 255) as f64 / 255.) }
pub fn melc(a: [f64; 3], b: [f64; 3], t: f64) -> [f64; 3] { std::array::from_fn(|k| a[k] + (b[k] - a[k]) * t) }
pub fn fois(a: [f64; 3], k: f64) -> [f64; 3] { a.map(|v| v * k) }
#[derive(Clone, Copy, Debug)] pub struct Camera { pub p: V, pub q: Q, pub fov: f64, pub aspect: f64, pub pres: f64, pub loin: f64, pub zoom: f64, /// gauche, droite, haut, bas : une vue sans perspective
    pub cadre: Option<[f64; 4]>, /// l'image glissée d'une part de sa largeur, de sa hauteur (`setViewOffset`)
    pub decale: [f64; 2] }
impl Camera {
    pub fn vers(&mut self, but: V) { self.q = regarder(self.p, but, V(0., 1., 0.)); }
    pub fn place(&self) -> M { composer(self.p, self.q, V(1., 1., 1.)) } pub fn vue(&self) -> M { inverse(&self.place()) }
    pub fn projection(&self) -> M { match self.cadre { Some([g, d, h, b]) => { let (dx, dy, cx, cy) = ((d - g) / 2. / self.zoom, (h - b) / 2. / self.zoom, (d + g) / 2., (h + b) / 2.); droite(cx - dx, cx + dx, cy + dy, cy - dy, self.pres, self.loin) } None => { let mut p = perspective(self.fov, self.aspect, self.pres, self.loin, self.zoom); p[8] += 2. * self.decale[0]; p[9] -= 2. * self.decale[1]; p } } }
    /// un point du monde sur l'image : de −1 à 1, vers la droite et le haut
    pub fn projeter(&self, v: V) -> V { point(&self.projection(), point(&self.vue(), v)) }
    /// la direction d'un rayon parti de l'œil, par un point de l'image
    pub fn rayon(&self, x: f64, y: f64) -> V { let v = point(&inverse(&self.projection()), V(x, y, 0.5)); (point(&self.place(), v) - self.p).unit() }
}
#[cfg(test)] mod essais { use super::*;
    #[test] fn une_matrice_et_son_inverse() { let m = composer(V(1., -2., 3.), euler(V(0.3, 1.2, -0.7), *b"YXZ"), V(1., 2., 0.5)); let r = mul(&m, &inverse(&m)); for k in 0..16 { assert!((r[k] - UN[k]).abs() < 1e-9); } }
    #[test] fn un_angle_d_euler_revient_de_sa_matrice() { let q = euler(V(0.3, 1.2, -0.7), *b"XYZ"); let r = qmatrice(&composer(V(0., 0., 0.), q, V(2., 1., 3.))); assert!((0..4).map(|k| q[k] * r[k]).sum::<f64>().abs() > 1. - 1e-9); }
    #[test] fn la_camera_voit_ce_qu_elle_regarde() { let mut c = Camera { p: V(3., 4., 9.), q: [0., 0., 0., 1.], fov: 40., aspect: 1.5, pres: 0.1, loin: 100., zoom: 1., cadre: None, decale: [0.; 2] }; let b = V(-2., 1., 0.); c.vers(b); let e = c.projeter(b); assert!(e.0.abs() < 1e-9 && e.1.abs() < 1e-9); let d = c.rayon(0.4, -0.2); let p = c.projeter(c.p + d * 7.); assert!((p.0 - 0.4).abs() < 1e-6 && (p.1 + 0.2).abs() < 1e-6); }
}
