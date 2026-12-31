//! Les règles des vingt énigmes, sans aucun affichage. Chaque état porte ses paramètres, tirés au hasard ou énumérés par `toutes`.
//! `jouer` change l'état et rend un événement, ou rien si rien ne bouge (« non… » : mauvaise idée, réaction drôle) ; `temps` fait avancer ce qui avance tout seul ;
//! `conseil` donne le prochain bon geste depuis n'importe quel état : le robot, le dernier indice et les essais s'en servent.
use std::{collections::{BTreeSet, HashMap}, fmt, hash::Hash};

/// le hasard d'une énigme : un même numéro rejoue le même tirage
#[derive(Clone)] pub struct Graine(u32);
impl Graine {
    pub fn de(s: u32) -> Graine { Graine(s) }
    pub fn un(&mut self) -> f64 { self.0 = self.0.wrapping_add(0x6D2B_79F5); let s = self.0; let mut t = (s ^ s >> 15).wrapping_mul(1 | s); t = t.wrapping_add((t ^ t >> 7).wrapping_mul(61 | t)) ^ t; (t ^ t >> 14) as f64 / 4294967296. }
    pub fn ent(&mut self, n: usize) -> usize { (self.un() * n as f64) as usize }
    fn au<T: Clone>(&mut self, l: &[T]) -> T { l[self.ent(l.len())].clone() }
    fn melange<T: Clone>(&mut self, l: &[T]) -> Vec<T> { let mut l = l.to_vec(); for i in (1..l.len()).rev() { let j = self.ent(i + 1); l.swap(i, j); } l }
}
/// le nom d'une chose : un mot, et son rang s'il y en a plusieurs
#[derive(Clone, Copy, PartialEq, Eq, Debug, Hash)] pub struct Id(pub &'static str, pub i8);
pub const fn mot(s: &'static str) -> Id { Id(s, -1) }
pub const fn no(s: &'static str, i: usize) -> Id { Id(s, i as i8) }
impl Id { pub fn i(self) -> usize { self.1.max(0) as usize } pub fn est(self, s: &str) -> bool { self.1 < 0 && self.0 == s } pub fn de(self, s: &str) -> bool { self.1 >= 0 && self.0 == s } }
impl fmt::Display for Id { fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result { if self.1 < 0 { f.write_str(self.0) } else { write!(f, "{}{}", self.0, self.1) } } }
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Verbe { Touche, Pose, Tourne, Glisse, Mene, Penche, Son, Attend }
use Verbe::*;
/// un geste : ce qu'on fait, à quoi, et où, combien ou dans quel sens
#[derive(Clone, Copy, PartialEq, Debug)] pub struct Coup { pub v: Verbe, pub id: Id, pub ou: Option<Id>, pub n: i32 }
pub const fn touche(id: Id) -> Coup { Coup { v: Touche, id, ou: None, n: 0 } }
pub const fn pose(id: Id, ou: Id) -> Coup { Coup { v: Pose, id, ou: Some(ou), n: 0 } }
pub const fn tourne(id: Id, n: i32) -> Coup { Coup { v: Tourne, id, ou: None, n } }
pub const fn glisse(id: Id, n: i32) -> Coup { Coup { v: Glisse, id, ou: None, n } }
pub const fn mene(id: Id, n: usize) -> Coup { Coup { v: Mene, id, ou: None, n: n as i32 } }
pub const fn penche(n: i32) -> Coup { Coup { v: Penche, id: mot("page"), ou: None, n } }
pub const fn son(muet: bool) -> Coup { Coup { v: Son, id: mot("page"), ou: None, n: muet as i32 } }
pub const ATTEND: Coup = Coup { v: Attend, id: mot(""), ou: None, n: 0 };
/// ce qui vient de se passer : son nom, à qui (`i`), combien ou où (`n`), et si c'était bien (`bien`), raté (`rate`)
#[derive(Clone, Copy, PartialEq, Debug, Default)] pub struct Fait { pub e: &'static str, pub i: usize, pub n: i32, pub bien: bool, pub rate: bool }
impl Fait { pub fn non(&self) -> bool { self.e.starts_with("non") } }
fn dit(e: &'static str) -> Option<Fait> { Some(Fait { e, ..Fait::default() }) }
fn dit_i(e: &'static str, i: usize) -> Option<Fait> { Some(Fait { e, i, ..Fait::default() }) }

fn tour(a: i32, n: i32) -> i32 { a.rem_euclid(n) }
/// le plus court chemin sur un cadran
fn vers(a: i32, b: i32, n: i32) -> i32 { if tour(b - a, n) * 2 <= n { 1 } else { -1 } }
fn perms<T: Clone>(l: &[T]) -> Vec<Vec<T>> { if l.len() < 2 { return vec![l.to_vec()]; } (0..l.len()).flat_map(|i| { let mut q = l.to_vec(); let x = q.remove(i); perms(&q).into_iter().map(move |p| { let mut o = vec![x.clone()]; o.extend(p); o }) }).collect() }
fn semees(id: usize, n: u32) -> Vec<Etat> { (0..n).map(|i| tirer(id, &mut Graine::de(i * 7919 + 5))).collect() }
/// parcours en largeur : la liste des gestes jusqu'au but
fn chemin<S: Clone + Eq + Hash, C: Clone>(depart: S, suites: impl Fn(&S) -> Vec<(C, S)>, but: impl Fn(&S) -> bool) -> Option<Vec<C>> {
    if but(&depart) { return Some(vec![]); } let mut vus: HashMap<S, Option<(S, C)>> = HashMap::from([(depart.clone(), None)]); let mut q = vec![depart];
    while !q.is_empty() { let mut n = vec![]; for s in &q { for (c, t) in suites(s) { if vus.contains_key(&t) { continue; } vus.insert(t.clone(), Some((s.clone(), c))); if but(&t) { let mut l = vec![]; let mut k = t; while let Some(Some((a, c))) = vus.get(&k) { l.push(c.clone()); k = a.clone(); } l.reverse(); return Some(l); } n.push(t); } } q = n; } None
}

/// un labyrinthe de l × h cases ; `ouvert` : les passages entre deux cases, la plus petite d'abord
#[derive(Clone, Debug, PartialEq, Default)] pub struct Laby { pub l: usize, pub h: usize, pub ouvert: BTreeSet<(usize, usize)> }
const QUATRE: [(i32, i32); 4] = [(1, 0), (-1, 0), (0, 1), (0, -1)];
impl Laby {
    fn cote(&self, c: usize, d: (i32, i32)) -> Option<usize> { let (x, y) = ((c % self.l) as i32 + d.0, (c / self.l) as i32 + d.1); (x >= 0 && y >= 0 && x < self.l as i32 && y < self.h as i32).then(|| y as usize * self.l + x as usize) }
    pub fn passe(&self, a: usize, b: usize) -> bool { self.ouvert.contains(&(a.min(b), a.max(b))) }
    pub fn voisins(&self, c: usize) -> Vec<usize> { QUATRE.iter().filter_map(|d| self.cote(c, *d)).filter(|n| self.passe(c, *n)).collect() }
    fn tirer(r: &mut Graine, l: usize, h: usize, trous: usize) -> Laby {
        let mut p = Laby { l, h, ouvert: BTreeSet::new() }; let mut vu = vec![false; l * h]; vu[0] = true; let mut pile = vec![0];
        while let Some(&c) = pile.last() { let o: Vec<usize> = QUATRE.iter().filter_map(|d| p.cote(c, *d)).filter(|n| !vu[*n]).collect(); if o.is_empty() { pile.pop(); continue; } let n = r.au(&o); vu[n] = true; p.ouvert.insert((c.min(n), c.max(n))); pile.push(n); }
        for _ in 0..trous { let c = r.ent(l * h); let (x, y) = (c % l, c / l); if if r.un() < 0.5 { x < l - 1 } else { y == h - 1 } { if x < l - 1 { p.ouvert.insert((c, c + 1)); } } else if y < h - 1 { p.ouvert.insert((c, c + l)); } } p
    }
}

/* ── 1. Une sculpture tourne devant une lampe : son ombre est un chiffre, puis un autre ── */
#[derive(Clone)] pub struct Ombre { pub a: i32, pub b: i32, pub ang: i32, pub d: [i32; 2], pub vu: [bool; 2] }
impl Ombre {
    fn neuf(a: i32, b: i32, ang: i32) -> Ombre { Ombre { a, b, ang, d: [0; 2], vu: [false; 2] } }
    fn jouer(&mut self, c: Coup) -> Option<Fait> { let n = if c.n == -1 { -1 } else { 1 }; if c.id.est("plateau") { self.ang = tour(self.ang + n, 8); if self.ang == 0 { self.vu[0] = true; } if self.ang == 2 { self.vu[1] = true; } return dit(if self.ang == 0 || self.ang == 2 { "net" } else { "tourne" }); } if !c.id.de("m") { return None; } let i = c.id.i(); self.d[i] = tour(self.d[i] + n, 10); dit_i("molette", i) }
    fn conseil(&self) -> Option<Coup> { for i in 0..2 { let b = [self.a, self.b][i]; if self.d[i] == b { continue; } return Some(if !self.vu[i] { tourne(mot("plateau"), vers(self.ang, i as i32 * 2, 8)) } else { tourne(no("m", i), vers(self.d[i], b, 10)) }); } None }
}
/* ── 2. Une clé de fer enfermée sous une vitre : seul l'aimant la guide ── */
#[derive(Clone)] pub struct Aimant { pub l: Laby, pub depart: usize, pub sortie: usize, pub banane: bool, pub cle: usize, pub tenu: bool }
impl Aimant {
    fn tirer(r: &mut Graine) -> Aimant { let l = Laby::tirer(r, 6, 5, 2); let sortie = 5 + 6 * r.ent(5); let mut n = 0; loop { let cle = r.ent(5) * 6 + r.ent(2); let court = Self::route(&l, cle, sortie).len() < 8; if court && n < 40 { n += 1; continue; } return Aimant { depart: cle, cle, sortie, banane: r.un() < 0.5, tenu: false, l }; } }
    fn route(l: &Laby, a: usize, b: usize) -> Vec<usize> { chemin(a, |c| l.voisins(*c).into_iter().map(|v| (v, v)).collect(), |c| *c == b).unwrap_or_default() }
    fn jouer(&mut self, c: Coup) -> Option<Fait> { if c.v != Mene { return None; } if c.id.est("banane") { return dit("nonBanane"); } let k = c.n as usize; if !self.l.voisins(self.cle).contains(&k) { if k == self.cle && !self.tenu { self.tenu = true; return dit("colle"); } return None; } self.tenu = true; self.cle = k; dit("glisse") }
}
/* ── 3. Une clé prise dans la glace, une bouilloire, trois boutons qui ne disent pas ce qu'ils font ── */
pub const FEU: usize = 0; pub const VENT: usize = 1; pub const RADIO: usize = 2; const NOMS_GLACE: [&str; 3] = ["feu", "vent", "radio"];
#[derive(Clone)] pub struct Glace { pub b: [usize; 3], pub cote: usize, pub on: [bool; 3], pub bouilloire: &'static str, pub glacon: &'static str, pub cle: &'static str, pub chaud: f64, pub fonte: f64, pub ouvert: bool }
impl Glace {
    fn neuf(b: &[usize], cote: usize) -> Glace { Glace { b: [b[0], b[1], b[2]], cote, on: [false; 3], bouilloire: "table", glacon: "assiette", cle: "glace", chaud: 0., fonte: 0., ouvert: false } }
    fn jouer(&mut self, c: Coup) -> Option<Fait> {
        if c.v == Touche && c.id.de("b") { let q = self.b[c.id.i()]; self.on[q] = !self.on[q]; return Some(Fait { e: NOMS_GLACE[q], bien: self.on[q], ..Fait::default() }); }
        if c.v != Pose { return None; } let fond = self.fonte >= 1.; let ou = c.ou?.0;
        if c.id.est("bouilloire") { match ou { "feu" => { if self.glacon == "feu" && !fond { return dit("nonOccupe"); } self.bouilloire = "feu"; return dit("pose"); } "table" => { self.bouilloire = "table"; return dit("pose"); } "plante" => { self.bouilloire = "table"; return dit(if self.chaud > 0.9 { "nonThe" } else { "nonPlic" }); } "glace" => { self.bouilloire = "table"; if fond { return None; } if self.chaud < 1. { return dit("nonFroid"); } self.fonte = 1.; self.cle = "table"; return dit("fond"); } _ => {} } }
        if c.id.est("glacon") && !fond { match ou { "feu" => { if self.bouilloire == "feu" { return dit("nonOccupe"); } self.glacon = "feu"; return dit("pose"); } "serrure" => return dit("nonGlacon"), "table" | "assiette" => { self.glacon = ou; return dit("pose"); } _ => {} } }
        if c.id.est("cle") && fond { match ou { "serrure" => { self.ouvert = true; return dit("serrure"); } "table" => return dit("pose"), "plante" => return dit("nonPlic"), _ => {} } } None
    }
    fn temps(&mut self, dt: f64) -> Option<Fait> { if self.on[FEU] && self.bouilloire == "feu" && self.chaud < 1. { self.chaud = (self.chaud + dt / 4.).min(1.); if self.chaud == 1. { return dit("siffle"); } } if self.on[FEU] && self.glacon == "feu" && self.fonte < 1. { self.fonte = (self.fonte + dt / 4.5).min(1.); if self.fonte == 1. { self.cle = "table"; return dit("fond"); } } None }
    fn conseil(&self) -> Coup { if self.fonte >= 1. { return pose(mot("cle"), mot("serrure")); } if self.chaud >= 1. { return pose(mot("bouilloire"), mot("glace")); } let f = if self.on[FEU] { ATTEND } else { touche(no("b", self.b.iter().position(|q| *q == FEU).unwrap())) }; if self.glacon == "feu" || self.bouilloire == "feu" { f } else { pose(mot("bouilloire"), mot("feu")) } }
}
/* ── 4. Un rayon de lumière, des miroirs à tourner, un miroir à remettre à sa place ── */
pub const ML: usize = 6; pub const MH: usize = 4;
/// `bon` : le sens qui renvoie le rayon au bon endroit, −1 pour un miroir qui n'y sert pas
#[derive(Clone, Copy, Debug)] pub struct Miroir { pub c: usize, pub bon: i32 }
#[derive(Clone)] pub struct Miroirs { pub s: usize, pub but: usize, pub m: Vec<Miroir>, pub libre: usize, pub o: Vec<i32>, pub pose: bool }
impl Miroirs {
    fn tirer(r: &mut Graine) -> Miroirs {
        'essai: loop {
            let s = r.ent(MH); let mut pris = BTreeSet::new(); let mut m = vec![]; let (mut x, mut y, mut dx, mut dy) = (-1i32, s as i32, 1i32, 0i32);
            let mut pas = |n: usize, x: &mut i32, y: &mut i32, dx: i32, dy: i32| { for _ in 0..n { *x += dx; *y += dy; if *x < 0 || *y < 0 || *x >= ML as i32 || *y >= MH as i32 || !pris.insert(*y as usize * ML + *x as usize) { return false; } } true };
            let n = 3 + r.ent(2); for k in 0..n { if !pas(1 + r.ent(3) + (k == 0) as usize, &mut x, &mut y, dx, dy) { continue 'essai; } let o = (r.un() >= 0.5) as i32; m.push(Miroir { c: y as usize * ML + x as usize, bon: o }); (dx, dy) = if o > 0 { (dy, dx) } else { (-dy, -dx) }; }
            if !pas(1 + r.ent(3), &mut x, &mut y, dx, dy) { continue; } let but = y as usize * ML + x as usize; let mut n = 0; while m.len() < 6 && n < 60 { n += 1; let c = r.ent(ML * MH); if pris.insert(c) { m.push(Miroir { c, bon: -1 }); } }
            let vrais = m.iter().filter(|m| m.bon >= 0).count(); let libre = r.ent(vrais); let o = m.iter().enumerate().map(|(i, m)| if i < vrais && r.un() < 0.7 { 1 - m.bon } else { r.ent(2) as i32 }).collect(); let mut p = Miroirs { s, but, m, libre, o, pose: false };
            if vrais < 3 || p.rayon().1 { continue; } p.pose = true; if p.rayon().1 { continue; } p.pose = false; return p;
        }
    }
    /// le rayon, case par case : ses coudes, et s'il touche le cristal
    pub fn rayon(&self) -> (Vec<[f64; 2]>, bool) {
        let (mut x, mut y, mut dx, mut dy) = (-1i32, self.s as i32, 1i32, 0i32); let mut pts = vec![[-1., self.s as f64]];
        for _ in 0..60 { x += dx; y += dy; if x < 0 || y < 0 || x >= ML as i32 || y >= MH as i32 { pts.push([x as f64 - dx as f64 * 0.45, y as f64 - dy as f64 * 0.45]); return (pts, false); } let c = y as usize * ML + x as usize; if c == self.but { pts.push([x as f64, y as f64]); return (pts, true); } let Some(i) = self.m.iter().position(|m| m.c == c) else { continue }; if i == self.libre && !self.pose { continue; } pts.push([x as f64, y as f64]); (dx, dy) = if self.o[i] > 0 { (dy, dx) } else { (-dy, -dx) }; } (pts, false)
    }
    fn jouer(&mut self, c: Coup) -> Option<Fait> { if !c.id.de("m") { return None; } let i = c.id.i(); if c.v == Touche { self.o[i] = 1 - self.o[i]; return Some(Fait { e: "pivote", i, bien: self.rayon().1, ..Fait::default() }); } if c.v == Pose && i == self.libre { match c.ou?.0 { "socle" => { self.pose = true; return dit("pose"); } "table" => { self.pose = false; return dit("pose"); } "lueur" => return dit("nonMiroir"), _ => {} } } None }
    fn conseil(&self) -> Option<Coup> { if !self.pose { return Some(pose(no("m", self.libre), mot("socle"))); } self.m.iter().enumerate().find(|(i, m)| m.bon >= 0 && m.bon != self.o[*i]).map(|(i, _)| touche(no("m", i))) }
}
/* ── 5. Un oiseau mécanique chante cinq notes ; les clochettes portent les mêmes signes ── */
#[derive(Clone)] pub struct Melodie { pub n: [usize; 5], pub joue: usize, pub chant: usize }
impl Melodie {
    fn tirer(r: &mut Graine) -> Melodie { let mut n: Vec<usize> = vec![]; while n.len() < 5 { let x = r.ent(5); if n.last() != Some(&x) { n.push(x); } } Melodie { n: n.try_into().unwrap(), joue: 0, chant: 0 } }
    fn jouer(&mut self, c: Coup) -> Option<Fait> { if c.v != Touche { return None; } if c.id.est("oiseau") { self.chant += 1; self.joue = 0; return dit("chante"); } if !c.id.de("c") { return None; } let i = c.id.i(); let note = |bien, rate| Some(Fait { e: "note", i, bien, rate, ..Fait::default() }); if self.n.get(self.joue) == Some(&i) { self.joue += 1; return note(true, false); } let avant = self.joue; self.joue = (self.n[0] == i) as usize; note(false, avant > 1) }
}
/* ── 6. Une balance qui ne s'ouvre qu'en équilibre ; les animaux ne pèsent pas ce qu'on croit ── */
const CIBLES: [i32; 7] = [4, 6, 7, 9, 12, 14, 15];
#[derive(Clone)] pub struct Balance { pub poids: [i32; 5], pub cible: i32, pub plateau: [bool; 5] }
impl Balance {
    fn neuf(p: &[i32], cible: i32) -> Balance { Balance { poids: p.try_into().unwrap(), cible, plateau: [false; 5] } }
    pub fn somme(&self) -> i32 { (0..5).filter(|i| self.plateau[*i]).map(|i| self.poids[i]).sum() }
    fn jouer(&mut self, c: Coup) -> Option<Fait> { let ou = c.ou.map_or("", |o| o.0); if c.v != Pose || !c.id.de("a") || (ou != "plateau" && ou != "table") { return if ou == "pierre" { dit("nonPierre") } else { None }; } let (i, haut) = (c.id.i(), ou == "plateau"); if self.plateau[i] == haut { return if haut { None } else { dit("pose") }; } let avant = self.somme(); self.plateau[i] = haut; let s = self.somme(); dit_i(if !haut { "pose" } else if s > self.cible && avant <= self.cible { "trop" } else { "pese" }, i) }
    fn conseil(&self) -> Option<Coup> { let ici: usize = (0..5).filter(|i| self.plateau[*i]).map(|i| 1 << i).sum(); let mut bon = (9, 0); for k in 0..32usize { if (0..5).filter(|i| k >> i & 1 > 0).map(|i| self.poids[i]).sum::<i32>() == self.cible { let d = (k ^ ici).count_ones(); if d < bon.0 { bon = (d, k); } } } let k = bon.1; (0..5).find(|i| ici >> i & 1 > 0 && k >> i & 1 == 0).map(|i| pose(no("a", i), mot("table"))).or_else(|| (0..5).find(|i| ici >> i & 1 == 0 && k >> i & 1 > 0).map(|i| pose(no("a", i), mot("plateau")))) }
}
/* ── 7. Des engrenages à choisir selon la place entre les axes ── */
pub const DENTS: [usize; 4] = [10, 14, 18, 23]; pub fn rayon_roue(g: usize) -> f64 { DENTS[g] as f64 * 0.05 }
#[derive(Clone)] pub struct Engrenages { pub ordre: [usize; 3], pub axe: [Option<usize>; 3], pub tours: usize }
impl Engrenages {
    fn neuf(o: &[usize]) -> Engrenages { Engrenages { ordre: [o[0], o[1], o[2]], axe: [None; 3], tours: 0 } }
    pub fn axes(&self) -> [[f64; 2]; 5] { let o = self.ordre; let r = [0.7, rayon_roue(o[0]), rayon_roue(o[1]), rayon_roue(o[2]), 0.7]; let mut l = [[0f64; 2]; 5]; let mut s = 1.; for i in 1..5 { let (d, a) = (r[i - 1] + r[i], 0.52 * s); l[i] = [l[i - 1][0] + d * libm::cos(a), l[i - 1][1] + d * libm::sin(a)]; s = -s; } let mx = (l[0][0] + l[4][0]) / 2.; let my = (l.iter().map(|p| p[1]).fold(9., f64::min) + l.iter().map(|p| p[1]).fold(-9., f64::max)) / 2.; l.map(|p| [p[0] - mx, p[1] - my]) }
    pub fn rayons(&self) -> [f64; 5] { let q = |k: usize| self.axe[k].map_or(0., rayon_roue); [0.7, q(0), q(1), q(2), 0.7] }
    /// combien de roues suivent la manivelle
    pub fn entraine(&self) -> usize { let (r, a) = (self.rayons(), self.axes()); let mut n = 0; while n < 4 && r[n + 1] > 0. && (libm::hypot(a[n + 1][0] - a[n][0], a[n + 1][1] - a[n][1]) - r[n] - r[n + 1]).abs() < 0.02 { n += 1; } n }
    fn jouer(&mut self, c: Coup) -> Option<Fait> {
        if c.id.est("manivelle") { let n = self.entraine(); if n == 4 { self.tours += 1; } return Some(Fait { e: if n == 4 { "marche" } else { "tourne" }, n: n as i32, ..Fait::default() }); } if c.v != Pose || !c.id.de("g") { return None; } let g = c.id.i(); let de = self.axe.iter().position(|a| *a == Some(g)); let ou = c.ou?;
        if ou.est("table") { if let Some(d) = de { self.axe[d] = None; } return dit("pose"); } if !ou.de("x") { return None; } let k = ou.i(); if self.axe[k] == Some(g) { return None; } let av = self.axe; if let Some(d) = de { self.axe[d] = None; } self.axe[k] = Some(g); let (r, a) = (self.rayons(), self.axes());
        if (0..5).any(|i| i != k + 1 && r[i] > 0. && libm::hypot(a[i][0] - a[k + 1][0], a[i][1] - a[k + 1][1]) < r[i] + r[k + 1] - 0.02) { self.axe = av; if let Some(d) = de { self.axe[d] = None; } return dit("nonGros"); } Some(Fait { e: "axe", n: k as i32, ..Fait::default() })
    }
    fn conseil(&self) -> Coup { let Some(k) = (0..3).find(|k| self.axe[*k] != Some(self.ordre[*k])) else { return tourne(mot("manivelle"), 1) }; for j in 0..3 { if let Some(g) = self.axe[j].filter(|g| *g != self.ordre[j]) { return pose(no("g", g), mot("table")); } } pose(no("g", self.ordre[k]), no("x", k)) }
}
/* ── 8. Deux carafes et une quantité exacte ── */
const VERRES: [[i32; 3]; 11] = [[3, 5, 4], [3, 5, 1], [2, 5, 1], [3, 4, 2], [2, 5, 3], [3, 7, 4], [3, 7, 1], [4, 5, 3], [4, 5, 2], [2, 7, 5], [2, 7, 3]];
#[derive(Clone)] pub struct Verres { pub max: [i32; 2], pub but: i32, pub eau: [i32; 2], pub bon: Option<usize> }
impl Verres {
    fn neuf(v: [i32; 3]) -> Verres { Verres { max: [v[0], v[1]], but: v[2], eau: [0; 2], bon: None } }
    fn suite(&self, e: [i32; 2], i: usize, c: Id) -> [i32; 2] { let j = 1 - i; let mut n = e; if c.est("source") { n[i] = self.max[i]; } else if c.est("plante") { n[i] = 0; } else if c == no("v", j) { let q = e[i].min(self.max[j] - e[j]); n[i] -= q; n[j] += q; } n }
    fn jouer(&mut self, c: Coup) -> Option<Fait> { if c.v != Pose || !c.id.de("v") { return None; } let (i, ou) = (c.id.i(), c.ou?); if ou.est("table") { return dit("pose"); } if ou.est("socle") { if self.eau[i] == self.but { self.bon = Some(i); return dit_i("juste", i); } return dit_i(if self.eau[i] > self.but { "nonTrop" } else { "nonPeu" }, i); } let n = self.suite(self.eau, i, ou); if n == self.eau { return dit("nonVide"); } self.eau = n; dit_i(if ou.est("source") { "remplit" } else if ou.est("plante") { "arrose" } else { "verse" }, i) }
    fn conseil(&self) -> Option<Coup> { let l = chemin(self.eau, |e| (0..2).flat_map(|i| [mot("source"), mot("plante"), no("v", 1 - i)].map(|c| (pose(no("v", i), c), self.suite(*e, i, c)))).collect(), |e| e.contains(&self.but))?; l.first().copied().or_else(|| Some(pose(no("v", self.eau.iter().position(|e| *e == self.but)?), mot("socle")))) }
}
/* ── 9. Une photo déchirée montre dans quel ordre ranger quatre pots ── */
#[derive(Clone)] pub struct Photo { pub ordre: [usize; 4], pub t: [usize; 6], pub r: [i32; 6], pub pots: [usize; 4] }
impl Photo {
    fn tirer(r: &mut Graine) -> Photo { let six: Vec<usize> = (0..6).collect(); let quatre = &six[..4]; let t = loop { let p = r.melange(&six); if !p.iter().enumerate().any(|(i, x)| *x == i) { break p; } }; let ordre = r.melange(quatre); let pots = loop { let p = r.melange(quatre); if p.iter().zip(&ordre).filter(|(a, b)| a == b).count() <= 1 { break p; } }; Photo { t: t.try_into().unwrap(), r: std::array::from_fn(|_| r.ent(4) as i32), ordre: ordre.try_into().unwrap(), pots: pots.try_into().unwrap() } }
    pub fn entiere(&self) -> bool { self.t.iter().enumerate().all(|(i, x)| *x == i) && self.r == [0; 6] }
    fn jouer(&mut self, c: Coup) -> Option<Fait> { let i = c.id.i(); if c.v == Touche && c.id.de("t") { self.r[i] = tour(self.r[i] + 1, 4); return dit_i(if self.entiere() { "entiere" } else { "papier" }, i); } if c.v != Pose { return None; } let ou = c.ou?; if c.id.de("t") && ou.de("s") { let (a, b) = (self.t.iter().position(|x| *x == i)?, ou.i()); if a == b { return None; } self.t.swap(a, b); return dit_i(if self.entiere() { "entiere" } else { "papier" }, i); } if c.id.de("p") && ou.de("q") { let (a, b) = (self.pots.iter().position(|x| *x == i)?, ou.i()); if a == b { return None; } self.pots.swap(a, b); return dit_i("pot", i); } None }
    fn conseil(&self) -> Option<Coup> { for s in 0..6 { if self.t[s] != s { return Some(pose(no("t", s), no("s", s))); } if self.r[s] != 0 { return Some(touche(no("t", s))); } } let q = (0..4).find(|q| self.pots[*q] != self.ordre[*q])?; Some(pose(no("p", self.ordre[q]), no("q", q))) }
}
/* ── 10. Dans le noir, la lampe révèle des empreintes qui mènent au bon chapeau ── */
#[derive(Clone)] pub struct Empreintes { pub g: usize, pub pile: bool, pub k: usize, pub n: usize, pub trouve: bool }
impl Empreintes {
    fn jouer(&mut self, c: Coup) -> Option<Fait> { if c.v == Pose && c.id.est("pile") { return match c.ou?.0 { "lampe" => { self.pile = true; dit("allume") } "table" => dit("pose"), _ => None }; } if c.v != Touche || !c.id.de("h") { return None; } let i = c.id.i(); if i == self.k { self.trouve = true; return dit_i("trouve", i); } self.n += 1; self.k = (self.k + 1 + (self.g + self.n) % 4) % 5; Some(Fait { e: "nonChapeau", i, n: self.n as i32, ..Fait::default() }) }
}
/* ── 11. Une graine, de l'eau, un rayon de lune : laquelle montera assez haut ? ── */
pub const FLEUR: usize = 0; pub const CHAMPI: usize = 1; pub const HARICOT: usize = 2;
#[derive(Clone)] pub struct Pousse { pub sacs: [usize; 3], pub cote: usize, pub graine: Option<usize>, pub eau: bool, pub plein: bool, pub rayon: bool, pub pousse: f64 }
impl Pousse {
    fn toutes() -> Vec<Pousse> { perms(&[FLEUR, CHAMPI, HARICOT]).into_iter().flat_map(|s| [0, 1].map(|cote| Pousse { sacs: [s[0], s[1], s[2]], cote, graine: None, eau: false, plein: false, rayon: false, pousse: 0. })).collect() }
    fn jouer(&mut self, c: Coup) -> Option<Fait> {
        if c.v == Touche && c.id.est("pot") { self.graine?; self.graine = None; self.eau = false; self.pousse = 0.; return dit("vide"); } if c.v != Pose { return None; } let ou = c.ou?.0;
        if c.id.est("arrosoir") { match ou { "fontaine" => { if self.plein { return dit("nonPlein"); } self.plein = true; return dit("remplit"); } "pot" => { if !self.plein { return dit("nonSec"); } self.plein = false; if self.eau { return dit("nonTrempe"); } self.eau = true; return dit("arrose"); } "lueur" => return dit(if self.plein { "nonDouche" } else { "nonSec" }), "table" => return dit("pose"), _ => {} } }
        if c.id.est("pot") && (ou == "rayon" || ou == "table") { let la = ou == "rayon"; if self.rayon == la { return if la { None } else { dit("pose") }; } self.rayon = la; return dit("pot"); }
        if c.id.de("s") { return match ou { "table" => dit("pose"), "lueur" => dit("nonGraine"), "pot" => { if self.graine.is_some() { return dit("nonDeja"); } self.graine = Some(self.sacs[c.id.i()]); dit("seme") } _ => None }; } None
    }
    fn temps(&mut self, dt: f64) -> Option<Fait> { if self.graine.is_some() && self.eau && self.rayon && self.pousse < 1. { self.pousse = (self.pousse + dt / 4.).min(1.); if self.pousse == 1. { return dit(if self.graine == Some(HARICOT) { "haut" } else { "nonPetit" }); } } None }
    fn conseil(&self) -> Coup { match self.graine { Some(g) if g != HARICOT => touche(mot("pot")), None => pose(no("s", self.sacs.iter().position(|s| *s == HARICOT).unwrap()), mot("pot")), _ if !self.eau => pose(mot("arrosoir"), mot(if self.plein { "pot" } else { "fontaine" })), _ => if self.rayon { ATTEND } else { pose(mot("pot"), mot("rayon")) } } }
}
/* ── 12. Une bille descend de planche en planche ; certaines sont vissées ── */
/// rang i : i + 1 planches ; en k, la bille part à gauche (vers k) ou à droite (vers k + 1)
pub fn planche(i: usize, k: usize) -> usize { i * (i + 1) / 2 + k }
#[derive(Clone)] pub struct Toboggan { pub o: [usize; 10], pub vis: [bool; 10], pub but: usize, pub bille: usize, pub bon: bool }
impl Toboggan {
    fn tirer(r: &mut Graine) -> Toboggan { loop { let o = std::array::from_fn(|_| r.ent(2)); let vis = std::array::from_fn(|_| r.un() < 0.4); let t = Toboggan { o, vis, but: r.ent(5), bille: 0, bon: false }; if t.trouver().is_some_and(|b| b.len() >= 2) && t.trajet().1 != t.but { return t; } } }
    /// la colonne de la bille à chaque rang, puis à l'arrivée
    pub fn trajet(&self) -> ([usize; 4], usize) { let mut k = 0; let l = std::array::from_fn(|i| { let a = k; k += self.o[planche(i, k)]; a }); (l, k) }
    fn trouver(&self) -> Option<Vec<usize>> { let mut b: Option<Vec<usize>> = None; 'q: for q in 0..16 { let mut k = 0; let mut f = vec![]; for i in 0..4 { let (p, d) = (planche(i, k), q >> i & 1); if self.o[p] != d { if self.vis[p] { continue 'q; } f.push(p); } k += d; } if k == self.but && b.as_ref().is_none_or(|b| f.len() < b.len()) { b = Some(f); } } b }
    fn jouer(&mut self, c: Coup) -> Option<Fait> { if c.v != Touche { return None; } if c.id.est("bille") { self.bille += 1; self.bon = self.trajet().1 == self.but; return Some(Fait { e: "part", bien: self.bon, n: self.trajet().1 as i32, ..Fait::default() }); } if !c.id.de("p") { return None; } let i = c.id.i(); if self.vis[i] { return dit_i("nonVis", i); } self.o[i] = 1 - self.o[i]; dit_i("planche", i) }
}
/* ── 13. Un caméléon grognon se calme quand la bassine prend sa couleur ── */
#[derive(Clone)] pub struct Cameleon { pub but: [usize; 3], pub ordre: [usize; 3], pub mix: [usize; 3], pub vu: usize }
impl Cameleon {
    fn toutes() -> Vec<Cameleon> { [[1, 1, 0], [1, 0, 1], [0, 1, 1], [2, 1, 0], [2, 0, 1], [1, 2, 0], [0, 2, 1], [1, 0, 2], [0, 1, 2]].into_iter().flat_map(|but| perms(&[0, 1, 2]).into_iter().map(move |o| Cameleon { but, ordre: [o[0], o[1], o[2]], mix: [0; 3], vu: 0 })).collect() }
    fn jouer(&mut self, c: Coup) -> Option<Fait> { if c.v == Touche && c.id.est("cameleon") { self.vu += 1; return dit("montre"); } if c.v == Touche && c.id.est("bonde") { if self.mix == [0; 3] { return None; } self.mix = [0; 3]; return dit("vide"); } if c.v != Pose || !c.id.de("f") { return None; } let i = c.id.i(); match c.ou?.0 { "table" => dit("pose"), "cameleon" => dit("nonGoutte"), "bassine" => { let n: usize = self.mix.iter().sum(); if n >= 3 { return dit("nonDeborde"); } self.mix[i] += 1; Some(Fait { e: "goutte", i, rate: n == 2 && self.mix != self.but, ..Fait::default() }) } _ => None } }
    fn conseil(&self) -> Option<Coup> { if self.vu == 0 { return Some(touche(mot("cameleon"))); } if (0..3).any(|i| self.mix[i] > self.but[i]) { return Some(touche(mot("bonde"))); } (0..3).find(|i| self.mix[*i] < self.but[*i]).map(|i| pose(no("f", i), mot("bassine"))) }
}
/* ── 14. On tourne l'horloge, le soleil suit, et l'ombre du cadran avec lui ── */
#[derive(Clone)] pub struct Cadran { pub but: i32, pub h: i32, pub vu: bool, pub tient: f64 }
pub fn nuit(h: i32) -> bool { !(1..=7).contains(&h) }
impl Cadran {
    fn neuf(but: i32) -> Cadran { Cadran { but, h: if but == 3 { 6 } else { 4 }, vu: false, tient: 0. } }
    fn jouer(&mut self, c: Coup) -> Option<Fait> { if !c.id.est("horloge") { return None; } self.h = tour(self.h + if c.n == -1 { -1 } else { 1 }, 12); self.tient = 0.; if nuit(self.h) { self.vu = true; } Some(Fait { e: "heure", n: self.h, ..Fait::default() }) }
    fn temps(&mut self, dt: f64) -> Option<Fait> { if self.h == self.but + 1 { self.tient += dt; if self.tient > 0.9 && self.tient - dt <= 0.9 { return dit("juste"); } } None }
}
/* ── 15. Cinq ficelles emmêlées, deux loquets… et des surprises au bout des autres ── */
#[derive(Clone)] pub struct Ficelles { pub p: [usize; 5], pub g: usize, pub tire: [bool; 5], pub loquets: usize }
impl Ficelles {
    fn neuf(p: &[usize], g: usize) -> Ficelles { Ficelles { p: p.try_into().unwrap(), g, tire: [false; 5], loquets: 0 } }
    fn jouer(&mut self, c: Coup) -> Option<Fait> { if c.v != Touche || !c.id.de("f") { return None; } let i = c.id.i(); let o = self.p[i]; let e = if o < 2 { if self.tire[i] { "mou" } else { self.tire[i] = true; self.loquets += 1; "loquet" } } else { ["nonCanard", "nonConfettis", "nonGant"][o - 2] }; Some(Fait { e, i, n: o as i32, ..Fait::default() }) }
}
/* ── 16. Des blocs de bois coincés dans une boîte ── */
const PLANS: [&str; 16] = ["1220 0421 0220 0123 0322 1023 0423", "1220 0222 1121 1320 0322 1432 0422", "1220 1423 0023 0320 0221 0421 0322", "1220 1430 1021 0422 0322 1423 0222", "1220 0120 0322 1321 1432 1022 0221", "1220 0221 0321 0421 0020 1431 1021", "1220 0221 0020 0321 1323 1320 1031", "1220 0223 1123 1320 0221 1423 0322", "1220 0221 0321 1423 1031 1321 0421", "1220 0322 1423 0421 0223 0120 1122", "1220 0023 1020 1022 0222 0322 1432", "1220 1423 0223 0221 0020 0321 1021", "1220 0323 0321 0221 0020 1031 0421", "1220 0120 0222 1432 0322 1022 0023", "1220 0020 0322 0023 1022 0222 1431", "1220 0222 0020 0421 1122 0123 1432"];
/// une pièce couchée ou debout : sa ligne, sa longueur ; la première est celle qui doit sortir
#[derive(Clone, Copy, Debug)] pub struct Bloc { pub couche: bool, pub f: i32, pub n: i32 }
#[derive(Clone)] pub struct Blocs { pub b: Vec<Bloc>, pub p: Vec<i32> }
impl Blocs {
    fn toutes() -> Vec<Blocs> { PLANS.iter().flat_map(|s| [false, true].map(|miroir| { let (mut b, mut q) = (vec![], vec![]); for m in s.split(' ') { let c: Vec<i32> = m.bytes().map(|c| (c - b'0') as i32).collect(); let (h, mut f, n, mut p) = (c[0] > 0, c[1], c[2], c[3]); if miroir { if h { f = 4 - f } else { p = 5 - n - p } } b.push(Bloc { couche: h, f, n }); q.push(p); } Blocs { b, p: q } })).collect() }
    /// jusqu'où un bloc peut glisser, des deux côtés
    pub fn libre(&self, p: &[i32], i: usize) -> (i32, i32) { let mut g = [false; 25]; for (j, b) in self.b.iter().enumerate() { if j != i { for k in 0..b.n { g[(if b.couche { b.f * 5 + p[j] + k } else { (p[j] + k) * 5 + b.f }) as usize] = true; } } } let m = self.b[i]; let vide = |t: i32| (0..5).contains(&t) && !g[(if m.couche { m.f * 5 + t } else { t * 5 + m.f }) as usize]; let (mut a, mut b) = (p[i], p[i]); while vide(a - 1) { a -= 1; } while vide(b + m.n) { b += 1; } (a, b) }
    fn jouer(&mut self, c: Coup) -> Option<Fait> { if c.v != Glisse || !c.id.de("b") { return None; } let i = c.id.i(); let (a, b) = self.libre(&self.p, i); let q = c.n.min(b).max(a); if q == self.p[i] { return if c.n == q { None } else { dit_i("nonBute", i) }; } self.p[i] = q; dit_i("bloc", i) }
    fn conseil(&self) -> Option<Coup> { chemin(self.p.clone(), |p| (0..self.b.len()).flat_map(|i| { let (a, b) = self.libre(p, i); (a..=b).filter(|q| *q != p[i]).map(|q| { let mut n = p.clone(); n[i] = q; (glisse(no("b", i), q), n) }).collect::<Vec<_>>() }).collect(), |p| p[0] == 3)?.first().copied() }
}
/* ── 17. Une lampe sans ampoule… et une ampoule dans l'interface du jeu ── */
#[derive(Clone)] pub struct Ampoule { pub cote: usize, pub ordre: usize, pub prise: bool, pub ou: &'static str }
impl Ampoule {
    fn neuf(cote: usize, ordre: usize) -> Ampoule { Ampoule { cote, ordre, prise: false, ou: "page" } }
    fn jouer(&mut self, c: Coup) -> Option<Fait> { if c.v != Pose { return None; } let ou = c.ou?.0; if c.id.est("fiche") { return match ou { "mur" if !self.prise => { self.prise = true; dit(if self.ou == "douille" { "lumiere" } else { "clic" }) } "table" => { self.prise = false; dit("pose") } _ => None }; } if c.id.est("ampoule") { return match ou { "douille" => { if self.ou == ou { return None; } self.ou = ou; dit(if self.prise { "lumiere" } else { "visse" }) } "table" | "page" => { self.ou = ou; dit("pose") } _ => None }; } if let Some(i) = ["poire", "oeuf", "bouchon"].iter().position(|n| c.id.est(n)) { return match ou { "douille" => dit_i("nonLampe", i), "table" => dit("pose"), _ => None }; } None }
}
/* ── 18. Un gramophone sans bouton : c'est le bouton du son de la page qui l'arrête, ou qui réveille le dormeur ── */
#[derive(Clone)] pub struct Silence { /// l'état voulu
    pub voulu: bool, pub muet: bool, pub tient: f64, pub bouton: bool }
