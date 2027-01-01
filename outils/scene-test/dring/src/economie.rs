//! Tout ce qui se passe dans l'épicerie, sans affichage : marcher, porter, pousser, fabriquer, vendre, agrandir, clients, aides et imprévus. Le hasard est tiré dans un ordre fixe : même graine, même partie.
use crate::{boutiques::*, chemins::*};
pub const MAIN: f64 = 0.11; // secondes entre deux objets pris ou posés
pub const PORTEE: f64 = 0.78; // distance au bord d'un meuble pour s'en servir
pub const BRAS: [usize; 5] = [4, 6, 8, 10, 13]; const PAS: [f64; 3] = [3.5, 4.0, 4.5]; const AIDE_BRAS: [usize; 3] = [4, 6, 9]; const AIDE_PAS: [f64; 2] = [2.5, 3.2]; // améliorations successives
const ETAL: [i32; 3] = [8, 11, 14]; const PRIX_ETAL: [f64; 3] = [1., 1.2, 1.4]; pub const ATELIER: [i32; 2] = [8, 8]; const POUSSE: [f64; 3] = [1., 0.72, 0.52];
const ATTENTE: f64 = 48.; // patience d'un client devant un étal vide
const EVENEMENT: [f64; 3] = [95., 60., 85.]; // premier imprévu, puis entre deux
pub const CLIENTS: [&str; 12] = ["chat", "ours", "lapin", "cochon", "panda", "renard", "pingouin", "raton", "lion", "koala", "souris", "loutre"];
const IMPREVUS: [Imprevu; 5] = [Imprevu::Pointe, Imprevu::Livraison, Imprevu::Souris, Imprevu::Vedette, Imprevu::Pluie];
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Imprevu { Pointe, Livraison, Souris, Vedette, Pluie }
/// un meuble, par son rang dans `Epicerie::meubles`, ou la caisse livrée, par son numéro
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Ref { M(usize), Caisson(u32) }
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Qui { Joueur, Aide(usize) }
/// ce qui vient de se passer : à montrer, à faire entendre
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Evt { Agrandi(usize), Zones, /// `entree` : dans l'entrée d'un atelier
    Pose { qui: Qui, m: usize, b: usize, entree: bool }, Prend { qui: Qui, m: Ref, b: usize }, Caisson(bool), Miam(Option<usize>), Gagne { v: f64, x: f64, z: f64 }, Ramasse { v: f64, m: usize }, Piece { v: f64, x: f64, z: f64, n: u32 }, Verse { p: usize, q: f64 },
    Entre(u32), Dring(u32), Achete { c: u32, m: usize, b: usize }, Rale(u32), Renonce(u32), Paie { c: u32, m: usize, v: f64 }, Vedette { c: u32, ravi: bool }, Ravi(u32), Boude(u32), Sorti(u32), Pointe, Calme, Celebre(u32), Pluie, Souris, Attrape { x: f64, z: f64 }, Chipe, Trou, Mur(usize), Enfourne(usize), Pret(usize) }
#[derive(Clone, Debug)] pub struct Meuble { pub p: Poste, /// son rang dans les postes de la boutique
    pub i: usize, /// de 0 à 1 : il vient d'apparaître
    pub ne: f64, pub t: f64, pub n: i32, /// dans l'entrée d'un atelier
    pub e: i32, pub actif: bool, pub fait: f64, /// une caisse : sa file, ses pièces, où se tenir, qui la tient
    pub gens: Vec<u32>, pub tas: f64, pub poste: [f64; 2], pub plateau: [f64; 2], pub aide: Option<usize>, pub sert: f64, pub present: bool, acces: [Option<(u32, [f64; 2])>; 3] }
#[derive(Clone, Copy, PartialEq, Debug)] pub struct Tache { de: Option<Ref>, vers: Option<usize>, b: usize, u: f64, phase: u8, porc: bool }
#[derive(Clone, Debug)] pub struct Aide { pub id: u32, pub m: Marche, pub quoi: Quoi, pub pile: Vec<usize>, pub tache: Option<Tache>, pub pause: f64, main: f64, long: f64, attente: f64, evite: Option<(Ref, f64)>, prendre: bool, pub caisse: Option<usize>, pub i: usize }
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)] pub enum Etat { Vient, Attend, File, #[default] Part }
#[derive(Clone, Copy, PartialEq, Debug)] pub struct Envie { pub b: usize, pub q: i32, pub a: i32 }
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Manie { Danse, Dort, Chante, Tourne, Saute }
#[derive(Clone, Debug, Default)] pub struct Client { pub id: u32, pub espece: usize, pub m: Marche, pub t: f64, pub envies: Vec<Envie>, pub sac: Vec<usize>, pub du: f64, pub etat: Etat, pub patience: f64, pub v: f64, pub ph: f64, pub manie: Option<Manie>, pub vedette: bool, pub fete: bool, main: f64, pub arrive: bool, /// le meuble qu'il regarde
    pub regarde: Option<usize>, pub rale: bool, pub rate: u32, pub ravi: bool, pub danse: f64, sortie: [f64; 2], caisse: usize, pub rang: usize, place: Option<(usize, u32, [f64; 2])>, fini: bool }
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Vol { Vient, Grignote, Fuit, Prise }
#[derive(Clone, Debug)] pub struct Souris { pub id: u32, pub m: Marche, pub vise: usize, pub etat: Vol, pub t: f64, pub butin: Option<usize> }
#[derive(Clone, Debug)] pub struct Caisson { pub n: u32, pub x: f64, pub z: f64, pub bien: usize, pub reste: i32, acces: Option<(u32, [f64; 2])> }
#[derive(Clone, Copy, Debug)] pub struct Sol { pub x: f64, pub z: f64, pub v: f64, pub t: f64, pub id: u32 }
#[derive(Clone, Copy, PartialEq, Debug, Default)] pub struct Stats { pub ravis: f64, pub boudeurs: f64, pub vendus: f64, pub gagne: f64, pub temps: f64 }
/// ce qui est gardé d'une partie à l'autre
#[derive(Clone, Debug, Default)] pub struct Garde { pub faits: Vec<String>, pub paye: Vec<(String, f64)>, pub etoiles: u32, pub stats: Stats, pub bourse: f64 }
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum But { Achat(usize), Tas, Caisse, Cueillir(Ref), Poser(usize), Porc }
#[derive(Clone, Copy, PartialEq, Debug)] pub struct Conseil { pub x: f64, pub z: f64, pub quoi: But }
#[derive(Default)] struct Bot { c: Option<Conseil>, ch: Option<Vec<[f64; 2]>>, v: u32, age: f64, pause: f64, cueille: Option<Ref> }
/// un petit hasard (mulberry32), le même que celui des robots d'origine
#[derive(Clone, Copy, Debug)] pub struct Alea(pub u32);
impl Alea { pub fn un(&mut self) -> f64 { self.0 = self.0.wrapping_add(0x6D2B79F5); let n = self.0; let mut t = (n ^ (n >> 15)).wrapping_mul(1 | n); t = t.wrapping_add((t ^ (t >> 7)).wrapping_mul(61 | t)) ^ t; (t ^ (t >> 14)) as f64 / 4294967296. } pub fn entre(&mut self, a: f64, b: f64) -> f64 { a + self.un() * (b - a) } pub fn rang(&mut self, n: usize) -> usize { (self.un() * n as f64) as usize } }
pub fn rond(v: f64) -> f64 { (v + 0.5).floor() }
pub fn arrondi(v: f64) -> f64 { let v = v.max(5.); let p = 10f64.powi((libm::log10(v).floor() as i32 - 1).max(0)); rond(v / p) * p }

