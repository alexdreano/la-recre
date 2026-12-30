//! Houla dans une page. Mêmes noms de fonctions que les autres jeux (voir ../../temoin/src/web.rs), plus l'inclinaison et le choix du plateau.
use crate::vue::*; use scene_paf::table::{Regles, Table}; use wasm_bindgen::prelude::*;
#[wasm_bindgen] pub struct Jeu(Table<Partie>);
fn non(e: impl std::fmt::Display) -> JsError { JsError::new(&e.to_string()) }
#[wasm_bindgen]
impl Jeu {
    pub async fn ouvrir(toile: web_sys::HtmlCanvasElement, fichier: Vec<u8>) -> Result<Jeu, JsError> { let t = (toile.width(), toile.height()); let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let f = i.create_surface(wgpu::SurfaceTarget::Canvas(toile)).map_err(non)?; let (s, j) = crate::vue::ouvrir(&fichier, (js_sys::Math::random() * 1e9) as u64).map_err(non)?; Ok(Jeu(Table::ouvrir(&i, f, t, s, j).await.map_err(non)?)) }
    #[wasm_bindgen(getter)] pub fn perdue(&self) -> String { self.0.ecran.perdue() }
    #[wasm_bindgen(getter)] pub fn carte(&self) -> String { self.0.ecran.carte.clone() }
    pub fn tailler(&mut self, l: u32, h: u32) { self.0.ecran.tailler(l, h); }
    pub fn avancer(&mut self, dt: f64, touches: u32) { self.0.avancer(dt, touches); }
    pub fn dessiner(&mut self) -> bool { self.0.dessiner() }
    pub fn faits(&self) -> String { self.0.regles.faits() }
    pub fn tableau(&self) -> Vec<f64> { self.0.regles.tableau() }
    /// montre un plateau, de 0 à 2
    pub fn choisir(&mut self, k: usize) { self.0.regles.choisir(k); }
    pub fn commencer(&mut self) { self.0.regles.commencer(); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    /// l'inclinaison voulue, de -1 à 1 : vers la droite, vers soi
    pub fn pencher(&mut self, x: f64, z: f64) { let f = |v: f64| if v.is_finite() { v } else { 0. }; self.0.regles.voulu = (f(x), f(z)); }
    /// un joueur automatique, pour les essais. `adresse` : de 0 à 1 ; négative : plus de robot
    pub fn robot(&mut self, adresse: f64) { self.0.regles.robot(adresse); }
    /// la couleur de la bille, de 0 à 4
    pub fn teindre(&mut self, k: usize) { self.0.regles.teindre(k); }
    /// l'image finie, relue : pour les contrôles
    pub async fn pixels(&mut self) -> Result<Vec<u8>, JsError> { self.0.pixels().await.map_err(non) }
}
