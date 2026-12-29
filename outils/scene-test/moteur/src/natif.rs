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
pub struct Prise { i: wgpu::Instance, j: Jeu }
fn ouvrir(s: *mut c_void, l: u32, h: u32, fichier: &[u8]) -> Result<Prise, String> { let mut r = wgpu::InstanceDescriptor::new_without_display_handle(); r.flags |= wgpu::InstanceFlags::STRICT_WEBGPU_COMPLIANCE; // sans cela, wgpu essaie à l'ouverture une fonction de Metal que le simulateur d'iPhone punit en fermant l'application ; Paf ne s'en sert pas
    let i = wgpu::Instance::new(r); let f = surface(&i, s)?; let mut j = pollster::block_on(Jeu::ouvrir(&i, f, (l, h), fichier, hasard()))?; j.avancer(0., 0); j.dessiner(); let p = j.perdue(); if p.is_empty() { Ok(Prise { i, j }) } else { Err(p) } }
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
    paf_reduire(p, k: f32) { p.j.ecran.reduire(k); }
    /// « directe », « MetalFX » ou « lissage »
    paf_moyen(p) -> *mut c_char { texte(p.j.ecran.moyen().into()) }
    paf_choisir(p) { p.j.partie.choisir(); }
    paf_commencer(p, niveau: u32) { p.j.partie.commencer(niveau.min(2) as usize); }
    paf_frapper(p, lob: bool, t: u8) { p.j.frapper(lob, t); }
    paf_avancer(p, dt: f64, t: u8) { p.j.avancer(dt, t); }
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
