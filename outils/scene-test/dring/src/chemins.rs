//! Le sol où l'on peut marcher, les murs et les meubles qui arrêtent, et le chemin d'un point à un autre.
use crate::boutiques::{Boutique, Rect};
const PAS: f64 = 0.3;
pub fn long(x: f64, z: f64) -> f64 { (x * x + z * z).sqrt() }
/// un corps qui marche, et le chemin qu'il suit
#[derive(Clone, Debug, Default)] pub struct Marche { pub x: f64, pub z: f64, pub vx: f64, pub vz: f64, pub chemin: Option<Vec<[f64; 2]>>, but: f64, cv: u32 }
impl Marche { pub fn en(x: f64, z: f64) -> Marche { Marche { x, z, ..Default::default() } } pub fn vers(&self, x: f64, z: f64) -> f64 { long(self.x - x, self.z - z) } }
pub struct Chemins { pub version: u32, x0: f64, z0: f64, nx: usize, nz: usize, dedans: Vec<Rect>, passages: Vec<Rect>, dehors: [Rect; 2], porte: Rect, depart: [f64; 2], /// meubles : centre, demi-largeur, demi-profondeur
    meubles: Vec<[f64; 4]>, grille: Vec<u8>, zone: Vec<bool>, g: Vec<f32>, de: Vec<i32>, tas: Vec<(f64, usize)> }
