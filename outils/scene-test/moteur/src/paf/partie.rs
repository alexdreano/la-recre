//! Une partie de Paf, prête à dessiner : règles, animaux, balle, caméra, effets et décor vivant réunis dans un `Etat` de la scène. Copie de `frame`, `dress`, `balle` (jeu.js), des effets de terrain.js et de l'animation de decor-mer.js.
//! `suivre` compare chaque nombre à un match entier joué en JavaScript. Ni son, ni fiches, ni plateforme : la page (ou l'application) lit `faits`, `ecran` et les scores.
use super::{animal::{self, *}, bete::Bete, vie::{Envie, Vie}, physique::{Contact, Surface}, regles::*}; use crate::scene::{Etat, Forme, Hemi, Scene, Soleil, Studio}; use serde::Deserialize; use std::{cell::RefCell, collections::HashMap, f64::consts::PI, rc::Rc};
#[path = "vitrine.rs"] pub mod vitrine;
type V = [f64; 3];
/// à quoi sert un tirage au hasard : `suivre` rejoue chaque sorte à part
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Tirage { Regles, Cligne, Poudre, Secousse, Choix }
pub type Hasard = Rc<RefCell<dyn FnMut(Tirage) -> f64>>;
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Ecran { Accueil, Jeu, Fin }
#[derive(Deserialize)] struct Espece { nom: String, oreilles: Oreilles, queue: Queue, os: Vec<Os>, peau: Vec<usize>, dessins: Vec<usize>, souple: usize, raquette: Vec<usize>, poils: Vec<usize>, tenue: usize, visiere: u32, squelette: usize }
#[derive(Deserialize)] struct Voilier { x: f64, v: f64, i: f64, taille: f64 }
#[derive(Deserialize)] struct Legende { roles: HashMap<String, usize>, especes: Vec<Espece>, #[serde(default)] voiliers: Vec<Voilier>, #[serde(default)] mouettes: Vec<[f64; 5]>, /// un lieu cuit : ce qui y bouge (lieux.rs), la couleur de la poussière
    lieu: Option<String>, #[serde(default)] vivants: Vec<super::lieux::Vivant>, poudre: Option<String> }
/// qui joue : espèce (son rang), couleur du camp, visière ou bandeau
#[derive(Clone, Debug, PartialEq)] pub struct Perso { pub espece: usize, pub camp: &'static str, pub visiere: bool }
pub const CAMPS: [[&str; 3]; 2] = [["#12b5b0", "#2f7dff", "#19b86a"], ["#ff4f74", "#ff9f1c", "#9a55f5"]];
struct Acteur { qui: Perso, corps: Animal, sw: f64, cote_frappe: f64, coup: Coup, ou: V, /// un animal sculpté, s'il l'est déjà ; son dernier coup : lequel, où
    vie: Option<Box<Vie>>, dernier: Option<(Coup, V)>, sorte: usize }
