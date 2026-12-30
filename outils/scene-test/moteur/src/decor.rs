//! Le décor bâti par `modeles/decor` : comment il est écrit dans le fichier d'un jeu, relu, puis posé dans la scène. Commun à tous les jeux ; matières « roche » et « feuille » de `commun/decor.wgsl`.
use crate::{geo::*, scene::*}; use serde::{Deserialize, Serialize}; use std::collections::HashMap;
/// pierre, bois, métal : lumière déjà calculée en chaque point. `place` : x, y, z, brillance ; `normale` : et part de soleil
#[derive(Default, Clone)] pub struct Pierre { pub loin: bool, pub org: [f32; 3], pub pas: [f32; 3], pub place: Vec<u16>, pub normale: Vec<i8>, pub lumiere: Vec<u8>, pub tri: Vec<u32>, /// lieu à plusieurs heures : part de soleil pour trois moments, clarté des lampes. `lumiere` est alors la couleur propre et la part de ciel, `normale.w` la lueur propre, `place.w` le poli et la matière
    pub jour: Vec<u8>, /// place dans la matière, un cran tous les 5 mm
    pub uv: Vec<u16> }
/// une image de feuilles par point. `place` : x, y, z, prise au vent ; `sorte` : dessin, tour, taille
#[derive(Default, Clone)] pub struct Feuillage { pub loin: bool, /// déjà dans l'ordre voulu par le jeu (voir `ranger`)
    pub range: bool, pub org: [f32; 3], pub pas: [f32; 3], pub place: Vec<u16>, pub normale: Vec<i8>, pub lumiere: Vec<u8>, pub sorte: Vec<u8>, pub jour: Vec<u8> }
#[derive(Clone)] pub struct Decor { pub pierres: Vec<Pierre>, pub feuillages: Vec<Feuillage>, pub atlas: Vec<u8>, pub cote: u32, /// soleil et ciel sur le sol, deux octets par point
    pub sol: Vec<u8>, pub sol_taille: [u32; 2], pub zone: [f32; 4], pub soleil: [f32; 3], pub vers: [f32; 3], /// lumière du ciel sur un sol bien dégagé
    pub libre: [f32; 3], /// lieu à plusieurs heures. `sol` a alors quatre octets par point : soleil pour trois moments, puis ciel
    pub heures: Option<Heures> }
