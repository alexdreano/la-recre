//! Le musicien : un des six animaux derrière le marimba. Le bout de ses maillets est exactement où la note le demande ; la main et le bras suivent.
use libm::{exp, floor, sin}; use std::f64::consts::PI; use vivant::*;
pub const ESPECES: [&str; 6] = ["roux", "lapin", "loutre", "koala", "chat", "ours"]; pub const TAILLE: f64 = 2.12;
/// le point à frapper, vu de l'animal, et la hauteur du maillet au-dessus
#[derive(Clone, Copy, Debug)] pub struct Cible { pub p: V, pub h: f64 }
struct Corps { g: N, corps: N, tete: N, queue: Option<N>, mains: [(N, N); 2] }
#[derive(Clone, Copy, Default)] struct Etat { t: f64, rire: f64, oups: f64, chant: f64, saut: f64, vs: f64, sq: f64, x: f64 }
pub struct Musicien { corps: Vec<Corps>, pub qui: usize, e: Etat }
/// le trait de `q` à `p` contourne la tête : comme `contourner` de commun/rendu/ecart.js
fn contourner(mut p: V, q: V, c: V) -> V {
    let r = V(1.24 + 0.24, 1.02 + 0.24, 1.12 + 0.24); let l = |m: V| V(m.0 / r.0, m.1 / r.1, m.2 / r.2).long();
    for _ in 0..4 { let (mut t, mut mieux) = (1., 9.); for i in 0..=12 { let u = i as f64 / 12.; let d = l(q.vers(p, u) - c); if d < mieux { mieux = d; t = u; } } let m = q.vers(p, t) - c; let d = l(m); if d >= 1. { break; } p += (m * (1. / d.max(0.2)) - m) * (1. / t.max(0.35)); } p
}
impl Musicien {
    pub fn nouveau(m: &Monde) -> Musicien { Musicien { corps: ESPECES.iter().map(|n| { let q = |c: &str| format!("betes.{n}.{c}"); Corps { g: m.n(&q("g")), corps: m.n(&q("corps")), tete: m.n(&q("tete")), queue: m.cherche(&q("queue")), mains: [0, 1].map(|i| (m.n(&q(&format!("mains.{i}.bras"))), m.n(&q(&format!("mains.{i}.main"))))) } }).collect(), qui: 0, e: Etat::default() } }
    pub fn entre(&mut self, m: &mut Monde, qui: usize, t: f64) { self.qui = qui; self.e = Etat { t, ..Etat::default() }; for (i, c) in self.corps.iter().enumerate() { m[c.g].vu = i == qui; } }
    pub fn rire(&mut self, s: f64) { self.e.rire = self.e.rire.max(s); self.e.oups = 0.; } pub fn oups(&mut self) { self.e.oups = 0.75; self.e.rire = 0.; self.e.vs -= 1.2; } pub fn chante(&mut self, v: f64) { self.e.chant = v; } pub fn frappe(&mut self, v: f64) { self.e.vs -= v; } pub fn sauter(&mut self) { self.e.saut = 1.; self.e.rire = 1.1; }
    /// `bt` : la position dans la mesure, en temps ; `en` : l'élan, de 0 à 1 ; `joue` : il regarde ses lames
    pub fn vivre(&mut self, m: &mut Monde, dt: f64, bt: f64, en: f64, cible: &[Cible; 2], joue: bool) {
        let c = &self.corps[self.qui]; let e = &mut self.e; let k = |v: f64| amorti(dt, v); e.t += dt; let t = e.t; e.rire = (e.rire - dt).max(0.); e.oups = (e.oups - dt).max(0.); e.chant *= exp(-dt * 6.); e.saut = (e.saut - dt * 1.5).max(0.);
        let coup = exp(-(bt - floor(bt)) * 5.); let bond = sin(e.saut * PI * 2.).abs() * 0.4 * (e.saut * 2.).min(1.); e.vs += (-e.sq * 260. - e.vs * 17.) * dt; e.sq += e.vs * dt; let mx = (cible[0].p.0 + cible[1].p.0) / 2.; e.x += (mx * 0.3 - e.x) * k(7.);
        let sy = 1. + sin(t * 2.1) * 0.008 - coup * 0.025 * (0.4 + en) + e.sq * 0.5; let sx = 1. / sy.sqrt(); { let q = &mut m[c.corps]; q.p = V(e.x, bond - coup * 0.05 * (0.3 + en), 0.); q.e = V(sx, sy, sx); q.r.2 = -e.x * 0.1 + sin(bt * PI / 2.) * 0.05 * (0.3 + en); q.r.0 = 0.06; }
        { let q = &mut m[c.tete]; q.r.2 = sin(bt * PI / 2. + 0.5) * 0.1 * (0.35 + en) + if e.oups > 0. { sin(t * 34.) * 0.05 * e.oups } else { 0. }; q.r.0 += (if joue { 0.2 } else { -0.06 } + coup * 0.09 * (0.3 + en) - q.r.0) * k(12.); q.r.1 += (borne(if joue { mx * 0.26 } else { sin(t * 0.5) * 0.14 }, -0.5, 0.5) - q.r.1) * k(8.); q.p.1 = 1.3 + sin(t * 2.1) * 0.015 + e.sq * 0.3; }
        let humeur = if e.oups > 0.25 { Humeur::Triste } else if e.rire > 0. || e.chant > 0.3 { Humeur::Joie } else { Humeur::Calme }; if let Some(s) = m.sculpte(c.tete) { s.vivre(dt, humeur, 0., 0., 0.); }
        if let Some(q) = c.queue { m[q].r.2 = sin(bt * PI) * 0.1 * (0.4 + en); m[q].r.1 = sin(bt * PI / 2.) * 0.2 * (0.4 + en); }
        let (ici, tete) = (m[c.corps].ici(), m[c.tete].p); let haut = V(0., 1., 0.);
        for (i, a) in cible.iter().enumerate() { let s = if i == 0 { -1. } else { 1. }; let bout = a.p + V(0., a.h, 0.); let epaule = point(&ici, V(s * 0.74, -0.06, 0.28)); let vers = epaule + V(s * 0.55, 0.08 + a.h * 0.35, 0.3) - bout; let h = contourner(bout + vers.unit() * 1.5, bout, tete); let h = bout + (h - bout).unit() * 1.5; /* le manche garde sa longueur */ let (bras, main) = c.mains[i]; { let q = &mut m[main]; q.p = h; q.q = Some(regarder(bout, h, haut)); } let q = &mut m[bras]; q.p = epaule; q.q = Some(regarder(h, epaule, haut)); q.e = V(1., 1., (h - epaule).long().max(0.35)); }
    }
}
