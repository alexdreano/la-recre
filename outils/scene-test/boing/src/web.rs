//! Boing dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Partie, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    pub fn jouer(&mut self, lieu: usize, depart: usize, joueurs: usize) { self.0.regles.jouer(lieu, depart, joueurs); }
    pub fn agir(&mut self) -> bool { self.0.regles.agir() }
    pub fn saisir(&mut self) { self.0.regles.saisir(); }
    pub fn tendre(&mut self, dx: f64, dy: f64) { self.0.regles.tendre(dx, dy); }
    pub fn lacher(&mut self, oui: bool) { self.0.regles.lacher(oui); }
    pub fn charger(&mut self, bas: bool) { self.0.regles.charger(bas); }
    pub fn prendre_vue(&mut self) { self.0.regles.prendre_vue(); }
    pub fn tourner_vue(&mut self, dx: f64) { self.0.regles.tourner_vue(dx); }
    pub fn basculer(&mut self) -> bool { self.0.regles.basculer() }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    pub fn recommencer(&mut self) { self.0.regles.recommencer(); }
    pub fn quitter(&mut self) { self.0.regles.quitter(); }
    pub fn animal(&mut self, nom: &str) { self.0.regles.animal(nom); }
    pub fn sauvegarde(&mut self, etoiles: Vec<u8>, coups: Vec<u32>) { self.0.regles.sauvegarde(&etoiles, &coups); }
    pub fn fiche(&self) -> String { self.0.regles.fiche() }
    /// adresse de 0 à 1 ; négative : s'arrête
    pub fn robot(&mut self, adresse: f64) { self.0.regles.robot(adresse); }
    /// sans attendre le rideau
    pub fn vite(&mut self, oui: bool) { self.0.regles.vite = oui; }
    pub fn viser(&mut self) { self.0.regles.commencer_visee(); }
    pub fn tenir(&mut self, angle: f64, force: f64) { self.0.regles.tenir(angle, force); }
    pub fn frapper(&mut self, angle: f64, force: f64) { self.0.regles.frapper(angle, force); }
    pub fn fenetre(&mut self, l: f64, h: f64) { self.0.regles.fenetre(l, h); }
    pub fn densite(&mut self, d: f64) { let h = self.0.toile.taille().1; let _ = d; self.0.regles.points(h as f64); }
}
