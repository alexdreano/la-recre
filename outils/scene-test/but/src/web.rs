//! But dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Partie, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    pub fn fenetre(&mut self, l: f64, h: f64) { self.0.regles.fenetre(l, h); } pub fn densite(&mut self, r: f64) { self.0.regles.densite(r); }
    pub fn forcer(&mut self, lieu: i32, gardien: i32, n: i32) { self.0.regles.forcer(lieu, gardien, n); } pub fn memoire(&mut self, record: f64, vu: usize) { self.0.regles.memoire(record, vu); }
    /// l'adversaire de la démonstration ; négatif : celui qui est là
    pub fn accueil(&mut self, gardien: i32) { self.0.regles.accueil(usize::try_from(gardien).ok()); }
    pub fn coupe(&mut self, garder: bool) { self.0.regles.coupe(garder); } pub fn defis(&mut self) { self.0.regles.defis(); } pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); } pub fn passer(&mut self) { self.0.regles.passer(); }
    /// changer de terrain : `quitter`, puis la page joint l'autre relevé, puis `arriver`
    pub fn quitter(&mut self) { self.0.regles.quitter(); } pub fn arriver(&mut self) { self.0.regles.arriver(); }
    pub fn appuyer(&mut self, x: f64, y: f64, t: f64, souris: bool) { self.0.regles.appuyer(x, y, t, souris); } pub fn glisser(&mut self, x: f64, y: f64, t: f64, souris: bool, mien: bool) { self.0.regles.glisser(x, y, t, souris, mien); } pub fn lever(&mut self, x: f64, y: f64, t: f64, net: bool) { self.0.regles.lever(x, y, t, net); }
    pub fn espace(&mut self, bas: bool) { self.0.regles.espace(bas); } pub fn etat(&self) -> String { self.0.regles.etat() }
    /* essais */
    pub fn tour(&mut self, i: usize) { self.0.regles.tour(i); } pub fn garde(&mut self) { self.0.regles.leur_tour(); } pub fn robot(&mut self, adresse: f64) { self.0.regles.robot((adresse >= 0.).then_some(adresse)); } pub fn vite(&mut self, oui: bool) { self.0.regles.vite = oui; } pub fn fige(&mut self, oui: bool) { self.0.regles.fige = oui; } pub fn vivre(&mut self, dt: f64) { self.0.regles.avance(dt); } pub fn cadrer(&mut self) { self.0.regles.cadrer(); } pub fn tire(&mut self, x: f64, y: f64, force: f64, courbe: f64) { self.0.regles.tirer([x, y], force, courbe); } pub fn joie(&mut self, v: f64) { self.0.regles.montre_joie(v); }
}
