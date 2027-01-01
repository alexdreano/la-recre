//! L'écran d'un jeu : une surface, sa carte graphique, le moteur, et l'image agrandie si on la calcule plus petite. Commun à tous les jeux et à toutes les plateformes.
use crate::{agrandir::Agrandir, rendu::{Etape, Moteur}, scene::{Etat, Scene}}; use std::sync::{Arc, Mutex};
/// une surface et sa carte graphique
pub struct Ecran { pub app: wgpu::Device, pub file: wgpu::Queue, surface: wgpu::Surface<'static>, pub reglage: wgpu::SurfaceConfiguration, pub moteur: Moteur, reduction: f32, agrandir: Option<Agrandir>, /// MetalFX permis : seulement si on l'a demandé, il n'a encore tourné sur aucun appareil
    fx: bool, pub carte: String, perdue: Arc<Mutex<String>> }
pub fn dit(e: impl std::fmt::Display) -> String { e.to_string() }
impl Ecran {
    pub async fn ouvrir(i: &wgpu::Instance, surface: wgpu::Surface<'static>, (l, h): (u32, u32), scene: &Scene) -> Result<Ecran, String> {
        let c = i.request_adapter(&wgpu::RequestAdapterOptions { compatible_surface: Some(&surface), power_preference: wgpu::PowerPreference::HighPerformance, ..Default::default() }).await.map_err(dit)?; 
        // jamais plus que ce que l'appareil sait faire : un petit téléphone ou un simulateur refuserait tout
        let (app, file) = c.request_device(&wgpu::DeviceDescriptor { required_limits: wgpu::Limits::default().or_worse_values_from(&c.limits()), ..Default::default() }).await.map_err(dit)?;
        // sans conversion automatique : l'image finale fait déjà le passage aux couleurs de l'écran
        let mut reglage = surface.get_default_config(&c, l.max(1), h.max(1)).ok_or("surface refusée")?; reglage.format = reglage.format.remove_srgb_suffix(); surface.configure(&app, &reglage); let perdue = Arc::new(Mutex::new(String::new())); { let p = perdue.clone(); app.set_device_lost_callback(move |_, m| *p.lock().unwrap() = if m.is_empty() { "sans explication".into() } else { m }); }
        // dans une application, une erreur de la carte graphique ne doit pas tout fermer : on la note, et la page reprend la main
        #[cfg(not(target_arch = "wasm32"))] { let p = perdue.clone(); app.on_uncaptured_error(Arc::new(move |e: wgpu::Error| { let mut p = p.lock().unwrap(); if p.is_empty() { *p = e.to_string(); } })); }
        let garde = app.push_error_scope(wgpu::ErrorFilter::Validation); let moteur = Moteur::nouveau(&app, &file, scene, reglage.format); if let Some(e) = garde.pop().await { return Err(dit(e)); } let n = c.get_info(); Ok(Ecran { app, file, surface, reglage, moteur, reduction: 1., agrandir: None, fx: false, carte: format!("{} {} {:?}", n.name, n.driver, n.backend), perdue })
    }
    pub fn taille(&self) -> (u32, u32) { (self.reglage.width, self.reglage.height) }
    pub fn tailler(&mut self, l: u32, h: u32) { let t = (l.max(1), h.max(1)); if self.taille() != t { (self.reglage.width, self.reglage.height) = t; self.surface.configure(&self.app, &self.reglage); } }
    /// laisse voir ce qui est derrière la toile là où rien n'est dessiné (galerie)
    pub fn transparente(&mut self) { if cfg!(feature = "webgl") { return; } /* WebGL 2 : la toile l'est déjà, et refuse qu'on le demande */ self.reglage.alpha_mode = wgpu::CompositeAlphaMode::PreMultiplied; self.surface.configure(&self.app, &self.reglage); }
    /// calcule l'image à cette part de sa taille (0,5 ou 0,67), puis l'agrandit ; 1 : directement
    pub fn reduire(&mut self, k: f32) { self.reduction = if k.is_finite() { k.clamp(0.34, 1.) } else { 1. }; if self.reduction >= 1. { self.agrandir = None; } }
    pub fn permettre(&mut self, fx: bool) { if self.fx != fx { self.fx = fx; self.agrandir = None; } }
    /// comment l'image est agrandie, une fois la première dessinée
    pub fn moyen(&self) -> &'static str { self.agrandir.as_ref().map_or("directe", |a| a.moyen()) }
    /// l'écran a une nouvelle surface (application revenue au premier plan) : tout le reste est gardé
    pub fn changer(&mut self, s: wgpu::Surface<'static>) { s.configure(&self.app, &self.reglage); self.surface = s; }
    /// pourquoi la carte graphique a lâché ; vide si tout va bien
    pub fn perdue(&self) -> String { self.perdue.lock().unwrap().clone() }
    /// faux si l'écran n'était pas prêt
    pub fn dessiner(&mut self, s: &Scene, e: &Etat) -> bool {
        use wgpu::CurrentSurfaceTexture::*; let t = match self.surface.get_current_texture() { Success(t) | Suboptimal(t) => t, _ => { self.surface.configure(&self.app, &self.reglage); return false; } };
        let v = t.texture.create_view(&Default::default()); let g = self.taille(); if self.reduction >= 1. { self.moteur.dessiner(&self.app, &self.file, s, e, g, Etape::Finale, Some(&v)); } else {
            let p = ((g.0 as f32 * self.reduction).round().max(1.) as u32, (g.1 as f32 * self.reduction).round().max(1.) as u32); if self.agrandir.as_ref().is_none_or(|a| !a.convient(p, g)) { self.agrandir = Some(Agrandir::nouveau(&self.app, self.reglage.format, p, g, self.fx)); }
            if let (Some(i), Some(a)) = (self.moteur.dessiner(&self.app, &self.file, s, e, p, Etape::Finale, None), &self.agrandir) { a.passer(&self.app, &self.file, i, &v); } } self.file.present(t); true
    }
    /// l'image finie, relue dans la carte graphique (rouge, vert, bleu, alpha) : pour les vérifications
    pub async fn pixels(&mut self, s: &Scene, e: &Etat) -> Result<Vec<u8>, String> {
        let mut e = e.clone(); (e.ombre, e.reflet) = (true, true); let x = self; let garde = x.app.push_error_scope(wgpu::ErrorFilter::Validation); x.moteur.dessiner(&x.app, &x.file, s, &e, x.taille(), Etape::Finale, None); let l = x.moteur.relire(&x.app, &x.file, Etape::Finale)?; if let Some(e) = garde.pop().await { return Err(dit(e)); }
        let mut r = l.await?; if matches!(x.reglage.format, wgpu::TextureFormat::Bgra8Unorm) { for p in r.chunks_mut(4) { p.swap(0, 2); } } Ok(r)
    }
}
