//! Pop dans une page.
use crate::*; use wasm_bindgen::prelude::*;
#[wasm_bindgen] pub struct Jeu(vivant::Jeu<Partie>);
fn non(e: impl std::fmt::Display) -> JsError { JsError::new(&e.to_string()) }
#[wasm_bindgen]
impl Jeu {
    pub async fn ouvrir(toile: web_sys::HtmlCanvasElement, fichier: Vec<u8>) -> Result<Jeu, JsError> { let t = (toile.width(), toile.height()); let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let f = i.create_surface(wgpu::SurfaceTarget::Canvas(toile)).map_err(non)?; let p = crate::ouvrir(&fichier, (js_sys::Math::random() * 1e9) as u64).map_err(non)?; let s = p.scenes.1; let mut j = vivant::Jeu::ouvrir(&i, f, t, p).await.map_err(non)?; j.toile.ombres_vives = false; j.toile.preparer_dessus(&j.regles.m, s); Ok(Jeu(j)) }
    #[wasm_bindgen(getter)] pub fn perdue(&self) -> String { self.0.toile.perdue() }
    #[wasm_bindgen(getter)] pub fn carte(&self) -> String { self.0.toile.carte.clone() }
    pub fn tailler(&mut self, l: u32, h: u32) { self.0.toile.tailler(l, h); }
    /// `echelle` : part de la largeur où la scène se calcule ; `sobre` : un téléphone, sans les ombres des creux
    pub fn soigner(&mut self, echelle: f32, sobre: bool) { self.0.toile.echelle = echelle; self.0.toile.sobre = sobre; }
    pub fn avancer(&mut self, dt: f64, touches: u32) { self.0.avancer(dt, touches); if self.0.regles.ombres_changees() { self.0.toile.refaire_ombres(); } }
    pub fn dessiner(&mut self) -> bool { self.0.dessiner() }
    pub fn faits(&self) -> String { self.0.regles.faits() }
    pub fn tableau(&self) -> Vec<f64> { self.0.regles.tableau() }
    pub fn compte(&self) -> Vec<u32> { self.0.toile.compte.to_vec() }
    pub fn commencer(&mut self) { self.0.regles.commencer(); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    pub fn tirer(&mut self) { self.0.regles.tirer(); }
    pub fn echanger(&mut self) { self.0.regles.echanger(); }
    pub fn viser(&mut self, a: f64) { self.0.regles.viser(a); }
    pub fn viser_vers(&mut self, x: f64, y: f64) { self.0.regles.viser_vers(x, y); }
    /// le point du plan des bulles sous un point de l'image, de -1 à 1
    pub fn sous(&self, x: f64, y: f64) -> Vec<f64> { let (a, b) = self.0.regles.monde_sous(x, y); vec![a, b] }
    pub fn robot(&mut self, part: f64, rythme: f64) { self.0.regles.robot(part, rythme); }
    pub fn ciel(&mut self, n: usize) { self.0.regles.ciel(n); }
}
