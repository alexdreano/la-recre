//! Dodo dans une page.
use crate::*; use wasm_bindgen::prelude::*;
vivant::page!(Partie, |f, g, l, a| crate::ouvrir(f, g, l, a));
#[wasm_bindgen]
impl Jeu {
    /// l'album : le soir où l'on en est, combien de fois chacun est venu, les derniers venus
    pub fn souvenirs(&mut self, soir: usize, vus: &[u32], derniers: &[usize]) { self.0.regles.souvenirs(soir, vus, derniers); }
    pub fn imposer(&mut self, l: &[usize]) { self.0.regles.imposer(l); }
    /// `graine` négative : au hasard ; `meme` : la soirée qu'on attendait, ou qu'on recommence
    pub fn commencer(&mut self, graine: f64, meme: bool) { self.0.regles.commencer((graine >= 0.).then_some(graine), meme); }
    pub fn pause(&mut self, oui: bool) { self.0.regles.pause(oui); }
    pub fn fenetre(&mut self, l: f64, h: f64, bulle: f64) { self.0.regles.fenetre(l, h, bulle); }
    pub fn etagere(&mut self, l: &[f64]) { self.0.regles.etagere(l); }
    /// `bouton` : le rang de l'objet touché sur l'étagère, -1 ailleurs
    pub fn appuyer(&mut self, x: f64, y: f64, souris: bool, bouton: i32) { self.0.regles.appuyer(x, y, souris, usize::try_from(bouton).ok()); }
    pub fn glisser(&mut self, x: f64, y: f64, souris: bool) { self.0.regles.glisser(x, y, souris); }
    pub fn relever(&mut self, souris: bool) { self.0.regles.relever(souris); }
    /// 0 gauche, 1 droite, 2 haut, 3 bas, 4 espace, 5 lâcher
    pub fn clef(&mut self, c: usize, bas: bool, encore: bool) { self.0.regles.clef(c, bas, encore); }
    pub fn tetes(&mut self) -> Vec<f64> { self.0.regles.tetes() }
    /* pour les essais */
    pub fn soir(&mut self, n: usize, graine: f64, bebes: &[usize]) -> Vec<String> { self.0.regles.soir(n, graine, bebes) }
    pub fn etape(&mut self, nom: &str) -> i32 { self.0.regles.etape(nom).map_or(-1, |i| i as i32) }
    pub fn finir(&mut self) { self.0.regles.finir_vite(); }
    pub fn sim(&mut self, s: f64, robot: bool, h: f64) -> String { self.0.regles.sim(s, robot, h) }
    pub fn robot(&mut self, oui: bool) { self.0.regles.robot(oui); }
    pub fn etat(&self) -> String { self.0.regles.etat() }
    pub fn prendre(&mut self, o: &str) { self.0.regles.prendre(o); }
    pub fn lacher(&mut self) { self.0.regles.lacher(false); }
    pub fn faux(&mut self, b: usize, o: &str) { self.0.regles.faux(b, o); }
    pub fn betise(&mut self) { self.0.regles.betise(); }
    pub fn evader(&mut self, b: usize) { self.0.regles.evader(b); }
}
