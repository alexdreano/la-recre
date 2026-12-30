//! Le théâtre dans une page : `commun/rendu/theatre.js` s'en sert. Tout y est numéroté par la page ; rien n'attend de réponse.
use crate::{peintre::*, vie::*}; use scene_paf::{betes::bete::deballer, geo::V, scene::Finale}; use std::sync::{Arc, Mutex}; use wasm_bindgen::prelude::*;
fn non(e: impl std::fmt::Display) -> JsError { JsError::new(&e.to_string()) }
thread_local! { static PREVUS: std::cell::RefCell<String> = Default::default(); }
/// à appeler avant `ouvrir` : les programmes à traduire d'avance, un par ligne (voir `cles`)
#[wasm_bindgen] pub fn prevoir(l: String) { PREVUS.with(|p| *p.borrow_mut() = l); }
#[wasm_bindgen] pub struct Jeu { app: wgpu::Device, file: wgpu::Queue, surface: wgpu::Surface<'static>, reglage: wgpu::SurfaceConfiguration, p: Peintre, betes: Vec<Bete>, os: Vec<f32>, pris: usize, perdue: Arc<Mutex<String>>, carte: String }
/// les vues des lampes qui portent une ombre : leur nombre en 84, puis seize nombres chacune
fn lampes(c: &[f32]) -> Vec<[f32; 16]> { if c.len() < 85 { return vec![]; } (0..(c[84] as usize).min(4)).map(|k| c[85 + k * 16..101 + k * 16].try_into().unwrap()).collect() }
/// numéros réservés aux formes des animaux : deux par animal, à partir d'ici
const BETES: u32 = 1 << 20;
#[wasm_bindgen]
impl Jeu {
    /// `fichier` : la planche de feuilles, comprimée (voir main.rs)
    pub async fn ouvrir(toile: web_sys::HtmlCanvasElement, fichier: Vec<u8>) -> Result<Jeu, JsError> {
        let (l, h) = (toile.width(), toile.height()); let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let surface = i.create_surface(wgpu::SurfaceTarget::Canvas(toile)).map_err(non)?; let c = i.request_adapter(&wgpu::RequestAdapterOptions { compatible_surface: Some(&surface), power_preference: wgpu::PowerPreference::HighPerformance, ..Default::default() }).await.map_err(non)?;
        let (app, file) = c.request_device(&wgpu::DeviceDescriptor { required_limits: wgpu::Limits::default().or_worse_values_from(&c.limits()), ..Default::default() }).await.map_err(non)?; let mut reglage = surface.get_default_config(&c, l.max(1), h.max(1)).ok_or_else(|| non("surface refusée"))?; reglage.format = reglage.format.remove_srgb_suffix(); surface.configure(&app, &reglage);
        let perdue = Arc::new(Mutex::new(String::new())); { let p = perdue.clone(); app.set_device_lost_callback(move |_, m| *p.lock().unwrap() = if m.is_empty() { "sans explication".into() } else { m }); } let garde = app.push_error_scope(wgpu::ErrorFilter::Validation); let mut p = Peintre::nouveau(&app, &file, reglage.format); let v = miniz_oxide::inflate::decompress_to_vec(&fichier).map_err(|_| non("planche abîmée"))?; let cote = ((v.len() / 4) as f64).sqrt() as u32; let f = p.illustrer(&app, &file, 0, (cote, cote), &v, false, false); p.partager(&app, f, 0, 0); PREVUS.with(|l| p.prevoir(&app, &l.borrow())); if let Some(e) = garde.pop().await { return Err(non(e)); }
        let n = c.get_info(); Ok(Jeu { app, file, surface, reglage, p, betes: vec![], os: vec![], pris: 0, perdue, carte: format!("{} {} {:?}", n.name, n.driver, n.backend) })
    }
    #[wasm_bindgen(getter)] pub fn perdue(&self) -> String { self.perdue.lock().unwrap().clone() }
    #[wasm_bindgen(getter)] pub fn carte(&self) -> String { self.carte.clone() }
    pub fn tailler(&mut self, l: u32, h: u32) { let t = (l.max(1), h.max(1)); if (self.reglage.width, self.reglage.height) != t { (self.reglage.width, self.reglage.height) = t; self.surface.configure(&self.app, &self.reglage); } }
    /// `genre` : 0 sommets pleins, 1 feuilles, 2 points
    #[allow(clippy::too_many_arguments)] pub fn forme(&mut self, id: u32, genre: u8, sommets: &[u8], indices: &[u32], x: f32, y: f32, z: f32, rayon: f32) { self.p.former(&self.app, &self.file, id, [Genre::Plein, Genre::Carte, Genre::Point][genre as usize], sommets, indices, [x, y, z], rayon); }
    /* ── les programmes de Three.js, traduits (commun/rendu/glsl.js) ── */
    pub fn traduire(&self, texte: &str, sommets: bool) -> Result<String, JsError> { crate::traduction::traduire(texte, sommets).map_err(non) }
    #[allow(clippy::too_many_arguments)] pub fn programme(&mut self, nom: &str, vs: &str, fs: &str, trous: &str, attributs: &[u8], images: u32, exemplaires: bool) { self.p.programmer(&self.app, nom, vs, fs, trous, attributs, images, exemplaires); }
    #[allow(clippy::too_many_arguments)] pub fn matiere_libre(&mut self, id: u32, programme: &str, faces: u8, fondu: u32, ecrit: bool, teste: bool, decale: i32, reglages: &[f32], images: &[u32]) -> Result<(), JsError> { self.p.matiere_libre(&self.app, &self.file, id, Matiere { programme: programme.into(), faces, fondu, ecrit, teste, decale, v: [0.; 48], image: 0, cible: 0, tourne: false, net: false }, reglages, images).map_err(non) }
    #[allow(clippy::too_many_arguments)] pub fn forme_libre(&mut self, id: u32, pas: u16, grains: bool, sommets: &[u8], indices: &[u32], exemplaires: &[f32], x: f32, y: f32, z: f32, rayon: f32) { self.p.former_libre(&self.app, id, pas, grains, sommets, indices, exemplaires, [x, y, z], rayon); }
    pub fn exemplaires(&mut self, id: u32, l: &[f32]) { self.p.exemplaires(&self.app, id, l); }
    pub fn base() -> String { crate::peintre::base() }
    pub fn oublier(&mut self, id: u32) { self.p.oublier(id); }
    pub fn image(&mut self, id: usize, l: u32, h: u32, octets: &[u8], srgb: bool, repete: bool) -> usize { self.p.illustrer(&self.app, &self.file, id, (l, h), octets, srgb, repete) }
    pub fn effacer(&mut self, id: usize) { self.p.effacer(id); }
    /// ce que la lanterne éclaire et le plan du sol, lus par tous les programmes de Pfiou
    pub fn partager(&mut self, vu: usize, plan: usize) { self.p.partager(&self.app, 1, vu, plan); }
    #[allow(clippy::too_many_arguments)] pub fn matiere(&mut self, id: u32, programme: &str, faces: u8, fondu: u32, ecrit: bool, teste: bool, decale: i32, image: usize, v: &[f32]) -> Result<(), JsError> { let mut n = [0f32; 48]; n[..v.len().min(48)].copy_from_slice(&v[..v.len().min(48)]); self.p.matiere(&self.app, &self.file, id, Matiere { programme: programme.into(), faces, fondu, ecrit, teste, decale, v: n, image, cible: 0, tourne: false, net: false }).map_err(non) }
    pub fn jeter(&mut self, id: u32) { self.p.jeter(id); }
    /* ── les animaux sculptés ── */
    /// lit un animal ; rend son rang. Ses formes : 2^20 + 2 × rang (peau), puis + 1 (pelage)
    pub fn bete(&mut self, fichier: &[u8], graine: u32) -> Result<usize, JsError> { let m = deballer(fichier).map_err(non)?.into_iter().next().ok_or_else(|| non("animal absent"))?; let (s, peau, poils) = sommets(&m); let i = self.betes.len() as u32; for (k, t) in [peau, poils].iter().enumerate() { self.p.former(&self.app, &self.file, BETES + i * 2 + k as u32, Genre::Bete, &s, t, [0.; 3], 0.); } self.betes.push(Bete::nouvelle(&m, graine as u64)); Ok(i as usize) }
    /// réglages de sa matière : tête, bouche, yeux
    pub fn reglages(&self, i: usize) -> Vec<f32> { self.betes[i].reglages.clone() }
    pub fn couches(&mut self, i: usize, n: u32) { self.betes[i].couches = n; }
    /// d : vx, vz, saut, assis, plie, penche x z, torsion, mains (droite x y z, gauche x y z), vivacité, regard x y z, tête x y z, humeur (0 calme, joie, triste, effort, peur, sonné), joues, hanches, tassement, calme ; « pas un nombre » : non demandé. Rend les mains, la place de la tête et son orientation (trois colonnes), dans les mesures de la page
    pub fn animer(&mut self, i: usize, dt: f64, d: &[f64]) -> Vec<f64> { let v = |k: usize| if d[k].is_nan() { None } else { Some(V(d[k], d[k + 1], d[k + 2])) }; let n = |k: usize| (!d[k].is_nan()).then_some(d[k]); let z = |k: usize| n(k).unwrap_or(0.); let q = Demande { vx: z(0), vz: z(1), saut: z(2), assis: n(3), plie: z(4), penche: [z(5), z(6)], tw: z(7), mains: [v(8), v(11)], vite: z(14), regard: v(15), tete: v(18), humeur: [Humeur::Calme, Humeur::Joie, Humeur::Triste, Humeur::Effort, Humeur::Peur, Humeur::Sonne][(z(21) as usize).min(5)], joues: z(22), h: n(23), sq: n(24), calme: z(25) > 0.5 }; let b = &mut self.betes[i]; b.anime(dt, &q); let (t, r) = b.tete(); let [a, c] = b.tenues; vec![a.0, a.1, a.2, c.0, c.1, c.2, t.0, t.1, t.2, r.0.0, r.0.1, r.0.2, r.1.0, r.1.1, r.1.2, r.2.0, r.2.1, r.2.2] }
    /* ── une image ── */
    /// oublie les squelettes de l'image d'avant
    pub fn neuve(&mut self) { self.pris = 0; }
    fn place(&mut self) -> usize { let k = self.pris; self.pris += 1; if self.os.len() < self.pris * 1024 { self.os.resize(self.pris * 1024, 0.); } k }
    /// un squelette donné par la page (figurines) ; rend sa place
    pub fn squelette(&mut self, m: &[f32]) -> usize { let k = self.place(); self.os[k * 1024..k * 1024 + m.len().min(1024)].copy_from_slice(&m[..m.len().min(1024)]); k }
    /// le squelette d'un animal, à la place `m` ; rend sa place
    /// sa tête seule, dans le groupe `m` du jeu
    pub fn poser_tete(&mut self, i: usize, m: &[f32]) -> usize { let k = self.place(); let m: [f32; 16] = m.try_into().unwrap(); self.betes[i].matrices_tete(&m, &mut self.os[k * 1024..k * 1024 + 1024]); k }
    pub fn poser(&mut self, i: usize, m: &[f32]) -> usize { let k = self.place(); let m: [f32; 16] = m.try_into().unwrap(); self.betes[i].matrices(&m, &mut self.os[k * 1024..k * 1024 + 1024]); k }
    /// `c` : vue, projection, vue et projection de l'ombre (64 nombres), puis finale (net, vite, fond, flou, éclat, saturation, ombre × 3), exposition, creux (force, rayon), ombres à refaire, découpe. `lumiere` : suite de `Vue` (base.wgsl) à partir de l'œil. `plus` : réglages des jeux
    pub fn dessiner(&mut self, c: &[f32], lumiere: &[f32], plus: &[f32], objets: &[f32]) -> bool {
        use wgpu::CurrentSurfaceTexture as T; let m = |k: usize| -> [f32; 16] { c[k..k + 16].try_into().unwrap() }; let f = &c[64..]; let v = Vue { echelle: c.get(152).copied().unwrap_or(1.), vue: m(0), projection: m(16), oeil: [lumiere[0], lumiere[1], lumiere[2]], ombre: (m(32), m(48)), lumiere: lumiere.to_vec(), finale: Finale { net: f[0], vite: f[1], fond: f[2], flou: f[3], eclat: f[4], sat: f[5], ombre: [f[6], f[7], f[8]] }, expo: f[9], creux: (f[10], f[11]), astre: if f.len() > 87 { [f[85], f[86], f[87]] } else { [0.; 3] }, ombres: f[12] > 0.5, decoupe: f[13] > 0.5, vers: None, plat: false, garder: f[14] > 0.5, dernier: f[15] < 0.5, cadre: None, ciseaux: None, lampes: lampes(c), vide: [0., 0., 0., 0.] };
        let v = Vue { cadre: (c.len() > 80 && c[82] > 0.).then(|| [c[80], c[81], c[82], c[83]]), ..v }; if !v.dernier { self.p.peindre(&self.app, &self.file, (self.reglage.width, self.reglage.height), &v, objets, &self.os[..self.pris * 1024], plus, None); return true; } let t = match self.surface.get_current_texture() { T::Success(t) | T::Suboptimal(t) => t, _ => return false }; let e = t.texture.create_view(&Default::default()); self.p.peindre(&self.app, &self.file, (self.reglage.width, self.reglage.height), &v, objets, &self.os[..self.pris * 1024], plus, Some(&e)); self.file.present(t); true
    }
    pub fn toile(&mut self, id: usize, l: u32, h: u32, mips: bool, repete: usize) -> usize { self.p.toile(&self.app, id, l, h, mips, repete) }
    /// une image de nombres à virgule (demis : deux octets chacun)
    pub fn nombres(&mut self, id: usize, l: u32, h: u32, demis: &[u8], repete: usize) -> usize { self.p.nombres(&self.app, &self.file, id, (l, h), demis, repete) }
    #[allow(clippy::too_many_arguments)] pub fn coller_toile(&mut self, id: usize, l: u32, h: u32, s: web_sys::HtmlCanvasElement, retourner: bool, srgb: bool, repete: usize) -> usize { self.p.coller(&self.app, &self.file, id, (l, h), wgpu::ExternalImageSource::HTMLCanvasElement(s), retourner, srgb, repete) }
    #[allow(clippy::too_many_arguments)] pub fn coller_image(&mut self, id: usize, l: u32, h: u32, s: web_sys::HtmlImageElement, retourner: bool, srgb: bool, repete: usize) -> usize { self.p.coller(&self.app, &self.file, id, (l, h), wgpu::ExternalImageSource::HTMLImageElement(s), retourner, srgb, repete) }
    pub fn border(&mut self, id: usize, repete: usize) { self.p.border(id, repete); }
    /// montre une image sur la toile, telle quelle : la page la lit ensuite. quoi : voir `copier`
    pub fn montrer(&mut self, id: usize, quoi: usize) { use wgpu::CurrentSurfaceTexture as T; let t = match self.surface.get_current_texture() { T::Success(t) | T::Suboptimal(t) => t, _ => return }; self.p.montrer(&self.app, &self.file, id, quoi, &t.texture.create_view(&Default::default()), self.reglage.format); self.file.present(t); }
    /// comme `dessiner`, dans l'image `id` ; r : plat, garder, x, y, largeur, hauteur (0 : tout), puis la couleur de départ
    #[allow(clippy::too_many_arguments)] pub fn dessiner_vers(&mut self, id: usize, l: u32, h: u32, r: &[f32], c: &[f32], lumiere: &[f32], plus: &[f32], objets: &[f32]) { let m = |k: usize| -> [f32; 16] { c[k..k + 16].try_into().unwrap() }; let v = Vue { echelle: 1., vue: m(0), projection: m(16), oeil: [lumiere[0], lumiere[1], lumiere[2]], ombre: (m(32), m(48)), lumiere: lumiere.to_vec(), finale: Finale { net: 1e4, vite: 1., fond: 1., flou: 0., eclat: 0., sat: 1., ombre: [0.; 3] }, expo: 1., creux: (0., 0.), astre: [0.; 3], ombres: c[76] > 0.5, decoupe: false, vers: Some(id), plat: r[0] > 0.5, garder: r[1] > 0.5, dernier: true, cadre: (r[4] > 0.).then(|| [r[2], r[3], r[4], r[5]]), ciseaux: (r[12] > 0.).then(|| [r[10], r[11], r[12], r[13]]), lampes: lampes(c), vide: [r[6], r[7], r[8], r[9]] }; self.p.peindre(&self.app, &self.file, (l, h), &v, objets, &self.os[..self.pris * 1024], plus, None); }
    pub fn cles(&self) -> String { self.p.cles().join("\n") }
    /// dessins, triangles, programmes de la dernière image
    pub fn compte(&self) -> Vec<u32> { self.p.compte.to_vec() }
}
