//! Lit un relevé (`relever.js`) : une tête en JSON, puis des suites de nombres et des images serrées.
use serde::Deserialize; use std::collections::HashMap;
#[derive(Deserialize, Clone, Debug)] pub struct Nombres { pub n: usize, pub pas: usize, #[serde(default)] pub mi: Vec<f64>, #[serde(default)] pub ma: Vec<f64>, /// valeurs différentes possibles, moins une
    #[serde(default)] pub crans: Vec<f64>, pub bloc: usize, #[serde(default)] pub ex: bool, /// une valeur pour tant de sommets de suite
    #[serde(default)] pub fois: usize, /// un feuillage en cartes : milieu, rotation, largeur, hauteur moins largeur, au lieu de quatre coins
    #[serde(default)] pub cartes: bool }
impl Nombres { /// combien de nombres par sommet, une fois lus
    pub fn large(&self) -> usize { if self.cartes { 3 } else { self.pas } } }
#[derive(Deserialize, Clone, Debug)] pub struct Entiers { pub n: usize, pub bloc: usize }
#[derive(Deserialize, Clone, Debug)] pub struct Forme { pub attributs: HashMap<String, Nombres>, pub indices: Option<Entiers>, pub sphere: Option<[f64; 4]>, pub tire: [i64; 2], pub exemplaires: i64, /// des feuilles du moteur, telles que « plante » les lit
    #[serde(default)] pub cartes: Option<usize> }
#[derive(Deserialize, Clone, Debug)] pub struct Image { #[serde(default)] pub cible: Option<[u32; 2]>, #[serde(default)] pub l: u32, #[serde(default)] pub h: u32, #[serde(default)] pub srgb: bool, #[serde(default)] pub demis: bool, /// le bloc est une image WebP, sans transparence
    #[serde(default)] pub webp: bool, #[serde(default)] pub mips: bool, pub bords: usize, #[serde(default)] pub canaux: Vec<usize>, #[serde(default)] pub un: Vec<u8>, #[serde(default)] pub bloc: usize }
#[derive(Deserialize, Clone, Debug)] pub struct Entree { pub n: String, pub t: usize, #[serde(default)] pub o: usize }
#[derive(Deserialize, Clone, Debug)] pub struct Reglage { pub n: String, #[serde(rename = "type")] pub genre: String, pub k: usize, pub o: usize, pub c: usize, pub t: usize }
#[derive(Deserialize, Clone, Debug)] pub struct Programme { pub nom: String, pub vs: Vec<usize>, pub fs: Vec<usize>, pub trous: Vec<usize>, pub attributs: Vec<Entree>, pub ex: Vec<Entree>, pub pe: usize, pub images: Vec<String>, pub plan: Vec<Reglage>, pub total: usize, pub rang: bool, pub serie: bool, pub fixe: bool, pub grains: bool }
#[derive(Deserialize, Clone, Debug)] #[serde(untagged)] pub enum Valeurs { Bloc(usize), Suite(Vec<f32>) }
#[derive(Deserialize, Clone, Debug)] pub struct Matiere { #[serde(default)] pub nom: String, #[serde(default)] pub programme: Option<usize>, #[serde(default)] pub moteur: Option<String>, pub v: Valeurs, pub faces: u8, pub fondu: u32, pub ecrit: bool, pub teste: bool, #[serde(default)] pub decale: i32, #[serde(default)] pub images: Vec<i64>, #[serde(default)] pub image: Option<i64>, pub couleurs: bool, /// pour une matière du moteur : l'attribut qu'elle lit en plus
    #[serde(default)] pub x: String }
