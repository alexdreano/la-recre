//! Ouf dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Ouf, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    /// `id` : la première situation ; négatif : celle que choisissent les règles
    pub fn commencer(&mut self, id: i32) { self.0.regles.commencer(usize::try_from(id).ok()); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    /// la souris, de −1 à 1
    pub fn viser(&mut self, x: f64, y: f64) { self.0.regles.viser(x, y); }
    pub fn prend(&mut self) { self.0.regles.prend(); }
    pub fn glisse(&mut self, dx: f64, dy: f64) { self.0.regles.glisse(dx, dy); }
    pub fn fenetre(&mut self, l: f64, h: f64) { self.0.regles.fenetre(l, h); }
    pub fn densite(&mut self, r: f64) { self.0.regles.densite(r); }
    pub fn secours(&mut self, id: usize, n: usize) { self.0.regles.secours(id, n); }
    /// adresse de 0 à 1 ; négative : il s'arrête
    pub fn robot(&mut self, a: f64) { self.0.regles.auto = (a >= 0.).then_some(a); }
    pub fn heure(&mut self, h: usize) { self.0.regles.heure(h); }
}
