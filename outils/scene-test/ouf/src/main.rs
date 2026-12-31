//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [situation] [rang du secours]
use ouf::{regles::SECOURS, *}; use vivant::*;
fn main() { photographier("ouf", "complet", |f, a, joue| { let mut j = ouvrir(f, 7, false, a).unwrap(); if joue { let l: Vec<String> = std::env::args().collect(); j.auto = Some(0.8); match SECOURS.iter().position(|s| Some(s.nom) == l.get(6).map(|s| s.as_str())) { Some(i) => j.secours(i, l.get(7).and_then(|n| n.parse().ok()).unwrap_or(0)), None => j.commencer(None) } } j }); }
