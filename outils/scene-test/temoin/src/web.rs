//! Le témoin dans une page. Mêmes noms de fonctions pour tous les jeux : `commun/chargeur.js` et les contrôles s'en servent.
use crate::*; use scene_paf::table::Table; use wasm_bindgen::prelude::*;
#[wasm_bindgen] pub struct Jeu(Table<crate::Jeu>);
fn non(e: impl std::fmt::Display) -> JsError { JsError::new(&e.to_string()) }
#[wasm_bindgen]
impl Jeu {
    pub async fn ouvrir(toile: web_sys::HtmlCanvasElement, fichier: Vec<u8>) -> Result<Jeu, JsError> { let t = (toile.width(), toile.height()); let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let f = i.create_surface(wgpu::SurfaceTarget::Canvas(toile)).map_err(non)?; let (s, j) = crate::ouvrir(&fichier, (js_sys::Math::random() * 1e9) as u64).map_err(non)?; Ok(Jeu(Table::ouvrir(&i, f, t, s, j).await.map_err(non)?)) }
    #[wasm_bindgen(getter)] pub fn perdue(&self) -> String { self.0.ecran.perdue() }
    #[wasm_bindgen(getter)] pub fn carte(&self) -> String { self.0.ecran.carte.clone() }
    pub fn tailler(&mut self, l: u32, h: u32) { self.0.ecran.tailler(l, h); }
    pub fn avancer(&mut self, dt: f64, touches: u32) { self.0.avancer(dt, touches); }
    pub fn dessiner(&mut self) -> bool { self.0.dessiner() }
    pub fn faits(&self) -> String { self.0.regles.faits() }
    pub fn tableau(&self) -> Vec<f64> { self.0.regles.tableau() }
    /// l'image finie, relue : pour les contrôles
    pub async fn pixels(&mut self) -> Result<Vec<u8>, JsError> { self.0.pixels().await.map_err(non) }
}
