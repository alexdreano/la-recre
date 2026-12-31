//! Clac dans une page.
use crate::{cartes::*, regles::*, table::*, *}; use serde_json::json; use wasm_bindgen::prelude::*;
vivant::page!(Partie, |f, g, l, a| crate::ouvrir(f, g, l, a));
fn cartes(l: &[u32]) -> Vec<usize> { l.iter().map(|c| *c as usize).filter(|c| *c < 24).collect() } fn dorees(l: &[u32]) -> [usize; 24] { std::array::from_fn(|i| l.get(i).map_or(0, |v| *v as usize)) } fn coupe(k: u32) -> Coupe { match k { 1 => Coupe::Grande, 2 => Coupe::Petite, _ => Coupe::Non } }
#[wasm_bindgen]
impl Jeu {
    /// chiffres des cartes et des joueurs, dans l'ordre : la page n'a que leurs noms
    pub fn catalogue(&self) -> String { json!({ "depart": DEPART, "paquet": PAQUET, "paliers": PALIERS, "pv": PV, "f": F, "cartes": CARTES.map(|c| json!({ "id": c.id, "fam": c.fam, "role": c.role as usize, "pv": c.pv, "f": c.f })), "joueurs": JOUEURS.map(|j| json!({ "id": j.id, "table": table_nom(j.table), "c": j.c, "lieu": j.lieu, "paquet": j.paquet, "prix": j.prix })) }).to_string() }
    pub fn accueil(&mut self, j: usize, paquet: &[u32], or: &[u32], saut: bool) { self.0.regles.accueil(j.min(8), &cartes(paquet), dorees(or), saut); }
    /// avant de changer de lieu : la table rend le décor et les joueurs de celui-ci
    pub fn quitter(&mut self) { self.0.regles.t.quitter(); }
    /// la table sans figurine ; coupe : 0 sans, 1 grande, 2 petite
    pub fn nue(&mut self, j: usize, k: u32) { self.0.regles.nue(j.min(8), coupe(k)); }
    /// 0 accueil, 1 choix des cartes, 2 jeu, 3 pause, 4 fin : ce que la caméra cadre
    pub fn ecran(&mut self, n: usize) { self.0.regles.ecran = [Ecran::Accueil, Ecran::Choix, Ecran::Jeu, Ecran::Pause, Ecran::Fin][n.min(4)]; }
    /// le rideau se ferme : la partie va commencer
    pub fn rideau(&mut self) { let p = &mut self.0.regles; p.ecran = Ecran::Jeu; p.ph = Phase::Rideau; }
    pub fn commencer(&mut self, j: usize, paquet: &[u32], or: &[u32], muscle: f64, graine: u32, coupe: bool) { self.0.regles.commencer(j.min(8), &cartes(paquet), dorees(or), muscle, graine, coupe); }
    /// la carte `i` de la main, à la place `ou` (−1 : où il faut)
    pub fn prendre(&mut self, i: usize, ou: i32) -> bool { self.0.regles.prendre(i, usize::try_from(ou).ok().filter(|o| *o < 6)) }
    pub fn relancer(&mut self) -> bool { self.0.regles.relancer() } pub fn partir(&mut self) -> bool { self.0.regles.partir() }
    pub fn echanger(&mut self, a: usize, b: usize) -> bool { a < 6 && b < 6 && self.0.regles.echanger(a, b) } pub fn ranger(&mut self) { self.0.regles.ranger(); }
    pub fn tenir(&mut self, ou: usize, oui: bool) { self.0.regles.tenir(ou, oui); } pub fn promener(&mut self, ou: usize, vers: usize) { self.0.regles.promener(ou, vers.min(5)); }
    pub fn donner(&mut self, carte: usize) -> bool { self.0.regles.donner(carte) } pub fn vite(&mut self, oui: bool) { self.0.regles.vite = oui; } pub fn passer(&mut self) { self.0.regles.passer(); }
    /// la place éclairée (−1 : aucune), et si on tient une carte
    pub fn viser(&mut self, ou: i32, tenue: bool) { let t = &mut self.0.regles.t; t.survol = usize::try_from(ou).ok(); t.vise = tenue; }
    /// la place sous ce point de la page : camp × 6 + place, −1 sinon
    pub fn sous(&self, x: f64, y: f64) -> i32 { self.0.regles.t.sous(x, y).map_or(-1, |(c, o)| (c * 6 + o) as i32) }
    pub fn etat(&self) -> String { self.0.regles.etat() } pub fn unites(&self) -> Vec<f64> { self.0.regles.unites() }
    pub fn feter(&mut self, k: usize) { self.0.regles.feter(k); } pub fn bonjour(&mut self) { self.0.regles.t.humeur(Mine::Bonjour, 1.6); }
    pub fn fenetre(&mut self, l: f64, h: f64) { self.0.regles.fenetre(l, h); } pub fn couches(&mut self, n: usize) { self.0.regles.t.couches(n.clamp(1, 8)); }
    pub fn robot(&mut self) { self.0.regles.robot(); } pub fn seul(&mut self, oui: bool) { self.0.regles.auto = oui; }
    /// place la caméra : point visé, hauteur, tour, largeur et hauteur à tenir ; vide : comme d'habitude
    pub fn cadrer(&mut self, c: &[f64]) { let p = &mut self.0.regles; p.cam = c.try_into().ok(); p.t.neuve(); }
    pub fn neuve(&mut self) { self.0.regles.t.neuve(); }
    /* ── Ce qui se décide entre deux matchs ── */
    pub fn muscle(&self, j: usize, battu: u32, defaites: u32) -> f64 { regles::muscle(j.min(8), battu, defaites) } pub fn muscle_coupe(&self, n: usize, gagnees: u32, ratees: u32) -> f64 { regles::muscle_coupe(n.min(2), gagnees, ratees) }
    pub fn tirer_coupe(&mut self, battus: &[u32]) -> Vec<u32> { regles::tirer_coupe(&battus.iter().map(|j| *j as usize).collect::<Vec<_>>(), &mut self.0.regles.sort).into_iter().map(|j| j as u32).collect() }
    pub fn composer(&mut self, l: &[u32]) -> Vec<u32> { regles::composer(&cartes(l), &mut self.0.regles.sort).into_iter().map(|c| c as u32).collect() }
}