fn dans(r: &Rect, x: f64, z: f64, m: f64) -> bool { x > r[0] + m && x < r[2] - m && z > r[1] + m && z < r[3] - m }
/// les passages débordent des deux côtés du mur : dans leur sens, on ne garde pas de marge
fn passe(r: &Rect, x: f64, z: f64, m: f64) -> bool { if r[2] - r[0] > r[3] - r[1] { x > r[0] + m && x < r[2] - m && z >= r[1] - 0.3 && z <= r[3] + 0.3 } else { z > r[1] + m && z < r[3] - m && x >= r[0] - 0.3 && x <= r[2] + 0.3 } }
impl Chemins {
    pub fn nouveau(b: &Boutique) -> Chemins {
        let l: Vec<Rect> = b.salles.iter().map(|s| s.1).chain([b.rue, b.allee]).collect(); let mi = |k: usize| l.iter().map(|r| r[k]).fold(f64::MAX, f64::min); let ma = |k: usize| l.iter().map(|r| r[k]).fold(f64::MIN, f64::max); let (x0, z0) = (mi(0), mi(1)); let (nx, nz) = (((ma(2) - x0) / PAS).ceil() as usize, ((ma(3) - z0) / PAS).ceil() as usize);
        Chemins { version: 0, x0, z0, nx, nz, dedans: vec![], passages: vec![], dehors: [b.rue, b.allee], porte: b.porte, depart: b.depart, meubles: vec![], grille: vec![0; nx * nz], zone: vec![false; nx * nz], g: vec![0.; nx * nz], de: vec![0; nx * nz], tas: vec![] }
    }
    fn sol(&self, x: f64, z: f64, m: f64, client: bool) -> bool { self.dedans.iter().any(|r| dans(r, x, z, m)) || self.passages.iter().any(|r| passe(r, x, z, m)) || client && (self.dehors.iter().any(|r| dans(r, x, z, m * 0.5)) || passe(&self.porte, x, z, m)) }
    fn heurte(&self, x: f64, z: f64, m: f64) -> bool { self.meubles.iter().any(|&[ox, oz, w, d]| long(((x - ox).abs() - w).max(0.), ((z - oz).abs() - d).max(0.)) < m) }
    pub fn libre(&self, x: f64, z: f64, m: f64, client: bool) -> bool { self.sol(x, z, m, client) && !self.heurte(x, z, m) }
    pub fn refaire(&mut self, b: &Boutique, ouvertes: &[&str], meubles: Vec<[f64; 4]>) {
        self.dedans = ouvertes.iter().map(|n| b.salle(n)).collect(); self.passages = b.passages.iter().filter(|p| ouvertes.contains(&p.a) && ouvertes.contains(&p.b)).map(|p| p.r).collect(); self.meubles = meubles; self.version += 1;
        for j in 0..self.nz { for i in 0..self.nx { let (x, z) = (self.x0 + (i as f64 + 0.5) * PAS, self.z0 + (j as f64 + 0.5) * PAS); self.grille[j * self.nx + i] = if self.libre(x, z, 0.32, false) { 3 } else if self.libre(x, z, 0.24, true) { 2 } else { 0 }; } }
        // ce qui est relié au point de départ
        self.zone.fill(false); let Some(d) = self.pres(self.depart[0], self.depart[1], 1, true) else { return }; let mut p = vec![d]; self.zone[d] = true; while let Some(k) = p.pop() { for v in [k.wrapping_sub(1), k + 1, k.wrapping_sub(self.nx), k + self.nx] { if self.grille.get(v).is_some_and(|g| g & 1 > 0) && !self.zone[v] { self.zone[v] = true; p.push(v); } } }
    }
    fn cell(&self, x: f64, z: f64) -> usize { let c = |v: f64, n: usize| (v / PAS).floor().max(0.).min(n as f64 - 1.) as usize; c(z - self.z0, self.nz) * self.nx + c(x - self.x0, self.nx) }
    fn cx(&self, k: usize) -> f64 { self.x0 + ((k % self.nx) as f64 + 0.5) * PAS } fn cz(&self, k: usize) -> f64 { self.z0 + ((k / self.nx) as f64 + 0.5) * PAS }
    fn pres(&self, x: f64, z: f64, bit: u8, brut: bool) -> Option<usize> { let mut m = None; let mut b = 1e9; for (k, g) in self.grille.iter().enumerate() { if g & bit > 0 && (brut || bit == 2 || self.zone[k]) { let (u, v) = (self.cx(k) - x, self.cz(k) - z); let d = u * u + v * v; if d < b { b = d; m = Some(k); } } } m }
    pub fn proche(&self, x: f64, z: f64) -> [f64; 2] { self.pres(x, z, 1, false).map_or(self.depart, |k| [self.cx(k), self.cz(k)]) }
    pub fn relie(&self, x: f64, z: f64) -> bool { let k = self.cell(x, z); [k, k + 1, k.wrapping_sub(1), k + self.nx, k.wrapping_sub(self.nx)].into_iter().any(|v| self.zone.get(v) == Some(&true)) }
    /// avancer en glissant le long de ce qui bloque
    pub fn glisser(&self, a: &mut Marche, dx: f64, dz: f64, m: f64, client: bool) {
        let (mut x, mut z) = (a.x + dx, a.z + dz);
        for &[ox, oz, w, d] in &self.meubles { let (px, pz) = ((x - ox).min(w).max(-w), (z - oz).min(d).max(-d)); let (ex, ez) = (x - ox - px, z - oz - pz); let l = long(ex, ez); if l < m { if l > 1e-4 { x += ex / l * (m - l); z += ez / l * (m - l); } else { let s = [w + m - (x - ox), w + m + (x - ox), d + m - (z - oz), d + m + (z - oz)]; let mut i = 0; for k in 1..4 { if s[k] < s[i] { i = k; } } match i { 0 => x += s[0], 1 => x -= s[1], 2 => z += s[2], _ => z -= s[3] } } } }
        if self.sol(x, z, m, client) { a.x = x; a.z = z; } else if self.sol(x, a.z, m, client) { a.x = x; } else if self.sol(a.x, z, m, client) { a.z = z; }
    }
    fn droit(&self, x: f64, z: f64, tx: f64, tz: f64, bit: u8) -> bool { let n = (long(tx - x, tz - z) / 0.14).ceil(); (1..n as usize).all(|i| self.grille[self.cell(x + (tx - x) * i as f64 / n, z + (tz - z) * i as f64 / n)] & bit > 0) }
    pub fn trouver(&mut self, x: f64, z: f64, tx: f64, tz: f64, client: bool) -> Vec<[f64; 2]> {
        let bit = if client { 2 } else { 1 }; if self.droit(x, z, tx, tz, bit) { return vec![[tx, tz]]; } let (mut a, mut b) = (self.cell(x, z), self.cell(tx, tz)); if self.grille[a] & bit == 0 { let Some(k) = self.pres(x, z, bit, true) else { return vec![[tx, tz]] }; a = k; } if self.grille[b] & bit == 0 { let Some(k) = self.pres(tx, tz, bit, true) else { return vec![[tx, tz]] }; b = k; }
        let nx = self.nx; let (bx, bz) = ((b % nx) as f64, (b / nx) as f64); let h = |k: usize| { let (u, v) = (((k % nx) as f64 - bx).abs(), ((k / nx) as f64 - bz).abs()); u.max(v) + 0.414 * u.min(v) }; self.g.fill(1e9); self.g[a] = 0.; self.de[a] = -1; let mut t = std::mem::take(&mut self.tas); t.clear(); t.push((h(a), a)); let mut ok = false;
        while let Some((f, k)) = sortir(&mut t) { if k == b { ok = true; break; } if f > self.g[k] as f64 + h(k) + 1e-3 { continue; } let i = (k % nx) as i64;
            for dz in -1i64..2 { for dx in -1i64..2 { if dx == 0 && dz == 0 || i + dx < 0 || i + dx >= nx as i64 { continue; } let v = k as i64 + dx + dz * nx as i64; if v < 0 || v >= self.grille.len() as i64 { continue; } let v = v as usize; let bon = |k: i64| self.grille.get(k as usize).is_some_and(|g| g & bit > 0); if !bon(v as i64) || dx != 0 && dz != 0 && !(bon(k as i64 + dx) && bon(k as i64 + dz * nx as i64)) { continue; } let c = self.g[k] as f64 + if dx != 0 && dz != 0 { 1.414 } else { 1. }; if c < self.g[v] as f64 - 1e-4 { self.g[v] = c as f32; self.de[v] = k as i32; mettre(&mut t, (c + h(v), v)); } } } }
        self.tas = t; if !ok { return vec![[tx, tz]]; } let mut l = vec![[tx, tz]]; let mut k = self.de[b]; while k > 0 && k as usize != a { l.push([self.cx(k as usize), self.cz(k as usize)]); k = self.de[k as usize]; } l.reverse();
        let mut s = vec![]; let (mut px, mut pz) = (x, z); let mut i = 0; while i < l.len() { let mut j = l.len() - 1; while j > i && !self.droit(px, pz, l[j][0], l[j][1], bit) { j -= 1; } s.push(l[j]); [px, pz] = l[j]; i = j + 1; } s
    }
    /// marche en suivant un chemin ; vrai une fois arrivé
    pub fn aller(&mut self, a: &mut Marche, (x, z): (f64, f64), v: f64, dt: f64, client: bool, fin: f64) -> bool {
        let but = x * 1000. + z; if a.chemin.is_none() || a.but != but || a.cv != self.version { a.chemin = Some(self.trouver(a.x, a.z, x, z, client)); a.but = but; a.cv = self.version; }
        let mut r = v * dt; let mut q = a.chemin.take().unwrap(); let mut n = 0; while r > 0. && n < q.len() { let [px, pz] = q[n]; let (dx, dz) = (px - a.x, pz - a.z); let l = long(dx, dz); if l <= r + 1e-4 { a.x = px; a.z = pz; r -= l; n += 1; } else { a.x += dx / l * r; a.z += dz / l * r; a.vx = dx / l * v; a.vz = dz / l * v; r = 0.; } } q.drain(..n); let fini = q.is_empty(); a.chemin = Some(q); if fini { a.vx = 0.; a.vz = 0.; } fini || a.vers(x, z) < fin
    }
}
fn mettre(t: &mut Vec<(f64, usize)>, q: (f64, usize)) { t.push(q); let mut i = t.len() - 1; while i > 0 { let p = (i - 1) >> 1; if t[p].0 <= q.0 { break; } t[i] = t[p]; i = p; } t[i] = q; }
fn sortir(t: &mut Vec<(f64, usize)>) -> Option<(f64, usize)> { let q = t.pop()?; if t.is_empty() { return Some(q); } let r = t[0]; let mut i = 0; loop { let mut c = 2 * i + 1; if c >= t.len() { break; } if c + 1 < t.len() && t[c + 1].0 < t[c].0 { c += 1; } if t[c].0 >= q.0 { break; } t[i] = t[c]; i = c; } t[i] = q; Some(r) }
