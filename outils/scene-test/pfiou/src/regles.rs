//! « Pfiou » : les règles, sans affichage. Une petite flamme à porter de clairière en clairière jusqu'à la lune.
//! Tout avance d'un pas quand le joueur avance d'un pas : rien ne presse, et chaque danger s'annonce un pas à l'avance.
//! Écrites pour donner, à graine égale, les mêmes clairières et les mêmes parties que la version JavaScript d'origine.
use std::{cell::RefCell, collections::HashSet, rc::Rc};
pub const LARG: usize = 7;
pub const PAR_MONDE: usize = 3;
pub const TOUR: usize = 4 * PAR_MONDE;
/// haut, droite, bas, gauche
pub const DIRS: [(i32, i32); 4] = [(0, -1), (1, 0), (0, 1), (-1, 0)];
/// « on n'y va pas », dans une table de prix
pub const LOIN: f64 = 1e9;
/// un nom écrit dans le jeu
pub type Nom = &'static str;

/* ── Les réglages ── */
pub const DEPART: i32 = 22;
pub const BRAISE: i32 = 7;
pub const LAMPION: [i32; 4] = [4, 2, 1, 1];
pub const VUE: f64 = 2.3;
const VUE_NOIR: f64 = 1.1;
const LUNETTES: f64 = 2.;
const MIROIR: f64 = 4.2;
pub const RESERVE: i32 = 8;
pub const TROC: i32 = 6;
const ELAN: i32 = 3;
const FIN: i32 = 7;
const MERCI: i32 = 4;
const ELAN_LAPIN: i32 = 3;
/// lampions allumés en tout, pour chaque découverte
pub const PALIERS: [i32; 19] = [6, 14, 24, 36, 50, 66, 84, 104, 126, 150, 176, 204, 234, 266, 300, 340, 385, 430, 480];
fn froid(n: usize) -> i32 { let n = n as f64; ((n - 2.).max(0.) * 2.6 + (n - 11.).max(0.) * 2.).floor() as i32 }
/// après la lune : un pas sur `gel` compte double, puis tous, puis triple…
/// les nuits froides : un pas sur combien compte double
pub fn gel(nuit: usize) -> i32 { if nuit > 0 { (8 - 2 * nuit as i32).max(1) } else { 0 } }
fn cout(k: Nom) -> i32 { match k { "vent" | "regard" | "boule" | "vague" => 3, _ => 2 } }

