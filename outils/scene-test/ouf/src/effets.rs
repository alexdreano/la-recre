//! Ce qui brûle, fume, brille et vole : flammes à petits yeux, fumée, cœurs et confettis, et le jet d'eau.
use crate::regles::{Feu, P}; use libm::{cos, exp, hypot, sin}; use std::f64::consts::PI; use vivant::*;
struct Flamme { m: N, h: N, mm: Mat, hm: Mat, f: Option<u32>, e: f64, peur: f64 }
pub struct Feux(Vec<Flamme>);
impl Feux {
    pub fn trouver(m: &Monde) -> Feux { Feux((0..).map_while(|i| Some(Flamme { m: m.cherche(&format!("feux.{i}.m"))?, h: m.n(&format!("feux.{i}.h")), mm: m.mats(&format!("feux.{i}.mm"))[0], hm: m.mats(&format!("feux.{i}.hm"))[0], f: None, e: 0., peur: 0. })).collect()) }
    pub fn vivre(&mut self, m: &mut Monde, feux: &[Feu], eau: P, x0: f64, dt: f64, t: f64, nuit: f64) {
        for f in feux { if !self.0.iter().any(|q| q.f == Some(f.id)) { if let Some(q) = self.0.iter_mut().find(|q| q.f.is_none() && !m[q.m].vu) { q.f = Some(f.id); q.e = 0.; m[q.m].vu = true; m[q.h].vu = true; } } }
        for q in &mut self.0 {
            if !m[q.m].vu { continue; } let f = q.f.and_then(|i| feux.iter().find(|f| f.id == i)); if f.is_none() { q.f = None; } q.e += (f.map_or(0., |f| f.f.max(0.)) - q.e) * (1. - exp(-dt * 9.)); if f.is_none() && q.e < 0.03 { m[q.m].vu = false; m[q.h].vu = false; continue; }
            if let Some(f) = f { let mut p = V(x0 + f.x, f.y - 0.42, 0.02); let pres = hypot(f.x - eau[0], f.y - eau[1]) < 0.7; q.peur += (if pres { 1. } else { 0. } - q.peur) * (1. - exp(-dt * 12.)); m.regler(q.mm, "uPeur", &[q.peur]); if pres { p.0 += sin(t * 60.) * 0.035; } m[q.m].p = p; }
            let e = 0.3 + q.e * 1.05; let c = if f.is_some_and(|f| f.max < 0.8) { 0.85 } else { 1.12 }; let n = if q.e < 0.05 { q.e * 20. } else { 1. }; m[q.m].e = V(e * c * n, e * c * 1.45 * n, 1.); let p = m[q.m].p; m[q.h].p = V(p.0, p.1 + 0.4, -0.08); m[q.h].taille(3.2 * q.e + 0.3); m.regler(q.hm, "opacity", &[(0.2 + 0.2 * nuit) * (q.e * 2.).min(1.)]);
        }
    }
    pub fn vider(&mut self, m: &mut Monde) { for q in &mut self.0 { q.f = None; m[q.m].vu = false; m[q.h].vu = false; } }
}
/// comment part une bouffée : taille, durée, clarté, élan, opacité
#[derive(Clone, Copy)] pub struct Bouffee { pub t: f64, pub d: f64, pub clair: f64, pub vx: f64, pub vy: f64, pub o: f64 } pub const BOUFFEE: Bouffee = Bouffee { t: 0.7, d: 1.6, clair: 0.8, vx: 0., vy: 0.9, o: 0.6 };
#[derive(Clone, Copy, Default)] struct Rond { p: V, vx: f64, vy: f64, t: f64, d: f64, s: f64, o: f64, c: f64, g: f64 }
pub struct Fumee { m: N, pub ech: R, l: Vec<Rond>, i: usize }
impl Fumee {
    pub fn trouver(m: &mut Monde) -> Fumee { let n = m.n("fumee.m"); let c = m.forme_de(n).attributs["position"].v.len() / 3; Fumee { m: n, ech: m.partage("fumee.uEch"), l: vec![Rond::default(); c], i: 0 } }
    pub fn souffle(&mut self, de: &mut De, x: f64, y: f64, z: f64, b: Bouffee) { let n = self.l.len(); let i = self.i % n; self.i += 1; self.l[i] = Rond { p: V(x + de.entre(-0.12, 0.12), y, z + de.entre(-0.1, 0.1)), vx: b.vx + de.entre(-0.2, 0.2), vy: b.vy * de.entre(0.7, 1.3), t: 0., d: b.d * de.entre(0.8, 1.2), s: b.t * de.entre(0.7, 1.3), o: b.o, c: b.clair, g: de.un() }; }
    pub fn vivre(&mut self, m: &mut Monde, dt: f64) {
        let mut vif = false; for o in &mut self.l { if o.t < o.d { o.t += dt; vif = true; o.p.0 += o.vx * dt; o.p.1 += o.vy * dt; o.vx *= 1. - dt * 0.8; } } if vif != m[self.m].vu { m[self.m].vu = vif; } if !vif { return; }
        let f = m.forme_de(self.m); let p = f.sommets("position"); for (i, o) in self.l.iter().enumerate() { p[i * 3] = o.p.0 as f32; p[i * 3 + 1] = o.p.1 as f32; p[i * 3 + 2] = o.p.2 as f32; } let k = f.sommets("k"); for (i, o) in self.l.iter().enumerate() { let v = if o.t < o.d { let a = o.t / o.d; [o.s * (0.5 + a * 1.3), o.o * (a * 6.).min(1.) * libm::pow(1. - a, 1.2), o.g, o.c] } else { [0.; 4] }; for j in 0..4 { k[i * 4 + j] = v[j] as f32; } }
    }
}
/// comment jaillissent les confettis : élan, taille, poids, hauteur, durée
#[derive(Clone, Copy)] pub struct Gerbe { pub f: f64, pub s: f64, pub g: f64, pub vy: f64, pub d: f64 } pub const GERBE: Gerbe = Gerbe { f: 1., s: 0.2, g: 5., vy: 2.6, d: 1.5 };
#[derive(Clone, Copy, Default)] struct Bout { p: V, v: V, g: f64, t: f64, d: f64, s: f64, r: f64, w: f64 }
#[derive(Clone, Copy)] pub enum Confetti { Coeur, Etoile, Grain }
pub struct Confettis([(N, Vec<Bout>, usize, bool); 3]);
const RIEN: M = [0., 0., 0., 0., 0., 0., 0., 0., 0., 0., 0., 0., 0., 0., 0., 1.];
impl Confettis {
    pub fn trouver(m: &mut Monde) -> Confettis { Confettis(["coeur", "etoile", "grain"].map(|k| { let n = m.n(&format!("conf.{k}")); let c = m.maille(n).combien(); m[n].vu = false; (n, vec![Bout::default(); c], 0, false) })) }
    pub fn jaillir(&mut self, m: &mut Monde, de: &mut De, k: Confetti, p: V, n: usize, couleurs: &[&str], q: Gerbe) { let c = &mut self.0[k as usize]; for _ in 0..n { let (a, v) = (de.entre(0., 2. * PI), de.entre(0.5, 1.8) * q.f); let j = c.2 % c.1.len(); c.2 += 1; c.1[j] = Bout { p, v: V(cos(a) * v, de.entre(0.5, 1.2) * q.vy, sin(a) * v * 0.6 + 0.3), g: q.g, t: 0., d: q.d * de.entre(0.8, 1.3), s: q.s * de.entre(0.7, 1.3), r: de.entre(0., 6.), w: de.entre(-4., 4.) }; m.maille(c.0).teindre(j, teinte(couleurs[(de.un() * couleurs.len() as f64) as usize % couleurs.len()])); } }
    pub fn vivre(&mut self, m: &mut Monde, dt: f64) { for (k, c) in self.0.iter_mut().enumerate() { let vif = c.1.iter().any(|o| o.t < o.d); if !vif && !c.3 { continue; } c.3 = vif; m[c.0].vu = vif; let g = m.maille(c.0); for (i, o) in c.1.iter_mut().enumerate() { g.poser(i, &if o.t < o.d { o.t += dt; o.v.1 -= o.g * dt; o.p = o.p + o.v * dt; o.p.1 = o.p.1.max(0.06); o.r += o.w * dt; let s = o.s * (o.t * 9.).min((o.d - o.t) * 4.).clamp(0., 1.); composer(o.p, euler(V(if k == 2 { 0. } else { sin(o.r) * 0.5 }, o.r, sin(o.r * 0.7) * 0.4), *b"XYZ"), V(s, s, s)) } else { RIEN }); } } }
}
/* ── Le jet : un tube d'eau redessiné à chaque image, ses gouttes, et l'arc-en-ciel dans la brume ── */
const LONG: usize = 26; const TOUR: usize = 9;
#[derive(Clone, Copy, Default)] struct Goutte { p: V, v: V, t: f64, d: f64, s: f64 }
pub struct Arrosage { eau: N, uo: R, gouttes: N, arc: N, am: Mat, l: Vec<Goutte>, force: f64, reste: f64, o: f64, vives: bool, pub dir: V }
impl Arrosage {
    pub fn trouver(m: &mut Monde) -> Arrosage { let g = m.n("jet.gouttes"); let n = m.maille(g).combien(); m[g].vu = false; Arrosage { eau: m.n("jet.eau"), uo: m.partage("jet.uO"), gouttes: g, arc: m.n("jet.arc"), am: m.mats("jet.am")[0], l: vec![Goutte::default(); n], force: 0., reste: 0., o: 0., vives: false, dir: V(1., 0., 0.) } }
    #[allow(clippy::too_many_arguments)] pub fn vivre(&mut self, m: &mut Monde, de: &mut De, on: bool, a: V, b: V, dt: f64, t: f64, nuit: f64) {
        self.force += (if on { 1. } else { 0. } - self.force) * (1. - exp(-dt * 7.)); let force = self.force; m[self.eau].vu = force > 0.02; self.o += (if on { 0.16 * (1. - nuit) + 0.05 } else { 0. } - self.o) * (1. - exp(-dt * 1.2)); m[self.arc].vu = self.o > 0.004; m.regler(self.am, "uO", &[self.o]); m.mettre(self.uo, &[force]);
        let c = V(a.0 + (b.0 - a.0) * 0.55, a.1.max(b.1) + 0.25 + (b - a).long() * 0.13, a.2 + (b.2 - a.2) * 0.5); self.dir = (c - a).unit(); m[self.arc].p = V((a.0 + b.0) / 2. + 0.8, 1.9, -0.4); let pt = |x: f64| a * ((1. - x) * (1. - x)) + c * (2. * x * (1. - x)) + b * (x * x);
        if force > 0.02 { let mut pos = Vec::with_capacity((LONG + 1) * (TOUR + 1) * 3); let mut nor = pos.clone(); for i in 0..=LONG { let x = i as f64 / LONG as f64 * (0.15 + 0.85 * force); let p = pt(x); let tg = (pt(x + 0.01) - p).unit(); let n = V(0., 0., 1.); let bi = tg.croix(n).unit(); let r = (0.055 + x * 0.15 + 0.02 * sin(x * 30. - t * 26.)) * (0.4 + 0.6 * force); for j in 0..=TOUR { let o = j as f64 / TOUR as f64 * 2. * PI; let w = bi * cos(o) + n * sin(o); let q = p + w * r; nor.extend([w.0 as f32, w.1 as f32, w.2 as f32]); pos.extend([q.0 as f32, q.1 as f32, q.2 as f32]); } } let f = m.forme_de(self.eau); *f.sommets("position") = pos; *f.sommets("normal") = nor; }
        let nb = self.l.len() as f64; if on && force > 0.5 { self.reste += dt * nb * 1.5; while self.reste > 1. { let Some(i) = self.l.iter().position(|o| o.t >= o.d) else { break }; let d = de.entre(0.35, 0.75); let (p, v) = if de.un() < 0.3 { (pt(de.un()), V((b.0 - a.0) * 0.6, de.entre(-0.5, 0.5), 0.4 * de.entre(-0.5, 0.5))) } else { let (w, f) = (de.entre(0., 2. * PI), de.entre(0.8, 3.)); (b, V(cos(w) * f, sin(w) * f * 0.8 + 1.1, de.entre(0.6, 2.2))) }; self.l[i] = Goutte { p, v, t: 0., d, s: de.entre(0.5, 1.5) }; self.reste -= 1.; } }
        let vives = self.l.iter().any(|o| o.t < o.d); if vives || self.vives { self.vives = vives; m[self.gouttes].vu = vives; let g = m.maille(self.gouttes); for (i, o) in self.l.iter_mut().enumerate() { g.poser(i, &if o.t < o.d { o.t += dt; o.v.1 -= 7. * dt; o.p = o.p + o.v * dt; let s = o.s * b01((o.d - o.t) * 5.); composer(o.p, [0., 0., 0., 1.], V(s, s, s)) } else { RIEN }); } }
    }
}
