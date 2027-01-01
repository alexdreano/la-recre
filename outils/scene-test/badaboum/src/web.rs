//! Badaboum dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Partie, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    pub fn commencer(&mut self) { self.0.regles.commencer(); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    pub fn lacher(&mut self) { self.0.regles.lacher(); }
    /// en mètres : une guirlande est tendue à cette hauteur
    pub fn record(&mut self, m: f64) { self.0.regles.record(m); }
    /// points de l'image par point de la page
    pub fn densite(&mut self, d: f64) { self.0.regles.densite(d); }
    pub fn robot(&mut self, ecart: f64) { self.0.regles.robot(ecart); }
}
