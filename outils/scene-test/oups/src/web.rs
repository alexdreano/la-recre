//! Oups dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Oups, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    pub fn commencer(&mut self) { self.0.regles.commencer(); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    pub fn manche(&mut self, x: f64, y: f64) { self.0.regles.manche(x, y); }
    pub fn fenetre(&mut self, l: f64, h: f64) { self.0.regles.fenetre(l, h); }
    /// l'adresse du robot, de 0 à 1 ; un nombre négatif rend la main
    pub fn robot(&mut self, a: f64) { self.0.regles.robot(a); }
    pub fn lieu(&mut self, i: usize, m: f64) { self.0.regles.lieu(i, m); }
    pub fn habiller(&mut self, n: usize) { self.0.regles.habiller((n < 6).then_some(n)); }
}
