//! Un animal sculpté : sa peau, ses os, ses volumes de choc. Lit `betes.bin`, écrit par `modeles/`, et range chaque animal dans la scène.
use super::squelette::*;
use crate::{geo::*, scene::*};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// le poil le plus long, en mètres
pub const POIL_MAX: f64 = 0.08;
/// couches de fourrure possibles ; chaque joueur en montre plus ou moins
pub const COUCHES: u32 = 18;
#[derive(Clone, Copy)] pub struct Sommet { pub place: [f32; 3], pub normale: [f32; 3], pub couleur: [u8; 4], pub poil: [u8; 4], pub genre: [u8; 4], pub bord: f32, pub os: [u8; 4], pub poids: [u8; 4] }
#[derive(Clone)] pub struct Modele { pub nom: String, pub gabarit: Gabarit, pub volumes: Vec<Volume>, pub bouche: [f32; 8], pub yeux: [f32; 4], pub sommets: Vec<Sommet>, /// triangles sans poils, puis ceux qui en ont
    pub lisses: Vec<[u32; 3]>, pub poilus: Vec<[u32; 3]> }
#[derive(Serialize, Deserialize)] struct Tete { nom: String, gabarit: Gabarit, volumes: Vec<Volume>, bouche: [f32; 8], yeux: [f32; 4], sommets: usize, lisses: usize, poilus: usize }

const PAS_PLACE: f32 = 1. / 4096.;
impl Modele {
    pub fn nouveau(nom: &str, gabarit: Gabarit) -> Modele { Modele { nom: nom.into(), gabarit, volumes: vec![], bouche: [0.; 8], yeux: [0.; 4], sommets: vec![], lisses: vec![], poilus: vec![] } }
    /// des octets faciles à comprimer : colonne par colonne, chaque valeur moins la précédente
    pub fn ecrire(&self) -> Vec<u8> {
        let t = serde_json::to_vec(&Tete { nom: self.nom.clone(), gabarit: self.gabarit.clone(), volumes: self.volumes.clone(), bouche: self.bouche, yeux: self.yeux, sommets: self.sommets.len(), lisses: self.lisses.len(), poilus: self.poilus.len() }).unwrap();
        let mut o = (t.len() as u32).to_le_bytes().to_vec(); o.extend(t);
        let mut mot = |f: &dyn Fn(&Sommet) -> i32| { let mut a = 0i32; let l: Vec<u16> = self.sommets.iter().map(|s| { let v = f(s); let d = v - a; a = v; (d << 1 ^ d >> 31) as u16 }).collect(); o.extend(l.iter().map(|v| *v as u8)); o.extend(l.iter().map(|v| (*v >> 8) as u8)); };
        for k in 0..3 { mot(&|s| (s.place[k] / PAS_PLACE).round() as i32); } mot(&|s| (s.bord / PAS_PLACE).round() as i32);
        let mut octet = |f: &dyn Fn(&Sommet) -> u8| { let mut a = 0u8; o.extend(self.sommets.iter().map(|s| { let v = f(s); let d = v.wrapping_sub(a); a = v; d }).collect::<Vec<_>>()); };
        for k in 0..4 { octet(&|s| s.couleur[k]); octet(&|s| s.poil[k]); octet(&|s| s.genre[k]); octet(&|s| s.os[k]); octet(&|s| s.poids[k]); }
        let mut a = 0i32; let l: Vec<u32> = self.lisses.iter().chain(&self.poilus).flatten().map(|v| { let d = *v as i32 - a; a = *v as i32; (d << 1 ^ d >> 31) as u32 }).collect(); for k in 0..3 { o.extend(l.iter().map(|v| (*v >> (8 * k)) as u8)); }
        o
    }
    pub fn lire(o: &[u8]) -> Result<Modele, String> {
        let court = || "modèle coupé".to_string(); let n = u32::from_le_bytes(o.get(..4).ok_or_else(court)?.try_into().unwrap()) as usize; let t: Tete = serde_json::from_slice(o.get(4..4 + n).ok_or_else(court)?).map_err(|e| format!("modèle : {e}"))?; let (ns, ni) = (t.sommets, (t.lisses + t.poilus) * 3);
        let o = &o[4 + n..]; if o.len() != ns * (8 + 20) + ni * 3 { return Err(court()); } let mut a = 0; let mut colonne = |l: usize| { let v = &o[a..a + l]; a += l; v }; let sens = |z: u32| (z >> 1) as i32 ^ -((z & 1) as i32);
        let mut s = vec![Sommet { place: [0.; 3], normale: [0.; 3], couleur: [0; 4], poil: [0; 4], genre: [0; 4], bord: 0., os: [0; 4], poids: [0; 4] }; ns];
        for k in 0..4 { let (b, h) = (colonne(ns), colonne(ns)); let mut v = 0i32; for i in 0..ns { v += sens(b[i] as u32 | (h[i] as u32) << 8); let x = v as f32 * PAS_PLACE; if k < 3 { s[i].place[k] = x; } else { s[i].bord = x; } } }
        let mut octets = |vers: &mut dyn FnMut(&mut Sommet, u8)| { let c = colonne(ns); let mut v = 0u8; for i in 0..ns { v = v.wrapping_add(c[i]); vers(&mut s[i], v); } };
        for k in 0..4 { octets(&mut |s, v| s.couleur[k] = v); octets(&mut |s, v| s.poil[k] = v); octets(&mut |s, v| s.genre[k] = v); octets(&mut |s, v| s.os[k] = v); octets(&mut |s, v| s.poids[k] = v); }
        let c = [colonne(ni), colonne(ni), colonne(ni)]; let mut v = 0i32; let l: Vec<u32> = (0..ni).map(|i| { v += sens(c[0][i] as u32 | (c[1][i] as u32) << 8 | (c[2][i] as u32) << 16); v as u32 }).collect(); if l.iter().any(|i| *i as usize >= ns) { return Err("modèle abîmé".into()); }
        let mut q = l.chunks_exact(3).map(|t| [t[0], t[1], t[2]]); let lisses: Vec<[u32; 3]> = q.by_ref().take(t.lisses).collect(); let poilus: Vec<[u32; 3]> = q.collect();
        // les normales ne voyagent pas : on les retrouve sur les triangles
        for f in lisses.iter().chain(&poilus) { let [a, b, c] = f.map(|i| { let p = s[i as usize].place; V(p[0] as f64, p[1] as f64, p[2] as f64) }); let n = (b - a).croix(c - a); for i in f { let v = &mut s[*i as usize].normale; v[0] += n.0 as f32; v[1] += n.1 as f32; v[2] += n.2 as f32; } } for x in &mut s { let v = V(x.normale[0] as f64, x.normale[1] as f64, x.normale[2] as f64).unit(); x.normale = [v.0 as f32, v.1 as f32, v.2 as f32]; }
        Ok(Modele { nom: t.nom, gabarit: t.gabarit, volumes: t.volumes, bouche: t.bouche, yeux: t.yeux, sommets: s, lisses, poilus })
    }
}
/// plusieurs modèles dans un fichier : « BET1 », puis chacun, longueur ouverte, longueur comprimée, octets
pub fn emballer(l: &[Modele]) -> Vec<u8> { let mut o = b"BET1".to_vec(); for m in l { let b = m.ecrire(); let z = miniz_oxide::deflate::compress_to_vec(&b, 9); o.extend((z.len() as u32).to_le_bytes()); o.extend(z); } o }
pub fn deballer(o: &[u8]) -> Result<Vec<Modele>, String> {
    if o.get(..4) != Some(b"BET1") { return Err("ce ne sont pas des animaux".into()); } let mut a = 4; let mut l = vec![];
    while a + 4 <= o.len() { let n = u32::from_le_bytes(o[a..a + 4].try_into().unwrap()) as usize; a += 4; let z = o.get(a..a + n).ok_or("fichier coupé")?; a += n; l.push(Modele::lire(&miniz_oxide::inflate::decompress_to_vec(z).map_err(|e| format!("animal abîmé : {e:?}"))?)?); } Ok(l)
}