struct Onde { k: f64, vue: bool } #[derive(Clone, Copy)] struct Grain { p: V, v: V, a: f64 }
/// le bras se détend ce temps avant de toucher la balle
const GESTE: f64 = 0.075;
/// couches de fourrure : le joueur, vu de près, puis l'adversaire
pub const POILS: [u32; 2] = [12, 7];
const GRAINS: usize = 60; const TRAINE: usize = 16;
// formes qui changent, à leur rang dans `Etat.attributs` : 0 à 3 la peau souple des deux joueurs (places, normales), 4 le sillage, 5 et 6 les grains, 7 le filet, 8 sa bande
pub struct Partie {
    betes: Vec<Bete>, /// un essai peut imposer les animaux
    pub force: [Option<usize>; 2], l: Legende, pub etat: Etat, pub m: Option<Match>, pub ecran: Ecran, pub joueurs: Vec<Perso>, acteurs: Vec<Acteur>, hasard: Hasard, pub temps: f64, pub net: f64, image: u32, vue_reflet: V, avant: Vec<usize>, pub gagne: bool, pub faits: Vec<Fait>, /// ce que la touche a déclenché tout de suite, entre deux images : le service
    entre_deux: Vec<Fait>, geometries: Vec<usize>,
    cam: Option<(V, V)>, oeil: V, rot_balle: R3, traine: Vec<V>, tenue: bool, ondes: Vec<Onde>, io: usize, grains: Vec<Grain>, ig: usize, filet: f64, repos: [Vec<f32>; 2], matiere: HashMap<usize, usize>, /// matières des vitres et du sol du décor bâti ; vides sans lui
    vitres: Vec<usize>, sols: Vec<usize>, /// dernier choc sur une vitre : où, force, depuis quand
    choc: (V, f64, f64), /// la balle qui s'écrase : contre quoi, force, depuis quand
    ecrase: (V, f64, f64), /// deux dernières traces au sol : x, z, sens et force
    traces: [[f64; 4]; 2], /// secondes depuis mon dernier beau smash : le temps se retient un instant
    beau: f64, /// couleur et force de la traînée
    trace_air: [f32; 4], /// d'où l'on regarde le match : 0 de loin, 1 de près, 2 derrière l'épaule
    pub camera: u8,
}
/// vitesse du temps après un beau smash : presque arrêté, puis il repart
fn retenue(t: f64) -> f64 { let q = borne((t - 0.16) / 0.34, 0., 1.); 0.28 + 0.72 * q * q * (3. - 2. * q) }
/// étire de `k` le long de `n` (unitaire) sans changer de volume
fn etirer(n: V, k: f64) -> R3 { let l = 1. / k.sqrt(); [0, 1, 2].map(|i| { let mut c = [0.; 3]; c[i] = l; add(c, mult(n, (k - l) * n[i])) }) }
/// à l'accueil, chacun sa place sur l'allée fleurie : où, tourné vers où
fn pose_de(i: usize) -> (V, f64) { if i == 0 { ([5.95, 0., 0.95], 0.12) } else { ([7.02, 0., 0.55], -0.16) } }
fn mel(a: f64, b: f64, t: f64) -> f64 { a + (b - a) * t } fn amorti(dt: f64, k: f64) -> f64 { 1. - libm::exp(-dt * k) } fn vers(a: V, b: V, k: f64) -> V { [mel(a[0], b[0], k), mel(a[1], b[1], k), mel(a[2], b[2], k)] }
fn signe(v: f64) -> f64 { if v > 0. { 1. } else if v < 0. { -1. } else { 0. } }
/// « #rrggbb » vers la couleur calculée
pub fn teinte(h: &str) -> [f32; 3] { [1, 3, 5].map(|i| { let v = u8::from_str_radix(&h[i..i + 2], 16).unwrap() as f64 / 255.; (if v < 0.04045 { v * 0.0773993808 } else { libm::pow(v * 0.9478672986 + 0.0521327014, 2.4) }) as f32 }) }
/// caméra de Three.js : (vue, projection)
pub fn regarder(o: V, but: V, fov: f64, aspect: f64) -> ([f32; 16], [f32; 16]) {
    let z = unit(sub(o, but)); let x = unit(croix([0., 1., 0.], z)); let y = croix(z, x); let v = [x[0], y[0], z[0], 0., x[1], y[1], z[1], 0., x[2], y[2], z[2], 0., -dot(x, o), -dot(y, o), -dot(z, o), 1.].map(|v| v as f32);
    let t = 1. / libm::tan(fov * PI / 360.); let (n, f) = (0.5, 900.); (v, [t / aspect, 0., 0., 0., 0., t, 0., 0., 0., 0., -(f + n) / (f - n), -1., 0., 0., -2. * f * n / (f - n), 0.].map(|v| v as f32))
}
/// tourne de `a` autour de l'axe unitaire u
fn autour(u: V, a: f64) -> R3 { let (s, c) = (libm::sin(a), libm::cos(a)); [[1., 0., 0.], [0., 1., 0.], [0., 0., 1.]].map(|e| add(add(mult(e, c), mult(croix(u, e), s)), mult(u, dot(u, e) * (1. - c)))) }
fn poser(p: V, r: R3, s: V) -> [f32; 16] { sortir(&Rep { r: echelle(r, s), p }) }
const UN: V = [1.; 3];
fn nommees(s: &Scene, nom: &str) -> Vec<usize> { (0..s.d.matieres.len()).filter(|i| s.d.matieres[*i].nom == nom && s.d.matieres[*i].base == "decor").collect() }
fn de_face() -> animal::Etat { animal::Etat { vx: 0., vz: 0., arme: 0., coup: 0., genre: Coup::Rien, lobe: false, droit: false, balle: None, frappe: [0., 1., 0.6], joie: 0., tient: false, pose: 1., regard: Some([0., 1.15, 3.]) } }

/// formes que `Partie` réécrit en route : la peau souple de chaque espèce, le sillage, les grains, le filet et sa bande
pub fn changeants(d: &crate::scene::Description) -> Vec<(usize, String)> {
    let Ok(l) = serde_json::from_value::<Legende>(d.jeu.clone()) else { return vec![]; }; let geo = |o: usize| d.objets[o].geometrie; let p = |o: usize, n: &str| (geo(o), n.to_string());
    let mut v: Vec<_> = l.especes.iter().flat_map(|e| [p(e.souple, "position"), p(e.souple, "normal")]).collect(); for (o, n) in [("sillage", "position"), ("grains", "position"), ("grains", "a"), ("filet", "position"), ("bande", "position")] { v.push(p(l.roles[o], n)); } v
}

impl Partie {
    pub fn nouvelle(s: &Scene, hasard: Hasard) -> Result<Self, String> {
        let l: Legende = serde_json::from_value(s.d.jeu.clone()).map_err(|e| format!("scène sans légende de Paf : {e}"))?; let mut etat = s.repos(); let geo = |o: usize| s.d.objets[o].geometrie;
        let lire = |o: usize, nom: &str| -> Vec<f32> { bytemuck::pod_collect_to_vec(s.octets(&s.d.geometries[geo(o)].attributs[nom].donnees)) }; let mut f = |o: usize, nom: &str| { etat.attributs.push(Forme { geometrie: geo(o), nom: nom.into(), nombres: lire(o, nom), change: false }); etat.attributs.len() - 1 };
        let r = |n: &str| l.roles[n]; for _ in 0..2 { for n in ["position", "normal"] { f(l.especes[0].souple, n); } }
        f(r("sillage"), "position"); f(r("grains"), "position"); f(r("grains"), "a"); f(r("filet"), "position"); f(r("bande"), "position");
        let repos = [etat.attributs[7].nombres.clone(), etat.attributs[8].nombres.clone()]; let matiere = l.roles.values().chain(l.especes.iter().flat_map(|e| &e.raquette)).chain(l.vivants.iter().flat_map(|v| &v.objets)).map(|o| (*o, s.d.objets[*o].parts[0].matiere)).collect(); let geometries = l.especes.iter().map(|e| geo(e.souple)).collect();
        for e in &l.especes { for o in e.dessins.iter().chain(&e.raquette) { etat.vus[*o] = false; } } for k in ["balle", "couture", "lueur", "ombre", "repere", "sillage", "grains"] { etat.vus[l.roles[k]] = false; } for i in 0..6 { etat.vus[l.roles[&format!("onde{i}")]] = false; }
        for b in &s.betes { for o in [b.peau, b.poils] { etat.vus[o] = false; } }
        let mut p = Partie { betes: s.betes.clone(), force: [None; 2], l, etat, m: None, ecran: Ecran::Accueil, joueurs: vec![], acteurs: vec![], hasard, temps: 0., net: 26., image: 0, vue_reflet: [1e3; 3], avant: vec![], gagne: false, faits: vec![], entre_deux: vec![], geometries, cam: None, oeil: [0.; 3], rot_balle: rot(0, 0.), traine: vec![], tenue: false, ondes: (0..6).map(|_| Onde { k: 1., vue: false }).collect(), io: 0, grains: vec![Grain { p: [0.; 3], v: [0.; 3], a: 0. }; GRAINS], ig: 0, filet: 0., repos, matiere, vitres: nommees(s, "vitre"), sols: nommees(s, "sol"), choc: ([0.; 3], 0., 9.), ecrase: ([0., 1., 0.], 0., 9.), traces: [[0.; 4]; 2], beau: 9., trace_air: [1., 0.95, 0.55, 0.], camera: 0 };
        p.tirer(); Ok(p)
    }
    fn o(&self, n: &str) -> usize { self.l.roles[n] }
    fn alea(&self, t: Tirage) -> f64 { (self.hasard.borrow_mut())(t) }
    fn entre(&self, t: Tirage, a: f64, b: f64) -> f64 { a + self.alea(t) * (b - a) }
    pub fn nom(&self, i: usize) -> &str { &self.l.especes[self.joueurs[i].espece].nom }
    pub fn especes(&self) -> impl Iterator<Item = &str> { self.l.especes.iter().map(|e| e.nom.as_str()) }

