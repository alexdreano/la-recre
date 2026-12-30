//! Des joueurs automatiques de trois adresses. Le même calcul existe dans `../../plouf-js.mjs`, pour le jeu JavaScript.
use crate::regles::*; use scene_paf::horloge::De;
/// il vise le prochain appui sûr, tard et à côté selon son `adresse` (0 à 1), tire la langue sur ce qui le menace, contourne le brochet
pub struct Robot { pub adresse: f64, de: De, rang: f64, ecart: f64, reagit: f64 }
impl Robot {
    pub fn nouveau(adresse: f64, graine: u64) -> Robot { Robot { adresse, de: De::nouveau(graine), rang: -1., ecart: 0., reagit: 0. } }
    pub fn jouer(&mut self, j: &mut Jeu) {
        let but = j.n + j.span; if but != self.rang { self.rang = but; let (a, b) = (self.de.un(), self.de.un()); self.ecart = (a + b - 1.) * (2.2 - 1.9 * self.adresse); self.reagit = j.t + (0.38 - 0.3 * self.adresse) * self.de.un(); if j.portee().is_some_and(|b| b.genre == Bete::Frelon) { if self.de.un() < 0.35 + 0.65 * self.adresse { j.langue(); } } else if self.de.un() < 0.3 { j.langue(); } } if j.t < self.reagit { return; }
        if j.vol.is_some() { let z = j.z; j.cible = j.betes.iter().filter(|b| b.genre == Bete::Lumiere && b.z < z).max_by(|a, b| a.z.total_cmp(&b.z)).map(|b| b.x); return; }
        let Some(r) = j.trouver(but.round() as i64) else { return }; let Some(p) = r.appuis.iter().find(|p| p.genre != Genre::Piege) else { return }; let mut x = p.x + self.ecart; if let Some(f) = r.brochet { if j.u < 0.7 && (x - f.x).abs() < 1. { x = f.x + if p.x < f.x { -1.05 } else { 1.05 }; } } j.cible = Some(x);
    }
}
