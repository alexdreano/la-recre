//! Les animaux de Paf, sculptés par le code. Chaque espèce est un fichier de mesures et de formes ; ici, ce qu'elles partagent : peau, os, poils, écriture du fichier `betes.bin`.
//!   dans moteur/ : cargo run --release -- sculpter [espèce]      écrit moteur/jeu/betes.bin
pub mod champ;
pub mod maillage;
pub mod corps;
pub mod decor;
pub mod renard;
pub mod especes;
pub mod tenues;
use crate::{geo::*, betes::{bete::*, squelette::*}};
use champ::*; use maillage::*; pub use tenues::*;

/// ce qu'est la peau en un point
#[derive(Clone, Copy)]
pub struct Peau { pub couleur: [f64; 3], /// longueur du poil, en mètres
    pub poil: f64, /// vers où il est couché, au repos
    pub peigne: V, pub genre: Genre, /// distance au bord du tissu : positive sur le tissu
    pub bord: f64 }
#[derive(Clone, Copy, PartialEq, Debug)] #[repr(u8)] pub enum Genre { Poil = 0, Tissu = 1, Truffe = 2, Oreille = 3, Eponge = 4, Oeil = 5, Bouche = 6, /// tissu à sa propre couleur : écharpe, sac, chaussures
    Etoffe = 7 }

/// une couleur « #rrggbb » dans le calcul de la lumière
pub fn hexa(h: &str) -> [f64; 3] { [1, 3, 5].map(|i| { let v = u8::from_str_radix(&h[i..i + 2], 16).unwrap() as f64 / 255.; if v < 0.04045 { v / 12.92 } else { ((v + 0.055) / 1.055).powf(2.4) } }) }
pub fn melc(a: [f64; 3], b: [f64; 3], t: f64) -> [f64; 3] { [mel(a[0], b[0], t), mel(a[1], b[1], t), mel(a[2], b[2], t)] }

/// un filet de triangles habillé, prêt à être écrit
pub struct Morceau<'a> { pub filet: Filet, pub bouts: Vec<&'a Bout>, pub peindre: Box<dyn Fn(V, V) -> Peau + Sync + 'a>, /// distance à tout le corps, pour les creux sombres
    pub creux: Option<&'a (dyn Fn(V) -> f64 + Sync)>, /// largeur du passage d'un os à l'autre
    pub souplesse: f64 }

pub fn habiller(m: Morceau, vers: &mut Modele) {
    let f = &m.filet; let debut = vers.sommets.len() as u32;
    // chaque point suit les os dont les formes sont les plus proches
    let mut os: Vec<usize> = m.bouts.iter().map(|b| b.os).collect(); os.sort(); os.dedup();
    let mut poids: Vec<Vec<f64>> = f.p.iter().map(|p| { let mut d = vec![1e9f64; os.len()]; for b in &m.bouts { let k = os.iter().position(|o| *o == b.os).unwrap(); d[k] = d[k].min((b.d)(*p)); } let pres = d.iter().fold(1e9f64, |a, b| a.min(*b)); let w: Vec<f64> = d.iter().map(|d| libm::exp(-(d - pres) / m.souplesse)).collect(); let s: f64 = w.iter().sum(); w.iter().map(|w| w / s).collect() }).collect();
    lisser(&f.t, &mut poids, 3);
    let octet = |v: f64| (b01(v) * 255.).round() as u8; let signe = |v: f64| octet(v * 0.5 + 0.5);
    for (i, p) in f.p.iter().enumerate() {
        let n = f.n[i]; let q = (m.peindre)(*p, n);
        let mut l: Vec<(usize, f64)> = os.iter().copied().zip(poids[i].iter().copied()).collect(); l.sort_by(|a, b| b.1.total_cmp(&a.1)); l.truncate(4); while l.len() < 4 { l.push((0, 0.)); }
        let s: f64 = l.iter().map(|l| l.1).sum(); let mut w: [u8; 4] = std::array::from_fn(|k| octet(l[k].1 / s)); let reste = 255 - w[1..].iter().map(|v| *v as i32).sum::<i32>(); w[0] = reste.clamp(0, 255) as u8;
        let creux = m.creux.map_or(1., |f| { let mut c = 0.; for (h, k) in [(0.02, 0.4), (0.05, 0.35), (0.11, 0.25)] { c += k * b01(1. - f(*p + n * h) / h); } 1. - c });
        let peigne = q.peigne.le_long(n).au_plus(1.);
        vers.sommets.push(Sommet {
            place: [p.0 as f32, p.1 as f32, p.2 as f32], normale: [n.0 as f32, n.1 as f32, n.2 as f32], couleur: [octet(q.couleur[0].sqrt()), octet(q.couleur[1].sqrt()), octet(q.couleur[2].sqrt()), octet(creux)],
            poil: [signe(peigne.0), signe(peigne.1), signe(peigne.2), octet(q.poil / POIL_MAX)], genre: [q.genre as u8, 0, 0, 0], bord: q.bord as f32, os: std::array::from_fn(|k| l[k].0 as u8), poids: w });
    }
    let base = |t: &[u32; 3]| t.map(|i| i + debut); let poilu = |t: &[u32; 3]| t.iter().any(|i| vers.sommets[(i + debut) as usize].poil[3] > 2);
    let (a, b): (Vec<_>, Vec<_>) = f.t.iter().partition(|t| poilu(t)); vers.poilus.extend(a.into_iter().map(base)); vers.lisses.extend(b.into_iter().map(base));
}

/// sculpte une espèce
pub fn sculpter(nom: &str) -> Option<Modele> { sculpter_en(nom, &Tenue::sport()) }
pub fn sculpter_en(nom: &str, tenue: &Tenue) -> Option<Modele> { match nom { "renard" => Some(renard::modele(tenue)), _ => especes::modele(nom, tenue) } }
pub const SCULPTEES: [&str; 9] = ["renard", "lapin", "tamia", "panda", "raton", "neige", "koala", "roux", "cochon"];
