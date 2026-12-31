//! Brins d'herbe et miettes qui volent, éclaboussures, étincelles, confettis et ronds dans l'eau.
use libm::{cos, exp, sin, sqrt}; use std::f64::consts::PI; use vivant::*;
#[derive(Clone, Copy)] struct Miette { p: V, v: V, t: f64, g: f64, f: f64, s: (f64, f64), r: V, w: V, vole: bool, y: f64 }
#[derive(Clone, Copy)] struct Etincelle { p: V, v: V, t: f64 }
pub struct Effets { lot: N, points: N, ronds: Vec<(N, Vec<Mat>, f64, f64)>, l: Vec<Miette>, tete: usize, e: Vec<Etincelle>, te: usize, tr: usize, leger: bool, vifs: bool }
pub const CONFETTIS: [&str; 7] = ["#ff5a6e", "#ffc23a", "#3fb8e8", "#7fd06a", "#ff8fc8", "#ffffff", "#a87cf5"];
struct Jet<'a> { t: f64, s: (f64, f64), c: &'a str, g: f64, f: f64, y: f64 }
impl Effets {
    pub fn nouveaux(m: &mut Monde, leger: bool) -> Effets {
        let (lot, points) = (m.n("fx.m"), m.n("fx.et")); let n = m.maille(lot).combien(); let e = m.forme_de(points).sommets("t").len(); let o = V(0., 0., 0.); let ronds = m.liste("fx.ronds").into_iter().zip(m.liste_mats("fx.mats")).map(|(n, a)| (n, a, 1., 1.)).collect();
        Effets { lot, points, ronds, l: vec![Miette { p: o, v: o, t: 0., g: 0., f: 0., s: (0., 0.), r: o, w: o, vole: false, y: 0. }; n], tete: 0, e: vec![Etincelle { p: o, v: o, t: 0. }; e], te: 0, tr: 0, leger, vifs: true }
    }
    pub fn objets(&self) -> Vec<N> { [self.lot, self.points].into_iter().chain(self.ronds.iter().map(|r| r.0)).collect() }
    fn jet(&mut self, m: &mut Monde, d: &mut De, p: V, v: V, q: Jet) { self.tete = (self.tete + 1) % self.l.len(); let mut a = |x: f64, y: f64| V(d.entre(x, y), d.entre(x, y), d.entre(x, y)); self.l[self.tete] = Miette { p, v, t: q.t, g: q.g, f: q.f, s: q.s, r: a(0., 6.), w: a(-9., 9.), vole: true, y: q.y }; m.maille(self.lot).teindre(self.tete, teinte(q.c)); }
    /// gerbe du sol : au tir et au rebond
    pub fn gerbe(&mut self, m: &mut Monde, d: &mut De, p: V, f: f64, c: &[&str], dir: (f64, f64)) { let n = ((if self.leger { 8. } else { 16. }) * borne(f, 0.2, 1.6)).round() as usize; for _ in 0..n { let a = d.entre(0., 2. * PI); let k = d.entre(0.3, 1.5) * f; let q = Jet { t: d.entre(0.5, 1.), s: (d.entre(0.02, 0.045), d.entre(0.04, 0.11)), c: tire(d, c), g: 9., f: 1.4, y: p.1 }; let v = V(cos(a) * k + dir.0 * f, d.entre(1., 3.2) * sqrt(f), sin(a) * k + dir.1 * f); self.jet(m, d, p + V(cos(a) * 0.1, 0.04, sin(a) * 0.1), v, q); } }
    /// éclat : la balle a touché quelque chose
    pub fn eclat(&mut self, m: &mut Monde, d: &mut De, p: V, c: &[&str], n: usize, f: f64) { let n = if self.leger { (n as f64 * 0.6).ceil() as usize } else { n }; for _ in 0..n { self.te = (self.te + 1) % self.e.len(); let a = d.entre(0., 2. * PI); let h = d.entre(-1., 1.); let k = d.entre(1.5, 4.5) * f; let l = sqrt(1. - h * h); self.e[self.te] = Etincelle { p, v: V(cos(a) * l * k, h * k + 1., sin(a) * l * k * 0.6), t: d.entre(0.4, 0.9) }; let c = teinte(tire(d, c)); let s = m.forme_de(self.points).sommets("color"); for k in 0..3 { s[self.te * 3 + k] = c[k] as f32; } } }
    pub fn confettis(&mut self, m: &mut Monde, d: &mut De, p: V, n: usize, f: f64) { let n = if self.leger { (n as f64 * 0.55).ceil() as usize } else { n }; for _ in 0..n { let a = d.entre(0., 2. * PI); let k = d.entre(0.4, 3.) * f; let o = V(d.entre(-0.2, 0.2), 0., d.entre(-0.2, 0.2)); let v = V(cos(a) * k, d.entre(2.5, 7.) * sqrt(f), sin(a) * k); let q = Jet { t: d.entre(1.8, 3.6), s: (d.entre(0.05, 0.09), d.entre(0.07, 0.13)), c: tire(d, &CONFETTIS), g: 4.2, f: 2.1, y: p.1 - 1.2 }; self.jet(m, d, p + o, v, q); } }
    pub fn rond(&mut self, m: &mut Monde, p: V, c: &str, r: f64) { self.tr = (self.tr + 1) % self.ronds.len(); let o = &mut self.ronds[self.tr]; m[o.0].p = p + V(0., 0.04, 0.); o.2 = 0.; o.3 = r; for a in &o.1 { m.regler(*a, "diffuse", &teinte(c)); } m[o.0].vu = true; }
    pub fn plouf(&mut self, m: &mut Monde, d: &mut De, p: V, c: &[&str]) { for _ in 0..if self.leger { 26 } else { 50 } { let a = d.entre(0., 2. * PI); let k = d.entre(0.3, 2.2); let v = V(cos(a) * k, d.entre(2., 6.5), sin(a) * k); let q = Jet { t: d.entre(0.6, 1.1), s: (d.entre(0.05, 0.12), d.entre(0.05, 0.12)), c: tire(d, c), g: 11., f: 0.4, y: p.1 - 1. }; self.jet(m, d, p + V(0., 0.05, 0.), v, q); } }
    pub fn vider(&mut self) { for e in &mut self.l { if e.t > 0. { e.t = 0.001; } } for e in &mut self.e { e.t = 0.; } self.vifs = true; }
    pub fn vivre(&mut self, m: &mut Monde, dt: f64) {
        for (i, e) in self.l.iter_mut().enumerate() { if e.t <= 0. { continue; } e.t -= dt; let k = exp(-e.f * dt); e.v.1 -= e.g * dt; e.v = e.v * k; e.p += e.v * dt; if e.vole { e.r += e.w * dt; } if e.p.1 < e.y + 0.06 && e.v.1 < 0. { e.p.1 = e.y + 0.06; e.v = V(e.v.0 * 0.8, 0., e.v.2 * 0.8); e.vole = false; } let s = (e.t.max(0.) * 3.).min(1.); m.maille(self.lot).poser(i, &composer(e.p, euler(e.r, *b"XYZ"), V(e.s.0 * s, e.s.1 * s, 1.))); }
        let avant = self.vifs; self.vifs = self.e.iter().any(|e| e.t > 0.); if self.vifs || avant {
            let k = exp(-3. * dt); for e in &mut self.e { if e.t > 0. { e.t = (e.t - dt * 1.3).max(0.); e.v = e.v * k; e.p += e.v * dt; } } let f = m.forme_de(self.points); let s = f.sommets("position"); for (i, e) in self.e.iter().enumerate() { s[i * 3] = e.p.0 as f32; s[i * 3 + 1] = e.p.1 as f32; s[i * 3 + 2] = e.p.2 as f32; } let s = f.sommets("t"); for (i, e) in self.e.iter().enumerate() { s[i] = e.t as f32; }
        }
        for (n, a, t, r) in &mut self.ronds { if !m[*n].vu { continue; } *t += dt * 1.3; let u = b01(*t); m[*n].taille(*r * (0.2 + 0.8 * sqrt(u))); for a in a { m.regler(*a, "opacity", &[0.75 * (1. - u)]); } if *t >= 1. { m[*n].vu = false; } }
    }
}
pub fn tire<'a>(d: &mut De, l: &[&'a str]) -> &'a str { l[(d.un() * l.len() as f64) as usize] }
