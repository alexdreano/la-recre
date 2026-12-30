//! La grenouille : un corps d'argile, quatre membres pliés comme un ressort, de grands yeux d'ambre, des fleurs sur la tête. Peau vernie, à l'opposé des fourrures du fonds : matière « grenouille ». Mesures de `games/plouf/perso.js`. Elle regarde vers +z.
use scene_paf::geo::*; use std::f64::consts::PI;
/// 0 le corps, 1 la tête, puis pour chaque côté : cuisse, mollet, pied, bras, avant-bras, main
pub const OS: usize = 14; const CORPS: usize = 0; const TETE: usize = 1; fn os(cote: usize, k: usize) -> usize { 2 + cote * 6 + k }
/// ce que `matieres.wgsl` lit après les os : le visage
pub const VISAGE: usize = 30;
#[cfg(not(target_arch = "wasm32"))] pub use modele::sculpter;
#[cfg(not(target_arch = "wasm32"))] mod modele {
    use super::*; use crate::formes::Piece; use scene_paf::modeles::{decor::forme::*, hexa, maillage::mailler, melc}; use std::f64::consts::TAU;
    const OEUFS: [(V, V); 5] = [(V(0., 0.31, -0.15), V(0.39, 0.28, 0.37)), (V(0., 0.5, 0.02), V(0.315, 0.34, 0.31)), (V(0., 0.83, 0.15), V(0.5, 0.285, 0.41)), (V(0.285, 1.03, 0.13), V(0.185, 0.185, 0.185)), (V(-0.285, 1.03, 0.13), V(0.185, 0.185, 0.185))];
    fn champ(p: V) -> f64 { let mut d = 9.; for (c, r) in OEUFS { let q = p - c; let k0 = V(q.0 / r.0, q.1 / r.1, q.2 / r.2).long(); let k1 = V(q.0 / r.0 / r.0, q.1 / r.1 / r.1, q.2 / r.2 / r.2).long(); let e = if k1 > 0. { k0 * (k0 - 1.) / k1 } else { -0.2 }; let k = 0.13; let h = b01(0.5 + 0.5 * (d - e) / k); d = d + (e - d) * h - k * h * (1. - h); } d }
    /// un os charnu, de l'origine vers +y
    fn chair(r0: f64, r1: f64, gras: f64, l: f64) -> Vec<(f64, f64)> { let (a, b) = (-r0 / l * 0.96, 1. + r1 / l * 0.96); (0..=20).map(|i| { let t = (1. - (i as f64 / 20. * PI).cos()) / 2.; let y = mel(a, b, t); let u = b01(y); let r = mel(r0, r1, u) + gras * (u * PI).sin().powf(1.5); let e = if y < 0. { y / a } else if y > 1. { (y - 1.) / (b - 1.) } else { 0. }; ((r * (1. - e * e).max(0.).sqrt()).max(1e-4), y * l) }).collect() }
    fn palme(l: f64, w: f64, rb: f64) -> Pile { let (vif, vert, fonce, bout) = (hexa("#8be04a"), hexa("#4fb63c"), hexa("#0c8450"), hexa("#ff9a35")); let dessus = |v: f64, u: f64| { let k = v * 2. - 1.; let d = 0.72 + 0.28 * (k * 3. * PI).cos().powi(2); V(k * w * (0.28 + 0.72 * u.powf(0.8)), 0.03 * (1. - u) + 0.016 * (k * PI * 0.5).cos() + 0.006, u * l * d) }; let mut o = nappe(18, 7, vif, dessus).vers(HAUT).teindre(|p, _, c| melc(c, fonce, 0.35 * doux(l * 0.9, 0.1, p.2))); o.ajouter(nappe(18, 5, vif, |v, u| dessus(v, u) - V(0., 0.012, 0.)).vers(-HAUT).teindre(|_, _, c| melc(c, fonce, 0.3)));
        for k in [-1., 0., 1.] { let (x, z) = (k * w * 0.93, l * if k != 0. { 0.95 } else { 1.04 }); o.ajouter(tube(&[(V(0., 0.03, 0.), rb * 0.5), (V(x * 0.5, 0.034, z * 0.5), rb * 0.46), (V(x * 0.95, 0.03, z * 0.95), rb * 0.5)], 10, vert)); let mut b = boule(1., 14, bout).teindre(|p, _, c| melc(c, hexa("#ffd98a"), b01(p.1 * 0.7))); for q in &mut b.pts { q.p = V(x, 0.032, z) + q.p.fois(V(rb, rb * 0.74, rb * 1.08)); } o.ajouter(b); } o }
    pub fn sculpter() -> Piece {
        let mut o = Piece { nom: "grenouille".into(), ..Default::default() }; let f = |v: V| [v.0 as f32, v.1 as f32, v.2 as f32]; let mut met = |p: &Pile, lien: &dyn Fn(V) -> [f32; 4], c: &dyn Fn(&Pt) -> [f32; 4]| { let d = o.p.len() as u32; for q in &p.pts { o.p.push(f(q.p)); o.n.push(f(q.n)); o.c.push(c(q)); o.os.push(lien(q.p)); } for t in &p.tri { let [a, b, c] = t.map(|i| p.pts[i as usize]); let n = (b.p - a.p).croix(c.p - a.p); if n.long() < 1e-11 { continue; } let t = t.map(|i| i + d); o.t.extend(if n.dot(a.n + b.n + c.n) < 0. { [t[0], t[2], t[1]] } else { t }); } };
        let m = mailler(&champ, V(-0.62, -0.05, -0.62), V(0.62, 1.3, 0.66), 0.029, 4); let corps = Pile { pts: m.p.iter().zip(&m.n).map(|(p, n)| Pt { p: *p, n: *n, c: [1.; 3], poli: 0., lueur: 0., uv: [0.; 2], genre: 0 }).collect(), tri: m.t }; met(&corps, &|p| [CORPS as f32, TETE as f32, doux(0.52, 0.8, p.1) as f32, 0.], &|_| [1., 1., 1., 0.]);
        // les yeux : une boule, où la matière dessine iris et paupières. La couleur porte le côté
        for s in [-1f64, 1.] { let r = Rep { r: Rot::y(s * 0.3), p: V(s * 0.3, 1.06, 0.222) }; let b = boule(0.186, 30, [1.; 3]); let l: Vec<[f32; 4]> = b.pts.iter().map(|q| { let d = q.p.unit(); [d.0 as f32, d.1 as f32, d.2 as f32, if s < 0. { 3. } else { 4. }] }).collect(); let b = b.poser(r); let i = std::cell::Cell::new(0); met(&b, &|_| [TETE as f32, TETE as f32, 0., 0.], &|_| { let k = i.get(); i.set(k + 1); l[k] }); }
        for c in 0..2 { for (k, (r0, r1, gras, teinte, l)) in [(0, (0.155, 0.095, 0.035, 0.06, 0.4)), (1, (0.095, 0.054, 0.02, 0.18, 0.4)), (3, (0.092, 0.068, 0.006, 0.06, 0.25)), (4, (0.068, 0.047, 0.006, 0.18, 0.25))] { let p = tour(&chair(r0, r1, gras, l), 20, [1.; 3]); let b = os(c, k) as f32; met(&p, &|_| [b, b, 0., 0.], &|_| [teinte as f32, l as f32, (r0 + gras) as f32, 1.]); } for (k, p) in [(2, palme(0.31, 0.185, 0.056)), (5, palme(0.14, 0.11, 0.04))] { let b = os(c, k) as f32; met(&p, &|_| [b, b, 0., 0.], &|q| [q.c[0] as f32, q.c[1] as f32, q.c[2] as f32, 2.]); } } let _ = TAU; o
    }
}
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Mine { Bien, /// yeux fermés de joie ; `Ravi` : bouche grande ouverte, yeux ouverts
    Joie, Oups, Ravi }
