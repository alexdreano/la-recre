//! Bim dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Partie, |f, g, l, a| crate::ouvrir(f, g, l, a));
fn qui(n: &str) -> Option<usize> { bete::NOMS.iter().position(|x| *x == n) } fn joueur(n: i32) -> Joueur { match n { 0..=2 => Joueur::Robot(n as usize), 3 => Joueur::Absent, _ => Joueur::Doigts } }
#[wasm_bindgen]
impl Jeu {
    /// deux animaux neufs, tirés au hasard sauf ceux qu'on nomme : leurs rangs, puis ceux de leurs chapeaux
    pub fn equipe(&mut self, a: &str, b: &str) -> Vec<u32> { self.0.regles.equipe([qui(a), qui(b)]).map(|v| v as u32).to_vec() }
    pub fn dans(&self, lieu: &str) -> bool { self.0.regles.a_lieu(lieu) }
    /// `graine` négative : au hasard
    pub fn duel(&mut self, id: &str, graine: f64) { if let Some(i) = rang(id) { self.0.regles.ouvrir(i, (graine >= 0.).then_some(graine as u32)); } }
    pub fn rejouer(&mut self, graine: f64) { self.0.regles.rejouer((graine >= 0.).then_some(graine as u32)); }
    pub fn coupe(&mut self, gagnant: usize) { self.0.regles.coupe(gagnant); }
    /// `marche` : les règles avancent ; chaque côté : −1 la personne, 0 à 2 un robot, 3 personne
    pub fn conduire(&mut self, marche: bool, a: i32, b: i32) { let r = &mut self.0.regles; r.marche = marche; r.joueurs = [joueur(a), joueur(b)]; }
    pub fn marges(&mut self, duo: bool, haut: f64, bas: f64, dx: f64, zoom: f64) { self.0.regles.marges = Marges { duo, haut, bas, dx, zoom }; }
    /// les caméras vont droit à leur place, sans glisser
    pub fn droit(&mut self) { self.0.regles.droit(); }
}
