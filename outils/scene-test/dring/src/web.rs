//! Dring dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Dring, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    /// avant de changer de boutique, puis une fois la nouvelle arrivée
    pub fn quitter(&mut self) { self.0.regles.quitter(); } pub fn entrer(&mut self, id: &str) -> Result<(), JsError> { self.0.regles.entrer(id).map_err(non) }
    pub fn charger(&mut self, demo: bool, sauvegarde: &str) { self.0.regles.charger(demo, sauvegarde); } pub fn sauver(&self) -> String { self.0.regles.sauver() }
    pub fn jouer(&mut self, oui: bool) { self.0.regles.jouer(oui); } pub fn pousser(&mut self, x: f64, z: f64) { self.0.regles.pousser(x, z); } pub fn choisir(&mut self, nom: &str) { self.0.regles.choisir(nom); }
    /// pour les essais ; adresse négative : personne ne tient la boutique
    pub fn sim(&mut self, s: f64, adresse: f64) { self.0.regles.sim(s, (adresse >= 0.).then_some(adresse)); } pub fn vivre(&mut self, s: f64) { self.0.regles.vivre(s); } pub fn construire(&mut self, n: usize) { self.0.regles.construire(n); } pub fn aller(&mut self, x: f64, z: f64) { self.0.regles.aller(x, z); } pub fn imprevu(&mut self, nom: &str) -> bool { self.0.regles.imprevu(nom) } pub fn nu(&mut self, n: u8) { self.0.regles.nu(n); }
    /// place la caméra : ce qu'elle regarde, où elle est, son ouverture ; rien : elle suit le jeu
    pub fn viser(&mut self, c: Vec<f64>) { self.0.regles.viser((c.len() > 5).then(|| (V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), c.get(6).copied().unwrap_or(0.)))); }
}
