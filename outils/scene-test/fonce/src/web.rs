//! Fonce dans une page.
use crate::{physique::Ordre, *}; use wasm_bindgen::prelude::*;
vivant::page!(Partie, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    /// record, lieu de départ, animal voulu (-1 : au hasard), défis gardés
    pub fn installer(&mut self, record: f64, lieu: usize, animal: i32, defis: &str) { self.0.regles.installer(record, lieu, usize::try_from(animal).ok(), defis); }
    pub fn commencer(&mut self) { self.0.regles.commencer(None, None); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    /// 0 gauche, 1 droite, 2 sauter, 3 se baisser
    pub fn ordre(&mut self, o: usize) { self.0.regles.ordre([Ordre::Gauche, Ordre::Droite, Ordre::Saute, Ordre::Baisse][o & 3]); }
    /// les trois défis en cours, tels qu'on les garde ; combien en réussir avant le prochain chapeau
    pub fn defis(&self) -> String { self.0.regles.defis.ecrire() }
    pub fn reste(&self) -> usize { self.0.regles.defis.reste() }
    /* pour les essais */
    pub fn robot(&mut self, oui: bool) { self.0.regles.auto = oui; }
    pub fn partir(&mut self, lieu: usize, graine: u32) { self.0.regles.commencer(Some(lieu), Some(graine as u64)); }
    pub fn aller(&mut self, metres: f64, lieu: usize, graine: u32) { self.0.regles.aller(metres, lieu, graine as u64); }
    pub fn pres(&mut self, angle: f64, distance: f64, hauteur: f64, visee: f64) { self.0.regles.fixe = Some(Plan::Autour { a: angle, r: distance, h: hauteur, y: visee, dx: 0., fov: 30., z: 0. }); }
    pub fn libre(&mut self) { self.0.regles.fixe = None; }
    pub fn imposer(&mut self, animal: usize) { self.0.regles.imposer(animal); }
}
