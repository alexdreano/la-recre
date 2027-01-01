//! Fumée, étincelles, confettis et traces de pneus : deux formes dont les sommets sont réécrits à chaque image.
use crate::physique::Kart; use libm::{exp, hypot}; use vivant::*;
/// un grain à lancer. `f` : 0 nuage doux, 1 étincelle, 2 et plus confetti ; `s`, `s2` : taille au début et à la fin
#[derive(Clone, Copy)] pub struct Grain { pub c: [f64; 3], pub v: V, pub g: f64, pub fr: f64, pub s: f64, pub s2: f64, pub a: f64, pub f: f64, pub d: f64, pub tour: f64 }
pub const GRAIN: Grain = Grain { c: [1.; 3], v: V(0., 0., 0.), g: 0., fr: 0., s: 0.3, s2: 0.3, a: 1., f: 0., d: 1., tour: 0. };
pub struct Effets { grains: N, mat: Mat, traces: N, l: Vec<(Grain, V, f64)>, n: usize, bouge: bool, opacites: Vec<f32>, places: Vec<f32>, tn: usize, pub hauteur: f64, pub de: De }
impl Effets {
    pub fn nouveaux(m: &mut Monde, graine: u64) -> Effets { let (grains, traces) = (m.n("grains"), m.n("traces")); let n = m.forme_de(grains).sommets("position").len() / 3; let (o, p) = { let f = m.forme_de(traces); (f.sommets("a").len(), f.sommets("position").len()) }; let mut e = Effets { mat: m.mat_de(grains), grains, traces, l: vec![(GRAIN, V(0., 0., 0.), 0.); n], n: 0, bouge: true, opacites: vec![0.; o], places: vec![0.; p], tn: 0, hauteur: 800., de: De::nouveau(graine) }; e.vivre(m, 0.); e }
    pub fn vider(&mut self) { for l in &mut self.l { l.2 = 0.; } self.opacites.fill(0.); }
    pub fn lancer(&mut self, p: V, g: Grain) { self.l[self.n] = (g, p, g.d); self.n = (self.n + 1) % self.l.len(); }
    /// `n` grains autour d'un kart
    pub fn autour(&mut self, k: &Kart, n: usize, f: impl Fn(&mut De, usize) -> Grain) { for j in 0..n { let (x, z) = (self.de.entre(-0.8, 0.8), self.de.entre(-0.8, 0.8)); let g = f(&mut self.de, j); self.lancer(V(k.x + x, k.y + 0.15, k.z + z), g); } }
    pub fn eclater(&mut self, p: V, n: usize, f: impl Fn(&mut De, usize) -> Grain) { for j in 0..n { let g = f(&mut self.de, j); self.lancer(p, g); } }
    pub fn confettis(&mut self, p: V, n: usize) { let c = ["#ff5a4f", "#ffc53d", "#2fd1b0", "#7a5cff", "#ff7fb6", "#4aa8ff"].map(teinte); for i in 0..n { let d = &mut self.de; let q = p + V(d.entre(-5., 5.), d.entre(0., 3.), d.entre(-5., 5.)); let g = Grain { c: c[i % 6], f: 2. + d.entre(0., 0.9), tour: d.entre(0.4, 1.4), s: 0.34, s2: 0.34, v: V(d.entre(-3., 3.), d.entre(3., 9.), d.entre(-3., 3.)), g: 7., fr: 1.3, d: d.entre(2., 3.6), a: 1. }; self.lancer(q, g); } }
    /// un morceau de trace, de a à b : demi-largeur, opacité
    pub fn trace(&mut self, a: V, b: V, l: f64, o: f64) { let (dx, dz) = (b.0 - a.0, b.2 - a.2); let d = hypot(dx, dz).max(1e-9); let q = V(-dz / d * l, 0., dx / d * l); for (k, p) in [a - q, a + q, b - q, b + q].into_iter().enumerate() { let i = (self.tn * 4 + k) * 3; self.places[i..i + 3].copy_from_slice(&[p.0 as f32, p.1 as f32, p.2 as f32]); self.opacites[self.tn * 4 + k] = o as f32; } self.tn = (self.tn + 1) % (self.opacites.len() / 4); }
    pub fn vivre(&mut self, m: &mut Monde, dt: f64) {
        m.regler(self.mat, "h", &[self.hauteur]); let avant = self.bouge; self.bouge = self.l.iter().any(|l| l.2 > 0.);
        if self.bouge || avant { // rien à renvoyer à la carte graphique quand tout est éteint
            let n = self.l.len(); let (mut p, mut c, mut t) = (vec![0f32; n * 3], vec![0f32; n * 4], vec![0f32; n * 2]);
            for (i, (g, q, vie)) in self.l.iter_mut().enumerate() { if *vie <= 0. { continue; } *vie -= dt; let u = 1. - (*vie / g.d).max(0.); g.v.1 -= g.g * dt; g.v = g.v * exp(-dt * g.fr); *q += g.v * dt; p[i * 3..i * 3 + 3].copy_from_slice(&[q.0 as f32, q.1 as f32, q.2 as f32]); for k in 0..3 { c[i * 4 + k] = g.c[k] as f32; } let papier = g.f >= 2.; c[i * 4 + 3] = (g.a * if papier { b01(*vie * 2.) } else { 1. - u }) as f32; t[i * 2] = (g.s + (g.s2 - g.s) * u.sqrt()) as f32; t[i * 2 + 1] = if papier { 2. + (g.f - 2. + *vie * g.tour).rem_euclid(0.95) } else { g.f } as f32; }
            let f = m.forme_de(self.grains); f.sommets("position").copy_from_slice(&p); f.sommets("coul").copy_from_slice(&c); f.sommets("t").copy_from_slice(&t);
        }
        for a in &mut self.opacites { *a *= (1. - dt * 0.16) as f32; } let f = m.forme_de(self.traces); f.sommets("a").copy_from_slice(&self.opacites); f.sommets("position").copy_from_slice(&self.places);
    }
}
