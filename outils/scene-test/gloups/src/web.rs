//! Gloups dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Jardin, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    pub fn commencer(&mut self) { self.0.regles.commencer(); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    /// 0 droite, 1 bas, 2 gauche, 3 haut
    pub fn tourner(&mut self, d: usize) { self.0.regles.tourner(d); }
    pub fn fenetre(&mut self, l: f64, h: f64) { self.0.regles.fenetre(l, h); }
    pub fn robot(&mut self, oui: bool) { self.0.regles.auto = oui; }
    pub fn ciel(&mut self, n: usize) { self.0.regles.ciel(n); }
}
