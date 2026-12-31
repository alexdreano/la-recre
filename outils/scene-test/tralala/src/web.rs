//! Tralala dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Partie, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    /// morceau et animal imposés (ou rien), puis ceux de la dernière fois
    pub fn accueillir(&mut self, morceau: &str, dernier: &str, animal: &str, vieux: &str) { self.0.regles.accueillir(morceau, dernier, animal, vieux); }
    pub fn commencer(&mut self) { self.0.regles.commencer(); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    /// l'instant du morceau d'après la musique ; rien sans elle
    pub fn horloge(&mut self, t: Option<f64>) { self.0.regles.horloge(t); }
    pub fn appuyer(&mut self, v: usize, t: Option<f64>) { self.0.regles.appuyer(v, t); }
    pub fn relacher(&mut self, v: usize) { self.0.regles.relacher(v); }
    pub fn fenetre(&mut self, _: f64, h: f64) { self.0.regles.fenetre(h); }
    pub fn densite(&mut self, d: f64) { self.0.regles.densite(d); }
    /// part des notes qu'il joue, de 0 à 1 ; négatif : il s'arrête
    pub fn robot(&mut self, part: f64) { self.0.regles.robot = part; }
}
