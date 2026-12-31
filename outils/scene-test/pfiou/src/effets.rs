//! Poussière, étincelles, lucioles, gouttes : un seul nuage de points.
use libm::{cos, exp, sin}; use std::f64::consts::PI; use vivant::*;
/// les dessins de la planche : disque, étoile, goutte
pub const DOUX: u8 = 0; pub const PLEIN: u8 = 1; pub const ETOILE: u8 = 3; pub const GOUTTE: u8 = 7;
#[derive(Clone, Copy, Debug)] pub struct Grain { pub v: f64, pub t: f64, pub c: &'static str, pub lum: f64, pub on: f64, pub vx: f64, pub vy: f64, pub vz: f64, pub cli: bool, pub fr: f64, pub f: u8, pub a: f64, pub vr: f64, pub gr: f64, pub g: f64, pub(crate) p: V, pub(crate) r: f64, pub(crate) v0: f64, pub(crate) ph: f64, pub(crate) col: [f64; 3] }
pub const GRAIN: Grain = Grain { v: 1., t: 0.2, c: "#ffffff", lum: 1., on: 0., vx: 0., vy: 0., vz: 0., cli: false, fr: 1., f: DOUX, a: 1., vr: 0., gr: 0., g: 0., p: V(0., 0., 0.), r: 0., v0: 1., ph: 0., col: [1.; 3] };
/// ce qu'une gerbe a de particulier
#[derive(Clone, Copy)] pub struct Gerbe { pub f: u8, pub t: Option<f64>, pub lum: f64 } pub const GERBE: Gerbe = Gerbe { f: PLEIN, t: None, lum: 1. };
pub struct Effets { n: N, l: Vec<Grain>, i: usize }
impl Effets {
    pub fn nouveaux(m: &mut Monde) -> Effets { let n = m.n("grains"); let k = m.forme_de(n).attributs["position"].v.len() / 3; Effets { n, l: vec![Grain { v: 0., ..GRAIN }; k], i: 0 } }
    pub fn un(&mut self, d: &mut De, x: f64, y: f64, z: f64, g: Grain) { self.i = (self.i + 1) % self.l.len(); self.l[self.i] = Grain { p: V(x, y, z), v0: g.v, col: fois(teinte(g.c), g.lum), ph: d.entre(0., 7.), ..g }; }
    pub fn gerbe(&mut self, d: &mut De, x: f64, y: f64, z: f64, n: usize, cols: &[&'static str], f: f64, o: Gerbe) { for i in 0..n { let a = d.entre(0., 2. * PI); let v = f * d.entre(0.4, 1.1); let g = Grain { vx: cos(a) * v * 0.6, vz: sin(a) * v * 0.6, vy: f * d.entre(0.6, 1.3), v: d.entre(0.7, 1.3), t: o.t.unwrap_or(d.entre(0.1, 0.2)), c: cols[i % cols.len()], f: o.f, lum: o.lum, g: 7., fr: 0.8, ..GRAIN }; self.un(d, x, y, z, g); } }
    pub fn vider(&mut self) { for g in &mut self.l { g.v = 0.; } }
    pub fn avancer(&mut self, m: &mut Monde, dt: f64) {
        for q in self.l.iter_mut().filter(|q| q.v > 0.) { q.v -= dt; let k = exp(-q.fr * dt); q.vx *= k; q.vz *= k; q.vy = q.vy * if q.g != 0. { 1. } else { k } - q.g * dt; q.p.0 += (q.vx + sin(q.v * 4. + q.ph) * q.on) * dt; q.p.1 += q.vy * dt; q.p.2 += q.vz * dt; q.r += q.vr * dt; }
        let f = m.forme_de(self.n); for (o, q) in f.sommets("position").chunks_exact_mut(3).zip(&self.l) { o.copy_from_slice(&[q.p.0 as f32, q.p.1 as f32, q.p.2 as f32]); }
        for (o, q) in f.sommets("teinte").chunks_exact_mut(4).zip(&self.l) { let u = b01(q.v / q.v0); let e = ((1. - u) * 7.).min(1.) * (u * if q.f > 0 { 5. } else { 1.6 }).min(1.); o.copy_from_slice(&[q.col[0] as f32, q.col[1] as f32, q.col[2] as f32, (q.a * if q.cli { e * (0.5 + 0.5 * sin(q.v * 5. + q.ph)) } else { e }) as f32]); }
        for (o, q) in f.sommets("t").chunks_exact_mut(3).zip(&self.l) { if q.v > 0. { let u = 1. - b01(q.v / q.v0); o.copy_from_slice(&[(q.t * (1. + u * q.gr) * if q.f > 1 { (u * 9.).min(1.) } else { 1. }) as f32, q.f as f32, q.r as f32]); } else { o[0] = 0.; } }
    }
}
