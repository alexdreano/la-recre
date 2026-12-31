//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [jeu]. NUIT=3 et GRAINE=7 choisissent la maison
use chut::*; use vivant::*;
fn main() { let n = |c: &str, d: i64| std::env::var(c).ok().and_then(|v| v.parse().ok()).unwrap_or(d); photographier("chut", "complet", |f, a, joue| { let mut j = ouvrir(f, 7, false, a).unwrap(); if joue { j.commencer(n("NUIT", 1) as usize, Some(n("GRAINE", 1))); j.auto = true; } j }); }
