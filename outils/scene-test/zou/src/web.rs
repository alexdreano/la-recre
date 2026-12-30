//! Zou dans une page. Mêmes noms de fonctions que les autres jeux (voir ../../temoin/src/web.rs), plus le manche.
use crate::vue::*; use scene_paf::table::{Regles, Table}; use wasm_bindgen::prelude::*;
#[wasm_bindgen] pub struct Jeu(Table<Partie>);
fn non(e: impl std::fmt::Display) -> JsError { JsError::new(&e.to_string()) }
#[wasm_bindgen]
impl Jeu {
    pub async fn ouvrir(toile: web_sys::HtmlCanvasElement, fichier: Vec<u8>) -> Result<Jeu, JsError> { let t = (toile.width(), toile.height()); let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let f = i.create_surface(wgpu::SurfaceTarget::Canvas(toile)).map_err(non)?; let (s, j) = crate::vue::ouvrir(&fichier, (js_sys::Math::random() * 1e9) as u64).map_err(non)?; drop(fichier); Ok(Jeu(Table::ouvrir(&i, f, t, s, j).await.map_err(non)?)) }
    #[wasm_bindgen(getter)] pub fn perdue(&self) -> String { self.0.ecran.perdue() }
    #[wasm_bindgen(getter)] pub fn carte(&self) -> String { self.0.ecran.carte.clone() }
    pub fn tailler(&mut self, l: u32, h: u32) { self.0.ecran.tailler(l, h); }
    pub fn avancer(&mut self, dt: f64, touches: u32) { self.0.avancer(dt, touches); }
    pub fn dessiner(&mut self) -> bool { self.0.dessiner() }
    pub fn faits(&self) -> String { self.0.regles.faits() }
    pub fn tableau(&self) -> Vec<f64> { self.0.regles.tableau() }
    pub fn commencer(&mut self) { self.0.regles.commencer(); }
    /// une partie dont le voyage est toujours le même, pour les essais
    pub fn partir(&mut self, graine: u32) { self.0.regles.partir(graine as u64); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    /// le manche sous le doigt, de −1 à 1, y vers le haut ; NaN : levé
    pub fn tenir(&mut self, x: f64, y: f64) { self.0.regles.tenir((x.is_finite() && y.is_finite()).then_some((x, y))); }
    /// l'heure après `n` étapes, de 0 à 5
    pub fn heure(&mut self, n: usize, vite: bool) { self.0.regles.aller(n, vite); }
    /// un joueur automatique tient le manche. `adresse` : de 0 à 1 ; négative : il le lâche
    pub fn robot(&mut self, adresse: f64) { self.0.regles.robot((adresse >= 0.).then_some(adresse)); }
    /// l'image finie, relue : pour les contrôles
    pub async fn pixels(&mut self) -> Result<Vec<u8>, JsError> { self.0.pixels().await.map_err(non) }
}
