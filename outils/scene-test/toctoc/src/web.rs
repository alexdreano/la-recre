//! Toc Toc dans une page.
use crate::{regles::*, *}; use wasm_bindgen::prelude::*;
vivant::page!(Partie, |f, g, l, a| crate::ouvrir(f, g, l, a));
fn ou(n: &str) -> Ou { Ou::de(n).unwrap_or(Ou::Pre) }
#[wasm_bindgen]
impl Jeu {
    pub fn accueil(&mut self, ile: &str) { self.0.regles.accueil(ou(ile)); }
    /// `garde` : la sauvegarde, vide pour une île neuve ; vrai si elle était bonne
    pub fn jouer(&mut self, ile: &str, garde: &str) -> bool { self.0.regles.jouer(ou(ile), garde) }
    pub fn recommencer(&mut self) { self.0.regles.recommencer(); } pub fn village(&mut self, ile: &str, n: usize) { self.0.regles.village(ou(ile), n); }
    /// combien d'habitants dans une sauvegarde ; −1 si elle est abîmée
    pub fn compter(&self, ile: &str, garde: &str) -> i32 { Ile::lire(garde, ou(ile)).map_or(-1, |i| i.gens.len() as i32) }
    /// 0 accueil, 1 jeu, 2 pause, 3 fête
    pub fn ecran(&mut self, n: usize) { self.0.regles.montrer_ecran([Ecran::Accueil, Ecran::Jeu, Ecran::Pause, Ecran::Fete][n.min(3)]); }
    pub fn fenetre(&mut self, l: f64, h: f64) { self.0.regles.fenetre(l, h); } pub fn regler(&mut self, h: usize, net: bool) { self.0.regles.regler(h, net); }
    /// `outil` : 0 poser, 1 gomme, 2 déplacer ; `teinte` : −1, couleurs mélangées
    pub fn prendre(&mut self, k: &str, outil: usize, teinte: i32) { self.0.regles.prendre(K::de(k).unwrap_or(K::Maison), [Outil::Poser, Outil::Gomme, Outil::Main][outil.min(2)], (teinte >= 0).then_some(teinte as u8)); }
    pub fn poser(&mut self, i: usize) -> bool { i < NN && self.0.regles.poser(i) } pub fn enlever(&mut self, i: usize) -> bool { i < NN && self.0.regles.enlever(i, false) } pub fn annuler(&mut self) { self.0.regles.annuler(); }
    pub fn appuyer(&mut self, id: i32, x: f64, y: f64, bouton: i32, maj: bool) { self.0.regles.appuyer(id, x, y, bouton, maj); } pub fn poser_doigt(&mut self, id: i32, x: f64, y: f64) { self.0.regles.poser_doigt(id, x, y); } pub fn doigts(&self) -> usize { self.0.regles.combien_de_doigts() }
    pub fn bouger(&mut self, id: i32, x: f64, y: f64, souris: bool, remue: bool) { self.0.regles.bouger(id, x, y, souris, remue); } pub fn lacher(&mut self, id: i32, annule: bool, souris: bool) { self.0.regles.lacher(id, annule, souris); } pub fn sortir(&mut self) { self.0.regles.sortir(); } pub fn molette(&mut self, dy: f64, pince: bool) { self.0.regles.molette(dy, pince); }
    pub fn placer(&mut self, a: f64, e: f64, d: f64, x: f64, z: f64) { self.0.regles.placer(a, e, d, x, z); } pub fn lire(&mut self, oui: bool) { self.0.regles.lecture = oui; }
    pub fn tourner(&mut self, a: f64) { self.0.regles.tourner(a); } pub fn souris(&mut self) { self.0.regles.clavier = false; } pub fn curseur(&mut self, dx: f64, dz: f64) { self.0.regles.curseur(dx, dz); } pub fn valider(&mut self) { self.0.regles.valider(); } pub fn effacer_ici(&mut self) -> bool { self.0.regles.effacer_ici() } pub fn porter_ici(&mut self) -> bool { self.0.regles.porter_ici() } pub fn relacher(&mut self) -> bool { self.0.regles.relacher() }
    pub fn ouvrir_porte(&mut self) -> bool { self.0.regles.ouvrir_porte() } pub fn voir(&mut self, nom: &str) { if let Some(a) = habitant(nom) { self.0.regles.voir(a); } } pub fn construire(&mut self) -> bool { self.0.regles.construire() }
    pub fn bulles(&self) -> String { self.0.regles.bulles() } pub fn carnet(&self) -> String { self.0.regles.carnet() } pub fn ecrire(&self) -> String { self.0.regles.ecrire() }
}
