//! Ce qui ne doit pas se traverser : le corps en capsules, la raquette en disque et manche, le court. Mesure les distances et dit où pousser.
//! Le jeu s'en sert pour corriger chaque pose, `controle.rs` pour vérifier le résultat : mêmes volumes, calcul séparé.
use crate::geo::*;

pub use crate::betes::choc::{Adouci, Capsule, entre, plus_pres};
use crate::betes::choc::sur;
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
