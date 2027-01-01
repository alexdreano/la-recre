//! Une petite image peinte en route, sans navigateur : des formes pleines et des mots. Pour une étiquette, un panneau, un prix.
use crate::{calcul::brute, monde::Points}; use std::{collections::HashMap, sync::Arc};
/// des lettres relevées dans le vrai jeu, à une taille ; chaque signe : où il commence, sa largeur dans la planche, de combien il avance
#[derive(Clone, Debug)] pub struct Police { pub taille: f64, pub l: usize, pub h: usize, pub signes: HashMap<char, (usize, usize, f64)>, pub o: Vec<u8> }
impl Police { pub fn largeur(&self, t: &str) -> f64 { t.chars().filter_map(|c| self.signes.get(&c)).map(|s| s.2).sum() } fn lire(&self, x: f64, y: f64) -> f64 { let (i, j) = (x.floor(), y.floor()); let (f, g) = (x - i, y - j); let p = |i: f64, j: f64| if i < 0. || j < 0. || i >= self.l as f64 || j >= self.h as f64 { 0. } else { self.o[j as usize * self.l + i as usize] as f64 / 255. }; (p(i, j) * (1. - f) + p(i + 1., j) * f) * (1. - g) + (p(i, j + 1.) * (1. - f) + p(i + 1., j + 1.) * f) * g } }
#[derive(Clone)] pub struct Peinture { pub l: usize, pub h: usize, o: Vec<f32> }
impl Peinture {
    /// transparente au départ
    pub fn nouvelle(l: usize, h: usize) -> Peinture { Peinture { l, h, o: vec![0.; l * h * 4] } }
    pub fn mettre(&mut self, x: usize, y: usize, c: [f64; 3], a: f64) { if a <= 0. || x >= self.l || y >= self.h { return; } let i = (y * self.l + x) * 4; let a = a.min(1.); let d = self.o[i + 3] as f64; let r = a + d * (1. - a); for k in 0..3 { self.o[i + k] = ((c[k] * a + self.o[i + k] as f64 * d * (1. - a)) / r) as f32; } self.o[i + 3] = r as f32; }
    /// peint ce que couvre `f` : de 0 (dehors) à 1, au milieu de chaque point ; ou une distance au bord, avec `bord`
    pub fn couvrir(&mut self, [x0, y0, x1, y1]: [f64; 4], c: &str, a: f64, f: impl Fn(f64, f64) -> f64) { let c = brute(c); for y in y0.floor().max(0.) as usize..(y1.ceil().max(0.) as usize).min(self.h) { for x in x0.floor().max(0.) as usize..(x1.ceil().max(0.) as usize).min(self.l) { self.mettre(x, y, c, a * f(x as f64 + 0.5, y as f64 + 0.5).clamp(0., 1.)); } } }
    pub fn remplir(&mut self, c: &str) { self.couvrir([0., 0., self.l as f64, self.h as f64], c, 1., |_, _| 1.); }
    pub fn ellipse(&mut self, x: f64, y: f64, rx: f64, ry: f64, c: &str, a: f64) { let r = rx.min(ry); self.couvrir([x - rx - 1., y - ry - 1., x + rx + 1., y + ry + 1.], c, a, |u, v| (1. - libm::hypot((u - x) / rx, (v - y) / ry)) * r + 0.5); }
    pub fn pave(&mut self, x: f64, y: f64, l: f64, h: f64, r: f64, c: &str, a: f64) { let (cx, cy) = (x + l / 2., y + h / 2.); self.couvrir([x - 1., y - 1., x + l + 1., y + h + 1.], c, a, |u, v| { let (dx, dy) = ((u - cx).abs() - l / 2. + r, (v - cy).abs() - h / 2. + r); r - libm::hypot(dx.max(0.), dy.max(0.)) - dx.max(dy).min(0.) + 0.5 }); }
    /// un mot, centré en (x, y), à cette taille ; rend sa largeur
    pub fn mot(&mut self, p: &Police, t: &str, x: f64, y: f64, taille: f64, c: &str) -> f64 { let k = taille / p.taille; let w = p.largeur(t) * k; let mut g = x - w / 2.; for s in t.chars().filter_map(|c| p.signes.get(&c)) { let (d, l) = (s.0 as f64, s.1 as f64); let (gx, hy) = (g - 6. * k, y - p.h as f64 / 2. * k); self.couvrir([gx, hy, gx + l * k, hy + p.h as f64 * k], c, 1., |u, v| { let q = (u - gx) / k; if q < 0. || q >= l { 0. } else { p.lire(d + q - 0.5, (v - hy) / k - 0.5) } }); g += s.2 * k; } w }
    pub fn points(&self, srgb: bool) -> Points { Points::Octets { l: self.l as u32, h: self.h as u32, srgb, o: Arc::new(self.o.iter().map(|v| (v * 255. + 0.5) as u8).collect()) } }
    /// la même, tête en bas : le sens des images d'une page
    pub fn retournee(&self) -> Peinture { let l = self.l * 4; Peinture { l: self.l, h: self.h, o: self.o.chunks_exact(l).rev().flatten().copied().collect() } }
}
#[cfg(test)] mod essais { use super::*;
    #[test] fn un_pave_couvre_son_aire() { let mut p = Peinture::nouvelle(40, 20); p.pave(5., 5., 30., 10., 0., "#ffffff", 1.); let a: f32 = p.o.chunks(4).map(|c| c[3]).sum(); assert!((a - 300.).abs() < 25., "{a}"); let mut p = Peinture::nouvelle(40, 40); p.ellipse(20., 20., 10., 10., "#ff0000", 1.); let a: f32 = p.o.chunks(4).map(|c| c[3]).sum(); assert!((a - 314.).abs() < 12., "{a}"); }
}
