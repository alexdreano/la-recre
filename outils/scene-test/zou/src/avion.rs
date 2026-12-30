//! L'avion en papier, plié en trois (quille, ailes, un second pli par-dessus), et la couronne de papier plissé des anneaux. Calculés au démarrage : rien à télécharger.
use scene_paf::{geo::*, semis::Piece}; use std::f64::consts::TAU;
/// l'encre de ses bords, tirée au hasard à chaque partie
pub const PAPIERS: [&str; 6] = ["#ff4f60", "#1f74e6", "#12a487", "#8450f0", "#ff6f2c", "#f0409a"];
/// le bout de l'aile droite ; l'autre est en face
pub const BOUT: V = V(0.86, 0.19, 0.84);
/// une surface réglée : f(s le long, t en travers) ; clair(s, t)
fn feuille(o: &mut Piece, genre: f32, ns: usize, nt: usize, f: &dyn Fn(f64, f64) -> V, clair: &dyn Fn(f64, f64) -> f64) { let k = o.p.len() as u32; for i in 0..=ns { for j in 0..=nt { let (s, t) = (i as f64 / ns as f64, j as f64 / nt as f64); let e = 0.004; let p = f(s, t); let n = (f(s, t + e) - f(s, t - e)).croix(f(s.max(0.02) + e, t) - f(s.max(0.02) - e, t)).unit(); let n = if n.1 < 0. { -n } else { n }; o.p.push([p.0, p.1, p.2].map(|v| v as f32)); o.n.push([n.0, n.1, n.2].map(|v| v as f32)); o.c.push([t as f32, s as f32, clair(s, t) as f32, genre]); if i > 0 && j > 0 { let w = nt as u32 + 1; let q = k + (i as u32) * w + j as u32; o.t.extend([q - w - 1, q - 1, q - w, q - w, q - 1, q]); } } } }
fn z(s: f64) -> f64 { -1.3 + s * 2.2 }
/// l'aile droite, autour de sa charnière ; la gauche est la même, retournée
pub fn aile() -> Piece { let mut o = Piece { nom: "aile".into(), ..Default::default() }; feuille(&mut o, 1., 18, 24, &|s, t| V(t * s * 0.92, t * s * 0.13 + 0.03 * s * libm::sin(t * 3.1), z(s) - t * s * 0.06), &|_, t| 0.86 + 0.14 * (t * 5.).min(1.)); feuille(&mut o, 2., 18, 8, &|s, t| V(t * s * 0.5, t * s * 0.075 + 0.02 + 0.014 * s, z(s) + 0.02), &|_, t| 0.93 + 0.07 * (t * 4.).min(1.)); o }
pub fn quille() -> Piece { let mut o = Piece { nom: "quille".into(), ..Default::default() }; for k in [1., -1.] { feuille(&mut o, 3., 16, 8, &|s, t| V(k * (0.045 * (1. - t) + 0.008), 0.05 - t * s * 0.42, z(s) + t * s * 0.05), &|_, t| 1. - 0.16 * (1. - t)); let m = o.n.len() - 17 * 9; for n in &mut o.n[m..] { if n[0] * (k as f32) < 0. { *n = n.map(|v| -v); } } } o }
pub fn anneau() -> Piece {
    let mut o = Piece { nom: "anneau".into(), ..Default::default() }; let n = 44; let coin = |i: usize, j: usize| { let a = i as f64 / n as f64 * TAU; let pli = if i % 2 == 1 { 1. } else { -1. }; let b = j as f64 / 4. * TAU; let r = (1. + libm::cos(b) * 0.05) * (1. + 0.022 * pli); V(libm::cos(a) * r, libm::sin(a) * r, libm::sin(b) * 0.095) };
    for i in 0..n { for j in 0..4 { let q = [coin(i, j), coin(i + 1, j), coin(i + 1, j + 1), coin(i, j + 1)]; let m = (q[2] - q[0]).croix(q[3] - q[1]).unit(); let c = (q[0] + q[2]) * 0.5; let axe = V(c.0, c.1, 0.).unit(); let m = if m.dot(c - axe) < 0. { -m } else { m }; let k = o.p.len() as u32; for p in q { o.p.push([p.0, p.1, p.2].map(|v| v as f32)); o.n.push([m.0, m.1, m.2].map(|v| v as f32)); o.c.push([0., 0., if i % 2 == 1 { 1.08 } else { 0.84 }, 1.]); } o.t.extend([k, k + 1, k + 2, k, k + 2, k + 3]); } } o
}
