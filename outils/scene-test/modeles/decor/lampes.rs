//! Fils, tubes et lampions : câbles qui pendent, guirlandes, barres et garde-corps. Les lampions rendent aussi leur lumière (`jour::Lampe`).
use super::{forme::*, jour::Lampe}; use crate::{geo::*, modeles::hexa}; use std::f64::consts::{PI, TAU};
/// un fil qui pend de `a` à `b` ; `creux` : ce qu'il descend au milieu
pub fn pendu(a: V, b: V, creux: f64, t: f64) -> V { a.vers(b, t) - V(0., creux * 4. * t * (1. - t), 0.) }
pub fn cable(a: V, b: V, creux: f64, r: f64, c: C3) -> Pile { let n = (((b - a).long() / 0.35) as usize).max(6); tube(&(0..=n).map(|i| (pendu(a, b, creux, i as f64 / n as f64), r)).collect::<Vec<_>>(), 5, c) }
/// un lampion de papier plissé, suspendu à l'origine. `forme` : 0 rond, 1 haut, 2 aplati ; `r` : rayon ; `fin` : 1 de près, 0.3 quand il y en a des centaines
pub fn lampion(forme: u8, r: f64, c: C3, fin: f64) -> (Pile, V) { let q = |n: usize, mini: usize| ((n as f64 * fin) as usize).max(mini);
    let (large, haut) = [(1., 0.92), (0.78, 1.25), (1.18, 0.7)][forme as usize % 3]; let (large, haut) = (large * r, haut * r); let cotes = [9., 11., 7.][forme as usize % 3]; let tige = r * 0.55; let bois = hexa("#5a3440"); let centre = V(0., -tige - haut, 0.);
    // le papier : une boule que des cercles de bambou pincent ; plus claire au milieu, là où est la flamme
    let mut o = nappe(q(26, 11), q(44, 10), c, |u, v| { let a = u * TAU; let t = mel(0.1, 0.9, v) * PI; let pli = 1. - 0.035 * (v * cotes * PI).cos().abs().powi(6); let q = t.sin() * large * pli; centre + V(a.cos() * q, t.cos() * haut, a.sin() * q) });
    for q in &mut o.pts { let d = q.p - centre; if q.n.dot(d) < 0. { q.n = -q.n; } let k = (d.1 / haut).abs(); let pince = ((((libm::acos((d.1 / haut).clamp(-1., 1.)) / PI - 0.1) / 0.8) * cotes * PI).cos().abs()).powi(10); q.lueur = 0.72 * (1. - 0.45 * k * k) * (1. - 0.4 * pince); q.c = [q.c[0], q.c[1], q.c[2]].map(|v| v * (1. - 0.25 * pince)); }
    let bout = large * (0.1f64 * PI).sin(); let y = haut * (0.1f64 * PI).cos(); for s in [-1., 1.] { o.ajouter(tour(&[(0.001, -0.02 * r), (bout * 1.12, -0.02 * r), (bout * 1.2, 0.05 * r), (bout * 1.12, 0.12 * r), (0.001, 0.12 * r)], q(16, 7), bois).poli(0.4).en(0., centre.1 + s * y - 0.05 * r, 0.)); }
    o.ajouter(tube(&[(V(0., 0., 0.), r * 0.03), (V(0., -tige - haut + y, 0.), r * 0.03)], 5, bois));
    // le pompon
    let bas = centre.1 - y; let fil = c.map(|v| (v * 0.8 + 0.05).min(1.)); o.ajouter(tube(&[(V(0., bas, 0.), r * 0.03), (V(0., bas - 0.22 * r, 0.), r * 0.03)], 5, bois)); o.ajouter(tour(&[(0.05 * r, -0.5 * r), (0.1 * r, -0.48 * r), (0.085 * r, -0.1 * r), (0.06 * r, 0.), (0.001, 0.02 * r)], q(9, 5), fil).en(0., bas - 0.2 * r, 0.)); (o, centre)
}
/// une guirlande de `n` lampions entre deux points : le fil, puis chacun à son tour
#[allow(clippy::too_many_arguments)] pub fn guirlande(d: &mut De, a: V, b: V, creux: f64, n: usize, r: f64, couleurs: &[&str], fin: f64, o: &mut Pile, lampes: &mut Vec<Lampe>) {
    o.ajouter(cable(a, b, creux, if fin < 0.5 { 0.02 } else { 0.011 }, hexa("#3b2a3e"))); let debut = d.un() * 9.; for i in 0..n { let t = (i as f64 + 0.5) / n as f64; let c = hexa(couleurs[(i + debut as usize) % couleurs.len()]); let r = r * d.entre(0.86, 1.14); let (l, centre) = lampion((d.un() * 3.) as u8, r, c, fin); let p = pendu(a, b, creux, t); let tourne = Rep { r: Rot::y(d.entre(0., TAU)) * Rot::z(d.entre(-0.07, 0.07)), p }; o.ajouter(l.poser(tourne)); lampes.push(Lampe { p: tourne * centre, c: chaude(c), force: 1.5 * r / 0.2, r: r * 1.35 }); }
}
/// la lumière d'une flamme à travers un papier de cette couleur
pub fn chaude(c: C3) -> C3 { [0.55 + 0.45 * c[0], 0.25 + 0.5 * c[1], 0.08 + 0.5 * c[2]] }
/// un poteau tourné : socle, bague, boule au sommet
pub fn poteau(h: f64, r: f64, c: C3, tete: C3) -> Pile { let mut o = tour(&[(r * 2.2, 0.), (r * 2.2, r * 0.7), (r * 1.9, r), (r * 1.35, r * 1.6), (r * 1.1, r * 3.), (r * 0.95, h * 0.5), (r * 0.85, h - r * 1.6), (r * 1.3, h - r * 1.4), (r * 1.3, h - r * 0.8), (r * 0.7, h - r * 0.5)], 14, c).poli(0.35); for q in &mut o.pts { q.n = q.n.unit(); } o.ajouter(boule(r * 1.35, 14, tete).poli(0.7).en(0., h + r * 0.4, 0.)); o }
/// une barre ronde le long de points, bouts fermés par une boule
pub fn barre(p: &[V], r: f64, c: C3) -> Pile { let mut l = vec![]; for k in p.windows(2) { let n = (((k[1] - k[0]).long() / 0.25) as usize).max(1); for i in 0..n { l.push((k[0].vers(k[1], i as f64 / n as f64), r)); } } l.push((*p.last().unwrap(), r)); let mut o = tube(&l, 12, c); for q in [p[0], *p.last().unwrap()] { o.ajouter(boule(r * 1.02, 12, c).en(q.0, q.1, q.2)); } o.poli(0.75) }
