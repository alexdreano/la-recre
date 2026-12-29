//! Ce qui ne doit pas se traverser : le corps en capsules, la raquette en disque et manche, le court. Mesure les distances et dit où pousser.
//! Le jeu s'en sert pour corriger chaque pose, `controle.rs` pour vérifier le résultat : mêmes volumes, calcul séparé.
use crate::geo::*;

/// une capsule dans le monde ; ses deux bouts peuvent avoir des grosseurs différentes
#[derive(Clone, Copy, Debug)] pub struct Capsule { pub a: V, pub b: V, pub r: f64, pub r2: f64 }
/// la raquette : `p` au creux de la main, `y` vers la tête, `n` face au jeu
#[derive(Clone, Copy, Debug)] pub struct Raquette { pub p: V, pub y: V, pub n: V }
/// du creux de la main au centre du tamis, rayon du tamis, demi-épaisseur
pub const LONG_RAQUETTE: f64 = 0.425; pub const TAMIS: f64 = 0.172; pub const EPAIS: f64 = 0.021;
/// de l'origine du dessin de la raquette au creux de la main
pub const PRISE: f64 = 0.02;
impl Raquette {
    pub fn centre(&self) -> V { self.p + self.y * LONG_RAQUETTE }
    pub fn manche(&self) -> Capsule { Capsule { a: self.p - self.y * 0.09, b: self.p + self.y * 0.1, r: 0.023, r2: 0.023 } }
    pub fn gorge(&self) -> Capsule { Capsule { a: self.p + self.y * 0.1, b: self.p + self.y * 0.25, r: 0.026, r2: 0.05 } }
    /// le poing fermé sur le manche
    pub fn poing(&self) -> Capsule { let h = self.y * 0.768 + self.n.croix(self.y) * 0.64; Capsule { a: self.p - self.n * 0.043 - h * 0.055, b: self.p - self.n * 0.036 + h * 0.012, r: 0.047, r2: 0.045 } }
    pub fn rep(&self) -> Rep { Rep { r: Rot(self.n, self.y, self.n.croix(self.y)), p: self.p - self.y * PRISE } }
}
fn sur(a: V, b: V, p: V) -> f64 { let d = b - a; b01((p - a).dot(d) / d.dot(d).max(1e-12)) }
/// points les plus proches de deux segments : où sur le premier, où sur le second
fn proches(a: V, b: V, c: V, d: V) -> (f64, f64) {
    let (u, v, w) = (b - a, d - c, a - c); let (uu, uv, vv, uw, vw) = (u.dot(u).max(1e-12), u.dot(v), v.dot(v).max(1e-12), u.dot(w), v.dot(w)); let q = uu * vv - uv * uv;
    let mut s = if q > 1e-12 { b01((uv * vw - vv * uw) / q) } else { 0.5 }; let mut t = b01((uv * s + vw) / vv); s = b01((uv * t - uw) / uu); t = b01((uv * s + vw) / vv); (s, t)
}
/// distance entre surfaces (négative : elles se traversent) et direction où pousser la première
pub fn entre(p: &Capsule, q: &Capsule) -> (f64, V) {
    let (s, t) = proches(p.a, p.b, q.a, q.b); let d = p.a.vers(p.b, s) - q.a.vers(q.b, t); let l = d.long(); let n = if l > 1e-9 { d * (1. / l) } else { (p.b - p.a).croix(q.b - q.a).unit() }; (l - mel(p.r, p.r2, s) - mel(q.r, q.r2, t), n)
}
/// le tamis contre une capsule : projections de l'un sur l'autre jusqu'au plus court
pub fn tamis(r: &Raquette, q: &Capsule) -> (f64, V) {
    let c = r.centre(); let plat = |p: V| c + (p - c).le_long(r.n).au_plus(TAMIS); let mut t = sur(q.a, q.b, c); let mut a = c;
    // le segment perce-t-il le disque ?
    let (ha, hb) = ((q.a - c).dot(r.n), (q.b - c).dot(r.n)); if ha * hb < 0. { let k = ha / (ha - hb); let p = q.a.vers(q.b, k); if (p - c).long() < TAMIS { let milieu = (q.a + q.b) * 0.5 - c; let n = r.n * -milieu.dot(r.n).signum(); return (-mel(q.r, q.r2, k) - EPAIS - ha.abs().min(hb.abs()), n); } }
    for _ in 0..14 { a = plat(q.a.vers(q.b, t)); let u = sur(q.a, q.b, a); if (u - t).abs() < 1e-5 { t = u; break; } t = u; }
    let b = q.a.vers(q.b, t); let d = a - b; let l = d.long(); let n = if l > 1e-9 { d * (1. / l) } else { r.n * (c - b).dot(r.n).signum() }; (l - EPAIS - mel(q.r, q.r2, t), n)
}
/// toute la raquette contre une capsule : le pire des trois morceaux, et où il est le long de la raquette (0 : la main, 1 : le centre du tamis)
pub fn raquette(r: &Raquette, q: &Capsule) -> (f64, V, f64) { let ((a, u), (b, v), (c, w), (d, x)) = (tamis(r, q), entre(&r.manche(), q), entre(&r.gorge(), q), entre(&r.poing(), q)); [(a, u, 1.), (b, v, 0.), (c, w, 0.4), (d, x, 0.)].into_iter().min_by(|a, b| a.0.total_cmp(&b.0)).unwrap() }

/// le court : sol, vitres de côté et du fond, filet. Distance d'une boule de rayon `r` et direction du dégagement
pub const MUR_X: f64 = 5.; pub const MUR_Z: f64 = 10.; pub const FILET: f64 = 0.95;
pub fn court(p: V, r: f64) -> (f64, V) {
    let mut m = (p.1 - r, HAUT); let mut l = |d: f64, n: V| if d < m.0 { m = (d, n); }; l(MUR_X - p.0.abs() - r, V(-p.0.signum(), 0., 0.)); l(MUR_Z - p.2.abs() - r, V(0., 0., -p.2.signum())); if p.1 < FILET + r { l(p.2.abs() - 0.02 - r, V(0., 0., p.2.signum())); } m
}
/// les points d'une forme qu'il suffit de tester contre le court
pub fn points_raquette(r: &Raquette) -> Vec<(V, f64)> { let c = r.centre(); let x = r.n.croix(r.y); let mut l: Vec<(V, f64)> = (0..16).map(|i| { let a = i as f64 * std::f64::consts::TAU / 16.; (c + r.y * (libm::cos(a) * TAMIS) + x * (libm::sin(a) * TAMIS), EPAIS) }).collect(); l.push((r.p - r.y * 0.09, 0.023)); l }
