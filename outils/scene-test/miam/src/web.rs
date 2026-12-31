//! Miam dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Partie, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    pub fn commencer(&mut self) { self.0.regles.commencer(); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    pub fn fenetre(&mut self, l: f64, h: f64) { self.0.regles.fenetre(l, h); }
    pub fn densite(&mut self, r: f64) { self.0.regles.densite(r); }
    /// le doigt ou la souris, en points de la page ; `t` : l'heure, en secondes
    pub fn appuyer(&mut self, x: f64, y: f64, souris: bool, t: f64) { self.0.regles.poser_doigt(x, y, souris, t); }
    pub fn glisser(&mut self, x: f64, y: f64, souris: bool, t: f64) { self.0.regles.glisser_doigt(x, y, souris, t); }
    pub fn lever(&mut self, net: bool, t: f64) { self.0.regles.lever_doigt(net, t); }
    pub fn relacher(&mut self) { self.0.regles.oublier(); }
    /// 0 gauche, 1 droite, 2 haut, 3 bas
    pub fn fleche(&mut self, c: usize, bas: bool) { if let Some(c) = [Touche::G, Touche::D, Touche::H, Touche::B].get(c) { self.0.regles.fleche(*c, bas); } }
    pub fn espace(&mut self, bas: bool) { self.0.regles.clavier |= bas; self.0.regles.espace(bas); }
    /// joue tout seul ; `rate` : part de gestes ratés exprès
    pub fn robot(&mut self, oui: bool, rate: f64) { self.0.regles.auto = oui; self.0.regles.rate = rate; }
}