/// ce qui n'existe que dans un lieu à plusieurs heures : les lampes vues de dessus (rouge, vert, bleu, vide), avec leur coin et leur taille en mètres
#[derive(Clone)] pub struct Heures { pub lampes: Vec<u8>, pub taille: [u32; 2], pub zone: [f32; 4] }
#[derive(Serialize, Deserialize)] struct Lot { loin: bool, org: [f32; 3], pas: [f32; 3], points: usize, tri: usize }
#[derive(Serialize, Deserialize)] struct Tete { pierres: Vec<Lot>, feuillages: Vec<Lot>, cote: u32, sol: [u32; 2], zone: [f32; 4], soleil: [f32; 3], vers: [f32; 3], libre: [f32; 3], #[serde(default, skip_serializing_if = "Option::is_none")] lampes: Option<([u32; 2], [f32; 4])> }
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
        let t = Tete { pierres: self.pierres.iter().map(|p| Lot { loin: p.loin, org: p.org, pas: p.pas, points: p.place.len() / 4, tri: p.tri.len() }).collect(), feuillages: self.feuillages.iter().map(|p| Lot { loin: p.loin, org: p.org, pas: p.pas, points: p.place.len() / 4, tri: 0 }).collect(), cote: self.cote, sol: self.sol_taille, zone: self.zone, soleil: self.soleil, vers: self.vers, libre: self.libre, lampes: self.heures.as_ref().map(|h| (h.taille, h.zone)) }; let h = self.heures.is_some();
        let mut o = vec![]; for p in &self.pierres { ranger16(&p.place, 4, &mut o); ranger8(bytemuck::cast_slice(&p.normale), 4, &mut o); ranger8(&p.lumiere, 4, &mut o); if h { ranger8(&p.jour, 4, &mut o); ranger16(&p.uv, 2, &mut o); } ranger_tri(&p.tri, &mut o); } for p in &self.feuillages { ranger16(&p.place, 4, &mut o); ranger8(bytemuck::cast_slice(&p.normale), 4, &mut o); ranger8(&p.lumiere, 4, &mut o); ranger8(&p.sorte, 4, &mut o); if h { ranger8(&p.jour, 4, &mut o); } } ranger8(&self.atlas, 4, &mut o); ranger8(&self.sol, if h { 4 } else { 2 }, &mut o); if let Some(h) = &self.heures { ranger8(&h.lampes, 4, &mut o); }
        let j = serde_json::to_vec(&t).unwrap(); let c = miniz_oxide::deflate::compress_to_vec(&o, 10); let mut v = MARQUE.to_vec(); for n in [j.len(), c.len()] { v.extend((n as u32).to_le_bytes()); } v.extend(j); v.extend(c); v
    }
    /// le décor écrit en tête de `o`, et ce qu'il y occupe ; rien si `o` commence par autre chose
    pub fn lire(o: &[u8]) -> Result<Option<(Decor, usize)>, String> {
        if o.get(..4) != Some(MARQUE) { return Ok(None); } let n = |i: usize| Some(u32::from_le_bytes(o.get(i..i + 4)?.try_into().ok()?) as usize); let non = "décor coupé"; let (a, b) = (n(4).ok_or(non)?, n(8).ok_or(non)?); let fin = 12 + a + b; let t: Tete = serde_json::from_slice(o.get(12..12 + a).ok_or(non)?).map_err(|e| format!("décor : {e}"))?;
        let v = miniz_oxide::inflate::decompress_to_vec(o.get(12 + a..fin).ok_or(non)?).map_err(|e| format!("décor abîmé : {e:?}"))?; let mut k = 0; let h = t.lampes.is_some(); let i8s = |v: Vec<u8>| v.into_iter().map(|x| x as i8).collect(); let mut lire = || -> Option<Decor> {
            let pierres = t.pierres.iter().map(|l| Some(Pierre { loin: l.loin, org: l.org, pas: l.pas, place: sortir16(&v, &mut k, 4, l.points)?, normale: i8s(sortir8(&v, &mut k, 4, l.points)?), lumiere: sortir8(&v, &mut k, 4, l.points)?, jour: if h { sortir8(&v, &mut k, 4, l.points)? } else { vec![] }, uv: if h { sortir16(&v, &mut k, 2, l.points)? } else { vec![] }, tri: sortir_tri(&v, &mut k, l.tri)? })).collect::<Option<_>>()?;
            let feuillages = t.feuillages.iter().map(|l| Some(Feuillage { loin: l.loin, range: false, org: l.org, pas: l.pas, place: sortir16(&v, &mut k, 4, l.points)?, normale: i8s(sortir8(&v, &mut k, 4, l.points)?), lumiere: sortir8(&v, &mut k, 4, l.points)?, sorte: sortir8(&v, &mut k, 4, l.points)?, jour: if h { sortir8(&v, &mut k, 4, l.points)? } else { vec![] } })).collect::<Option<_>>()?;
            let atlas = sortir8(&v, &mut k, 4, (t.cote * t.cote) as usize)?; let sol = sortir8(&v, &mut k, if h { 4 } else { 2 }, (t.sol[0] * t.sol[1]) as usize)?; let heures = match t.lampes { Some((taille, zone)) => Some(Heures { lampes: sortir8(&v, &mut k, 4, (taille[0] * taille[1]) as usize)?, taille, zone }), None => None }; Some(Decor { pierres, feuillages, atlas, cote: t.cote, sol, sol_taille: t.sol, zone: t.zone, soleil: t.soleil, vers: t.vers, libre: t.libre, heures }) }; Ok(Some((lire().ok_or(non)?, fin)))
    }
}
/// des octets de plus dans une scène
pub fn poser(bin: &mut Vec<u8>, genre: &str, o: &[u8]) -> Donnees { while !bin.len().is_multiple_of(4) { bin.push(0); } let octets = bin.len(); bin.extend_from_slice(o); Donnees { octets, taille: o.len(), genre: genre.into() } }
/// une matière du décor : son nom est celui d'une partie du programme « decor » du jeu
pub fn matiere(nom: &str, reglages: Vec<f32>, carte: Option<usize>) -> Matiere { Matiere { nom: nom.into(), base: "decor".into(), couleur: [1.; 3], opacite: 1., rugosite: 1., metal: 0., env: 1., lueur: [0.; 3], vernis: 0., vernis_rugosite: 0., seuil: 0., taille: 0., faces: "devant".into(), transparente: false, en_deux_fois: false, additive: false, profondeur: true, teste: true, couverture: false, brume: true, sommets_colores: false, lisere: false, ombre_cuite: false, decale: 0., carte, carte2: None, repetition: [1.; 2], reglages, uniformes: vec![] } }
/// ajoute un objet immobile, déjà en place ; rend son rang
#[allow(clippy::too_many_arguments)] pub fn objet(q: &mut Description, attributs: HashMap<String, Attribut>, sommets: u32, indices: Option<Indices>, exemplaires: u32, m: Matiere, ordre: f32, miroir: bool) -> usize {
    let geometrie = q.geometries.len(); let nombre = indices.as_ref().map_or(sommets, |i| i.nombre); q.geometries.push(Geometrie { attributs, sommets, indices, exemplaires }); let matiere = q.matieres.len(); q.matieres.push(m); q.objets.push(Objet { absent: false, genre: "maillage".into(), geometrie, parts: vec![Part { debut: 0, nombre, matiere }], ordre, miroir, jette: false, recoit: true, squelette: None, matrice: None, teinte: false }); q.objets.len() - 1
}
/// soleil, et ciel sur un sol dégagé : les derniers réglages de chaque matière du décor
pub fn lumieres(d: &Decor) -> Vec<f32> { let mut v = d.soleil.to_vec(); v.push(0.); v.extend(d.libre); v.push(0.); v }
impl Feuillage {
    /// les mêmes feuilles, dans le désordre : en dessiner une partie seulement éclaircit partout pareil
    pub fn melange(&self, graine: u64) -> Feuillage {
        let n = self.place.len() / 4; let mut de = crate::horloge::De::nouveau(graine + 1); let mut o: Vec<usize> = (0..n).collect(); for i in (1..n).rev() { o.swap(i, (de.un() * (i + 1) as f64) as usize); } self.dans(&o)
    }
    fn dans(&self, o: &[usize]) -> Feuillage {
        fn m<T: Copy>(v: &[T], o: &[usize]) -> Vec<T> { if v.is_empty() { vec![] } else { o.iter().flat_map(|i| v[i * 4..i * 4 + 4].iter().copied()).collect() } }
        Feuillage { loin: self.loin, range: true, org: self.org, pas: self.pas, place: m(&self.place, o), normale: m(&self.normale, o), lumiere: m(&self.lumiere, o), sorte: m(&self.sorte, o), jour: m(&self.jour, o) }
    }
}
impl Feuillage {
    /// Pour un jeu qui avance toujours vers les z négatifs, caméra à `cote` au plus du milieu : range les feuilles pour que les dernières servent le plus loin, et retire celles qui ne serviraient jamais.
    /// Rend, pour chacune, jusqu'où elle sert : la distance entre la caméra et z = 0 (croissante). À une distance `d`, il reste à dessiner celles dont le nombre dépasse `d`
    pub fn ranger(&self, clair: f64, cote: f64, graine: u64) -> (Feuillage, Vec<f32>) {
        let mut de = crate::horloge::De::nouveau(graine + 1); let mut l: Vec<(f32, usize)> = self.place.chunks(4).enumerate().filter_map(|(i, q)| { let c = |k: usize| self.org[k] as f64 + q[k] as f64 * self.pas[k] as f64; let u = de.un(); let x = (c(0).abs() - cote).max(0.); if u < PART { return Some((f32::MAX, i)); } let r = clair / u; (r > x).then(|| (((r * r - x * x).sqrt() + c(2)) as f32, i)) }).collect();
        l.sort_by(|a, b| a.0.total_cmp(&b.0)); let mut f = self.dans(&l.iter().map(|q| q.1).collect::<Vec<_>>()); f.range = true; (f, l.into_iter().map(|q| q.0).collect())
    }
}
impl Pierre {
    /// Pour un jeu qui avance toujours vers les z négatifs : les triangles du plus proche au plus lointain, par tranches d'un mètre, pour ne pas calculer ce qui sera caché. `coupes` : rangs que l'ordre ne doit pas franchir
    pub fn devant(&mut self, coupes: &[u32]) {
        let z = |i: u32| self.org[2] as f64 + self.place[i as usize * 4 + 2] as f64 * self.pas[2] as f64; let mut l: Vec<(i32, [u32; 3])> = self.tri.chunks(3).map(|t| (-(t.iter().map(|i| z(*i)).fold(f64::MIN, f64::max).floor() as i32), [t[0], t[1], t[2]])).collect();
        let mut b: Vec<usize> = coupes.iter().map(|c| *c as usize / 3).chain([0, l.len()]).collect(); b.sort(); for w in b.windows(2) { l[w[0]..w[1]].sort_by_key(|t| t.0); } self.tri = l.into_iter().flat_map(|t| t.1).collect();
    }
}
/// jamais moins que cette part
pub const PART: f64 = 0.35;
/// ce qui reste d'un feuillage à cette distance, quand il s'éclaircit à partir de `clair` : même calcul que `part` dans lieu.wgsl
pub fn part(d: f32, clair: f32) -> f32 { if clair <= 0. { 1. } else { (clair / d.max(0.01)).clamp(PART as f32, 1.) } }
/// pose les pierres et les feuillages
pub fn planter(s: &mut Scene, d: &Decor) {
    let Scene { d: q, bin, .. } = s; let atlas = q.toutes.len(); q.toutes.push(Texture { nom: "feuillage".into(), largeur: d.cote, hauteur: d.cote, format: "rgba8".into(), repete: false, mips: true, anisotropie: 1., donnees: poser(bin, "u8", &d.atlas), calcul: None });
    let at = |normalise, par_exemplaire, nombre, donnees| Attribut { n: 4, pas: 4, debut: 0, normalise, par_exemplaire, nombre, donnees }; let place = |o: [f32; 3], p: [f32; 3]| vec![o[0], o[1], o[2], p[0], p[1], p[2], 0., 0.];
    let h = d.heures.is_some();
    for p in &d.pierres { let n = p.place.len() / 4; let mut a = HashMap::from([("place".to_string(), at(false, false, n, poser(bin, "u16", bytemuck::cast_slice(&p.place)))), ("normal".into(), at(true, false, n, poser(bin, "i8", bytemuck::cast_slice(&p.normale)))), ("lumiere".into(), at(true, false, n, poser(bin, "u8", &p.lumiere)))]); if h { a.insert("jour".into(), at(true, false, n, poser(bin, "u8", &p.jour))); a.insert("uv".into(), Attribut { n: 2, pas: 2, ..at(true, false, n, poser(bin, "u16", bytemuck::cast_slice(&p.uv))) }); } let i = Indices { nombre: p.tri.len() as u32, donnees: poser(bin, "u32", bytemuck::cast_slice(&p.tri)) }; let mut r = place(p.org, p.pas); r.extend(lumieres(d)); objet(q, a, n as u32, Some(i), 1, matiere(if h { "batis" } else { "roche" }, r, None), if p.loin { 2. } else { 0. }, p.loin); }
    for (rang, p) in d.feuillages.iter().enumerate() { let melange; let p = if p.range { p } else { melange = p.melange(rang as u64); &melange }; let n = p.place.len() / 4; let mut a = HashMap::from([("place".to_string(), at(false, true, n, poser(bin, "u16", bytemuck::cast_slice(&p.place)))), ("normal".into(), at(true, true, n, poser(bin, "i8", bytemuck::cast_slice(&p.normale)))), ("lumiere".into(), at(true, true, n, poser(bin, "u8", &p.lumiere))), ("sorte".into(), at(false, true, n, poser(bin, "u8", &p.sorte)))]); let mut r = place(p.org, p.pas); r.extend(lumieres(d)); if h { a.insert("jour".into(), at(true, true, n, poser(bin, "u8", &p.jour))); } let mut m = matiere(if h { "plante" } else { "feuille" }, r, Some(atlas)); m.faces = "deux".into(); objet(q, a, 6, None, n as u32, m, if p.loin { 2.1 } else { 0.1 }, p.loin); }
}

