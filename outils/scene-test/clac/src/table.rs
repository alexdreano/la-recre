//! La table et ce qu'on y voit : le lieu, le tapis, les cartes posées et leurs figurines, les chamailleries mises en scène, la surprise du joueur, et lui, assis en face. Aucune règle ici.
use crate::{cartes::*, effets::*, figurine::*, regles::{Combat, Evt}}; use libm::{atan2, cos, exp, sin}; use std::{collections::HashMap, f64::consts::PI}; use vivant::*;
pub const HAUT: f64 = 1.05; const FAM: [&str; 4] = ["#f2a01e", "#2ba7dd", "#ff7aa8", "#ff7a3c"]; const ONDE: f64 = 0.08;
pub fn place(camp: usize, ou: usize) -> V { V((ou % 3) as f64 * 1.36 - 1.36, 0., if ou > 2 { 1.78 } else { 0.64 } * if camp > 0 { -1. } else { 1. }) }
/// un lieu : lumières du ciel, du sol, du soleil (force, place), du contre-jour, de face ; image finale
struct Lieu { nom: &'static str, bois: &'static str, haut: &'static str, bas: &'static str, terre: &'static str, ciel: f64, expo: f64, reflets: f64, astre: [f64; 3], brume: (&'static str, f64, f64), air: [&'static str; 5], gaite: (f64, f64, f64), sol: (&'static str, f64, [f64; 3]), contre: (&'static str, f64), face: (&'static str, f64), image: [f64; 3], ombre: &'static str, vite: f64, fond: f64 }
#[rustfmt::skip] const LIEUX: [Lieu; 4] = [
    Lieu { nom: "pre", bois: "#c98a52", haut: "#cfeaff", bas: "#fff3cf", terre: "#8fb862", ciel: 0.75, expo: 1., reflets: 0.45, astre: [0.45, 0.5, -1.], brume: ("#bfe6f0", 60., 300.), air: ["#5aa8f0", "#b8e4fa", "#f4fbf0", "#9cc06a", "#3a3018"], gaite: (2., 1.45, 1.), sol: ("#fff0c8", 3.7, [8.5, 11., 5.5]), contre: ("#a9ecff", 0.9), face: ("#fff3e2", 0.5), image: [3., 0.5, 1.12], ombre: "#16505a", vite: 18., fond: 100. },
    Lieu { nom: "fete", bois: "#b9704a", haut: "#ffd9ea", bas: "#ffb98a", terre: "#c98a78", ciel: 0.62, expo: 1., reflets: 0.42, astre: [-0.2, 0.14, -1.], brume: ("#f3a5a0", 55., 260.), air: ["#8f8ad8", "#ff9f9a", "#ffc48a", "#c98a78", "#7a3a18"], gaite: (1., 1.85, 1.), sol: ("#ffc98c", 3.3, [-9., 9.5, 6.5]), contre: ("#ff9fc0", 1.5), face: ("#ffe0ea", 0.5), image: [3.2, 0.75, 1.14], ombre: "#5a1f6a", vite: 16., fond: 90. },
    Lieu { nom: "neige", bois: "#a86a48", haut: "#cfdcff", bas: "#ffe0e8", terre: "#a9b0f0", ciel: 0.5, expo: 0.98, reflets: 0.4, astre: [0.24, 0.19, -1.], brume: ("#e9c8e8", 50., 260.), air: ["#7a98ea", "#e0b8e0", "#ffd8c4", "#c4c4f4", "#6a3a1c"], gaite: (4., 1.45, 1.), sol: ("#ffd9ae", 3.1, [9., 8.5, 5.]), contre: ("#ffb0d8", 1.3), face: ("#e8ecff", 0.35), image: [3., 0.5, 1.18], ombre: "#3a2f8a", vite: 20., fond: 110. },
    Lieu { nom: "nuit", bois: "#8a5a56", haut: "#8fb0ff", bas: "#5a7ae0", terre: "#3a4a9a", ciel: 1., expo: 1.12, reflets: 0.55, astre: [0.2, 0.165, -1.], brume: ("#2f4a9a", 26., 150.), air: ["#2a3a9a", "#4f6ad0", "#7a90ea", "#28407e", "#20264a"], gaite: (3., 2.1, 1.25), sol: ("#cfdcff", 2.7, [-7., 12., 6.]), contre: ("#6fb8ff", 1.6), face: ("#ffd9b8", 0.9), image: [3.2, 1., 1.16], ombre: "#120a4a", vite: 15., fond: 70. },
];
/// un animal posé, retrouvé par son camp et sa carte
pub type Qui = (usize, usize);
#[derive(Clone, Copy)] struct Corps { g: N, carte: N, corps: N, os: usize, bulle: N, tour: N }
struct Elan { v: Qui, t: f64, d: f64, h: f64 }
pub struct Unite { n: Corps, fig: Figurine, pub camp: usize, pub ou: usize, pub id: usize, pub et: usize, pub or: usize, pub cache: bool, pub vol: f64, attente: f64, pop: f64, saut: f64, pub ko: bool, fige: f64, choc: f64, pub abri: f64, voile: f64, brille: f64, lance: f64, zz: f64, pub tenu: bool, p: V, de: V, ry: f64, t: f64, but: Option<Qui>, elan: Option<Elan>, suite: Vec<Qui> }
#[derive(Clone, Copy)] pub struct Pose { pub et: usize, pub or: usize, pub cache: bool, /// vole depuis la main, après ce délai ; aucun : déjà là
    pub vol: Option<f64> }
