//! Paf sur un téléphone, pour l'application : des fonctions C, appelées par Swift (iOS) ou par Kotlin (Android, en bas). L'application fournit la surface où dessiner, une horloge et les touches ; la page HTML reste au-dessus, transparente. Voir `jeu.rs`.
//! Un seul fil d'exécution appelle tout, sauf mention contraire. Un texte rendu se libère avec `paf_oublier`.
use crate::{jeu::Jeu, telephone::*}; use std::{ffi::{CString, c_char, c_void}, ptr};
pub struct Prise { i: wgpu::Instance, j: Jeu, r: Rythme }
fn ouvrir(s: *mut c_void, l: u32, h: u32, fichier: &[u8]) -> Result<Prise, String> { let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let f = surface(&i, s)?; let mut j = pollster::block_on(Jeu::ouvrir(&i, f, (l, h), fichier, hasard()))?; j.avancer(0., 0); j.dessiner(); let p = j.perdue(); if p.is_empty() { Ok(Prise { i, j, r: Rythme::neuf() }) } else { Err(p) } }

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
