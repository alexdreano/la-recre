//! Poussière, cœurs, notes, étincelles, fumée, lucioles, gouttes : un seul nuage de points, dessinés d'après une petite planche.
use crate::formes::{C3, PI, c}; use libm::{cos, exp, sin}; use vivant::{N, *};
pub mod dessin { pub const DOUX: u8 = 0; pub const PLEIN: u8 = 1; pub const COEUR: u8 = 2; pub const ETOILE: u8 = 3; pub const NOTE: u8 = 4; pub const Z: u8 = 5; pub const PETALE: u8 = 6; }
/// vitesse, durée, taille, dessin, opacité, chute, frein, angle et sa vitesse, grossissement, éclat, ondulation, clignotement
#[derive(Clone, Copy)] pub struct Grain { pub v: V, pub vie: f64, pub t: f64, pub f: u8, pub a: f64, pub g: f64, pub fr: f64, pub r: f64, pub vr: f64, pub gr: f64, pub lum: f64, pub on: f64, pub cli: bool }
pub const GR: Grain = Grain { v: V(0., 0., 0.), vie: 1., t: 0.2, f: 0, a: 1., g: 0., fr: 1., r: 0., vr: 0., gr: 0., lum: 1., on: 0., cli: false };
#[derive(Clone, Copy)] struct Point { o: Grain, p: V, vie0: f64, c: C3, ph: f64 }
pub struct Effets { points: Vec<Point>, i: usize, pub de: De }
impl Effets {
    pub fn nouveau(n: usize, graine: u64) -> Effets { Effets { points: vec![Point { o: Grain { vie: 0., ..GR }, p: V(0., 0., 0.), vie0: 1., c: [1.; 3], ph: 0. }; n], i: 0, de: De::nouveau(graine) } }
    pub fn un(&mut self, p: V, coul: &str, o: Grain) { self.i = (self.i + 1) % self.points.len(); let ph = self.de.un() * 7.; self.points[self.i] = Point { o, p, vie0: o.vie, c: fois(c(coul), o.lum), ph }; }
    pub fn poussiere(&mut self, p: V, r: f64, n: usize, coul: &str) { for _ in 0..n { let d = &mut self.de; let (a, v) = (d.entre(0., 2. * PI), d.entre(1.2, 2.6)); let q = p + V(cos(a) * r * 0.7, d.entre(0.05, 0.25), sin(a) * r * 0.7); let g = Grain { v: V(cos(a) * v, d.entre(0.2, 0.9), sin(a) * v), vie: d.entre(0.45, 0.85), t: d.entre(0.35, 0.75), a: 0.75, fr: 3.4, gr: 0.9, ..GR }; self.un(q, coul, g); } }
    pub fn gerbe(&mut self, p: V, n: usize, coul: &[&str], f: f64) { self.gerbe_de(p, n, coul, f, dessin::PLEIN, None, 7.); }
    pub fn gerbe_de(&mut self, p: V, n: usize, coul: &[&str], f: f64, quoi: u8, t: Option<f64>, g: f64) { for i in 0..n { let d = &mut self.de; let (a, v) = (d.entre(0., 2. * PI), f * d.entre(0.4, 1.1)); let o = Grain { v: V(cos(a) * v * 0.6, f * d.entre(0.6, 1.3), sin(a) * v * 0.6), vie: d.entre(0.7, 1.3), t: t.unwrap_or(d.entre(0.10, 0.2)), f: quoi, g, fr: 0.8, ..GR }; self.un(p, coul[i % coul.len()], o); } }
    pub fn coeurs(&mut self, p: V, n: usize) { for i in 0..n { let d = &mut self.de; let q = p + V(d.entre(-0.3, 0.3), d.entre(0., 0.3), d.entre(-0.3, 0.3)); let o = Grain { v: V(d.entre(-0.3, 0.3), d.entre(0.7, 1.3), 0.), vie: d.entre(1.1, 1.8), t: d.entre(0.22, 0.4), f: dessin::COEUR, on: 0.4, ..GR }; self.un(q, ["#ff5f8f", "#ff8fb4", "#ff7a6a"][i % 3], o); } }
    pub fn vider(&mut self) { for q in &mut self.points { q.o.vie = 0.; } }
    pub fn avancer(&mut self, m: &mut Monde, n: N, dt: f64) {
        let nb = self.points.len(); let (mut p, mut co, mut ta) = (Vec::with_capacity(nb * 3), Vec::with_capacity(nb * 4), Vec::with_capacity(nb * 3));
        for q in &mut self.points {
            let o = &mut q.o; if o.vie <= 0. { p.extend([0f32; 3]); co.extend([0f32; 4]); ta.extend([0f32; 3]); continue; } o.vie -= dt; let k = exp(-o.fr * dt); o.v.0 *= k; o.v.2 *= k; o.v.1 = o.v.1 * if o.g != 0. { 1. } else { k } - o.g * dt; q.p.0 += (o.v.0 + sin(o.vie * 4. + q.ph) * o.on) * dt; q.p.1 += o.v.1 * dt; q.p.2 += o.v.2 * dt; o.r += o.vr * dt;
            let u = b01(o.vie / q.vie0); let e = ((1. - u) * 7.).min(1.) * (u * if o.f > 0 { 5. } else { 1.6 }).min(1.); p.extend([q.p.0 as f32, q.p.1 as f32, q.p.2 as f32]); co.extend([q.c[0] as f32, q.c[1] as f32, q.c[2] as f32, (o.a * if o.cli { e * (0.5 + 0.5 * sin(o.vie * 5. + q.ph)) } else { e }) as f32]); ta.extend([(o.t * (1. + (1. - u) * o.gr) * if o.f > 1 { ((1. - u) * 9.).min(1.) } else { 1. }) as f32, o.f as f32, o.r as f32]);
        }
        let f = m.forme_de(n); for (nom, v) in [("position", p), ("teinte", co), ("t", ta)] { *f.sommets(nom) = v; }
    }
}
