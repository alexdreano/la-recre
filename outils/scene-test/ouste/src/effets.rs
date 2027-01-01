//! Ce qui vole et ce qui brille (poussière, confettis, étoiles, gouttes, ondes, notes), et les objets que les amis tiennent.
use crate::tables::Id; use libm::{cos, exp, sin}; use std::{collections::HashMap, f64::consts::PI}; use vivant::*;
/// une gerbe. `c` : couleurs ; `f` : 0 bouffée douce, 1 confetti, 2 étoile, 3 goutte ; `t` : taille ; `v` : vitesse ; `h` : élan vers le haut ; `g` : pesanteur ; `fr` : freinage ; `r` : dispersion de départ ; `d` : direction ; `gro` : elle grossit
#[derive(Clone, Copy)] pub struct J<'a> { pub c: &'a [&'a str], pub f: u8, pub t: f64, pub v: f64, pub h: f64, pub g: f64, pub fr: f64, pub vie: f64, pub r: f64, pub d: [f64; 2], pub gro: f64, pub sol: f64 }
pub const J0: J<'static> = J { c: &["#fff"], f: 0, t: 0.15, v: 1.5, h: 1.5, g: 5., fr: 1.5, vie: 0.9, r: 0., d: [0.; 2], gro: 0., sol: 0.02 };
#[derive(Clone, Copy, Default)] struct Grain { v: V3, g: f64, f: f64, vie: f64, max: f64, t: f64, sol: f64, s: f64, gro: f64 } type V3 = [f64; 3];
struct Onde { n: N, k: f64, face: bool } struct Texte { n: N, mat: Mat, u: f64, y: f64, s: f64 }
pub struct Effets { pts: N, grains: Vec<Grain>, i0: usize, ondes: Vec<Onde>, io: usize, textes: Vec<Texte>, it: usize, leger: bool, de: De }
pub const NOTES: [&str; 3] = ["#e84f9a", "#7a5cf0", "#ff9a2a"];
impl Effets {
    pub fn neufs(m: &mut Monde, leger: bool, graine: u64) -> Effets { let pts = m.n("fx.pts"); let n = m.forme_de(pts).attributs["position"].v.len() / 3; Effets { pts, grains: vec![Grain::default(); n], i0: 0, ondes: m.liste("fx.ondes").into_iter().map(|n| Onde { n, k: 1., face: false }).collect(), io: 0, textes: m.liste("fx.textes").into_iter().zip(m.liste_mats("fx.toucher")).map(|(n, l)| Texte { n, mat: l[0], u: 1., y: 0., s: 1. }).collect(), it: 0, leger, de: De::nouveau(graine) } }
    pub fn jette(&mut self, m: &mut Monde, n: usize, x: f64, y: f64, z: f64, o: J) {
        let n = (n as f64 * if self.leger { 0.6 } else { 1. }).ceil() as usize; let f = m.forme_de(self.pts); let de = &mut self.de; let c: Vec<_> = o.c.iter().map(|c| teinte(c)).collect(); let mut l = vec![];
        for _ in 0..n { let i = self.i0 % self.grains.len(); self.i0 += 1; let a = de.entre(0., 2. * PI); let q = o.v * de.entre(0.3, 1.); let p = [x, y, z].map(|v| if o.r > 0. { v + de.entre(-o.r, o.r) } else { v }); let t = o.t * de.entre(0.6, 1.3); let vie = o.vie * de.entre(0.7, 1.2);
            self.grains[i] = Grain { v: [cos(a) * q + o.d[0], o.h * de.entre(0.4, 1.1), sin(a) * q + o.d[1]], g: o.g, f: o.fr, vie, max: vie, t, sol: o.sol, s: de.entre(-6., 6.), gro: o.gro }; l.push((i, p, c[((de.un() * c.len() as f64) as usize).min(c.len() - 1)], [t, 1., o.f as f64, de.entre(0., 6.)])); }
        for (nom, k) in [("position", 3), ("color", 3), ("d", 4)] { let a = f.sommets(nom); for (i, p, c, d) in &l { let s: &[f64] = match nom { "position" => p, "color" => c, _ => d }; for (o, v) in a[i * k..i * k + k].iter_mut().zip(s) { *o = *v as f32; } } }
    }
    /// un anneau qui s'élargit, au sol ou face à l'œil
    pub fn onde(&mut self, m: &mut Monde, x: f64, y: f64, z: f64, t: f64, c: &str, face: bool) { let i = self.io % self.ondes.len(); self.io += 1; let q = &mut self.ondes[i]; q.k = 0.; q.face = face; let o = &mut m[q.n]; o.p = V(x, y, z); o.q = None; o.r = V(if face { 0. } else { -PI / 2. }, 0., 0.); o.taille(t); o.teinte = Some(teinte(c)); o.plus = Some([0., 0.08, 0., 0.]); o.vu = true; }
    /// une note de musique ; `c` : son rang dans `NOTES`
    pub fn note(&mut self, m: &mut Monde, x: f64, y: f64, z: f64, c: usize, s: f64) { let i = self.it % self.textes.len(); self.it += 1; let im = m.textures.get("notes").and_then(|l| l.get(c % 3)).copied(); let q = &mut self.textes[i]; m.montrer(q.mat, "map", im); m[q.n].p = V(x, y, z); m[q.n].vu = true; q.u = 0.; q.y = y; q.s = s; }
    pub fn anime(&mut self, m: &mut Monde, dt: f64, cam: &Camera) {
        if self.grains.iter().any(|g| g.vie > 0. || g.max > 0.) {
            let f = m.forme_de(self.pts); let mut p = std::mem::take(f.sommets("position")); let d = f.sommets("d");
            for (i, w) in self.grains.iter_mut().enumerate() { if w.vie <= 0. { if w.max > 0. { d[i * 4 + 1] = 0.; w.max = 0.; } continue; } w.vie -= dt; let f = exp(-dt * w.f); w.v[0] *= f; w.v[2] *= f; w.v[1] = w.v[1] * f - w.g * dt; let o = &mut p[i * 3..i * 3 + 3]; for k in 0..3 { o[k] += (w.v[k] * dt) as f32; } if (o[1] as f64) < w.sol { o[1] = w.sol as f32; w.v[0] *= 0.8; w.v[2] *= 0.8; w.v[1] = 0.; w.s *= 0.9; } let u = (w.vie / w.max).max(0.); d[i * 4] = (w.t * (1. + w.gro * (1. - u))) as f32; d[i * 4 + 1] = (u * 2.5).min(1.) as f32; d[i * 4 + 3] += (w.s * dt) as f32; } *m.forme_de(self.pts).sommets("position") = p;
        }
        for q in &mut self.ondes { if !m[q.n].vu { continue; } q.k += dt * 1.9; let o = &mut m[q.n]; if let Some(p) = &mut o.plus { p[0] = q.k; } if q.face { o.q = Some(cam.q); } if q.k >= 1. { o.vu = false; } }
        for q in &mut self.textes { if !m[q.n].vu { continue; } q.u += dt * 1.1; let u = q.u; let k = (u * 7.).min(1.); let o = &mut m[q.n]; o.taille(0.95 * q.s * if k < 1. { 0.4 + k * 0.8 } else { 1.2 - 0.2 * ((u * 7. - 1.) / 2.).min(1.) }); let r = 1. - u.min(1.); o.p.1 = q.y + 0.7 * (1. - r * r * r); if u >= 1. { o.vu = false; } m.regler(q.mat, "opacity", &[((1. - u) * 4.).clamp(0., 1.)]); }
    }
    pub fn vide(&mut self, m: &mut Monde) { for g in &mut self.grains { *g = Grain::default(); } m.forme_de(self.pts).sommets("d").fill(0.); for n in self.ondes.iter().map(|o| o.n).chain(self.textes.iter().map(|t| t.n)) { m[n].vu = false; } }
}
/// les objets : un exemplaire de chaque sorte, et des copies à la demande
#[derive(Default)] pub struct Accessoires { lots: HashMap<Id, Vec<N>> }
impl Accessoires {
    pub fn lot(&mut self, m: &mut Monde, n: Id, k: usize) -> Vec<N> { let l = self.lots.entry(n).or_insert_with(|| vec![m.n(&format!("objets.{n}.g"))]); while l.len() < k { let p = m[l[0]].parent.unwrap(); let o = m.cloner(l[0], p).0; m[o].vu = false; l.push(o); } l[..k].to_vec() }
    /// des exemplaires droits, à leur taille
    pub fn neufs(&mut self, m: &mut Monde, n: Id, k: usize) -> Vec<N> { let l = self.lot(m, n, k); for o in &l { let o = &mut m[*o]; o.taille(1.); o.r = V(0., 0., 0.); o.q = None; } l }
    pub fn cacher(&mut self, m: &mut Monde) { for o in self.lots.values().flatten() { m[*o].vu = false; m[*o].taille(1.); } }
}
/// la boîte à surprise : 0 fermée, 1 ouverte
pub fn ouvrir_boite(m: &mut Monde, u: f64) { let [k, r, t] = ["couvercle", "ressort", "tete"].map(|s| m.n(&format!("objets.boite.{s}"))); m[k].r.0 = -u * 2.1; m[r].e = V(1., (u * 1.15).max(0.01), 1.); m[t].p.1 = 0.3 + u * 1.15 + 0.12; m[r].vu = u > 0.02; m[t].vu = u > 0.02; }
pub fn ouvrir_coffre(m: &mut Monde, u: f64) { let (k, l) = (m.n("coffre.couvercle"), m.n("coffre.lueur")); m[k].r.0 = -u * 1.9; m[l].vu = u > 0.05; }
