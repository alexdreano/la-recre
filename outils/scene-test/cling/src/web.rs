//! Cling dans une page.
use crate::{niveaux::Lieu, pieces::{Fin, GENRES, Genre}, scene::Rect, *};
use vivant::Regles;
use wasm_bindgen::prelude::*;
vivant::page!(Partie, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    /// les niveaux : nom, lieu, objets donnés, nombre d'objets au plus court
    pub fn niveaux(&self) -> String { serde_json::Value::from(crate::niveaux::niveaux().iter().map(|n| serde_json::json!({ "nom": n.nom, "lieu": n.lieu.id(), "stock": n.stock.iter().map(|s| s.0.nom()).collect::<Vec<_>>(), "peu": n.peu })).collect::<Vec<_>>()).to_string() }
    /// les objets du bac libre, dans l'ordre de `tableau`
    pub fn objets(&self) -> String { serde_json::Value::from(GENRES.iter().map(|g| g.nom()).collect::<Vec<_>>()).to_string() }
    pub fn lieu(&self) -> String { let l: Lieu = self.0.regles.n.lieu; l.id().into() }
    pub fn accueil(&mut self) { self.0.regles.accueil(); }
    /// `guide` : montrer d'office le premier contour
    pub fn commencer(&mut self, i: usize, guide: bool) { self.0.regles.commencer(i, guide); }
    /// le même niveau, sans rien de posé
    pub fn recommencer(&mut self, guide: bool) { let r = &mut self.0.regles; r.recommencer(); if guide { r.conseiller(); } }
    /// le bac libre ; `garde` : ce qu'avait rendu `garder_bac`, ou rien
    pub fn bac(&mut self, garde: &str) { self.0.regles.bac(garde); }
    pub fn garder_bac(&self) -> String { self.0.regles.garder_bac() }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    /// 0 facile, 1 moyen, 2 difficile
    pub fn mode(&mut self, m: usize) { self.0.regles.mode = m.min(2); }
    pub fn essais(&mut self, n: u32) { self.0.regles.essais = n; }
    /// la couleur des billes de verre, de 0 à 4
    pub fn teinte(&mut self, i: usize) { self.0.regles.teinte(i); }
    /// lâcher la bille, en lâcher une autre au bac libre, ou revenir aux objets
    pub fn espace(&mut self) { self.0.regles.espace(); }
    pub fn lancer(&mut self) { self.0.regles.lancer(); }
    pub fn arreter(&mut self) { self.0.regles.arreter(false); }
    pub fn vider(&mut self) { self.0.regles.vider(); }
    pub fn annuler(&mut self) { self.0.regles.annuler(); }
    pub fn pouce(&mut self) { self.0.regles.pouce(); }
    pub fn autre_bille(&mut self) { self.0.regles.autre_bille(); }
    pub fn autre_lieu(&mut self) { self.0.regles.autre_lieu(); }

    /* La souris et le doigt, en points de la page */
    pub fn fenetre(&mut self, l: f64, h: f64) { let s = &mut self.0.regles.sc; let d = s.densite; s.ecran(l, h, d); }
    /// points de l'image par point de la page
    pub fn densite(&mut self, d: f64) { let s = &mut self.0.regles.sc; let [l, h] = s.fenetre; s.ecran(l, h, d); }
    /// la place libre pour le panneau ; `sec` : sans glisser
    pub fn viser(&mut self, x: f64, y: f64, l: f64, h: f64, sec: bool) { self.0.regles.viser(Rect { x, y, l: l.max(1.), h: h.max(1.) }, sec); }
    /// où est le plateau des objets
    pub fn plateau(&mut self, x: f64, y: f64, l: f64, h: f64) { self.0.regles.at.plateau = Rect { x, y, l, h }; }
    pub fn prendre(&mut self, doigt: i32, x: f64, y: f64, touch: bool) { self.0.regles.prendre(doigt, x, y, touch); }
    pub fn saisir(&mut self, objet: &str, doigt: i32, x: f64, y: f64, touch: bool) -> bool { Genre::de(objet).is_some_and(|k| self.0.regles.saisir(k, doigt, x, y, touch)) }
    pub fn pivoter(&mut self, doigt: i32, x: f64, y: f64) { self.0.regles.pivoter(doigt, x, y); }
    pub fn glisser(&mut self, doigt: i32, x: f64, y: f64, touch: bool) { self.0.regles.glisser(doigt, x, y, touch); }
    pub fn deposer(&mut self, doigt: i32, x: f64, y: f64, annule: bool) { self.0.regles.deposer(doigt, x, y, annule); }
    pub fn ajouter(&mut self, objet: &str) { if let Some(k) = Genre::de(objet) { self.0.regles.ajouter(k); } }
    pub fn sous(&self, x: f64, y: f64) -> bool { let r = &self.0.regles; r.actif() && r.sous(x, y, false).is_some() }
    pub fn retourner(&mut self, x: f64, y: f64) { let r = &mut self.0.regles; if r.actif() && let Some(id) = r.sous(x, y, false) { r.retourner(id); } }
    pub fn molette(&mut self, x: f64, y: f64, sens: f64, fin: bool) { self.0.regles.molette(x, y, sens, fin); }
    /// g et d tournent l'objet choisi, f le retourne, x l'enlève
    pub fn outil(&mut self, k: char, premier: bool) { self.0.regles.outil(k, premier); }
    pub fn touche(&mut self, code: &str, maj: bool, alt: bool, repete: bool) -> bool { self.0.regles.touche(code, maj, alt, repete) }
    /// les poignées et le coup de pouce : voir `Partie::contour`
    pub fn contour(&self) -> Vec<f64> { self.0.regles.contour() }
    /// les billes qui roulent, trois nombres chacune : matière dessous, bille, vitesse
    pub fn roulis(&self) -> Vec<f64> { self.0.regles.roulis() }

    /* Les essais */
    pub fn montage(&mut self, j: usize) { self.0.regles.montage(j); }
    pub fn robot(&mut self, j: f64) { self.0.regles.robot(j); }
    /// la caméra rejoint tout de suite sa place
    pub fn fixer(&mut self) { self.0.regles.sc.fixer(); }
    pub fn billes(&self) -> Vec<f64> { self.0.regles.billes() }
    pub fn temps(&self) -> f64 { self.0.regles.heure().0 }
    pub fn fin(&self) -> Option<String> { self.0.regles.heure().1.map(|f| match f { Fin::Gagne => "gagne", Fin::Perdu => "perdu" }.into()) }
}