/* ── Les cadeaux ── un cadeau change une façon de jouer, et se dit en pas : 1 de flamme = 1 pas. Leurs textes sont dans la page. */
/// `f` : la famille ; `n` : combien de fois on peut le recevoir ; `ou` : les mondes où il sert (vide : partout) ; `sans` : inutile avec celui-là
pub struct Cadeau { pub k: Nom, pub f: Nom, pub n: i32, pub ou: &'static [usize], pub sans: Nom }
const fn c(k: Nom, f: Nom, n: i32, ou: &'static [usize]) -> Cadeau { Cadeau { k, f, n, ou, sans: "" } }
pub const CADEAUX: [Cadeau; 27] = [
    c("lunettes", "voir", 1, &[]), c("carte", "voir", 1, &[]), c("miroir", "voir", 1, &[]),
    c("plume", "bouger", 1, &[]), c("nuage", "bouger", 1, &[1, 3]), c("pelote", "bouger", 1, &[]), c("lieues", "bouger", 1, &[]), c("coussin", "bouger", 1, &[]), c("bottes", "bouger", 1, &[0, 1, 2]), c("patins", "bouger", 1, &[2]), c("ressorts", "bouger", 1, &[1, 3]),
    Cadeau { k: "cape", f: "garde", n: 1, ou: &[0, 2, 3], sans: "moulin" }, c("parapluie", "garde", 1, &[0, 1, 3]), c("moulin", "garde", 1, &[0, 2, 3]), c("grelot", "garde", 1, &[1, 3]), c("confiture", "garde", 1, &[0, 1]),
    c("bougie", "flamme", 5, &[]), c("allumettes", "flamme", 2, &[]), c("gouter", "flamme", 2, &[]), c("buche", "flamme", 1, &[]), c("soufflet", "flamme", 1, &[]), c("luciole", "flamme", 1, &[]), c("guirlande", "flamme", 1, &[]), c("bocal", "flamme", 2, &[]), c("veilleuse", "flamme", 1, &[]),
    c("secours", "chance", 2, &[]), c("trefle", "chance", 1, &[]),
];
pub fn cadeau(k: &str) -> Option<&'static Cadeau> { const L: &[Cadeau; 27] = &CADEAUX; L.iter().find(|c| c.k == k) }
const CONNUS: [Nom; 12] = ["lunettes", "carte", "plume", "nuage", "coussin", "bottes", "cape", "parapluie", "bougie", "allumettes", "gouter", "buche"];
/// ce qui se découvre d'une partie à l'autre ; « flamme » : la flamme du départ grandit pour toujours
pub const DECOUVERTES: [Nom; 19] = ["miroir", "guirlande", "flamme", "pelote", "secours", "confiture", "flamme", "trefle", "moulin", "luciole", "flamme", "grelot", "lieues", "bocal", "flamme", "patins", "ressorts", "veilleuse", "soufflet"];
/// ce qu'ont donné `total` lampions : les cadeaux connus et la flamme de départ
pub fn acquis(total: i32) -> (Vec<Nom>, i32) { let n = PALIERS.iter().filter(|p| total >= **p).count(); let l = &DECOUVERTES[..n]; let f = l.iter().filter(|c| **c == "flamme").count() as i32; (CONNUS.iter().chain(l.iter().filter(|c| **c != "flamme")).copied().collect(), DEPART + 2 * f) }

/// les animaux, chacun son pouvoir
pub const ANIMAUX: [Nom; 9] = ["renard", "raton", "lapin", "panda", "chat", "loutre", "ecureuil", "herisson", "souris"];
/// les cadeaux qui feraient double emploi avec un pouvoir
fn sans(animal: Nom) -> &'static [Nom] { match animal { "renard" => &["carte"], "loutre" => &["nuage", "bottes", "parapluie"], "ecureuil" => &["plume"], "souris" => &["cape", "moulin"], _ => &[] } }
pub const GARDIENS: [Nom; 4] = ["hibou", "ours", "mammouth", "baleine"];
pub const MISSIONS: [Nom; 3] = ["poussin", "etoile", "noir"];
pub const TYPES: [Nom; 8] = ["simple", "feu", "coffre", "hibou", "calme", "poussin", "etoile", "noir"];
/// le nom connu du jeu qui s'écrit ainsi (une sauvegarde peut en nommer un disparu)
pub fn nom_de(l: &[Nom], k: &str) -> Option<Nom> { l.iter().copied().find(|n| *n == k) }

/* ── Hasard répétable ── */
pub struct Hasard(u32);
impl Hasard {
    pub fn nouveau(g: u64) -> Self { Hasard(g as u32) }
    pub fn r(&mut self) -> f64 { self.0 = self.0.wrapping_add(0x6D2B79F5); let s = self.0; let t = (s ^ s >> 15).wrapping_mul(1 | s); let t = t.wrapping_add((t ^ t >> 7).wrapping_mul(61 | t)) ^ t; (t ^ t >> 14) as f64 / 4294967296. }
    pub fn ent(&mut self, a: i32, b: i32) -> i32 { a + (self.r() * (b - a + 1) as f64).floor() as i32 }
    pub fn un<T: Copy>(&mut self, l: &[T]) -> T { l[(self.r() * l.len() as f64) as usize] }
    pub fn mele<T: Copy>(&mut self, l: &[T]) -> Vec<T> { let mut o = l.to_vec(); for i in (1..o.len()).rev() { let j = (self.r() * (i + 1) as f64) as usize; o.swap(i, j); } o }
}

/* ── Une clairière ──
   sol : '.' herbe, '#' obstacle haut (arrête aussi le vent), '~' eau profonde, 'f' flaque ou neige, 'r' ronce, 'g' glace, 'c' champignon qui fait rebondir */
#[derive(Clone, Copy, Default)]
struct Plan { mur: f64, f: i32, r: i32, c: i32, g: i32, eau: i32, vent: i32, pluie: i32, goutte: i32, papillon: i32 }
const V: Plan = Plan { mur: 0., f: 0, r: 0, c: 0, g: 0, eau: 0, vent: 0, pluie: 0, goutte: 0, papillon: 0 };
/// ce qu'on trouve dans chaque monde, à sa 1re, 2e et 3e clairière
const PLANS: [[Plan; 3]; 4] = [
    [Plan { f: 3, mur: 0.15, ..V }, Plan { f: 4, r: 3, vent: 1, mur: 0.17, ..V }, Plan { f: 3, r: 3, vent: 1, pluie: 1, mur: 0.17, ..V }],
    [Plan { eau: 3, goutte: 4, c: 1, mur: 0.16, ..V }, Plan { eau: 3, goutte: 4, papillon: 1, c: 2, mur: 0.16, ..V }, Plan { r: 2, eau: 4, goutte: 5, papillon: 1, c: 2, mur: 0.15, ..V }],
    [Plan { g: 9, f: 3, mur: 0.15, ..V }, Plan { g: 10, f: 4, vent: 1, mur: 0.15, ..V }, Plan { g: 11, f: 4, vent: 2, mur: 0.14, ..V }],
    [Plan { eau: 6, c: 3, vent: 1, mur: 0.10, ..V }, Plan { eau: 6, c: 3, pluie: 1, papillon: 1, mur: 0.10, ..V }, Plan { eau: 6, c: 3, vent: 1, pluie: 1, papillon: 1, mur: 0.09, ..V }],
];
#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Genre { Arche, Lampion, Braise, Coffre, Hibou, Poussin, Nid }
#[derive(Clone, Copy, Debug)]
pub struct Objet { pub k: Genre, pub on: bool, pub vers: Nom }
/// ce qui se trouve sur les cases, dans l'ordre où il est arrivé
#[derive(Clone, Default)]
pub struct Objets { pub l: Vec<(usize, Objet)>, ou: Vec<bool> }
impl Objets {
    fn nouveau(n: usize) -> Self { Objets { l: vec![], ou: vec![false; n] } }
    pub fn a(&self, i: usize) -> bool { self.ou[i] }
    pub fn en(&self, i: usize) -> Option<&Objet> { if self.ou[i] { self.l.iter().find(|o| o.0 == i).map(|o| &o.1) } else { None } }
    fn en_mut(&mut self, i: usize) -> Option<&mut Objet> { self.l.iter_mut().find(|o| o.0 == i).map(|o| &mut o.1) }
    fn est(&self, i: usize, k: Genre) -> bool { self.en(i).is_some_and(|o| o.k == k) }
    fn allume(&self, i: usize) -> bool { self.en(i).is_some_and(|o| o.on) }
    fn met(&mut self, i: usize, k: Genre) { self.l.push((i, Objet { k, on: false, vers: "" })); self.ou[i] = true; }
    fn ote(&mut self, i: usize) { self.l.retain(|o| o.0 != i); self.ou[i] = false; }
    pub fn cases(&self) -> Vec<usize> { self.l.iter().map(|o| o.0).collect() }
    pub fn des(&self, k: Genre) -> Vec<usize> { self.l.iter().filter(|o| o.1.k == k).map(|o| o.0).collect() }
}
/// `k` : vent, pluie ou papillon
#[derive(Clone, Copy, Debug)]
pub struct Etre { pub k: Nom, pub i: usize, pub d: usize, pub per: i32, pub ph: i32, pub dort: i32 }
#[derive(Clone, Copy)] pub struct Goutte { pub i: usize, pub ph: i32 }
#[derive(Clone, Copy, Debug)] pub struct Boule { pub id: i32, pub x: usize, pub z: usize }
#[derive(Clone, Copy, Debug)] pub struct Vague { pub id: i32, pub z: usize, pub trou: usize }
pub struct Etoile { pub l: Vec<usize>, pub s: usize, pub on: bool }
/// un pas : arrivée, cases traversées, glissades, rebond, saut
#[derive(Clone, Debug)]
pub struct Trajet { pub a: usize, pub par: Vec<usize>, pub glisse: i32, pub bond: bool, pub saut: bool }
/// ce que fait le gardien à un instant : la case touchée et par quoi, ce qui roule, et s'il aspire
pub struct Tour { pub z: Vec<Option<Nom>>, pub boules: Vec<Boule>, pub vagues: Vec<Vague>, pub tire: bool }
impl Tour { pub fn quoi(&self) -> Option<Nom> { self.z.iter().flatten().next().copied() } }
/// des prix depuis une case, et par où l'on est venu
pub struct Prix { pub d: Vec<f64>, p: Vec<i32>, i0: usize }
impl Prix { pub fn route(&self, mut a: usize) -> Vec<usize> { let mut l = vec![]; while a != self.i0 && self.p[a] >= 0 { l.push(self.p[a] as usize % 4); a = self.p[a] as usize >> 2; } l.reverse(); l } }
/// les cadeaux reçus, dans l'ordre
#[derive(Clone, Default, Debug)]
pub struct Dons(pub Vec<(Nom, i32)>);
impl Dons { pub fn n(&self, k: &str) -> i32 { self.0.iter().find(|d| d.0 == k).map_or(0, |d| d.1) } pub fn a(&self, k: &str) -> bool { self.n(k) > 0 } fn plus(&mut self, k: Nom, n: i32) { match self.0.iter_mut().find(|d| d.0 == k) { Some(d) => d.1 += n, None => self.0.push((k, n)) } } }
// la même longueur, au dernier chiffre près, que Math.hypot
fn hypot(x: f64, y: f64) -> f64 { let (x, y) = (x.abs(), y.abs()); let m = x.max(y); if m == 0. { return 0.; } let (mut s, mut c) = (0f64, 0f64); for v in [x, y] { let n = v / m; let q = n * n - c; let p = s + q; c = (p - s) - q; s = p; } s.sqrt() * m }
type Chemins = Vec<Option<Option<Rc<Trajet>>>>;
pub struct Clairiere {
    pub n: usize, pub typ: Nom, pub monde: usize, pub nuit: usize, pub lune: bool, pub gardien: Option<Nom>, pub h: usize, pub graine: u64, pub essais: usize, pub depart: usize, pub tour: f64,
    pub sol: Vec<u8>, pub objets: Objets, pub etres: Vec<Etre>, pub gouttes: Vec<Goutte>, pub boules: Vec<Boule>, pub vagues: Vec<Vague>, pub etoile: Option<Etoile>, pub vu: Vec<bool>, pub t: i32, pub foulees: HashSet<usize>,
    animal: Nom, saute: bool, flotte: bool, trajets: RefCell<Option<Chemins>>, sorties: Vec<Option<f64>>, but: Option<usize>, cible: Option<usize>,
}
fn col(i: usize) -> i32 { (i % LARG) as i32 }
fn rang(i: usize) -> i32 { (i / LARG) as i32 }
pub fn ecart(a: usize, b: usize) -> f64 { hypot((col(a) - col(b)) as f64, (rang(a) - rang(b)) as f64) }
impl Clairiere {
    pub fn nouvelle(n: usize, typ: Nom, graine: u64) -> Self {
        let monde = n % TOUR / PAR_MONDE; let nuit = n / TOUR; let gardien = (n % PAR_MONDE == PAR_MONDE - 1).then(|| GARDIENS[monde]); let typ = if gardien.is_some() && MISSIONS.contains(&typ) { "simple" } else { typ }; let h = if n > 0 { 9 + nuit.min(2) } else { 8 };
        let mut c = Clairiere { n, typ, monde, nuit, lune: n % TOUR == TOUR - 1, gardien, h, graine, essais: 0, depart: 0, tour: 0., sol: vec![], objets: Objets::default(), etres: vec![], gouttes: vec![], boules: vec![], vagues: vec![], etoile: None, vu: vec![false; LARG * h], t: 0, foulees: HashSet::new(), animal: "", saute: false, flotte: false, trajets: RefCell::new(None), sorties: vec![], but: None, cible: None };
        for e in 0..400 { let mut d = Hasard::nouveau(graine.wrapping_mul(7919).wrapping_add(n as u64 * 104729 + e as u64 * 131)); if c.tracer(e, &mut d) { c.essais = e; return c; } } panic!("clairière impossible {n}")
    }
    pub fn i(&self, x: i32, z: i32) -> Option<usize> { (x >= 0 && z >= 0 && x < LARG as i32 && z < self.h as i32).then(|| z as usize * LARG + x as usize) }
    fn va(&self, q: usize, d: usize, k: i32) -> Option<usize> { self.i(col(q) + DIRS[d].0 * k, rang(q) + DIRS[d].1 * k) }
    pub fn libre(&self, i: usize) -> bool { self.sol[i] != b'#' && (self.flotte || self.sol[i] != b'~') }
    fn ouvert(&self, i: Option<usize>) -> Option<usize> { i.filter(|i| self.libre(*i)) }
    /// ce que les cadeaux changent aux chemins
    pub fn equiper(&mut self, dons: &Dons, animal: Nom) { self.animal = animal; self.saute = dons.a("plume") || animal == "ecureuil"; self.flotte = dons.a("nuage") || animal == "loutre"; self.oublier(); self.sorties = vec![None; self.sol.len()]; }
    fn oublier(&self) { *self.trajets.borrow_mut() = Some(vec![None; self.sol.len() * 4]); }
    /// où l'on arrive en partant de i dans la direction d
    pub fn pas(&self, i: usize, d: usize) -> Option<Rc<Trajet>> {
        if let Some(t) = self.trajets.borrow().as_ref() { if let Some(p) = &t[i * 4 + d] { return p.clone(); } } let p = self.trajet(i, d).map(Rc::new); if let Some(t) = self.trajets.borrow_mut().as_mut() { t[i * 4 + d] = Some(p.clone()); } p
    }
    fn trajet(&self, i: usize, d: usize) -> Option<Trajet> {
        let a = self.va(i, d, 1)?; let mut t = Trajet { a, par: vec![], glisse: 0, bond: false, saut: false }; if !self.libre(a) { if !self.saute || self.sol[a] != b'#' { return None; } t.a = self.ouvert(self.va(i, d, 2))?; t.saut = true; } t.par.push(t.a);
        for _ in 0..20 {
            match self.sol[t.a] {
                b'g' if !self.objets.a(t.a) => { let Some(s) = self.ouvert(self.va(t.a, d, 1)) else { break }; t.a = s; t.par.push(s); t.glisse += 1; if !matches!(self.sol[s], b'g' | b'c') { break; } }
                b'c' => { t.bond = true; if let Some(s) = self.ouvert(self.va(t.a, d, 2)).or_else(|| self.ouvert(self.va(t.a, d, 1))) { t.a = s; t.par.push(s); } break; }
                _ => break,
            }
        }
        Some(t)
    }
    /// le cadeau qui rend un pas gratuit, s'il y en a un
    pub fn offert(&self, p: &Trajet, dons: &Dons) -> Option<Nom> { if dons.a("pelote") && self.foulees.contains(&p.a) { Some("pelote") } else if dons.a("patins") && p.glisse > 0 { Some("patins") } else if dons.a("ressorts") && p.bond { Some("ressorts") } else { None } }
    pub fn prix(&self, p: &Trajet, dons: &Dons) -> i32 {
        if self.offert(p, dons).is_some() { return 0; } let (s, f) = (self.sol[p.par[0]], self.sol[p.a]);
        1 + (p.saut && !dons.a("plume")) as i32 + ((s == b'f' || f == b'f') && !dons.a("bottes") && self.animal != "loutre") as i32 + if (s == b'r' || f == b'r') && !dons.a("confiture") && self.animal != "herisson" { 2 } else { 0 }
    }
    /// les prix depuis une case, en passant seulement par les cases permises ; `evite` alourdit une arrivée
    pub fn depuis(&self, i0: usize, dons: &Dons, permis: impl Fn(usize) -> bool, evite: impl Fn(usize, usize) -> f64) -> Prix {
        let n = self.sol.len(); let mut r = Prix { d: vec![LOIN; n], p: vec![-1; n], i0 }; let mut faits = vec![false; n]; r.d[i0] = 0.;
        loop {
            let mut b = None; for i in 0..n { if !faits[i] && r.d[i] < LOIN && b.is_none_or(|b: usize| r.d[i] < r.d[b]) { b = Some(i); } } let Some(b) = b else { return r }; faits[b] = true; if b != i0 && self.objets.est(b, Genre::Arche) { continue; }
            for d in 0..4 { let Some(p) = self.pas(b, d) else { continue }; if p.a == b || !p.par.iter().all(|q| permis(*q)) { continue; } let c = r.d[b] + self.prix(&p, dons) as f64 + evite(p.a, b); if c < r.d[p.a] - 1e-9 { r.d[p.a] = c; r.p[p.a] = (b * 4 + d) as i32; } }
        }
    }
    pub fn simple(&self, i0: usize) -> Prix { self.depuis(i0, &Dons::default(), |_| true, |_, _| 0.) }
    fn tracer(&mut self, essai: usize, h: &mut Hasard) -> bool {
        let n = LARG * self.h; let pl = PLANS[self.monde][self.n % PAR_MONDE]; let dur = self.nuit as i32; let bas = self.h as i32; self.sol = vec![b'.'; n]; self.objets = Objets::nouveau(n); self.etres.clear(); self.gouttes.clear(); *self.trajets.borrow_mut() = None;
        let dep = LARG * (self.h - 1) + 3; self.depart = dep; let arches = if self.lune { vec![3] } else { vec![h.ent(0, 2) as usize, h.ent(4, 6) as usize] }; for a in &arches { self.objets.met(*a, Genre::Arche); }
        let mut garde: HashSet<usize> = [dep, dep - LARG].into_iter().chain(arches.iter().flat_map(|a| [*a, a + LARG])).collect();
        fn prendre(c: &Clairiere, h: &mut Hasard, garde: &HashSet<usize>) -> Option<usize> { for _ in 0..60 { let i = h.ent(0, c.sol.len() as i32 - 1) as usize; if c.sol[i] == b'.' && !garde.contains(&i) && !c.objets.a(i) { return Some(i); } } None }
        // l'eau et la glace viennent par plaques, le reste est éparpillé
        for (c, mut n, g) in [(b'~', pl.eau, 3), (b'g', pl.g, 6)] { while n > 0 { let mut i = prendre(self, h, &garde); if i.is_none() { break; } let mut k = n.min(h.ent(2, g)); while k > 0 { let Some(q) = i else { break }; k -= 1; self.sol[q] = c; n -= 1; i = h.mele(&[0usize, 1, 2, 3]).into_iter().filter_map(|d| self.va(q, d, 1)).find(|q| self.sol[*q] == b'.' && !garde.contains(q)); } } }
        let murs = (n as f64 * (pl.mur + if self.typ == "noir" { 0.03 } else { 0. } - essai as f64 * 0.0002).max(0.06) + 0.5).floor() as i32; for (c, k) in [(b'#', murs), (b'f', pl.f), (b'r', pl.r), (b'c', pl.c)] { for _ in 0..k { if let Some(i) = prendre(self, h, &garde) { self.sol[i] = c; } } }
        // tout doit s'atteindre, et l'on doit toujours pouvoir ressortir
        self.oublier(); let a0 = self.simple(dep).d; if arches.iter().any(|a| a0[*a] > (bas + 6) as f64) { return false; } let bons: Vec<usize> = (0..n).filter(|i| self.sol[*i] == b'.' && !self.objets.a(*i) && *i != dep && a0[*i] < LOIN).collect();
        let vise = 13. + if dur > 0 { 11. } else { self.n as f64 } * 0.95 + (dur as f64 * 2.5).min(8.); let mut best: Option<(f64, [usize; 3], f64)> = None; let mut de: Vec<Option<Rc<Vec<f64>>>> = vec![None; n];
        for _ in 0..40 {
            let m = h.mele(&bons); if m.len() < 3 { return false; } let l = [m[0], m[1], m[2]]; if l.iter().any(|a| a0[*a] < 3.) || ecart(l[0], l[1]) < 3.5 || ecart(l[0], l[2]) < 3.5 || ecart(l[1], l[2]) < 3.5 { continue; }
            let e = l.map(|a| de[a].get_or_insert_with(|| Rc::new(self.simple(a).d)).clone()); let mut c = LOIN; for [a, b, d] in [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]] { c = c.min(a0[l[a]] + e[a][l[b]] + e[b][l[d]] + arches.iter().map(|q| e[d][*q]).fold(f64::INFINITY, f64::min)); }
            let q = (c - vise).abs(); if best.is_none_or(|b| q < b.0) { best = Some((q, l, c)); }
        }
        let Some((q, l3, c)) = best else { return false }; if q > 3. + essai as f64 * 0.1 { return false; } self.tour = c;
        match self.typ {
            "poussin" => { let (a, b) = if a0[l3[0]] > a0[l3[1]] { (l3[0], l3[1]) } else { (l3[1], l3[0]) }; self.objets.met(a, Genre::Poussin); self.objets.met(b, Genre::Nid); }
            "etoile" => { let mut l = vec![]; for k in 0..3 { let mut i = l3[k]; for d in self.simple(i).route(l3[(k + 1) % 3]) { let p = self.pas(i, d).unwrap(); l.extend(&p.par); i = p.a; } } if l.len() < 9 || l.iter().any(|i| self.objets.a(*i) || *i == dep || self.sol[*i] == b'c') { return false; } let mut s = 0; for (k, i) in l.iter().enumerate() { if ecart(*i, dep) > ecart(l[s], dep) { s = k; } } self.etoile = Some(Etoile { l, s, on: false }); }
            _ => for i in l3 { self.objets.met(i, Genre::Lampion); },
        }
        *self.trajets.borrow_mut() = None; let mut mettre = |c: &mut Self, k: Genre, loin: f64| { let i = h.mele(&bons).into_iter().find(|i| !c.objets.a(*i) && ecart(*i, dep) > loin && c.objets.l.iter().all(|(q, o)| o.k == Genre::Arche || ecart(*q, *i) > 1.2)); if let Some(i) = i { c.objets.met(i, k); } };
        let feux = if self.typ == "feu" { 3 } else { 2 } - (self.monde > 1 || dur > 0) as i32 + (self.n < 1) as i32; for _ in 0..feux { mettre(self, Genre::Braise, 2.5); } if self.typ == "coffre" { mettre(self, Genre::Coffre, 3.5); } if self.typ == "hibou" { mettre(self, Genre::Hibou, 3.); }
        // les dangers : moins dans une clairière calme, plus chaque nuit
        let calme = self.typ == "calme"; let aucun = self.gardien.is_some() || self.typ == "noir"; let nb = |n: i32, goutte: bool| if n == 0 || aucun { 0 } else if calme { n / 2 } else { n + if goutte { dur } else { (dur + 1) / 2 } }; let vide = |c: &Self, i: usize| c.libre(i) && !c.objets.a(i) && ecart(i, dep) > 2.;
        for _ in 0..nb(pl.vent, false).min(4) { for _ in 0..50 { let c = h.un(&[0, 1]); let z = h.ent(1, bas - 3); let (x, d) = if c > 0 { (LARG - 1, 3) } else { (0, 1) }; let i = z as usize * LARG + x; if !vide(self, i) || self.etres.iter().any(|q| q.i == i || q.k == "vent" && rang(q.i) == z) { continue; } if self.couloir(i, d).len() < 4 { continue; } self.sol[i] = b'#'; if !self.sain(false) { self.sol[i] = b'.'; continue; } let ph = h.ent(0, 3); self.etres.push(Etre { k: "vent", i, d, per: if dur > 1 { 3 } else { 4 }, ph, dort: 0 }); break; } }
        for _ in 0..nb(pl.pluie, false).min(4) { for _ in 0..50 { let x = h.ent(0, LARG as i32 - 1); let i = self.i(x, h.ent(1, bas - 3)).unwrap(); if !vide(self, i) { continue; } let d = h.ent(0, 3) as usize; if self.couloir(i, d).len() < 3 { continue; } self.etres.push(Etre { k: "pluie", i, d, per: 1, ph: 0, dort: 0 }); break; } }
        for k in (1..=nb(pl.papillon, false).min(4)).rev() { for _ in 0..50 { let x = h.ent(0, LARG as i32 - 1); let i = self.i(x, h.ent(0, bas - 5)).unwrap(); if !vide(self, i) || self.etres.iter().any(|q| q.i == i) { continue; } self.etres.push(Etre { k: "papillon", i, d: 0, per: 2, ph: k, dort: 0 }); break; } }
        for _ in 0..nb(pl.goutte, true) { if let Some(i) = prendre(self, h, &garde) { if !self.etres.iter().any(|q| q.i == i) { self.gouttes.push(Goutte { i, ph: h.ent(0, 2) }); garde.insert(i); } } }
        self.oublier(); self.sain(true)
    }
    /// tout s'atteint ; et, à la fin, aucune glissade n'enferme : de partout on peut ressortir
    fn sain(&self, fin: bool) -> bool {
        let d = self.simple(self.depart).d; if self.objets.l.iter().any(|o| d[o.0] > 1e8) { return false; } if !fin || !self.sol.iter().any(|s| matches!(s, b'g' | b'c')) { return true; }
        let a = self.objets.des(Genre::Arche); (0..self.sol.len()).all(|i| d[i] > 1e8 || a.contains(&i) || { let e = self.simple(i).d; a.iter().any(|a| e[*a] < 1e8) })
    }
    /// les cases balayées depuis i vers d, jusqu'au premier obstacle haut
    pub fn couloir(&self, mut i: usize, d: usize) -> Vec<usize> { let mut l = vec![]; while let Some(q) = self.va(i, d, 1).filter(|q| self.sol[*q] != b'#') { l.push(q); i = q; } l }
    /* ── Ce que fera chaque danger au prochain pas (rien n'est caché : l'affichage le montre) ── */
    pub fn souffle(&self, e: &Etre, t: i32) -> bool { (t + e.ph) % e.per == 0 }
    /// la prochaine case d'un nuage ou d'un papillon, et sa direction
    pub fn suite(&self, e: &Etre, heros: usize) -> (usize, usize) {
        if e.k == "pluie" { let mut d = e.d; for _ in 0..2 { if let Some(q) = self.va(e.i, d, 1) { if self.sol[q] != b'#' && !self.objets.est(q, Genre::Arche) { return (q, d); } } d = (d + 2) % 4; } return (e.i, d); }
        let ici = (e.i, e.d); if e.dort > 0 || (self.t + e.ph) % 2 == 0 { return ici; } let mut b = ecart(e.i, heros); let mut but = (b <= 5.).then_some(heros); for (q, o) in &self.objets.l { if o.k == Genre::Lampion && o.on { let c = ecart(e.i, *q); if c < 5. && c <= b + 0.5 { b = c; but = Some(*q); } } } let Some(but) = but.filter(|b| *b != e.i) else { return ici };
        let mut r = ici; let mut m = ecart(e.i, but); for d in 0..4 { let Some(q) = self.va(e.i, d, 1).filter(|q| self.sol[*q] != b'#') else { continue }; let c = ecart(q, but); if c < m - 0.01 { m = c; r = (q, e.d); } } r
    }
    /* ── Le gardien ── derrière un arbre ou un rocher, on est toujours à l'abri */
    pub fn abri(&self, i: usize) -> bool { i >= LARG && self.sol[i - LARG] == b'#' }
    pub fn rythme(&self) -> i32 { match self.gardien { Some("hibou") => (4 - self.nuit as i32).max(3), Some("mammouth") => 3, _ => 6 } }
    /// ce qu'il fera au temps t
    pub fn tour_(&self, t: i32) -> Tour {
        let n = self.sol.len(); let r = t % self.rythme(); let mut o = Tour { z: vec![None; n], boules: vec![], vagues: vec![], tire: false }; let touche = |i: usize| self.sol[i] != b'#' && !self.abri(i) && !self.objets.est(i, Genre::Arche); let h = || Hasard::nouveau(self.graine.wrapping_add(self.n as u64 * 31 + t as u64 * 17));
        match self.gardien {
            Some("hibou") if r == 0 => for i in 0..n { if touche(i) { o.z[i] = Some("regard"); } },
            Some("ours") if r == 0 => for i in 0..n { if touche(i) { o.z[i] = Some("ronfle"); } }, Some("ours") => o.tire = r == 3,
            Some("mammouth") => {
                let mut rouler = |mut b: Boule, z: usize| { for q in b.z + 1..=z { let i = q * LARG + b.x; if q >= self.h || self.sol[i] == b'#' { return; } b.z = q; o.z[i] = Some("boule"); } o.boules.push(b); }; for b in &self.boules { rouler(*b, b.z + 2); }
                if r == 1 { for x in h().mele(&[0usize, 1, 2, 3, 4, 5, 6]).into_iter().take(2 + self.nuit.min(2)) { rouler(Boule { id: t * 8 + x as i32, x, z: 0 }, 1); } }
            }
            Some("baleine") => {
                let mut passer = |v: Vague| { if v.z >= self.h { return; } for x in 0..LARG { let i = v.z * LARG + x; if x != v.trou && x != v.trou + 1 && touche(i) { o.z[i] = Some("vague"); } } o.vagues.push(v); }; for v in &self.vagues { passer(Vague { z: v.z + 1, ..*v }); }
                if r == 1 { passer(Vague { id: t, z: 1, trou: h().ent(0, LARG as i32 - 2) as usize }); }
            }
            _ => {}
        }
        o
    }
    /// la case où un souffle emporte celui qui est en i
    pub fn emporte(&self, i: usize, d: usize) -> Option<usize> { if self.abri(i) { return None; } self.i(col(i), rang(i) + DIRS[d].1).filter(|a| self.libre(*a) && !matches!(self.sol[*a], b'c' | b'g' | b'r') && !self.objets.est(*a, Genre::Arche)) }
    /// où sera l'étoile filante dans k pas
    pub fn ou_etoile(&self, k: i32) -> Option<usize> { let e = self.etoile.as_ref()?; let s = e.s + (1..=k).filter(|q| (self.t + q) % 4 != 0).count(); Some(e.l[s % e.l.len()]) }
    /// les cases qui feront mal au prochain pas, et par quoi
    pub fn menaces(&self, heros: usize) -> Vec<Option<Nom>> {
        let mut m = vec![None; self.sol.len()]; let t = self.t + 1; let a = self.animal;
        for e in &self.etres { if e.k == "vent" { if a != "souris" && self.souffle(e, t) { for i in self.couloir(e.i, e.d) { m[i] = Some("vent"); } } } else { let s = self.suite(e, heros).0; if e.k == "pluie" { m[s] = Some("pluie"); } else if a != "herisson" && e.dort <= 0 && !self.objets.allume(s) { m[s] = Some("papillon"); } } }
        for g in &self.gouttes { if (t + g.ph) % 3 == 0 { m[g.i] = Some("goutte"); } } if self.gardien.is_some() { for (i, k) in self.tour_(t).z.into_iter().enumerate() { if k.is_some() && !(k == Some("regard") && i == heros) && !(k == Some("ronfle") && a == "souris") { m[i] = k; } } }
        if a == "loutre" { for k in &mut m { if matches!(k, Some("pluie" | "goutte" | "vague")) { *k = None; } } } m
    }
}

/* ── Une partie : douze clairières jusqu'à la lune, puis une nouvelle nuit, plus difficile ── */
/// ce qui s'est passé pendant un pas ; les êtres sont donnés par leur numéro
#[derive(Clone, Debug)]
pub enum Ev { Froid(i32), Vu(Vec<usize>), Bocal(i32), Plus(i32, Nom, usize), Pare(Nom), Perdu(usize), Coup(Nom, i32), Pousse(usize, usize, usize), Attrape(usize), Bute(usize), Pas(usize, Rc<Trajet>, i32, Option<Nom>), Attend(i32, Option<Nom>), Ronce(usize), Souffle(usize), Bouge(usize, usize), Envole(usize, usize), Goutte(usize), File(usize, usize), Gardien(i32, Option<Nom>, bool), Secours, Eteinte, Lampion(usize, i32), Braise(usize), Poussin(usize), Nid(usize), Coffre(usize), Hibou(usize), Lune(usize), Sortie(usize) }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Fini { Eteinte, Sortie, Lune }
/// de quoi reprendre une partie au début de sa clairière
#[derive(Clone, Debug)]
pub struct Resume { pub graine: u64, pub animal: Nom, pub n: usize, pub typ: Nom, pub dons: Dons, pub max: i32, pub lampions: i32, pub passees: i32, pub reserve: i32, pub connus: Vec<Nom>, pub flamme: i32 }
pub struct Partie {
    pub graine: u64, pub animal: Nom, pub n: usize, pub typ: Nom, pub dons: Dons, pub max: i32, pub lampions: i32, pub passees: i32, pub reserve: i32, pub connus: Vec<Nom>, pub flamme: i32, pub c: Clairiere, pub i: usize, pub regard: usize, pub ev: Vec<Ev>, pub allumes: i32, pub gratuits: i32, pub pas: i32, pub suit: bool, pub fini: Option<Fini>, pub vers: Nom,
    /// un choix attend : « coffre » ou « hibou »
    pub pause: Option<Nom>, arrivee: i32, max0: i32, maxi: i32, avance: Option<usize>, esquive: i32, droit: i32, avant: usize,
}
impl Partie {
    pub fn nouvelle(graine: u64, animal: Nom, total: i32) -> Self {
        let (connus, mut max) = acquis(total); let mut dons = Dons::default(); if animal == "panda" { max += 5; } if animal == "raton" { let l: Vec<Nom> = connus.iter().copied().filter(|k| *k != "bougie").collect(); dons.plus(Hasard::nouveau(graine * 5 + 1).un(&l), 1); }
        Self::reprise(Resume { graine, animal, n: 0, typ: "simple", dons, max, lampions: 0, passees: 0, reserve: 0, connus, flamme: max })
    }
    pub fn reprise(r: Resume) -> Self {
        let c = Clairiere::nouvelle(r.n, r.typ, r.graine); let i = c.depart; let mut p = Partie { graine: r.graine, animal: r.animal, n: r.n, typ: r.typ, dons: r.dons, max: r.max, lampions: r.lampions, passees: r.passees, reserve: r.reserve, connus: r.connus, flamme: r.flamme, c, i, regard: 0, ev: vec![], allumes: 0, gratuits: 0, pas: 0, suit: false, fini: None, vers: "", pause: None, arrivee: 0, max0: 0, maxi: 0, avance: None, esquive: 0, droit: 0, avant: i };
        p.entrer(); p
    }
    pub fn don(&self, k: &str) -> i32 { self.dons.n(k) }
    pub fn resume(&self) -> Resume { Resume { graine: self.graine, animal: self.animal, n: self.n, typ: self.typ, dons: self.dons.clone(), max: if self.maxi == self.max { self.max0 } else { self.max }, lampions: self.lampions, passees: self.passees, reserve: self.reserve, connus: self.connus.clone(), flamme: self.arrivee } }
    /// `self.c` est la clairière où l'on entre
    fn entrer(&mut self) {
        let nuit = self.c.nuit as i32; self.arrivee = self.flamme; self.max0 = self.max; self.max = FIN.max(self.max - nuit); self.maxi = self.max; // après la lune, la flamme rapetisse de clairière en clairière
        self.flamme = self.flamme.min(self.max); self.i = self.c.depart; self.avant = self.i; self.regard = 0; self.avance = None; self.ev.clear(); self.allumes = 0; self.gratuits = 0; self.c.foulees = HashSet::from([self.i]); self.c.equiper(&self.dons, self.animal); self.pas = 0; self.esquive = 0; self.suit = false; self.droit = 0; self.fini = None;
        let f = froid(self.n).min(self.flamme - (7 - 2 * nuit).max(3)); if f > 0 { self.flamme -= f; self.ev.push(Ev::Froid(f)); } self.gagner(3 * self.don("gouter"), "gouter", self.i); self.voir(); self.lire(); if self.c.lune { return; }
        let mut h = Hasard::nouveau(self.graine * 31 + self.n as u64 * 977 + 5); let l = h.mele(&["feu", "coffre", "hibou", "calme", "feu", "coffre"]); let mis = if (self.n + 1) % PAR_MONDE != PAR_MONDE - 1 && h.r() < 0.8 { let m: Vec<Nom> = MISSIONS.into_iter().filter(|m| *m != self.typ).collect(); Some(h.un(&m)) } else { None }; let ou = h.ent(0, 1);
        let autre = l.iter().copied().find(|t| *t != l[0]).unwrap(); for (k, i) in self.c.objets.des(Genre::Arche).into_iter().enumerate() { self.c.objets.en_mut(i).unwrap().vers = match mis { Some(m) if k as i32 == ou => m, _ => if k > 0 { autre } else { l[0] } }; }
    }
    pub fn vue(&self) -> f64 { (if self.c.typ == "noir" { VUE_NOIR } else { VUE }) + LUNETTES * self.don("lunettes") as f64 }
    /// la carte ouvre la brume sur ce qu'on cherche
    fn lire(&mut self) { let tout = self.dons.a("carte") || self.animal == "renard"; let c = &mut self.c; let l: Vec<usize> = c.objets.l.iter().filter(|(i, o)| !c.vu[*i] && (tout || o.k == Genre::Nid || o.k == Genre::Lampion && c.typ == "noir")).map(|o| o.0).collect(); for i in &l { c.vu[*i] = true; } if !l.is_empty() { self.ev.push(Ev::Vu(l)); } }
    fn voir(&mut self) {
        let mut d = vec![(self.i, self.vue())]; let c = &mut self.c; let loin = self.dons.a("miroir") || c.typ == "noir"; for (i, o) in &c.objets.l { if o.on && o.k != Genre::Poussin { d.push((*i, if o.k == Genre::Lampion && loin { MIROIR } else { VUE })); } } if c.etoile.as_ref().is_some_and(|e| !e.on) { d.push((c.ou_etoile(0).unwrap(), 1.1)); }
        let mut neuf = vec![]; for (i0, r) in d { for i in 0..c.vu.len() { if !c.vu[i] && ecart(i, i0) <= r { c.vu[i] = true; neuf.push(i); } } } if !neuf.is_empty() { self.ev.push(Ev::Vu(neuf)); }
    }
    fn gagner(&mut self, n: i32, d: Nom, i: usize) { if n <= 0 { return; } let a = self.flamme; self.flamme = self.max.min(a + n); let r = (RESERVE * self.don("bocal") - self.reserve).min(a + n - self.flamme); if r > 0 { self.reserve += r; self.ev.push(Ev::Bocal(self.reserve)); } if self.flamme > a { self.ev.push(Ev::Plus(self.flamme - a, d, i)); } }
    fn perdre(&mut self, n: i32) { self.flamme -= n; if self.flamme <= 0 && self.reserve != 0 { let r = self.reserve.min(3 - self.flamme); self.reserve -= r; self.flamme += r; self.ev.push(Ev::Bocal(self.reserve)); } }
    fn coup(&mut self, k: Nom) {
        let air = matches!(k, "vent" | "ronfle"); let eau = matches!(k, "pluie" | "goutte" | "vague"); if self.animal == "souris" && air || self.animal == "loutre" && eau { self.ev.push(Ev::Pare(self.animal)); return; }
        if air && self.dons.a("moulin") { self.gratuits = 4; self.ev.push(Ev::Pare("moulin")); return; } if air && self.dons.a("cape") { self.ev.push(Ev::Pare("cape")); return; } if eau && self.dons.a("parapluie") { self.ev.push(Ev::Pare("parapluie")); return; }
        if k == "papillon" && (self.dons.a("grelot") || self.animal == "herisson") { self.gagner(2 * self.don("grelot"), "grelot", self.i); if self.animal == "herisson" { self.gagner(3, "herisson", self.i); } return; } if self.animal == "chat" && self.esquive < 2 { self.esquive += 1; self.ev.push(Ev::Pare("chat")); return; }
        if k == "ronfle" { self.pousser(2); } if self.suit { if let Some(i) = [self.i, self.avant].into_iter().find(|q| !self.c.objets.a(*q)) { self.suit = false; self.c.objets.met(i, Genre::Poussin); self.ev.push(Ev::Perdu(i)); } }
        let n = cout(k) + self.n as i32 / 5; self.ev.push(Ev::Coup(k, n)); self.perdre(n);
    }
    /// un souffle emporte d'une case, sans rien coûter
    fn pousser(&mut self, d: usize) { let Some(a) = self.c.emporte(self.i, d) else { return }; let de = self.i; self.i = a; self.c.foulees.insert(a); self.ev.push(Ev::Pousse(de, a, d)); self.ramasser(); }
    fn reussir(&mut self, n: i32, i: usize, quoi: Nom) { let plus = n - self.allumes; if plus > 0 { self.allumes = n; self.lampions += plus; } if n == 3 { self.gagner(MERCI, quoi, i); self.gagner(6 * self.don("guirlande"), "guirlande", i); } }
    fn prendre_etoile(&mut self) { self.c.etoile.as_mut().unwrap().on = true; self.ev.push(Ev::Attrape(self.i)); self.reussir(3, self.i, "etoile"); }
    /// un pas dans la direction d, ou rien pour attendre ; `ev` dit ce qui s'est passé
    pub fn jouer(&mut self, d: Option<usize>) {
        self.ev.clear(); if self.fini.is_some() || self.pause.is_some() { return; } let mut p = None; if let Some(d) = d { self.regard = d; p = self.c.pas(self.i, d); if p.is_none() { self.ev.push(Ev::Bute(d)); return; } }
        let mut prix = p.as_ref().map_or(1, |p| self.c.prix(p, &self.dons)); self.pas += 1; let gel = gel(self.c.nuit); self.droit = if p.is_some() && d == self.avance { self.droit + 1 } else { 1 }; self.avance = d; let mut offert = match &p { Some(p) => self.c.offert(p, &self.dons), None => self.dons.a("coussin").then_some("coussin") }; if p.is_none() && offert.is_some() { prix = 0; }
        if prix > 0 { if self.gratuits > 0 { self.gratuits -= 1; offert = Some("moulin"); } else if self.animal == "lapin" && self.pas <= ELAN_LAPIN { offert = Some("lapin"); } else if self.dons.a("lieues") && p.is_some() && self.droit % ELAN == 0 { offert = Some("lieues"); } else if self.dons.a("veilleuse") && self.flamme < 6 && self.pas % 2 != 0 { offert = Some("veilleuse"); } if offert.is_some() { prix -= 1; } }
        if gel > 0 && p.is_some() && self.pas % gel == 0 { prix += (self.c.nuit as i32 - 3).max(1); } let de = self.i; self.avant = de; match &p { Some(p) => { self.i = p.a; self.c.foulees.extend(&p.par); self.ev.push(Ev::Pas(de, p.clone(), prix, offert)); } None => self.ev.push(Ev::Attend(prix, offert)) } self.perdre(prix);
        if let Some(p) = &p { for i in [p.par[0], p.a] { if self.c.sol[i] == b'r' { self.c.sol[i] = b'.'; self.ev.push(Ev::Ronce(i)); self.gagner(3 * self.don("confiture"), "confiture", i); if self.animal == "herisson" { self.gagner(3, "herisson", i); } } } }
        self.ramasser(); let libre = |c: &Clairiere| c.etoile.as_ref().is_some_and(|e| !e.on); if libre(&self.c) { let q = self.c.ou_etoile(0).unwrap(); if p.as_ref().map_or(q == self.i, |p| p.par.contains(&q)) { self.prendre_etoile(); } }
        if let Some(o) = self.c.objets.en(self.i).copied().filter(|o| o.k == Genre::Arche) { self.voir(); self.sortir(o); return; }
        // puis tout le reste avance d'un pas
        let c = &mut self.c; let s: Vec<_> = c.etres.iter().map(|e| c.suite(e, de)).collect(); c.t += 1; let t = c.t;
        for k in 0..c.etres.len() { let e = c.etres[k]; if e.k == "vent" { if c.souffle(&e, t) { self.ev.push(Ev::Souffle(k)); } continue; } let q = &mut c.etres[k]; (q.i, q.d) = s[k]; if q.dort > 0 { q.dort -= 1; } if e.i != q.i { self.ev.push(Ev::Bouge(k, e.i)); } }
        let mut coups: Vec<Nom> = vec![]; let mut touche = |k: Nom| if !coups.contains(&k) { coups.push(k) }; let ici = self.i;
        for k in 0..c.etres.len() { let e = c.etres[k]; match e.k { "vent" => if c.souffle(&e, t) && c.couloir(e.i, e.d).contains(&ici) { touche("vent"); }, "pluie" => if e.i == ici { touche("pluie"); }, _ => if e.dort <= 0 && e.i == ici && !c.objets.allume(e.i) { touche("papillon"); c.etres[k].dort = 6; let l: Vec<usize> = (0..c.sol.len()).filter(|i| c.libre(*i) && ecart(*i, ici) > 3.5 && !c.objets.a(*i)).collect(); if !l.is_empty() { c.etres[k].i = l[(t as usize * 7 + ici) % l.len()]; self.ev.push(Ev::Envole(k, e.i)); } } } }
        for g in &c.gouttes { if (t + g.ph) % 3 == 0 { self.ev.push(Ev::Goutte(g.i)); if g.i == ici { touche("goutte"); } } }
        if libre(&self.c) { let av = self.c.ou_etoile(0).unwrap(); if t % 4 != 0 { self.c.etoile.as_mut().unwrap().s += 1; } let i = self.c.ou_etoile(0).unwrap(); if i != av { self.ev.push(Ev::File(av, i)); } if i == self.i || av == self.i && i == de { self.prendre_etoile(); } }
        if self.c.gardien.is_some() { let g = self.c.tour_(t); let k = g.z[self.i]; self.ev.push(Ev::Gardien(t, g.quoi(), g.tire)); self.c.boules = g.boules; self.c.vagues = g.vagues; if let Some(k) = k.filter(|k| *k != "regard" || p.is_some()) { coups.push(k); } if g.tire && self.animal != "souris" && !self.dons.a("cape") { self.pousser(0); } }
        for k in coups { self.coup(k); } self.voir(); if self.flamme <= 0 { self.flamme = 0; if self.dons.a("secours") { self.dons.plus("secours", -1); self.gagner(10, "secours", self.i); self.ev.push(Ev::Secours); } else { self.pause = None; self.fini = Some(Fini::Eteinte); self.ev.push(Ev::Eteinte); } }
    }
    /// ce que l'on trouve
    fn ramasser(&mut self) {
        for i in self.c.objets.cases() {
            let o = *self.c.objets.en(i).unwrap(); let e = ecart(i, self.i); let loin = if o.k == Genre::Lampion && self.dons.a("luciole") || o.k == Genre::Braise && self.dons.a("soufflet") { 2. } else { 0. }; if e > loin || o.on || o.k == Genre::Arche || e > 0. && !self.c.vu[i] { continue; } let nuit = self.c.nuit as i32; let mut on = true;
            match o.k {
                Genre::Lampion => { self.allumes += 1; self.lampions += 1; self.ev.push(Ev::Lampion(i, self.allumes)); self.gagner((LAMPION[self.c.monde] - nuit).max(0) + 2 * self.don("allumettes"), "lampion", i); if self.allumes == 3 { self.gagner(6 * self.don("guirlande"), "guirlande", i); } }
                Genre::Braise => { if self.flamme >= self.max && self.reserve >= RESERVE * self.don("bocal") { continue; } self.ev.push(Ev::Braise(i)); self.gagner(if self.dons.a("buche") { self.max } else { (BRAISE - 2 * nuit).max(1) + if self.animal == "souris" { 3 } else { 0 } }, "braise", i); }
                Genre::Poussin => { self.c.objets.ote(i); self.suit = true; self.ev.push(Ev::Poussin(i)); self.reussir(1, i, ""); on = false; }
                Genre::Nid => if self.suit { self.suit = false; self.ev.push(Ev::Nid(i)); self.reussir(3, i, "nid"); } else { on = false; },
                Genre::Coffre => { self.pause = Some("coffre"); self.ev.push(Ev::Coffre(i)); } Genre::Hibou => { self.pause = Some("hibou"); self.ev.push(Ev::Hibou(i)); } Genre::Arche => {}
            }
            if on { self.c.objets.en_mut(i).unwrap().on = true; }
        }
    }
    fn sortir(&mut self, o: Objet) { self.passees += 1; self.vers = if o.vers.is_empty() { "simple" } else { o.vers }; if self.flamme <= 0 { self.flamme = 1; } if self.c.gardien.is_some() { self.gagner(MERCI, "gardien", self.i); } self.fini = Some(if self.c.lune { Fini::Lune } else { Fini::Sortie }); self.ev.push(if self.c.lune { Ev::Lune(self.i) } else { Ev::Sortie(self.i) }); }
    /// de quoi choisir : autant de cadeaux que de lampions allumés
    pub fn cartes(&self) -> i32 { self.allumes + (self.c.gardien.is_some() || self.c.typ == "noir" && self.allumes == 3) as i32 }
    /// des familles différentes, pour un vrai choix
    pub fn offre(&self, nb: i32, sel: u64) -> Vec<Nom> {
        if nb <= 0 { return vec![]; } let mut h = Hasard::nouveau(self.graine * 13 + self.n as u64 * 7177 + sel * 91 + 3); let m = self.c.monde; let k = if self.n % PAR_MONDE == PAR_MONDE - 1 { (m + 1) % 4 } else { m };
        let mut p: Vec<(&Cadeau, f64)> = self.connus.iter().filter_map(|c| cadeau(c)).filter(|c| self.don(c.k) < c.n && !self.dons.a(c.sans) && !sans(self.animal).contains(&c.k)).map(|c| { let w = if c.k == "bougie" { 0.9 } else if c.ou.is_empty() { 1. } else if c.ou.contains(&k) { 1.1 } else if c.ou.contains(&((k + 1) % 4)) { 0.45 } else { 0.12 }; (c, libm::pow(h.r(), 1. / w)) }).collect(); p.sort_by(|a, b| b.1.total_cmp(&a.1));
        let mut o = vec![]; let mut vues: Vec<Nom> = vec![]; while (o.len() as i32) < nb + self.don("trefle") && !p.is_empty() { let q = p.iter().position(|c| !vues.contains(&c.0.f)).unwrap_or_else(|| { vues.clear(); 0 }); let c = p.remove(q).0; vues.push(c.f); o.push(c.k); } o
    }
    pub fn prendre(&mut self, c: Nom) { self.dons.plus(c, 1); self.ev.clear(); if c == "bougie" { self.max += 4; self.gagner(4, "bougie", self.i); } self.c.equiper(&self.dons, self.animal); self.voir(); self.lire(); self.pause = None; }
    pub fn troquer(&mut self, c: Nom) { self.flamme = (self.flamme - TROC).max(1); self.prendre(c); }
    pub fn suivante(&mut self) { self.n += 1; self.typ = if self.vers.is_empty() { "simple" } else { self.vers }; self.vers = ""; self.pause = None; self.c = Clairiere::nouvelle(self.n, self.typ, self.graine); self.entrer(); }
}

/* ── Le joueur automatique : il ne sait que ce qui est éclairé. adresse de 0 à 1 : voit-il les dangers, compte-t-il ses pas ? ── */
pub const VALEUR: [Nom; 27] = ["secours", "pelote", "lieues", "buche", "plume", "allumettes", "bougie", "gouter", "guirlande", "luciole", "nuage", "lunettes", "miroir", "trefle", "veilleuse", "moulin", "bocal", "parapluie", "carte", "soufflet", "cape", "bottes", "grelot", "ressorts", "patins", "confiture", "coussin"];
/// le meilleur d'une offre, selon lui
pub fn meilleur(l: &[Nom]) -> Option<Nom> { l.iter().copied().min_by_key(|c| VALEUR.iter().position(|v| v == c)) }
pub fn robot(p: &mut Partie, adresse: f64, r: &mut dyn FnMut() -> f64) -> Option<usize> {
    let soin = r() < 0.35 + adresse * 0.65; let ici = p.i; let marge = 1. + adresse * 2.5; let vue = p.vue(); let c = &p.c; let m = c.menaces(ici); let mut arches = c.objets.des(Genre::Arche); let pelote = if p.dons.a("pelote") { 0.2 } else { 0. };
    let prix = c.depuis(ici, &p.dons, |i| c.vu[i] || c.objets.est(i, Genre::Arche), |a, de| if soin && de == ici && m[a].is_some() { 5. } else { 0. } + pelote);
    let mut sorties = c.sorties.clone(); let mut sortie = |i: usize| *sorties[i].get_or_insert_with(|| { let d = c.depuis(i, &p.dons, |_| true, |_, _| 0.).d; arches.iter().map(|a| if d[*a] < 1e8 { d[*a] } else { ecart(i, *a) + 4. }).fold(f64::INFINITY, f64::min) }); let mut l: Vec<(f64, usize)> = vec![]; let flamme = p.flamme as f64;
    for i in 0..c.vu.len() {
        let d = prix.d[i]; if d > 1e8 || i == ici { continue; } let o = c.objets.en(i); let braise = o.is_some_and(|o| o.k == Genre::Braise);
        let v = match o.map(|o| (o.k, o.on)) { Some((Genre::Lampion, false)) => 14., Some((Genre::Braise, false)) => if p.max - p.flamme >= 5 { 13. } else { -9. }, Some((Genre::Coffre, false)) => 16., Some((Genre::Poussin, _)) => 15., Some((Genre::Nid, _)) if p.suit => 18., Some((Genre::Hibou, false)) => if p.flamme > 14 { 10. } else { -9. }, None if p.allumes < 3 => (0..c.vu.len()).filter(|j| !c.vu[*j] && ecart(i, *j) <= vue).count() as f64 * 1.3, _ => 0. }; if v <= 0. { continue; }
        let reste = flamme + p.reserve as f64 - d + if braise { BRAISE as f64 } else { 0. } - sortie(i); if reste < marge && !(braise && d < flamme) && r() < 0.85 + adresse * 0.15 { continue; } l.push((v / (d + 2.) * if c.but == Some(i) { 1.5 } else { 1. }, i));
    }
    let mut attendre = false; if c.etoile.as_ref().is_some_and(|e| !e.on) && p.pas < 60 { for k in 1..40 { let i = c.ou_etoile(k).unwrap(); if if i == ici { k < 6 } else { prix.d[i] <= k as f64 } { if flamme - k as f64 - sortie(i) < marge { break; } if i == ici { attendre = true; } else { l.push((99., i)); } break; } } }
    p.c.sorties = sorties; if attendre { return None; }
    // passé 90 pas, il sort : un pas gratuit ne doit pas le faire tourner en rond, et il ne change plus d'arche
    l.sort_by(|a, b| b.0.total_cmp(&a.0)); p.c.but = if p.pas > 90 { None } else { l.first().map(|l| l.1) }; let but = p.c.but.unwrap_or_else(|| { arches.sort_by(|a, b| prix.d[*a].total_cmp(&prix.d[*b])); arches[0] });
    if p.pas > 90 || prix.d[but] > 1e8 { let t = p.c.depuis(ici, &p.dons, |_| true, |_, _| 0.); arches.sort_by(|a, b| t.d[*a].total_cmp(&t.d[*b])); let a = if p.pas > 90 { *p.c.cible.get_or_insert(arches[0]) } else { arches[0] }; return t.route(a).first().copied(); }
    let d = *prix.route(but).first()?; let a = p.c.pas(ici, d)?.a; if soin && m[a].is_some() && m[ici].is_none() && !p.c.objets.est(a, Genre::Arche) { return None; } Some(d)
}

/// une partie entière jouée par un robot
pub fn jouer(graine: u64, adresse: f64, total: i32, plafond: i32, animal: Nom, mut suivre: impl FnMut(&Partie)) -> (Partie, i32) {
    let mut h = Hasard::nouveau(graine * 3 + 1); let mut p = Partie::nouvelle(graine, animal, total); let mut pas = 0; let prendre = |p: &Partie, h: &mut Hasard, n: i32, s: u64| { let l = p.offre(n, s); if l.is_empty() { None } else if h.r() < adresse { meilleur(&l) } else { Some(h.un(&l)) } };
    while p.passees < plafond { let d = robot(&mut p, adresse, &mut || h.r()); p.jouer(d); suivre(&p); pas += 1; assert!(pas <= 20000, "robot perdu, graine {graine}"); if p.fini == Some(Fini::Eteinte) { break; } if let Some(q) = p.pause { match prendre(&p, &mut h, 3, 7) { Some(k) if q == "coffre" => p.prendre(k), Some(k) if p.flamme > 9 => p.troquer(k), _ => p.pause = None } } if p.fini.is_some() { let n = p.cartes(); if let Some(k) = prendre(&p, &mut h, n, 0) { p.prendre(k); } p.suivante(); } }
    (p, pas)
}
