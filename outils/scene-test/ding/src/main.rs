//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [jeu]
use ding::*; use vivant::*;
fn main() { photographier("ding", "complet", |f, a, joue| { let mut p = ouvrir(f, 7, false, a).unwrap(); if joue { p.commencer(); p.robot(1.); } p }); }
