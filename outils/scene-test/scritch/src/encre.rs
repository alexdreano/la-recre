//! La peinture, sans carte graphique : ce qui est touché, ce qui est mouillé, l'historique. Chaque geste devient une suite d'`Ordre` que `carte.rs` exécute dans l'ordre.
//! Unités de la table, origine au centre de la feuille ; les zones sont en points d'image, comptées depuis le bas.
use crate::supports::Support; use std::sync::Arc; use vivant::borne;
/// la façon dont une trace se dépose, une recette par matière (`traces` dans encre.wgsl)
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug)] pub enum Genre { Crayon, Craie, Feutre, Eau, Goutte, Gomme, Eponge, Tampon, Paillette, Lisse }
#[derive(Clone, Copy, PartialEq, Debug)] pub struct Zone { pub x: i32, pub y: i32, pub l: i32, pub h: i32 }
impl Zone { fn unie(self, a: Zone) -> Zone { let (x, y) = (self.x.min(a.x), self.y.min(a.y)); Zone { x, y, l: (self.x + self.l).max(a.x + a.l) - x, h: (self.y + self.h).max(a.y + a.h) - y } } /// la même, dans la couche mouillée, deux fois moins fine
    pub fn moitie(self) -> Zone { let (x, y) = (self.x.div_euclid(2), self.y.div_euclid(2)); Zone { x, y, l: (self.x + self.l + 1).div_euclid(2) - x, h: (self.y + self.h + 1).div_euclid(2) - y } } fn aire(self) -> i64 { self.l as i64 * self.h as i64 } }
/// comment une trace se fond dans la feuille. `mode` : 0 couleur, 1 efface, 2 paillettes ; `eau` : verse aussi dans la couche mouillée, avec `pig` de pigment. `matiere` : relief (négatif : inchangé), fraîcheur, poudre, paillettes couvertes
#[derive(Clone, Copy, Debug)] pub struct Fonte { pub mode: Option<u8>, pub c: [f64; 3], pub couvre: f64, pub force: f64, pub matiere: [f64; 4], pub eau: f64, pub pig: f64, pub boit: f64 }
impl Default for Fonte { fn default() -> Fonte { Fonte { mode: None, c: [0.; 3], couvre: 0., force: 1., matiere: [-1., 0., 0., 0.], eau: 0., pig: 0., boit: 0.1 } } }
/// un bout de coup de pinceau, de a à b ; t : direction des poils
#[derive(Clone, Copy, Debug)] pub struct Coup { pub rang: usize, pub a: [f64; 2], pub b: [f64; 2], pub t: [f64; 2], pub r: f64, pub prend: f64, pub perte: f64, pub poudre: f64, pub vide: bool, pub force: f64 }
/// ce qu'on relit : le dessin à garder (couleurs, matière), l'image à emporter, une petite image du support
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum But { Couleurs, Matiere, Photo, Vignette, Nue }
#[derive(Clone, Debug)] pub struct Dessin { pub l: f64, pub h: f64, pub px: [u32; 2], pub couleurs: Arc<Vec<u8>>, pub matiere: Arc<Vec<u8>> }
#[derive(Clone, Debug)] pub enum Ordre {
    Feuille { px: [u32; 2], dim: [f64; 2], k: f64, support: usize }, Nettoyer, Masques, /// x, y, rayon, pression, dx, dy, graine, motif
    Poser { genre: Genre, points: Vec<[f32; 8]>, z: Zone, f: Fonte }, Charger { rang: usize, c: [f64; 3], charge: f64, met: f64, vide: bool }, Brosser { coup: Coup, z: Option<Zone> },
    Vieillir, /// `pas` étapes d'écoulement, puis un peu de pigment se dépose
    Couler { z: Zone, pas: u32, seche: f64, depose: bool }, Secher { z: Zone }, Valider { id: u32, z: Zone }, /// la zone prend l'état gardé `de` ; ce qu'elle montrait est gardé sous `vers`
    Voyager { de: u32, vers: u32, z: Zone }, Oublier(u32), Sceller, /// met toute la feuille de côté ; `Reprendre` la rend
    Reserver, Reprendre, Remettre(Dessin), Lire { but: But, support: usize, px: [u32; 2] } }
