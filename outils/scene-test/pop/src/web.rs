//! Pop dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Partie, |f, g, l, a| crate::ouvrir(f, g));
#[wasm_bindgen]
impl Jeu {
    pub fn commencer(&mut self) { self.0.regles.commencer(); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    pub fn tirer(&mut self) { self.0.regles.tirer(); }
    pub fn echanger(&mut self) { self.0.regles.echanger(); }
    pub fn viser(&mut self, a: f64) { self.0.regles.viser(a); }
    pub fn viser_vers(&mut self, x: f64, y: f64) { self.0.regles.viser_vers(x, y); }
    /// le point du plan des bulles sous un point de l'image, de -1 à 1
    pub fn sous(&self, x: f64, y: f64) -> Vec<f64> { let (a, b) = self.0.regles.monde_sous(x, y); vec![a, b] }
    pub fn robot(&mut self, part: f64, rythme: f64) { self.0.regles.robot(part, rythme); }
    pub fn ciel(&mut self, n: usize) { self.0.regles.ciel(n); }
}