/// ce qu'il faut pour ne pas dessiner ce que la caméra ne voit pas : l'objet, son centre, son rayon
#[derive(Clone, Copy, Debug)] pub struct Zone { pub objet: usize, pub centre: V, pub rayon: f64 }
/// les zones d'un décor posé par `planter` : `premier` est le nombre d'objets de la scène avant l'appel
pub fn zones(d: &Decor, premier: usize) -> Vec<Zone> { let f = |i: usize, o: [f32; 3], pas: [f32; 3], place: &[u16], plus: f64| { let (mut a, mut b) = ([u16::MAX; 3], [0u16; 3]); for q in place.chunks(4) { for k in 0..3 { a[k] = a[k].min(q[k]); b[k] = b[k].max(q[k]); } } let c = |v: [u16; 3]| V(o[0] as f64 + v[0] as f64 * pas[0] as f64, o[1] as f64 + v[1] as f64 * pas[1] as f64, o[2] as f64 + v[2] as f64 * pas[2] as f64); let (a, b) = (c(a), c(b)); Zone { objet: premier + i, centre: (a + b) * 0.5, rayon: (b - a).long() / 2. + plus } }; d.pierres.iter().map(|p| (p.org, p.pas, &p.place, 0.)).chain(d.feuillages.iter().map(|p| (p.org, p.pas, &p.place, 0.8))).enumerate().map(|(i, (o, p, l, plus))| f(i, o, p, l, plus)).collect() }
/// montre ou cache chaque zone selon la caméra de `e`, et celles qui sont plus loin que `loin`. À appeler après avoir placé la caméra
pub fn cacher(e: &mut Etat, l: &[Zone], loin: f64) { let v = &e.vue; let au = |k: usize, c: V| v[k] as f64 * c.0 + v[4 + k] as f64 * c.1 + v[8 + k] as f64 * c.2 + v[12 + k] as f64; let (px, py) = (e.projection[0] as f64, e.projection[5] as f64); let (nx, ny) = ((1. + px * px).sqrt(), (1. + py * py).sqrt());
    for q in l { let (x, y, z) = (au(0, q.centre), au(1, q.centre), -au(2, q.centre)); let r = q.rayon; e.loins[q.objet] = (z - r).max(0.) as f32; e.vus[q.objet] = z > -r && z < loin + r && (x.abs() * px - z) / nx < r && (y.abs() * py - z) / ny < r; } }
