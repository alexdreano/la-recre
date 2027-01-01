//! La grille en nid d'abeille : trajectoires, accrochage, éclatements, chutes. Aucune image ici.
use std::collections::{BTreeMap, HashMap}; use vivant::De;
/// bulles de diamètre 1 ; H : hauteur d'un rang ; BORD : position extrême du centre d'une bulle
pub const COLS: i32 = 10; pub const H: f64 = 0.866_025_403_784_438_6; pub const BORD: f64 = COLS as f64 / 2. - 0.5; pub const COULEURS: usize = 6; pub const ARC: usize = 6; pub const BOMBE: usize = 7; pub const ETOILE: usize = 8;
/// un peu moins que le diamètre : on se faufile dans les trous d'une bulle
const CONTACT: f64 = 0.88; const ANGLE: f64 = 1.36;
pub fn borner(a: f64) -> f64 { a.clamp(-ANGLE, ANGLE) }
#[derive(Clone, Copy, Debug, Default)] pub struct Bulle { pub r: i32, pub c: i32, pub k: usize, /// l'écart à sa case, sa vitesse, sa graine
    pub ox: f64, pub oy: f64, pub vx: f64, pub vy: f64, pub s: f64 }
type Cle = (i32, i32);
#[derive(Clone, Debug)] pub struct Trajet { pub pts: Vec<(f64, f64)>, pub case: Option<Cle> }
/// eclats : du plus proche au plus loin, avec la distance ; chutes : celles qui ne tiennent plus
pub struct Pose { pub b: Bulle, pub eclats: Vec<(Bulle, f64)>, pub chutes: Vec<Bulle> }
/// les rangs sont numérotés vers le haut : le rang neuf arrive avec le plus grand numéro, et rien ne change de parité
#[derive(Clone)] pub struct Grille { pub m: BTreeMap<Cle, Bulle>, pub haut: i32, /// hauteur du rang 0
    pub bas: f64 }
