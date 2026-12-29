//! Des formes rondes décrites par la distance à leur surface : on les fond les unes dans les autres comme de l'argile.
use crate::geo::*;

/// un morceau d'argile, attaché à un os
pub struct Bout { pub os: usize, pub d: Box<dyn Fn(V) -> f64 + Sync + Send> }

pub fn boule(os: usize, c: V, r: V) -> Bout { tournee(os, c, r, DROIT) }
/// une boule étirée, puis tournée
pub fn tournee(os: usize, c: V, r: V, o: Rot) -> Bout {
    let i = o.inv(); let (u, w) = (V(1. / r.0, 1. / r.1, 1. / r.2), V(1. / (r.0 * r.0), 1. / (r.1 * r.1), 1. / (r.2 * r.2)));
    Bout { os, d: Box::new(move |p| { let q = i * (p - c); let k = q.fois(u).long(); let g = q.fois(w).long(); if g < 1e-9 { -r.0.min(r.1).min(r.2) } else { k * (k - 1.) / g } }) }
}
/// un cône arrondi de `a` à `b`
pub fn cone(os: usize, a: V, b: V, ra: f64, rb: f64) -> Bout { Bout { os, d: Box::new(move |p| d_cone(p, a, b, ra, rb)) } }
pub fn d_cone(p: V, a: V, b: V, r1: f64, r2: f64) -> f64 {
    let ba = b - a; let l2 = ba.dot(ba).max(1e-12); let rr = r1 - r2; let a2 = l2 - rr * rr; let il2 = 1. / l2; let pa = p - a; let y = pa.dot(ba); let z = y - l2;
    let e = pa * l2 - ba * y; let x2 = e.dot(e); let (y2, z2) = (y * y * l2, z * z * l2); let k = rr.signum() * rr * rr * x2;
    if z.signum() * a2 * z2 > k { (x2 + z2).sqrt() * il2 - r2 } else if y.signum() * a2 * y2 < k { (x2 + y2).sqrt() * il2 - r1 } else { ((x2 * a2 * il2).sqrt() + y * rr) * il2 - r1 }
}
/// n'importe quelle forme
pub fn libre(os: usize, d: impl Fn(V) -> f64 + Sync + Send + 'static) -> Bout { Bout { os, d: Box::new(d) } }

/// la même forme, `k` fois plus grande autour de `c`
pub fn grossir(b: Bout, c: V, k: f64) -> Bout { let d = b.d; Bout { os: b.os, d: Box::new(move |p| d(c + (p - c) * (1. / k)) * k) } }
/// réunion fondue sur une largeur `k`
pub fn fondre(a: f64, b: f64, k: f64) -> f64 { let h = (k - (a - b).abs()).max(0.) / k.max(1e-9); a.min(b) - h * h * h * k / 6. }
/// intersection fondue
pub fn tailler(a: f64, b: f64, k: f64) -> f64 { -fondre(-a, -b, k) }
/// tous les morceaux fondus dans l'ordre
pub fn argile(l: &[(f64, Bout)], p: V) -> f64 { let mut d = 1e9; for (k, b) in l { d = fondre(d, (b.d)(p), *k); } d }
pub fn pente(f: &dyn Fn(V) -> f64, p: V) -> V {
    const E: f64 = 1e-3; V(f(p + V(E, 0., 0.)) - f(p - V(E, 0., 0.)), f(p + V(0., E, 0.)) - f(p - V(0., E, 0.)), f(p + V(0., 0., E)) - f(p - V(0., 0., E))) * (0.5 / E)
}
