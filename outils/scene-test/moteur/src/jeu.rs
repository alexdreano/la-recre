//! Paf prêt à jouer : une surface d'écran, la scène, la partie. Le navigateur (`web.rs`) et les téléphones (`natif.rs`) ne font qu'appeler ceci : toute règle ou image commune va ici, rien de propre à une plateforme.
use crate::{agrandir::Agrandir, paf::{partie::*, regles::*}, rendu::{Etape, Moteur}, scene::{Etat, Scene}}; use std::sync::{Arc, Mutex}; pub use vitrine::{Fond, Vue, lumiere};
/// une surface et sa carte graphique
pub struct Ecran { pub app: wgpu::Device, pub file: wgpu::Queue, surface: wgpu::Surface<'static>, reglage: wgpu::SurfaceConfiguration, moteur: Moteur, reduction: f32, agrandir: Option<Agrandir>, /// MetalFX permis : seulement si on l'a demandé, il n'a encore tourné sur aucun appareil
    fx: bool, pub carte: String, perdue: Arc<Mutex<String>> }
fn dit(e: impl std::fmt::Display) -> String { e.to_string() }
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
    pub fn transparente(&mut self) { self.reglage.alpha_mode = wgpu::CompositeAlphaMode::PreMultiplied; self.surface.configure(&self.app, &self.reglage); }
    /// calcule l'image à cette part de sa taille (0,5 ou 0,67), puis l'agrandit ; 1 : directement
    pub fn reduire(&mut self, k: f32) { self.reduction = if k.is_finite() { k.clamp(0.34, 1.) } else { 1. }; if self.reduction >= 1. { self.agrandir = None; } }
    pub fn permettre(&mut self, fx: bool) { if self.fx != fx { self.fx = fx; self.agrandir = None; } }
    /// comment l'image est agrandie, une fois la première dessinée
    pub fn moyen(&self) -> &'static str { self.agrandir.as_ref().map_or("directe", |a| a.moyen()) }
    /// l'écran a une nouvelle surface (application revenue au premier plan) : tout le reste est gardé
    pub fn changer(&mut self, s: wgpu::Surface<'static>) { s.configure(&self.app, &self.reglage); self.surface = s; }
    /// faux si l'écran n'était pas prêt
    fn dessiner(&mut self, s: &Scene, e: &Etat) -> bool {
        use wgpu::CurrentSurfaceTexture::*; let t = match self.surface.get_current_texture() { Success(t) | Suboptimal(t) => t, _ => { self.surface.configure(&self.app, &self.reglage); return false; } };
        let v = t.texture.create_view(&Default::default()); let g = self.taille(); if self.reduction >= 1. { self.moteur.dessiner(&self.app, &self.file, s, e, g, Etape::Finale, Some(&v)); } else {
            let p = ((g.0 as f32 * self.reduction).round().max(1.) as u32, (g.1 as f32 * self.reduction).round().max(1.) as u32); if self.agrandir.as_ref().is_none_or(|a| !a.convient(p, g)) { self.agrandir = Some(Agrandir::nouveau(&self.app, self.reglage.format, p, g, self.fx)); }
            if let (Some(i), Some(a)) = (self.moteur.dessiner(&self.app, &self.file, s, e, p, Etape::Finale, None), &self.agrandir) { a.passer(&self.app, &self.file, i, &v); } } self.file.present(t); true
    }
}
/// Touches : 1 gauche, 2 droite, 4 haut, 8 bas
pub fn touches(t: u8) -> Touches { Touches { gauche: t & 1 > 0, droite: t & 2 > 0, haut: t & 4 > 0, bas: t & 8 > 0 } }

