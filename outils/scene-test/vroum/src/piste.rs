//! La piste : une ligne centrale, sa largeur, son relief, ses barrières. Aucune image ici, seulement des nombres.
//! Partout, `i` est la position le long du tour (en échantillons, à virgule) et `d` l'écart au centre (positif à droite, en mètres).
use crate::circuits::Circuit; use libm::{asin, atan2, floor, hypot}; use vivant::{borne, doux};
pub const N: usize = 1400; const NF: f64 = N as f64; type T = Vec<f64>;
pub fn tour(i: f64) -> f64 { i.rem_euclid(NF) } fn rang(i: i64) -> usize { i.rem_euclid(N as i64) as usize }
/// une ligne lue entre deux échantillons
pub fn lire(t: &T, i: f64) -> f64 { let a = floor(i); let f = i - a; t[rang(a as i64)] * (1. - f) + t[rang(a as i64 + 1)] * f }
fn lisse(t: &mut T, r: i64, fois: usize) { for _ in 0..fois { let a = t.clone(); let mut s: f64 = (-r..=r).map(|j| a[rang(j)]).sum(); for i in 0..N as i64 { t[i as usize] = s / (2 * r + 1) as f64; s += a[rang(i + r + 1)] - a[rang(i - r)]; } } }
fn zone(t: &mut T, a: i64, b: i64, v: f64, bord: i64) { let l = rang(b - a) as i64; for j in -bord..=l + bord { let k = doux(-bord as f64, 0., j as f64).min(doux((l + bord) as f64, l as f64, j as f64)); let i = rang(a + j); t[i] += (v - t[i]) * k; } }
#[derive(Clone, Copy)] pub struct Tremplin { pub a: f64, pub long: f64, pub haut: f64, pub demi: f64 }
#[derive(Clone, Copy)] pub struct Accel { pub i: f64, pub d: f64, pub demi: f64, pub long: f64 }
pub struct Piste { pub c: &'static Circuit, pub x: T, pub z: T, pub y: T, pub tx: T, pub tz: T, /// courbure, positive dans un virage à droite
    pub k: T, pub banc: T, pub gauche: T, pub droite: T, pub pont: T, pub large: T, pub pas: f64, pub depart: usize, pub tremplin: Tremplin, pub accels: Vec<Accel> }
