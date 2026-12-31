//! Chut dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Chut, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    pub fn commencer(&mut self, nuit: usize, graine: Option<f64>) { self.0.regles.commencer(nuit, graine.map(|g| g as i64)); }
    pub fn bondir(&mut self) { self.0.regles.bondir(); }
    pub fn placer(&mut self) { self.0.regles.placer(); }
    /// le joystick, de -1 à 1 : vers la droite, vers le bas
    pub fn mener(&mut self, x: f64, z: f64) { self.0.regles.manette = (x, z); }
    pub fn robot(&mut self, oui: bool) { self.0.regles.auto = oui; }
    /// points de l'écran par point de la page ; la scène se calcule un peu moins fine (`piloter`)
    pub fn densite(&mut self, d: f64) { self.0.regles.densite(d * (1.25 / d).clamp(0.67, 1.)); }
}
