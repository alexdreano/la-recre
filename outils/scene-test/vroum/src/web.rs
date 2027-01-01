//! Vroum dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Vroum, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    pub fn commencer(&mut self) { self.0.regles.commencer(); }
    pub fn accueil(&mut self) { self.0.regles.accueil(); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    /// 0 doux, 1 rapide, 2 turbo
    pub fn niveau(&mut self, n: usize) { self.0.regles.niveau(n); }
    /// utiliser sa surprise
    pub fn lancer(&mut self) { self.0.regles.lancer(); }
    /// le pouce, de -1 à gauche à 1 à droite
    pub fn volant(&mut self, x: f64) { self.0.regles.c.volant = x; }
    /// changer de circuit : `quitter`, puis `changerScene`, puis `arriver`
    pub fn quitter(&mut self) { self.0.regles.quitter(); }
    pub fn arriver(&mut self, id: &str) -> Result<(), JsError> { self.0.regles.arriver(id).map_err(non) }
    /// le tour, pour la petite carte : x et z d'un point sur quatre, puis ceux de la ligne de départ
    pub fn trace(&self) -> Vec<f64> { let p = &self.0.regles.c.p; (0..piste::N).step_by(4).chain([p.depart]).flat_map(|i| [p.x[i], p.z[i]]).collect() }
    pub fn robot(&mut self, oui: bool) { self.0.regles.robot(oui); }
}
