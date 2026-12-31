//! Où l'on peut marcher : chaque case est découpée en neuf, et l'on cherche le plus court chemin en préférant les allées.
use crate::regles::{COTES, Case, Ile, K, N, NN}; use std::{cmp::Ordering, collections::BinaryHeap};
pub const G: usize = N * 3; const GG: usize = G * G; pub const PAS: f64 = 2. / 3.;
/// hauteur du sol selon le niveau
pub fn ht(h: u8) -> f64 { if h > 0 { 0.55 + (h as f64 - 1.) * 0.95 } else { 0. } }
/// hauteur où l'on marche
pub fn base(c: &Case) -> f64 { if c.h > 0 { ht(c.h) + if c.s { 0.02 } else { 0. } } else { ht(1) } }
pub fn lieu(n: usize) -> [f64; 2] { [((n % G) as f64 + 0.5) * PAS - N as f64, ((n / G) as f64 + 0.5) * PAS - N as f64] }
pub fn noeud(x: f64, z: f64) -> Option<usize> { let (a, b) = (((x + N as f64) / PAS).floor(), ((z + N as f64) / PAS).floor()); let g = G as f64; (a >= 0. && b >= 0. && a < g && b < g).then_some(b as usize * G + a as usize) }
pub fn case_n(n: usize) -> usize { n / G / 3 * N + n % G / 3 }
#[derive(PartialEq)] struct File(f64, usize); impl Eq for File {} impl PartialOrd for File { fn partial_cmp(&self, o: &File) -> Option<Ordering> { Some(self.cmp(o)) } } impl Ord for File { fn cmp(&self, o: &File) -> Ordering { o.0.total_cmp(&self.0).then(o.1.cmp(&self.1)) } }
pub struct Chemins { y: Vec<f64>, ok: Vec<bool>, cout: Vec<f64> }
impl Default for Chemins { fn default() -> Self { Chemins { y: vec![0.; GG], ok: vec![false; GG], cout: vec![1.; GG] } } }
impl Chemins {
    pub fn lire(&mut self, i: &Ile) {
        use K::*; for q in 0..NN { let c = &i.c[q]; let (cx, cz) = ((q % N) as i32, (q / N) as i32); let mer = |a: i32, b: i32| i.ou(cx + a, cz + b).is_none_or(|v| v.h == 0); let plein = matches!(c.k, Maison | Moulin | Phare | Kiosque | Puits | Trampoline | Ballon | Banc | Bateau | Toboggan); let coeur = matches!(c.k, Arbre | Sapin | Fruitier | Champignon | Feu | Ruche | Lanterne);
            for b in 0..3 { for a in 0..3 { let n = (cz * 3 + b) as usize * G + (cx * 3 + a) as usize; let (coin, mil) = (a != 1 && b != 1, a == 1 && b == 1); self.y[n] = base(c); let mut o = c.h > 0 && !c.s && !plein || c.k == Chemin; if coeur && mil || c.k == Balancoire && b == 1 { o = false; } if o && coin && c.h > 0 && !c.s && mer(a - 1, 0) && mer(0, b - 1) { o = false; } if o && i.mouille(q) && coin { let d1 = COTES.iter().position(|d| d[0] == a - 1).unwrap(); let d2 = COTES.iter().position(|d| d[1] == b - 1).unwrap(); if !i.relie(q, d1) && !i.relie(q, d2) { o = false; } } self.ok[n] = o; self.cout[n] = match c.k { Chemin => 0.55, Fleurs => 1.5, Potager => 2.2, Barriere => 3., _ => 1. }; } } }
    }
    pub fn libre(&self, n: usize) -> bool { self.ok[n] } pub fn y(&self, n: usize) -> f64 { self.y[n] }
    /// le nœud libre le plus proche d'un point
    pub fn pres(&self, x: f64, z: f64, rayon: f64, filtre: impl Fn(usize) -> bool) -> Option<usize> { let (mut m, mut best) = (None, rayon * rayon); let (a, b) = (((x + N as f64) / PAS).floor() as i32, ((z + N as f64) / PAS).floor() as i32); let r = (rayon / PAS).ceil() as i32; let g = G as i32 - 1; for j in (b - r).max(0)..=(b + r).min(g) { for i in (a - r).max(0)..=(a + r).min(g) { let n = j as usize * G + i as usize; if !self.ok[n] || !filtre(n) { continue; } let p = lieu(n); let d = (p[0] - x) * (p[0] - x) + (p[1] - z) * (p[1] - z); if d < best { best = d; m = Some(n); } } } m }
    pub fn trouver(&self, a: usize, b: usize) -> Option<Vec<usize>> {
        if !self.ok[a] || !self.ok[b] { return None; } if a == b { return Some(vec![b]); } let h = |n: usize| ((n % G).abs_diff(b % G) + (n / G).abs_diff(b / G)) as f64 * 0.4; let mut g = vec![f64::MAX; GG]; let mut de = vec![usize::MAX; GG]; let mut clos = vec![false; GG]; g[a] = 0.; let mut tas = BinaryHeap::from([File(h(a), a)]);
        while let Some(File(_, n)) = tas.pop() { if clos[n] { continue; } clos[n] = true; if n == b { let mut l = vec![b]; while de[*l.last().unwrap()] != usize::MAX { l.push(de[*l.last().unwrap()]); } l.reverse(); return Some(l); } let (nx, nz) = ((n % G) as i32, (n / G) as i32);
            for dz in -1..2 { for dx in -1..2 { let (x, z) = (nx + dx, nz + dz); if (dx == 0 && dz == 0) || x < 0 || z < 0 || x >= G as i32 || z >= G as i32 { continue; } let m = z as usize * G + x as usize; if !self.ok[m] || clos[m] { continue; } let dh = (self.y[m] - self.y[n]).abs(); if dh > 1.05 { continue; } let biais = dx != 0 && dz != 0; if biais && (!self.ok[nz as usize * G + x as usize] || !self.ok[z as usize * G + nx as usize] || dh > 0.05) { continue; } let c = g[n] + if biais { 1.414 } else { 1. } * (self.cout[m] + self.cout[n]) / 2. + if dh > 0.1 { if self.cout[m] < 0.6 && self.cout[n] < 0.6 { 0.3 } else { 2.5 } } else { 0. }; if c < g[m] - 1e-6 { g[m] = c; de[m] = n; tas.push(File(c + h(m), m)); } } } }
        None
    }
}
