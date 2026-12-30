//! Les petites formes du jeu (nénuphars, bêtes, fleurs, lanternes, grenouille) : comment elles s'écrivent dans son fichier, et comment on en pose beaucoup d'un seul dessin.
use scene_paf::{decor::{matiere, objet, poser}, geo::*, scene::*}; use std::collections::HashMap;
/// une forme prête : place, normale, couleur et `quoi` (matière + part de brillance), puis pour la grenouille ses os
#[derive(Default, Clone)] pub struct Piece { pub nom: String, pub p: Vec<[f32; 3]>, pub n: Vec<[f32; 3]>, pub c: Vec<[f32; 4]>, pub os: Vec<[f32; 4]>, pub t: Vec<u32> }
const MARQUE: &[u8; 4] = b"FOR1";
/// chaque colonne à part, chaque nombre remplacé par son écart au précédent : se comprime bien mieux
fn colonnes(l: &[Vec<i32>], o: &mut Vec<u8>) { for c in l { let mut a = 0; let e: Vec<u32> = c.iter().map(|v| { let d = v - a; a = *v; ((d << 1) ^ (d >> 31)) as u32 }).collect(); for k in 0..3 { o.extend(e.iter().map(|x| (x >> (8 * k)) as u8)); } } }
fn colonne(o: &[u8], a: &mut usize, n: usize) -> Option<Vec<i32>> { let s = o.get(*a..*a + n * 3)?; *a += n * 3; let mut q = 0i32; Some((0..n).map(|i| { let v = s[i] as u32 | (s[n + i] as u32) << 8 | (s[2 * n + i] as u32) << 16; q += (v >> 1) as i32 ^ -((v & 1) as i32); q }).collect()) }
/// pas de rangement : place au dixième de millimètre, normale et couleur au centième ou presque
const PAS: [f32; 4] = [1e4, 127., 1000., 1000.];
pub fn ecrire(l: &[Piece]) -> Vec<u8> {
    let mut o = vec![]; let mut tete = vec![]; for q in l { tete.push(serde_json::json!([q.nom, q.p.len(), q.t.len(), !q.os.is_empty()])); let c = |k: usize, pas: f32, v: &dyn Fn(usize, usize) -> f32| -> Vec<Vec<i32>> { (0..k).map(|j| (0..q.p.len()).map(|i| (v(i, j) * pas).round() as i32).collect()).collect() }; colonnes(&c(3, PAS[0], &|i, j| q.p[i][j]), &mut o); colonnes(&c(3, PAS[1], &|i, j| q.n[i][j]), &mut o); colonnes(&c(4, PAS[2], &|i, j| q.c[i][j]), &mut o); if !q.os.is_empty() { colonnes(&c(4, PAS[3], &|i, j| q.os[i][j]), &mut o); } colonnes(&[q.t.iter().map(|v| *v as i32).collect()], &mut o); }
    let j = serde_json::to_vec(&tete).unwrap(); let z = miniz_oxide::deflate::compress_to_vec(&o, 10); let mut v = MARQUE.to_vec(); for n in [j.len(), z.len()] { v.extend((n as u32).to_le_bytes()); } v.extend(j); v.extend(z); v
}
pub fn lire(o: &[u8]) -> Result<Vec<Piece>, String> {
    let non = "formes coupées"; if o.get(..4) != Some(MARQUE) { return Err("formes absentes".into()); } let n = |i: usize| o.get(i..i + 4).map(|b| u32::from_le_bytes(b.try_into().unwrap()) as usize).ok_or(non); let (a, b) = (n(4)?, n(8)?); let tete: Vec<(String, usize, usize, bool)> = serde_json::from_slice(o.get(12..12 + a).ok_or(non)?).map_err(|e| e.to_string())?; let v = miniz_oxide::inflate::decompress_to_vec(o.get(12 + a..12 + a + b).ok_or(non)?).map_err(|e| format!("formes abîmées : {e:?}"))?; let mut k = 0;
    tete.into_iter().map(|(nom, n, t, os)| { let mut bloc = |m: usize, pas: f32| -> Option<Vec<[f32; 4]>> { let mut r = vec![[0f32; 4]; n]; for j in 0..m { for (i, x) in colonne(&v, &mut k, n)?.into_iter().enumerate() { r[i][j] = x as f32 / pas; } } Some(r) }; let court = |l: Vec<[f32; 4]>| l.into_iter().map(|v| [v[0], v[1], v[2]]).collect(); let p = court(bloc(3, PAS[0]).ok_or(non)?); let q = court(bloc(3, PAS[1]).ok_or(non)?); let c = bloc(4, PAS[2]).ok_or(non)?; let os = if os { bloc(4, PAS[3]).ok_or(non)? } else { vec![] }; let t = colonne(&v, &mut k, t).ok_or(non)?.into_iter().map(|v| v as u32).collect(); Ok(Piece { nom, p, n: q, c, os, t }) }).collect()
}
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
/// la grenouille : une seule forme, ses os dans le squelette `k` ; matière « grenouille »
pub fn articulee(s: &mut Scene, q: &Piece) -> (usize, usize) { let (mut a, i) = points(s, q); a.insert("lien".into(), attribut(s, 4, &plat(&q.os), false)); s.d.squelettes.push(Squelette { articulations: 64 }); let k = s.d.squelettes.len() - 1; let mut m = matiere("grenouille", vec![], None); m.faces = "deux".into(); let o = objet(&mut s.d, a, q.p.len() as u32, Some(i), 1, m, 0., true); s.d.objets[o].squelette = Some(k); s.d.objets[o].jette = true; (o, k) }
