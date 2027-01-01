//! Photographie le jeu sans navigateur : [MORCEAU=lune] [ANIMAL=chat] cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [jeu]
use tralala::*; use vivant::*;
fn main() { let v = |n: &str| std::env::var(n).unwrap_or_default(); photographier("tralala", if v("LEGER").is_empty() { "complet" } else { "leger" }, |f, a, joue| { let mut p = ouvrir(f, 7, !v("LEGER").is_empty(), a).unwrap(); p.accueillir(&v("MORCEAU"), "", &v("ANIMAL"), ""); if joue { p.commencer(); p.robot = 0.95; } p }); }
