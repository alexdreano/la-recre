//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [jeu]
use gloups::*; use vivant::*;
fn main() { photographier("gloups", "complet", |f, a, joue| { let mut j = ouvrir(f, 7, false, a).unwrap(); if joue { j.commencer(); j.auto = true; } j }); }