impl Grille {
    pub fn nouvelle() -> Grille { Grille { m: BTreeMap::new(), haut: -1, bas: 0. } }
    pub fn cols(r: i32) -> i32 { COLS - (r & 1) } pub fn x(r: i32, c: i32) -> f64 { c as f64 - BORD + (r & 1) as f64 * 0.5 } pub fn y(&self, r: i32) -> f64 { self.bas + r as f64 * H }
    fn existe(&self, (r, c): Cle) -> bool { r <= self.haut && c >= 0 && c < Grille::cols(r) }
    pub fn autour(&self, (r, c): Cle) -> impl Iterator<Item = Cle> + '_ { let d = if r & 1 > 0 { 0 } else { -1 }; [(r, c - 1), (r, c + 1), (r + 1, c + d), (r + 1, c + d + 1), (r - 1, c + d), (r - 1, c + d + 1)].into_iter().filter(|q| self.existe(*q)) }
    fn voisins(&self, q: Cle) -> impl Iterator<Item = Cle> + '_ { self.autour(q).filter(|q| self.m.contains_key(q)) }
    pub fn plus_bas(&self) -> f64 { self.m.keys().next().map_or(f64::INFINITY, |k| self.y(k.0)) }
    /// un rang complet en haut, par petits paquets de même couleur
    pub fn rang(&mut self, nb: usize, de: &mut De) { self.haut += 1; let r = self.haut; for c in 0..Grille::cols(r) { let d = de.un(); let g = self.m.get(&(r, c - 1)).map(|b| b.k); let b = self.autour((r, c)).filter(|q| q.0 < r).find_map(|q| self.m.get(&q)).map(|b| b.k); let k = match (g, b) { (Some(g), _) if d < 0.34 => g, (_, Some(b)) if d < 0.58 && b < nb => b, _ => (de.un() * nb as f64) as usize }; self.m.insert((r, c), Bulle { r, c, k, s: de.un(), ..Default::default() }); } }
    pub fn presentes(&self) -> Vec<usize> { let mut l: Vec<_> = self.m.values().map(|b| b.k).collect(); l.sort(); l.dedup(); l }
    /// les couleurs qu'on peut toucher par en dessous
    fn exposees(&self) -> Vec<usize> { let mut l: Vec<_> = self.m.iter().filter(|(q, _)| self.autour(**q).any(|n| n.0 < q.0 && !self.m.contains_key(&n))).map(|x| x.1.k).collect(); l.sort(); l.dedup(); l }
    pub fn tirer(&self, veto: Option<usize>, de: &mut De) -> usize { let mut l = self.exposees(); if l.is_empty() { l = self.presentes(); } let m: Vec<usize> = l.iter().copied().filter(|k| Some(*k) != veto).collect(); if !m.is_empty() && de.un() < 0.6 { l = m; } if l.is_empty() { (de.un() * 4.) as usize } else { l[(de.un() * l.len() as f64) as usize] } }
    /// trajectoire exacte : la visée en pointillés et le vol suivent le même calcul
    pub fn trajet(&self, a: f64) -> Trajet {
        let (mut dx, dy) = (libm::sin(a), libm::cos(a)); let (mut x, mut y) = (0., 0.); let mut pts = vec![(x, y)]; let plafond = self.y(self.haut); let l: Vec<(f64, f64)> = self.m.keys().map(|q| (Grille::x(q.0, q.1), self.y(q.0))).collect();
        for _ in 0..30 { let mur = if dx != 0. { ((if dx > 0. { BORD } else { -BORD }) - x) / dx } else { f64::INFINITY }; let mut t = mur.min(((plafond - y) / dy).max(0.)); let mut fin = t < mur; for (bx, by) in &l { let (ux, uy) = (x - bx, y - by); let p = ux * dx + uy * dy; let q = ux * ux + uy * uy - CONTACT * CONTACT; if p >= 0. { continue; } let s = p * p - q; if s < 0. { continue; } let d = (-p - s.sqrt()).max(0.); if d < t { t = d; fin = true; } } x += dx * t; y += dy * t; pts.push((x, y)); if fin { break; } dx = -dx; }
        Trajet { pts, case: self.accroche(x, y) }
    }
    /// la case libre la plus proche qui touche une bulle ou le haut
    fn accroche(&self, x: f64, y: f64) -> Option<Cle> { let r0 = ((y - self.bas) / H + 0.5).floor() as i32; let mut mieux = None; let mut bd = f64::INFINITY; for r in r0 - 2..=self.haut.min(r0 + 2) { for c in 0..Grille::cols(r) { if self.m.contains_key(&(r, c)) { continue; } let d = libm::hypot(Grille::x(r, c) - x, self.y(r) - y); if d < bd && (r == self.haut || self.voisins((r, c)).next().is_some()) { bd = d; mieux = Some((r, c)); } } } mieux }
    fn groupe(&self, b: Cle, k: usize) -> Vec<(Cle, f64)> { let mut l = vec![(b, 0.)]; let mut i = 0; while i < l.len() { let (q, d) = l[i]; for v in self.voisins(q).collect::<Vec<_>>() { if self.m[&v].k == k && !l.iter().any(|x| x.0 == v) { l.push((v, d + 1.)); } } i += 1; } l }
    /// pose une bulle et règle ce qui s'ensuit
    pub fn poser(&mut self, q: Cle, k: usize) -> Pose {
        let b = Bulle { r: q.0, c: q.1, k, ..Default::default() }; self.m.insert(q, b); let (x, y) = (Grille::x(q.0, q.1), self.y(q.0)); let mut e: Vec<(Cle, f64)> = vec![]; let loin = |g: &Grille, p: &Cle| libm::hypot(Grille::x(p.0, p.1) - x, g.y(p.0) - y);
        if k < COULEURS { let g = self.groupe(q, k); if g.len() > 2 { e = g; } } else { e.push((q, 0.)); let v: Vec<Cle> = self.voisins(q).collect();
            if k == ARC { let mut t: Vec<usize> = v.iter().map(|p| self.m[p].k).collect(); t.sort(); t.dedup(); let mut d: HashMap<Cle, f64> = HashMap::new(); for t in t { for (p, n) in self.groupe(q, t) { let z = d.entry(p).or_insert(f64::INFINITY); *z = z.min(n); } } d.remove(&q); let mut l: Vec<_> = d.into_iter().collect(); l.sort_by_key(|a| a.0); e.extend(l); }
            if k == BOMBE { e.extend(self.m.keys().filter(|p| **p != q).map(|p| (*p, loin(self, p))).filter(|p| p.1 < 2.1)); }
            if k == ETOILE { if let Some(p) = v.iter().max_by_key(|p| p.0) { let t = self.m[p].k; e.extend(self.m.iter().filter(|(p, b)| **p != q && b.k == t).map(|(p, _)| (*p, 1. + loin(self, p) * 0.6))); } } }
        let mut eclats: Vec<(Bulle, f64)> = e.iter().filter_map(|(p, d)| self.m.remove(p).map(|b| (b, *d))).collect(); eclats.sort_by(|a, b| a.1.total_cmp(&b.1)); let chutes = if eclats.is_empty() { vec![] } else { self.detacher() }; Pose { b, eclats, chutes }
    }
    fn detacher(&mut self) -> Vec<Bulle> { let mut l: Vec<Cle> = self.m.keys().copied().filter(|q| q.0 == self.haut).collect(); let mut vus: std::collections::HashSet<Cle> = l.iter().copied().collect(); while let Some(q) = l.pop() { for v in self.voisins(q).collect::<Vec<_>>() { if vus.insert(v) { l.push(v); } } } let k: Vec<Cle> = self.m.keys().copied().filter(|q| !vus.contains(q)).collect(); k.iter().map(|q| self.m.remove(q).unwrap()).collect() }
    /// pour les essais : le meilleur angle, à la précision d'un joueur moyen
    pub fn conseil(&self, k: usize) -> f64 { let mut mieux = (0., -1e9); let mut vus = vec![]; let mut a = -1.3; while a <= 1.3 { if let Some(q) = self.trajet(a).case { if !vus.contains(&q) { vus.push(q); let mut g = self.clone(); let r = g.poser(q, k); let n = r.eclats.len() * 2 + r.chutes.len() * 3; let n = if n > 0 { n as f64 } else { self.voisins(q).any(|v| self.m[&v].k == k) as i32 as f64 + (q.0 - self.haut) as f64 * 0.1 }; if n > mieux.1 { mieux = (a, n); } } } a += 0.04; } mieux.0 }
}
#[cfg(test)] mod essais { use super::*;
    #[test] fn trois_pareilles_eclatent() { let mut g = Grille::nouvelle(); let mut d = De::nouveau(1); g.rang(4, &mut d); for b in g.m.values_mut() { b.k = 1; } g.m.get_mut(&(0, 0)).unwrap().k = 0; g.m.get_mut(&(0, 1)).unwrap().k = 0; g.haut = 1; for c in 0..9 { g.m.insert((1, c), Bulle { r: 1, c, k: 2, ..Default::default() }); } g.haut = 1; g.bas = 5.; let avant = g.m.len(); g.m.remove(&(0, 2)); let p = g.poser((0, 2), 0); assert_eq!(p.eclats.len(), 3); assert_eq!(g.m.len(), avant - 3); }
    #[test] fn un_trajet_finit_toujours_dans_une_case_libre() { let mut d = De::nouveau(9); let mut g = Grille::nouvelle(); g.bas = 9.; for _ in 0..8 { g.rang(5, &mut d); g.bas -= H; } for i in -130..=130 { let t = g.trajet(i as f64 / 100.); let c = t.case.expect("une case"); assert!(!g.m.contains_key(&c)); assert!(t.pts.iter().all(|p| p.0.abs() <= BORD + 1e-9)); } }
    #[test] fn rien_ne_flotte() { let mut d = De::nouveau(4); for graine in 0..40 { let mut g = Grille::nouvelle(); g.bas = 9.; for _ in 0..7 { g.rang(4, &mut d); g.bas -= H; } for i in 0..12 { let k = g.tirer(None, &mut d); let a = if i % 2 == 0 { g.conseil(k) } else { d.entre(-1.2, 1.2) }; let Some(q) = g.trajet(a).case else { continue }; g.poser(q, k); } let mut h = g.clone(); assert!(h.detacher().is_empty(), "{graine}"); } }
}
