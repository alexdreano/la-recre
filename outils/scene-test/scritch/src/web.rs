//! Scritch dans une page.
use crate::*; use js_sys::{Array, Uint8Array}; use std::sync::Arc; use wasm_bindgen::prelude::*;
vivant::page!(Partie, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    pub fn debuter(&mut self, coul: usize, support: usize, memoire: bool) { self.0.regles.debuter(coul, support, memoire); }
    pub fn fenetre(&mut self, l: f64, h: f64) { self.0.regles.fenetre(l, h); } pub fn densite(&mut self, r: f64) { self.0.regles.densite(r); }
    /// la réponse à « lire » : ses mesures en points, ses couleurs et sa matière, du bas vers le haut ; vide : rien n'est gardé
    pub fn dessin(&mut self, l: f64, h: f64, pl: u32, ph: u32, couleurs: Vec<u8>, matiere: Vec<u8>) { let n = (pl * ph * 4) as usize; self.0.regles.dessin((n > 0 && couleurs.len() == n && matiere.len() == n).then(|| Dessin { l, h, px: [pl, ph], couleurs: Arc::new(couleurs), matiere: Arc::new(matiere) })); }
    pub fn commencer(&mut self, support: usize) { self.0.regles.commencer(support); } pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); } pub fn changer(&mut self, support: usize) { self.0.regles.changer(support); }
    pub fn neuve(&mut self) { self.0.regles.neuve(); } pub fn annuler(&mut self) { self.0.regles.annuler(); } pub fn retablir(&mut self) { self.0.regles.retablir(); } pub fn montrer(&mut self, i: usize) { self.0.regles.montrer(i); } pub fn a_toi(&mut self) { self.0.regles.a_toi(); }
    /// 0 à 9 : les outils ; 10 : le doigt
    pub fn prendre(&mut self, i: usize, muet: bool) { if let Some(o) = OUTILS.get(i) { self.0.regles.prendre(*o, muet); } } pub fn colorier(&mut self, i: usize, muet: bool) { self.0.regles.colorier(i, muet); } pub fn epaisseur(&mut self, i: usize) { self.0.regles.epaisseur(i); } pub fn motif(&mut self, i: usize) { self.0.regles.motif(i); }
    pub fn rincer(&mut self) { self.0.regles.rincer(); } pub fn poisson(&mut self) { self.0.regles.poisson(); } pub fn tailler_crayon(&mut self) { self.0.regles.tailler(); } pub fn ranger(&mut self) { self.0.regles.ranger(); } pub fn proposer(&mut self) { self.0.regles.demander(); }
    /// `genre` : 0 souris, 1 doigt, 2 stylet ; `p` : sa pression, négative s'il n'en a pas
    pub fn appuyer(&mut self, id: i32, x: f64, y: f64, genre: u8, t: f64, p: f64) { self.0.regles.appuyer(id, x, y, genre, t, (p >= 0.).then_some(p)); } pub fn glisser(&mut self, id: i32, x: f64, y: f64, genre: u8, t: f64, p: f64) { self.0.regles.glisser(id, x, y, genre, t, (p >= 0.).then_some(p)); }
    pub fn lever(&mut self, id: i32, annule: bool) { self.0.regles.lever(id, annule); } pub fn sortir(&mut self) { self.0.regles.sortir(); } pub fn appui(&mut self, oui: bool) { self.0.regles.appui(oui); }
    pub fn photo(&mut self) -> bool { self.0.regles.photo() } pub fn vignette(&mut self) { self.0.regles.vignette(); } pub fn sauver(&mut self) { self.0.regles.sauver(); } pub fn en_lecture(&self) -> bool { self.0.regles.en_lecture() }
    /// peint ce qui attend, sans dessiner la table : pour une page cachée
    pub fn peindre(&mut self) { self.0.regles.peindre(&mut self.0.toile); }
    /// une image rendue par la carte graphique : [but (0 couleurs, 1 matière, 2 photo, 3 vignette, 4 support nu), support, largeur, hauteur, octets du bas vers le haut] ; rien s'il n'y en a pas
    pub fn prete(&mut self) -> Result<Option<Array>, JsError> { Ok(match self.0.regles.prete() { None => None, Some(r) => { let p = r.map_err(non)?; let a = Array::new(); for v in [p.but as u8 as f64, p.support as f64, p.px[0] as f64, p.px[1] as f64] { a.push(&v.into()); } a.push(&Uint8Array::from(&p.octets[..])); Some(a) } }) }
    /// un trait donné par une liste de points x, y, en unités de la feuille, avec l'outil en main
    pub fn trait_(&mut self, pts: Vec<f64>, v: f64) { self.0.regles.dicter(&pts, v); }
    /// négatif : s'arrête
    pub fn robot(&mut self, adresse: f64) { self.0.regles.robot = (adresse >= 0.).then(|| Robot::nouveau((js_sys::Math::random() * 1e9) as u64, adresse)); }
}