struct Tir { n: N, a: V, b: V, t: f64, d: f64, h: f64 }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Mine { Bonjour, Joie, Triste, Pose, Suspens }
#[derive(Clone, Copy, PartialEq, Debug, Default)] pub enum Coupe { #[default] Non, Grande, Petite }
struct Fleche { n: N, x: f64, z: f64, dx: f64, dz: f64 }
/// ce que la caméra doit montrer : point visé, hauteur et tour en radians, largeur et hauteur à tenir ; marges pour l'interface ; secousse
#[derive(Clone, Copy, Debug)] pub struct Cadre { pub c: V, pub el: f64, pub az: f64, pub l: f64, pub h: f64, pub fov: f64, pub haut: f64, pub bas: f64, pub dx: f64, pub vif: f64, pub sec: f64 }
struct Vue { c: V, d: f64, e: V, o: [f64; 2], net: f64, neuve: bool }
pub struct Plateau {
    pub m: Monde, scene: usize, pub de: De, pub fx: Effets, mesures: Vec<Mesures>, pub unites: Vec<Unite>, reserve: HashMap<Qui, Corps>, tirs: Vec<Tir>, cartes: Vec<Mat>, tranche_dos: Mat, tapis: N, bois: Vec<Mat>, nappe: Vec<Mat>, lieu: usize, /// ce que le lieu a prêté à la scène : son décor, puis ses joueurs
    pretes: Vec<N>, main: N, lueurs: Vec<N>, joueurs: [Option<(N, N)>; 9], adv: usize, mine: Option<Mine>, mine_t: f64,
    surprises: HashMap<&'static str, N>, glace: Vec<N>, fleches: Vec<Fleche>, montrees: Vec<N>, cle: (Table, Vec<usize>), arrivee: f64, feu: f64, coupe: N, ballons: Vec<(N, V)>, montgolfieres: Vec<(N, V)>, ailes: Option<N>, lampes: [(N, N); 3], hemi: N,
    pub cam: Camera, vue: Vue, pub fen: (f64, f64), pub t: f64, pub joie: Option<usize>, pub combat: bool, pub survol: Option<usize>, pub vise: bool, pub aide: bool, pub secousse: f64, pub claques: Vec<Qui>, pub leger: bool,
}
fn ressort(t: f64) -> f64 { if t >= 1. { 1. } else { 1. - exp(-6. * t) * cos(t * 13.) } }
fn nom(t: Table) -> Option<&'static str> { Some(match t { Table::Miettes => "miettes", Table::Noisettes => "noisettes", Table::Manege => "manege", Table::Confiture => "confiture", Table::Dodo => "dodo", Table::Piment => "piment", _ => return None }) }
impl Plateau {
    pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Plateau, String> {
        let mut m = Monde::ouvrir(fichier)?; let scene = m.scene("lieu"); let mut cam = m.camera("cam"); cam.aspect = aspect; let mesures = mesures(&m); let fx = Effets::nouveaux(&mut m, leger);
        let mut cartes = vec![]; for (i, c) in CARTES.iter().enumerate() { let n = m.n(&format!("u.{}.carte", c.id)); let a = m.mat_de(n); let t = m.textures["dessus"][i]; m.montrer(a, "map", Some(t)); cartes.push(a); } let main = m.n("main"); let carte_main = m.descendants(main).into_iter().find(|n| m[*n].maille.is_some()).ok_or("main vide")?; let tranche_dos = m.mat_de(carte_main);
        let surprises = ["miettes", "noisettes", "manege", "confiture", "dodo", "piment"].into_iter().map(|s| (s, m.n(&format!("sup.{s}.g")))).collect();
        const TOUR: [usize; 6] = [0, 1, 2, 5, 4, 3]; let fleches = m.liste("sup.manege.fl").into_iter().enumerate().map(|(i, n)| { let c = i / 6; let (a, b) = (place(c, TOUR[i % 6]), place(c, TOUR[(i + 1) % 6])); let s = |v: f64| if v > 0. { 1. } else if v < 0. { -1. } else { 0. }; Fleche { n, x: m[n].p.0, z: m[n].p.2, dx: s(b.0 - a.0), dz: s(b.2 - a.2) } }).collect();
        let vue = Vue { c: V(0., 0., 0.), d: 10., e: V(0., 0., 1.), o: [0.; 2], net: 20., neuve: true };
        let mut p = Plateau { scene, de: De::nouveau(graine), fx, mesures, unites: vec![], reserve: HashMap::new(), tirs: vec![], cartes, tranche_dos, tapis: m.n("T"), bois: m.mats("bois"), nappe: m.mats("nappe"), lieu: 9, pretes: vec![], main, lueurs: m.liste("lueurs"), joueurs: [None; 9], adv: 99, mine: None, mine_t: 0., surprises, glace: m.liste("sup.glace"), fleches, montrees: vec![], cle: (Table::Rien, vec![]), arrivee: 0., feu: 0., coupe: m.n("coupe"), ballons: vec![], montgolfieres: vec![], ailes: None, lampes: ["sol", "contre", "face"].map(|l| (m.n(l), m.n(&format!("{l}Vers")))), hemi: m.n("hemi"), cam, vue, fen: if aspect < 1. { (390., 844.) } else { (1280., 800.) }, t: 0., joie: None, combat: false, survol: None, vise: false, aide: false, secousse: 0., claques: vec![], leger, m };
        p.couches(if leger { 4 } else { 7 }); Ok(p)
    }
    /// épaisseur des pelages : moins de couches sur un appareil lent
    pub fn couches(&mut self, n: usize) { for c in CARTES { let (g, p) = (self.m.n(&format!("u.{}.g", c.id)), self.m.n(&format!("u.{}.poils", c.id))); if !self.m.descendants(g).contains(&p) { continue; } /* la grenouille n'a pas de poils */ self.m.forme_de(p).nombre = Some(n); let a = self.m.mat_de(p); self.m.regler(a, "v18", &[n.max(2) as f64]); } }
    /* ── Le lieu et celui qui y joue ── */
    /// le décor d'un lieu, son tapis et ses joueurs viennent d'un relevé à part : les mettre dans la scène de la table. Faux s'il n'est pas chargé
    fn brancher(&mut self, k: usize) -> bool {
        let l = LIEUX[k].nom; let m = &mut self.m; if m.lieu(l).is_none() { return false; } let racine = m.scenes[self.scene].racine; let g = m.n(&format!("{l}.g")); m[g].vu = true; self.pretes = vec![g];
        for (i, j) in JOUEURS.iter().enumerate().filter(|(_, j)| j.lieu == l) { let n = m.n(&format!("{l}.joueurs.{}.g", j.id)); m[n].vu = false; self.joueurs[i] = Some((n, m.n(&format!("{l}.joueurs.{}.tete", j.id)))); self.pretes.push(n); } for n in &self.pretes { m.donner(*n, racine); }
        let la = |m: &Monde, n: &str| if l == "fete" { m.liste(n).into_iter().map(|n| (n, m[n].p)).collect() } else { vec![] }; self.ballons = la(m, "fete.ba"); self.montgolfieres = la(m, "fete.bal"); self.ailes = m.cherche("pre.ailes"); self.lieu = k; true
    }
    /// rend au lieu ce qu'il a prêté : à faire avant de l'oublier
    pub fn quitter(&mut self) {
        if self.lieu > 3 { return; } let m = &mut self.m; let s = m.scene(&format!("{}.lieu", LIEUX[self.lieu].nom)); let racine = m.scenes[s].racine; for n in std::mem::take(&mut self.pretes) { m.donner(n, racine); } let vide = m.textures["dessus"][0]; for a in &self.nappe { m.montrer(*a, "map", Some(vide)); }
        self.joueurs = [None; 9]; self.ballons.clear(); self.montgolfieres.clear(); self.ailes = None; self.adv = 99; self.lieu = 9;
    }
    /// le premier joueur dont le lieu est chargé
    pub fn premier(&self) -> usize { JOUEURS.iter().position(|j| self.m.lieu(j.lieu).is_some()).unwrap_or(0) }
    pub fn aller(&mut self, j: usize) {
        let k = LIEUX.iter().position(|l| l.nom == JOUEURS[j].lieu).unwrap(); if k != self.lieu { self.quitter(); if !self.brancher(k) { return; } self.allumer(); } if j != self.adv { for (i, q) in self.joueurs.iter().enumerate() { if let Some((n, _)) = q { self.m[*n].vu = i == j; } } self.adv = j; self.humeur(Mine::Bonjour, 1.1); } self.vue.neuve = true;
    }
    pub fn lieu(&self) -> &'static str { LIEUX.get(self.lieu).map_or("", |l| l.nom) }
    fn allumer(&mut self) {
        let l = &LIEUX[self.lieu]; let m = &mut self.m; let t = m.textures[&format!("{}.tapis", l.nom)][0]; for a in &self.nappe { m.montrer(*a, "map", Some(t)); } for a in &self.bois { m.regler(*a, "diffuse", &teinte(l.bois)); }
        let astre = V::from(l.astre).unit(); let s = &mut m.scenes[self.scene]; if let Some((_, u)) = &mut s.lieu { u.haut = Some(teinte(l.haut)); u.bas = Some(teinte(l.bas)); u.sol = Some(teinte(l.sol.0)); u.astre = Some([astre.0, astre.1, astre.2]); } let [haut, milieu, bas, terre, halo] = l.air.map(teinte); s.air = Some(Air { haut, milieu, bas, terre, halo, force: l.gaite.1, nuit: 0., heros: l.gaite.2, percee: None }); s.brume = Some((teinte(l.brume.0), l.brume.1, l.brume.2)); s.force = l.reflets; if let Some(p) = &mut s.plus { p[0] = l.gaite.0 as f32; }
        for (n, c) in [("U.uHaut", l.haut), ("U.uBas", l.bas), ("U.uSol", l.sol.0)] { let r = m.partage(n); m.mettre(r, &teinte(c)); } let r = m.partage("U.uAstre"); m.mettre(r, &[astre.0, astre.1, astre.2]);
        let h = m[self.hemi].lampe.as_mut().unwrap(); h.couleur = teinte(l.haut); h.sol = teinte(l.terre); h.force = l.ciel; let v = V(0., HAUT, -0.4); let a = V::from(l.sol.2); for ((n, but), (c, f), p) in [(self.lampes[0], (l.sol.0, l.sol.1), a), (self.lampes[1], l.contre, V(-a.0 * 0.8, 8., -16.)), (self.lampes[2], l.face, V(5., 7., 16.))] { m[n].p = v + p; m[but].p = v; let q = m[n].lampe.as_mut().unwrap(); q.couleur = teinte(c); q.force = f; if q.ombre { q.cadre = vec![-6.4, 6.4, 6.4, -6.4, 1., 70.]; } }
    }
    pub fn humeur(&mut self, h: Mine, t: f64) { self.mine = Some(h); self.mine_t = t; }
    fn vivre(&mut self, dt: f64) {
        let Some(&Some((n, tete))) = self.joueurs.get(self.adv) else { return }; let t = self.t; self.mine_t -= dt; let h = self.mine.filter(|_| self.mine_t > 0.); let mut q = Demande { mains: [Some(V(-0.2, 0.66, 0.47)), Some(V(0.22, 0.7, 0.45))], h: Some(0.42), regard: Some(V(sin(t * 0.5) * 0.5, 0.55, 2.)), ..Default::default() };
        match h { Some(Mine::Bonjour) => { q.mains[0] = Some(V(-0.36, 1.22 + sin(t * 13.) * 0.07, 0.3)); q.regard = Some(V(0., 1.1, 3.)); } Some(Mine::Joie) => { q.humeur = Humeur::Joie; q.calme = true; q.mains = [Some(V(-0.36, 1.25 + sin(t * 13.) * 0.06, 0.2)), Some(V(0.22, 0.72, 0.45))]; q.saut = sin(t * 7.).abs() * 0.06; } Some(Mine::Triste) => { q.humeur = Humeur::Triste; q.assis = Some(0.); } Some(Mine::Pose) => { let u = 1. - self.mine_t / 0.5; q.mains[0] = Some(V(-0.1 + u * 0.05, 0.62 + sin(u * PI) * 0.3, 0.5 + sin(u * PI) * 0.16)); } Some(Mine::Suspens) => q.humeur = Humeur::Effort, None => {} }
        let m = &mut self.m; if let Some(s) = m.sculpte(n) { s.bete.anime(dt, &q); let (p, r) = s.bete.tete(); m[tete].p = p; m[tete].q = Some(qmatrice(&[r.0.0, r.0.1, r.0.2, 0., r.1.0, r.1.1, r.1.2, 0., r.2.0, r.2.1, r.2.2, 0., 0., 0., 0., 1.])); } m[self.main].p = V(0.5 + sin(t * 1.3) * 0.01, HAUT + 0.42 + sin(t * 1.7) * 0.012, -2.72); m[self.main].r = V(-0.1, -0.12, sin(t * 0.9) * 0.03); m[self.main].q = None;
    }
    /* ── Les cartes posées ── */
    pub fn trouve(&self, q: Qui) -> Option<usize> { self.unites.iter().position(|u| (u.camp, u.id) == q) } pub fn en(&self, camp: usize, ou: usize) -> Option<usize> { self.unites.iter().position(|u| u.camp == camp && u.ou == ou) }
    fn dessus(id: usize, et: usize, or: usize) -> usize { CARTES[id].fam * 6 + (et - 1) * 2 + (or > 0) as usize }
    fn habiller(&mut self, u: usize) { let u = &self.unites[u]; let a = if u.cache { self.tranche_dos } else { self.cartes[Self::dessus(u.id, u.et, u.or)] }; let n = u.n.carte; self.m.maille(n).parts[0].2 = a; }
    pub fn poser(&mut self, camp: usize, ou: usize, id: usize, o: Pose) {
        let n = match self.reserve.get(&(camp, id)) { Some(n) => *n, None => { let f = |s: &str| self.m.n(&format!("u.{}.{s}", CARTES[id].id)); let c = ["g", "carte", "corps", "peau", "bulle", "tour"].map(f); let (_, t) = self.m.cloner(c[0], self.tapis); let c = c.map(|n| t[&n]); let n = Corps { g: c[0], carte: c[1], corps: c[2], os: self.m[c[3]].palette.expect("figurine sans os"), bulle: c[4], tour: c[5] }; self.reserve.insert((camp, id), n); n } };
        let p = place(camp, ou); let m = &mut self.m; m[n.g].p = p; m[n.g].r = V(0., 0., 0.); m[n.g].q = None; m[n.g].vu = o.vol.is_none_or(|a| a <= 0.); m[n.corps].vu = o.vol.is_none(); m[n.carte].p = V(0., 0., 0.); for x in [n.bulle, n.tour] { m[x].vu = false; } let fig = Figurine::nouvelle(&mut self.de); let vol = if o.vol.is_some() { 0. } else { 1. };
        self.unites.push(Unite { n, fig, camp, ou, id, et: o.et, or: o.or, cache: o.cache, vol, attente: o.vol.unwrap_or(0.), pop: vol, saut: 0., ko: false, fige: 0., choc: 0., abri: 0., voile: 0., brille: 0., lance: 0., zz: 0.6, tenu: false, p, de: if camp > 0 { V(0.5, 1.2, -3.) } else { V(0., 1.6, 4.4) }, ry: 0., t: self.de.entre(0., 5.), but: None, elan: None, suite: vec![] }); let i = self.unites.len() - 1; self.habiller(i); let u = &mut self.unites[i]; u.fig.pose(&self.mesures[id], &mut self.m.palettes[n.os], 0.5, 0., &mut self.de);
    }
    fn ici(&self, u: usize) -> V { self.m[self.unites[u].n.g].p } fn taille(&self, u: usize) -> f64 { 1.2 + (self.unites[u].et as f64 - 1.) * 0.13 } pub fn sommet(&self, u: usize) -> f64 { 0.04 + self.mesures[self.unites[u].id].hauteur * self.taille(u) } fn tete(&self, u: usize) -> V { let p = self.ici(u); V(p.0, self.sommet(u) * 0.6, p.2) }
    /// un point de la table, à cette hauteur, dans le monde
    fn haut(p: V, y: f64) -> V { V(p.0, HAUT + y, p.2) }
    fn jette(&mut self, n: usize, p: V, o: Jet) { self.fx.jette(&mut self.m, &mut self.de, n, p, o); } fn onde(&mut self, p: V, t: f64, c: &str, face: bool, e: f64) { self.fx.onde(&mut self.m, p, t, c, face, e); } fn mot(&mut self, k: usize, p: V, s: f64) { self.fx.texte(&mut self.m, k, p, s); }
    fn pouf(&mut self, u: usize, c: &'static [&'static str], n: usize, y: f64, o: Jet) { let p = Self::haut(self.ici(u), y); self.jette(n, p, Jet { c, ..o }); }
    pub fn reveler(&mut self) { for i in 0..self.unites.len() { if !self.unites[i].cache { continue; } self.unites[i].cache = false; self.unites[i].pop = 0.; self.habiller(i); let n = self.unites[i].n.corps; self.m[n].vu = true; self.pouf(i, &["#fff4dc", "#cfd8ff"], 12, 0.3, Jet { t: 0.26, v: 1.8, h: 1.6, g: 1., vie: 0.6, ..JET }); } }
    pub fn etoile(&mut self, u: usize, et: usize) { let q = &mut self.unites[u]; q.et = et; q.pop = 0.35; q.brille = 1.; self.habiller(u); let p = self.ici(u); self.onde(Self::haut(p, 0.06), 1.9, "#ffe07a", false, ONDE); self.pouf(u, &["#ffd23a", "#fff3b0", "#ffae2a"], 26, 0.5, Jet { f: 2., t: 0.17, v: 1.6, h: 3., g: 4., vie: 1.1, ..JET }); }
    fn jeter(&mut self, i: usize) { let u = self.unites.remove(i); self.m[u.n.g].vu = false; }
    pub fn vider(&mut self) { while !self.unites.is_empty() { self.jeter(0); } for t in std::mem::take(&mut self.tirs) { self.m.oter(t.n); } self.combat = false; self.joie = None; self.fx.vide(&mut self.m); }
    /// remet chacun à sa place, réveillé
    pub fn ranger(&mut self, eq: &[crate::regles::Equipe; 2]) { self.combat = false; self.joie = None; let mut i = 0; while i < self.unites.len() { let u = &mut self.unites[i]; let Some(e) = crate::regles::trouver(&eq[u.camp], u.id) else { self.jeter(i); continue }; u.ou = e; u.p = place(u.camp, e); if u.ko { u.ko = false; u.saut = 0.7; } u.fige = 0.; u.abri = 0.; u.but = None; u.elan = None; u.suite.clear(); u.lance = 0.; i += 1; } }
    pub fn installer(&mut self, u: usize, ou: usize) { let q = &mut self.unites[u]; q.ou = ou; q.p = place(q.camp, ou); } /// la montre au-dessus d'une place, le temps qu'on la tient
    pub fn promener(&mut self, u: usize, ou: usize) { let q = &mut self.unites[u]; q.p = place(q.camp, ou); }
    fn animer(&mut self, i: usize, dt: f64) {
        let t = self.t; let taille = self.taille(i); let sommet = self.sommet(i); let u = &mut self.unites[i]; let n = u.n; let m = &mut self.m; u.t += dt; if u.attente > 0. { u.attente -= dt; m[n.g].vu = false; return; } m[n.g].vu = true;
        // la carte vole, claque sur la table, et l'animal en surgit
        if u.vol < 1. { u.vol = (u.vol + dt * 2.6).min(1.); let v = u.vol; let e = 1. - (1. - v) * (1. - v); let mut p = u.de.vers(u.p, e); p.1 = sin(v * PI) * 0.9 + u.de.1 * (1. - e); m[n.g].p = p; m[n.g].r = V((1. - e) * -0.9, 0., (1. - v) * if u.camp > 0 { 2. } else { -2.4 }); if v >= 1. { m[n.g].r = V(0., 0., 0.); m[n.g].p = u.p; m[n.corps].vu = !u.cache; u.pop = 0.; self.claques.push((u.camp, u.id)); let (p, c) = (u.p, FAM[CARTES[u.id].fam]); self.secousse = self.secousse.max(0.05); self.jette(14, Self::haut(p, 0.05), Jet { c: &["#fff4dc", "#ffe6bc"], t: 0.24, v: 2.4, h: 0.5, g: 0.6, fr: 4., vie: 0.5, r: 0.2, f: 0. }); self.onde(Self::haut(p, 0.03), 1.8, c, false, ONDE); } return; }
        if u.pop < 1. { u.pop = (u.pop + dt * 1.7).min(1.); } let s = taille * ressort(u.pop).max(0.02); u.choc = (u.choc - dt * 4.5).max(0.); let ec = sin(u.choc * PI) * 0.26; m[n.corps].e = V(s * (1. + ec * 0.6), s * (1. - ec), s * (1. + ec * 0.6));
        let k = mou(dt, 12.); let (mut y, mut geste) = (0., Geste::Repos); let mut ry = if u.camp > 0 || !self.combat { 0. } else { PI }; { let p = &mut m[n.g].p; p.0 += (u.p.0 - p.0) * k; p.2 += (u.p.2 - p.2) * k; } let (mut ox, mut oz) = (0., 0.); if u.tenu { y = 0.35 + sin(t * 6.) * 0.03; }
        let (moi, but, vise) = (u.p, u.but, u.elan.as_ref().map(|e| e.v)); let ou = |q: Qui| self.unites.iter().find(|u| (u.camp, u.id) == q).map(|u| u.p); let (pb, pe) = (but.and_then(ou), vise.and_then(ou)); let u = &mut self.unites[i];
        if let Some(b) = pb { let d = b - moi; if d.long() > 0. { ry = atan2(d.0, d.2); } }
        if let Some(e) = &mut u.elan { e.t += dt; let v = e.t / e.d; let d = pe.unwrap_or(moi) - moi; let l = if d.long() > 0. { d.long() } else { 1. }; let a = (l - 0.62).max(0.) / l; let f = if v < 1. { v * v * (3. - 2. * v) } else { 1. - doux(0., 1., (e.t - e.d) / 0.34) }; ox = d.0 * a * f; oz = d.2 * a * f; y = sin(b01(f) * PI) * e.h; geste = if v < 1. { Geste::Saut } else { Geste::Repos }; ry = atan2(d.0, d.2); if e.t > e.d + 0.34 { u.elan = None; } }
        if u.saut > 0. { u.saut = (u.saut - dt * 1.8).max(0.); y += sin(u.saut * PI) * 0.32; geste = Geste::Joie; } if u.lance > 0. { u.lance -= dt; geste = Geste::Frappe; } if u.fige > 0. { u.fige -= dt; geste = Geste::Assis; ry += sin(t * 5.) * 0.12; }
        if u.ko { geste = Geste::Dort; } else if self.joie == Some(u.camp) { geste = if u.ou % 2 > 0 { Geste::Danse } else { Geste::Joie }; } else if self.joie.is_some() { geste = Geste::Assis; } if u.tenu { geste = Geste::Saut; }
        u.ry += tournant(ry - u.ry) * mou(dt, 10.); m[n.corps].p = V(ox, 0.04 + y, oz); m[n.corps].r = V(0., u.ry, 0.); u.fig.geste = geste; u.fig.regard = if !self.combat && u.camp == 0 { sin(u.t * 0.7) * 0.3 } else { 0. }; u.fig.pose(&self.mesures[u.id], &mut m.palettes[n.os], dt, u.t, &mut self.de); m[n.carte].p.1 = if u.tenu { y - 0.03 } else { 0. };
        m[n.bulle].vu = u.abri > 0.01; if u.abri > 0.01 { u.voile += (0.55 + u.abri * 0.45 - u.voile) * k; m[n.bulle].plus = Some([u.voile, 0., 0., 0.]); m[n.bulle].taille((taille * 0.5 + 0.55) * (1. + sin(t * 5.) * 0.015)); m[n.bulle].p = V(ox, 0.42 * taille + y, oz); }
        m[n.tour].vu = u.fige > 0. && !u.ko; if m[n.tour].vu { m[n.tour].p = V(0., sommet + 0.1, 0.); for (j, e) in m[n.tour].enfants.clone().into_iter().enumerate() { let a = t * 4. + j as f64 * 2.1; m[e].p = V(cos(a) * 0.27, sin(a * 2.) * 0.04, sin(a) * 0.27); m[e].r.1 = a * 1.5; } }
        let p = m[n.g].p; let (mut dors, mut dore, mut brille) = (false, false, false); if u.ko { u.zz -= dt; if u.zz < 0. { u.zz = self.de.entre(2., 3.2); dors = true; } } if u.or > 0 && !u.ko { dore = self.de.un() < dt * 2.2; } if u.brille > 0. { u.brille -= dt; brille = self.de.un() < dt * 20.; }
        if dors { self.mot(Z, V(p.0 + 0.25, HAUT + 0.5, p.2), 0.3); } for (oui, haut, o) in [(dore, 0.9, Jet { c: &["#ffe07a"], f: 2., t: 0.12, v: 0.08, h: 0.35, g: 0., vie: 0.8, ..JET }), (brille, 0.8, Jet { c: &["#ffe9a0"], f: 2., t: 0.12, v: 0.1, h: 0.6, g: 0., vie: 0.7, ..JET })] { if oui { let d = V(self.de.entre(-0.4, 0.4), HAUT + self.de.entre(0.1, haut), self.de.entre(-0.3, 0.3)); self.jette(1, V(p.0 + d.0, d.1, p.2 + d.2), o); } }
    }
    /* ── Ce qui se passe pendant la chamaillerie ── */
    fn tirer(&mut self, quoi: &str, a: V, b: V, d: f64, h: f64, s: f64, at: f64) { let n = self.m.n(&format!("tir.{quoi}")); let (n, _) = self.m.cloner(n, self.tapis); self.m[n].vu = false; self.m[n].taille(s); self.tirs.push(Tir { n, a, b, t: -at, d, h }); }
    pub fn evt(&mut self, c: &Combat, e: &Evt) {
        let qui = |n: usize| (c.u[n].i, c.u[n].id); let de = |s: &Self, n: usize| s.trouve(qui(n)); let blanc = JET;
        match e {
            Evt::Frappe { u, v, tir, d } => { let (Some(i), Some(j)) = (de(self, *u), de(self, *v)) else { return }; self.unites[i].but = Some(qui(*v)); if let Some(t) = tir { self.unites[i].lance = 0.3; let (a, b) = (self.tete(i), self.tete(j)); self.tirer(t, a, b, *d, 0.7, 1.25, 0.); } else { self.unites[i].elan = Some(Elan { v: qui(*v), t: 0., d: *d, h: 0.3 }); } }
            Evt::Touche { v, abri, coup, .. } => { let Some(i) = de(self, *v) else { return }; self.unites[i].choc = 1.; let k: &[&str] = if coup.pique { &["#7a5344", "#ecd0ac"] } else if *abri { &["#ffffff", "#cfe9ff"] } else if coup.p { &["#ffd23a", "#ff8f4a", "#ffffff"] } else { &["#ffffff", "#ffe9a8"] }; self.pouf(i, k, if coup.gros { 22 } else if coup.p { 12 } else { 7 }, 0.45, Jet { f: if *abri { 0. } else { 2. }, ..POUF }); if coup.gros { self.secousse = 0.12; let p = self.ici(i); self.onde(Self::haut(p, 0.05), 2.4, "#ffd98a", false, ONDE); } }
            Evt::Soin { v, .. } => { let Some(i) = de(self, *v) else { return }; self.pouf(i, &["#ff7f9c", "#ffc2d0", "#ffffff"], 9, 0.45, Jet { g: -1.5, h: 1., v: 0.7, f: 0., t: 0.2, vie: 0.9, ..POUF }); let p = self.ici(i); self.onde(Self::haut(p, 0.04), 1.4, "#ff9fb4", false, ONDE); }
            Evt::Abri { v } => { let Some(i) = de(self, *v) else { return }; let p = self.ici(i); self.onde(Self::haut(p, 0.04), 1.5, FAM[c.u[*v].c().fam], false, ONDE); }
            Evt::Force { v } => if let Some(i) = de(self, *v) { self.unites[i].brille = 1.2; self.unites[i].saut = 0.6; }
            Evt::Fige { v, s, .. } => if let Some(i) = de(self, *v) { self.unites[i].fige = *s; }
            Evt::Releve { v } => { let Some(i) = de(self, *v) else { return }; self.unites[i].saut = 1.; self.unites[i].pop = 0.3; self.pouf(i, &["#ffd23a", "#ffffff"], 18, 0.45, Jet { h: 3., ..POUF }); let p = self.ici(i); self.mot(MIAOU, Self::haut(p, 1.), 0.75); }
            Evt::Dodo { v } => { let Some(i) = de(self, *v) else { return }; let u = &mut self.unites[i]; u.ko = true; u.elan = None; u.fige = 0.; self.pouf(i, &["#fff4dc", "#e6dcff"], 12, 0.45, Jet { f: 0., t: 0.3, g: 0.5, v: 1.2, ..POUF }); }
            Evt::Pouvoir { u, p, v } => self.pouvoir(c, *u, *p, v),
            Evt::Signe { v } => { let Some(i) = de(self, *v) else { return }; self.unites[i].saut = 1.; self.unites[i].brille = 0.9; let (p, s) = (self.ici(i), self.sommet(i)); self.mot(GARE, Self::haut(p, s + 0.1), 0.8); }
            Evt::Pouce { u } => { let Some(i) = de(self, *u) else { return }; let q = &mut self.unites[i]; q.fige = 0.; q.brille = 1.; q.pop = 0.3; let p = self.ici(i); self.onde(Self::haut(p, 0.05), 3., "#ffe07a", false, 0.16); self.onde(Self::haut(p, 0.5), 2.2, "#ffffff", true, ONDE); self.pouf(i, &["#ffd23a", "#fff3b0", "#ffffff"], 26, 0.5, Jet { f: 2., t: 0.2, v: 2.4, h: 3.2, g: 4., vie: 1., ..blanc }); self.secousse = 0.09; }
            Evt::Dore { v } => { let Some(i) = de(self, *v) else { return }; self.unites[i].brille = self.unites[i].brille.max(0.7); let p = self.ici(i); self.onde(Self::haut(p, 0.06), 1.7, "#ffd23a", false, ONDE); }
            Evt::Noisette { v, d } => { let Some(i) = de(self, *v) else { return }; let (p, s) = (self.ici(i), self.sommet(i)); self.onde(Self::haut(p, 0.05), 1.6, "#c47a3a", false, 0.14); self.tirer("noisette", V(p.0, 4., p.2), V(p.0, s, p.2), *d, 0., 3.2, 0.); }
            Evt::Miettes => for i in 0..self.unites.len() { if !self.unites[i].ko { self.unites[i].saut = 0.8; self.pouf(i, &["#e0a865", "#ffd27a", "#8a5228"], 9, 0.8, Jet { f: 1., h: 0.8, t: 0.1, ..POUF }); } }
            Evt::Piment => { self.secousse = 0.1; for i in 0..self.unites.len() { if !self.unites[i].ko { self.unites[i].choc = 1.; self.pouf(i, &["#ff5a2a", "#ffb03a", "#ffe07a"], 14, 0.45, Jet { f: 3., h: 3., g: 1.5, v: 0.8, vie: 0.9, ..POUF }); } } self.mot(CHAUFFE, V(0., HAUT + 1.1, 0.), 1.3); }
            Evt::Tourne => { self.feu = 1.; for (n, q) in c.u.iter().enumerate() { if let Some(i) = de(self, n) { self.installer(i, q.ou); self.unites[i].saut = if q.ko { 0. } else { 1. }; } } self.mot(PISTE, V(0., HAUT + 1.1, 0.), 1.1); }
            Evt::Fin { i } => { self.joie = Some(*i); for k in 0..self.unites.len() { let u = &mut self.unites[k]; u.but = None; u.fige = 0.; if u.camp == *i && !u.ko { self.pouf(k, &["#ffd23a", "#ff7f9c", "#6fd0ff", "#9be36a"], 16, 0.45, Jet { f: 1., h: 4.5, v: 1.6, g: 5., vie: 1.5, ..POUF }); } } }
        }
    }
    fn pouvoir(&mut self, c: &Combat, u: usize, p: Pouvoir, v: &[usize]) {
        use Pouvoir::*; let Some(i) = self.trouve((c.u[u].i, c.u[u].id)) else { return }; let id = c.u[u].id; let l: Vec<usize> = v.iter().filter_map(|n| self.trouve((c.u[*n].i, c.u[*n].id))).collect(); let qui = |s: &Self, k: usize| (s.unites[k].camp, s.unites[k].id); let (ici, s) = (self.ici(i), self.sommet(i)); let f = FAM[CARTES[id].fam]; self.mot(id, Self::haut(ici, s + 0.15), 0.72); self.onde(Self::haut(ici, 0.05), 2., f, false, ONDE); if let Some(&k) = l.first() && k != i { self.unites[i].but = Some(qui(self, k)); }
        match p {
            Soin | Carapace | Gouter | Barrage | Danse | Lait | Sieste | Abri => { self.unites[i].saut = 1.; if p == Soin && let Some(&k) = l.first() { let (a, b) = (self.tete(i), self.tete(k)); self.tirer("bulle", a, b, 0.4, 1.1, 1.8, 0.); } for k in l { match p { Danse => { self.unites[k].saut = 1.; self.pouf(k, &["#ff9fc4", "#ffe0ec"], 8, 0.45, Jet { f: 1., h: 2.4, ..POUF }); } Barrage => self.pouf(k, &["#b8743c", "#8a5228"], 8, 0.1, Jet { f: 1., ..POUF }), Lait => self.pouf(k, &["#ffffff"], 8, 1.1, Jet { f: 3., h: 0.3, ..POUF }), _ => {} } } }
            Rebond | Serie | Ruse | Bond | Calin | Glisse if !l.is_empty() => { let v = qui(self, l[0]); self.unites[i].elan = Some(Elan { v, t: 0., d: match p { Bond => 0.5, Calin => 0.45, Serie => 0.55, _ => 0.36 }, h: match p { Bond | Ruse => 1.25, Glisse => 0.02, _ => 0.5 } }); if p == Rebond { self.unites[i].suite = l[1..].iter().map(|k| qui(self, *k)).collect(); } if p == Glisse { for k in l { self.pouf(k, &["#dff6ff", "#9fdcff"], 10, 0.1, Jet { f: 0., ..POUF }); } } }
            _ => { self.unites[i].lance = 0.5; let r = match p { Pluie => 0.45, Chipe | Peau => 0.42, _ => 0.4 }; for (j, k) in l.into_iter().enumerate() { let q = self.ici(k); match p {
                Pluie => for n in 0..3 { let mut b = self.tete(k); b.0 += self.de.entre(-0.2, 0.2); let a = V(b.0 + self.de.entre(-0.3, 0.3), 3.2, b.2); self.tirer("noisette", a, b, 0.3, 0., 1.25, r - 0.3 + j as f64 * 0.1 + n as f64 * 0.07); }
                Peau => { let a = self.tete(i); self.tirer("banane", a, V(q.0, 0.08, q.2), r, 1.1, 2., 0.); }
                Vague => { self.onde(Self::haut(q, 0.08), 2.6, "#6fd0ff", false, 0.2); self.pouf(k, &["#6fd0ff", "#e2f8ff", "#3fa8ee"], 24, 0.1, Jet { f: 3., h: 4., v: 1.5, g: 9., vie: 0.9, ..POUF }); }
                _ => if let Some(t) = CARTES[id].tir { let (a, b) = (self.tete(i), self.tete(k)); self.tirer(t, a, b, r, 0.7, 1.9, 0.); } }
                match p { Epines => self.pouf(k, &["#7a5344", "#ecd0ac"], 12, 0.45, Jet { f: 4., h: 2.4, ..POUF }), Trompe => { self.onde(Self::haut(q, 0.6), 1.7, "#ffd98a", true, ONDE); self.secousse = 0.08; } Berce | Hou => self.onde(Self::haut(q, 0.6), 1.6, "#c9b0ff", true, ONDE), _ => {} } } }
        }
    }
    /* ── La surprise de la table, et la coupe ── */
    pub fn surprise(&mut self, t: Table, gel: &[usize]) { if self.cle == (t, gel.to_vec()) { return; } self.cle = (t, gel.to_vec()); for n in std::mem::take(&mut self.montrees) { self.m[n].vu = false; } self.montrees = match (t, nom(t)) { (Table::Glace, _) => gel.iter().map(|o| self.glace[*o]).collect(), (_, Some(n)) => vec![self.surprises[n]], _ => vec![] }; for n in &self.montrees { self.m[*n].vu = true; } self.feu = 0.; self.arrivee = 1.; }
    pub fn coupe(&mut self, c: Coupe) { let n = &mut self.m[self.coupe]; n.vu = c != Coupe::Non; n.r.1 = 0.; if c == Coupe::Grande { n.p = V(0., 0., -0.35); n.taille(2.1); } else { n.p = V(-2.3, 0., -2.83); n.taille(0.78); } }
    fn decorer(&mut self, dt: f64) {
        let t = self.t; let m = &mut self.m; self.arrivee = (self.arrivee - dt * 2.4).max(0.); let k = 1. - self.arrivee.powi(3); for n in &self.montrees { m[*n].e = V(1., k.max(0.01), 1.); m[*n].p.1 = self.arrivee * 0.02; } self.feu = (self.feu - dt).max(0.); if self.cle.0 == Table::Manege { let s = (0.03 + self.feu * 0.16) * sin(t * (3. + self.feu * 6.)); for f in &self.fleches { m[f.n].p.0 = f.x + f.dx * s; m[f.n].p.2 = f.z + f.dz * s; } } let c = &mut m[self.coupe]; if c.vu && c.e.0 > 1. { c.r.1 = sin(t * 0.6) * 0.5; }
        match self.lieu().to_owned().as_str() { "fete" => { let m = &mut self.m; for (i, (n, p)) in self.montgolfieres.iter().enumerate() { let i = i as f64; m[*n].p.1 = p.1 + sin(t * 0.3 + i * 2.) * 0.6; m[*n].r.1 = t * 0.06 + i; } for (i, (n, p)) in self.ballons.iter().enumerate() { let i = (i % 4) as f64; m[*n].r.2 = sin(t * 1.1 + i * 1.7 + p.0) * 0.13; m[*n].p.1 = p.1 + sin(t * 1.4 + i + p.0) * 0.05; } } "pre" => if let Some(n) = self.ailes { self.m[n].r.2 = -t * 0.35; }, _ => {} }
    }
    /* ── À chaque image ── */
    pub fn anime(&mut self, dt: f64, c: Option<&Combat>) {
        if let Some(c) = c.filter(|_| self.combat) { for q in &c.u { if let Some(i) = self.trouve((q.i, q.id)) { self.unites[i].abri = if q.ko { 0. } else { b01(q.abri / q.max * 3.) }; } } }
        for i in 0..self.unites.len() { self.animer(i, dt); let u = &mut self.unites[i]; if u.ko { u.suite.clear(); } if !u.suite.is_empty() && u.elan.is_none() { let v = u.suite.remove(0); u.elan = Some(Elan { v, t: 0., d: 0.2, h: 0.5 }); } }
        let mut i = 0; while i < self.tirs.len() { let x = &mut self.tirs[i]; x.t += dt; if x.t < 0. { i += 1; continue; } let u = (x.t / x.d).min(1.); let mut p = x.a.vers(x.b, u); p.1 += sin(u * PI) * x.h; let n = x.n; let o = &mut self.m[n]; o.vu = true; o.p = p; o.r = V(self.t * 9. + i as f64, self.t * 7., 0.); if u >= 1. { self.tirs.swap_remove(i); self.m.oter(n); } else { i += 1; } }
        for ou in 0..6 { let s = self.survol == Some(ou); let vif = self.en(0, ou).is_some_and(|u| !self.unites[u].ko); let t = self.t; let but = if self.aide { if vif { if s { 1. } else { 0.6 + 0.3 * sin(t * 6.) } } else { 0. } } else if s { 0.62 } else if self.vise { 0.2 + 0.08 * sin(t * 5. + ou as f64) } else { 0. }; let n = self.lueurs[ou]; let a = self.m.mat_de(n); let o = self.m.lu(a, "opacity")[0]; let o = o + (but - o) * mou(dt, 14.); self.m.regler(a, "opacity", &[o]); self.m.regler(a, "diffuse", &teinte(if self.aide { "#ffd23a" } else { "#fff3c0" })); self.m[n].vu = o > 0.01; self.m[n].taille(if self.aide { (if s { 1.3 } else { 1.16 }) + 0.03 * sin(t * 6.) } else { 1. }); }
        self.vivre(dt); self.secousse = (self.secousse - dt * 0.35).max(0.); self.fx.anime(&mut self.m, dt, &self.cam); self.decorer(dt);
    }
    /// place la caméra ; `dt` assez grand : tout de suite
    pub fn cadrer(&mut self, b: Cadre, dt: f64) {
        let a = self.cam.aspect; let f = libm::tan(b.fov * PI / 360.); let d = (b.h / 2. / f / (1. - b.haut - b.bas)).max(b.l / 2. / f / a / (1. - b.dx.abs() * 2.)); let net = dt.max(if self.vue.neuve { 9. } else { 0. }) > 0.3; let k = if net { 1. } else { mou(dt, b.vif) }; let v = &mut self.vue; v.neuve = false; let u = V(sin(b.az) * cos(b.el), sin(b.el), cos(b.az) * cos(b.el)); v.c = v.c.vers(b.c, k); v.d += (d - v.d) * k; v.e = v.e.vers(u, k); v.o[0] += (b.dx - v.o[0]) * k; v.o[1] += ((b.bas - b.haut) / 2. - v.o[1]) * k; v.net += (v.d + 5. - v.net) * if net { 1. } else { mou(dt, 4.) };
        let c = &mut self.cam; c.fov = b.fov; c.p = v.c + v.e * v.d; c.vers(v.c); c.p.0 += sin(self.t * 50.) * b.sec; c.p.1 += cos(self.t * 61.) * b.sec; c.decale = [-v.o[0], v.o[1]];
    }
    pub fn neuve(&mut self) { self.vue.neuve = true; }
    pub fn image(&self) -> Image { let l = &LIEUX[self.lieu.min(3)]; let n = self.vue.net; let mut i = Image::simple(self.scene, self.cam, [n, n + l.vite, n + l.fond], l.image[0], l.image[1] * 0.8, l.image[2] * 0.95, l.expo).a(self.t); i.ombre = teinte(l.ombre); i }
    pub fn dater(&mut self) { let t = self.t; if let Some((h, _)) = &mut self.m.scenes[self.scene].lieu { *h = t; } }
    /* ── L'écran et le doigt ── */
    fn pixels(&self, v: V) -> (f64, f64) { let p = self.cam.projeter(v); ((p.0 * 0.5 + 0.5) * self.fen.0, (0.5 - p.1 * 0.5) * self.fen.1) }
    /// où se trouve la tête d'une figurine, en points de la page ; `h` : à cette hauteur
    pub fn ecran(&self, u: usize, h: f64) -> (f64, f64) { let p = self.ici(u); self.pixels(V(p.0, HAUT + h + if self.unites[u].vol < 1. { 9. } else { 0. }, p.2)) }
    /// quelle place se trouve sous ce point de la page ? camp, place
    pub fn sous(&self, x: f64, y: f64) -> Option<(usize, usize)> {
        let (mut b, mut loin) = (None, 46.); for i in 0..self.unites.len() { let (a, c) = self.ecran(i, self.sommet(i) * 0.5); let d = libm::hypot(a - x, c - y); if d < loin { loin = d; b = Some((self.unites[i].camp, self.unites[i].ou)); } } if b.is_some() && loin < 26. { return b; }
        let r = self.cam.rayon(x / self.fen.0 * 2. - 1., 1. - y / self.fen.1 * 2.); if r.1.abs() < 1e-9 { return b; } let t = (HAUT - self.cam.p.1) / r.1; if t < 0. { return b; } let p = self.cam.p + r * t; for c in 0..2 { for o in 0..6 { let q = place(c, o); if (p.0 - q.0).abs() < 0.66 && (p.2 - q.2).abs() < 0.57 { return Some((c, o)); } } } b
    }
}
const POUF: Jet = Jet { t: 0.16, v: 1.8, h: 1.6, g: 4., vie: 0.6, f: 2., ..JET };
