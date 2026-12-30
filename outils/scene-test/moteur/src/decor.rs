//! Le décor bâti par `modeles/decor` : comment il est écrit dans le fichier d'un jeu, relu, puis posé dans la scène. Commun à tous les jeux ; matières « roche » et « feuille » de `commun/decor.wgsl`.
use crate::scene::*; use serde::{Deserialize, Serialize}; use std::collections::HashMap;
/// pierre, bois, métal : lumière déjà calculée en chaque point. `place` : x, y, z, brillance ; `normale` : et part de soleil
#[derive(Default, Clone)] pub struct Pierre { pub loin: bool, pub org: [f32; 3], pub pas: [f32; 3], pub place: Vec<u16>, pub normale: Vec<i8>, pub lumiere: Vec<u8>, pub tri: Vec<u32> }
/// une image de feuilles par point. `place` : x, y, z, prise au vent ; `sorte` : dessin, tour, taille
#[derive(Default, Clone)] pub struct Feuillage { pub loin: bool, pub org: [f32; 3], pub pas: [f32; 3], pub place: Vec<u16>, pub normale: Vec<i8>, pub lumiere: Vec<u8>, pub sorte: Vec<u8> }
#[derive(Clone)] pub struct Decor { pub pierres: Vec<Pierre>, pub feuillages: Vec<Feuillage>, pub atlas: Vec<u8>, pub cote: u32, /// soleil et ciel sur le sol, deux octets par point
    pub sol: Vec<u8>, pub sol_taille: [u32; 2], pub zone: [f32; 4], pub soleil: [f32; 3], pub vers: [f32; 3], /// lumière du ciel sur un sol bien dégagé
    pub libre: [f32; 3] }