/// comment elle se tient : `e` de 0, assise, à 1, détendue ; `m` bras en avant pour amortir ; `n` bras levés ; `bat` : les jambes battent (en vol)
#[derive(Clone, Copy, Default, Debug)] pub struct Tenue { pub e: f64, pub m: f64, pub n: f64, pub bat: f64 }
/// ce qui la porte, quand il est à portée de pattes. `h` : hauteur du bassin au-dessus de l'appui ; `penche` : bascule du corps ; `ech` : ce qui l'étire
#[derive(Clone, Copy, Debug)] pub struct Appui { pub h: f64, pub penche: f64, pub ech: V }
/// le point autour duquel elle bascule
pub const PIVOT: V = V(0., 0.45, 0.);
/// une matrice qui étire
pub fn etirer(x: f64, y: f64, z: f64) -> Rep { Rep { r: Rot(V(x, 0., 0.), V(0., y, 0.), V(0., 0., z)), p: NUL } }
fn yxz(x: f64, y: f64, z: f64) -> Rot { Rot::y(y) * Rot::x(x) * Rot::z(z) }
/// les os, dans l'ordre de `OS`, chacun placé dans le monde. `corps` : le bassin. Tant que l'appui est à portée, pattes et mains y restent collées : le corps monte, elles se tendent ; il redescend, elles se posent d'abord et plient ensuite
pub fn poser(corps: Rep, tete: Rot, t: Tenue, appui: Option<Appui>) -> [Rep; OS] {
    let mut o = [corps; OS]; let cou = V(0., 0.62, 0.05); o[TETE] = corps * Rep { r: tete, p: cou - tete * cou }; let k = t.e * t.e * (3. - 2. * t.e); let a = t.m.max(t.n);
    for c in 0..2 { let s = if c == 0 { -1. } else { 1. };
        // la place assise, ramenée dans le repère du corps qui monte, bascule et s'étire ; `loin` : à quelle hauteur la patte lâche
        let colle = |b: V, pied: Rot, assis: V, cap: f64, loin: f64| match appui { Some(s) if s.h < loin => { let w = 1. - doux(loin * 0.6, loin, s.h); let q = V(assis.0, (assis.1 - s.h) / s.ech.1, assis.2) - PIVOT; let q = Rot::x(s.penche) * q + PIVOT; (b.vers(q, w), pied.vers(Rot::x(s.penche) * Rot::y(cap), w).net()) } _ => (b, pied) };
        let mut membre = |i: usize, a: V, (b, pied): (V, Rot), vers: V, l: f64| { let (g, b) = pli(a, b, l, l, vers); let r = |p: V, q: V| corps * Rep { r: Rot::selon(q - p, V(1., 0.2, 0.3)), p }; o[os(c, i)] = r(a, g); o[os(c, i + 1)] = r(g, b); o[os(c, i + 2)] = corps * Rep { r: pied, p: b }; };
        membre(0, V(s * mel(0.27, 0.23, k), mel(0.3, 0.27, k), mel(-0.14, -0.22, k)), colle(V(s * mel(0.4, 0.5, k), mel(0.055, -0.16, k) + libm::sin(k * PI) * 0.06, mel(-0.2, -0.8, k) + t.bat * 0.08 * if c == 1 { 1. } else { -1. }), yxz(mel(0., 2.15, k), s * mel(0.62, 0.5, k), 0.), V(s * 0.4, 0.055, -0.2), s * 0.62, 0.52), V(s * mel(0.75, 1., k), mel(0.35, 0.1, k), mel(1., 0.25, k)), 0.4);
        membre(3, V(s * 0.27, mel(0.5, 0.56, a), 0.16), colle(V(s * mel(mel(0.27, 0.36, t.m), 0.5, t.n), mel(mel(0.045, 0.3, t.m), 1., t.n), mel(mel(0.36, 0.6, t.m), 0.3, t.n)), yxz(mel(mel(0., 0.25, t.m), -1.2, t.n), s * mel(0.35, 0.1, a), 0.), V(s * 0.27, 0.045, 0.36), s * 0.35, if t.n > 0.2 { 0. } else { 0.16 }), V(s, -0.1, mel(-0.6, -0.2, a)), 0.25);
    } o
}
/// place de la i-ème fleur de la couronne, sur la tête
pub fn couronne(i: usize) -> Rep { let t = (i as f64 - 2.) * 0.5; Rep { r: Rot::z(-t * 0.75) * Rot::x(-0.35) * Rot::y(i as f64), p: V(libm::sin(t) * 0.36, 0.87 + libm::cos(t) * 0.22, -0.03 - t.abs() * 0.02) } }
/// ce que lit la carte graphique : les os, puis le visage (humeur ; paupières ; regard)
pub fn matrices(l: &[Rep; OS], mine: Mine, regard: (f64, f64), clin: f64) -> Vec<f32> { let mut o = vec![0f32; 1024]; for (i, r) in l.iter().enumerate() { o[i * 16..i * 16 + 16].copy_from_slice(&r.m4()); } let v = VISAGE * 16; o[v] = match mine { Mine::Joie => 1., Mine::Oups => 2., Mine::Ravi => 3., _ => 0. }; o[v + 1] = clin as f32; o[v + 2] = regard.0 as f32; o[v + 3] = regard.1 as f32; o }
