//! La salle et le service. On avance vers les z négatifs, sans jamais s'arrêter de force : tout le parcours est posé d'avance, HORIZON mètres devant (dans la brume), comptoirs, tables, convives et commandes compris.
use crate::plateau::*; use libm::{atan2, cos, exp, floor, hypot, sin}; use std::f64::consts::PI; use vivant::{b01, borne, De};
/// demi-largeur du passage, corps du serveur, chutes permises
pub const L: f64 = 3.62; pub const CORPS: f64 = 0.3; pub const OUPS: usize = 4; pub const HORIZON: f64 = 122.;
/// longueur d'un tronçon de décor ; tronçons par lieu, les deux derniers mènent au lieu suivant
pub const TR: f64 = 16.; pub const ZONE: i64 = 14;
const PAS: f64 = 5.; const BORD: f64 = 0.68; const XT: f64 = 3.72; const GENS: usize = 10;
/// secousse du plateau (m/s²) ; sous PRUDENT, on traverse une flaque sans déraper
const GLISSE: f64 = 9.; const PRUDENT: f64 = 1.7;
fn lisse(v: f64) -> f64 { let v = b01(v); v * v * (3. - 2. * v) } fn tournant(a: f64) -> f64 { atan2(sin(a), cos(a)) } fn rond(v: f64) -> f64 { floor(v + 0.5) } fn signe(v: f64) -> f64 { if v > 0. { 1. } else if v < 0. { -1. } else { 0. } }
/// où l'on est entre deux lieux : on glisse de a vers b
#[derive(Clone, Copy, PartialEq, Debug)] pub struct Lieu { pub a: usize, pub b: usize, pub t: f64 }
/// le lieu (0 terrasse, 1 bateau, 2 neige) à une profondeur z, pour un départ donné
pub fn lieu_en(z: f64, d: usize) -> Lieu { let j = (-z / TR).max(0.); let k = floor((j + 3.) / ZONE as f64); let c = k * ZONE as f64 - 1.; let t = if k > 0. { lisse((j - c + 1.7) / 3.4) } else { 1. }; let k = k as usize; Lieu { a: (d + k + 2) % 3, b: (d + k) % 3, t } }
/// les meubles changent au bout du passage
pub fn style_en(z: f64, d: usize) -> usize { let j = floor(-z / TR).max(0.) as i64; (d + ((j + 1) / ZONE) as usize) % 3 }
pub fn exigence(n: i32) -> f64 { let n = n as f64; 0.85 + 0.09 * n + 0.008 * n * n }
#[derive(Clone, Copy, PartialEq, Eq, Debug, Hash)] pub enum Genre { Table, Bac, Comptoir, Ilot, Leve, Flaque, Ballons, Petit, Danse, Chariot, Lampions, Haie }
/// ce qui peut se mettre en travers, et à partir de quelle tournée
const APPARAIT: [(Genre, i32); 9] = [(Genre::Ilot, 1), (Genre::Leve, 1), (Genre::Flaque, 2), (Genre::Ballons, 3), (Genre::Petit, 4), (Genre::Danse, 5), (Genre::Chariot, 6), (Genre::Lampions, 7), (Genre::Haie, 8)];
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Geste { Mange, Trinque, Bavarde, Rit, Dort, Reve, LevePatte, Debout, Etire, Ballons, Balle, Saute, Danse, Pousse, Chef }
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Etat { Rien, Attend, Servi, Triste, Rate }
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Emoi { Rien, Surpris, Bravo }
#[derive(Clone, Copy, Debug)] pub struct Table { pub id: u32, pub x: f64, pub z: f64, pub l: usize }
/// e : son espèce ; t : sa taille ; ph : son décalage dans le temps ; plat, sert : ce qu'il attend, sa place dans la commande, et le plat qui lui est destiné
#[derive(Clone, Copy, Debug)] pub struct Convive { pub id: u32, pub e: usize, pub x: f64, pub z: f64, pub z0: f64, pub t: f64, pub ph: f64, pub geste: Geste, pub cap: f64, pub assis: bool, pub leve: bool, pub marche: f64, pub emoi: Emoi, pub t_emoi: f64, pub etat: Etat, pub annonce: bool, pub look: f64, pub rang: usize, pub table: Option<Table>, pub chef: bool, pub plat: Mets, pub i: usize, pub n: i32, pub sert: Option<u32> }
#[derive(Clone, Copy, Debug)] pub struct Balle { pub x: f64, pub y: f64, pub z: f64, pub a: f64, pub c: usize }
/// r : rond ; sinon une boîte w × d. corps : on s'y cogne ; bas : le plateau aussi, sauf levé ; hauts : il ne faut pas lever. ph : 1 annonce, puis les étapes ; v : vitesse, NaN pour celui qui se lève
#[derive(Clone, Copy, Debug)] pub struct Obst { pub id: u32, pub k: Genre, pub x: f64, pub z: f64, pub r: f64, pub w: f64, pub d: f64, pub d0: f64, pub d1: f64, pub corps: bool, pub bas: bool, pub hauts: bool, pub var: usize, pub l: usize, pub v: f64, pub s: f64, pub ph: u8, pub tt: f64, pub x0: f64, pub z0: f64, pub vx: f64, pub att: f64, pub a: f64, pub g: Option<u32>, pub gens: [u32; 3], pub balle: Option<Balle>, vu: f64 }
#[derive(Clone, Debug)] pub struct Comptoir { pub x: f64, pub z: f64, pub n: i32, pub plats: Vec<Mets>, pub dur: f64 }
#[derive(Clone, Copy, Debug)] pub struct Cible { pub x: f64, pub z: f64, pub r: f64, pub client: Option<u32> }
#[derive(Clone, Copy, Debug)] pub enum Evt { Chute(Plat), Servi(Plat, f64, Convive), Charge(f64, f64), Rendu(Plat, f64, f64), Vacille, Sauve, Cloche, Annonce(Genre), Derape(usize, f64), Clapote, Relais, Choc(u32, Genre, bool, f64), Frole(u32), Tinte(Mets, f64), Goutte(Plat), Fin }
pub struct Service { pub t: f64, pub n: i32, pub x: f64, pub z: f64, pub vx: f64, pub vz: f64, ux: f64, uz: f64, pub haut: f64, pub score: f64, pub oups: usize, pub serie: usize, pub servis: usize, pub sauves: usize, pub depart: usize, pub obst: Vec<Obst>, pub tables: Vec<Obst>, pub gens: Vec<Convive>, pub comptoirs: Vec<Comptoir>, pub pourboire: f64, chrono: f64, glisse: Option<u32>, pub derape: f64, pub duree: f64, pub force: f64, pub sens: f64, pub chutes: usize, pub glissades: usize, pub fini: bool, pub zmin: f64, net: f64, ralenti: f64, propre: bool, pub p: Plateau, pub evts: Vec<Evt>, /// change dès que la liste des obstacles change
    pub liste: u32, de: De, id: u32, zfin: f64, prochain: i32, dernier: Option<Genre>, appui: [f64; 2] }