/// Paf, joué. On fournit la durée de chaque image et les touches ; on lit `faits` (bruits, annonces) et `tableau`
pub struct Jeu { pub ecran: Ecran, scene: Scene, pub partie: Partie, vitrine: Option<vitrine::Vitrine> }
impl Jeu {
    /// `fichier` : paf.bin ; `alea` : un nombre entre 0 et 1
    pub async fn ouvrir(i: &wgpu::Instance, surface: wgpu::Surface<'static>, taille: (u32, u32), fichier: &[u8], mut alea: impl FnMut() -> f64 + 'static) -> Result<Jeu, String> { let scene = crate::paquet::ouvrir(fichier)?; let partie = Partie::nouvelle(&scene, std::rc::Rc::new(std::cell::RefCell::new(move |_: Tirage| alea())))?; Ok(Jeu { ecran: Ecran::ouvrir(i, surface, taille, &scene).await?, scene, partie, vitrine: None }) }
    /// pourquoi la carte graphique a lâché ; vide si tout va bien
    pub fn perdue(&self) -> String { self.ecran.perdue.lock().unwrap().clone() }
    pub fn frapper(&mut self, lob: bool, t: u8) { self.partie.frapper(if lob { Coup::Lob } else { Coup::Rien }, touches(t)); }
    pub fn avancer(&mut self, dt: f64, t: u8) { let (l, h) = self.ecran.taille(); self.partie.avancer(dt, touches(t), l as f64 / h as f64); }
    pub fn dessiner(&mut self) -> bool { self.ecran.dessiner(&self.scene, &self.partie.etat) }
    /// ce qui vient de se passer, en JSON
    pub fn faits(&self) -> String {
        let nom = |c: Coup| match c { Coup::Lob => "lob", Coup::Smash => "smash", Coup::Service => "service", Coup::Volee => "volee", _ => "drive" }; let l: Vec<_> = self.partie.faits.iter().map(|f| match f { Fait::Frappe { coup, echange, moi, force, .. } => serde_json::json!({ "quoi": "frappe", "coup": nom(*coup), "echange": echange, "moi": moi, "force": force }), Fait::Rate { moi } => serde_json::json!({ "quoi": "rate", "moi": moi }), Fait::Contact(c) => { use crate::paf::physique::Surface::*; serde_json::json!({ "quoi": match c.surface { Sol => "sol", Verre => "mur", Grillage | Poteau => "grillage", Filet | Bande => "filet", Sortie => "sortie" }, "force": c.force }) }, Fait::Pas { moi, force } => serde_json::json!({ "quoi": "pas", "moi": moi, "force": force }), Fait::Let => serde_json::json!({ "quoi": "let" }), Fait::Point { moi, jeu, dit } => serde_json::json!({ "quoi": "point", "moi": moi, "jeu": jeu, "dit": dit }), Fait::Fin { gagne, points } => serde_json::json!({ "quoi": "fin", "gagne": gagne, "points": points }) }).collect(); serde_json::Value::from(l).to_string()
    }
    /// points et jeux (moi, l'autre), qui sert, échange en cours, balle tenue (0 : non, 1 : moi, 2 : l'autre), repère visible, phase (0 service, 1 jeu, 2 point fini), balle pour moi, distance de la balle, place du repère (x, z) par rapport à moi
    pub fn tableau(&self) -> Vec<f64> { let Some(m) = &self.partie.m else { return vec![]; }; let (p, b, r) = (m.joueurs[0].p, m.balle.p, &m.repere); vec![m.points[0] as f64, m.points[1] as f64, m.jeux[0] as f64, m.jeux[1] as f64, m.sert as f64, m.echange as f64, m.balle.tient.map_or(0., |i| i as f64 + 1.), r.vu as u8 as f64, m.phase as u8 as f64, (m.balle.dernier == 1) as u8 as f64, (b[0] - p[0]).hypot(b[2] - p[2]), r.p[0] - p[0], r.p[2] - p[2]] }
    pub fn camp(&self, i: usize) -> &'static str { self.partie.joueurs[i].camp }
    /// portrait carré d'un joueur (rouge, vert, bleu, alpha) : dessiné tout de suite, lu quand la carte graphique a fini
    pub fn portrait(&mut self, i: usize, cote: u32) -> Result<impl Future<Output = Result<Vec<u8>, String>> + use<>, String> { let e = self.partie.portrait(i); let x = &mut self.ecran; x.moteur.dessiner(&x.app, &x.file, &self.scene, &e, (cote, cote), Etape::Scene, None); let l = x.moteur.relire(&x.app, &x.file, Etape::Scene)?; Ok(async move { Ok(crate::rendu::brut(&l.await?)) }) }
    /// la galerie : l'animal à montrer (rangs dans `Partie::catalogue`)
    pub fn exposer(&mut self, espece: usize, camp: usize, visiere: bool) { self.vitrine = Some(self.partie.vitrine(espece, camp, visiere)); }
    /// avance et dessine l'animal exposé ; `fond` : une couleur unie, ou le bord de mer
    pub fn montrer(&mut self, dt: f64, geste: usize, vue: vitrine::Vue, fond: vitrine::Fond) -> bool { let (l, h) = self.ecran.taille(); let aspect = l as f64 / h as f64; if matches!(fond, vitrine::Fond::Terrain) { self.partie.avancer(dt, touches(0), aspect); } let Some(v) = &mut self.vitrine else { return false; }; v.avancer(dt.min(0.05), geste, &vue, &mut || 0.5); let e = self.partie.montrer(v, &vue, aspect, &fond, self.scene.d.soleils[0].vers); self.ecran.dessiner(&self.scene, &e) }
    /// hauteur du saut en cours : l'ombre au sol la suit
    pub fn saut(&self) -> f64 { self.vitrine.as_ref().map_or(0., |v| v.saut()) }
    /// une photo détourée de l'animal exposé, tel qu'il est, à la taille voulue (rouge, vert, bleu déjà multipliés par alpha)
    pub fn photo(&mut self, vue: vitrine::Vue, (l, h): (u32, u32), lumiere: [[f32; 3]; 4]) -> Result<impl Future<Output = Result<Vec<u8>, String>> + use<>, String> { let v = self.vitrine.as_ref().ok_or("personne en vitrine")?; let e = self.partie.montrer(v, &vue, l as f64 / h as f64, &vitrine::Fond::Vide(lumiere), self.scene.d.soleils[0].vers); let x = &mut self.ecran; x.moteur.dessiner(&x.app, &x.file, &self.scene, &e, (l, h), Etape::Finale, None); let bleu = matches!(x.reglage.format, wgpu::TextureFormat::Bgra8Unorm); let l = x.moteur.relire(&x.app, &x.file, Etape::Finale)?; Ok(async move { let mut r = l.await?; if bleu { for p in r.chunks_mut(4) { p.swap(0, 2); } } Ok(r) }) }
    /// l'image finie, relue dans la carte graphique (rouge, vert, bleu, alpha) : pour les vérifications
    pub async fn pixels(&mut self) -> Result<Vec<u8>, String> {
        let mut e = self.partie.etat.clone(); (e.ombre, e.reflet) = (true, true); let x = &mut self.ecran; let garde = x.app.push_error_scope(wgpu::ErrorFilter::Validation); x.moteur.dessiner(&x.app, &x.file, &self.scene, &e, x.taille(), Etape::Finale, None); let l = x.moteur.relire(&x.app, &x.file, Etape::Finale)?; if let Some(e) = garde.pop().await { return Err(dit(e)); }
        let mut r = l.await?; if matches!(x.reglage.format, wgpu::TextureFormat::Bgra8Unorm) { for p in r.chunks_mut(4) { p.swap(0, 2); } } Ok(r)
    }
}