impl Piste {
    pub fn nouvelle(c: &'static Circuit) -> Piste {
        let n = c.trace.len() as i64; let mut fin: Vec<(f64, f64)> = vec![]; const M: usize = 120; // une courbe lisse passant près des points, puis un pas constant
        for i in 0..n { let q = |k: i64| c.trace[(i + k).rem_euclid(n) as usize]; for j in 0..M { let t = j as f64 / M as f64; let u = 1. - t; let p = [u * u * u, 3. * t * t * t - 6. * t * t + 4., -3. * t * t * t + 3. * t * t + 3. * t + 1., t * t * t]; let mut s = (0., 0.); for (k, p) in p.iter().enumerate() { let a = q(k as i64 - 1); s.0 += p * a.0 / 6.; s.1 += p * a.1 / 6.; } fin.push(s); } }
        let mut cum = vec![0.]; for (i, p) in fin.iter().enumerate() { let q = fin[(i + 1) % fin.len()]; cum.push(cum[i] + hypot(q.0 - p.0, q.1 - p.1)); } let long = *cum.last().unwrap(); let pas = long / NF;
        let vide = || vec![0.; N]; let mut p = Piste { c, x: vide(), z: vide(), y: vide(), tx: vide(), tz: vide(), k: vide(), banc: vide(), gauche: vec![c.bord; N], droite: vec![c.bord; N], pont: vide(), large: vec![6.8; N], pas, depart: 0, tremplin: Tremplin { a: 0., long: 0., haut: c.saut, demi: 5. }, accels: vec![] };
        let mut k = 0; for i in 0..N { let s = i as f64 / NF * long; while cum[k + 1] < s { k += 1; } let f = (s - cum[k]) / (cum[k + 1] - cum[k]); let (a, b) = (fin[k], fin[(k + 1) % fin.len()]); p.x[i] = a.0 + (b.0 - a.0) * f; p.z[i] = a.1 + (b.1 - a.1) * f; }
        let ii = |i: usize, e: i64| rang(i as i64 + e); for i in 0..N { let (a, b) = (ii(i, -1), ii(i, 1)); let (dx, dz) = (p.x[b] - p.x[a], p.z[b] - p.z[a]); let l = hypot(dx, dz); p.tx[i] = dx / l; p.tz[i] = dz / l; }
        for i in 0..N { let (a, b) = (ii(i, -2), ii(i, 2)); p.k[i] = -asin(borne(p.tz[a] * p.tx[b] - p.tx[a] * p.tz[b], -1., 1.)) / (4. * pas); } lisse(&mut p.k, 6, 2);
        p.depart = p.pres(c.depart.0, c.depart.1); let entre = |l: [(f64, f64); 2]| l.map(|q| p.pres(q.0, q.1) as i64); let droite = entre(c.droite); let pont = c.pont.map(entre); let tunnel = c.tunnel.map(entre); let large = c.large.map(entre); let tremplin = p.pres(c.tremplin.0, c.tremplin.1) as i64 - 8;
        let mut h: Vec<(usize, f64)> = c.relief.iter().map(|r| (p.pres(r.0, r.1), r.2)).collect(); h.sort_by_key(|a| a.0);
        for i in 0..N { let k = h.iter().position(|h| h.0 > i).unwrap_or(0); let (b, a) = (h[k], h[(k + h.len() - 1) % h.len()]); let l = rang(b.0 as i64 - a.0 as i64) as f64; let f = rang(i as i64 - a.0 as i64) as f64 / l; p.y[i] = a.1 + (b.1 - a.1) * doux(0., 1., f); } lisse(&mut p.y, 14, 3);
        for i in 0..N { p.banc[i] = -borne(p.k[i] * 4.2, -0.13, 0.13); } lisse(&mut p.banc, 14, 2);
        // la largeur s'ouvre dans un virage ; le pont, le tunnel et la ligne droite resserrent les barrières
        if let Some([a, b]) = large { zone(&mut p.large, a, b, 7.6, 30); } for t in [&mut p.gauche, &mut p.droite] { if let Some([a, b]) = pont { zone(t, a - 3, b + 3, 7., 16); } if let Some([a, b]) = tunnel { zone(t, a - 2, b + 2, 7.5, 18); } zone(t, droite[0], droite[1], 9.6, 24); }
        if let Some([a, b]) = pont { zone(&mut p.pont, a, b, 1., 5); zone(&mut p.banc, a - 4, b + 4, 0., 14); } if let Some([a, b]) = tunnel { zone(&mut p.banc, a, b, 0., 14); } zone(&mut p.banc, tremplin - 12, tremplin + 40, 0., 14); lisse(&mut p.gauche, 5, 2); lisse(&mut p.droite, 5, 2);
        let t = tremplin as f64; p.tremplin.a = tour(t); p.tremplin.long = 9. / pas; let mut l: Vec<(f64, f64)> = c.accels.iter().map(|a| (p.pres(a.0, a.1) as f64, a.2)).collect(); l.push((tour(t - 16. / pas), 0.)); p.accels = l.into_iter().map(|(i, d)| Accel { i, d, demi: 2., long: 5.5 / pas }).collect(); p
    }
    /// mètres en échantillons
    pub fn en(&self, m: f64) -> f64 { m / self.pas }
    pub fn pres(&self, x: f64, z: f64) -> usize { let mut m = 1e9; let mut r = 0; for i in 0..N { let e = (self.x[i] - x).powi(2) + (self.z[i] - z).powi(2); if e < m { m = e; r = i; } } r }
    /// hauteur du tremplin seul, 0 ailleurs
    pub fn saut(&self, i: f64, d: f64) -> f64 { let t = &self.tremplin; let u = tour(i - t.a) / t.long; if (0. ..=1.).contains(&u) { t.haut * u * u * (1.6 - 0.6 * u) * doux(t.demi + 1.1, t.demi, d.abs()) } else { 0. } }
    pub fn sol(&self, i: f64, d: f64) -> f64 { let l = lire(&self.large, i) + 3.; lire(&self.y, i) + lire(&self.banc, i) * borne(d, -l, l) + self.saut(i, d) }
    pub fn place(&self, i: f64, d: f64) -> (f64, f64) { let (x, z) = (-lire(&self.tz, i), lire(&self.tx, i)); let l = hypot(x, z); (lire(&self.x, i) + x / l * d, lire(&self.z, i) + z / l * d) }
    pub fn cap(&self, i: f64) -> f64 { atan2(lire(&self.tx, i), lire(&self.tz, i)) }
    /// projette un point sur la ligne centrale, en cherchant autour de la dernière position connue
    pub fn projeter(&self, x: f64, z: f64, i0: f64, portee: i64) -> (f64, f64) { let c = libm::round(i0) as i64; let (mut m, mut r) = (1e9, c); for j in -portee..=portee { let i = rang(c + j); let e = (self.x[i] - x).powi(2) + (self.z[i] - z).powi(2); if e < m { m = e; r = c + j; } } let i = rang(r); let (a, b) = (x - self.x[i], z - self.z[i]); let u = a * self.tx[i] + b * self.tz[i]; let d = -a * self.tz[i] + b * self.tx[i]; (tour(r as f64 + borne(u / self.pas, -0.75, 0.75)), d) }
    /// place de départ numéro k (0 : la meilleure)
    pub fn grille(&self, k: usize) -> (f64, f64) { (tour(self.depart as f64 - self.en(5. + k as f64 * 3.1)), if k % 2 == 1 { 2.6 } else { -2.6 }) }
}
