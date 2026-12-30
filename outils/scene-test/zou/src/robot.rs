//! Des joueurs automatiques de trois adresses, qui suivent la route des anneaux d'une main plus ou moins sûre. Le même calcul existe dans `../../zou-js.mjs`, pour le jeu JavaScript.
use crate::{regles::*, voyage::Monde}; use scene_paf::{geo::*, horloge::De};
pub struct Robot { pub adresse: f64, de: De, prochain: f64, e: (f64, f64), v: (f64, f64), s: (f64, f64) }
impl Robot {
    pub fn nouveau(adresse: f64, graine: u64) -> Robot { Robot { adresse, de: De::nouveau(graine), prochain: 0., e: (0., 0.), v: (0., 0.), s: (0., 0.) } }
    /// à appeler 60 fois par seconde : ce que demande la main, comme un manche
    pub fn jouer(&mut self, j: &Jeu, m: &Monde) -> (f64, f64) {
        if j.mode != Mode::Vol { return self.s; } let a = self.adresse; let d = &mut self.de; if j.t > self.prochain { self.prochain = j.t + 0.5 + 0.5 * d.un(); self.v = ((d.un() + d.un() - 1.) * (9. - 8.6 * a), (d.un() + d.un() - 1.) * (6.4 - 6.1 * a)); } self.e.0 += (self.v.0 - self.e.0) * 0.05; self.e.1 += (self.v.1 - self.e.1) * 0.05;
        let l = (j.v * 0.62).max(6.); let q = m.route(j.p.2 - l); let x = borne((libm::atan2(q.0 + self.e.0 - j.p.0, l) - j.cap) * 1.9 - j.roulis_vif() * 0.06, -1., 1.); let t = libm::atan2(q.1 + self.e.1 - j.p.1, l) - j.e.1 / j.v.max(8.); let y = borne((t - PLANE) / MONTE, -1., 1.); let k = 1. - libm::exp(-(7. + 13. * a) / 60.); self.s.0 += (x - self.s.0) * k; self.s.1 += (y - self.s.1) * k; let f = |v: f64| { let q = v.signum() * (libm::pow(v.abs(), 0.8) * 0.9 + 0.1); if v == 0. { 0. } else { manche(q) } }; (f(self.s.0), f(self.s.1))
    }
}
