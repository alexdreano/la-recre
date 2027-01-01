//! Pfiou dans une page.
use crate::{regles::*, *}; use vivant::Regles; use wasm_bindgen::prelude::*;
vivant::page!(Voyage, |f, g, l, a| crate::ouvrir(f, g, l, a));
fn sens(d: i32) -> Option<usize> { (0..4).contains(&d).then_some(d as usize) }
#[wasm_bindgen]
impl Jeu {
    /// `garde` : la partie à reprendre, ses cadeaux en paires [nom, nombre], ou rien
    pub fn accueil(&mut self, garde: &str, graine: f64, animal: &str, total: i32) { self.0.regles.accueil(lire(garde), graine as u64, nom_de(&ANIMAUX, animal).unwrap_or("renard"), total); }
    pub fn commencer(&mut self, total: i32) { self.0.regles.commencer(total); }
    pub fn nouvelle(&mut self, graine: f64, animal: &str, total: i32) { self.0.regles.lancer(Partie::nouvelle(graine as u64, nom_de(&ANIMAUX, animal).unwrap_or("renard"), total)); }
    pub fn reprendre(&mut self, garde: &str) -> bool { let r = lire(garde); let oui = r.is_some(); if let Some(r) = r { self.0.regles.lancer(Partie::reprise(r)); } oui }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    /// 0 haut, 1 droite, 2 bas, 3 gauche ; autre chose : attendre
    pub fn touche(&mut self, d: i32, repete: bool) { self.0.regles.touche(sens(d), repete); }
    pub fn agir(&mut self, d: i32) { self.0.regles.agir(sens(d)); }
    pub fn aller(&mut self, i: usize) { self.0.regles.aller(i); }
    /// un point de l'écran, de 0 à 1 depuis le coin en haut à gauche
    pub fn survoler(&mut self, x: f64, y: f64) { self.0.regles.survoler(Some([x, y])); }
    pub fn partir(&mut self) { self.0.regles.survoler(None); }
    pub fn toucher(&mut self, x: f64, y: f64, souris: bool) { self.0.regles.toucher(x, y, souris); }
    pub fn proposer(&mut self, k: &str) { if let Some(k) = nom_de(&["coffre", "hibou", "sortie", "lune"], k) { self.0.regles.proposer(k); } }
    pub fn choisir(&mut self, i: usize) { self.0.regles.choisir(i); }
    pub fn refuser(&mut self) { self.0.regles.refuser(); }
    pub fn partie(&self) -> String { self.0.regles.partie() }
    pub fn garde(&self) -> String { self.0.regles.garde() }
    /// les cases touchées au prochain pas : [case, danger], en JSON
    pub fn menaces(&self) -> String { serde_json::to_string(&self.0.regles.menaces().into_iter().enumerate().filter(|m| m.1.is_some()).collect::<Vec<_>>()).unwrap_or_default() }
    /// joue tout seul, avec une adresse de 0 à 1 ; moins de 0 : non
    pub fn robot(&mut self, adresse: f64) { self.0.regles.robot = (adresse >= 0.).then_some(adresse); }
    /// ce qu'il faut avoir allumé en tout : [cadeaux connus, flamme de départ, palier d'avant, palier suivant ou 0], en JSON
    pub fn acquis(total: i32) -> String { let (c, f) = regles::acquis(total); let n = PALIERS.iter().filter(|p| total >= **p).count(); serde_json::json!([c, f, if n > 0 { PALIERS[n - 1] } else { 0 }, PALIERS.get(n).copied().unwrap_or(0)]).to_string() }
}
