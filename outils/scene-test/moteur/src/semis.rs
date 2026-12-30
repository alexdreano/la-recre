//! Beaucoup d'exemplaires d'une forme en un seul dessin, chacun à sa place et de sa teinte ; et de petites formes bâties par le code. Matières « vivant » et « verre » du jeu : attributs `ra`, `rb`, `rc` (trois lignes de matrice), `ton`, `couleur` (rouge, vert, bleu, matière). Vient de Plouf (`plouf/src/formes.rs`).
use crate::{decor::{matiere, objet, poser}, geo::*, scene::*}; use std::collections::HashMap;
/// une forme prête : place, normale, couleur et matière
#[derive(Default, Clone)] pub struct Piece { pub nom: String, pub p: Vec<[f32; 3]>, pub n: Vec<[f32; 3]>, pub c: Vec<[f32; 4]>, pub t: Vec<u32> }
fn attribut(s: &mut Scene, n: usize, v: &[f32], par_exemplaire: bool) -> Attribut { Attribut { n, pas: n, debut: 0, normalise: false, par_exemplaire, nombre: v.len() / n, donnees: poser(&mut s.bin, "f32", bytemuck::cast_slice(v)) } }
fn plat<const N: usize>(l: &[[f32; N]]) -> Vec<f32> { l.iter().flatten().copied().collect() }
fn points(s: &mut Scene, q: &Piece) -> (HashMap<String, Attribut>, Indices) { let a = HashMap::from([("position".to_string(), attribut(s, 3, &plat(&q.p), false)), ("normal".into(), attribut(s, 3, &plat(&q.n), false)), ("color".into(), attribut(s, 4, &plat(&q.c), false))]); let t: Vec<u8> = q.t.iter().flat_map(|v| v.to_le_bytes()).collect(); (a, Indices { nombre: q.t.len() as u32, donnees: poser(&mut s.bin, "u32", &t) }) }

/// Beaucoup d'exemplaires d'une forme, chacun à sa place : trois lignes de matrice et une teinte (rouge, vert, bleu, lueur). `poser` les donne tous à chaque image.
/// Toutes les formes puisent dans le même tableau d'exemplaires, chacune sa part (`debut`, `max`) : passer de l'une à l'autre ne demande aucun appel à la carte graphique
pub struct Semis { pub objet: usize, max: usize, debut: usize, n: usize }
pub struct Reserve { places: Vec<Donnees>, total: usize, pris: usize, premiere: Option<usize> }
impl Reserve { pub fn nouvelle(s: &mut Scene, total: usize) -> Reserve { let vide = vec![0u8; total * 16]; Reserve { places: (0..4).map(|_| poser(&mut s.bin, "f32", &vide)).collect(), total, pris: 0, premiere: None } }
    /// à mettre en tête de `Etat::attributs`
    pub fn formes(&self) -> Vec<Forme> { NOMS.iter().map(|n| Forme { geometrie: self.premiere.expect("réserve sans forme"), nom: n.to_string(), nombres: vec![0.; self.total * 4], change: true }).collect() } }
#[derive(Clone, Copy)] pub struct Pose { pub m: [[f32; 4]; 3], pub ton: [f32; 4] }
/// place, orientation, taille selon les trois axes de la forme, teinte
pub fn pose(r: Rep, e: V, ton: [f32; 4]) -> Pose { let (a, b, c, p) = (r.r.0 * e.0, r.r.1 * e.1, r.r.2 * e.2, r.p); Pose { m: [[a.0, b.0, c.0, p.0], [a.1, b.1, c.1, p.1], [a.2, b.2, c.2, p.2]].map(|l| l.map(|v| v as f32)), ton } }
pub const BLANC: [f32; 4] = [1., 1., 1., 0.];
const NOMS: [&str; 4] = ["ra", "rb", "rc", "ton"];
#[derive(Clone, Copy, PartialEq)] pub enum Rendu { Plein, /// ne fait pas d'ombre et ne se reflète pas
    Leger, Verre }
pub fn semer(s: &mut Scene, r: &mut Reserve, q: &Piece, max: usize, genre: Rendu) -> Semis {
    let (mut a, i) = points(s, q); let debut = r.pris; r.pris += max; assert!(r.pris <= r.total, "réserve trop petite : {}", q.nom); for (nom, d) in NOMS.iter().zip(&r.places) { a.insert(nom.to_string(), Attribut { n: 4, pas: 4, debut: 0, normalise: false, par_exemplaire: true, nombre: r.total, donnees: d.clone() }); } let mut m = matiere(if genre == Rendu::Verre { "verre" } else { "vivant" }, vec![], None); m.faces = "deux".into(); if genre == Rendu::Verre { m.transparente = true; m.profondeur = false; }
    // le moteur dessine les derniers exemplaires avant ce nombre : la fin de sa part
    let o = objet(&mut s.d, a, q.p.len() as u32, Some(i), (debut + max) as u32, m, if genre == Rendu::Verre { 5. } else { 0. }, genre == Rendu::Plein); s.d.objets[o].jette = genre == Rendu::Plein; let g = s.d.objets[o].geometrie; for nom in NOMS { s.changent.push((g, nom.to_string())); } r.premiere.get_or_insert(g); Semis { objet: o, max, debut, n: 0 }
}
impl Semis {
    pub fn poser(&mut self, e: &mut Etat, l: &[Pose]) { self.n = 0; self.ajouter(e, l); }
    pub fn ajouter(&mut self, e: &mut Etat, l: &[Pose]) { let d = self.n; let n = (d + l.len()).min(self.max); self.n = n; e.vus[self.objet] = n > 0; e.couches[self.objet] = Some(n as u32); for k in 0..4 { let f = &mut e.attributs[k]; for (i, q) in l.iter().take(n - d).enumerate() { let o = (self.debut + self.max - 1 - i - d) * 4; f.nombres[o..o + 4].copy_from_slice(if k < 3 { &q.m[k] } else { &q.ton }); } } }
}
