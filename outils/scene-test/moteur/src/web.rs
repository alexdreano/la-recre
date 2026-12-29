//! Le moteur dans une page : WebGPU, une toile, une scène enregistrée. La page choisit l'image à dessiner et mesure.
use crate::{rendu::{Etape, Moteur}, scene::Scene}; use wasm_bindgen::prelude::*;
#[wasm_bindgen]
pub struct Lecteur { app: wgpu::Device, file: wgpu::Queue, surface: wgpu::Surface<'static>, reglage: wgpu::SurfaceConfiguration, scene: Scene, moteur: Moteur, carte: String, perdue: std::sync::Arc<std::sync::Mutex<String>> }
fn non(e: impl std::fmt::Display) -> JsError { JsError::new(&e.to_string()) }
#[wasm_bindgen]
impl Lecteur {
    pub async fn ouvrir(toile: web_sys::HtmlCanvasElement, json: String, bin: Vec<u8>) -> Result<Lecteur, JsError> {
        let (l, h) = (toile.width(), toile.height()); let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let surface = i.create_surface(wgpu::SurfaceTarget::Canvas(toile)).map_err(non)?;
        let c = i.request_adapter(&wgpu::RequestAdapterOptions { compatible_surface: Some(&surface), power_preference: wgpu::PowerPreference::HighPerformance, ..Default::default() }).await.map_err(non)?; let (app, file) = c.request_device(&Default::default()).await.map_err(non)?;
        // sans conversion automatique : l'image finale fait déjà le passage aux couleurs de l'écran
        let mut reglage = surface.get_default_config(&c, l, h).ok_or_else(|| non("toile refusée"))?; reglage.format = reglage.format.remove_srgb_suffix(); surface.configure(&app, &reglage);
        let scene = Scene::lire(&json, bin).map_err(non)?; let perdue = std::sync::Arc::new(std::sync::Mutex::new(String::new())); { let p = perdue.clone(); app.set_device_lost_callback(move |_, m| *p.lock().unwrap() = if m.is_empty() { "sans explication".into() } else { m }); } let garde = app.push_error_scope(wgpu::ErrorFilter::Validation); let moteur = Moteur::nouveau(&app, &file, &scene, reglage.format); if let Some(e) = garde.pop().await { return Err(non(e)); }
        let n = c.get_info(); Ok(Lecteur { app, file, surface, reglage, scene, moteur, carte: format!("{} {} {:?}", n.name, n.driver, n.backend), perdue })
    }
    #[wasm_bindgen(getter)] pub fn images(&self) -> usize { self.scene.nombre() }
    /// pourquoi la carte graphique a lâché ; vide si tout va bien
    #[wasm_bindgen(getter)] pub fn perdue(&self) -> String { self.perdue.lock().unwrap().clone() }
    #[wasm_bindgen(getter)] pub fn carte(&self) -> String { self.carte.clone() }
    /// dessine une image à l'écran ; faux si l'écran n'était pas prêt
    pub fn dessiner(&mut self, f: usize) -> bool {
        use wgpu::CurrentSurfaceTexture::*; let t = match self.surface.get_current_texture() { Success(t) | Suboptimal(t) => t, _ => { self.surface.configure(&self.app, &self.reglage); return false; } };
        let v = t.texture.create_view(&Default::default()); self.moteur.dessiner(&self.app, &self.file, &self.scene, &self.scene.image(f % self.scene.nombre()), (self.reglage.width, self.reglage.height), Etape::Finale, Some(&v)); self.file.present(t); true
    }
    /// l'image finie, relue dans la carte graphique (rouge, vert, bleu, alpha) : pour les vérifications, là où une toile ne se relit pas
    pub async fn pixels(&mut self, f: usize) -> Result<Vec<u8>, JsError> {
        let (w, h) = (self.reglage.width, self.reglage.height); let garde = self.app.push_error_scope(wgpu::ErrorFilter::Validation); self.moteur.dessiner(&self.app, &self.file, &self.scene, &self.scene.image(f), (w, h), Etape::Finale, None);
        if let Some(e) = garde.pop().await { return Err(non(e)); } let mut r = self.moteur.relire(&self.app, &self.file, Etape::Finale).await.map_err(non)?; if matches!(self.reglage.format, wgpu::TextureFormat::Bgra8Unorm) { for p in r.chunks_mut(4) { p.swap(0, 2); } } Ok(r)
    }
    /// attend que la carte graphique ait fini tout ce qu'on lui a demandé
    pub fn attendre(&self) -> js_sys::Promise { let f = self.file.clone(); js_sys::Promise::new(&mut |ok, _| f.on_submitted_work_done(move || { let _ = ok.call0(&JsValue::NULL); })) }
}
