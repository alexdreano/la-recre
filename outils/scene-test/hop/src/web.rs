//! Hop dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Partie, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    /// le monde `i`, dont le relevé vient d'être joint ; `quitter` avant de rendre l'ancien
    pub fn monter(&mut self, i: usize) { self.0.regles.monter(i); } pub fn quitter(&mut self) { self.0.regles.quitter(); }
    pub fn deja(&mut self, n: u32) { self.0.regles.deja(n); }
    pub fn commencer(&mut self) { self.0.regles.commencer(); }
    pub fn accueil(&mut self) { self.0.regles.accueil(); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    pub fn robot(&mut self) { self.0.regles.robot(); }
    pub fn va(&mut self, x: f64, y: f64) { self.0.regles.va(x, y); }
}
