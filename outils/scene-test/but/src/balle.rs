//! Le ballon à l'écran : sa peau, son ombre, son sillage, le tracé du doigt et la cible visée.
use crate::ballon::{Ballon, BALLES}; use libm::{cos, exp}; use std::collections::VecDeque; use vivant::*;
const PEAUX: [&str; 4] = ["ballon", "plage", "pasteque", "neige"]; const SILLAGE: [&str; 4] = ["#ffd27a", "#7fd8ff", "#ff6f7f", "#cfe4ff"];
pub struct Balle { pub g: N, corps: N, ombre: N, pub anneau: N, pub vise: N, pub trace: N, traine: N, peaux: [N; 4], m_ombre: Mat, m_anneau: Mat, m_vise: Mat, m_traine: Mat, m_ballon: Mat, l: VecDeque<V>, long: usize, q: Q, ecrase: f64 }
#[derive(Clone, Copy)] pub struct Montre { pub oui: bool, pub file: bool }
impl Balle {
    pub fn nouvelle(m: &mut Monde) -> Balle { let n = |k: &str| m.n(&format!("ballon.{k}")); let a = |k: &str| m.mats(&format!("ballon.m.{k}"))[0]; let traine = n("traine"); let mut b = Balle { g: n("g"), corps: n("corps"), ombre: n("ombre"), anneau: n("anneau"), vise: n("vise"), trace: n("trace"), traine, peaux: PEAUX.map(|p| n(&format!("M.{p}"))), m_ombre: a("ombre"), m_anneau: a("anneau"), m_vise: a("vise"), m_traine: a("traine"), m_ballon: a("ballon"), l: VecDeque::new(), long: 0, q: [0., 0., 0., 1.], ecrase: 0. }; b.long = m.forme_de(traine).attributs["position"].v.len() / 6; for n in [b.anneau, b.vise, b.trace, b.traine] { m[n].vu = false; } b }
    pub fn couleur(&self, m: &mut Monde, c: [f64; 3]) { m.regler(self.m_ballon, "uAcc", &c); }
    pub fn choisir(&mut self, m: &mut Monde, genre: usize) { for (k, p) in self.peaux.iter().enumerate() { m[*p].vu = k == genre; } self.l.clear(); self.q = euler(V(0.5, 0.4, 0.), *b"XYZ"); m[self.corps].q = Some(self.q); m.regler(self.m_traine, "co", &teinte(SILLAGE[genre])); }
    pub fn tape(&mut self, f: f64) { self.ecrase = f; } pub fn oublier(&mut self) { self.l.clear(); }
    /// un ruban tourné vers l'œil, le long de `pts`
    fn ruban(m: &mut Monde, n: N, pts: &[V], oeil: V, large: impl Fn(f64) -> f64) { let p = m.forme_de(n).sommets("position"); let k = p.len() / 6; let mut d = V(0., 0., 0.); for i in 0..k { let a = pts[i.min(pts.len() - 1)]; let b = pts[(i + 1).min(pts.len() - 1)]; let e = b - a; if e.dot(e) > 1e-8 { d = e; } let c = (oeil - a).croix(d); let l = c.long(); let c = c * (large(i as f64 / (k - 1) as f64) / if l > 0. { l } else { 1. }); for (j, v) in [a.0 + c.0, a.1 + c.1, a.2 + c.2, a.0 - c.0, a.1 - c.1, a.2 - c.2].into_iter().enumerate() { p[i * 6 + j] = v as f32; } } }
    pub fn tracer(&self, m: &mut Monde, pts: &[V], oeil: V, mince: f64) { m[self.trace].vu = pts.len() > 1; if pts.len() < 2 { return; } let n = m.forme_de(self.trace).attributs["position"].v.len() / 6; let l: Vec<V> = (0..n).map(|i| { let u = (1. - i as f64 / (n - 1) as f64) * (pts.len() - 1) as f64; let a = u as usize; pts[a].vers(pts[(a + 1).min(pts.len() - 1)], u - a as f64) }).collect(); Self::ruban(m, self.trace, &l, oeil, |u| mince * (1. - u * 0.6)); }
    /// où le tir vise ; `k` : sa force
    pub fn viser(&self, m: &mut Monde, p: Option<V>, k: f64, taille: f64) { let o = &mut m[self.vise]; o.vu = p.is_some(); if let Some(p) = p { o.p = p; } o.taille(taille); if p.is_some() { m.regler(self.m_vise, "k", &[k]); } }
    pub fn doser(&self, m: &mut Monde, f: f64, p: V) { m[self.anneau].vu = f >= 0.; m[self.anneau].p = p; m.regler(self.m_anneau, "k", &[f.max(0.)]); m.regler(self.m_anneau, "co", &teinte(if f > 0.9 { "#ff4a3a" } else if f > 0.5 { "#7fe04a" } else { "#ffc23a" })); }
    pub fn maj(&mut self, m: &mut Monde, b: &Ballon, dt: f64, oeil: V, vu: Montre) {
        m[self.g].vu = vu.oui; m[self.ombre].vu = vu.oui; m[self.traine].vu = false; if !vu.oui { return; } let p: V = b.p.into(); m[self.g].p = p; let w: V = b.w.into(); let l = w.long(); if l > 0.01 { self.q = qmul(qaxe(w * (1. / l), l * dt), self.q); m[self.corps].q = Some(self.q); }
        self.ecrase *= exp(-dt * 11.); let e = self.ecrase * cos(self.ecrase * 14.) * 0.35; m[self.g].e = V(1. + e * 0.5, 1. + e * 0.5, 1. - e); let o = &mut m[self.ombre]; o.p = V(p.0, 0.1, p.2); o.taille(b.r * 3.1 * (1. + p.1 * 0.25)); m.regler(self.m_ombre, "o", &[borne(0.62 - p.1 * 0.16, 0.16, 0.62)]);
        self.l.push_front(p); self.l.truncate(self.long + 1); let vite = V::from(b.v).long(); if vu.file && vite > 4. && self.l.len() > 3 && !b.but && b.pris.is_none() { m[self.traine].vu = true; let r = b.r; Self::ruban(m, self.traine, self.l.make_contiguous(), oeil, |u| r * 0.8 * (1. - u)); }
    }
    pub fn rayon(genre: usize) -> f64 { BALLES[genre].r }
}
