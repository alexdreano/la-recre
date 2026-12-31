//! Un petit pinceau pour les grandes images de la maison : sols et papiers peints, refaits chaque nuit. Aplats aux bords lissés sur fond plein, en octets ; `Peinture`, du socle, reste pour les petites étiquettes à fond transparent.
use libm::{cos, hypot, pow, sin}; use std::{f64::consts::PI, sync::Arc}; use vivant::{brute, melc, teinte, Points};
pub type P = [f64; 2]; pub type Encre = [f64; 3];
pub struct Aplat { pub l: usize, pub h: usize, o: Vec<u8>, rang: Vec<f32> }
/// le mélange de deux couleurs, en lumière, puis de nouveau en encre
pub fn melange(a: &str, b: &str, t: f64) -> Encre { melc(teinte(a), teinte(b), t).map(|v| if v <= 0.0031308 { v * 12.92 } else { 1.055 * pow(v, 1. / 2.4) - 0.055 }) }
impl Aplat {
    pub fn nouveau(l: usize, h: usize, c: Encre) -> Aplat { let c = c.map(|v| (v * 255. + 0.5) as u8); Aplat { l, h, o: [c[0], c[1], c[2], 255].repeat(l * h), rang: vec![0.; l + 1] } }
    fn meler(&mut self, i: usize, c: Encre, a: f64) { for k in 0..3 { let v = &mut self.o[i * 4 + k]; *v = (*v as f64 + (c[k] * 255. - *v as f64) * a + 0.5) as u8; } }
    /// remplit un contour fermé, même croisé
    pub fn contour(&mut self, p: &[P], c: Encre, a: f64) {
        const S: usize = 4; let (y0, y1) = p.iter().fold((f64::MAX, f64::MIN), |(a, b), p| (a.min(p[1]), b.max(p[1]))); let (n, l) = (p.len(), self.l as f64); let mut x: Vec<(f64, i32)> = vec![];
        for y in y0.floor().max(0.) as usize..(y1.ceil().max(0.) as usize).min(self.h) { let (mut g, mut d) = (self.l, 0);
            for s in 0..S { let v = y as f64 + (s as f64 + 0.5) / S as f64; x.clear(); for i in 0..n { let (a, b) = (p[i], p[(i + 1) % n]); if (a[1] <= v) != (b[1] <= v) { x.push((a[0] + (v - a[1]) / (b[1] - a[1]) * (b[0] - a[0]), if a[1] < b[1] { 1 } else { -1 })); } } x.sort_by(|a, b| a.0.total_cmp(&b.0)); let mut w = 0; for i in 0..x.len().saturating_sub(1) { w += x[i].1; if w == 0 { continue; } let (a, b) = (x[i].0.clamp(0., l), x[i + 1].0.clamp(0., l)); if b <= a { continue; } let (i0, i1) = (a as usize, b as usize); g = g.min(i0); d = d.max(i1 + 1); if i0 == i1 { self.rang[i0] += (b - a) as f32; } else { self.rang[i0] += (i0 as f64 + 1. - a) as f32; for q in &mut self.rang[i0 + 1..i1] { *q += 1.; } self.rang[i1] += (b - i1 as f64) as f32; } } }
            for i in g..d.min(self.l) { let q = self.rang[i] as f64 / S as f64; if q > 0. { self.meler(y * self.l + i, c, a * q.min(1.)); } } if g < d { self.rang[g..d.min(self.l + 1)].fill(0.); } }
    }
    pub fn rect(&mut self, x: f64, y: f64, l: f64, h: f64, c: Encre, a: f64) { self.contour(&[[x, y], [x + l, y], [x + l, y + h], [x, y + h]], c, a); }
    /// le tour d'un rectangle, au trait
    pub fn cadre(&mut self, x: f64, y: f64, l: f64, h: f64, e: f64, c: Encre, a: f64) { let d = e / 2.; self.rect(x - d, y - d, l + e, e, c, a); self.rect(x - d, y + h - d, l + e, e, c, a); self.rect(x - d, y + d, e, h - e, c, a); self.rect(x + l - d, y + d, e, h - e, c, a); }
    /// une ellipse tournée de `r`
    pub fn ellipse(&mut self, x: f64, y: f64, rx: f64, ry: f64, r: f64, c: Encre, a: f64) { let n = (rx.max(ry) * 1.6).clamp(12., 48.) as usize; let (s, k) = (sin(r), cos(r)); let l: Vec<P> = (0..n).map(|i| { let t = i as f64 / n as f64 * 2. * PI; let (u, v) = (cos(t) * rx, sin(t) * ry); [x + u * k - v * s, y + u * s + v * k] }).collect(); self.contour(&l, c, a); }
    pub fn trait_(&mut self, p: &[P], e: f64, c: Encre, a: f64) { let n = p.len(); let cote = |s: f64| (0..n).map(move |i| { let (a, b) = (p[i.saturating_sub(1)], p[(i + 1).min(n - 1)]); let (x, y) = (b[0] - a[0], b[1] - a[1]); let l = hypot(x, y).max(1e-9); [p[i][0] - y / l * e / 2. * s, p[i][1] + x / l * e / 2. * s] }); let mut l: Vec<P> = cote(1.).collect(); let r: Vec<P> = cote(-1.).collect(); l.extend(r.into_iter().rev()); self.contour(&l, c, a); }
    pub fn etoile(&mut self, x: f64, y: f64, r: f64, c: Encre) { let l: Vec<P> = (0..10).map(|k| { let t = k as f64 * PI / 5.; let r = if k % 2 == 1 { r * 0.48 } else { r }; [x + sin(t) * r, y - cos(t) * r] }).collect(); self.contour(&l, c, 1.); }
    /// un pavé arrondi, tourné autour de son centre
    pub fn pave(&mut self, x: f64, y: f64, l: f64, r: f64, c: Encre) { let d = l / 2. - r; let mut p: Vec<P> = vec![]; for (k, (a, b)) in [(d, d), (-d, d), (-d, -d), (d, -d)].into_iter().enumerate() { for i in 0..=3 { let t = (k as f64 + i as f64 / 3.) * PI / 2.; p.push([x + a + cos(t) * r, y + b + sin(t) * r]); } } self.contour(&p, c, 1.); }
    /// une ombre qui part d'un bord (0 gauche, 1 haut, 2 droite, 3 bas) et s'efface en `n` points
    pub fn bord(&mut self, cote: usize, n: f64, c: Encre, a: f64) { let (l, h) = (self.l, self.h); for y in 0..h { let plage = match cote { 0 => 0..(n.ceil() as usize).min(l), 2 => l - (n.ceil() as usize).min(l)..l, _ => 0..l }; if cote == 1 && y as f64 >= n || cote == 3 && ((h - y) as f64) > n { continue; } for x in plage { let d = match cote { 0 => x as f64 + 0.5, 1 => y as f64 + 0.5, 2 => (l - x) as f64 - 0.5, _ => (h - y) as f64 - 0.5 }; if d < n { self.meler(y * l + x, c, a * (1. - d / n)); } } } }
    /// tête en bas : le sens des images d'une page
    pub fn points(&self) -> Points { Points::Octets { l: self.l as u32, h: self.h as u32, srgb: true, o: Arc::new(self.o.chunks_exact(self.l * 4).rev().flatten().copied().collect()) } }
}
pub fn encre(c: &str) -> Encre { brute(c) }
#[cfg(test)] mod essais { use super::*;
    #[test] fn les_aires_sont_justes() { let aire = |f: &dyn Fn(&mut Aplat)| { let mut p = Aplat::nouveau(60, 40, [0.; 3]); f(&mut p); p.o.chunks(4).map(|c| c[0] as f64 / 255.).sum::<f64>() }; let b = [1.; 3]; for (n, a, but) in [("rect", aire(&|p| p.rect(3.3, 4.5, 20.4, 10., b, 1.)), 204.), ("ellipse", aire(&|p| p.ellipse(30., 20., 15., 8., 0.5, b, 1.)), 377.), ("trait", aire(&|p| p.trait_(&[[5., 5.], [30., 12.], [55., 5.]], 3., b, 1.)), 156.), ("dehors", aire(&|p| p.rect(-10., -10., 20., 20., b, 1.)), 100.), ("bord", aire(&|p| p.bord(2, 10., b, 1.)), 200.)] { assert!((a - but).abs() < but * 0.03, "{n} : {a}, attendu {but}"); } }
}
