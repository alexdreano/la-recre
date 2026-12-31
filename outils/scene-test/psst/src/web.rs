//! Psst dans une page. Toutes les places sont en pixels de la page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Partie, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    /// le carnet gardé par le navigateur, une fois, au départ
    pub fn carnet(&mut self, texte: &str) { self.0.regles.reprendre_carnet(texte); }
    pub fn commencer(&mut self, neuve: bool) { self.0.regles.commencer(neuve); } pub fn encore(&mut self) { self.0.regles.encore(); }
    pub fn pause(&mut self, oui: bool) { if oui { self.0.regles.pause(); } else { self.0.regles.reprendre(); } }
    pub fn fenetre(&mut self, l: f64, h: f64) { self.0.regles.fenetre(l, h); } pub fn densite(&mut self, d: f64) { self.0.regles.c.g.dens = d; }
    /// le bouton du son, les flèches de gauche et de droite, l'ampoule : x et y de chacun
    pub fn reperes(&mut self, l: &[f64]) { for (r, p) in self.0.regles.c.reperes.iter_mut().zip(l.chunks_exact(2)) { *r = (p[0], p[1]); } }
    pub fn muet(&mut self, oui: bool) { self.0.regles.taire(oui); }
    pub fn appuyer(&mut self, x: f64, y: f64) { self.0.regles.appuyer(x, y); } pub fn glisser(&mut self, x: f64, y: f64, dx: f64, dy: f64, survole: bool) { self.0.regles.glisser(x, y, dx, dy, survole); } pub fn relever(&mut self, annule: bool, reste: bool) { self.0.regles.relever(annule, reste); }
    /// l'ampoule quitte son bouton, sous le doigt
    pub fn ampoule(&mut self, x: f64, y: f64) { self.0.regles.sortir(regles::mot("ampoule"), x, y); }
    /// 0 gauche, 1 droite, 2 haut, 3 bas, 4 Espace, 5 Entrée, 6 Tab
    pub fn touche(&mut self, k: usize, maj: bool) { use Fleche::*; let p = &mut self.0.regles; if matches!(p.c.phase, Phase::Jeu | Phase::Entree) { p.fleche([Gauche, Droite, Haut, Bas, Espace, Entree, Tab][k.min(6)], maj); } else if k == 4 { p.presser(); } }
    /// Échap, un objet en main : le repose
    pub fn lacher(&mut self) { self.0.regles.lacher(true); }
    pub fn indice(&mut self) { self.0.regles.indice(); } pub fn refaire(&mut self) { self.0.regles.refaire(); } pub fn penche(&mut self, d: i32) { self.0.regles.jouer(regles::penche(d)); }
    /* pour les essais */
    pub fn robot(&mut self, cadence: f64) { self.0.regles.robot(cadence); } pub fn presse(&mut self, oui: bool) { self.0.regles.presse = oui; } pub fn gagner(&mut self) { self.0.regles.gagner(); } pub fn graine(&mut self, g: u32) { self.0.regles.semer(g); }
    fn rang(nom: &str) -> Option<usize> { regles::NOMS.iter().position(|n| *n == nom) }
    /// toujours cette énigme ; un nom inconnu : au hasard
    pub fn forcer(&mut self, nom: &str) { self.0.regles.force = Self::rang(nom); } pub fn charger(&mut self, nom: &str) { if let Some(i) = Self::rang(nom) { self.0.regles.essayer(i); } } pub fn coffre(&mut self, n: usize) { self.0.regles.montrer_coffre(n, true); }
    /// le bon geste du moment : verbe, objet, où (ou combien)
    pub fn conseil(&self) -> String { let p = &self.0.regles; if p.v.is_none() { return String::new(); } p.c.e.conseil().map_or(String::new(), |c| format!("{c:?}")) }
    /// où sont les prises, à l'écran : nom, x, y
    pub fn prises(&mut self) -> String { let l = self.0.regles.ou_sont_elles(); serde_json::to_string(&l).unwrap_or_default() }
}
