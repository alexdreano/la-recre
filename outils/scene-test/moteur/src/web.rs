//! Paf dans une page : WebGPU et une toile. Voir `jeu.rs` pour ce que fait chaque fonction.
use crate::jeu; use wasm_bindgen::prelude::*;
#[wasm_bindgen] pub struct Jeu(jeu::Jeu);
fn non(e: impl std::fmt::Display) -> JsError { JsError::new(&e.to_string()) }
#[wasm_bindgen]
impl Jeu {
    /// `fichier` : paf.bin
    pub async fn ouvrir(toile: web_sys::HtmlCanvasElement, fichier: Vec<u8>) -> Result<Jeu, JsError> { let t = (toile.width(), toile.height()); let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let s = i.create_surface(wgpu::SurfaceTarget::Canvas(toile)).map_err(non)?; Ok(Jeu(jeu::Jeu::ouvrir(&i, s, t, &fichier, js_sys::Math::random).await.map_err(non)?)) }
    #[wasm_bindgen(getter)] pub fn perdue(&self) -> String { self.0.perdue() }
    #[wasm_bindgen(getter)] pub fn carte(&self) -> String { self.0.ecran.carte.clone() }
    /// la toile a changé de taille, en pixels
    pub fn tailler(&mut self, l: u32, h: u32) { self.0.ecran.tailler(l, h); }
    pub fn choisir(&mut self) { self.0.partie.choisir(); }
    pub fn commencer(&mut self, niveau: usize) { self.0.partie.commencer(niveau); }
    pub fn frapper(&mut self, lob: bool, t: u8) { self.0.frapper(lob, t); }
    pub fn avancer(&mut self, dt: f64, t: u8) { self.0.avancer(dt, t); }
    pub fn dessiner(&mut self) -> bool { self.0.dessiner() }
    pub fn faits(&self) -> String { self.0.faits() }
    pub fn tableau(&self) -> Vec<f64> { self.0.tableau() }
    pub fn camp(&self, i: usize) -> String { self.0.camp(i).into() }
    pub fn portrait(&mut self, i: usize, cote: u32) -> js_sys::Promise { let l = self.0.portrait(i, cote); wasm_bindgen_futures::future_to_promise(async move { let v = l.map_err(|e| JsValue::from(&e))?.await.map_err(|e| JsValue::from(&e))?; Ok(js_sys::Uint8ClampedArray::from(&v[..]).into()) }) }
    /* la galerie : voir app/animaux/galerie.js */
    pub fn catalogue(&self) -> String { self.0.partie.catalogue() }
    pub fn exposer(&mut self, espece: usize, camp: usize, visiere: bool) { self.0.exposer(espece, camp, visiere); }
    /// `fond` : « #rrggbb », ou rien pour le bord de mer
    #[allow(clippy::too_many_arguments)] pub fn montrer(&mut self, dt: f64, geste: usize, tour: f64, monte: f64, loin: f64, vise: f64, fond: Option<String>) -> bool { self.0.montrer(dt, geste, jeu::Vue { tour, monte, loin, vise }, fond.as_deref().map(crate::paf::partie::teinte)) }
    pub fn vignette(&mut self, espece: usize, cote: u32, fond: &str) -> js_sys::Promise { let l = self.0.vignette(espece, cote, crate::paf::partie::teinte(fond)); wasm_bindgen_futures::future_to_promise(async move { let v = l.map_err(|e| JsValue::from(&e))?.await.map_err(|e| JsValue::from(&e))?; Ok(js_sys::Uint8ClampedArray::from(&v[..]).into()) }) }
    /// attend que la carte graphique ait fini tout ce qu'on lui a demandé
    pub fn attendre(&self) -> js_sys::Promise { let f = self.0.ecran.file.clone(); js_sys::Promise::new(&mut |ok, _| f.on_submitted_work_done(move || { let _ = ok.call0(&JsValue::NULL); })) }
    pub async fn pixels(&mut self) -> Result<Vec<u8>, JsError> { self.0.pixels().await.map_err(non) }
}
