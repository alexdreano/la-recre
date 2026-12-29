//! Le moteur dans une page : WebGPU et une toile. `Jeu` joue Paf.
use crate::{paf::{partie::*, regles::*}, rendu::{Etape, Moteur}, scene::{Etat, Scene}}; use wasm_bindgen::prelude::*; use std::sync::{Arc, Mutex};
/// une toile et sa carte graphique
struct Ecran { app: wgpu::Device, file: wgpu::Queue, surface: wgpu::Surface<'static>, reglage: wgpu::SurfaceConfiguration, moteur: Moteur, carte: String, perdue: Arc<Mutex<String>> }
impl Ecran {
    async fn ouvrir(toile: web_sys::HtmlCanvasElement, scene: &Scene) -> Result<Ecran, JsError> {
        let (l, h) = (toile.width(), toile.height()); let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let surface = i.create_surface(wgpu::SurfaceTarget::Canvas(toile)).map_err(non)?;
        let c = i.request_adapter(&wgpu::RequestAdapterOptions { compatible_surface: Some(&surface), power_preference: wgpu::PowerPreference::HighPerformance, ..Default::default() }).await.map_err(non)?; let (app, file) = c.request_device(&Default::default()).await.map_err(non)?;
        // sans conversion automatique : l'image finale fait déjà le passage aux couleurs de l'écran
        let mut reglage = surface.get_default_config(&c, l, h).ok_or_else(|| non("toile refusée"))?; reglage.format = reglage.format.remove_srgb_suffix(); surface.configure(&app, &reglage);
        let perdue = Arc::new(Mutex::new(String::new())); { let p = perdue.clone(); app.set_device_lost_callback(move |_, m| *p.lock().unwrap() = if m.is_empty() { "sans explication".into() } else { m }); } let garde = app.push_error_scope(wgpu::ErrorFilter::Validation); let moteur = Moteur::nouveau(&app, &file, scene, reglage.format); if let Some(e) = garde.pop().await { return Err(non(e)); }
        let n = c.get_info(); Ok(Ecran { app, file, surface, reglage, moteur, carte: format!("{} {} {:?}", n.name, n.driver, n.backend), perdue })
    }
    /// faux si l'écran n'était pas prêt
    fn dessiner(&mut self, s: &Scene, e: &Etat) -> bool {
        use wgpu::CurrentSurfaceTexture::*; let t = match self.surface.get_current_texture() { Success(t) | Suboptimal(t) => t, _ => { self.surface.configure(&self.app, &self.reglage); return false; } };
        let v = t.texture.create_view(&Default::default()); self.moteur.dessiner(&self.app, &self.file, s, e, (self.reglage.width, self.reglage.height), Etape::Finale, Some(&v)); self.file.present(t); true
    }
    /// l'image finie, relue dans la carte graphique (rouge, vert, bleu, alpha) : pour les vérifications, là où une toile ne se relit pas
    async fn pixels(&mut self, s: &Scene, e: &Etat) -> Result<Vec<u8>, JsError> {
        let garde = self.app.push_error_scope(wgpu::ErrorFilter::Validation); self.moteur.dessiner(&self.app, &self.file, s, e, (self.reglage.width, self.reglage.height), Etape::Finale, None); let l = self.moteur.relire(&self.app, &self.file, Etape::Finale).map_err(non)?; if let Some(e) = garde.pop().await { return Err(non(e)); }
        let mut r = l.await.map_err(non)?; if matches!(self.reglage.format, wgpu::TextureFormat::Bgra8Unorm) { for p in r.chunks_mut(4) { p.swap(0, 2); } } Ok(r)
    }
    fn attendre(&self) -> js_sys::Promise { let f = self.file.clone(); js_sys::Promise::new(&mut |ok, _| f.on_submitted_work_done(move || { let _ = ok.call0(&JsValue::NULL); })) }
}
fn non(e: impl std::fmt::Display) -> JsError { JsError::new(&e.to_string()) }
/// Paf, joué. La page fournit la durée de chaque image et les touches ; elle lit `faits` (bruits, annonces) et `tableau`. Touches : 1 gauche, 2 droite, 4 haut, 8 bas
#[wasm_bindgen]
pub struct Jeu { ecran: Ecran, scene: Scene, partie: Partie }
fn touches(t: u8) -> Touches { Touches { gauche: t & 1 > 0, droite: t & 2 > 0, haut: t & 4 > 0, bas: t & 8 > 0 } }
#[wasm_bindgen]
impl Jeu {
    /// `fichier` : paf.bin
    pub async fn ouvrir(toile: web_sys::HtmlCanvasElement, fichier: Vec<u8>) -> Result<Jeu, JsError> { let scene = crate::paquet::ouvrir(&fichier).map_err(non)?; drop(fichier); let partie = Partie::nouvelle(&scene, std::rc::Rc::new(std::cell::RefCell::new(|_: Tirage| js_sys::Math::random()))).map_err(non)?; Ok(Jeu { ecran: Ecran::ouvrir(toile, &scene).await?, scene, partie }) }
    #[wasm_bindgen(getter)] pub fn perdue(&self) -> String { self.ecran.perdue.lock().unwrap().clone() }
    #[wasm_bindgen(getter)] pub fn carte(&self) -> String { self.ecran.carte.clone() }
    /// la toile a changé de taille, en pixels
    pub fn tailler(&mut self, l: u32, h: u32) { let e = &mut self.ecran; if (e.reglage.width, e.reglage.height) != (l.max(1), h.max(1)) { e.reglage.width = l.max(1); e.reglage.height = h.max(1); e.surface.configure(&e.app, &e.reglage); } }
    pub fn choisir(&mut self) { self.partie.choisir(); }
    pub fn commencer(&mut self, niveau: usize) { self.partie.commencer(niveau); }
    pub fn frapper(&mut self, lob: bool, t: u8) { self.partie.frapper(if lob { Coup::Lob } else { Coup::Rien }, touches(t)); }
    pub fn avancer(&mut self, dt: f64, t: u8) { let r = &self.ecran.reglage; self.partie.avancer(dt, touches(t), r.width as f64 / r.height as f64); }
    pub fn dessiner(&mut self) -> bool { self.ecran.dessiner(&self.scene, &self.partie.etat) }
    pub fn attendre(&self) -> js_sys::Promise { self.ecran.attendre() }
    pub async fn pixels(&mut self) -> Result<Vec<u8>, JsError> { let mut e = self.partie.etat.clone(); (e.ombre, e.reflet) = (true, true); self.ecran.pixels(&self.scene, &e).await }
    /// ce qui vient de se passer, en JSON
    pub fn faits(&self) -> String {
        let nom = |c: Coup| match c { Coup::Lob => "lob", Coup::Smash => "smash", Coup::Service => "service", _ => "drive" }; let l: Vec<_> = self.partie.faits.iter().map(|f| match f { Fait::Frappe { coup, echange, moi, .. } => serde_json::json!({ "quoi": "frappe", "coup": nom(*coup), "echange": echange, "moi": moi }), Fait::Choc { choc, ou, force } => serde_json::json!({ "quoi": match choc { Choc::Sol => "sol", Choc::Mur => "mur", Choc::Filet => "filet", Choc::Sortie => "sortie" }, "haut": ou[1], "force": force }), Fait::Point { moi, jeu, dit } => serde_json::json!({ "quoi": "point", "moi": moi, "jeu": jeu, "dit": dit }), Fait::Fin { gagne, points } => serde_json::json!({ "quoi": "fin", "gagne": gagne, "points": points }) }).collect(); serde_json::Value::from(l).to_string()
    }
    /// points et jeux (moi, l'autre), qui sert, échange en cours, balle tenue (0 : non, 1 : moi, 2 : l'autre), repère visible, phase (0 service, 1 jeu, 2 point fini), balle pour moi, distance de la balle, place du repère (x, z) par rapport à moi
    pub fn tableau(&self) -> Vec<f64> { let Some(m) = &self.partie.m else { return vec![]; }; let (p, b, r) = (m.joueurs[0].p, m.balle.p, &m.repere); vec![m.points[0] as f64, m.points[1] as f64, m.jeux[0] as f64, m.jeux[1] as f64, m.sert as f64, m.echange as f64, m.balle.tient.map_or(0., |i| i as f64 + 1.), r.vu as u8 as f64, m.phase as u8 as f64, (m.balle.dernier == 1) as u8 as f64, (b[0] - p[0]).hypot(b[2] - p[2]), r.p[0] - p[0], r.p[2] - p[2]] }
    pub fn camp(&self, i: usize) -> String { self.partie.joueurs[i].camp.into() }
    pub fn espece(&self, i: usize) -> String { self.partie.nom(i).into() }
    /// portrait carré d'un joueur : rouge, vert, bleu, alpha
    pub fn portrait(&mut self, i: usize, cote: u32) -> js_sys::Promise {
        let e = self.partie.portrait(i); let x = &mut self.ecran; x.moteur.dessiner(&x.app, &x.file, &self.scene, &e, (cote, cote), Etape::Scene, None); let l = x.moteur.relire(&x.app, &x.file, Etape::Scene);
        wasm_bindgen_futures::future_to_promise(async move { let o = l.map_err(|e| JsValue::from(&e))?.await.map_err(|e| JsValue::from(&e))?; Ok(js_sys::Uint8ClampedArray::from(&crate::rendu::brut(&o)[..]).into()) })
    }
}
