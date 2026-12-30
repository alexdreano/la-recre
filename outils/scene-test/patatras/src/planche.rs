//! La planche : érable cintré, grip, essieux d'acier, roues brillantes, trois décors peints. Une seule forme ; `planche`, dans matieres.wgsl, la peint et fait tourner les roues. Couleur d'un point : (matière / 8, place dans l'épaisseur, côté de l'essieu).
use crate::corps::{cambre, DESSUS, ESSIEU, ROUE}; use scene_paf::{chantier::{self, Point}, geo::*, scene::Scene}; use std::f64::consts::TAU;
const LONG: f64 = 0.84; const LARGE: f64 = 0.226; const EPAIS: f64 = 0.017; const GRIP: f64 = 0.; const PLIS: f64 = 1.; const DECOR: f64 = 2.; const ACIER: f64 = 3.; const ROUE_: f64 = 4.;
#[derive(Default)] struct Filet { p: Vec<Point>, t: Vec<[u32; 3]> }
impl Filet {
    /// une nappe `f(u, v)`, retournée si `envers`
    fn nappe(&mut self, nu: usize, nv: usize, envers: bool, c: impl Fn(f64, f64) -> [f64; 3], f: impl Fn(f64, f64) -> V) {
        let d = self.p.len() as u32; let e = 1e-3; for j in 0..=nv { for i in 0..=nu { let (u, v) = (i as f64 / nu as f64, j as f64 / nv as f64); let (u0, u1, v0, v1) = ((u - e).max(0.), (u + e).min(1.), (v - e).max(0.), (v + e).min(1.)); let mut n = (f(u1, v) - f(u0, v)).croix(f(u, v1) - f(u, v0)); if n.long() < 1e-12 { let (a, b) = (mel(u, 0.5, 0.02), mel(v, 0.5, 0.02)); n = (f(a + e, b) - f(a - e, b)).croix(f(a, b + e) - f(a, b - e)); } let n = n.unit() * if envers { -1. } else { 1. }; self.p.push(Point { p: f(u, v), n, c: c(u, v).map(|v| v as f32) }); } }
        let w = nu as u32 + 1; for j in 0..nv as u32 { for i in 0..nu as u32 { let k = d + j * w + i; self.t.extend(if envers { [[k, k + w, k + 1], [k + 1, k + w, k + w + 1]] } else { [[k, k + 1, k + w], [k + 1, k + w + 1, k + w]] }); } }
    }
    /// une pièce tournée autour de x : profil (x, rayon)
    fn tournee(&mut self, o: V, profil: &[(f64, f64)], n: usize, m: f64) { let l = profil.len() - 1; self.nappe(n, l, false, |_, _| [m / 8., 0., (o.2 > 0.) as u8 as f64], |u, v| { let q = v * l as f64; let i = (q as usize).min(l - 1); let (a, b) = (profil[i], profil[i + 1]); let t = q - i as f64; let (x, r) = (mel(a.0, b.0, t), mel(a.1, b.1, t)); let w = u * TAU; o + V(x, r * libm::cos(w), r * libm::sin(w)) }); }
}
/// demi-largeur du plateau à cette distance du centre : bouts ronds
fn demi(z: f64) -> f64 { let e = b01((z.abs() - 0.3) / 0.12); LARGE / 2. * (1. - e * e).sqrt() }
fn sur(u: f64, v: f64, y: f64) -> V { let a = v * 2. - 1.; let z = LONG / 2. * libm::sin(a * std::f64::consts::PI / 2.); let x = (u * 2. - 1.) * demi(z); V(x, y + cambre(z) + (x / 0.1) * (x / 0.1) * 0.004, z) }
/// pose la planche dans la scène ; rend son objet et sa matière. `reglages` : tour des roues, décor, teinte des roues
pub fn poser(s: &mut Scene, decor: usize) -> (usize, usize) {
    let mut f = Filet::default(); f.nappe(8, 40, true, |_, _| [GRIP / 8., 1., 0.], |u, v| sur(u, v, DESSUS)); f.nappe(8, 40, false, |_, _| [DECOR / 8., 0., 0.], |u, v| sur(u, v, DESSUS - EPAIS));
    // la tranche, un peu bombée
    f.nappe(96, 4, false, |_, v| [PLIS / 8., v, 0.], |u, v| { let (c, a) = if u < 0.5 { (0., u * 2.) } else { (1., 2. - u * 2.) }; let p = sur(c, a, DESSUS - EPAIS + v * EPAIS); let q = V(p.0, 0., p.2 * 0.6).unit(); p + q * (0.003 * libm::sin(v * std::f64::consts::PI)) });
    for s in [-1., 1.] { let o = V(0., ROUE, s * ESSIEU); f.tournee(o, &[(-0.108, 0.), (-0.108, 0.008), (0.108, 0.008), (0.108, 0.)], 10, ACIER); f.tournee(o + V(0., 0.012, 0.), &[(-0.066, 0.), (-0.06, 0.012), (-0.04, 0.016), (0.04, 0.016), (0.06, 0.012), (0.066, 0.)], 12, ACIER);
        // le socle : un pavé évasé sous le bois
        f.nappe(24, 3, true, |_, _| [ACIER / 8., 0., 0.], |u, v| { let w = u * TAU; let (c, n) = (libm::cos(w), libm::sin(w)); let q = |v: f64| v.signum() * v.abs().powf(0.35); let k = mel(0.6, 1., v); V(q(c) * 0.034 * k, mel(ROUE + 0.014, DESSUS - EPAIS + 0.001, v), s * ESSIEU + q(n) * 0.045 * k) });
        for c in [-1., 1.] { f.tournee(o + V(c * 0.092, 0., 0.), &[(-0.021, 0.), (-0.021, 0.013), (-0.018, 0.0155), (-0.019, 0.021), (-0.015, ROUE - 0.003), (-0.009, ROUE), (0.009, ROUE), (0.015, ROUE - 0.003), (0.019, 0.021), (0.018, 0.0155), (0.021, 0.013), (0.021, 0.)], 26, ROUE_); } }
    let o = chantier::forme(s, "planche", &f.p, &f.t, reglages(0., decor), true); (o, s.d.objets[o].parts[0].matiere)
}
pub fn reglages(tour: f64, decor: usize) -> Vec<f32> { let mut v = vec![0.; 16]; v[0] = (tour % TAU) as f32; v[1] = decor as f32; v[2] = ROUE as f32; v[3] = ESSIEU as f32; v }
