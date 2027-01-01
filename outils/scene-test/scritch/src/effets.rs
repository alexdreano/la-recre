//! Poussière de craie, miettes de gomme, copeaux, paillettes en l'air : un seul nuage de points.
use crate::outils::COULEURS; use vivant::{De, V, teinte};
/// 0 poussière douce, 1 petit éclat carré, 2 paillette, 3 goutte ronde
#[derive(Clone, Copy)] pub struct Jet<'a> { pub c: &'a [&'a str], pub v: f64, pub haut: f64, pub t: f64, pub d: f64, pub genre: u8, pub sol: f64, pub etale: f64 }
impl Default for Jet<'_> { fn default() -> Self { Jet { c: &["#ffffff"], v: 1., haut: 1., t: 0.1, d: 0.7, genre: 0, sol: 0.03, etale: 0.08 } } }
#[derive(Clone, Copy, Default)] struct Grain { v: V3, t: f64, d: f64, s: f64, g: f64, sol: f64 } type V3 = [f64; 3];
pub struct Effets { p: Vec<Grain>, i: usize, pub places: Vec<f32>, pub teintes: Vec<f32>, pub tailles: Vec<f32>, pub change: bool, pub temps: f64 }
pub fn vives() -> [&'static str; 9] { std::array::from_fn(|i| COULEURS[i].1) }
impl Effets {
    pub fn nouveaux(tactile: bool) -> Effets { let n = if tactile { 260 } else { 520 }; Effets { p: vec![Grain::default(); n], i: 0, places: vec![-99.; n * 3], teintes: vec![0.; n * 3], tailles: vec![0.; n * 2], change: true, temps: 0. } }
    pub fn jet(&mut self, de: &mut De, p: V, nb: usize, j: Jet) { for _ in 0..nb { self.i = (self.i + 1) % self.p.len(); let i = self.i; let (a, f) = (de.un() * 6.283, j.v * de.entre(0.25, 1.)); let e = j.etale; let q = [p.0 + de.entre(-e, e), j.sol.max(p.1 + de.entre(0., e)), p.2 + de.entre(-e, e)]; self.p[i] = Grain { v: [libm::cos(a) * f, j.haut * de.entre(0.4, 1.2), libm::sin(a) * f], t: 0., d: j.d * de.entre(0.7, 1.3), s: j.t * de.entre(0.6, 1.3), g: if j.genre > 0 { 9. } else { -0.2 }, sol: j.sol }; let c = teinte(j.c[(de.un() * j.c.len() as f64) as usize]); for k in 0..3 { self.places[i * 3 + k] = q[k] as f32; self.teintes[i * 3 + k] = c[k] as f32; } self.tailles[i * 2 + 1] = (j.genre as f64 + de.un() * 0.95) as f32; self.change = true; } }
    pub fn vivre(&mut self, dt: f64) { self.temps += dt; for (i, q) in self.p.iter_mut().enumerate() { if q.s == 0. { continue; } self.change = true; q.t += dt; if q.t > q.d { q.s = 0.; self.tailles[i * 2] = 0.; continue; } q.v[1] -= q.g * dt; let f = libm::exp(-dt * if q.g > 1. { 1.2 } else { 3. }); q.v[0] *= f; q.v[2] *= f; let p = &mut self.places[i * 3..i * 3 + 3]; for k in 0..3 { p[k] += (q.v[k] * dt) as f32; } if (p[1] as f64) < q.sol { p[1] = q.sol as f32; q.v[1] *= -0.25; q.v[0] *= 0.6; q.v[2] *= 0.6; } self.tailles[i * 2] = (q.s * ((1. - q.t / q.d) * 3.).min(1.)) as f32; } }
}