    /// deux animaux toujours différents, jamais les mêmes que juste avant
    pub fn tirer(&mut self) {
        let c = |p: &Self, n: usize| ((p.alea(Tirage::Choix) * n as f64) as usize).min(n - 1); let mut libres: Vec<usize> = (0..self.l.especes.len()).filter(|i| !self.avant.contains(i)).collect(); let k = c(self, libres.len()); let a = libres.remove(k); let b = libres[c(self, libres.len())]; let (a, b) = (self.force[0].unwrap_or(a), self.force[1].unwrap_or(b)); self.avant = vec![a, b];
        let q = [a, b].into_iter().enumerate().map(|(i, espece)| Perso { espece, camp: CAMPS[i][c(self, 3)], visiere: c(self, 3) == 2 }).collect(); let d = [0, 1].map(|_| (self.entre(Tirage::Choix, 0., 6.), self.entre(Tirage::Choix, 0., 9.))); self.distribuer(q, d);
    }
    /// `depart` : où commencent la foulée et l'horloge de chacun
    pub fn distribuer(&mut self, qui: Vec<Perso>, depart: [(f64, f64); 2]) {
        for b in &self.betes { for o in [b.peau, b.poils] { self.etat.vus[o] = false; } self.etat.os[b.squelette].clear(); }
        for a in &self.acteurs { let e = &self.l.especes[a.qui.espece]; for o in e.dessins.iter().chain(&e.raquette) { self.etat.vus[*o] = false; } self.etat.os[e.squelette].clear(); }
        self.etat.uniformes.retain(|(m, _)| !self.l.especes.iter().any(|e| self.matiere[&e.raquette[0]] == *m)); self.joueurs = qui.clone(); self.acteurs = qui.into_iter().zip(depart).enumerate().map(|(i, (qui, (f, t)))| {
            let e = &self.l.especes[qui.espece]; let c = teinte(qui.camp); for o in e.dessins.iter().chain(&e.raquette) { self.etat.vus[*o] = true; self.etat.teintes[*o] = c; } for o in &e.poils { self.etat.couches[*o] = Some(if i == 0 { 9 } else { 5 }); } self.etat.retraits[e.tenue] = if qui.visiere { 0 } else { e.visiere };
            let clair = c.map(|v| v + (1. - v) * 0.55); self.etat.uniformes.push((self.matiere[&e.raquette[0]], [c, [1.; 3], clair, [1.; 3], c].concat())); for k in 0..2 { self.etat.attributs[i * 2 + k].geometrie = self.geometries[qui.espece]; }
            let mut corps = Animal::nouveau(e.oreilles, e.queue, e.os.clone(), f, t); corps.animer(0.5, &de_face(), ([0.; 3], 0.), &mut || 0.5); // la pose de son portrait, d'où il part
            let vie = self.betes.iter().find(|b| b.nom == e.nom).map(|b| { for o in &e.dessins { self.etat.vus[*o] = false; } for o in &e.raquette { self.etat.vus[*o] = true; } for o in [b.peau, b.poils] { self.etat.vus[o] = true; self.etat.teintes[o] = c; } self.etat.couches[b.poils] = Some(POILS[i]); Box::new(Vie::nouvelle(b.clone(), t)) });
            Acteur { corps, qui, sw: 0., cote_frappe: 0., coup: Coup::Rien, ou: [0., 1., 0.6], vie, dernier: None, sorte: 0 } }).collect();
    }
    /// retour à l'accueil, avec deux nouveaux animaux
    pub fn choisir(&mut self) { self.tirer(); self.ecran = Ecran::Accueil; self.m = None; self.cam = None; }
    pub fn commencer(&mut self, niveau: usize) { if self.ecran == Ecran::Fin { self.tirer(); } let h = self.hasard.clone(); self.m = Some(Match::nouveau(niveau, Box::new(move || (h.borrow_mut())(Tirage::Regles)))); self.ecran = Ecran::Jeu; self.entre_deux.clear(); self.traine.clear(); self.tenue = true; }
    pub fn frapper(&mut self, coup: Coup, t: Touches) { if self.ecran == Ecran::Jeu { if let Some(m) = &mut self.m { m.faits.clear(); m.frapper(coup, t); self.entre_deux.append(&mut m.faits); } } }

