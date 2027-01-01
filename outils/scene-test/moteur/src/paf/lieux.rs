//! Ce qui bouge dans la serre, sous l'aurore et sous l'océan : les mêmes mouvements que `monter` dans games/paf/decor-serre.js, decor-aurore.js et decor-ocean.js. La liste vient de `vivants` (outils/scene-test/lieux.js). Les poissons, les bras des méduses et les bulles sont animés par la carte graphique (lieux/ocean.wgsl).
use super::animal::{Rep, V3, dans, echelle, rot, sortir, xyz, yxz}; use libm::{atan2, cos, sin}; use serde::Deserialize; use std::f64::consts::PI;
/// `objets` et `n` : leur ordre et leur sens dépendent du genre
#[derive(Deserialize, Clone)] pub struct Vivant { pub genre: String, pub objets: Vec<usize>, n: Vec<f64> }
/// un objet, sa nouvelle place, sa nouvelle force
pub type Geste = (usize, Option<[f32; 16]>, Option<f64>);
const RAYON: f64 = 18.5; const CENTRE: f64 = -1.5;
fn place(p: V3, r: [V3; 3], s: V3) -> Rep { Rep { r: echelle(r, s), p } }
pub fn vivre(v: &Vivant, t: f64) -> Vec<Geste> {
    let (o, n) = (&v.objets, &v.n); let seul = |k: usize, r: Rep| (o[k], Some(sortir(&r)), None);
    match v.genre.as_str() {
        // deux ailes et un corps ; il se tourne vers où il va
        "papillon" => { let (a, x, z, y, s) = (n[0], n[1], n[2], n[3], n[4]); let ou = |t: f64| { let q = t * 0.45 + a; [x + sin(q * 1.3) * 1.1 + sin(q * 3.1) * 0.3, y + sin(q * 2.3) * 0.5 + sin(t * 5. + a).abs() * 0.07, z + cos(q) * 2.4] }; let (p, d) = (ou(t), ou(t - 1. / 60.)); let g = place(p, rot(1, atan2(p[0] - d[0], p[2] - d[2])), [s; 3]); let b = sin(t * 7. + a).abs() * 1.25 - 0.1;
            let aile = |k: usize, c: f64| seul(k, dans(&g, &place([0.; 3], rot(2, b * c), [c, 1., 1.]))); vec![aile(0, 1.), aile(1, -1.), seul(2, g)] }
        "embruns" => { let s = 3.2 + 0.4 * sin(t * 1.1 + n[0] * 2.); let p = [[-0.8, 0.8, -26.4], [0.9, 0.7, -26.3], [0., 1.1, -26.2]][n[0] as usize]; vec![seul(0, place(p, rot(0, 0.), [s; 3]))] }
        "lotus" => vec![seul(0, place([n[1], 0.38 + sin(t * 1.1 + n[0]) * 0.015, n[2]], rot(1, sin(t * 0.2 + n[0]) * 0.3), [n[3]; 3]))],
        // force moyenne, part qui tremble, à quel rythme, second rythme
        "halos" => vec![(o[0], None, Some(n[0] + n[1] * sin(t * n[2]) * if n[3] > 0. { sin(t * n[3]) } else { 1. }))],
        "fumee" => { let (x, y, z, s, d) = (n[0], n[1], n[2], n[3], n[4]); let u = (t * 0.09 + d) % 1.; let p = [x + u * u * 4. * s + sin(t * 0.5 + d * 9.) * 0.2, y + u * 4.4 * s, z]; vec![(o[0], Some(sortir(&place(p, rot(0, 0.), [s * (0.9 + u * 3.); 3]))), Some(0.32 * (u * 6.).min(1.) * (1. - u)))] }
        // le corps, puis quatre nageoires
        "tortue" => { let a = -PI / 2. + sin(t * 0.06) * 1.25; let v = if cos(t * 0.06) >= 0. { 1. } else { -1. }; let r = RAYON + 3.4; let g = Rep { r: yxz(-0.1 * cos(t * 0.35), atan2(-sin(a) * v, cos(a) * v), 0.1 * v), p: [cos(a) * r, 7.4 + sin(t * 0.35) * 0.7, CENTRE + sin(a) * r] };
            let mut l = vec![]; for (i, q) in n.chunks(4).enumerate() { let (s, loin) = (q[3], i > 1); l.push(seul(i + 1, dans(&g, &place([q[0], q[1], q[2]], xyz(0., s * cos(t * 1.5) * 0.2, s * sin(t * 1.5 + if loin { 1. } else { 0. }) * if loin { 0.25 } else { 0.5 }), [s, 1., 1.])))); } l.push(seul(0, g)); l }
        "meduse" => vec![seul(0, place([n[1], n[2] + sin(t * 0.3 + n[0] * 2.) * 1.1, n[3]], rot(2, sin(t * 0.25 + n[0]) * 0.16), [n[4]; 3]))],
        // taille, puis pour chaque morceau : sa place, son côté, si c'est la queue
        "baleine" => { let u = (t * 0.012 + 0.32) % 1.; let g = place([-62. + 124. * u, 13. + sin(t * 0.22) * 1.4, -52.], yxz(-0.07 * cos(t * 0.22), PI / 2. - 0.12, 0.), [n[0]; 3]); n[1..].chunks(5).enumerate().map(|(i, q)| seul(i, dans(&g, &place([q[0], q[1], q[2]], rot(0, if q[4] > 0. { sin(t * 0.9) * 0.32 } else { 0. }), [q[3], 1., 1.])))).collect() }
        _ => vec![],
    }
}
#[cfg(test)] mod essais {
    use super::*;
    #[test] fn tout_reste_en_place() { for (g, n, k) in [("papillon", vec![1.9, 8.6, -4., 2., 1.25], 3), ("fumee", vec![0., 5., -20., 1.5, 0.4], 1), ("halos", vec![0.62, 0.1, 6., 3.7], 1), ("baleine", [vec![1.7], vec![0.; 5], vec![0., 0.7, -6.6, 1., 1.]].concat(), 2)] { let v = Vivant { genre: g.into(), objets: (0..k).collect(), n }; for i in 0..4000 { for (_, m, f) in vivre(&v, i as f64 * 0.37) { assert!(m.is_none_or(|m| m.iter().all(|x| x.is_finite() && x.abs() < 120.)) && f.is_none_or(|f| (0. ..=1.).contains(&f)), "{g}"); } } } }
}
