//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [jeu]
use pop::*; use vivant::*;
fn main() { photographier("pop", "complet", |f, _, joue| { let mut p = ouvrir(f, 7).unwrap(); if joue { p.commencer(); p.robot(0.8, 1.); } p }); }
