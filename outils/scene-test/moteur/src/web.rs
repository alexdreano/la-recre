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
    /// impose l'animal d'un joueur (0 : moi), pour un essai
    pub fn imposer(&mut self, i: usize, nom: &str) { let k = self.0.partie.especes().position(|e| e == nom); self.0.partie.force[i] = k; self.0.partie.choisir(); }
    /// d'où l'on regarde : 0 de loin, 1 de près, 2 derrière l'épaule
    pub fn camera(&mut self, n: u8) { self.0.partie.camera = n; }
    /// pour les essais : une balle haute, à smasher
    pub fn balle_haute(&mut self) { if let Some(m) = &mut self.0.partie.m { m.balle_haute(); } }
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
    pub fn transparente(&mut self) { self.0.ecran.transparente(); }
    /// `regard` : où l'animal regarde, dans son repère ; `lumiere` : quatre couleurs « #rrggbb » séparées par des espaces (ciel, sol, soleil, contre-jour) et rien derrière, ou vide pour le terrain du jeu
    #[allow(clippy::too_many_arguments)] pub fn montrer(&mut self, dt: f64, geste: usize, tour: f64, monte: f64, loin: f64, vise: f64, rx: f64, ry: f64, lumiere: &str) -> bool { self.0.montrer(dt, geste, jeu::Vue { tour, monte, loin, vise, regard: Some([rx, ry, 3.]) }, if lumiere.is_empty() { jeu::Fond::Terrain } else { jeu::Fond::Vide(jeu::lumiere(lumiere)) }) }
    pub fn saut(&self) -> f64 { self.0.saut() }
    #[allow(clippy::too_many_arguments)] pub fn photo(&mut self, tour: f64, monte: f64, loin: f64, vise: f64, l: u32, h: u32, lumiere: &str) -> js_sys::Promise { let l = self.0.photo(jeu::Vue { tour, monte, loin, vise, regard: None }, (l, h), jeu::lumiere(lumiere)); wasm_bindgen_futures::future_to_promise(async move { let v = l.map_err(|e| JsValue::from(&e))?.await.map_err(|e| JsValue::from(&e))?; Ok(js_sys::Uint8ClampedArray::from(&v[..]).into()) }) }
    /// attend que la carte graphique ait fini tout ce qu'on lui a demandé
    pub fn attendre(&self) -> js_sys::Promise { let f = self.0.ecran.file.clone(); js_sys::Promise::new(&mut |ok, _| f.on_submitted_work_done(move || { let _ = ok.call0(&JsValue::NULL); })) }
    pub async fn pixels(&mut self) -> Result<Vec<u8>, JsError> { self.0.pixels().await.map_err(non) }
}