#[derive(Serialize, Deserialize)] struct Lot { loin: bool, org: [f32; 3], pas: [f32; 3], points: usize, tri: usize }
#[derive(Serialize, Deserialize)] struct Tete { pierres: Vec<Lot>, feuillages: Vec<Lot>, cote: u32, sol: [u32; 2], zone: [f32; 4], soleil: [f32; 3], vers: [f32; 3], libre: [f32; 3] }
/// un tableau rangé colonne par colonne, chaque nombre remplacé par son écart au précédent : se comprime bien mieux
fn ranger8(v: &[u8], n: usize, o: &mut Vec<u8>) { for c in 0..n { let mut a = 0u8; for x in v.iter().skip(c).step_by(n) { o.push(x.wrapping_sub(a)); a = *x; } } }
fn sortir8(o: &[u8], a: &mut usize, n: usize, nombre: usize) -> Option<Vec<u8>> { let mut v = vec![0; nombre * n]; let s = o.get(*a..*a + nombre * n)?; *a += nombre * n; for c in 0..n { let mut q = 0u8; for i in 0..nombre { q = q.wrapping_add(s[c * nombre + i]); v[i * n + c] = q; } } Some(v) }
fn zig(v: i32) -> u32 { ((v << 1) ^ (v >> 31)) as u32 } fn zag(v: u32) -> i32 { (v >> 1) as i32 ^ -((v & 1) as i32) }
fn ranger16(v: &[u16], n: usize, o: &mut Vec<u8>) { for c in 0..n { let l: Vec<u16> = v.iter().skip(c).step_by(n).copied().collect(); let mut a = 0u16; let e: Vec<u16> = l.iter().map(|x| { let d = x.wrapping_sub(a) as i16; a = *x; zig(d as i32) as u16 }).collect(); o.extend(e.iter().map(|x| *x as u8)); o.extend(e.iter().map(|x| (*x >> 8) as u8)); } }
fn sortir16(o: &[u8], a: &mut usize, n: usize, nombre: usize) -> Option<Vec<u16>> { let mut v = vec![0; nombre * n]; let s = o.get(*a..*a + nombre * n * 2)?; *a += nombre * n * 2; for c in 0..n { let s = &s[c * nombre * 2..]; let mut q = 0u16; for i in 0..nombre { q = q.wrapping_add(zag(s[i] as u32 | (s[nombre + i] as u32) << 8) as i16 as u16); v[i * n + c] = q; } } Some(v) }
fn ranger_tri(v: &[u32], o: &mut Vec<u8>) { let mut a = 0i32; let e: Vec<u32> = v.iter().map(|x| { let d = *x as i32 - a; a = *x as i32; zig(d) }).collect(); for k in 0..3 { o.extend(e.iter().map(|x| (*x >> (8 * k)) as u8)); } }
fn sortir_tri(o: &[u8], a: &mut usize, n: usize) -> Option<Vec<u32>> { let s = o.get(*a..*a + n * 3)?; *a += n * 3; let mut q = 0i32; Some((0..n).map(|i| { q += zag(s[i] as u32 | (s[n + i] as u32) << 8 | (s[n * 2 + i] as u32) << 16); q as u32 }).collect()) }
const MARQUE: &[u8; 4] = b"DEC1";
impl Decor {
    pub fn ecrire(&self) -> Vec<u8> {
        let t = Tete { pierres: self.pierres.iter().map(|p| Lot { loin: p.loin, org: p.org, pas: p.pas, points: p.place.len() / 4, tri: p.tri.len() }).collect(), feuillages: self.feuillages.iter().map(|p| Lot { loin: p.loin, org: p.org, pas: p.pas, points: p.place.len() / 4, tri: 0 }).collect(), cote: self.cote, sol: self.sol_taille, zone: self.zone, soleil: self.soleil, vers: self.vers, libre: self.libre };
        let mut o = vec![]; for p in &self.pierres { ranger16(&p.place, 4, &mut o); ranger8(bytemuck::cast_slice(&p.normale), 4, &mut o); ranger8(&p.lumiere, 4, &mut o); ranger_tri(&p.tri, &mut o); } for p in &self.feuillages { ranger16(&p.place, 4, &mut o); ranger8(bytemuck::cast_slice(&p.normale), 4, &mut o); ranger8(&p.lumiere, 4, &mut o); ranger8(&p.sorte, 4, &mut o); } ranger8(&self.atlas, 4, &mut o); ranger8(&self.sol, 2, &mut o);
        let j = serde_json::to_vec(&t).unwrap(); let c = miniz_oxide::deflate::compress_to_vec(&o, 10); let mut v = MARQUE.to_vec(); for n in [j.len(), c.len()] { v.extend((n as u32).to_le_bytes()); } v.extend(j); v.extend(c); v
    }
    /// le décor écrit en tête de `o`, et ce qu'il y occupe ; rien si `o` commence par autre chose
    pub fn lire(o: &[u8]) -> Result<Option<(Decor, usize)>, String> {
        if o.get(..4) != Some(MARQUE) { return Ok(None); } let n = |i: usize| Some(u32::from_le_bytes(o.get(i..i + 4)?.try_into().ok()?) as usize); let non = "décor coupé"; let (a, b) = (n(4).ok_or(non)?, n(8).ok_or(non)?); let fin = 12 + a + b; let t: Tete = serde_json::from_slice(o.get(12..12 + a).ok_or(non)?).map_err(|e| format!("décor : {e}"))?;
        let v = miniz_oxide::inflate::decompress_to_vec(o.get(12 + a..fin).ok_or(non)?).map_err(|e| format!("décor abîmé : {e:?}"))?; let mut k = 0; let i8s = |v: Vec<u8>| v.into_iter().map(|x| x as i8).collect(); let mut lire = || -> Option<Decor> {
            let pierres = t.pierres.iter().map(|l| Some(Pierre { loin: l.loin, org: l.org, pas: l.pas, place: sortir16(&v, &mut k, 4, l.points)?, normale: i8s(sortir8(&v, &mut k, 4, l.points)?), lumiere: sortir8(&v, &mut k, 4, l.points)?, tri: sortir_tri(&v, &mut k, l.tri)? })).collect::<Option<_>>()?;
            let feuillages = t.feuillages.iter().map(|l| Some(Feuillage { loin: l.loin, org: l.org, pas: l.pas, place: sortir16(&v, &mut k, 4, l.points)?, normale: i8s(sortir8(&v, &mut k, 4, l.points)?), lumiere: sortir8(&v, &mut k, 4, l.points)?, sorte: sortir8(&v, &mut k, 4, l.points)? })).collect::<Option<_>>()?;
            let atlas = sortir8(&v, &mut k, 4, (t.cote * t.cote) as usize)?; let sol = sortir8(&v, &mut k, 2, (t.sol[0] * t.sol[1]) as usize)?; Some(Decor { pierres, feuillages, atlas, cote: t.cote, sol, sol_taille: t.sol, zone: t.zone, soleil: t.soleil, vers: t.vers, libre: t.libre }) }; Ok(Some((lire().ok_or(non)?, fin)))
    }
}
/// des octets de plus dans une scène
pub fn poser(bin: &mut Vec<u8>, genre: &str, o: &[u8]) -> Donnees { while !bin.len().is_multiple_of(4) { bin.push(0); } let octets = bin.len(); bin.extend_from_slice(o); Donnees { octets, taille: o.len(), genre: genre.into() } }
/// une matière du décor : son nom est celui d'une partie du programme « decor » du jeu
pub fn matiere(nom: &str, reglages: Vec<f32>, carte: Option<usize>) -> Matiere { Matiere { nom: nom.into(), base: "decor".into(), couleur: [1.; 3], opacite: 1., rugosite: 1., metal: 0., env: 1., lueur: [0.; 3], vernis: 0., vernis_rugosite: 0., seuil: 0., taille: 0., faces: "devant".into(), transparente: false, en_deux_fois: false, additive: false, profondeur: true, teste: true, couverture: false, brume: true, sommets_colores: false, lisere: false, ombre_cuite: false, decale: 0., carte, repetition: [1.; 2], reglages, uniformes: vec![] } }
/// ajoute un objet immobile, déjà en place ; rend son rang
#[allow(clippy::too_many_arguments)] pub fn objet(q: &mut Description, attributs: HashMap<String, Attribut>, sommets: u32, indices: Option<Indices>, exemplaires: u32, m: Matiere, ordre: f32, miroir: bool) -> usize {
    let geometrie = q.geometries.len(); let nombre = indices.as_ref().map_or(sommets, |i| i.nombre); q.geometries.push(Geometrie { attributs, sommets, indices, exemplaires }); let matiere = q.matieres.len(); q.matieres.push(m); q.objets.push(Objet { absent: false, genre: "maillage".into(), geometrie, parts: vec![Part { debut: 0, nombre, matiere }], ordre, miroir, jette: false, recoit: true, squelette: None, matrice: None, teinte: false }); q.objets.len() - 1
}
/// soleil, et ciel sur un sol dégagé : les derniers réglages de chaque matière du décor
pub fn lumieres(d: &Decor) -> Vec<f32> { let mut v = d.soleil.to_vec(); v.push(0.); v.extend(d.libre); v.push(0.); v }
/// pose les pierres et les feuillages
pub fn planter(s: &mut Scene, d: &Decor) {
    let Scene { d: q, bin, .. } = s; let atlas = q.toutes.len(); q.toutes.push(Texture { nom: "feuillage".into(), largeur: d.cote, hauteur: d.cote, format: "rgba8".into(), repete: false, mips: true, anisotropie: 1., donnees: poser(bin, "u8", &d.atlas) });
    let at = |normalise, par_exemplaire, nombre, donnees| Attribut { n: 4, pas: 4, debut: 0, normalise, par_exemplaire, nombre, donnees }; let place = |o: [f32; 3], p: [f32; 3]| vec![o[0], o[1], o[2], p[0], p[1], p[2], 0., 0.];
    for p in &d.pierres { let n = p.place.len() / 4; let a = HashMap::from([("place".to_string(), at(false, false, n, poser(bin, "u16", bytemuck::cast_slice(&p.place)))), ("normal".into(), at(true, false, n, poser(bin, "i8", bytemuck::cast_slice(&p.normale)))), ("lumiere".into(), at(true, false, n, poser(bin, "u8", &p.lumiere)))]); let i = Indices { nombre: p.tri.len() as u32, donnees: poser(bin, "u32", bytemuck::cast_slice(&p.tri)) }; let mut r = place(p.org, p.pas); r.extend(lumieres(d)); objet(q, a, n as u32, Some(i), 1, matiere("roche", r, None), if p.loin { 2. } else { 0. }, p.loin); }
    for p in &d.feuillages { let n = p.place.len() / 4; let a = HashMap::from([("place".to_string(), at(false, true, n, poser(bin, "u16", bytemuck::cast_slice(&p.place)))), ("normal".into(), at(true, true, n, poser(bin, "i8", bytemuck::cast_slice(&p.normale)))), ("lumiere".into(), at(true, true, n, poser(bin, "u8", &p.lumiere))), ("sorte".into(), at(false, true, n, poser(bin, "u8", &p.sorte)))]); let mut r = place(p.org, p.pas); r.extend(lumieres(d)); let mut m = matiere("feuille", r, Some(atlas)); m.faces = "deux".into(); objet(q, a, 6, None, n as u32, m, if p.loin { 2.1 } else { 0.1 }, p.loin); }
}