impl Silence {
    fn neuf(voulu: bool) -> Silence { Silence { voulu, muet: !voulu, tient: 0., bouton: false } }
    fn jouer(&mut self, c: Coup) -> Option<Fait> { if c.v == Son { let m = c.n > 0; if self.muet == m { return None; } self.muet = m; self.tient = 0.; return dit(if m { "chut" } else { "musique" }); } if c.v == Touche && c.id.est("gramophone") { self.bouton = !self.bouton; return dit("nonBouton"); } if c.v == Touche && c.id.est("coquille") { return dit("nonToc"); } if c.v == Pose && c.id.est("coussin") { return dit(if c.ou?.est("pavillon") { "nonCoussin" } else { "pose" }); } None }
}
/* ── 19. On retourne toute l'image pour faire tomber la bille ── */
/// vers où tombe la bille, dans la boîte
pub const CHUTE: [(i32, i32); 4] = [(0, 1), (1, 0), (0, -1), (-1, 0)];
#[derive(Clone)] pub struct Penche { pub l: Laby, pub but: usize, pub bille: usize, pub c: usize, pub g: i32, pub tours: i32 }
impl Penche {
    pub fn tombe(&self, mut c: usize, g: i32) -> usize { for _ in 0..9 { if c == self.but { return c; } match self.l.cote(c, CHUTE[g as usize]) { Some(d) if self.l.passe(c, d) => c = d, _ => return c } } c }
    fn suites(&self, s: &(usize, i32)) -> Vec<(i32, (usize, i32))> { [1, -1].map(|d| { let h = tour(s.1 + d, 4); (d, (self.tombe(s.0, h), h)) }).to_vec() }
    fn route(&self, s: (usize, i32)) -> Option<Vec<i32>> { chemin(s, |e| self.suites(e), |e| e.0 == self.but) }
    /// jamais de cul-de-sac : la lueur se rejoint de partout
    fn tirer(r: &mut Graine) -> Penche { loop { let l = Laby::tirer(r, 5, 5, 7); let but = r.ent(25); let b = r.ent(25); if b == but { continue; } let mut p = Penche { l, but, bille: 0, c: 0, g: 0, tours: 0 }; p.bille = p.tombe(b, 0); p.c = p.bille; if p.bille == but || !p.route((p.bille, 0)).is_some_and(|l| (4..=8).contains(&l.len())) { continue; } let mut vus = BTreeSet::new(); let mut pile = vec![(p.bille, 0)]; let mut ok = true; while let Some(s) = pile.pop() { if s.0 == but || !vus.insert(s) { continue; } if p.route(s).is_none() { ok = false; break; } pile.extend(p.suites(&s).into_iter().map(|x| x.1)); } if ok { return p; } } }
    fn jouer(&mut self, c: Coup) -> Option<Fait> { if c.v != Verbe::Penche { return None; } let d = if c.n == -1 { -1 } else { 1 }; self.tours += d; self.g = tour(self.g + d, 4); let a = self.c; self.c = self.tombe(a, self.g); Some(Fait { e: "penche", n: d, bien: a != self.c, ..Fait::default() }) }
}
/* ── 20. Une lueur très timide : elle ne sort que si on ne touche à rien ── */
#[derive(Clone)] pub struct Patience { pub ordre: usize, pub calme: f64, pub peurs: usize }
impl Patience { fn jouer(&mut self, c: Coup) -> Option<Fait> { if c.v != Touche { return None; } let k = self.calme; self.calme = 0.; if k > 1.5 { self.peurs += 1; } Some(Fait { e: match c.id.0 { "bouton" => "nonBouton", "canard" => "nonCanard", "cloche" => "nonCloche", _ => "peur" }, bien: k > 1.5, ..Fait::default() }) } }