#[cfg(test)] mod essais_zones { use super::*;
    /// une zone cachée n'a aucun point à l'écran, une zone montrée sans raison coûte seulement un dessin
    #[test] fn rien_de_visible_n_est_cache() { let mut de = crate::horloge::De::nouveau(3); let s = Scene::monter(crate::scene::Scene::lire(VIDE).unwrap(), vec![], Programmes::default(), vec![]).unwrap(); let mut caches = 0; for _ in 0..4000 { let mut e = s.repos(); e.vus = vec![true]; e.loins = vec![0.]; let mut p = |k: f64| V(de.entre(-k, k), de.entre(0., 3.), de.entre(-k, k)); let (oeil, but) = (p(9.), p(5.)); (e.vue, e.projection) = crate::chantier::regarder(oeil, but, 40., [0.5, 1.8][(oeil.0 > 0.) as usize]); let z = Zone { objet: 0, centre: p(30.), rayon: 2. }; cacher(&mut e, &[z], 60.); if e.vus[0] { continue; } caches += 1; for _ in 0..60 { let q = z.centre + V(p(1.).0, p(1.).0, p(1.).0).unit() * 2.; let f = |m: &[f32; 16], k: usize, q: [f64; 3]| m[k] as f64 * q[0] + m[4 + k] as f64 * q[1] + m[8 + k] as f64 * q[2] + m[12 + k] as f64; let v = [0, 1, 2].map(|k| f(&e.vue, k, [q.0, q.1, q.2])); let w = -v[2]; if w > 0.5 && w < 60. { assert!((v[0] * e.projection[0] as f64).abs() > w || (v[1] * e.projection[5] as f64).abs() > w, "{z:?}"); } } } assert!(caches > 1000); }
    const VIDE: &str = r##"{"taille":[1,1],"miroir":null,"communs":{"haut":[0,0,0],"bas":[0,0,0],"sol":[0,0,0],"astre":[0,1,0],"trans":1,"brume":[0,0,0,1,2],"exposition":1,"envForce":1},"hemi":{"ciel":[0,0,0],"terre":[0,0,0]},"image":{"net":1,"vite":1,"fond":1,"flou":1,"eclat":1,"sat":1,"ombre":[0,0,0]},"soleils":[],"ombre":{"cote":1,"biais":0,"biaisNormale":0,"projection":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"vue":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"zone":[0,0,1,1]},"geometries":[],"matieres":[],"squelettes":[],"objets":[],"textures":[],"places":{"bruit":0,"env":0,"ombre":0}}"##;
}
