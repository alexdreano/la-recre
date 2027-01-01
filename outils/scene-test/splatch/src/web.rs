//! Splatch dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Partie, |f, g, l, a| crate::ouvrir(f, g, l));
#[wasm_bindgen]
impl Jeu {
    pub fn commencer(&mut self) { self.0.regles.commencer(); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    pub fn charger(&mut self, i: usize) { self.0.regles.charger(i); }
    pub fn suivant(&mut self) -> u32 { self.0.regles.suivant() }
    pub fn choisir(&mut self, i: i32) { self.0.regles.choisir(i); }
    pub fn viser(&mut self, x: f64, y: f64) { self.0.regles.viser(x, y); }
    pub fn tourner(&mut self, v: f64) { self.0.regles.tourner(v); }
    pub fn toucher(&mut self, id: i32, x: f64, y: f64, seul: bool) { self.0.regles.toucher(id, x, y, seul); }
    pub fn glisser(&mut self, id: i32, x: f64, y: f64) { self.0.regles.glisser(id, x, y); }
    pub fn lacher(&mut self, id: i32) { self.0.regles.lacher(id); }
    pub fn perdu(&mut self) { self.0.regles.perdu(); }
    /// `c` négatif : la couleur prise
    pub fn lancer(&mut self, x: f64, y: f64, c: i32) { self.0.regles.lancer(x, y, usize::try_from(c).ok()); }
    pub fn robot(&mut self) -> bool { self.0.regles.robot() }
    /// l'image suivante est celle de la photo souvenir, ou de nouveau celle du jeu
    pub fn souvenir(&mut self, oui: bool) { self.0.regles.souvenir = oui; }
    /// pour les essais
    pub fn sim(&mut self, s: f64, cadence: f64) { let (l, h) = self.0.toile.taille(); self.0.regles.sim(s, cadence, l as f64 / h as f64); if self.0.regles.ombres() { self.0.toile.refaire_ombres(); } }
    pub fn eveiller(&mut self, i: usize) { let r = &mut self.0.regles; if let Some(p) = r.els().get(i).map(|e| e.centre) { r.eveiller(i, p); } }
    pub fn regarder(&mut self, a: f64) { let r = &mut self.0.regles; r.vue.a = a; r.placer(); }
    pub fn objets(&self) -> String { format!("[{}]", self.0.regles.els().iter().map(|e| format!("{{\"type\":\"{}\",\"eveille\":{},\"part\":{:.3},\"angle\":{:.3}}}", e.sorte, e.eveille, e.fait as f64 / e.total.max(1) as f64, e.angle)).collect::<Vec<_>>().join(",")) }
}