    fn onde(&mut self, p: V, ry: f64, t: f64, sol: bool, c: &str) { let i = self.io % 6; self.io += 1; self.ondes[i] = Onde { k: 0., vue: true }; let o = self.o(&format!("onde{i}")); self.etat.matrices[o] = poser(p, xyz(if sol { -PI / 2. } else { 0. }, ry, 0.), [t; 3]); let c = teinte(c); let m = self.matiere[&o]; self.regler(m, vec![0., c[0], c[1], c[2], sol as u8 as f32]); }
    fn regler(&mut self, m: usize, v: Vec<f32>) { match self.etat.uniformes.iter_mut().find(|u| u.0 == m) { Some(u) => u.1 = v, None => self.etat.uniformes.push((m, v)) } }
    fn poudre(&mut self, p: V, n: usize, f: f64) { for _ in 0..n { let a = self.entre(Tirage::Poudre, 0., 7.); let q = f * self.entre(Tirage::Poudre, 0.4, 1.); let h = self.entre(Tirage::Poudre, 0.5, 1.6) * f; let k = self.ig % GRAINS; self.ig += 1; self.grains[k] = Grain { p: p.map(|v| v as f32 as f64), v: [libm::cos(a) * q, h, libm::sin(a) * q], a: 1. }; } }
    /// effets de ce qui vient de se passer sur le court
    fn effets(&mut self) {
        for f in self.faits.clone() { match f {
            Fait::Frappe { coup, ou, moi, force, .. } => { let fort = coup == Coup::Smash; if fort && moi { self.beau = 0.; } let c = match coup { Coup::Smash => [1., 0.42, 0.10], Coup::Lob => [0.45, 0.85, 1.], _ => [1., 0.92, 0.42] }; self.trace_air = [c[0], c[1], c[2], if fort { 1. } else { 0.25 + 0.6 * force as f32 }]; if let Some(m) = &self.m { let v = m.balle.vol.v; self.ecrase = (unit(v), (0.35 + force * 0.65).min(1.), 0.); } self.onde(ou, 0., if fort { 1.8 } else { 0.9 }, false, if fort { "#ffd27a" } else { "#fff6d8" }); if fort { self.poudre(ou, 14, 2.); } }
            Fait::Contact(Contact { surface, ou, normale, force }) => { let force = (force / 12.).min(1.); if !matches!(surface, Surface::Sortie) { self.ecrase = (normale, force, 0.); } match surface {
                Surface::Sol => { let w = self.m.as_ref().map_or([0., 0., 1.], |m| m.balle.vol.v); self.traces = [[ou[0], ou[2], libm::atan2(w[0], w[2]), 0.35 + force], self.traces[0]]; self.poudre([ou[0], 0.03, ou[2]], (3. + force * 9.) as usize, 0.5 + force * 0.9); self.onde([ou[0], 0.02, ou[2]], 0., 0.6 + force * 0.6, true, &self.l.poudre.clone().unwrap_or("#ffe6c8".into())); }
                Surface::Verre => { self.choc = (ou, 0.4 + force, 0.); self.poudre(ou, (force * 5.) as usize, 0.5); let cote = normale[0].abs() > 0.5; let p = if cote { [signe(ou[0]) * 5., ou[1], ou[2]] } else { [ou[0], ou[1], signe(ou[2]) * 10.] }; self.onde(p, if cote { PI / 2. } else { 0. }, 1. + force * 1.2, false, "#ffffff"); }
                Surface::Filet | Surface::Bande => self.filet = self.filet.max(0.35 + force * 0.65), _ => {} } }
            _ => {} } }
    }

