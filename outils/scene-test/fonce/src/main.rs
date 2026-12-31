//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [jeu]
//! LIEU=0 à 4, ANIMAL=0 à 4, DE=mètres : ce qu'on veut voir ; VOL ou MELON=mètres ; SEUL=1 : sans robot
use fonce::*; use vivant::*;
fn main() { let n = |k: &str| std::env::var(k).ok().and_then(|v| v.parse::<f64>().ok()); photographier("fonce", "complet", |f, a, joue| { let mut p = ouvrir(f, 7, false, a).unwrap(); let (l, q) = (n("LIEU").unwrap_or(0.) as usize, n("ANIMAL").map(|q| q as usize)); p.installer(0., l, q, ""); if joue { p.aller(n("DE").unwrap_or(0.), l, 7); p.auto = n("SEUL").is_none(); if let Some(v) = n("VOL") { (p.j.vol, p.j.vol_d) = (v, v); } if let Some(v) = n("MELON") { (p.j.melon, p.j.melon_d) = (v, v); } } p }); }
