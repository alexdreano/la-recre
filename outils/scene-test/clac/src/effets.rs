//! Ce qui vole et ce qui brille : poussière, plumes, confettis, étoiles, ondes au sol, petits mots. Des réserves de taille fixe : rien ne s'accumule.
use libm::{cos, exp, sin}; use std::f64::consts::PI; use vivant::*;
/// c : couleurs ; t : taille ; v : vitesse ; h : élan vers le haut ; g : pesanteur ; f : forme (0 bouffée, 1 confetti, 2 étoile, 3 goutte, 4 plume) ; fr : freinage ; r : dispersion au départ
#[derive(Clone, Copy)] pub struct Jet { pub c: &'static [&'static str], pub t: f64, pub v: f64, pub h: f64, pub g: f64, pub f: f64, pub fr: f64, pub r: f64, pub vie: f64 }
pub const JET: Jet = Jet { c: &["#ffffff"], t: 0.15, v: 1.5, h: 1.5, g: 5., f: 0., fr: 1.5, r: 0., vie: 0.9 };
#[derive(Clone, Copy, Default)] struct Grain { v: V3, g: f64, fr: f64, vie: f64, max: f64, s: f64 } type V3 = [f64; 3];
#[derive(Clone, Copy, Default)] struct Onde { k: f64, e: f64, face: bool, vue: bool } #[derive(Clone, Copy, Default)] struct Mot { u: f64, y: f64, s: f64, vu: bool }
pub struct Effets { points: N, g: Vec<Grain>, i: usize, ondes: Vec<N>, o: Vec<Onde>, io: usize, textes: Vec<N>, m: Vec<Mot>, im: usize, mots: Vec<usize>, leger: bool }
/// les mots qui ne sont pas ceux d'un pouvoir, rangés après ceux des 24 cartes
pub const Z: usize = 24; pub const MIAOU: usize = 25; pub const GARE: usize = 26; pub const CHAUFFE: usize = 27; pub const PISTE: usize = 28;
impl Effets {
    pub fn nouveaux(m: &mut Monde, leger: bool) -> Effets { let points = m.n("pts"); let n = m.forme_de(points).attributs["position"].v.len() / 3; let (ondes, textes) = (m.liste("ondes"), m.liste("textes")); Effets { points, g: vec![Grain::default(); n], i: 0, o: vec![Onde::default(); ondes.len()], ondes, io: 0, m: vec![Mot::default(); textes.len()], textes, im: 0, mots: m.textures["mots"].clone(), leger } }
    pub fn jette(&mut self, m: &mut Monde, de: &mut De, n: usize, p: V, o: Jet) {
        let n = (n as f64 * if self.leger { 0.6 } else { 1. }).ceil() as usize; let total = self.g.len(); let f = m.forme_de(self.points); for _ in 0..n { let i = self.i % total; self.i = i + 1; let a = de.entre(0., 2. * PI); let q = o.v * de.entre(0.3, 1.); let d = [de.entre(-o.r, o.r), de.entre(-o.r, o.r), de.entre(-o.r, o.r)]; let c = teinte(o.c[(de.un() * o.c.len() as f64) as usize]); let vie = o.vie * de.entre(0.7, 1.2);
            let v = &mut f.attributs.get_mut("position").unwrap().v; for (k, b) in [p.0, p.1, p.2].into_iter().enumerate() { v[i * 3 + k] = (b + d[k]) as f32; } let v = &mut f.attributs.get_mut("color").unwrap().v; for k in 0..3 { v[i * 3 + k] = c[k] as f32; } let t = o.t * de.entre(0.6, 1.3); let v = &mut f.attributs.get_mut("d").unwrap().v; v[i * 4..i * 4 + 4].copy_from_slice(&[t as f32, 1., o.f as f32, de.entre(0., 6.) as f32]);
            self.g[i] = Grain { v: [cos(a) * q, o.h * de.entre(0.4, 1.1), sin(a) * q], g: o.g, fr: o.fr, vie, max: vie, s: de.entre(-6., 6.) }; } f.changer();
    }
    /// un anneau qui s'élargit ; `face` : tourné vers la caméra, sinon au sol
    pub fn onde(&mut self, m: &mut Monde, p: V, t: f64, c: &str, face: bool, e: f64) { let i = self.io % self.o.len(); self.io = i + 1; let n = self.ondes[i]; m[n].p = p; m[n].q = None; m[n].r = V(if face { 0. } else { -PI / 2. }, 0., 0.); m[n].taille(t); m[n].teinte = Some(teinte(c)); m[n].plus = Some([0., e, 0., 0.]); m[n].vu = true; self.o[i] = Onde { k: 0., e, face, vue: true }; }
    pub fn texte(&mut self, m: &mut Monde, mot: usize, p: V, s: f64) { let i = self.im % self.m.len(); self.im = i + 1; let n = self.textes[i]; let a = m.mat_de(n); m.montrer(a, "map", Some(self.mots[mot])); m[n].p = p; m[n].vu = true; self.m[i] = Mot { u: 0., y: p.1, s, vu: true }; }
    pub fn anime(&mut self, m: &mut Monde, dt: f64, cam: &Camera) {
        if self.g.iter().any(|g| g.vie > 0. || g.max > 0.) { let f = m.forme_de(self.points); f.changer(); let mut p = std::mem::take(&mut f.attributs.get_mut("position").unwrap().v); let d = &mut f.attributs.get_mut("d").unwrap().v;
            for (i, w) in self.g.iter_mut().enumerate() { if w.vie <= 0. { d[i * 4 + 1] = 0.; w.max = 0.; continue; } w.vie -= dt; let fr = exp(-dt * w.fr); w.v[0] *= fr; w.v[2] *= fr; w.v[1] = w.v[1] * fr - w.g * dt; for k in 0..3 { p[i * 3 + k] += (w.v[k] * dt) as f32; } if p[i * 3 + 1] < 0.02 { p[i * 3 + 1] = 0.02; w.v[0] *= 0.8; w.v[2] *= 0.8; w.v[1] = 0.; w.s *= 0.9; } d[i * 4 + 1] = ((w.vie / w.max).max(0.) * 2.5).min(1.) as f32; d[i * 4 + 3] += (w.s * dt) as f32; }
            f.attributs.get_mut("position").unwrap().v = p; }
        for (o, n) in self.o.iter_mut().zip(&self.ondes) { if !o.vue { continue; } o.k += dt * 1.9; m[*n].plus = Some([o.k, o.e, 0., 0.]); if o.face { m[*n].q = Some(cam.q); } if o.k >= 1. { o.vue = false; m[*n].vu = false; } }
        for (t, n) in self.m.iter_mut().zip(&self.textes) { if !t.vu { continue; } t.u += dt * 1.1; let k = (t.u * 7.).min(1.); let q = 0.95 * t.s * if k < 1. { 0.4 + k * 0.8 } else { 1.2 - 0.2 * ((t.u * 7. - 1.) / 2.).min(1.) }; m[*n].e = V(q * 2., q, 1.); m[*n].p.1 = t.y + 0.7 * (1. - libm::pow(1. - t.u.min(1.), 3.)); let a = m.mat_de(*n); m.regler(a, "opacity", &[((1. - t.u) * 4.).clamp(0., 1.)]); if t.u >= 1. { t.vu = false; m[*n].vu = false; } }
    }
    pub fn vide(&mut self, m: &mut Monde) { self.g.fill(Grain::default()); let f = m.forme_de(self.points); f.sommets("d").fill(0.); for n in self.ondes.iter().chain(&self.textes) { m[*n].vu = false; } self.o.fill(Onde::default()); self.m.fill(Mot::default()); }
}