#[derive(Deserialize, Clone, Debug)] pub struct Partage { pub n: String, pub vers: Vec<(usize, String)> }
#[derive(Deserialize, Clone, Debug)] pub struct Lampe { pub genre: String, pub couleur: [f64; 3], #[serde(default)] pub sol: Option<[f64; 3]>, pub force: f64, pub portee: f64, pub angle: f64, pub penombre: f64, pub baisse: f64, pub vise: i64, #[serde(default)] pub avec: Option<u32>, pub ombre: bool, pub cadre: Option<Vec<f64>>, #[serde(default)] pub biais: Option<[f64; 2]>, pub calques: u32, pub image: i64 }
fn un() -> u32 { 1 }
#[derive(Deserialize, Clone, Debug)] pub struct Noeud { pub parent: i64, #[serde(default)] pub nom: String, pub p: [f64; 3], pub r: [f64; 3], pub ordre: String, pub q: [f64; 4], pub e: [f64; 3], #[serde(default)] pub matrice: Option<Vec<f64>>, #[serde(default)] pub cache: bool, #[serde(default)] pub rang: f64, #[serde(default)] pub ombre: bool, #[serde(default)] pub toujours: bool, #[serde(default = "un")] pub calques: u32, #[serde(default)] pub lampe: Option<Lampe>, #[serde(default)] pub forme: Option<usize>, #[serde(default)] pub genre: String, #[serde(default)] pub parts: Vec<[usize; 3]>, #[serde(default)] pub nombre: usize, #[serde(default)] pub max: usize, #[serde(default)] pub places: Option<Nombres>, #[serde(default)] pub couleurs: Option<Nombres>, #[serde(default)] pub morphe: f64, #[serde(default)] pub squelette: Option<usize>, #[serde(default)] pub sculpte: Option<Sculpte>, #[serde(default)] pub palette: Option<usize>, #[serde(default)] pub plus: Option<[f64; 4]>, #[serde(default)] pub teinte: Option<[f64; 3]> }
#[derive(Deserialize, Clone, Debug)] pub struct Sculpte { pub espece: usize, pub tete: bool, pub couches: u32, pub vieux: i64 }
#[derive(Deserialize, Clone, Debug)] pub struct Espece { pub nom: String, pub bloc: usize }
#[derive(Deserialize, Clone, Debug)] pub struct Air { pub haut: [f64; 3], pub milieu: [f64; 3], pub bas: [f64; 3], pub terre: [f64; 3], pub halo: [f64; 3], pub force: f64, pub nuit: f64, pub heros: f64, #[serde(default)] pub percee: Option<[f64; 6]> }
#[derive(Deserialize, Clone, Debug)] pub struct Scene { pub racine: usize, pub brume: Option<[f64; 5]>, pub fond: Option<[f64; 3]>, pub milieu: bool, pub force: f64, pub air: Option<Air>, pub rayons: f64, pub creux: f64, pub rayon: f64, #[serde(default)] pub voute: bool, #[serde(default)] pub devant: bool, #[serde(default)] pub u: Option<Lieu>, #[serde(default)] pub plus: Option<Vec<f32>>, #[serde(default)] pub studio: bool }
#[derive(Deserialize, Clone, Copy, Debug)] pub struct Lieu { pub haut: Option<[f64; 3]>, pub bas: Option<[f64; 3]>, pub sol: Option<[f64; 3]>, pub astre: Option<[f64; 3]> }
#[derive(Deserialize, Clone, Debug)] pub struct Squelette { pub noeuds: Vec<usize>, pub inverses: Nombres }
#[derive(Deserialize, Clone, Debug)] pub struct Vue { #[serde(default)] pub fov: Option<f64>, pub pres: f64, pub loin: f64, pub p: [f64; 3], pub q: [f64; 4], #[serde(default)] pub aspect: Option<f64>, #[serde(default)] pub haut: Option<[f64; 4]>, #[serde(default)] pub zoom: Option<f64> }
#[derive(Deserialize, Clone, Debug)] pub struct Tete { pub noeuds: Vec<Noeud>, pub formes: Vec<Forme>, pub matieres: Vec<Matiere>, pub images: Vec<Image>, pub programmes: Vec<Programme>, pub lignes: Vec<String>, pub partages: Vec<Partage>, pub scenes: HashMap<String, Scene>, pub noms: HashMap<String, i64>, pub mats: HashMap<String, Vec<usize>>, pub os: Vec<Squelette>, #[serde(default)] pub especes: Vec<Espece>, #[serde(default)] pub palettes: Vec<Nombres>, #[serde(default)] pub feuilles: Option<usize>, /// un relevé à part, pour un lieu : ses noms commencent par le sien
    #[serde(default)] pub lieu: String, pub cameras: HashMap<String, Vue>, #[serde(default)] pub plus: serde_json::Value, #[serde(default)] pub textures: HashMap<String, Vec<i64>>, #[serde(default)] pub polices: HashMap<String, Lettres>, #[serde(default)] pub lointains: Option<Lointains>, #[serde(default)] pub poussieres: f64, pub blocs: Vec<(usize, usize)>, /// un relevé commun : ce qu'il prête aux lieux ; un lieu : ce qu'il lui emprunte (voir ../partager.mjs)
    #[serde(default)] pub prets: Option<Prets>, #[serde(default)] pub emprunts: Option<Emprunts> }