#[derive(Clone)] pub enum Etat { Ombre(Ombre), Aimant(Aimant), Glace(Glace), Miroirs(Miroirs), Melodie(Melodie), Balance(Balance), Engrenages(Engrenages), Verres(Verres), Photo(Photo), Empreintes(Empreintes), Pousse(Pousse), Toboggan(Toboggan), Cameleon(Cameleon), Cadran(Cadran), Ficelles(Ficelles), Blocs(Blocs), Ampoule(Ampoule), Silence(Silence), Penche(Penche), Patience(Patience) }
/// dans l'ordre d'`Etat` ; la page a les titres et les indices sous ces noms
pub const NOMS: [&str; 20] = ["ombre", "aimant", "glace", "miroirs", "melodie", "balance", "engrenages", "verres", "image", "empreintes", "graine", "toboggan", "cameleon", "cadran", "ficelles", "blocs", "ampoule", "silence", "penche", "patience"];
/// la longueur de chaque énigme : les plus courtes viennent d'abord dans une boîte
const DUREES: [i32; 20] = [2, 1, 1, 2, 1, 2, 2, 3, 2, 1, 2, 2, 2, 2, 1, 3, 2, 1, 3, 1];
/// celles qui jouent avec la page elle-même
pub fn de_page(id: usize) -> bool { id >= 16 }
pub fn tirer(id: usize, r: &mut Graine) -> Etat {
    let quatre = [0, 1, 2, 3]; match id {
        0 => { let l = r.melange(&[3, 4, 6, 7, 9]); Etat::Ombre(Ombre::neuf(l[0], l[1], r.au(&[1, 3, 5, 7]))) } 1 => Etat::Aimant(Aimant::tirer(r)), 2 => { let b = r.melange(&[FEU, VENT, RADIO]); Etat::Glace(Glace::neuf(&b, r.ent(2))) } 3 => Etat::Miroirs(Miroirs::tirer(r)), 4 => Etat::Melodie(Melodie::tirer(r)),
        5 => { let mut p = r.melange(&[1, 2, 3, 5, 8]); if p[4] > p[0] { p.swap(0, 4); } Etat::Balance(Balance::neuf(&p, r.au(&CIBLES))) } 6 => Etat::Engrenages(Engrenages::neuf(&r.melange(&quatre))), 7 => Etat::Verres(Verres::neuf(r.au(&VERRES))), 8 => Etat::Photo(Photo::tirer(r)), 9 => { let g = r.ent(1_000_000); Etat::Empreintes(Empreintes { g, k: r.ent(5), pile: false, n: 0, trouve: false }) }
        10 => Etat::Pousse(r.au(&Pousse::toutes())), 11 => Etat::Toboggan(Toboggan::tirer(r)), 12 => Etat::Cameleon(r.au(&Cameleon::toutes())), 13 => Etat::Cadran(Cadran::neuf(r.ent(7) as i32)), 14 => { let p = r.melange(&[0, 1, 2, 3, 4]); Etat::Ficelles(Ficelles::neuf(&p, r.ent(1_000_000))) } 15 => Etat::Blocs(r.au(&Blocs::toutes())),
        16 => { let c = r.ent(2); Etat::Ampoule(Ampoule::neuf(c, r.ent(3))) } 17 => Etat::Silence(Silence::neuf(r.un() < 0.5)), 18 => Etat::Penche(Penche::tirer(r)), _ => Etat::Patience(Patience { ordre: r.ent(3), calme: 0., peurs: 0 }),
    }
}
/// toutes les variantes d'une énigme, ou un large choix quand elles sont trop nombreuses
pub fn toutes(id: usize) -> Vec<Etat> {
    let cinq = [3, 4, 6, 7, 9]; match id {
        0 => cinq.iter().flat_map(|a| cinq.iter().filter(move |b| *b != a).flat_map(move |b| [1, 3, 5, 7].map(|g| Etat::Ombre(Ombre::neuf(*a, *b, g))))).collect(), 2 => perms(&[FEU, VENT, RADIO]).iter().flat_map(|b| [0, 1].map(|c| Etat::Glace(Glace::neuf(b, c)))).collect(), 4 => semees(id, 300),
        5 => perms(&[1, 2, 3, 5, 8]).iter().filter(|p| p[4] < p[0]).flat_map(|p| CIBLES.map(|c| Etat::Balance(Balance::neuf(p, c)))).collect(), 6 => perms(&[0, 1, 2, 3]).iter().map(|p| Etat::Engrenages(Engrenages::neuf(p))).collect(), 7 => VERRES.iter().map(|v| Etat::Verres(Verres::neuf(*v))).collect(), 8 | 11 => semees(id, 200),
        9 => (0..5).flat_map(|k| (0..8).map(move |g| Etat::Empreintes(Empreintes { g: g * 131, k, pile: false, n: 0, trouve: false }))).collect(), 10 => Pousse::toutes().into_iter().map(Etat::Pousse).collect(), 12 => Cameleon::toutes().into_iter().map(Etat::Cameleon).collect(), 13 => (0..7).map(|b| Etat::Cadran(Cadran::neuf(b))).collect(), 14 => perms(&[0, 1, 2, 3, 4]).iter().enumerate().map(|(g, p)| Etat::Ficelles(Ficelles::neuf(p, g))).collect(),
        15 => Blocs::toutes().into_iter().map(Etat::Blocs).collect(), 16 => (0..6).map(|i| Etat::Ampoule(Ampoule::neuf(i / 3, i % 3))).collect(), 17 => [true, false].map(|m| Etat::Silence(Silence::neuf(m))).to_vec(), 18 => semees(id, 60), 19 => (0..3).map(|ordre| Etat::Patience(Patience { ordre, calme: 0., peurs: 0 })).collect(), _ => semees(id, 80),
    }
}
macro_rules! chacun { ($s:expr, $e:ident => $f:expr) => { match $s { Etat::Ombre($e) => $f, Etat::Aimant($e) => $f, Etat::Glace($e) => $f, Etat::Miroirs($e) => $f, Etat::Melodie($e) => $f, Etat::Balance($e) => $f, Etat::Engrenages($e) => $f, Etat::Verres($e) => $f, Etat::Photo($e) => $f, Etat::Empreintes($e) => $f, Etat::Pousse($e) => $f, Etat::Toboggan($e) => $f, Etat::Cameleon($e) => $f, Etat::Cadran($e) => $f, Etat::Ficelles($e) => $f, Etat::Blocs($e) => $f, Etat::Ampoule($e) => $f, Etat::Silence($e) => $f, Etat::Penche($e) => $f, Etat::Patience($e) => $f } } }
impl Etat {
    pub fn jouer(&mut self, c: Coup) -> Option<Fait> { if c.v == Attend { return None; } chacun!(self, e => e.jouer(c)) }
    pub fn temps(&mut self, dt: f64) -> Option<Fait> { match self { Etat::Glace(e) => e.temps(dt), Etat::Pousse(e) => e.temps(dt), Etat::Cadran(e) => e.temps(dt), Etat::Silence(e) => { if e.muet == e.voulu { e.tient += dt; } None } Etat::Patience(e) => { e.calme += dt; None } _ => None } }
    pub fn fini(&self) -> bool { match self { Etat::Ombre(e) => e.d == [e.a, e.b], Etat::Aimant(e) => e.cle == e.sortie, Etat::Glace(e) => e.ouvert, Etat::Miroirs(e) => e.rayon().1, Etat::Melodie(e) => e.joue == 5, Etat::Balance(e) => e.somme() == e.cible, Etat::Engrenages(e) => e.tours > 0, Etat::Verres(e) => e.bon.is_some(), Etat::Photo(e) => e.pots == e.ordre, Etat::Empreintes(e) => e.trouve, Etat::Pousse(e) => e.graine == Some(HARICOT) && e.pousse >= 1., Etat::Toboggan(e) => e.bon, Etat::Cameleon(e) => e.mix == e.but, Etat::Cadran(e) => e.tient > 0.9, Etat::Ficelles(e) => e.loquets == 2, Etat::Blocs(e) => e.p[0] == 3, Etat::Ampoule(e) => e.prise && e.ou == "douille", Etat::Silence(e) => e.tient > 2.2, Etat::Penche(e) => e.c == e.but, Etat::Patience(e) => e.calme > 7.5 } }
    pub fn conseil(&self) -> Option<Coup> {
        match self {
            Etat::Ombre(e) => e.conseil(), Etat::Aimant(e) => Aimant::route(&e.l, e.cle, e.sortie).first().map(|c| mene(mot("aimant"), *c)), Etat::Glace(e) => Some(e.conseil()), Etat::Miroirs(e) => e.conseil(), Etat::Melodie(e) => Some(if e.chant > 0 { touche(no("c", *e.n.get(e.joue)?)) } else { touche(mot("oiseau")) }), Etat::Balance(e) => e.conseil(), Etat::Engrenages(e) => Some(e.conseil()), Etat::Verres(e) => e.conseil(), Etat::Photo(e) => e.conseil(),
            Etat::Empreintes(e) => Some(if e.pile { touche(no("h", e.k)) } else { pose(mot("pile"), mot("lampe")) }), Etat::Pousse(e) => Some(e.conseil()), Etat::Toboggan(e) => e.trouver().map(|b| touche(b.first().map_or(mot("bille"), |p| no("p", *p)))), Etat::Cameleon(e) => e.conseil(), Etat::Cadran(e) => Some(if !e.vu { tourne(mot("horloge"), vers(e.h, 0, 12)) } else if e.h == e.but + 1 { ATTEND } else { tourne(mot("horloge"), vers(e.h, e.but + 1, 12)) }), Etat::Ficelles(e) => (0..5).find(|i| e.p[*i] < 2 && !e.tire[*i]).map(|i| touche(no("f", i))),
            Etat::Blocs(e) => e.conseil(), Etat::Ampoule(e) => Some(if e.prise { pose(mot("ampoule"), mot("douille")) } else { pose(mot("fiche"), mot("mur")) }), Etat::Silence(e) => Some(if e.muet == e.voulu { ATTEND } else { son(e.voulu) }), Etat::Penche(e) => e.route((e.c, e.g))?.first().map(|d| penche(*d)), Etat::Patience(_) => Some(ATTEND),
        }
    }
    /// les gestes possibles, pour les essais au hasard
    pub fn coups(&self) -> Vec<Coup> {
        let t = |l: &[&'static str]| -> Vec<Coup> { l.iter().map(|n| touche(mot(n))).collect() }; let p = |id: Id, l: &[&'static str]| -> Vec<Coup> { l.iter().map(|n| pose(id, mot(n))).collect() }; let deux = |l: &[Id]| -> Vec<Coup> { l.iter().flat_map(|i| [tourne(*i, 1), tourne(*i, -1)]).collect() };
        match self {
            Etat::Ombre(_) => deux(&[mot("plateau"), no("m", 0), no("m", 1)]), Etat::Aimant(e) => e.l.voisins(e.cle).into_iter().map(|c| mene(mot("aimant"), c)).chain([mene(mot("banane"), 3)]).collect(), Etat::Glace(_) => [(0..3).map(|i| touche(no("b", i))).collect(), p(mot("bouilloire"), &["feu", "table", "plante", "glace"]), p(mot("glacon"), &["feu", "assiette", "serrure", "table"]), vec![ATTEND]].concat(),
            Etat::Miroirs(e) => [(0..e.m.len()).map(|i| touche(no("m", i))).collect(), p(no("m", e.libre), &["socle", "table"])].concat(), Etat::Melodie(_) => [t(&["oiseau"]), (0..5).map(|i| touche(no("c", i))).collect()].concat(), Etat::Balance(_) => (0..5).flat_map(|i| p(no("a", i), &["plateau", "table"])).collect(), Etat::Engrenages(_) => (0..4).flat_map(|g| [no("x", 0), no("x", 1), no("x", 2), mot("table")].map(|c| pose(no("g", g), c))).chain([tourne(mot("manivelle"), 1)]).collect(),
            Etat::Verres(_) => (0..2).flat_map(|i| [mot("source"), mot("plante"), no("v", 1 - i)].map(|c| pose(no("v", i), c))).collect(), Etat::Photo(_) => (0..6).flat_map(|i| std::iter::once(touche(no("t", i))).chain((0..6).map(move |s| pose(no("t", i), no("s", s))))).chain((0..4).flat_map(|i| (0..4).map(move |q| pose(no("p", i), no("q", q))))).collect(), Etat::Empreintes(e) => if e.pile { (0..5).map(|i| touche(no("h", i))).collect() } else { vec![pose(mot("pile"), mot("lampe")), touche(no("h", 0))] },
            Etat::Pousse(_) => [t(&["pot"]), p(mot("pot"), &["rayon", "table"]), p(mot("arrosoir"), &["fontaine", "pot"]), (0..3).map(|i| pose(no("s", i), mot("pot"))).collect(), vec![ATTEND]].concat(), Etat::Toboggan(_) => (0..10).map(|i| touche(no("p", i))).collect(), Etat::Cameleon(_) => [t(&["cameleon", "bonde"]), (0..3).map(|i| pose(no("f", i), mot("bassine"))).collect()].concat(), Etat::Cadran(_) => [deux(&[mot("horloge")]), t(&["rien"])].concat(), Etat::Ficelles(_) => (0..5).map(|i| touche(no("f", i))).collect(),
            Etat::Blocs(e) => (0..e.b.len()).flat_map(|i| (0..4).map(move |q| glisse(no("b", i), q))).collect(), Etat::Ampoule(_) => [p(mot("fiche"), &["mur", "table"]), p(mot("ampoule"), &["table"]), p(mot("poire"), &["douille"]), p(mot("oeuf"), &["douille"])].concat(), Etat::Silence(_) => [vec![son(true), son(false)], t(&["gramophone", "coquille"])].concat(), Etat::Penche(_) => vec![penche(1), penche(-1)], Etat::Patience(_) => [t(&["bouton", "canard", "cloche"]), vec![ATTEND]].concat(),
        }
    }
}