#[derive(Clone, Copy, Debug)] struct Photo { id: u32, z: Zone }
pub struct Encre { pub px: [i32; 2], pub l: f64, pub h: f64, pub k: f64, pub support: usize, pub ordres: Vec<Ordre>, pub version: u64, pub frais: f64, t_frais: f64, passe: Vec<Photo>, futur: Vec<Photo>, change: Option<Zone>, eau: Option<Zone>, quant: f64, images: u32, prochain: u32, tactile: bool }
impl Encre {
    pub fn nouvelle(tactile: bool) -> Encre { Encre { px: [0; 2], l: 1., h: 1., k: 1., support: 0, ordres: vec![], version: 0, frais: 0., t_frais: 0., passe: vec![], futur: vec![], change: None, eau: None, quant: 0., images: 0, prochain: 1, tactile } }
    fn sup(&self) -> &'static Support { &crate::supports::SUPPORTS[self.support] }
    fn cadre(&self, x0: f64, y0: f64, x1: f64, y1: f64) -> Option<Zone> { let [w, h] = self.px; let f = |v: f64, d: f64, n: i32, m: f64, haut: bool| { let q = (v / d + 0.5) * n as f64; borne(if haut { q.ceil() } else { q.floor() } + m, 0., n as f64) as i32 }; let (a, b, c, d) = (f(x0, self.l, w, -2., false), f(y0, self.h, h, -2., false), f(x1, self.l, w, 2., true), f(y1, self.h, h, 2., true)); (c > a && d > b).then_some(Zone { x: a, y: b, l: c - a, h: d - b }) }
    fn toute(&self) -> Zone { Zone { x: 0, y: 0, l: self.px[0], h: self.px[1] } }
    fn toucher(&mut self, z: Zone) { self.change = Some(self.change.map_or(z, |c| c.unie(z))); self.version += 1; }
    fn jeter(&mut self, futur: bool) { for p in std::mem::take(if futur { &mut self.futur } else { &mut self.passe }) { self.ordres.push(Ordre::Oublier(p.id)); } }
    fn numero(&mut self) -> u32 { self.prochain += 1; self.prochain }
    /// une feuille neuve ; `densite` : points par unité
    pub fn feuille(&mut self, l: f64, h: f64, densite: f64, support: usize) { self.support = support; self.l = l; self.h = h; let n = |v: f64| (v * densite / 4.).round().max(1.) as i32 * 4; self.px = [n(l), n(h)]; self.k = self.px[0] as f64 / l; self.ordres.push(Ordre::Feuille { px: self.px.map(|v| v as u32), dim: [l, h], k: self.k, support }); self.jeter(false); self.jeter(true); self.nettoyer(); self.oublier(); }
    pub fn nettoyer(&mut self) { self.ordres.push(Ordre::Nettoyer); self.eau = None; self.toucher(self.toute()); }
    pub fn debut(&mut self) { self.valider(); self.masque_neuf(); } pub fn masque_neuf(&mut self) { self.ordres.push(Ordre::Masques); }
    pub fn poser(&mut self, genre: Genre, points: &[[f64; 8]], f: Fonte) {
        for l in points.chunks(1600) { let (mut a, mut b) = ([1e9f64; 2], [-1e9f64; 2]); for p in l { let r = p[2] * 1.3; for k in 0..2 { a[k] = a[k].min(p[k] - r); b[k] = b[k].max(p[k] + r); } } let Some(z) = self.cadre(a[0], a[1], b[0], b[1]) else { continue }; if f.eau > 0. { self.eau = Some(self.eau.map_or(z, |e| e.unie(z))); self.quant = 0.; } self.ordres.push(Ordre::Poser { genre, points: l.iter().map(|p| p.map(|v| v as f32)).collect(), z, f }); self.toucher(z); }
    }
    pub fn charger(&mut self, rang: usize, c: [f64; 3], charge: f64, met: f64, vide: bool) { self.ordres.push(Ordre::Charger { rang, c, charge, met, vide }); }
    pub fn brosser(&mut self, coup: Coup) { let q = coup.r * 1.3; let (a, b) = (coup.a, coup.b); let z = self.cadre(a[0].min(b[0]) - q, a[1].min(b[1]) - q, a[0].max(b[0]) + q, a[1].max(b[1]) + q); self.ordres.push(Ordre::Brosser { coup, z }); if let Some(z) = z { self.toucher(z); } }
    pub fn mouille(&self) -> bool { self.eau.is_some() }
    /// à chaque image : l'eau coule et sèche
    pub fn vivre(&mut self, dt: f64) {
        if self.frais > 0. { self.t_frais += dt; if self.t_frais > 0.5 { self.t_frais = 0.; self.frais -= 0.5; self.ordres.push(Ordre::Vieillir); } } let Some(e) = self.eau else { return }; let s = self.sup(); let g = 26.; let (dy, dh) = if s.pente > 0. { (5., 8.) } else { (g / 9., g / 4.5) };
        let [w, h] = self.px.map(|v| v as f64); let x = borne((e.x as f64 - g / 9.).floor(), 0., w); let y = borne((e.y as f64 - dy).floor(), 0., h); let z = Zone { x: x as i32, y: y as i32, l: (borne((e.x as f64 - g / 9. + e.l as f64 + g / 4.5).ceil(), 0., w) - x) as i32, h: (borne((e.y as f64 - dy + e.h as f64 + dh).ceil(), 0., h) - y) as i32 };
        self.eau = Some(z); self.images += 1; self.ordres.push(Ordre::Couler { z, pas: if self.tactile { 2 } else { 3 }, seche: s.seche * (dt * 60.).min(1.6), depose: self.images % 3 == 0 }); self.toucher(z); self.quant += dt; if self.quant > 7.5 { self.ordres.push(Ordre::Secher { z }); self.eau = None; }
    }
    /// la dernière action entre dans l'historique
    pub fn valider(&mut self) -> bool { let Some(z) = self.change.take() else { return false }; self.change = self.eau; let id = self.numero(); self.ordres.push(Ordre::Valider { id, z }); self.jeter(true); self.passe.push(Photo { id, z }); let budget = if self.tactile { 9_000_000 } else { 26_000_000 }; let mut s: i64 = self.passe.iter().map(|p| p.z.aire()).sum(); while self.passe.len() > 1 && (s > budget || self.passe.len() > 60) { let p = self.passe.remove(0); s -= p.z.aire(); self.ordres.push(Ordre::Oublier(p.id)); } true }
    pub fn annuler(&mut self) -> bool { if self.change.is_some() { self.valider(); } let Some(p) = self.passe.pop() else { return false }; let q = self.voyager(p); self.futur.push(q); true }
    pub fn retablir(&mut self) -> bool { if self.change.is_some() && self.eau.is_none() { return false; } let Some(p) = self.futur.pop() else { return false }; let q = self.voyager(p); self.passe.push(q); true }
    fn voyager(&mut self, p: Photo) -> Photo { if let Some(z) = self.eau.take() { self.ordres.push(Ordre::Secher { z }); } let id = self.numero(); self.ordres.push(Ordre::Voyager { de: p.id, vers: id, z: p.z }); self.change = None; self.version += 1; Photo { id, z: p.z } }
    pub fn peut_annuler(&self) -> bool { !self.passe.is_empty() || self.change.is_some() } pub fn peut_retablir(&self) -> bool { !self.futur.is_empty() }
    pub fn oublier(&mut self) { self.jeter(false); self.jeter(true); self.change = None; self.ordres.push(Ordre::Sceller); }
    pub fn remettre(&mut self, d: Dessin) { self.ordres.push(Ordre::Remettre(d)); self.oublier(); }
    pub fn lire(&mut self, but: But, px: [u32; 2]) { self.ordres.push(Ordre::Lire { but, support: self.support, px }); }
    pub fn vignette(&mut self, but: But, l: u32) { self.lire(but, [l, (l as f64 * self.h / self.l).round() as u32]); }
}
#[cfg(test)] mod essais { use super::*;
    fn point(e: &mut Encre, x: f64) { e.debut(); e.poser(Genre::Feutre, &[[x, 0., 0.1, 1., 1., 0., 0., 0.]], Fonte { mode: Some(0), ..Default::default() }); }
    #[test] fn l_historique_va_et_vient() { let mut e = Encre::nouvelle(false); e.feuille(8.8, 6.6, 100., 0); assert!(!e.peut_annuler()); for i in 0..5 { point(&mut e, i as f64 * 0.5); } for _ in 0..5 { assert!(e.annuler()); } assert!(!e.annuler()); for _ in 0..5 { assert!(e.retablir()); } assert!(!e.retablir()); e.annuler(); point(&mut e, 0.); e.valider(); assert!(!e.peut_retablir()); }
    #[test] fn l_historique_a_une_fin() { let mut e = Encre::nouvelle(true); e.feuille(8.8, 6.6, 100., 0); for i in 0..200 { point(&mut e, (i % 7) as f64 * 0.5); } e.valider(); assert!(e.passe.len() <= 60); let (n, o) = e.ordres.iter().fold((0, 0), |(n, o), q| match q { Ordre::Valider { .. } => (n + 1, o), Ordre::Oublier(_) => (n, o + 1), _ => (n, o) }); assert_eq!(n - o, e.passe.len() as i32); }
    #[test] fn l_eau_reste_sur_la_feuille_et_seche() { let mut e = Encre::nouvelle(false); e.feuille(8.8, 6.6, 100., 0); e.debut(); e.poser(Genre::Eau, &[[4.3, 3.2, 0.2, 1., 1., 0., 0., 0.]], Fonte { eau: 0.8, pig: 0.6, ..Default::default() }); for _ in 0..600 { e.vivre(1. / 60.); if let Some(z) = e.eau { assert!(z.x >= 0 && z.y >= 0 && z.x + z.l <= e.px[0] && z.y + z.h <= e.px[1]); } } assert!(!e.mouille()); }
}
