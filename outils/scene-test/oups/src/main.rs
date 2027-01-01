//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [jeu]
//! LIEU=1 METRES=200 choisissent le bateau, à 200 m du départ ; SERVEUR=3 l'animal.
use oups::*; use vivant::*;
fn main() { let n = |v: &str| std::env::var(v).ok().and_then(|v| v.parse::<f64>().ok()); let f = if n("LEGER").is_some() { "leger" } else { "complet" }; photographier("oups", f, |o, a, joue| { let mut j = ouvrir(o, 7, f == "leger", a).unwrap(); if joue { j.lieu(n("LIEU").unwrap_or(0.) as usize, n("METRES").unwrap_or(0.)); j.robot(n("ADRESSE").unwrap_or(1.)); } if let Some(s) = n("SERVEUR") { j.habiller(Some(s as usize)); } j }); }
