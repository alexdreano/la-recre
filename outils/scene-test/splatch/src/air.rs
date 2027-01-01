//! Ce qui vole : boules de peinture, gouttelettes, et ce qui pousse là où la peinture tombe par terre.
use vivant::*;
const MG: usize = 420; const MB: usize = 48; const MP: usize = 360;
/// `gros` : grandit en volant, sans s'étirer
struct Goutte { p: V, v: V, c: [f64; 3], r: f64, vie: f64, t: f64, g: f64, gros: f64 }
pub struct Boule { pub p: V, pub d: V, pub dep: V, pub t: f64, pub ci: usize, pub r: f64, pub dur: f64, /// la forme visée : objet, morceau, point et normale dans son repère ; sinon un point du ciel
    pub cible: Option<(usize, usize, V, V)>, pub fin: V }
struct Pousse { p: V, n: V, a: f64, s: f64, k: f64, v: f64, fini: bool }
pub struct Air { gouttes: Vec<Goutte>, pub boules: Vec<Boule>, pousses: Vec<Pousse>, m_boules: N, m_gouttes: N, m_pousses: N, /// une ombre est à refaire
    pub sale: bool }
impl Air {
    pub fn neuf(m: &Monde, pousses: N) -> Air { Air { gouttes: vec![], boules: vec![], pousses: vec![], m_boules: m.n("mB"), m_gouttes: m.n("mG"), m_pousses: pousses, sale: true } }
    #[allow(clippy::too_many_arguments)] pub fn goutte(&mut self, p: V, v: V, c: [f64; 3], r: f64, vie: f64, g: f64, gros: f64) { if self.gouttes.len() >= MG { self.gouttes.remove(0); } self.gouttes.push(Goutte { p, v, c, r, vie, t: 0., g, gros }); }
    pub fn pousser(&mut self, m: &mut Monde, p: V, n: V, c: [f64; 3], de: &mut De) { let i = self.pousses.len(); if i >= MP || self.pousses.iter().any(|q| { let d = q.p - p; d.dot(d) < 0.3 }) { return; } self.pousses.push(Pousse { p, n, a: de.entre(0., 6.), s: de.entre(0.8, 1.35), k: 0., v: 0., fini: false }); let l = m.maille(self.m_pousses); l.teindre(i, melc(c, [1.; 3], 0.12)); l.nombre = i + 1; }
    pub fn vider(&mut self, m: &mut Monde, pousses: N) { *self = Air { gouttes: vec![], boules: vec![], pousses: vec![], m_pousses: pousses, sale: true, ..*self }; for n in [self.m_boules, self.m_gouttes, pousses] { m.maille(n).nombre = 0; } }
    pub fn combien(&self) -> [usize; 3] { [self.gouttes.len(), self.boules.len(), self.pousses.len()] }
    pub fn avancer(&mut self, m: &mut Monde, dt: f64) {
        self.gouttes.retain_mut(|g| { g.t += dt; if g.t > g.vie { return false; } g.v.1 += g.g * dt; if g.gros != 0. { g.v = g.v * (1. - dt * 0.5); } g.p += g.v * dt; true });
        let haut = V(0., 1., 0.); let l = m.maille(self.m_gouttes); if l.nombre + self.gouttes.len() > 0 { l.nombre = self.gouttes.len(); for (i, g) in self.gouttes.iter().enumerate() { let k = g.t / g.vie; let s = if g.gros > 0. { g.r * (1. + g.gros * k) * (1. - k * k * k * k) } else { g.r * (1. - k * k) }; let e = if g.gros != 0. { 0. } else { (g.v.long() * 0.07).min(1.2) }; let q = if e > 0.05 { regarder(g.p + g.v, g.p, haut) } else { [0., 0., 0., 1.] }; l.poser(i, &composer(g.p, q, V(s * (1. - e * 0.25), s * (1. - e * 0.25), s * (1. + e)))); l.teindre(i, g.c); } }
        let l = m.maille(self.m_boules); l.nombre = self.boules.len().min(MB); for (i, b) in self.boules.iter().take(MB).enumerate() { l.poser(i, &composer(b.p, regarder(b.p + b.d, b.p, haut), V(b.r * 0.88, b.r * 0.88, b.r * 1.35))); l.teindre(i, teinte(crate::COUL[b.ci])); }
        let l = m.maille(self.m_pousses); for (i, q) in self.pousses.iter_mut().enumerate() { if q.fini { continue; } q.v += ((1. - q.k) * 130. - q.v * 9.) * dt; q.k += q.v * dt; if (1. - q.k).abs() < 0.003 && q.v.abs() < 0.02 { q.fini = true; } let e = q.k.max(0.01) * q.s; l.poser(i, &composer(q.p, qmul(qvers(haut, q.n), qaxe(haut, q.a)), V(e, e, e))); self.sale = true; }
        if !self.boules.is_empty() { self.sale = true; }
    }
}