/* ── Le tirage : chaque boîte a une énigme qui joue avec la page et quatre autres ; rien ne revient avant d'avoir tout vu ── */
pub const NB: usize = 5;
#[derive(Clone, Default, Debug)] pub struct Sac { pub autres: Vec<usize>, pub page: Vec<usize>, pub vus: Vec<usize> }
pub fn boite(sac: &mut Sac, r: &mut Graine) -> Vec<usize> {
    fn prend(reste: &mut Vec<usize>, vus: &[usize], tous: &[usize], n: usize, r: &mut Graine) -> Vec<usize> { reste.retain(|k| tous.contains(k)); let mut o = vec![]; while o.len() < n { if reste.is_empty() { let l: Vec<usize> = tous.iter().copied().filter(|k| !o.contains(k)).collect(); *reste = r.melange(&l); reste.sort_by_key(|k| vus.contains(k)); } o.push(reste.remove(0)); } o }
    let mut l = prend(&mut sac.autres, &sac.vus, &(0..16).collect::<Vec<_>>(), NB - 1, r); l.extend(prend(&mut sac.page, &sac.vus, &(16..20).collect::<Vec<_>>(), 1, r));
    let mut l: Vec<(usize, f64)> = l.into_iter().map(|k| (k, DUREES[k] as f64 + r.un() * 0.8 + if de_page(k) { 0.3 } else { 0. })).collect(); l.sort_by(|a, b| a.1.total_cmp(&b.1)); let l: Vec<usize> = l.into_iter().map(|x| x.0).collect(); sac.vus = l.clone(); l
}