type Corps = (f64, f64, f64);
impl Service {
    pub fn nouveau(depart: usize, graine: u64) -> Service {
        let mut g = Service { t: 0., n: -1, x: 0., z: 0., vx: 0., vz: 0., ux: 0., uz: 0., haut: 0., score: 0., oups: 0, serie: 0, servis: 0, sauves: 0, depart, obst: vec![], tables: vec![], gens: vec![], comptoirs: vec![], pourboire: 1., chrono: 0., glisse: None, derape: 0., duree: 0., force: 0., sens: 1., chutes: 0, glissades: 0, fini: false, zmin: 0., net: 0., ralenti: 1., propre: true, p: Plateau::nouveau(), evts: vec![], liste: 0, de: De::nouveau(graine), id: 0, zfin: -7., prochain: 0, dernier: None, appui: [0.; 2] };
        for s in [-1., 1.] { for z in [-2.6, 2.4] { if z < 0. { g.table(s * XT, z, &[s * PI / 2., PI]); } else { g.table(s * XT, z, &[s * PI / 2.]); } } } g.etendre(); g
    }
    fn hasard(&mut self, a: f64, b: f64) -> f64 { self.de.entre(a, b) } fn parmi<T: Copy>(&mut self, l: &[T]) -> T { l[floor(self.de.un() * l.len() as f64) as usize] } fn rang(&mut self, n: usize) -> usize { floor(self.de.un() * n as f64) as usize } fn num(&mut self) -> u32 { self.id += 1; self.id }
    fn qui(&self, id: u32) -> Option<usize> { self.gens.binary_search_by_key(&id, |g| g.id).ok() } pub fn convive(&self, id: u32) -> Option<&Convive> { self.qui(id).map(|i| &self.gens[i]) }
    /// les convives alentour réagissent
    fn emouvoir(&mut self, h: Emoi, r: f64) { for g in &mut self.gens { if hypot(g.x - self.x, g.z - self.z) < r && g.etat != Etat::Triste { g.emoi = h; g.t_emoi = if h == Emoi::Bravo { self.de.entre(1.4, 2.4) } else { self.de.entre(0.9, 1.6) }; } } }
    /* ── Construire ── */
    fn etre(&mut self, x: f64, z: f64, geste: Geste) -> Convive { let id = self.num(); let e = self.rang(GENS); let t = self.hasard(0.9, 1.1); let ph = self.hasard(0., 20.); let look = self.de.un(); Convive { id, e, x, z, z0: z, t, ph, geste, cap: 0., assis: true, leve: false, marche: 0., emoi: Emoi::Rien, t_emoi: 0., etat: Etat::Rien, annonce: false, look, rang: 0, table: None, chef: false, plat: Mets::Soupe, i: 0, n: -1, sert: None } }
    fn obstacle(&mut self, k: Genre, x: f64, z: f64) -> Obst { let id = self.num(); Obst { id, k, x, z, r: 0., w: 0., d: 0., d0: 0., d1: 0., corps: true, bas: false, hauts: false, var: 0, l: 0, v: 0., s: 0., ph: 0, tt: 0., x0: x, z0: z, vx: 0., att: 0., a: 0., g: None, gens: [0; 3], balle: None, vu: -9. } }
    /// places : angles des convives autour de la table
    fn table(&mut self, x: f64, z: f64, places: &[f64]) -> Obst {
        let l = style_en(z, self.depart); let mut t = self.obstacle(Genre::Table, x, z); t.r = 0.62; t.l = l; t.var = self.rang(4); t.a = self.hasard(0., 6.); let paire = if places.len() > 1 { self.parmi(&[Geste::Trinque, Geste::Bavarde, Geste::Bavarde, Geste::Rit]) } else { self.parmi(&[Geste::Mange, Geste::Mange, Geste::Reve, Geste::Dort]) };
        for a in places { let c = cos(*a) * 0.78; t.d0 = t.d0.min(c); t.d1 = t.d1.max(c); } // table et chaises : un seul bloc arrondi, sans recoin où rester coincé
        let mut der = GENS; for (i, a) in places.iter().enumerate() { let e = loop { let e = self.rang(GENS); if e != der { break e; } }; der = e; let r = 0.84 + self.hasard(-0.02, 0.04); let geste = if i > 1 || self.de.un() < 0.28 { Geste::Mange } else { paire }; let petit = self.de.un() < 0.2 && i > 0; let taille = if petit { self.hasard(0.68, 0.78) } else { self.hasard(0.92, 1.12) }; let mut g = self.etre(x + sin(*a) * r, z + cos(*a) * r, geste); g.e = e; g.cap = a + PI; g.rang = i; g.t = taille; g.table = Some(Table { id: t.id, x, z, l }); t.gens[i] = g.id; self.gens.push(g); }
        self.tables.push(t); self.obst.push(t); t
    }
    fn debout(&mut self, x: f64, z: f64, geste: Geste) -> Convive { let mut g = self.etre(x, z, geste); g.assis = false; g }
    /// ce qui se met en travers, au milieu ; un passage d'au moins deux mètres reste toujours libre
    fn travers(&mut self, k: Genre, z: f64, n: i32) {
        let s = if self.de.un() < 0.5 { -1. } else { 1. }; let vite = 1. + (n as f64 * 0.03).min(1.2); let l = style_en(z, self.depart); match k {
            Genre::Ilot => { let x = s * self.hasard(0.5, 1.3); self.table(x, z, &[0., PI]); }
            Genre::Ballons => { let mut g = self.debout(s * 2.75, z, Geste::Ballons); g.cap = -s * PI / 2.; let mut o = self.obstacle(k, g.x, z); o.g = Some(g.id); o.r = 0.36; o.s = s; o.v = 0.85 * vite; self.gens.push(g); self.obst.push(o); }
            Genre::Petit => { let mut g = self.debout(s * 2.85, z, Geste::Balle); g.cap = -s * PI / 2.; g.t = 0.62; let mut o = self.obstacle(k, g.x, z); o.g = Some(g.id); o.r = 0.26; o.s = s; o.v = 1.7 * vite; o.balle = Some(Balle { x: s * 2.4, y: 0.2, z: z + 0.1, a: 0., c: self.rang(3) }); self.gens.push(g); self.obst.push(o); }
            Genre::Danse => { let x = s * self.hasard(0.8, 1.4); let mut o = self.obstacle(k, x, z); o.r = 0.82; o.a = self.hasard(0., 6.); o.s = s; for i in 0..2 { let g = self.debout(x, z, Geste::Danse); o.gens[i] = g.id; self.gens.push(g); } self.obst.push(o); }
            Genre::Chariot => { let g = self.debout(s * 2., z, Geste::Pousse); let mut o = self.obstacle(k, s * 1.9, z); o.g = Some(g.id); o.r = 0.5; o.bas = true; o.s = -s; o.v = 0.7 * vite; o.att = self.hasard(0., 1.); o.l = l; self.gens.push(g); self.obst.push(o); }
            Genre::Flaque => { let f = |g: &mut Service, x: f64, z: f64| { let mut o = g.obstacle(Genre::Flaque, x, z); o.corps = false; o.r = g.hasard(1., 1.25) + (n as f64 * 0.03).min(0.35); o.l = style_en(z, g.depart); o.a = g.hasard(0., 6.); o.var = g.rang(3); g.obst.push(o); }; let x = s * self.hasard(0.7, 1.4); f(self, x, z); if n > 6 && self.de.un() < 0.6 { let x = -s * self.hasard(1., 1.6); f(self, x, z - 2.1); } } // plus tard, deux flaques à contourner en zigzag
            Genre::Lampions => { let mut o = self.obstacle(k, 0., z); o.corps = false; o.hauts = true; o.w = 9.2; o.d = 0.3; o.l = l; self.obst.push(o); }
            Genre::Haie => { let bouts = if s < 0. { [[-2.95, -0.75], [0.2, 0.85]] } else { [[-0.85, -0.2], [0.75, 2.95]] }; for [p, q] in bouts { let mut o = self.obstacle(k, (p + q) / 2., z); o.w = q - p; o.d = 0.3; o.bas = true; o.l = l; self.obst.push(o); } } // passage large d'un côté, passage étroit au milieu pour qui lève son plateau
            _ => {}
        }
    }
    /// un plat à la fois pour commencer, puis on mélange ; toujours un peu plus exigeant, sans plafond
    fn commande(&mut self, n: i32) -> Vec<Mets> { use Mets::*; match n { 0 => vec![Soupe], 1 => vec![Gateau], 2 => vec![Soupe, Gateau], 3 => vec![Melon], 4 => vec![Soupe, Soupe], 5 => vec![Gateau, Melon], 6 => vec![Soupe, Gateau], n if n < 10 || n % 3 == 0 => self.parmi(&[[Soupe, Gateau], [Melon, Soupe], [Gateau, Gateau], [Gateau, Melon]]).to_vec(), _ => { let a = self.parmi(&[Soupe, Melon]); let b = self.parmi(&[Soupe, Soupe, Melon]); vec![a, Gateau, b] } } }
    /// mélange trois plats au plus, avec les mêmes tirages que la première version du jeu
    fn meler(&mut self, n: usize) -> Vec<usize> {
        let mut l: Vec<usize> = (0..n).collect(); if n < 2 { return l; } let bas = self.de.un() < 0.5; let mut suite = 2; if n > 2 && (self.de.un() < 0.5) == bas { suite = 3; } if bas { l[..suite].reverse(); }
        if suite < n { let q = l[2]; let (mut a, mut b) = (0, 2); while a < b { let m = a + (b - a) / 2; if self.de.un() < 0.5 { b = m; } else { a = m + 1; } } l.remove(2); l.insert(a, q); } l
    }
    /// un comptoir, puis des rangs : obstacles au milieu, tables et convives sur les côtés
    fn tournee(&mut self, n: i32) {
        let z0 = self.zfin; let plats = self.commande(n); let nr = 2 + plats.len() + (n / 4).min(4) as usize; let x = -XT + 0.1; let mut chef = self.debout(x - 0.1, z0 - 1.02, Geste::Chef); chef.cap = 0.5; chef.chef = true; chef.t = 1.25; self.gens.push(chef); self.comptoirs.push(Comptoir { x, z: z0, n, plats: plats.clone(), dur: exigence(n) }); let mut o = self.obstacle(Genre::Comptoir, x, z0); o.w = 2.2; o.d = 1.5; o.l = style_en(z0, self.depart); self.obst.push(o); let a = self.parmi(&[0., PI]); self.table(XT, z0 + 0.2, &[PI / 2., a]);
        let permis: Vec<Genre> = APPARAIT.iter().filter(|a| a.1 <= n).map(|a| a.0).collect(); let part = (0.3 + n as f64 * 0.1).min(1.); let quand: Vec<usize> = (0..plats.len()).map(|i| rond((i + 1) as f64 * nr as f64 / plats.len() as f64) as usize).collect(); let ordre = self.meler(plats.len());
        for i in 1..=nr {
            let zr = z0 - 0.6 - (i as f64 - 0.5) * PAS; let zt = zr - PAS / 2.; let mut k = None; if !permis.is_empty() && self.de.un() < part { let neufs: Vec<Genre> = APPARAIT.iter().filter(|a| a.1 == n).map(|a| a.0).collect(); let q = if i == 2 && !neufs.is_empty() { self.parmi(&neufs) } else if permis.len() > 1 { let l: Vec<Genre> = permis.iter().copied().filter(|q| Some(*q) != self.dernier).collect(); self.parmi(&l) } else { permis[0] }; k = Some(q); self.dernier = k; }
            for s in [-1., 1.] { let z = zr + self.hasard(-0.1, 0.1); let mut o = self.obstacle(Genre::Bac, s * 4.12, z); o.w = 1.15; o.d = 1.7; o.var = self.rang(3); o.l = style_en(zr, self.depart); self.obst.push(o); }
            let t = [-1., 1.].map(|s| { let nb = self.de.un(); let o = s * PI / 2.; let z = zt + self.hasard(-0.35, 0.35); if nb < 0.16 { self.table(s * XT, z, &[o]) } else if nb < 0.4 { self.table(s * XT, z, &[o, 0.]) } else if nb < 0.68 { self.table(s * XT, z, &[o, PI]) } else if nb < 0.84 { self.table(s * XT, z, &[PI, 0.]) } else { self.table(s * XT, z, &[o, 0., PI]) } });
            if k == Some(Genre::Leve) { let s = if self.de.un() < 0.5 { 0 } else { 1 }; match t[s].gens.iter().filter_map(|g| self.qui(*g)).find(|g| cos(self.gens[*g].cap + PI) > 0.9) { None => k = Some(Genre::Ballons), Some(g) => { self.gens[g].leve = true; let g = self.gens[g]; let mut o = self.obstacle(Genre::Leve, g.x, g.z); o.corps = false; o.g = Some(g.id); o.r = 0.36; o.s = if s > 0 { 1. } else { -1. }; o.v = f64::NAN; self.obst.push(o); } } }
            if let Some(k) = k.filter(|k| *k != Genre::Leve) { self.travers(k, zr, n); }
            if let Some(q) = quand.iter().position(|q| *q == i) { let t = self.parmi(&t); let g = match t.gens.iter().filter_map(|g| self.qui(*g)).find(|g| !self.gens[*g].leve) { Some(g) => g, None => { let mut g = self.etre(t.x + signe(t.x) * 0.84, t.z, Geste::Mange); g.cap = -signe(t.x) * PI / 2.; g.table = Some(Table { id: t.id, x: t.x, z: t.z, l: t.l }); self.gens.push(g); self.gens.len() - 1 } }; let g = &mut self.gens[g]; g.etat = Etat::Attend; g.plat = plats[ordre[q]]; g.i = ordre[q]; g.n = n; g.geste = Geste::LevePatte; g.t = g.t.max(0.95); }
        }
        self.zfin = z0 - 0.6 - nr as f64 * PAS - 5.2; self.liste += 1;
    }
    fn etendre(&mut self) { while self.zfin > self.z - HORIZON { let n = self.prochain; self.prochain += 1; self.tournee(n); } }
    /* ── Servir ── */
    fn attendus(&self) -> impl Iterator<Item = &Convive> { self.gens.iter().filter(|c| c.etat == Etat::Attend && c.n == self.n && c.sert.is_some()) }
    fn devant(c: &Convive) -> Cible { Cible { x: signe(c.x) * 2.2, z: c.table.map_or(c.z, |t| t.z), r: 2.1, client: Some(c.id) } }
    pub fn cible(&self) -> Option<Cible> { let mut m: Option<&Convive> = None; for c in self.attendus() { if m.is_none_or(|m| c.z > m.z) { m = Some(c); } } if let Some(c) = m { return Some(Self::devant(c)); } self.comptoirs.iter().find(|c| c.n == self.n + 1).map(|c| Cible { x: -0.9, z: c.z + 0.2, r: 1.5, client: None }) }
    fn charger(&mut self, c: Comptoir) {
        for p in std::mem::take(&mut self.p.plats) { self.evts.push(Evt::Rendu(p, c.x, c.z)); } for g in &mut self.gens { if g.etat == Etat::Attend && g.n == self.n && g.sert.is_some() { g.etat = Etat::Rien; g.sert = None; } }
        if self.n >= 0 && self.propre && self.oups > 0 { self.oups -= 1; self.evts.push(Evt::Cloche); } self.propre = true; self.n = c.n; self.p.charger(&c.plats, c.dur); for g in &mut self.gens { if g.etat == Etat::Attend && g.n == c.n { g.sert = self.p.plats.get(g.i).map(|p| p.id); } } self.chrono = 0.; self.evts.push(Evt::Charge(c.x, c.z));
    }
    /// on a dépassé un client sans le servir : un autre gourmand, plus loin, réclame le plat
    fn relais(&mut self, id: u32) {
        let Some(i) = self.qui(id) else { return }; let p = self.gens[i].sert; let plat = self.gens[i].plat; let fin = self.comptoirs.iter().find(|q| q.n == self.n + 1).map_or(-1e9, |q| q.z); let mut l: Option<usize> = None; for (k, g) in self.gens.iter().enumerate() { if g.assis && !g.leve && g.etat == Etat::Rien && g.x.abs() > 3. && g.z < self.z - 7. && g.z > fin + 3. && l.is_none_or(|l| g.z > self.gens[l].z) { l = Some(k); } }
        let g = &mut self.gens[i]; g.etat = Etat::Rate; g.sert = None; g.geste = Geste::Mange; if let Some(k) = l { let g = &mut self.gens[k]; g.etat = Etat::Attend; g.plat = plat; g.sert = p; g.n = self.n; g.geste = Geste::LevePatte; self.evts.push(Evt::Relais); }
    }
    /* ── Contacts ── */
    /// cercle (corps ou plateau) contre obstacle : la sortie la plus courte
    fn contact(&self, o: &Obst, r: f64) -> Option<Corps> { let (dx, dz, e); if o.r > 0. { let x = self.x - o.x; let z = self.z - borne(self.z, o.z + o.d0, o.z + o.d1); let d = { let d = hypot(x, z); if d == 0. { 0.001 } else { d } }; e = o.r + r - d; dx = x / d; dz = z / d; } else { let x = self.x - borne(self.x, o.x - o.w / 2., o.x + o.w / 2.); let z = self.z - borne(self.z, o.z - o.d / 2., o.z + o.d / 2.); let d = hypot(x, z); if d < 1e-4 { dx = 0.; dz = 1.; e = r + o.d / 2.; } else { e = r - d; dx = x / d; dz = z / d; } } (e > 0.).then_some((dx, dz, e)) }
    /// s'appuyer contre une table ne secoue pas le plateau
    fn cogne(&mut self, (nx, nz, e): Corps, o: Option<&Obst>, vo: f64) {
        self.x += nx * e; self.z += nz * e; let vn = (self.vx - vo) * nx + self.vz * nz; if vn >= 0. { return; } let q = -vn * 1.12; let (dx, dz) = (nx * q, nz * q); self.vx += dx; self.vz += dz; self.ux += dx * 0.7; self.uz += dz * 0.7; if -vn < 0.6 { self.appui[0] += dx; self.appui[1] += dz; return; } self.p.choc(dx, dz);
        let Some(o) = o else { return }; let l = if o.k == Genre::Table { o.gens } else { [o.g.unwrap_or(0), 0, 0] }; for g in l { if let Some(i) = self.qui(g) { self.gens[i].emoi = Emoi::Surpris; self.gens[i].t_emoi = 1.; } } if -vn > 0.9 { self.evts.push(Evt::Choc(o.id, o.k, o.g.is_some(), -vn)); }
    }
    /* ── Ceux qui se lèvent, traversent, dansent ── chacun s'annonce avant de bouger : ph 1 est l'annonce */
    fn vivre(&mut self, i: usize, dt: f64) {
        let mut o = self.obst[i]; let pres = self.z - o.z; o.tt += dt; if o.k == Genre::Danse { o.a += dt * 1.7; for (k, g) in o.gens.iter().take(2).enumerate() { if let Some(g) = self.qui(*g) { let a = o.a + k as f64 * PI; let g = &mut self.gens[g]; g.x = o.x + sin(a) * 0.42; g.z = o.z + cos(a) * 0.42; g.cap = a + PI; g.marche = 0.8; } } self.obst[i] = o; return; }
        let Some(ig) = o.g.and_then(|g| self.qui(g)) else { self.obst[i] = o; return }; let mut g = self.gens[ig]; let evts = &mut self.evts;
        let va = |g: &mut Convive, x: f64, z: f64, v: f64| { let (dx, dz) = (x - g.x, z - g.z); let d = hypot(dx, dz); let q = d.min(v * dt); if d > 0.02 { g.x += dx / d * q; g.z += dz / d * q; g.cap += tournant(atan2(dx, dz) - g.cap) * (dt * 9.).min(1.); } g.marche = if d > 0.02 { v } else { 0. }; d < 0.05 }; let mut passe = |o: &mut Obst, g: &mut Convive, p: u8| { o.ph = p; o.tt = 0.; g.annonce = p == 1; if p == 1 { evts.push(Evt::Annonce(o.k)); } };
        match o.k {
            Genre::Leve => { match o.ph { 0 => if pres < 8.5 && pres > 1. { passe(&mut o, &mut g, 1); }, 1 => if o.tt > 1.5 { passe(&mut o, &mut g, 2); g.assis = false; g.geste = Geste::Debout; o.corps = true; }, 2 => if va(&mut g, o.s * 1.75, o.z0 + 0.45, 1.3) { passe(&mut o, &mut g, 3); g.geste = Geste::Etire; }, 3 => { g.marche = 0.; if o.tt > 2.4 { passe(&mut o, &mut g, 4); g.geste = Geste::Debout; } } 4 => if va(&mut g, o.x0, o.z0, 1.3) { passe(&mut o, &mut g, 5); g.assis = true; g.marche = 0.; g.cap = if o.z0 > g.table.map_or(0., |t| t.z) { PI } else { 0. }; g.geste = Geste::Mange; o.corps = false; }, _ => {} } o.x = g.x; o.z = g.z; }
            Genre::Ballons | Genre::Petit => {
                match o.ph { 0 => { if pres < 9.5 { passe(&mut o, &mut g, 1); } if let Some(b) = &mut o.balle { b.y = 0.2; } } 1 => { if let Some(b) = &mut o.balle { b.y = 0.2 + sin(o.tt * 6.5).abs() * 0.75; } if o.tt > 1.5 { passe(&mut o, &mut g, 2); } }
                    2 => { if let Some(b) = &mut o.balle { let e = -o.s * 2.95 - b.x; b.x += if e > 0. { 1. } else { -1. } * e.abs().min(2.1 * dt); b.y = 0.2 + sin(o.tt * 5.).abs() * 0.3 * (1. - o.tt * 0.5).max(0.); b.a += dt * 9. * -o.s; } if (o.balle.is_none() || o.tt > 0.55) && va(&mut g, -o.s * 2.75, o.z, o.v) { passe(&mut o, &mut g, 3); g.marche = 0.; g.cap = 0.; g.geste = if o.balle.is_some() { Geste::Saute } else { Geste::Ballons }; } } _ => {} } o.x = g.x;
            }
            Genre::Chariot => { let a = o.x; if o.att > 0. { o.att -= dt; if o.att <= 0. { evts.push(Evt::Annonce(o.k)); } } else { o.x += o.s * o.v * dt; if o.x.abs() > 1.9 { o.x = signe(o.x) * 1.9; o.s *= -1.; o.att = 1.3; } } o.vx = (o.x - a) / dt; let u = if o.att > 0. { lisse(1. - o.att / 1.1) } else { 1. }; g.x = o.x - o.s * 0.82 * (u * 2. - 1.); g.z = o.z - sin(u * PI) * 0.75; g.cap = o.s * PI / 2. * (u * 2. - 1.); g.marche = if o.att > 1.2 { 0. } else { o.v }; }
            _ => {}
        } self.obst[i] = o; self.gens[ig] = g;
    }
    fn ecouter(&mut self) {
        for d in std::mem::take(&mut self.p.dits) { match d {
            Dit::Chute(p) => { self.oups += 1; self.chutes += 1; self.serie = 0; self.propre = false; if let Some(c) = self.gens.iter_mut().find(|c| c.sert == Some(p.id)) { c.etat = Etat::Triste; c.sert = None; } self.emouvoir(Emoi::Surpris, 9.); self.evts.push(Evt::Chute(p)); if self.oups >= OUPS && !self.fini { self.fini = true; self.evts.push(Evt::Fin); } }
            Dit::Sauve => { self.sauves += 1; self.score += 5.; self.emouvoir(Emoi::Bravo, 5.); self.evts.push(Evt::Sauve); } Dit::Vacille => { self.emouvoir(Emoi::Surpris, 5.); self.evts.push(Evt::Vacille); } Dit::Tinte(k, v) => self.evts.push(Evt::Tinte(k, v)), Dit::Goutte(p) => self.evts.push(Evt::Goutte(p)),
        } }
    }
    /// mx, mz : la commande, de -1 à 1 ; lever : vrai si l'action est tenue
    pub fn avance(&mut self, dt: f64, mut mx: f64, mut mz: f64, lever: bool) {
        if self.fini { return; } self.ralenti += (if self.p.bascule() { 0.7 } else { 1. } - self.ralenti) * (dt * 10.).min(1.); let dt = dt * self.ralenti; self.t += dt; let m = hypot(mx, mz); if m > 1. { mx /= m; mz /= m; }
        let sous = self.obst.iter().find(|o| o.k == Genre::Flaque && hypot(o.x - self.x, o.z - self.z) < o.r).map(|o| (o.id, o.l)); let allure = hypot(self.vx, self.vz);
        // entrer vite sur l'eau ou la glace : les pieds partent, on ne dirige presque plus et le plateau valse. La glace emmène plus loin
        if let Some((id, l)) = sous { if Some(id) != self.glisse && allure > PRUDENT { self.force = b01(0.45 + 0.55 * (allure - PRUDENT) / (VMAX * 0.9 - PRUDENT)); self.duree = if l == 2 { 1.15 } else { 0.85 }; self.derape = self.duree; self.sens = if self.de.un() < 0.5 { -1. } else { 1. }; self.glissades += 1; self.evts.push(Evt::Derape(l, self.force)); } else if self.glisse.is_none() { self.evts.push(Evt::Clapote); } }
        self.glisse = sous.map(|s| s.0); self.derape = (self.derape - dt).max(0.); let k = 1. - exp(-dt / (ELAN * if self.derape > 0. { 7. } else if sous.is_some() { 1.8 } else { 1. })); let av = [self.vx, self.vz];
        self.ux += (mx * VMAX - self.ux) * k; self.uz += (mz * VMAX - self.uz) * k; self.vx += (self.ux - self.vx) * k; self.vz += (self.uz - self.vz) * k; let mut ax = (self.vx - av[0]) / dt; let mut az = (self.vz - av[1]) / dt; self.x += self.vx * dt; self.z += self.vz * dt; self.appui = [0.; 2];
        let mut but: f64 = if lever { 1. } else { 0. }; for i in 0..self.obst.len() {
            let d = self.z - self.obst[i].z; if !(-9. ..=16.).contains(&d) { continue; } if self.obst[i].g.is_some() || self.obst[i].k == Genre::Danse { self.vivre(i, dt); } if d.abs() > 3. { continue; } let o = self.obst[i];
            if o.corps { if let Some(c) = self.contact(&o, CORPS) { self.cogne(c, Some(&o), o.vx); if mz < -0.2 && mx.abs() < 0.6 && c.1 > 0.3 { let s = if o.x.abs() > 2.4 { -signe(o.x) } else { let s = signe(self.x - o.x); if s == 0. { 1. } else { s } }; self.x += s * 1.5 * dt * c.1; } } } // face à une table, on glisse vers le passage au lieu de rester coincé
            if o.bas { if let Some(c) = self.contact(&o, BORD) { if self.haut < 0.6 { if o.k == Genre::Haie { but = but.max(0.75); } else { self.cogne(c, Some(&o), o.vx); } } else { but = but.max(0.75); } } } // le serveur lève tout seul son plateau au-dessus d'une haie : le faire d'avance évite le sursaut
            if o.hauts && self.contact(&o, BORD).is_some() && but > 0.35 { but = 0.35; if self.t - o.vu > 0.6 { self.obst[i].vu = self.t; self.evts.push(Evt::Frole(o.id)); } }
        }
        let h = self.haut; self.haut += borne(but - self.haut, -dt * 3.6, dt * 3.6); if !lever && self.haut - h > dt * 3. && self.haut < 0.12 { self.p.choc(0., 0.7); }
        if self.x.abs() > L - CORPS { self.cogne((-signe(self.x), 0., self.x.abs() - L + CORPS), None, 0.); } if self.z > self.zmin + 13. { self.cogne((0., -1., self.z - self.zmin - 13.), None, 0.); }
        if self.derape > 0. { let u = 1. - self.derape / self.duree; let q = self.force * GLISSE * borne(1.75 / self.p.dur, 1., 1.6) * (1. - u * 0.55); let a = u * self.duree * 6.; ax += self.sens * cos(a) * q; az += sin(a) * q * 0.6; self.vx += self.sens * cos(a) * self.force * 3.4 * dt; } self.p.allure = hypot(self.vx, self.vz); self.p.freine = self.p.allure < hypot(av[0], av[1]) - 0.01; self.p.apres = if self.derape > 0. { 1.8 } else { (self.p.apres - dt).max(0.) }; self.p.valse = if self.derape > 0. { self.force } else { 0. }; // la glissade finie, s'arrêter tout de suite sauve toujours
        ax += self.appui[0] / dt; az += self.appui[1] / dt; self.p.avance(dt, borne(ax, -16., 16.), borne(az, -16., 16.), self.haut); self.ecouter(); if self.fini { return; } self.chrono += dt; for g in &mut self.gens { if g.t_emoi > 0. { g.t_emoi -= dt; if g.t_emoi <= 0. { g.emoi = Emoi::Rien; } } }
        self.zmin = self.zmin.min(self.z); self.etendre(); if self.zmin < self.net - 4. { self.net = self.zmin; let z = self.zmin + 24.; self.obst.retain(|o| o.z < z); self.tables.retain(|o| o.z < z); self.gens.retain(|o| o.z < z); self.comptoirs.retain(|o| o.z < z); self.liste += 1; }
        let c: Vec<Convive> = self.attendus().copied().collect(); self.pourboire = if c.is_empty() { 1. } else { borne(1.3 - 0.75 * self.chrono / 14., 0.4, 1.) };
        for q in c { let s = Self::devant(&q); if hypot(s.x - self.x, s.z - self.z) < s.r { let Some(p) = q.sert.and_then(|p| self.p.retirer(p)) else { continue }; self.serie += 1; self.servis += 1; let gain = rond(p.k.sorte().prix * p.vol * self.pourboire * (1. + ((self.serie - 1) as f64 * 0.1).min(2.))); self.score += gain; if let Some(g) = self.qui(q.id) { let g = &mut self.gens[g]; g.etat = Etat::Servi; g.sert = None; g.geste = Geste::Mange; } self.chrono = 0.; self.emouvoir(Emoi::Bravo, 6.); self.evts.push(Evt::Servi(p, gain, q)); } else if q.z > self.z + 6. { self.relais(q.id); } }
        if let Some(s) = self.comptoirs.iter().find(|q| q.n == self.n + 1).filter(|s| self.z < s.z + 0.6).cloned() { self.charger(s); }
    }
    /// commencer à cette distance du départ, pour les essais
    pub fn sauter(&mut self, m: f64) { self.z = -m; self.zmin = -m; self.avance(1. / 60., 0., 0., false); if let Some(c) = self.comptoirs.iter().find(|c| c.z < self.z) { self.n = c.n - 1; } self.p.plats.clear(); self.evts.clear(); self.avance(1. / 60., 0., 0., false); }
    /// joueur automatique : adresse de 0 (fonce sans regarder le plateau) à 1 (dose, rattrape et contourne de loin)
    pub fn robot(&self, adresse: f64) -> (f64, f64, bool) {
        let Some(c) = self.cible() else { return (0., -1., false) }; let comptoir = c.client.is_none(); let v = 0.62 + 0.38 * (1. - adresse); let la = !comptoir && (self.z - c.z).abs() < 2.2; let loin = 1.6 + 2.2 * adresse; let long = |o: &Obst| if o.r > 0. { o.r } else { o.w / 2. }; let creux = |o: &Obst| if o.r > 0. { o.r } else { 0.3 };
        let obs: Vec<&Obst> = self.obst.iter().filter(|o| o.corps && !(o.k == Genre::Comptoir && self.x > -1.8) && self.z - o.z > -0.5 && self.z - o.z < if la { 0.9 } else { loin + 1.5 }).collect(); let eaux: Vec<&Obst> = self.obst.iter().filter(|o| o.k == Genre::Flaque && self.z - o.z > -o.r && self.z - o.z < loin + 1.5).collect(); let tx = if (self.z - c.z).abs() < 5. && !comptoir { c.x * 0.75 } else { borne(self.x, -1.9, 1.9) }; let (mut mieux, mut choix) = (1e9, tx);
        let mut x = -2.6; while x <= 2.61 { let mut q = (x - tx).abs() * 0.5 + (x - self.x).abs() * 0.35; for o in &obs { if (self.z - o.z).abs() < o.d1 + creux(o) + 0.2 && (self.x - o.x) * (x - o.x) < 0. { q += 9.; } let r = long(o) + CORPS + 0.22; let ox = o.x + if o.vx != 0. { o.vx } else if o.ph == 2 { -o.s * o.v } else { 0. } * 0.5; if (x - ox).abs() < r { q += 6. * (r - (x - ox).abs()) + 2.; } } for o in &eaux { if (x - o.x).abs() < o.r + 0.1 { q += 2.5 * adresse; } } if q < mieux { mieux = q; choix = x; } x += 0.4; }
        let mut dx = (choix - self.x) * 1.3; let mut dz = -1.; if self.z < c.z - 0.4 && !comptoir { dz = 0.6; } let bloc = obs.iter().any(|o| self.z - o.z < 1.2 + o.d1 + creux(o) && self.z - o.z > 0. && (o.x - self.x).abs() < long(o) + CORPS + 0.05); if la && (c.x - self.x).abs() > 1.2 { dz *= 0.3; } if bloc && adresse > 0.2 { dz = if dx.abs() > 0.15 { -0.25 } else { 0.3 }; } let d = hypot(dx, dz); if d > 1. { dx /= d; dz /= d; } dx *= v; dz *= v; if adresse > 0.3 && eaux.iter().any(|o| hypot(o.x - self.x, o.z - self.z) < o.r + 0.7) { dx *= 0.5; dz *= 0.5; }
        let (mut sx, mut sz) = (0., 0.); for p in &self.p.plats { if p.k == Mets::Melon { sx += p.vx * 0.35; sz += p.vz * 0.35; } else { sx += (p.lx + p.mx * 0.1) * 1.6; sz += (p.lz + p.mz * 0.1) * 1.6; } } let h = if self.p.bascule() { 0.3 + 0.7 * (1. - adresse) } else { 1. }; (dx * h + sx * adresse, dz * h + sz * adresse, adresse > 0.3 && self.obst.iter().any(|o| o.k == Genre::Haie && (o.z - self.z).abs() < 1.8 && (o.x - self.x).abs() < o.w / 2. + 1.))
    }
}
