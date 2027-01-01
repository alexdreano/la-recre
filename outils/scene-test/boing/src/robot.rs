//! Un joueur automatique : il essaie des coups « dans sa tête » avec la vraie physique, et garde celui qui finit le plus près du trou.
use crate::physique::*;
/// chemin qu'il reste à faire : on suit la route du trou
pub fn reste(tr: &Trou, b: &Balle, t: f64) -> f64 {
    let r = &tr.route; let [tx, tz, _] = tr.place(t); let (x, z) = (b.p[0], b.p[2]); let mut best = 1e9f64;
    for i in 0..r.len() - 1 { let (l, u, e) = proche(r[i], r[i + 1], x, z); let mut s = l.sqrt() * (1. - u); for q in r[i + 1..].windows(2) { s += (q[1][0] - q[0][0]).hypot(q[1][1] - q[0][1]); } best = best.min(s + e * 1.3); }
    let d = (tx - x).hypot(tz - z); if d < 3. { d.min(best) } else { best }
}
/// un point et un bout de route : longueur au carré, place du plus proche, écart
pub fn proche(a: P2, c: P2, x: f64, z: f64) -> (f64, f64, f64) { let (dx, dz) = (c[0] - a[0], c[1] - a[1]); let l = dx * dx + dz * dz; let l = if l == 0. { 1. } else { l }; let u = borne(((x - a[0]) * dx + (z - a[1]) * dz) / l); (l, u, (x - a[0] - dx * u).hypot(z - a[1] - dz * u)) }
/// un coup : angle, force, attente avant de frapper, attente dans le canon
#[derive(Clone, Copy, Debug)] pub struct Coup { pub a: f64, pub f: f64, pub w: f64, pub tir: f64 }
pub struct Fini { pub b: Balle, pub t: f64, pub etoile: bool, pub sans_fin: bool }
/// joue un coup jusqu'au bout
pub fn joue(tr: &Trou, b0: &Balle, t: f64, c: Coup) -> Fini {
    let (mut b, mut t, mut corps) = (b0.clone(), t, vec![]); let (mut etoile, mut k) = (false, 0.); let mut i = 0; while (i as f64) < c.w / PAS { b.pas(tr, t, None, &mut corps); t += PAS; i += 1; if b.finie != Fin::Non { return Fini { b, t, etoile, sans_fin: false }; } }
    b.frappe(c.a, c.f); let e = tr.etoile; for n in 0..3000 {
        b.pas(tr, t, None, &mut corps); t += PAS; if b.canon.is_some() { k += PAS; if k > c.tir { b.feu(tr, t); } } if loin(b.p, e) < 0.75 { etoile = true; } if b.finie != Fin::Non || n > 20 && b.au_repos() { return Fini { b, t, etoile, sans_fin: false }; }
    } Fini { b, t, etoile, sans_fin: true }
}
pub fn loin(a: P3, b: P3) -> f64 { ((a[0] - b[0]).powi(2) + (a[1] - b[1]).powi(2) + (a[2] - b[2]).powi(2)).sqrt() }
pub fn meilleur(tr: &Trou, b: &Balle, t: f64, h: &mut dyn FnMut() -> f64, essais: usize) -> Option<Coup> {
    let (mut best, mut m) = (None, 1e9); let [tx, tz, _] = tr.place(t); let d = (tx - b.p[0]).atan2(-(tz - b.p[2]));
    for i in 0..essais { let c = Coup { a: if i % 3 > 0 { d + (h() - 0.5) * 1.6 } else { (h() - 0.5) * 6.28 }, f: 0.04 + h() * 0.96, w: 0.15 + h() * 3., tir: h() * 5.5 }; let r = joue(tr, b, t, c); let s = if r.b.finie == Fin::Trou { -1. } else if r.b.finie != Fin::Non || r.sans_fin { 99. } else { reste(tr, &r.b, r.t) }; if s < m { m = s; best = Some(c); if s < 0. { break; } } } best
}
