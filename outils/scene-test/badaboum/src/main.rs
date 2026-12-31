//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [jeu]
use badaboum::*; use vivant::*;
fn main() { photographier("badaboum", "complet", |f, a, joue| { let mut p = ouvrir(f, 7, false, a).unwrap(); if joue { p.record(5.); p.commencer(); p.robot(0.1); } p }); }