pub struct Epicerie { pub b: &'static Boutique, /// ceux de la boutique, puis l'étoile, qu'on agrandit sans fin
    pub postes: Vec<Poste>, /// rangs des postes acquis, dans l'ordre
    pub faits: Vec<usize>, pub paye: Vec<f64>, pub stats: Stats, pub meubles: Vec<Meuble>, pub j: Marche, pub pile: Vec<usize>, pub aides: Vec<Aide>, pub clients: Vec<Client>, pub sols: Vec<Sol>, pub c: Chemins, pub t: f64, pub etoiles: u32, pub bourse: f64, pub heure: Option<f64>, pub souris: Option<Souris>, pub caisson: Option<Caisson>, pub vedette: Option<u32>, /// les trois prochains agrandissements
    pub zones: Vec<usize>, /// celui où coulent les pièces
    pub paie: Option<usize>, pub immobile: f64, pub alea: Alea, pub evts: Vec<Evt>, nid: u32, arrive: f64, prochain: f64, dernier: Option<Imprevu>, main: f64, etoile: bool, bot: Bot, combien: [usize; 12] }
impl Epicerie {
    pub fn nouvelle(rang: usize, garde: &Garde, graine: u32) -> Epicerie {
        let b = &BOUTIQUES[rang]; let mut postes = b.postes.to_vec(); postes.push(Poste { id: "etoile", quoi: Quoi::Etoile, x: b.depart[0], z: b.depart[1], ..VIDE }); let mut faits: Vec<usize> = (0..LIBRES).collect(); for f in &garde.faits { if let Some(i) = b.postes.iter().position(|p| p.id == f) { if !faits.contains(&i) { faits.push(i); } } }
        let paye = postes.iter().map(|p| garde.paye.iter().find(|x| x.0 == p.id).map_or(0., |x| x.1)).collect(); let mut e = Epicerie { b, postes, faits, paye, stats: garde.stats, meubles: vec![], j: Marche::en(b.depart[0], b.depart[1]), pile: vec![], aides: vec![], clients: vec![], sols: vec![], c: Chemins::nouveau(b), t: 0., etoiles: garde.etoiles, bourse: garde.bourse, heure: None, souris: None, caisson: None, vedette: None, zones: vec![], paie: None, immobile: 0., alea: Alea(graine), evts: vec![], nid: 0, arrive: 2., prochain: EVENEMENT[0], dernier: None, main: 0., etoile: false, bot: Bot::default(), combien: [0; 12] };
        e.compter(); for tard in [false, true] { for i in 0..b.postes.len() { if e.faits.contains(&i) && (e.postes[i].quoi == Quoi::Caissier) == tard { e.poser(i, false); } } } e.refaire(); e.zones = e.zones_(); e
    }
    fn compter(&mut self) { self.combien = [0; 12]; for i in &self.faits { self.combien[self.postes[*i].quoi as usize] += 1; } }
    pub fn niveau(&self, q: Quoi) -> usize { self.combien[q as usize] }
    pub fn total(&self) -> usize { self.b.postes.len() - LIBRES } pub fn agrandis(&self) -> usize { self.faits.len() - LIBRES + self.etoiles as usize }
    /* ── Sol praticable ── */
    pub fn ouvertes(&self) -> Vec<&'static str> { self.b.ouvertes.iter().copied().chain(self.faits.iter().filter(|i| self.postes[**i].g == Genre::Salle).map(|i| self.postes[*i].id)).collect() }
    fn refaire(&mut self) { let mut l: Vec<[f64; 4]> = self.meubles.iter().filter(|m| m.p.w > 0.).map(|m| [m.p.x, m.p.z, m.p.w / 2., m.p.d / 2.]).collect(); l.push([self.b.porc[0], self.b.porc[1], 0.38, 0.32]); if let Some(c) = &self.caisson { l.push([c.x, c.z, 0.5, 0.45]); } let o = self.ouvertes(); self.c.refaire(self.b, &o, l); }
    /* ── Mise en place d'un poste acheté ── */
    fn poser(&mut self, i: usize, neuf: bool) {
        let p = self.postes[i]; if p.g == Genre::Plus && !matches!(p.quoi, Quoi::Deco | Quoi::Porteur | Quoi::Caissier) { return; }
        if matches!(p.quoi, Quoi::Porteur | Quoi::Caissier) { self.nid += 1; let mut a = Aide { id: self.nid, m: Marche::en(p.x, p.z), quoi: p.quoi, pile: vec![], tache: None, pause: 0., main: 0., long: 0., attente: 0., evite: None, prendre: false, caisse: None, i }; if !p.caisse.is_empty() { let k = self.meubles.iter().position(|m| m.p.id == p.caisse).unwrap(); let m = &mut self.meubles[k]; a.m.x = m.poste[0]; a.m.z = m.poste[1]; a.caisse = Some(k); m.aide = Some(self.aides.len()); } self.aides.push(a); return; }
        let mut m = Meuble { p, i, ne: if neuf { 0. } else { 1. }, t: 0., n: 0, e: 0, actif: false, fait: 0., gens: vec![], tas: 0., poste: [0.; 2], plateau: [0.; 2], aide: None, sert: 0., present: false, acces: [None; 3] };
        match p.g { Genre::Source => m.n = if neuf { 1 } else { p.max as i32 }, Genre::Etal => m.n = if neuf { 0 } else { 4.min(2 + self.alea.rang(3) as i32) }, Genre::Atelier => m.n = if neuf { 0 } else { 2 }, Genre::Caisse => { let c = self.b.postes.iter().find(|q| q.caisse == p.id).unwrap(); m.poste = [c.x, c.z]; let dx = p.file[0][0] - p.x; m.plateau = p.plateau.unwrap_or([p.x - if dx > 0. { 1. } else if dx < 0. { -1. } else { 0. } * 1.15, p.z]); } _ => {} } self.meubles.push(m);
    }
    /* ── Agrandir ── */
    fn zones_(&mut self) -> Vec<usize> { let n = self.b.postes.len(); let fait = |id: &str| self.faits.iter().any(|i| self.postes[*i].id == id); let l: Vec<usize> = (0..n).filter(|i| !self.faits.contains(i) && self.postes[*i].apres.iter().all(|a| fait(a))).take(3).collect(); if !l.is_empty() { return l; } if !self.etoile { self.etoile = true; self.postes[n].prix = arrondi(self.postes[n - 1].prix * libm::pow(1.12, self.etoiles as f64)); } vec![n] }
    pub fn demi_zone(&self, i: usize) -> [f64; 2] { let p = &self.postes[i]; if p.w > 0. && !(p.quoi == Quoi::Deco && (p.id.ends_with('4') || p.id.ends_with('5'))) { [(p.w / 2.).max(0.55) + 0.12, (p.d / 2.).max(0.5) + 0.12] } else { [0.72; 2] } }
    fn sur_zone(&self, i: usize, x: f64, z: f64) -> bool { let [a, b] = self.demi_zone(i); let p = &self.postes[i]; (x - p.x).abs() < a && (z - p.z).abs() < b }
    pub fn acheter(&mut self, i: usize) {
        self.paye[i] = 0.; if self.postes[i].quoi == Quoi::Etoile { self.etoiles += 1; self.etoile = false; if let Some(c) = &mut self.bot.c { c.quoi = But::Porc; } self.evts.push(Evt::Agrandi(i)); self.zones = self.zones_(); return; }
        self.faits.push(i); self.compter(); self.poser(i, true); self.zones = self.zones_(); self.refaire(); self.degager(); self.evts.push(Evt::Agrandi(i)); self.evts.push(Evt::Zones);
    }
    fn degager(&mut self) { let c = &self.c; for a in std::iter::once(&mut self.j).chain(self.aides.iter_mut().map(|a| &mut a.m)) { if !c.libre(a.x, a.z, 0.3, false) { [a.x, a.z] = c.proche(a.x, a.z); } } }
    /* ── Portée ── */
    pub fn capa(&self, qui: Qui) -> usize { match qui { Qui::Joueur => BRAS[self.niveau(Quoi::Bras)], _ => AIDE_BRAS[self.niveau(Quoi::AideCap)] } } pub fn cap_etal(&self) -> i32 { ETAL[self.niveau(Quoi::Etalage)] } pub fn valeur(&self, b: usize) -> f64 { BIENS[b].p * PRIX_ETAL[self.niveau(Quoi::Etalage)] * (1. + 0.03 * self.etoiles as f64) }
    /// un geste : poser ou prendre un objet ; vrai s'il a eu lieu. `cible` limite un aide à sa tâche
    fn geste(&mut self, qui: Qui, cible: Option<Ref>) -> bool {
        #[derive(Clone, Copy)] enum G { Garnir(usize), Nourrir(usize), Prendre(usize), Ouvrir } let (x, z, prendre) = match qui { Qui::Joueur => (self.j.x, self.j.z, false), Qui::Aide(k) => (self.aides[k].m.x, self.aides[k].m.z, self.aides[k].prendre) }; let plein; let (cap, mut mieux, mut dm) = (self.cap_etal(), None, 9.); { let pile = match qui { Qui::Joueur => &self.pile, Qui::Aide(k) => &self.aides[k].pile }; plein = pile.len() >= self.capa(qui);
        let mut vu = |g: G, d: f64| if d < dm { dm = d; mieux = Some(g); };
        for (i, m) in self.meubles.iter().enumerate() { if cible.is_some_and(|c| c != Ref::M(i)) || (m.p.x - x).abs() > 3. || (m.p.z - z).abs() > 3. { continue; } let l = m.p.w / 2.;
            match m.p.g { Genre::Etal if m.n < cap && pile.contains(&m.p.bien) => { let d = bord(m, x, z, -l, l); if d < PORTEE { vu(G::Garnir(i), d - 2.); } }
                Genre::Atelier => { if m.e < ATELIER[0] && pile.contains(&m.p.de) { let d = bord(m, x, z, -l, 0.); if d < PORTEE { vu(G::Nourrir(i), d - 2.); } } if m.n > 0 && !plein && (cible.is_none() || prendre) { let d = bord(m, x, z, 0., l); if d < PORTEE { vu(G::Prendre(i), d); } } }
                Genre::Source if m.n > 0 && !plein => { let d = bord(m, x, z, -l, l); if d < PORTEE { vu(G::Prendre(i), d); } } _ => {} } }
        if let Some(c) = &self.caisson { if !plein && cible.is_none_or(|t| t == Ref::Caisson(c.n)) && long(c.x - x, c.z - z) < 1.35 { vu(G::Ouvrir, 0.5); } } }
        let Some(g) = mieux else { return false }; let pile = match qui { Qui::Joueur => &mut self.pile, Qui::Aide(k) => &mut self.aides[k].pile }; let mut lache = |b: usize| { let k = pile.iter().rposition(|x| *x == b).unwrap(); pile.remove(k); };
        match g { G::Garnir(i) => { let m = &mut self.meubles[i]; lache(m.p.bien); m.n += 1; self.evts.push(Evt::Pose { qui, m: i, b: m.p.bien, entree: false }); } G::Nourrir(i) => { let m = &mut self.meubles[i]; lache(m.p.de); m.e += 1; self.evts.push(Evt::Pose { qui, m: i, b: m.p.de, entree: true }); } G::Prendre(i) => { let m = &mut self.meubles[i]; m.n -= 1; pile.push(m.p.bien); self.evts.push(Evt::Prend { qui, m: Ref::M(i), b: m.p.bien }); }
            G::Ouvrir => { let c = self.caisson.as_mut().unwrap(); c.reste -= 1; let (n, b, vide) = (c.n, c.bien, c.reste == 0); pile.push(b); if vide { self.evts.push(Evt::Caisson(false)); self.caisson = None; self.refaire(); } self.evts.push(Evt::Prend { qui, m: Ref::Caisson(n), b }); } } true
    }
    /* ── Le joueur ── */
    fn joueur(&mut self, dt: f64, mut mx: f64, mut mz: f64) {
        let l = long(mx, mz); let v = PAS[self.niveau(Quoi::Pas)]; if l > 1. { mx /= l; mz /= l; } let k = 1. - libm::exp(-dt * 13.); let j = &mut self.j; j.vx += (mx * v - j.vx) * k; j.vz += (mz * v - j.vz) * k; let vite = long(j.vx, j.vz); let n = (vite * dt / 0.12).ceil().max(1.); for _ in 0..n as usize { let (dx, dz) = (j.vx * dt / n, j.vz * dt / n); self.c.glisser(j, dx, dz, 0.3, false); }
        self.immobile = if vite < 0.5 { self.immobile + dt } else { 0. }; self.main -= dt; if self.main <= 0. { self.main = if self.geste(Qui::Joueur, None) { MAIN } else { 0.02 }; }
        // le petit cochon mange ce dont on ne sait plus que faire
        let porc = self.b.porc; if !self.pile.is_empty() && self.immobile > 0.45 && self.j.vers(porc[0], porc[1]) < 1.15 { self.main = 0.22; let b = self.pile.pop(); self.immobile = 0.3; self.evts.push(Evt::Miam(b)); self.bourse += 1.; self.stats.gagne += 1.; self.evts.push(Evt::Gagne { v: 1., x: porc[0], z: porc[1] }); }
        // l'argent des clients
        let (x, z) = (self.j.x, self.j.z); for (i, m) in self.meubles.iter_mut().enumerate() { if m.p.g == Genre::Caisse && m.tas > 0. && long(x - m.plateau[0], z - m.plateau[1]).min(bord_(m, x, z) + 0.3) < 1.15 { let v = std::mem::take(&mut m.tas); self.bourse += v; self.stats.gagne += v; self.evts.push(Evt::Ramasse { v, m: i }); } }
        for i in (0..self.sols.len()).rev() { let s = self.sols[i]; if s.t > 0.5 && long(x - s.x, z - s.z) < 0.85 { self.sols.remove(i); self.bourse += s.v; self.stats.gagne += s.v; self.evts.push(Evt::Piece { v: s.v, x: s.x, z: s.z, n: s.id }); } }
        // s'arrêter sur un emplacement : les pièces y coulent
        self.paie = None; if self.immobile > 0.12 && self.bourse > 0. { if let Some(i) = self.zones.iter().copied().find(|i| self.sur_zone(*i, x, z)) { let (d, prix) = (self.paye[i], self.postes[i].prix); let r = prix - d; let q = r.min(self.bourse).min(rond(prix.max(12.) * dt / 1.1 + self.alea.un() * 0.4).max(1.)); self.paye[i] = d + q; self.bourse -= q; self.paie = Some(i); self.evts.push(Evt::Verse { p: i, q }); if q >= r { self.acheter(i); } } }
    }
    /* ── Ce qu'il y a à porter : pour les aides, et pour le robot ── */
    fn veut(&self, b: usize) -> f64 { self.clients.iter().filter(|c| c.etat == Etat::Attend && c.envies.first().is_some_and(|e| e.b == b)).count() as f64 }
    fn tache(&self, qui: Qui) -> Option<Tache> { // la plus utile
        let (x, z, evite) = match qui { Qui::Joueur => (self.j.x, self.j.z, None), Qui::Aide(k) => { let a = &self.aides[k]; (a.m.x, a.m.z, a.evite) } }; let moi = |k: usize| qui == Qui::Aide(k); let cap_e = self.cap_etal() as f64; let porte = AIDE_BRAS[self.niveau(Quoi::AideCap)] as f64 * 0.7; let capa = self.capa(qui) as f64; let mut mieux: Option<Tache> = None;
        let mut vu = |t: Tache| { if evite.is_none_or(|(m, fin)| t.de != Some(m) || self.t > fin) && mieux.is_none_or(|q| t.u > q.u) { mieux = Some(t); } };
        for (i, v) in self.meubles.iter().enumerate() { let etal = v.p.g == Genre::Etal; let b = if etal { v.p.bien } else if v.p.g == Genre::Atelier { v.p.de } else { continue }; let (cap, q) = if etal { (cap_e, v.n as f64) } else { (ATELIER[0] as f64, v.e as f64) }; let vient = self.aides.iter().enumerate().fold(0., |s, (k, o)| s + if !moi(k) && o.tache.is_some_and(|t| t.vers == Some(i)) { porte } else { 0. }); let vide = 1. - (q + vient) / cap; if vide < 0.15 { continue; }
            let mut u = vide * if etal { 1. } else { 0.8 } + if etal { self.veut(b).min(3.) * 0.45 * if q + vient != 0. { 0.3 } else { 1. } } else { 0. }; if !etal { if let Some(s) = self.etal_de(v.p.bien).map(|s| &self.meubles[s]) { u = vide * 0.45 + (1. - s.n as f64 / cap_e) * 0.5 + self.veut(v.p.bien).min(3.) * 0.42 * if vient != 0. { 0.3 } else { 1. } - v.n as f64 * 0.1; } }
            for (k, d) in self.meubles.iter().enumerate() { if matches!(d.p.g, Genre::Source | Genre::Atelier) && d.p.bien == b && d.n >= 1 { let l = long(d.p.x - x, d.p.z - z) + long(d.p.x - v.p.x, d.p.z - v.p.z); let pris = if self.aides.iter().enumerate().any(|(j, o)| !moi(j) && o.tache.is_some_and(|t| t.de == Some(Ref::M(k)))) { 0.35 } else { 0. }; vu(Tache { de: Some(Ref::M(k)), vers: Some(i), b, u: u + (d.n as f64 / capa).min(1.) * 0.3 - l * 0.022 - pris, phase: 0, porc: false }); } }
            if let Some(c) = self.caisson.as_ref().filter(|c| c.bien == b) { vu(Tache { de: Some(Ref::Caisson(c.n)), vers: Some(i), b, u: u + 0.3, phase: 0, porc: false }); } } mieux
    }
    pub fn etal_de(&self, b: usize) -> Option<usize> { self.meubles.iter().position(|m| m.p.g == Genre::Etal && m.p.bien == b) }
    fn recoit(&self, b: usize) -> Option<usize> { let mut m = None; let mut u = -1.; for (i, v) in self.meubles.iter().enumerate() { let k = if v.p.g == Genre::Etal && v.p.bien == b { 1. - v.n as f64 / self.cap_etal() as f64 } else if v.p.g == Genre::Atelier && v.p.de == b { (1. - v.e as f64 / ATELIER[0] as f64) * 0.9 } else { -1. }; if k > 0.01 && k > u { u = k; m = Some(i); } } m }
    /// un endroit où se tenir pour se servir d'un meuble ; `cote` : 0 n'importe où, 1 l'entrée d'un atelier, 2 sa sortie
    pub fn acces(&mut self, r: Ref, cote: usize) -> [f64; 2] {
        let v = self.c.version; let (x, z, w, d, livre) = match r { Ref::M(i) => { let m = &self.meubles[i]; if let Some((_, p)) = m.acces[cote].filter(|a| a.0 == v) { return p; } let q = |v: f64| if v > 0. { v / 2. } else { 0.5 }; (m.p.x, m.p.z, q(m.p.w), q(m.p.d), false) } Ref::Caisson(_) => { let Some(c) = &self.caisson else { return [self.j.x, self.j.z] }; if let Some((_, p)) = c.acces.filter(|a| a.0 == v) { return p; } (c.x, c.z, 0.5, 0.45, true) } };
        let k = [0., -w * 0.55, w * 0.55][cote]; let s = self.b.salle("boutique"); let p = [[k, d + 0.46], [k, -d - 0.46], [w + 0.46, 0.], [-w - 0.46, 0.]].into_iter().filter(|[a, _]| match cote { 0 => true, 1 => *a <= 0., _ => *a >= 0. }).map(|[a, b]| [x + a, z + b]).filter(|[x, z]| !livre || *x > s[0] && *x < s[2] && *z > s[1] && *z < s[3]) // la caisse livrée se vide depuis la boutique, jamais par-dessus la clôture
            .find(|[x, z]| self.c.libre(*x, *z, 0.31, false) && self.c.relie(*x, *z)).unwrap_or_else(|| self.c.proche(x + k, z + d + 0.5)); match r { Ref::M(i) => self.meubles[i].acces[cote] = Some((v, p)), _ => self.caisson.as_mut().unwrap().acces = Some((v, p)) } p
    }
    fn cote(&self, r: Ref, c: usize) -> usize { match r { Ref::M(i) if self.meubles[i].p.g == Genre::Atelier => c, _ => 0 } }
    fn existe(&self, r: Ref) -> bool { match r { Ref::M(_) => true, Ref::Caisson(n) => self.caisson.as_ref().is_some_and(|c| c.n == n) } }
    fn va(&mut self, k: usize, p: [f64; 2], v: f64, dt: f64) -> bool { self.c.aller(&mut self.aides[k].m, (p[0], p[1]), v, dt, false, 0.12) }
    fn aide(&mut self, k: usize, dt: f64) {
        let v = AIDE_PAS[self.niveau(Quoi::AideVit)]; let qui = Qui::Aide(k); { let a = &mut self.aides[k]; a.main -= dt; a.m.vx = 0.; a.m.vz = 0.; if a.quoi == Quoi::Caissier { return; } if a.pause > 0. { a.pause -= dt; return; } }
        if self.aides[k].tache.is_none() { let t = if let Some(b) = self.aides[k].pile.last().copied() { let vers = self.recoit(b); Tache { de: None, vers, b, u: 0., phase: 1, porc: vers.is_none() } } else { match self.tache(qui).filter(|t| t.u >= 0.12) { Some(t) => t, None => { self.aides[k].pause = 0.4; return; } } }; let a = &mut self.aides[k]; a.tache = Some(t); a.m.chemin = None; a.long = 0.; }
        let t = self.aides[k].tache.unwrap(); self.aides[k].long += dt; if self.aides[k].long > 25. { self.aides[k].tache = None; return; }
        if t.porc { let p = self.c.proche(self.b.porc[0], self.b.porc[1] - 0.8); if self.va(k, p, v, dt) && self.aides[k].main <= 0. { let a = &mut self.aides[k]; a.pile.pop(); a.main = 0.22; if a.pile.is_empty() { a.tache = None; } self.evts.push(Evt::Miam(None)); } return; }
        if t.phase == 0 { let de = t.de.unwrap(); if self.existe(de) { let c = self.cote(de, 2); let p = self.acces(de, c); if self.va(k, p, v, dt) { self.aides[k].attente += dt; if self.aides[k].main <= 0. { self.aides[k].prendre = true; let ok = self.geste(qui, Some(de)); let a = &mut self.aides[k]; a.prendre = false; a.main = if ok { 0.13 } else { 0.1 }; if ok { a.attente = 0.; } } let capa = self.capa(qui); let vers = self.recoit(t.b); let fin = self.t + 20.; let a = &mut self.aides[k]; if a.pile.len() >= capa || a.attente > if a.pile.is_empty() { 2.5 } else { 0.9 } { a.attente = 0.; if a.pile.is_empty() { a.evite = Some((de, fin)); a.tache = None; } else { a.tache = Some(Tache { phase: 1, vers: vers.or(t.vers), ..t }); } } } }
            else { let vers = self.recoit(t.b); let a = &mut self.aides[k]; a.tache = if a.pile.is_empty() || vers.is_none() { None } else { Some(Tache { de: None, vers, b: t.b, u: 0., phase: 1, porc: false }) }; } }
        else { let i = t.vers.unwrap(); let c = self.cote(Ref::M(i), 1); let p = self.acces(Ref::M(i), c); if self.va(k, p, v, dt) && self.aides[k].main <= 0. { let ok = self.geste(qui, Some(Ref::M(i))); let a = &mut self.aides[k]; if ok { a.main = 0.13; } else { a.tache = None; } if a.pile.is_empty() { a.tache = None; a.pause = 0.15; } } }
    }
    /* ── Les clients ── */
    pub fn etals(&self) -> Vec<usize> { (0..self.meubles.len()).filter(|i| self.meubles[*i].p.g == Genre::Etal).collect() } fn n_etals(&self) -> f64 { self.meubles.iter().filter(|m| m.p.g == Genre::Etal).count() as f64 }
    fn max_clients(&self) -> f64 { (3. + self.n_etals() * 1.35 + self.niveau(Quoi::Deco) as f64 * 0.6).min(22.) }
    fn rythme(&self) -> f64 { (8.8 / (1. + self.n_etals() * 0.2 + self.niveau(Quoi::Deco) as f64 * 0.12)).max(1.9) * if self.heure.is_some() { 0.45 } else { 1. } * (1. + 0.22 * (self.clients.iter().filter(|c| c.etat == Etat::Attend && c.arrive).count() as f64 - 1.).max(0.)) } // moins de monde quand on ne suit plus
    fn envies(&mut self, n: usize, qm: usize) -> Vec<Envie> { let mut e = self.etals(); let mut l = vec![]; for _ in 0..n { if e.is_empty() { break; } let p: Vec<f64> = e.iter().map(|i| { let m = &self.meubles[*i]; (1. + m.i as f64 / 45.) * if m.n > 2 { 1.5 } else if m.n > 0 { 1. } else { 0.45 } * if self.veut(m.p.bien) > if m.n > 2 { 1. } else { 0. } { 0.22 } else { 1. } }).collect(); let s = p.iter().fold(0., |a, b| a + b); let mut r = self.alea.un() * s; let mut k = 0; loop { r -= p[k]; if r > 0. && k < e.len() - 1 { k += 1; } else { break; } } let i = e.remove(k); l.push(Envie { b: self.meubles[i].p.bien, q: 1 + self.alea.rang(qm) as i32, a: 0 }); } l }
    pub fn entrer(&mut self, fete: bool, vedette: bool) -> Option<u32> {
        let e = self.n_etals(); if e == 0. { return None; } let s = self.b.sorties[self.alea.rang(2)]; self.nid += 1; let espece = self.alea.rang(CLIENTS.len()); let x = s[0] + self.alea.entre(-0.4, 0.4); let z = s[1] + self.alea.entre(-0.4, 0.4); let t = self.alea.entre(0.86, 1.12); let n = 1 + (self.alea.un() * (e * 0.55).min(3.)) as usize; let envies = self.envies(n, if e > 6. { 3 } else { 2 }); let v = self.alea.entre(1.75, 2.25); let ph = self.alea.entre(0., 9.); let manie = if self.alea.un() < 0.3 { Some([Manie::Danse, Manie::Dort, Manie::Chante, Manie::Tourne, Manie::Saute][self.alea.rang(5)]) } else { None };
        let mut c = Client { id: self.nid, espece, m: Marche::en(x, z), t, envies, etat: Etat::Vient, patience: 1., v, ph, manie, vedette, fete, ..Default::default() }; if vedette { c.t = 1.18; c.manie = None; c.v = 1.7; c.envies = self.envies(e.min(3.) as usize, 2); for e in &mut c.envies { e.q += 1; } } let id = c.id; self.clients.push(c); self.evts.push(Evt::Entre(id)); Some(id)
    }
    fn place(&mut self, i: usize, c: &mut Client) -> [f64; 2] {
        let v = self.c.version; if let Some((_, _, p)) = c.place.filter(|p| p.0 == i && p.1 == v) { return p; } let m = &self.meubles[i].p; let (w, d) = (m.w / 2., m.d / 2.); let l = [[-0.5, d + 0.5], [0.5, d + 0.5], [0., d + 0.55], [w + 0.5, 0.1], [-w - 0.5, 0.1], [-0.6, d + 1.05], [0.6, d + 1.05], [-0.5, -d - 0.5], [0.5, -d - 0.5]].map(|[a, b]| [m.x + a, m.z + b]); let mut p = None; let mut best = 99.;
        for (k, q) in l.into_iter().filter(|[x, z]| self.c.libre(*x, *z, 0.25, true) && self.c.relie(*x, *z)).enumerate() { let n = self.clients.iter().filter(|o| o.place.is_some_and(|(j, _, p)| j == i && p == q)).count() as f64 * 3. + k as f64 * 0.25; if n < best { best = n; p = Some(q); } } let p = p.unwrap_or_else(|| self.c.proche(m.x, m.z + d + 0.6)); c.place = Some((i, v, p)); p
    }
    /// `c` est sorti de la liste le temps de son tour : sa place y reste vide
    fn client(&mut self, c: &mut Client, dt: f64) {
        c.m.vx = 0.; c.m.vz = 0.; c.main -= dt; match c.etat {
            Etat::Vient => { let s = self.b.seuil; if self.c.aller(&mut c.m, (s[0] + ((c.id % 3) as f64 - 1.) * 0.3, s[1]), c.v, dt, true, 0.25) { c.etat = Etat::Attend; self.evts.push(Evt::Dring(c.id)); } }
            Etat::Attend => { let Some(e) = c.envies.first().copied() else { c.place = None; if c.sac.is_empty() { self.partir(c, false); return; } let mut k: Option<(f64, usize)> = None; for (i, m) in self.meubles.iter().enumerate() { if m.p.g == Genre::Caisse { let n = m.gens.len() as f64 - if m.aide.is_some() { 0.5 } else { 0. }; if k.is_none_or(|k| n < k.0) { k = Some((n, i)); } } } c.caisse = k.unwrap().1; self.meubles[c.caisse].gens.push(c.id); c.etat = Etat::File; c.m.chemin = None; return; };
                let i = self.etal_de(e.b).unwrap(); let p = self.place(i, c); c.arrive = self.c.aller(&mut c.m, (p[0], p[1]), c.v, dt, true, 0.12); if !c.arrive { return; } c.regarde = Some(i); let n = self.meubles[i].n;
                if n > 0 && c.main <= 0. { self.meubles[i].n -= 1; c.envies[0].a += 1; c.main = 0.28; c.sac.push(e.b); c.du += self.valeur(e.b); c.patience = (c.patience + 0.12).min(1.); self.evts.push(Evt::Achete { c: c.id, m: i, b: e.b }); if c.envies[0].a >= e.q { c.envies.remove(0); c.m.chemin = None; } }
                else if n <= 0 { c.patience -= dt / (ATTENTE * if c.vedette { 0.8 } else { 1. }); if c.patience < 0.45 && !c.rale { c.rale = true; self.evts.push(Evt::Rale(c.id)); } if c.patience <= 0. { c.envies.remove(0); c.m.chemin = None; c.patience = 0.35; c.rate += 1; self.evts.push(Evt::Renonce(c.id)); } } }
            Etat::File => { let i = c.caisse; let m = &self.meubles[i]; let r = m.gens.iter().position(|g| *g == c.id).unwrap(); let f = m.p.file; let p = f[r.min(f.len() - 1)]; let q = (r + 1).saturating_sub(f.len()); let dx = if f.len() > 1 { let d = f[f.len() - 1][0] - f[f.len() - 2][0]; if d > 0. { 1. } else if d < 0. { -1. } else { 0. } } else { 0. }; let (mut x, mut z) = (p[0] + if q % 2 == 1 { 0.3 } else { 0. } * dx, p[1] - q as f64 * 0.5); if !self.c.libre(x, z, 0.2, true) { [x, z] = p; } c.arrive = self.c.aller(&mut c.m, (x, z), c.v, dt, true, 0.1); c.rang = r; c.regarde = Some(i);
                if r == 0 && c.arrive { let deco = self.niveau(Quoi::Deco) as f64; let m = &mut self.meubles[i]; let present = m.aide.is_some() || bord_(m, self.j.x, self.j.z) < 0.95 || self.j.vers(m.poste[0], m.poste[1]) < 0.8; m.present = present; if present { m.sert += dt * if m.aide.is_some() { 1. } else { 1.35 }; if m.sert > 0.35 + (c.sac.len() as f64 * 0.13).min(1.1) { m.sert = 0.; m.gens.remove(0); let v = rond(c.du * if c.vedette && c.rate == 0 { 5. } else if self.heure.is_some() { 1.4 } else { 1. } * (1. + if c.patience > 0.75 { 0.15 } else { 0. } + deco * 0.02)).max(1.); m.tas += v; self.stats.vendus += c.sac.len() as f64; self.evts.push(Evt::Paie { c: c.id, m: i, v }); let ravi = c.rate == 0; self.partir(c, ravi); } } } }
            Etat::Part => { c.danse = (c.danse - dt).max(0.); if c.danse > 0. { return; } if self.c.aller(&mut c.m, (c.sortie[0], c.sortie[1]), c.v * 1.1, dt, true, 0.4) { c.fini = true; } } }
    }
    fn partir(&mut self, c: &mut Client, ravi: bool) { c.etat = Etat::Part; c.ravi = ravi; c.danse = if ravi { 0.7 } else { 0. }; c.sortie = self.b.sorties[self.alea.rang(2)]; c.m.chemin = None; c.place = None; if ravi { self.stats.ravis += 1.; } else { self.stats.boudeurs += 1.; } if c.vedette { self.evts.push(Evt::Vedette { c: c.id, ravi }); self.vedette = None; } self.evts.push(if ravi { Evt::Ravi(c.id) } else { Evt::Boude(c.id) }); }
    /* ── Imprévus ── */
    fn arriver(&mut self, quoi: Imprevu) -> bool { match quoi {
        Imprevu::Pointe => { if self.n_etals() < 3. { return false; } self.heure = Some(26.); self.evts.push(Evt::Pointe); }
        Imprevu::Livraison => { let tous = self.etals(); let mut l: Vec<usize> = tous.iter().copied().filter(|i| BIENS[self.meubles[*i].p.bien].nom != "tomate" || tous.len() < 2).collect(); let [x, z] = self.b.livraison; if self.caisson.is_some() || l.is_empty() || self.j.vers(x, z) < 1.5 { return false; } l.sort_by_key(|i| self.meubles[*i].n); let e = l[self.alea.rang(2).min(l.len() - 1)]; self.caisson = Some(Caisson { n: (self.t * 1000.) as u32, x, z, bien: self.meubles[e].p.bien, reste: 14 + 2 * self.niveau(Quoi::Bras) as i32, acces: None }); self.refaire(); self.degager(); self.evts.push(Evt::Caisson(true)); }
        Imprevu::Souris => { let l: Vec<usize> = self.etals().into_iter().filter(|i| self.meubles[*i].n > 1).collect(); if self.souris.is_some() || l.is_empty() { return false; } let vise = l[self.alea.rang(l.len())]; let [x, z] = self.c.proche(self.b.trou[0], self.b.trou[1]); self.nid += 1; self.souris = Some(Souris { id: self.nid, m: Marche::en(x, z), vise, etat: Vol::Vient, t: 0., butin: None }); self.evts.push(Evt::Souris); }
        Imprevu::Vedette => { if self.n_etals() < 4. || self.vedette.is_some() { return false; } self.vedette = self.entrer(false, true); self.evts.push(Evt::Celebre(self.vedette.unwrap())); }
        Imprevu::Pluie => { let v = rond(self.moyenne() * 0.22).max(1.); let o = self.ouvertes(); let o = &o[..o.len().min(3)]; for _ in 0..26 { let (mut x, mut z); let mut k = 0; loop { let s = self.b.salle(o[self.alea.rang(o.len())]); x = self.alea.entre(s[0] + 0.5, s[2] - 0.5); z = self.alea.entre(s[1] + 0.5, s[3] - 0.5); if self.c.libre(x, z, 0.3, false) { break; } k += 1; if k >= 20 { break; } } let t = -self.alea.entre(0., 1.6); self.nid += 1; self.sols.push(Sol { x, z, v, t, id: self.nid }); } self.evts.push(Evt::Pluie); } } true }
    fn moyenne(&self) -> f64 { let e = self.etals(); e.iter().fold(0., |s, i| s + self.valeur(self.meubles[*i].p.bien)) / (e.len() as f64).max(1.) }
    /// un imprévu au hasard, ou celui qu'on nomme
    pub fn imprevu(&mut self, quoi: Option<Imprevu>) -> Option<Imprevu> { let l = match quoi { Some(q) => vec![q], None => { let l = IMPREVUS.iter().copied().filter(|i| Some(*i) != self.dernier).collect(); melanger(l, &mut self.alea) } }; for k in l { if self.arriver(k) { self.dernier = Some(k); return Some(k); } } None }
    fn vivre_souris(&mut self, dt: f64) {
        let Some(mut s) = self.souris.take() else { return }; s.t += dt; s.m.vx = 0.; s.m.vz = 0.; let trou = self.b.trou;
        if s.etat != Vol::Prise && self.j.vers(s.m.x, s.m.z) < 0.85 { s.etat = Vol::Prise; s.t = 0.; let v = rond(self.moyenne() * 5.).max(5.); for i in 0..10 { let a = i as f64 * 0.63; let r = self.alea.entre(0.5, 1.1); let (mut x, mut z) = (s.m.x + libm::cos(a) * r, s.m.z + libm::sin(a) * r); if !self.c.libre(x, z, 0.2, false) { (x, z) = (s.m.x, s.m.z); } self.nid += 1; self.sols.push(Sol { x, z, v: (v / 10.).ceil(), t: -0.1, id: self.nid }); } self.evts.push(Evt::Attrape { x: s.m.x, z: s.m.z }); }
        let rentre = |e: &mut Epicerie, s: &mut Souris, v: f64| { let p = e.c.proche(trou[0], trou[1]); if e.c.aller(&mut s.m, (p[0], p[1]), v, dt, false, 0.12) { e.evts.push(Evt::Trou); true } else { false } };
        match s.etat { Vol::Prise => { if s.t > 1.2 && rentre(self, &mut s, 3.4) { return; } } Vol::Vient => { let p = self.acces(Ref::M(s.vise), 0); if self.c.aller(&mut s.m, (p[0], p[1]), 2., dt, false, 0.12) { s.etat = Vol::Grignote; s.t = 0.; } } Vol::Grignote => { if s.t > 1.5 { let m = &mut self.meubles[s.vise]; if m.n > 0 { m.n -= 1; s.butin = Some(m.p.bien); self.evts.push(Evt::Chipe); } s.etat = Vol::Fuit; s.m.chemin = None; } } Vol::Fuit => { if rentre(self, &mut s, 2.3) { return; } } } self.souris = Some(s);
    }
    /* ── Le temps ── */
    pub fn avance(&mut self, dt: f64, mx: f64, mz: f64) {
        self.t += dt; self.stats.temps += dt; self.joueur(dt, mx, mz); let kp = POUSSE[self.niveau(Quoi::Engrais)];
        for (i, m) in self.meubles.iter_mut().enumerate() { if m.ne < 1. { m.ne = (m.ne + dt * 1.6).min(1.); } match m.p.g { Genre::Source => { if m.n < m.p.max as i32 { m.t += dt / kp; if m.t >= m.p.t { m.t = 0.; m.n += 1; self.evts.push(Evt::Mur(i)); } } else { m.t = 0.; } } Genre::Atelier => { if !m.actif && m.e > 0 && m.n < ATELIER[1] { m.actif = true; m.e -= 1; m.fait = 0.; self.evts.push(Evt::Enfourne(i)); } if m.actif { m.fait += dt / m.p.t; if m.fait >= 1. { m.actif = false; m.n += 1; self.evts.push(Evt::Pret(i)); } } } Genre::Caisse => { if m.gens.is_empty() { m.sert = 0.; } } _ => {} } }
        for k in 0..self.aides.len() { self.aide(k, dt); } self.arrive -= dt; if self.arrive <= 0. { self.arrive = self.rythme() * self.alea.entre(0.7, 1.3) * (1. + 0.5 * self.clients.iter().filter(|c| c.etat == Etat::Attend && c.patience < 0.6).count() as f64); if (self.clients.len() as f64) < self.max_clients() * if self.heure.is_some() { 1.35 } else { 1. } { self.entrer(self.heure.is_some(), false); } }
        for i in (0..self.clients.len()).rev() { let mut c = std::mem::take(&mut self.clients[i]); self.client(&mut c, dt); if c.fini { self.clients.remove(i); self.evts.push(Evt::Sorti(c.id)); } else { self.clients[i] = c; } }
        // on se pousse un peu pour ne pas se marcher dessus
        let marche = |c: &Client| c.m.chemin.as_ref().is_some_and(|q| !q.is_empty()); for i in 0..self.clients.len() { for j in i + 1..self.clients.len() { let (g, d) = self.clients.split_at_mut(j); let (a, b) = (&mut g[i], &mut d[0]); let (dx, dz) = (b.m.x - a.m.x, b.m.z - a.m.z); let l = long(dx, dz); if l < 0.5 && l > 0.001 && marche(a) && marche(b) { let f = (0.5 - l) * dt * 2.5 / l; self.c.glisser(&mut a.m, -dx * f, -dz * f, 0.2, true); self.c.glisser(&mut b.m, dx * f, dz * f, 0.2, true); } } }
        for s in &mut self.sols { s.t += dt; } self.vivre_souris(dt); if let Some(h) = &mut self.heure { *h -= dt; if *h <= 0. { self.heure = None; self.evts.push(Evt::Calme); } } self.prochain -= dt; if self.prochain <= 0. { self.prochain = if self.imprevu(None).is_some() { self.alea.entre(EVENEMENT[1], EVENEMENT[2]) } else { 12. }; }
    }
    /* ── Le robot : il joue comme un enfant (adresse 0) ou comme un habitué (1) ── */
    fn premier_arrive(&self, m: &Meuble) -> bool { m.gens.first().is_some_and(|g| self.clients.iter().any(|c| c.id == *g && c.arrive)) }
    /// le prochain bon geste, d'où qu'on parte : sert aussi à la flèche d'aide
    pub fn conseil(&mut self) -> Option<Conseil> {
        let mut z: Option<usize> = None; for i in &self.zones { let p = &self.postes[*i]; if p.prix - self.paye[*i] <= self.bourse && z.is_none_or(|k| p.prix < self.postes[k].prix) { z = Some(*i); } } if let Some(i) = z { let p = &self.postes[i]; return Some(Conseil { x: p.x, z: p.z, quoi: But::Achat(i) }); }
        let vide = self.pile.is_empty(); let caisses = || self.meubles.iter().filter(|m| m.p.g == Genre::Caisse); for m in caisses() { if m.tas > 0. && (m.tas > 12. || vide) { return Some(Conseil { x: m.plateau[0], z: m.plateau[1], quoi: But::Tas }); } } for m in caisses() { if m.aide.is_none() && m.gens.len() > if vide { 0 } else { 1 } && self.premier_arrive(m) { return Some(Conseil { x: m.poste[0], z: m.poste[1], quoi: But::Caisse }); } }
        if let Some(b) = self.pile.last().copied() { let m = self.recoit(b).or_else(|| self.pile.iter().find_map(|b| self.recoit(*b)));
            if let Some(Ref::M(i)) = self.bot.cueille { let q = &self.meubles[i]; let reste = match m { Some(k) => { let m = &self.meubles[k]; if m.p.g == Genre::Etal { self.cap_etal() - m.n } else { ATELIER[0] - m.e } } None => ATELIER[0] }; if (self.pile.len() as i32) < (self.capa(Qui::Joueur) as i32).min(reste + 1) && q.n > 0 && self.recoit(q.p.bien).is_some() { let c = self.cote(Ref::M(i), 2); let [x, z] = self.acces(Ref::M(i), c); return Some(Conseil { x, z, quoi: But::Cueillir(Ref::M(i)) }); } }
            self.bot.cueille = None; if let Some(i) = m { let c = self.cote(Ref::M(i), 1); let [x, z] = self.acces(Ref::M(i), c); return Some(Conseil { x, z, quoi: But::Poser(i) }); } let [x, z] = self.c.proche(self.b.porc[0], self.b.porc[1] - 0.8); return Some(Conseil { x, z, quoi: But::Porc }); }
        let t = self.tache(Qui::Joueur)?; let de = t.de.unwrap(); self.bot.cueille = Some(de); let c = self.cote(de, 2); let [x, z] = self.acces(de, c); Some(Conseil { x, z, quoi: But::Cueillir(de) })
    }
    /// la direction que prend le robot
    pub fn robot(&mut self, adresse: f64, dt: f64) -> [f64; 2] {
        self.bot.pause -= dt; if self.bot.pause > 0. { return [0.; 2]; } self.bot.age += dt; let age = self.bot.age;
        let garde = self.bot.c.filter(|c| !(age > 4. || self.j.vers(c.x, c.z) < 0.15 && age > 0.35 && !(matches!(c.quoi, But::Achat(p) if self.zones.contains(&p)) && self.bourse > 0. && age < 2.5) && !(c.quoi == But::Caisse && self.meubles.iter().any(|m| m.p.g == Genre::Caisse && m.aide.is_none() && self.premier_arrive(m)))));
        let Some(c) = garde else { self.bot.c = self.conseil(); self.bot.ch = None; self.bot.age = 0.; self.bot.pause = (1. - adresse) * self.alea.entre(0.2, 1.3); return [0.; 2]; };
        if self.bot.ch.is_none() || self.bot.v != self.c.version { self.bot.ch = Some(self.c.trouver(self.j.x, self.j.z, c.x, c.z, false)); self.bot.v = self.c.version; } let q = self.bot.ch.as_mut().unwrap(); while !q.is_empty() && self.j.vers(q[0][0], q[0][1]) < 0.13 { q.remove(0); } let Some([x, z]) = q.first().copied() else { return [0.; 2] }; let l = self.j.vers(x, z); let f = (l * 3. + 0.15).min(1.) * (0.75 + 0.25 * adresse); [(x - self.j.x) / l * f, (z - self.j.z) / l * f]
    }
    /// ce qu'on a construit, la bourse et ce qui restait sur les caisses. Rien ne se perd, rien ne se gâte en notre absence
    pub fn sauver(&self) -> Garde { Garde { faits: self.faits.iter().map(|i| self.postes[*i].id.to_string()).collect(), paye: self.postes.iter().zip(&self.paye).filter(|(_, v)| **v > 0.).map(|(p, v)| (p.id.to_string(), *v)).collect(), etoiles: self.etoiles, stats: self.stats, bourse: self.bourse + self.meubles.iter().map(|m| m.tas).sum::<f64>() + self.sols.iter().map(|s| s.v).sum::<f64>() } }
}
fn bord(m: &Meuble, x: f64, z: f64, x0: f64, x1: f64) -> f64 { long((m.p.x + x0 - x).max(0.).max(x - m.p.x - x1), ((z - m.p.z).abs() - m.p.d / 2.).max(0.)) }
fn bord_(m: &Meuble, x: f64, z: f64) -> f64 { bord(m, x, z, -m.p.w / 2., m.p.w / 2.) }
/// mélange comme le faisait `sort(() => alea() - .5)` : une suite déjà rangée, puis chaque reste inséré par moitiés
fn melanger<T: Copy>(mut l: Vec<T>, a: &mut Alea) -> Vec<T> { let n = l.len(); if n < 2 { return l; } let mut avant = || a.un() - 0.5 < 0.; let d = avant(); let mut r = 2; while r < n { if avant() != d { break; } r += 1; } if d { l[..r].reverse(); } for s in r..n { let (mut g, mut h) = (0, s); let p = l[s]; while g < h { let m = g + (h - g) / 2; if avant() { h = m; } else { g = m + 1; } } l.copy_within(g..s, g + 1); l[g] = p; } l }
#[cfg(test)] mod essais;
