//! Froufrou dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Salon, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    pub fn reprendre(&mut self, sauve: &str) { self.0.regles.reprendre(sauve, (js_sys::Math::random() * 4e9) as u32); }
    /// thèmes, articles, coiffures : ce que la page affiche
    pub fn catalogue(&self) -> String { regles::CATALOGUE.into() }
    pub fn etat(&self) -> String { self.0.regles.etat() } pub fn son(&mut self, n: u32) { self.0.regles.partie.s.son = n; }
    /// le décor qui vient d'être joint
    pub fn installer(&mut self, nom: &str) { self.0.regles.installer(nom); }
    /// les habits à aller chercher, séparés par des espaces
    pub fn manque(&self) -> String { self.0.regles.manque().join(" ") } pub fn donner(&mut self, nom: &str, o: Vec<u8>) -> Result<(), JsError> { self.0.regles.donner(nom, &o).map_err(non) }
    pub fn accueillir(&mut self) { self.0.regles.accueillir(); } pub fn personnage(&mut self, m: &str) -> bool { self.0.regles.personnage(m) }
    /// les cartes de la roue et celle qui gagne
    pub fn niveau(&mut self, suivant: bool) -> String { self.0.regles.niveau(suivant) } pub fn attendre(&mut self) { self.0.regles.attendre(); }
    pub fn atelier(&mut self) { self.0.regles.atelier(); } pub fn rayon(&mut self, k: &str) { self.0.regles.rayon(k); }
    pub fn finir(&mut self) -> String { self.0.regles.finir() } pub fn ranger(&mut self, photo: &str) { self.0.regles.ranger(serde_json::from_str(photo).unwrap_or_default()); } pub fn nommer(&mut self, nom: &str) { self.0.regles.nommer(nom); }
    pub fn porter(&mut self, cat: &str, id: &str) { self.0.regles.porter(cat, id); } pub fn oter(&mut self, cat: &str) { self.0.regles.oter(cat); }
    /// `quoi` : c1, c2 ou pat
    pub fn teindre(&mut self, cat: &str, quoi: &str, v: &str) { self.0.regles.teindre(cat, quoi, v); }
    /// un trait du personnage, en JSON ; `leger` : la suite du même geste
    pub fn changer(&mut self, k: &str, v: &str, leger: bool) { self.0.regles.changer(k, serde_json::from_str(v).unwrap_or_default(), leger); }
    pub fn annuler(&mut self) -> bool { self.0.regles.annuler() } pub fn surprendre(&mut self) { self.0.regles.surprendre(); } pub fn robot(&mut self, adresse: f64) { self.0.regles.robot(adresse); }
    pub fn fenetre(&mut self, l: f64, h: f64) { self.0.regles.vue.l = l; self.0.regles.vue.h = h; } pub fn placer(&mut self, cote: f64, bas: f64, large: f64, pres: f64) { self.0.regles.placer(cote, bas, large, pres); } pub fn aussitot(&mut self) { self.0.regles.vue.sauter(); }
    pub fn saisir(&mut self) { self.0.regles.vue.saisir(); } pub fn lacher(&mut self) { self.0.regles.vue.lacher(); } pub fn glisser(&mut self, dx: f64, dy: f64) { self.0.regles.glisser(dx, dy); }
    pub fn regarder(&mut self, x: f64, y: f64) { self.0.regles.regarder(x, y); } pub fn tourner(&mut self, s: f64) { self.0.regles.tourner(s); } pub fn approcher(&mut self, s: f64) { self.0.regles.vue.approcher(s); } pub fn entiere(&mut self) { self.0.regles.entiere(); }
    pub fn photographier(&mut self, oui: bool) { self.0.regles.photographier(oui); self.0.toile.refaire_ombres(); } pub fn essayer(&mut self, v: &str) { self.0.regles.essayer(&serde_json::from_str(v).unwrap_or_default()); }
}
