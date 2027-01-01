//! Ding dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Partie, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    pub fn commencer(&mut self) { self.0.regles.commencer(); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    /// tout relâcher : la fenêtre n'est plus devant
    pub fn lacher(&mut self) { self.0.regles.lacher(); }
    pub fn record(&mut self, r: f64) { self.0.regles.record(r); }
    pub fn heure(&mut self, n: f64) { self.0.regles.heure(n); }
    /// la taille de la page
    pub fn fenetre(&mut self, _l: f64, h: f64) { self.0.regles.fenetre(h); }
    /// joue tout seul, de 0 à 1 ; −1 : rend la main
    pub fn robot(&mut self, adresse: f64) { self.0.regles.robot(adresse); }
}
