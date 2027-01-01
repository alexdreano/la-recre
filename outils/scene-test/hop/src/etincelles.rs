//! Poussières, éclats d'étoiles et confettis : une seule réserve de points.
use libm::{cos, exp, sin}; use vivant::*;
/// 0 : une bouffée ; 1 : une étoile ; 2 : un papier
#[derive(Clone, Copy)] pub struct Grain { pub v: f64, pub d: f64, pub p: V, pub e: V, pub g: f64, pub f: f64, pub t: f64, pub k: u8, pub a: f64, pub va: f64, pub o: f64, pub gr: f64, pub c: [f64; 3] }
pub const GRAIN: Grain = Grain { v: 0.6, d: 0.6, p: V(0., 0., 0.3), e: V(0., 0., 0.), g: 0., f: 1.5, t: 0.3, k: 0, a: 0., va: 0., o: 0.9, gr: 0., c: [1.; 3] };
pub struct Etincelles { n: N, h: R, l: Vec<Grain>, i: usize, bouge: bool, de: De }
impl Etincelles {
    pub fn nouvelles(m: &mut Monde, graine: u64) -> Etincelles { let n = m.n("fx"); let nb = m.forme_de(n).sommets("position").len() / 3; let mut e = Etincelles { n, h: m.partage("fxH"), l: vec![Grain { v: 0., ..GRAIN }; nb], i: 0, bouge: true, de: De::nouveau(graine) }; e.vivre(m, 0.); e }
    /// la hauteur de l'image, en points
    pub fn hauteur(&self, m: &mut Monde, h: f64) { m.mettre(self.h, &[h]); }
    pub fn un(&mut self, g: Grain) { self.l[self.i] = Grain { d: g.v, a: self.de.entre(0., 6.), ..g }; self.i = (self.i + 1) % self.l.len(); }
    pub fn vives(&self) -> usize { self.l.iter().filter(|g| g.v > 0.).count() }
    pub fn poussiere(&mut self, x: f64, y: f64, k: f64, c: &str, nb: usize) { let c = teinte(c); for i in 0..nb { let s = if i % 2 == 1 { 1. } else { -1. }; let d = &mut self.de; let g = Grain { p: V(x + s * d.entre(0.05, 0.3), y + d.entre(0.02, 0.12), d.entre(-0.3, 0.7)), e: V(s * d.entre(0.6, 2.6) * k, d.entre(0.2, 1.3) * k, 0.), v: d.entre(0.3, 0.55), t: d.entre(0.22, 0.45), gr: 0.5, c, o: 0.6, f: 3., ..GRAIN }; self.un(g); } }
    pub fn eclats(&mut self, x: f64, y: f64, cs: &[&str], nb: usize, force: f64, k: u8) { for i in 0..nb { let d = &mut self.de; let a = d.entre(0., 6.28); let v = d.entre(1.5, 4.6) * force; let g = Grain { p: V(x, y, d.entre(0., 0.8)), e: V(cos(a) * v, sin(a) * v + 1., 0.), g: 5., v: d.entre(0.35, 0.75), t: d.entre(0.14, 0.3), k, va: d.entre(-8., 8.), c: teinte(cs[i % cs.len()]), f: 2., ..GRAIN }; self.un(g); } }
    pub fn confettis(&mut self, x: f64, y: f64, nb: usize, large: f64) { const C: [&str; 6] = ["#ff5f7f", "#ffd23f", "#4fc8f0", "#7fe07a", "#b48fff", "#ffffff"]; for i in 0..nb { let d = &mut self.de; let g = Grain { p: V(x + d.entre(-1., 1.) * large * 0.3, y + d.entre(-0.3, 0.3), d.entre(-1.5, 2.5)), e: V(d.entre(-1., 1.) * large, d.entre(4., 12.), 0.), g: 9., f: 1.6, v: d.entre(1.6, 3.4), t: d.entre(0.18, 0.34), k: 2, va: d.entre(-7., 7.), c: teinte(C[i % 6]), o: 1., ..GRAIN }; self.un(g); } }
    pub fn bouquet(&mut self, p: V, c: &str) { let c = teinte(c); for i in 0..46 { let d = &mut self.de; let a = i as f64 / 46. * 6.28 * 3.; let v = d.entre(3., 9.); let e = d.entre(-0.6, 1.); let g = Grain { p, e: V(cos(a) * v, sin(a) * v, e * 3.), g: 3., f: 1.3, v: d.entre(0.9, 1.7), t: d.entre(0.5, 0.9), c: if i % 4 > 0 { c } else { [1.; 3] }, o: 1., ..GRAIN }; self.un(g); } }
    pub fn vivre(&mut self, m: &mut Monde, dt: f64) {
        let avant = self.bouge; self.bouge = false; for o in self.l.iter_mut().filter(|o| o.v > 0.) { self.bouge = true; o.v -= dt; let e = exp(-o.f * dt); o.e = V(o.e.0 * e, o.e.1 * e - o.g * dt, o.e.2 * e); o.p += o.e * dt; o.a += o.va * dt; o.t += o.gr * dt; }
        // rien à renvoyer à la carte graphique quand tout est éteint
        if !self.bouge && !avant { return; } let f = m.forme_de(self.n); for (s, o) in f.sommets("position").chunks_exact_mut(3).zip(&self.l) { s.copy_from_slice(&[o.p.0 as f32, o.p.1 as f32, o.p.2 as f32]); } let u = |o: &Grain| (o.v / o.d).max(0.);
        for (s, o) in f.sommets("forme").chunks_exact_mut(3).zip(&self.l) { s.copy_from_slice(&[if o.v <= 0. { 0. } else { (o.t * if o.k == 1 { 0.4 + 0.6 * u(o) } else { 1. }) as f32 }, o.k as f32, o.a as f32]); } for (s, o) in f.sommets("teinte").chunks_exact_mut(4).zip(&self.l) { s.copy_from_slice(&[o.c[0] as f32, o.c[1] as f32, o.c[2] as f32, if o.v <= 0. { 0. } else { (o.o * (u(o) * 2.5).min(1.)) as f32 }]); }
    }
}
