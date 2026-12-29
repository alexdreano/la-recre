//! Paf sur un téléphone, pour l'application : des fonctions C, appelées par Swift (iOS) ou par Kotlin (Android, en bas). L'application fournit la surface où dessiner, une horloge et les touches ; la page HTML reste au-dessus, transparente. Voir `jeu.rs`.
//! Un seul fil d'exécution appelle tout, sauf mention contraire. Un texte rendu se libère avec `paf_oublier`.
use crate::jeu::Jeu; use std::{ffi::{CString, c_char, c_void}, ptr};
/// un hasard simple, semé par l'heure
fn hasard() -> impl FnMut() -> f64 { let mut g = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(1, |d| d.as_nanos() as u64) | 1; move || { g ^= g << 13; g ^= g >> 7; g ^= g << 17; (g >> 11) as f64 / (1u64 << 53) as f64 } }
fn texte(s: String) -> *mut c_char { CString::new(s.replace('\0', "")).unwrap_or_default().into_raw() }
fn surface(i: &wgpu::Instance, s: *mut c_void) -> Result<wgpu::Surface<'static>, String> {
    // SAFETY : l'application garde la couche ou la fenêtre en vie tant que le jeu est ouvert
    #[cfg(target_vendor = "apple")] return unsafe { i.create_surface_unsafe(wgpu::SurfaceTargetUnsafe::CoreAnimationLayer(s)) }.map_err(|e| e.to_string());
    #[cfg(target_os = "android")] { use wgpu::rwh::*; let f = RawWindowHandle::AndroidNdk(AndroidNdkWindowHandle::new(ptr::NonNull::new(s).ok_or("fenêtre absente")?)); return unsafe { i.create_surface_unsafe(wgpu::SurfaceTargetUnsafe::RawHandle { raw_display_handle: Some(RawDisplayHandle::Android(AndroidDisplayHandle::new())), raw_window_handle: f }) }.map_err(|e| e.to_string()); }
    #[cfg(not(any(target_vendor = "apple", target_os = "android")))] { let _ = (i, s); Err("pas de surface sur cette plateforme".into()) }
}
/// Finesse qui s'adapte : si les images arrivent en retard, on les calcule plus petites puis on les agrandit ; on remonte une fois si tout va bien longtemps. La page, elle, garde sa propre horloge et n'en saurait rien
struct Rythme { v: Vec<f64>, cran: usize, passe: u32, calme: f64, montees: u32, a_la_main: bool, images: u32, duree: f64 }
const CRANS: [f32; 4] = [1., 0.84, 0.71, 0.6];
impl Rythme {
    fn neuf() -> Self { Rythme { v: vec![], cran: 0, passe: 30, calme: 0., montees: 0, a_la_main: false, images: 0, duree: 0. } }
    /// durée de la dernière image ; rend la finesse à prendre si elle change
    fn image(&mut self, dt: f64) -> Option<f32> {
        if dt <= 0. || dt > 0.25 { self.v.clear(); self.passe = 10; return None; } self.images += 1; self.duree += dt; if self.a_la_main { return None; } if self.passe > 0 { self.passe -= 1; return None; }
        self.v.push(dt); if self.v.len() < 40 { return None; } self.v.sort_by(f64::total_cmp); let m = self.v[20]; self.v.clear(); let avant = self.cran;
        if m > 1. / 50. { self.calme = 0.; self.cran = (self.cran + 1).min(CRANS.len() - 1); } else if m < 1. / 57. { self.calme += m * 40.; if self.calme > 25. && self.cran > 0 && self.montees < 2 { self.calme = 0.; self.montees += 1; self.cran -= 1; } }
        (self.cran != avant).then(|| { self.passe = 12; CRANS[self.cran] })
    }
}
#[cfg(test)] mod essais { use super::*;
    #[test] fn s_adapte() { let mut r = Rythme::neuf(); let mut k = 1.; for _ in 0..400 { if let Some(n) = r.image(1. / 30.) { k = n; } } assert_eq!(k, 0.6); for _ in 0..60 * 30 { if let Some(n) = r.image(1. / 60.) { k = n; } } assert_eq!(k, 0.71); let mut r = Rythme::neuf(); for _ in 0..4000 { assert!(r.image(1. / 60.).is_none()); } }
}
pub struct Prise { i: wgpu::Instance, j: Jeu, r: Rythme }
fn ouvrir(s: *mut c_void, l: u32, h: u32, fichier: &[u8]) -> Result<Prise, String> { let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let f = surface(&i, s)?; let mut j = pollster::block_on(Jeu::ouvrir(&i, f, (l, h), fichier, hasard()))?; j.avancer(0., 0); j.dessiner(); let p = j.perdue(); if p.is_empty() { Ok(Prise { i, j, r: Rythme::neuf() }) } else { Err(p) } }
/// un arrêt brutal du moteur devient une explication, tant que l'application est construite avec `panic = "unwind"` : la page garde alors le JavaScript au lieu de se fermer
fn sans_casse<T>(f: impl FnOnce() -> Result<T, String>) -> Result<T, String> { std::panic::catch_unwind(std::panic::AssertUnwindSafe(f)).unwrap_or_else(|e| Err(e.downcast_ref::<String>().cloned().or_else(|| e.downcast_ref::<&str>().map(|s| s.to_string())).unwrap_or_else(|| "arrêt du moteur".into()))) }

