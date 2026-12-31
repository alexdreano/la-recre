//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [jeu]
//! MONDE=0 à 3 ouvre un monde ; CADENCE : boules du robot par seconde (6).
use splatch::*; use vivant::*;
fn main() { let v = |n: &str, d: f64| std::env::var(n).ok().and_then(|v| v.parse().ok()).unwrap_or(d); photographier("splatch", if std::env::var("LEGER").is_ok() { "leger" } else { "complet" }, |f, a, joue| { let mut p = ouvrir(f, 7, false).unwrap(); if joue { p.commencer(); } let i = v("MONDE", 0.) as usize; if i > 0 { p.charger(i); } p.sim(v("SIM", 0.), v("CADENCE", 6.), a); p.souvenir = std::env::var("SOUVENIR").is_ok(); p }); }