#[cfg(test)] mod essais {
    use super::*;
    impl fmt::Display for Coup { fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result { let v = ["touche", "pose", "tourne", "glisse", "mene", "penche", "son", "attend"][self.v as usize]; if self.v == Attend { return f.write_str(v); } write!(f, "{v},{}", self.id)?; match (self.v, self.ou) { (_, Some(o)) => write!(f, ",{o}"), (Touche, _) => Ok(()), (Son, _) => write!(f, ",{}", self.n > 0), _ => write!(f, ",{}", self.n) } } }
    fn resoudre(id: usize, e: &mut Etat, quand: &str) -> usize { let mut n = 0; while !e.fini() { n += 1; assert!(n <= 120, "{} {quand} : pas résolue en 120 gestes", NOMS[id]); let c = e.conseil().unwrap_or_else(|| panic!("{} {quand} : pas de conseil", NOMS[id])); if c == ATTEND { e.temps(0.5); } else { let f = e.jouer(c); assert!(f.is_some_and(|f| !f.non()), "{} {quand} : le conseil {c} ne marche pas", NOMS[id]); } } n }
    #[test] fn chaque_enigme_se_resout() {
        for id in 0..20 { let v = toutes(id); let (mut max, mut total) = (0, 0);
            for (i, p) in v.iter().enumerate() { assert!(!p.fini(), "{} n° {i} : déjà résolue", NOMS[id]); let n = resoudre(id, &mut p.clone(), &format!("n° {i}")); max = max.max(n); total += n; let mut r = Graine::de(i as u32 + 1);
                for k in 0..4 { let mut e = p.clone(); for _ in 0..12 * (k + 1) { if e.fini() { break; } let l = e.coups(); let c = l[r.ent(l.len())]; e.jouer(c); e.temps(r.un() * 0.6); } resoudre(id, &mut e, &format!("n° {i} après des gestes au hasard")); } }
            for g in 0..200 { assert!(!tirer(id, &mut Graine::de(g)).fini(), "{} : tirage {g} déjà résolu", NOMS[id]); } println!("{:11} {:4} variantes, {:.1} gestes en moyenne, {max} au plus", NOMS[id], v.len(), total as f64 / v.len() as f64); }
    }
    /// vingt énigmes en quatre boîtes sans une seule répétition, puis jamais la même dans deux boîtes de suite
    #[test] fn rien_ne_revient_trop_tot() { for g in 0..300 { let mut r = Graine::de(g); let mut sac = Sac::default(); let b: Vec<Vec<usize>> = (0..12).map(|_| boite(&mut sac, &mut r)).collect(); assert_eq!(b[..4].concat().into_iter().collect::<BTreeSet<_>>().len(), 20); for i in 0..12 { assert_eq!(b[i].iter().collect::<BTreeSet<_>>().len(), NB); assert!(i == 0 || b[i].iter().all(|k| !b[i - 1].contains(k))); } } }
    /// une partie au hasard, écrite ligne à ligne : `TRACE=fichier cargo test trace` la compare à celle d'une autre version des règles
    #[test] fn trace() { let Ok(f) = std::env::var("TRACE") else { return }; let mut o = String::new(); use fmt::Write; for id in 0..20 { for g in 0..150 { let mut r = Graine::de(g * 31 + 7); let mut e = tirer(id, &mut r); writeln!(o, "# {} {g}", NOMS[id]).unwrap(); for _ in 0..40 { if e.fini() { break; } let c = e.conseil().unwrap(); let l = e.coups(); let j = if r.un() < 0.4 { c } else { l[r.ent(l.len())] }; let f = if j == ATTEND { None } else { e.jouer(j) }; let t = e.temps(r.un() * 0.6); writeln!(o, "{c} | {j} | {} | {} | {}", f.map_or("-", |f| f.e), t.map_or("-", |f| f.e), e.fini()).unwrap(); } } } for g in 0..100 { let mut r = Graine::de(g); let mut s = Sac::default(); for _ in 0..8 { writeln!(o, "{}", boite(&mut s, &mut r).iter().map(|k| NOMS[*k]).collect::<Vec<_>>().join(",")).unwrap(); } }
        let a = std::fs::read_to_string(f).unwrap(); for (i, (x, y)) in a.lines().zip(o.lines()).enumerate() { assert_eq!(x, y, "ligne {i}"); } assert_eq!(a.lines().count(), o.lines().count()); println!("{} lignes pareilles", o.lines().count()); }
}
