//! Patatras dans une page. Mêmes noms de fonctions que les autres jeux (voir ../../temoin/src/web.rs), plus ce que ses fiches demandent.
use crate::vue::*; use scene_paf::table::Table; use wasm_bindgen::prelude::*;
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
    pub fn faits(&self) -> String { use scene_paf::table::Regles; self.0.regles.faits() }
    pub fn tableau(&self) -> Vec<f64> { use scene_paf::table::Regles; self.0.regles.tableau() }
    /// 0 matin, 1 couchant, 2 soir
    pub fn moment(&mut self, k: usize, vite: bool) { self.0.regles.moment(k, vite); }
    pub fn commencer(&mut self) { self.0.regles.commencer(); }
    pub fn revenir(&mut self) { self.0.regles.revenir(); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    /// compte l'enchaînement en cours et rend les points
    pub fn encaisser(&mut self) -> f64 { self.0.regles.encaisser(); self.0.regles.jeu.score }
    /// l'image finie, relue : pour les contrôles
    pub async fn pixels(&mut self) -> Result<Vec<u8>, JsError> { self.0.pixels().await.map_err(non) }
}