/// à partir de quel bloc les siens ne servent qu'aux lieux, et des programmes écrits avec ses lignes
#[derive(Deserialize, Clone, Debug)] pub struct Prets { pub blocs: usize, pub programmes: Vec<Programme> }
/// pour chaque programme du lieu, son numéro parmi les prêts, ou -1 ; et ses blocs qui sont là-bas. Ses propres programmes comptent les lignes à la suite de celles du commun
#[derive(Deserialize, Clone, Debug)] pub struct Emprunts { pub programmes: Vec<i64>, pub blocs: Vec<(usize, usize)> }
/// ce qu'un relevé commun prête, gardé pour les lieux à venir
pub struct Fonds { lignes: Vec<String>, blocs: Vec<Vec<u8>>, programmes: Vec<Programme> }
#[derive(Deserialize, Clone, Debug)] pub struct Lettres { pub taille: f64, pub l: usize, pub h: usize, pub signes: HashMap<char, (usize, usize, f64)>, pub bloc: usize }
/// pour un jeu sans image finale à lui : où le flou commence, s'installe et finit
#[derive(Deserialize, Clone, Copy, Debug)] pub struct Lointains { pub net: f64, pub vite: f64, pub fond: f64, pub flou: f64 }
/// les quatre coins d'une carte, dans l'ordre de `PlaneGeometry` dépliée : bas gauche, bas droite, haut droite, haut gauche
fn coins(c: &[f32]) -> [f32; 12] {
    use crate::calcul::{qaxe, qtourne}; use scene_paf::geo::V; let v = |i: usize| V(c[i] as f64, c[i + 1] as f64, c[i + 2] as f64); let (o, r) = (v(0), v(3)); let t = r.long(); let q = if t > 1e-9 { qaxe(r * (1. / t), t) } else { [0., 0., 0., 1.] }; let (l, h) = (c[6] as f64, (c[6] + c[7]) as f64); let (a, b) = (qtourne(q, V(l / 2., 0., 0.)), qtourne(q, V(0., h / 2., 0.)));
    let mut s = [0.; 12]; for (i, p) in [o - a - b, o + a - b, o + a + b, o - a + b].into_iter().enumerate() { s[i * 3..i * 3 + 3].copy_from_slice(&[p.0 as f32, p.1 as f32, p.2 as f32]); } s
}
pub struct Releve { pub t: Tete, octets: Vec<u8>, debut: usize }
/// défait les octets serrés ; rend aussi combien il en a lus
fn ouvrir(fichier: &[u8]) -> Result<(Vec<u8>, usize), String> {
    use miniz_oxide::inflate::{core::{decompress, inflate_flags::TINFL_FLAG_USING_NON_WRAPPING_OUTPUT_BUF, DecompressorOxide}, TINFLStatus}; let mut d = Box::<DecompressorOxide>::default(); let mut o = vec![0u8; (fichier.len() * 4).max(4096)]; let (mut lus, mut ecrits) = (0, 0);
    loop { let (s, a, b) = decompress(&mut d, &fichier[lus..], &mut o, ecrits, TINFL_FLAG_USING_NON_WRAPPING_OUTPUT_BUF); lus += a; ecrits += b; match s { TINFLStatus::Done => { o.truncate(ecrits); return Ok((o, lus)); } TINFLStatus::HasMoreOutput => { let n = o.len(); o.resize(n * 2, 0); } _ => return Err("relevé abîmé".into()) } }
}
impl Releve {
    /// lit le premier relevé du fichier ; rend aussi ce qui suit : on peut en mettre plusieurs bout à bout
    pub fn lire(fichier: &[u8]) -> Result<(Releve, &[u8]), String> { let (octets, lus) = ouvrir(fichier)?; let n = u32::from_le_bytes(octets.get(..4).ok_or("relevé vide")?.try_into().unwrap()) as usize; let t: Tete = serde_json::from_slice(octets.get(4..4 + n).ok_or("relevé trop court")?).map_err(|e| format!("relevé : {e}"))?; if t.blocs.iter().any(|(o, l)| 4 + n + o + l > octets.len()) { return Err("relevé trop court".into()); } Ok((Releve { t, octets, debut: 4 + n }, &fichier[lus..])) }
    pub fn fonds(&self) -> Option<Fonds> { let p = self.t.prets.as_ref()?; Some(Fonds { lignes: self.t.lignes.clone(), blocs: (p.blocs..self.t.blocs.len()).map(|i| self.bloc(i).to_vec()).collect(), programmes: p.programmes.clone() }) }
    /// complète un lieu avec ce que son relevé commun lui prête
    pub fn emprunter(&mut self, f: Option<&Fonds>) -> Result<(), String> {
        let Some(e) = self.t.emprunts.take() else { return Ok(()) }; let non = || format!("{} : le relevé commun a changé, refaire les lieux", self.t.lieu); let f = f.ok_or_else(non)?;
        for &(i, k) in &e.blocs { let b = f.blocs.get(k).ok_or_else(non)?; self.t.blocs[i] = (self.octets.len() - self.debut, b.len()); self.octets.extend(b); }
        let mut siens = std::mem::take(&mut self.t.programmes).into_iter(); let l = e.programmes.iter().map(|&k| if k < 0 { siens.next() } else { f.programmes.get(k as usize).cloned() }.ok_or_else(non)).collect::<Result<Vec<_>, _>>()?; self.t.programmes = l;
        let a = std::mem::take(&mut self.t.lignes); self.t.lignes = f.lignes.iter().cloned().chain(a).collect(); if self.t.programmes.iter().any(|p| p.vs.iter().chain(&p.fs).chain(&p.trous).any(|i| *i >= self.t.lignes.len())) { return Err(non()); } Ok(())
    }
    pub fn bloc(&self, i: usize) -> &[u8] { let (o, l) = self.t.blocs[i]; &self.octets[self.debut + o..self.debut + o + l] }
    pub fn nombres(&self, a: &Nombres) -> Vec<f32> {
        let v = self.suite(a); if a.cartes { return v.chunks_exact(8).flat_map(coins).collect(); } if a.fois > 1 { return v.chunks_exact(a.pas).flat_map(|x| std::iter::repeat_n(x, a.fois).flatten().copied()).collect(); } v
    }
    fn suite(&self, a: &Nombres) -> Vec<f32> {
        let b = self.bloc(a.bloc); let (n, pas) = (a.n, a.pas); let mut r = vec![0f32; n * pas]; if a.mi.is_empty() { for i in 0..n { for k in 0..pas { r[i * pas + k] = f32::from_le_bytes(std::array::from_fn(|o| b[(k * 4 + o) * n + i])); } } return r; }
        for k in 0..pas { let (mi, e) = (a.mi[k], (a.ma[k] - a.mi[k]) / a.crans.get(k).copied().unwrap_or(65535.)); let mut v = 0u16; for i in 0..n { v = v.wrapping_add(u16::from_le_bytes([b[k * 2 * n + i], b[(k * 2 + 1) * n + i]])); r[i * pas + k] = (mi + e * v as f64) as f32; } } r
    }
    pub fn entiers(&self, a: &Entiers) -> Vec<u32> { let b = self.bloc(a.bloc); let n = a.n; let mut v = 0u32; (0..n).map(|i| { let z = u32::from_le_bytes(std::array::from_fn(|o| b[o * n + i])); v = v.wrapping_add((z >> 1) ^ (z & 1).wrapping_neg()); v }).collect() }
    /// une image, quatre octets par point
    pub fn points(&self, m: &Image) -> Vec<u8> {
        let b = self.bloc(m.bloc); let n = (m.l * m.h) as usize; if m.webp { return scene_paf::paquet::webp(b).filter(|v| v.len() == n * 4).unwrap_or_else(|| vec![255; n * 4]); } if m.demis { let mut r = vec![0u8; n * 8]; for k in 0..8 { for i in 0..n { r[i * 8 + k] = b[k * n + i]; } } return r; }
        let mut r = vec![0u8; n * 4]; for k in 0..4 { if !m.canaux.contains(&k) { for i in 0..n { r[i * 4 + k] = m.un[k]; } } } let l = m.l as usize * 4; for (j, &k) in m.canaux.iter().enumerate() { let s = &b[j * n..j * n + n]; for i in 0..n { let o = i * 4 + k; let (x, y) = (i % m.l as usize, i / m.l as usize); let a = if x > 0 { r[o - 4] as i32 } else { 0 }; let h = if y > 0 { r[o - l] as i32 } else { 0 }; let c = if x > 0 && y > 0 { r[o - l - 4] as i32 } else { 0 }; let (pa, pb, pc) = ((h - c).abs(), (a - c).abs(), (a + h - 2 * c).abs()); r[o] = s[i].wrapping_add(if pa <= pb && pa <= pc { a } else if pb <= pc { h } else { c } as u8); } } r
    }
    pub fn texte(&self, l: &[usize]) -> String { l.iter().map(|i| self.t.lignes[*i].as_str()).collect::<Vec<_>>().join("\n") }
}
#[cfg(test)] mod essais { use super::*;
    /// une carte de 2 × 1, tournée d'un quart de tour autour de y puis posée en (1, 2, 3)
    #[test] fn une_carte_retrouve_ses_coins() { let r = coins(&[1., 2., 3., 0., std::f32::consts::FRAC_PI_2, 0., 2., -1.]); for (a, b) in r.iter().zip([1., 1.5, 4., 1., 1.5, 2., 1., 2.5, 2., 1., 2.5, 4.]) { assert!((a - b).abs() < 1e-6, "{r:?}"); } }
}
