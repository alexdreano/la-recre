//! Ouste dans une page.
use crate::{aventure::Partie, jeu::Jeu as Aventure, tables, theatre::Mode}; use vivant::Regles; use wasm_bindgen::prelude::*;
vivant::page!(Aventure, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    /// les nombres du jeu : amis, pouvoirs, Ronchons, objets, étapes
    pub fn donnees(&self) -> String { tables::JSON.into() }
    pub fn accueil(&mut self, texte: Option<String>) { self.0.regles.accueil(texte.as_deref()); }
    /// `texte` : l'aventure gardée ; sinon une nouvelle
    pub fn commencer(&mut self, durete: usize, texte: Option<String>) { let p = texte.as_deref().and_then(Partie::lire).unwrap_or_else(|| Partie::neuve(durete.min(2))); self.0.regles.lancer(p, None); }
    /// « garde » : le même combat ; « monde » : retour au sentier
    pub fn recommencer(&mut self, quoi: &str) { self.0.regles.reprendre(quoi); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.f(|t| match (oui, t.mode) { (true, Mode::Joue) => t.mode = Mode::Pause, (false, Mode::Pause) => t.mode = Mode::Joue, _ => {} }); }
    /// la partie en cours, telle qu'on la garde
    pub fn garder(&self) -> String { self.0.regles.f(|t| t.p.json().to_string()) }
    /// la réponse à un écran
    pub fn repondre(&mut self, r: &str) { self.0.regles.f(|t| if t.menu { t.reponse = Some(r.into()); }); }
    pub fn touche(&mut self, code: &str) { self.0.regles.f(|t| t.touche(code)); }
    /// `quoi` : « lancer », « info », « g:guili », « r:1 », ou rien
    pub fn toucher(&mut self, quoi: &str, x: f64, y: f64) { self.0.regles.f(|t| t.toucher(quoi, x, y)); }
    pub fn fenetre(&mut self, l: f64, h: f64) { self.0.regles.f(|t| t.fenetre(l, h)); }
    /// x et y à l'écran, au-dessus d'un acteur
    pub fn tete(&self, a: usize, k: f64) -> Vec<f64> { self.0.regles.f(|t| t.ecran(t.sur_tete(a, k)).to_vec()) }
    pub fn plaintes(&self) -> Vec<f64> { self.0.regles.f(|t| t.plaintes_ou()) }
    /* ── Essais ── */
    /// un robot, adresse de 0 à 1 ; négatif : aucun
    pub fn robot(&mut self, k: f64) { self.0.regles.f(|t| t.auto = (k >= 0.).then_some(k)); }
    /// une partie au début de cette étape, avec ce qu'on aurait gagné
    pub fn partie(&mut self, pays: usize, etape: usize, durete: usize) -> String { self.0.regles.f(|t| t.toute_prete(pays, etape, durete).json().to_string()) }
    pub fn vue(&mut self, nom: &str, a: usize, b: usize) { let n: &'static str = Box::leak(nom.to_string().into_boxed_str()); self.0.regles.f(|t| t.vue(n, a, b)); }
    pub fn soleil(&mut self, v: f64) { self.0.regles.f(|t| { t.soleil = v; t.soleil_but = v; }); }
}
#[allow(unused_imports)] use Regles as _;