/// `couche` : CAMetalLayer (iOS) ou ANativeWindow (Android). Rend null et explique dans `erreur` si le téléphone n'y arrive pas
/// # Safety
/// `fichier` désigne `n` octets lisibles ; `couche` vit plus longtemps que le jeu
#[unsafe(no_mangle)] pub unsafe extern "C" fn paf_ouvrir(couche: *mut c_void, l: u32, h: u32, fichier: *const u8, n: usize, erreur: *mut *mut c_char) -> *mut Prise { let o = unsafe { std::slice::from_raw_parts(fichier, n) }; match sans_casse(|| ouvrir(couche, l, h, o)) { Ok(p) => Box::into_raw(Box::new(p)), Err(e) => { if !erreur.is_null() { unsafe { *erreur = texte(e) }; } ptr::null_mut() } } }
macro_rules! prise { ($($(#[$d:meta])* $nom:ident($p:ident $(, $a:ident: $t:ty)*) $(-> $r:ty)? $corps:block)*) => { $($(#[$d])*
/// # Safety
/// `p` vient de `paf_ouvrir` et n'est pas fermé
#[unsafe(no_mangle)] pub unsafe extern "C" fn $nom(p: *mut Prise $(, $a: $t)*) $(-> $r)? { let $p = unsafe { &mut *p }; $corps })* } }
prise! {
    paf_tailler(p, l: u32, h: u32) { p.j.ecran.tailler(l, h); }
    /// l'application est revenue au premier plan avec une nouvelle surface ; faux si elle est refusée
    paf_surface(p, couche: *mut c_void) -> bool { surface(&p.i, couche).map(|s| p.j.ecran.changer(s)).is_ok() }
    /// image calculée à cette part de sa taille puis agrandie (MetalFX si possible) ; 1 : directement
    paf_reduire(p, k: f32) { p.r.a_la_main = true; p.j.ecran.permettre(true); p.j.ecran.reduire(k); }
    /// « images par seconde, finesse en % » depuis le début du match
    paf_cadence(p) -> *mut c_char { let r = &p.r; texte(format!("{:.0},{:.0}", if r.duree > 0. { r.images as f64 / r.duree } else { 0. }, CRANS[r.cran] * 100.)) }
    /// « directe », « MetalFX » ou « lissage »
    paf_moyen(p) -> *mut c_char { texte(p.j.ecran.moyen().into()) }
    /// d'où l'on regarde : 0 de loin, 1 de près, 2 derrière l'épaule
    paf_camera(p, n: u32) { p.j.partie.camera = n.min(2) as u8; }
    paf_choisir(p) { p.j.partie.choisir(); }
    paf_commencer(p, niveau: u32) { (p.r.images, p.r.duree) = (0, 0.); p.j.partie.commencer(niveau.min(2) as usize); }
    paf_frapper(p, lob: bool, t: u8) { p.j.frapper(lob, t); }
    paf_avancer(p, dt: f64, t: u8) { if let Some(k) = p.r.image(dt) { p.j.ecran.reduire(k); } p.j.avancer(dt, t); }
    paf_dessiner(p) -> bool { p.j.dessiner() }
    /// { faits, tableau, perdue }
    paf_dire(p) -> *mut c_char { let t: Vec<String> = p.j.tableau().iter().map(|v| if v.is_finite() { format!("{v:.3}") } else { "0".into() }).collect(); texte(format!("{{\"faits\":{},\"tableau\":[{}],\"perdue\":{}}}", p.j.faits(), t.join(","), serde_json::Value::from(p.j.perdue()))) }
    paf_carte(p) -> *mut c_char { texte(p.j.ecran.carte.clone()) }
    paf_camp(p, i: u32) -> *mut c_char { texte(p.j.camp(i.min(1) as usize).into()) }
    /// remplit `vers`, cote × cote × 4 octets ; faux en cas d'échec
    paf_portrait(p, i: u32, cote: u32, vers: *mut u8) -> bool { let Some(v) = p.j.portrait(i.min(1) as usize, cote).ok().and_then(|l| pollster::block_on(l).ok()) else { return false; }; unsafe { ptr::copy_nonoverlapping(v.as_ptr(), vers, v.len().min((cote * cote * 4) as usize)) }; true }
}
/// # Safety
/// `p` vient de `paf_ouvrir` ; ne plus s'en servir ensuite
#[unsafe(no_mangle)] pub unsafe extern "C" fn paf_fermer(p: *mut Prise) { if !p.is_null() { drop(unsafe { Box::from_raw(p) }); } }
/// # Safety
/// `s` vient d'une fonction de ce fichier
#[unsafe(no_mangle)] pub unsafe extern "C" fn paf_oublier(s: *mut c_char) { if !s.is_null() { drop(unsafe { CString::from_raw(s) }); } }