    /// avance d'une image et tient `etat` à jour. `aspect` : largeur / hauteur de l'écran
    pub fn avancer(&mut self, brut: f64, t: Touches, aspect: f64) {
        let vrai = brut.min(0.04); self.beau += vrai; let brut = brut * if self.ecran == Ecran::Jeu { retenue(self.beau) } else { 1. }; let dt = brut.min(0.04); self.temps += dt; let tt = self.temps; self.faits.clear(); let balle0 = self.m.as_ref().is_some_and(|m| m.balle.tient.is_some());
        if self.ecran == Ecran::Jeu { let m = self.m.as_mut().unwrap(); m.avancer(brut, t); self.faits = std::mem::take(&mut self.entre_deux); self.faits.append(&mut m.faits); if m.terminee { self.gagne = m.jeux[0] > m.jeux[1]; self.ecran = Ecran::Fin; self.cam = None; } self.effets(); if !balle0 && self.m.as_ref().unwrap().balle.tient.is_some() { self.traine.clear(); } }
        let jeu = self.ecran == Ecran::Jeu; let vitrine = !jeu; let m = self.m.take(); for i in 0..2 { self.habiller(i, dt, tt, m.as_ref(), vitrine); } self.balle(dt, m.as_ref().filter(|_| jeu)); self.m = m; self.camera(vrai, tt, vitrine, aspect); self.decor(dt, tt); self.net += ((if vitrine { 8. } else { 29. }) - self.net) * amorti(dt, 3.); self.etat.net = Some(self.net as f32); self.etat.temps = tt as f32;
        // comme sur téléphone : ombre une image sur deux ; reflet une sur huit, ou quand la caméra saute
        self.etat.ombre = self.image % 2 == 0; let d = sub(self.vue_reflet, self.oeil); self.etat.reflet = self.image % 8 == 0 || dot(d, d) > 1.; if self.etat.reflet { self.vue_reflet = self.oeil; } self.image += 1;
    }
    /// un animal sculpté : ce que fait son joueur, dit dans le monde
    fn animer_vie(&mut self, i: usize, dt: f64, m: Option<&Match>, vitrine: bool) {
        use crate::geo::V as P; let sd = if i == 0 { 1. } else { -1. }; let jeu = m.filter(|_| !vitrine); let oeil = P::from(self.oeil); let h = self.hasard.clone(); let ecran = self.ecran; let gagne = self.gagne; let a = &mut self.acteurs[i]; let mut e = Envie { p: P::from(pose_de(i).0), v: P(0., 0., 0.), ry: pose_de(i).1, coup: None, balle: None, joie: 0., service: None, accueil: Some(i), regard: oeil, sorte: a.sorte };
        if let Some(m) = jeu { let j = &m.joueurs[i]; if let Some(q) = j.elan { a.dernier = Some((q.coup, q.ou)); } let tient = m.balle.tient == Some(i); if j.joie == 0. { a.sorte = (m.points[0] + m.points[1] * 2 + m.jeux[0]) as usize; }
            e = Envie { p: P::from(j.p), v: P::from(j.v), ry: if i == 0 { PI } else { 0. }, coup: match j.elan { Some(q) => Some((q.coup, P::from(q.ou) - (P::from(m.arrivee(i)) - P::from(j.p)), q.reste.max(1e-4))), None => a.dernier.filter(|_| j.frappe > 0.).map(|(c, o)| (c, P::from(o), (j.frappe - 1.) / 2.1 - 1e-4)) }, balle: Some(P::from(m.balle.p)), joie: j.joie, service: tient.then(|| P::from(main_de(j))), accueil: None, regard: if j.joie != 0. && j.frappe == 0. && m.phase == Phase::Fini { P(j.p[0], 1.1, j.p[2] - 4. * sd) } else { P::from(m.balle.p) }, sorte: a.sorte };
        } else if ecran == Ecran::Fin { e.joie = if gagne == (i == 0) { 1. } else { -1. }; e.accueil = Some(i + 10); }
        let v = a.vie.as_mut().unwrap(); v.animer(dt, &e, &mut || (h.borrow_mut())(Tirage::Cligne)); if jeu.is_some() { self.faits.extend(v.poses.iter().map(|(_, f)| Fait::Pas { moi: i == 0, force: *f })); }
        // plus l'animal est petit à l'écran, moins sa fourrure a besoin de couches
        let grand = self.etat.projection[5] as f64 / (e.p + P(0., 0.8, 0.) - oeil).long().max(1.); let n = if self.etat.projection[5] == 1. { POILS[i] } else { crate::geo::borne(4. + 36. * grand, 5., POILS[0] as f64) as u32 }; self.etat.couches[v.b.poils] = Some(n); self.etat.os[v.b.squelette] = v.b.matrices(&v.pose, &v.visage, v.souffle, n); for o in &self.l.especes[a.qui.espece].raquette { self.etat.matrices[*o] = v.raquette.rep().m4(); }
    }
    /// les animaux sculptés en jeu, pour les contrôles
    pub fn vies(&self) -> impl Iterator<Item = &Vie> { self.acteurs.iter().filter_map(|a| a.vie.as_deref()) }
    fn habiller(&mut self, i: usize, dt: f64, tt: f64, m: Option<&Match>, vitrine: bool) {
        if self.acteurs[i].vie.is_some() { return self.animer_vie(i, dt, m, vitrine); }
        let sd = if i == 0 { 1. } else { -1. }; let jeu = m.filter(|_| !vitrine); if let Some(m) = m { let j = &m.joueurs[i]; let a = &mut self.acteurs[i]; if j.cote_frappe != 0. { a.cote_frappe = j.cote_frappe; } a.coup = j.coup; a.ou = j.ou; if let Some(e) = j.elan { a.coup = e.coup; a.cote_frappe = if e.ou[0] > j.p[0] { 1. } else { -1. }; a.ou = [-(e.ou[0] - j.p[0]) * sd, e.ou[1], -(e.ou[2] - j.p[2]) * sd]; } }
        let (p, v, coup) = jeu.map_or((pose_de(i).0, [0.; 3], 0.), |m| { let j = &m.joueurs[i]; (j.p, j.v, match j.elan { Some(e) if e.reste < GESTE => 1., Some(_) => 0., None => j.frappe }) }); let elan = jeu.is_some_and(|m| m.joueurs[i].elan.is_some()); let joie = match self.ecran { Ecran::Jeu => m.unwrap().joueurs[i].joie, Ecran::Fin => (if self.gagne { 1. } else { -1. }) * sd * (1. - dt), Ecran::Accueil => 0. };
        let local = |b: V| [-(b[0] - p[0]) * sd, b[1], -(b[2] - p[2]) * sd]; let pres = jeu.is_some_and(|m| m.balle.tient.is_none() && m.balle.dernier != i && libm::hypot(m.balle.p[0] - p[0], m.balle.p[2] - p[2]) < 4.6); let a = &mut self.acteurs[i]; a.sw += ((pres || elan) as u8 as f64 - a.sw) * amorti(dt, if elan { 16. } else { 9. });
        let bs = match jeu { Some(m) if coup == 0. && !elan => signe(m.balle.p[0] - p[0]) * sd, _ => (if a.cote_frappe == 0. { 1. } else { a.cote_frappe }) * sd }; let ry = if vitrine { pose_de(i).1 } else if i == 0 { PI } else { 0. };
        let regard = vitrine.then(|| [(self.oeil[0] - p[0]) * 0.8 + if i == 0 { 0.3 } else { -0.6 } * libm::sin(tt * 0.4 + sd), 1.3, self.oeil[2] - p[2]]);
        let e = animal::Etat { vx: -v[0] * sd, vz: -v[2] * sd, arme: a.sw, coup, genre: a.coup, lobe: jeu.is_some_and(|m| { let j = &m.joueurs[i]; j.elan.is_some_and(|e| e.coup == Coup::Lob) || j.tampon > 0. && j.voulu == Coup::Lob }), droit: bs > 0., balle: jeu.map(|m| local(m.balle.p)), frappe: a.ou, joie, tient: jeu.is_some_and(|m| m.balle.tient == Some(i)), pose: if vitrine { i as f64 + 1. } else { 0. }, regard };
        let h = self.hasard.clone(); a.corps.animer(dt, &e, (p, ry), &mut || (h.borrow_mut())(Tirage::Cligne));
        let q = &self.l.especes[a.qui.espece]; let os = &mut self.etat.os[q.squelette]; os.clear(); for k in &q.peau { os.extend(a.corps.articulations[*k]); } for (k, v) in [(0, &a.corps.places), (1, &a.corps.normales)] { let f = &mut self.etat.attributs[i * 2 + k]; f.nombres.clone_from(v); f.change = true; }
        for o in &q.raquette { self.etat.matrices[*o] = a.corps.raquette; } let corps = a.corps.articulations[0]; for o in [q.souple, q.poils.iter().copied().find(|o| *o == q.souple + 1).unwrap_or(q.souple)] { self.etat.matrices[o] = corps; }
    }
    fn balle(&mut self, dt: f64, m: Option<&Match>) {
        let [b, cou, lu, om, rep, si] = ["balle", "couture", "lueur", "ombre", "repere", "sillage"].map(|n| self.o(n)); let vus = &mut self.etat.vus; let Some(m) = m else { for o in [b, cou, lu, om, rep, si] { vus[o] = false; } return; }; let (p, w) = (m.balle.p, m.balle.vol.w); for o in [b, cou, lu] { vus[o] = true; }
        let l = dot(w, w).sqrt(); if m.balle.tient.is_none() && l > 0.1 { self.rot_balle = mm(&autour(mult(w, 1. / l), l * dt), &self.rot_balle); } /* écrasée au choc, un rebond de forme, puis étirée par la vitesse */
        self.ecrase.2 += dt; let (n, f, t) = self.ecrase; let k = 1. - 0.52 * f * libm::exp(-t * 17.) * libm::cos(t * 48.); let v = m.balle.vol.v; let vite = dot(v, v).sqrt(); let mut forme = etirer(n, k); if m.balle.tient.is_none() && vite > 6. && t > 0.05 { forme = mm(&etirer(mult(v, 1. / vite), 1. + ((vite - 6.) * 0.016).min(0.30)), &forme); } let place = if m.balle.tient.is_some() { poser(p, self.rot_balle, UN) } else { poser(sub(p, mult(n, R * (1. - k).max(0.))), mm(&forme, &self.rot_balle), UN) }; let mx = &mut self.etat.matrices; mx[b] = place; mx[cou] = place; for k in 0..3 { mx[lu][12 + k] = p[k] as f32; } mx[om] = poser([p[0], 0.016, p[2]], rot(0, 0.), [1. + p[1] * 0.2; 3]);
        vus[om] = p[0].abs() < 5. && p[2].abs() < 10.; vus[rep] = m.repere.vu; if m.repere.vu { mx[rep] = poser(m.repere.p, rot(0, 0.), UN); } let (mo, mr) = (self.matiere[&om], self.matiere[&rep]); self.regler(mo, vec![borne(0.72 - p[1] * 0.07, 0.4, 0.72) as f32]); if m.repere.vu { let u = m.repere.u; self.regler(mr, vec![borne(u / 1.1, 0., 1.) as f32, (u < 0.22) as u8 as f32]); }
        /* sillage : un ruban tourné vers la caméra, qui s'affine */
        let l = &mut self.traine; l.insert(0, p); l.truncate(17); let vu = m.balle.tient.is_none() && l.len() > 3; let grosse = 1.1 + 0.9 * self.trace_air[3] as f64; let ms = self.matiere[&si]; self.etat.vus[si] = vu; self.etat.attributs[4].change = vu; if !vu { return; } let c = self.trace_air; self.regler(ms, c.to_vec()); let f = &mut self.etat.attributs[4]; let mut d = [0.; 3];
        for i in 0..TRAINE { let l = &self.traine; let a = l[i.min(l.len() - 1)]; let b = l[(i + 1).min(l.len() - 1)]; let e = sub(b, a); if dot(e, e) > 1e-6 { d = e; } let c = mult(unit(croix(sub(self.oeil, a), d)), R * grosse * (1. - i as f64 / TRAINE as f64)); for k in 0..3 { f.nombres[i * 6 + k] = (a[k] + c[k]) as f32; f.nombres[i * 6 + 3 + k] = (a[k] - c[k]) as f32; } }
    }
    fn camera(&mut self, dt: f64, tt: f64, vitrine: bool, aspect: f64) {
        let large = aspect > 1.; let mut secousse = 0.; let (p, l, f) = if vitrine { let v = if large { [5.95, 1.1, 5.7, 5.0, 1.35, 0., 38.] } else { [5.62, 1.35, 5.9, 6.3, 0.32, 0., 52.] }; ([v[0] + libm::sin(tt * 0.25) * 0.16, v[1] + libm::sin(tt * 0.31) * 0.03, v[2]], [v[3], v[4], v[5]], v[6]) } else {
            let m = self.m.as_mut().unwrap(); m.secousse *= libm::exp(-dt * 8.); secousse = m.secousse; let elan = libm::exp(-self.beau * 5.); let (me, b) = (m.joueurs[0].p, m.balle.p); let mut p = [me[0] * 0.3, 5.7 + if b[1] > 3. { 0.3 } else { 0. }, 16.6 + (me[2] - 7.).min(0.) * 0.2]; let mut l = [me[0] * 0.18 + b[0] * 0.08, 1.1, 0.4]; let mut f = 45.; l[1] -= 0.55; l[2] += 1.5; p[2] += 0.7; if aspect > 1.8 { f = 49.; l[1] = 0.55; l[2] = 1.4; }
            if aspect < 1. { let x = if m.repere.vu { (me[0] + m.repere.p[0]) * 0.4 } else { me[0] * 0.5 }; p[0] = x; l[0] = x * 0.92; p[1] += 0.7; p[2] += 1.9; } /* elle respire, et se penche un instant sur un beau smash */ p[0] += 0.05 * libm::sin(tt * 0.43); p[1] += 0.035 * libm::sin(tt * 0.61 + 1.); let debout = aspect < 1.; let (respire_x, respire_y) = (0.05 * libm::sin(tt * 0.43), 0.035 * libm::sin(tt * 0.61 + 1.)); let recul = if m.repere.vu { m.repere.p[2] } else { me[2] }; let haute = (b[1] - 2.4).max(0.).min(3.);
            match self.camera { 0 => (p, l, borne(f * (1.45 / aspect).max(1.), f, 74.) - 3.2 * elan),
                // de près : au-dessus de l'épaule, assez haut pour lire tout le court
                1 => { let z = me[2].max(recul - 0.6); ([me[0] * 0.62 + respire_x, if debout { 4.9 } else { 4.1 } + respire_y, z + if debout { 6.6 } else { 5.7 }], [me[0] * 0.5 + b[0] * 0.1, if debout { 0.3 } else { 0.5 } + haute * 0.25, z - 5.4], if debout { 58. } else { 46. } - 3. * elan) }
                // derrière l'animal : on voit ce qu'il voit ; elle recule si la balle tombe dans son dos
                _ => { let z = me[2].max(recul - 1.); ([me[0] * 0.9 + 0.25 + respire_x * 0.5, if debout { 2.75 } else { 2.3 } + respire_y * 0.5, z + if debout { 4.4 } else { 3.7 }], [me[0] * 0.72 + b[0] * 0.14, if debout { 0.25 } else { 0.85 } + haute * 0.4, z - 6.], if debout { 62. } else { 50. } - 2.4 * elan) } } };
        if vitrine { if let Some(m) = &mut self.m { m.secousse *= libm::exp(-dt * 8.); secousse = m.secousse; } } let (p, l) = self.cam.map_or((p, l), |(a, b)| (vers(a, p, amorti(dt, 4.)), vers(b, l, amorti(dt, 5.)))); self.cam = Some((p, l)); let (x, y) = (self.entre(Tirage::Secousse, -1., 1.) * secousse, self.entre(Tirage::Secousse, -1., 1.) * secousse);
        self.oeil = [p[0] + x, p[1] + y, p[2]]; let (v, q) = regarder(self.oeil, l, f, aspect); let e = &mut self.etat; e.vue = v; e.projection = q; e.oeil = self.oeil.map(|v| v as f32); e.pres = 0.5; e.loin = 900.;
    }
    fn vivre(&mut self, v: &super::lieux::Vivant, t: f64) { for (o, m, force) in super::lieux::vivre(v, t) { if let Some(m) = m { self.etat.matrices[o] = m; } if let Some(f) = force { let m = self.matiere[&o]; self.regler(m, vec![f as f32]); } } }
    /// effets qui s'éteignent, puis tout ce qui vit autour du court
    fn decor(&mut self, dt: f64, t: f64) {
        let (sin, cos) = (libm::sin, libm::cos); for i in 0..6 { if self.ondes[i].vue { let w = &mut self.ondes[i]; w.k += dt * 1.8; if w.k >= 1. { w.vue = false; } let k = w.k as f32; let m = self.matiere[&self.o(&format!("onde{i}"))]; if let Some(u) = self.etat.uniformes.iter_mut().find(|u| u.0 == m) { u.1[0] = k; } } let o = self.o(&format!("onde{i}")); self.etat.vus[o] = self.ondes[i].vue; }
        self.choc.2 += dt; if self.choc.2 < 1.4 + dt { let (p, f, t) = self.choc; for m in self.vitres.clone() { self.regler(m, [p[0], p[1], p[2], f, t, 0., 0., 0.].map(|v| v as f32).to_vec()); } } let l = self.traces; for m in self.sols.clone() { self.regler(m, l.iter().flatten().map(|v| *v as f32).collect()); } for q in &mut self.traces { q[3] = (q[3] - dt * 0.28).max(0.); }
        let mut vu = false; for (i, g) in self.grains.iter_mut().enumerate() { if g.a > 0. { g.a = (g.a - dt * 2.2).max(0.) as f32 as f64; g.v = mult(g.v, libm::exp(-dt * 3.)); g.v[1] -= dt * 1.5; g.p = [g.p[0] + g.v[0] * dt, (g.p[1] + g.v[1] * dt).max(0.02), g.p[2] + g.v[2] * dt].map(|v| v as f32 as f64); vu = true; } for k in 0..3 { self.etat.attributs[5].nombres[i * 3 + k] = g.p[k] as f32; } self.etat.attributs[6].nombres[i] = g.a as f32; } let o = self.o("grains"); self.etat.vus[o] = vu; for k in [5, 6] { self.etat.attributs[k].change = vu; }
        let bouge = self.filet > 0.; for k in 0..2 { let f = &mut self.etat.attributs[7 + k]; f.change = bouge; } if bouge { self.filet = (self.filet - dt * 1.3).max(0.); for k in 0..2 { let f = &mut self.etat.attributs[7 + k]; for (p, r) in f.nombres.chunks_mut(3).zip(self.repos[k].chunks(3)) { p[2] = (r[2] as f64 + cos(r[0] as f64 / 10. * PI) * sin(t * 24.) * 0.07 * self.filet * if k == 1 { 1. } else { 0.5 + r[1] as f64 }) as f32; } } }
        if self.l.lieu.is_some() { for v in std::mem::take(&mut self.l.vivants) { self.vivre(&v, t); self.l.vivants.push(v); } return; }
        const EAU: f64 = -2.4; let (la, ph) = (self.o("lanternes"), self.o("phare")); let k = libm::pow(sin(t * 1.3).max(0.), 6.); let (a, b) = (self.matiere[&la], self.matiere[&ph]); self.regler(a, vec![(0.55 + 0.08 * sin(t * 5.) * sin(t * 3.1)) as f32]); self.regler(b, vec![(0.25 + 0.75 * k) as f32]); for i in [0, 5, 10] { self.etat.matrices[ph][i] = (6. + 9. * k) as f32; }
        for (n, b) in self.l.voiliers.iter().enumerate() { let o = self.l.roles[&format!("voilier{n}")]; let z = self.etat.matrices[o][14] as f64; let x = ((b.x + b.v * t + 80.) % 160. + 160.) % 160. - 80.; self.etat.matrices[o] = poser([x, EAU + 0.25 + sin(t * 0.9 + b.i) * 0.08, z], xyz(sin(t * 0.7 + b.i) * 0.05, if b.v > 0. { PI } else { 0. }, 0.), [b.taille; 3]); }
        for (n, [a, r, y, z, v]) in self.l.mouettes.iter().enumerate() { let q = t * v + a; let s = signe(*v); let g = Rep { r: yxz(0., libm::atan2(-sin(q) * 1.5 * s, cos(q) * 0.6 * s), -0.25 * s), p: [cos(q) * r * 1.5, y + sin(t * 0.5 + a) * 0.5, z + sin(q) * r * 0.6] }; let b = sin(t * 6. + a) * 0.45 * (0.4 + 0.6 * sin(t * 0.7 + a).max(0.)); let o = |k: &str| self.l.roles[&format!("mouette{n}{k}")]; for (k, s) in [("a", 1.), ("b", -1.)] { self.etat.matrices[o(k)] = sortir(&dans(&g, &Rep { r: echelle(rot(2, b * s), [s, 1., 1.]), p: [0.; 3] })); } self.etat.matrices[o("c")] = sortir(&g); }
    }
    /// le portrait d'un joueur pour le tableau de score : lui seul, de face, sur la couleur de son camp. À dessiner en carré, couleurs brutes
    pub fn portrait(&mut self, i: usize) -> Etat {
        if let Some(b) = self.acteurs[i].vie.as_ref().map(|v| v.b.clone()) {
            use crate::geo::V as P; let mut v = Vie::nouvelle(b, 1.); let o = [-0.75, 1.2, 3.6]; for _ in 0..30 { v.animer(1. / 60., &Envie { p: P(0., 0., 0.), v: P(0., 0., 0.), ry: 0., coup: None, balle: None, joie: 0., service: None, accueil: Some(0), regard: P::from(o), sorte: 0 }, &mut || 0.5); }
            let mut s = self.etat.clone(); s.vus.fill(false); let y = v.pose[super::squelette::TETE].p.1 + 0.2; for o in [v.b.peau, v.b.poils] { s.vus[o] = true; } s.os[v.b.squelette] = v.b.matrices(&v.pose, &v.visage, v.souffle, POILS[0]); s.couches[v.b.poils] = Some(POILS[0]); (s.vue, s.projection) = regarder(o, [0., y, 0.], 17., 1.); s.oeil = o.map(|v| v as f32); return self.studio(s, i);
        }
        let a = &mut self.acteurs[i]; let q = &self.l.especes[a.qui.espece]; let longue = q.oreilles == Oreilles::Longue; let mut corps = Animal::nouveau(q.oreilles, q.queue, q.os.clone(), 1., 2.); corps.animer(0.5, &de_face(), ([0.; 3], 0.), &mut || 0.5);
        let mut s = self.etat.clone(); s.vus.fill(false); for o in q.dessins.iter().chain(&q.raquette) { s.vus[*o] = true; } s.os[q.squelette] = q.peau.iter().flat_map(|k| corps.articulations[*k]).collect(); s.attributs.retain(|f| f.geometrie == self.geometries[a.qui.espece]); for (f, v) in s.attributs.iter_mut().zip([&corps.places, &corps.normales]) { f.nombres.clone_from(v); f.change = true; }
        for o in &q.raquette { s.matrices[*o] = corps.raquette; } for o in [q.souple, q.souple + 1] { s.matrices[o] = corps.articulations[0]; } let tete = q.os.iter().position(|o| o.role == "tete").map_or(1.3, |k| corps.articulations[k][13] as f64); let y = tete + if longue { 0.12 } else { 0.04 }; let o = [-0.5, y + 0.1, if longue { 3.5 } else { 2.6 }]; (s.vue, s.projection) = regarder(o, [0., y, 0.], 20., 1.); s.oeil = o.map(|v| v as f32);
        self.studio(s, i)
    }
    /// la lumière des portraits, sur la couleur du camp
    fn studio(&mut self, mut s: Etat, i: usize) -> Etat {
        let mul = |h: &str, k: f32| teinte(h).map(|v| v * k); let c = teinte(self.acteurs[i].qui.camp); self.image = 0; s.ombre = true; s.reflet = false; s.studio = Some(Studio { fond: c.map(|v| v + (1. - v) * 0.35), hemi: Hemi { ciel: mul("#ffffff", 1.9), terre: mul("#b9a6d8", 1.9) }, soleils: vec![Soleil { couleur: mul("#fff4e4", 2.6), vers: unit([-1., 2., 3.]).map(|v| v as f32) }], decoupe: false }); s
    }
}