/// un animal rangé dans la scène : ses deux dessins, son squelette, et de quoi l'animer
#[derive(Clone)] pub struct Bete { pub nom: String, pub peau: usize, pub poils: usize, pub squelette: usize, pub gabarit: Gabarit, pub volumes: Vec<Volume>, /// du repos à l'origine, os par os
    pub defaire: Vec<Rep>, pub repos: Vec<Rep> }

pub fn ranger(s: &mut Scene, m: &Modele) -> Bete {
    let mut poser = |genre: &str, o: &[u8]| { while s.bin.len() % 4 != 0 { s.bin.push(0); } let octets = s.bin.len(); s.bin.extend_from_slice(o); Donnees { octets, taille: o.len(), genre: genre.into() } };
    let n = m.sommets.len(); let mut attributs = HashMap::new(); let mut attribut = |nom: &str, n_: usize, nombre: usize, normalise: bool, par_exemplaire: bool, donnees: Donnees| { attributs.insert(nom.to_string(), Attribut { n: n_, pas: n_, debut: 0, normalise, par_exemplaire, nombre, donnees }); };
    let f = |v: Vec<f32>| -> Vec<u8> { bytemuck::cast_slice(&v).to_vec() };
    attribut("position", 3, n, false, false, poser("f32", &f(m.sommets.iter().flat_map(|s| s.place).collect()))); attribut("normal", 3, n, false, false, poser("f32", &f(m.sommets.iter().flat_map(|s| s.normale).collect())));
    let mut quatre = |nom: &str, normalise: bool, g: &dyn Fn(&Sommet) -> [u8; 4]| attribut(nom, 4, n, normalise, false, poser("u8", &m.sommets.iter().flat_map(g).collect::<Vec<_>>()));
    quatre("color", true, &|s| s.couleur); quatre("poil", true, &|s| s.poil); // huit suites par sommet au plus : le bord du tissu voyage avec le genre
    quatre("genre", false, &|s| [s.genre[0], ((s.bord / 0.1 + 0.5).clamp(0., 1.) * 255.).round() as u8, 0, 0]); quatre("os", false, &|s| s.os); quatre("poids", true, &|s| s.poids);
    let peau = attributs.clone(); let mut poils = attributs; poils.insert("couche".into(), Attribut { n: 1, pas: 1, debut: 0, normalise: false, par_exemplaire: true, nombre: COUCHES as usize, donnees: poser("f32", &f((0..COUCHES).rev().map(|i| i as f32).collect())) });
    let tri = |l: Vec<u32>| -> Vec<u8> { bytemuck::cast_slice(&l).to_vec() }; let mut indices = |l: Vec<u32>| Indices { nombre: l.len() as u32, donnees: poser("u32", &tri(l)) }; let (ip, il) = (indices(m.lisses.iter().chain(&m.poilus).flatten().copied().collect()), indices(m.poilus.iter().flatten().copied().collect()));
    let d = &mut s.d; let squelette = d.squelettes.len(); d.squelettes.push(Squelette { articulations: 64 }); let mut dessins = [0; 2]; let t = m.gabarit.tete;
    for (k, (attributs, i, exemplaires)) in [(peau, ip, 1), (poils, il, COUCHES)].into_iter().enumerate() {
        let geometrie = d.geometries.len(); let nombre = i.nombre; d.geometries.push(Geometrie { attributs, sommets: n as u32, indices: Some(i), exemplaires });
        let mut reglages = vec![t[0] as f32, t[1] as f32, t[2] as f32, 0.]; reglages.extend(m.bouche); reglages.extend(m.yeux); let matiere = d.matieres.len();
        d.matieres.push(Matiere { nom: ["peau", "pelage"][k].into(), base: "bete".into(), couleur: [1.; 3], opacite: 1., rugosite: 0.8, metal: 0., env: 0.85, lueur: [0.; 3], vernis: 0., vernis_rugosite: 0., seuil: 0., taille: 0., faces: "devant".into(), transparente: false, en_deux_fois: false, additive: false, profondeur: true, teste: true, couverture: k == 1, brume: true, sommets_colores: true, lisere: false, ombre_cuite: false, decale: 0., carte: None, carte2: None, repetition: [1.; 2], reglages, uniformes: vec![] });
        dessins[k] = d.objets.len(); d.objets.push(Objet { absent: false, genre: "maillage".into(), geometrie, parts: vec![Part { debut: 0, nombre, matiere }], ordre: k as f32 * 0.5, miroir: false, jette: k == 0, recoit: true, squelette: Some(squelette), matrice: None, teinte: false });
    }
    let repos = m.gabarit.repos(); Bete { nom: m.nom.clone(), peau: dessins[0], poils: dessins[1], squelette, gabarit: m.gabarit.clone(), volumes: m.volumes.clone(), defaire: repos.iter().map(|r| r.inv()).collect(), repos }
}
/// ce que dit le visage. Paupières : 0 ouvertes, 1 fermées
#[derive(Clone, Copy, Debug)] pub struct Visage { pub paupieres: [f64; 2], /// penchées vers le nez (colère), vers le dehors (tristesse)
    pub penche: f64, /// joues qui remontent sous l'œil
    pub plisse: f64, pub regard: [f64; 2], pub pupille: f64, pub bouche: f64, pub sourire: f64, pub large: f64, /// yeux fermés de joie : l'arc est tourné vers le haut
    pub rire: f64 }
impl Default for Visage { fn default() -> Self { Visage { paupieres: [0.; 2], penche: 0., plisse: 0., regard: [0.; 2], pupille: 1., bouche: 0., sourire: 0.5, large: 1., rire: 0. } } }
impl Bete {
    /// les matrices envoyées à la carte graphique : pose de chaque os, puis visage, mouvement de l'air dans les poils et nombre de couches
    pub fn matrices(&self, pose: &[Rep], f: &Visage, souffle: V, couches: u32) -> Vec<f32> {
        let mut o: Vec<f32> = Vec::with_capacity(64 * 16); for (p, d) in pose.iter().zip(&self.defaire) { o.extend((*p * *d).m4()); } o.resize(VISAGE * 16, 0.);
        o.extend([f.paupieres[0], f.paupieres[1], f.penche, f.plisse, f.regard[0], f.regard[1], f.pupille, f.rire, f.bouche, f.sourire, f.large, couches as f64, souffle.0, souffle.1, souffle.2, 0.].map(|v| v as f32)); o.extend([0.; 16]); o
    }
}
