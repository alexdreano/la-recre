//! Couic dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Couic, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    /// moment du jour : 0 matin, 1 couchant, 2 nuit
    pub fn commencer(&mut self, jour: usize) { self.0.regles.commencer(jour); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    pub fn ciel(&mut self, n: usize) { self.0.regles.ciel(n); }
    /// le moment du jour ne change plus en route
    pub fn figer(&mut self, oui: bool) { self.0.regles.fixe = oui; }
    pub fn fenetre(&mut self, _l: f64, h: f64) { let d = self.0.regles.haut().1; self.0.regles.haute(h, d); }
    pub fn densite(&mut self, r: f64) { let h = self.0.regles.haut().0; self.0.regles.haute(h, r); }
    /// un robot joue, avec cette adresse (0 à 1) ; négative : plus de robot
    pub fn robot(&mut self, adresse: f64) { self.0.regles.auto = (adresse >= 0.).then_some(adresse); }
}
