//! Ce que tout jeu demande au téléphone, dans l'application : la surface où dessiner, une finesse qui s'adapte, des textes rendus en C. Chaque jeu écrit ensuite ses propres fonctions C, comme `natif.rs` pour Paf.
use std::{ffi::{CString, c_char, c_void}, ptr};
/// un hasard simple, semé par l'heure
pub fn hasard() -> impl FnMut() -> f64 { let mut g = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(1, |d| d.as_nanos() as u64) | 1; move || { g ^= g << 13; g ^= g >> 7; g ^= g << 17; (g >> 11) as f64 / (1u64 << 53) as f64 } }
pub fn texte(s: String) -> *mut c_char { CString::new(s.replace('\0', "")).unwrap_or_default().into_raw() }
pub fn surface(i: &wgpu::Instance, s: *mut c_void) -> Result<wgpu::Surface<'static>, String> {
    // SAFETY : l'application garde la couche ou la fenêtre en vie tant que le jeu est ouvert
    #[cfg(target_vendor = "apple")] return unsafe { i.create_surface_unsafe(wgpu::SurfaceTargetUnsafe::CoreAnimationLayer(s)) }.map_err(|e| e.to_string());
    #[cfg(target_os = "android")] { use wgpu::rwh::*; let f = RawWindowHandle::AndroidNdk(AndroidNdkWindowHandle::new(ptr::NonNull::new(s).ok_or("fenêtre absente")?)); return unsafe { i.create_surface_unsafe(wgpu::SurfaceTargetUnsafe::RawHandle { raw_display_handle: Some(RawDisplayHandle::Android(AndroidDisplayHandle::new())), raw_window_handle: f }) }.map_err(|e| e.to_string()); }
    #[cfg(not(any(target_vendor = "apple", target_os = "android")))] { let _ = (i, s); Err("pas de surface sur cette plateforme".into()) }
}
/// Finesse qui s'adapte : si les images arrivent en retard, on les calcule plus petites puis on les agrandit ; on remonte une fois si tout va bien longtemps. La page, elle, garde sa propre horloge et n'en saurait rien
pub struct Rythme { v: Vec<f64>, pub cran: usize, passe: u32, calme: f64, montees: u32, pub a_la_main: bool, pub images: u32, pub duree: f64 }
pub const CRANS: [f32; 4] = [1., 0.84, 0.71, 0.6];
impl Rythme {
    pub fn neuf() -> Self { Rythme { v: vec![], cran: 0, passe: 30, calme: 0., montees: 0, a_la_main: false, images: 0, duree: 0. } }
    /// durée de la dernière image ; rend la finesse à prendre si elle change
    pub fn image(&mut self, dt: f64) -> Option<f32> {
        if dt <= 0. || dt > 0.25 { self.v.clear(); self.passe = 10; return None; } self.images += 1; self.duree += dt; if self.a_la_main { return None; } if self.passe > 0 { self.passe -= 1; return None; }
        self.v.push(dt); if self.v.len() < 40 { return None; } self.v.sort_by(f64::total_cmp); let m = self.v[20]; self.v.clear(); let avant = self.cran;
        if m > 1. / 50. { self.calme = 0.; self.cran = (self.cran + 1).min(CRANS.len() - 1); } else if m < 1. / 57. { self.calme += m * 40.; if self.calme > 25. && self.cran > 0 && self.montees < 2 { self.calme = 0.; self.montees += 1; self.cran -= 1; } }
        (self.cran != avant).then(|| { self.passe = 12; CRANS[self.cran] })
    }
}
#[cfg(test)] mod essais { use super::*;
    #[test] fn s_adapte() { let mut r = Rythme::neuf(); let mut k = 1.; for _ in 0..400 { if let Some(n) = r.image(1. / 30.) { k = n; } } assert_eq!(k, 0.6); for _ in 0..60 * 30 { if let Some(n) = r.image(1. / 60.) { k = n; } } assert_eq!(k, 0.71); let mut r = Rythme::neuf(); for _ in 0..4000 { assert!(r.image(1. / 60.).is_none()); } }
}
/// un arrêt brutal du moteur devient une explication, tant que l'application est construite avec `panic = "unwind"` : la page garde alors le JavaScript au lieu de se fermer
pub fn sans_casse<T>(f: impl FnOnce() -> Result<T, String>) -> Result<T, String> { std::panic::catch_unwind(std::panic::AssertUnwindSafe(f)).unwrap_or_else(|e| Err(e.downcast_ref::<String>().cloned().or_else(|| e.downcast_ref::<&str>().map(|s| s.to_string())).unwrap_or_else(|| "arrêt du moteur".into()))) }
