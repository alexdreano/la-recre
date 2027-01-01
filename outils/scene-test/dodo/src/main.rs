//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [jeu]
//! `ETAPE=savon SOIR=3 BEBES=0,7` choisit le moment, le soir et les bébés.
use dodo::*; use vivant::*;
fn main() { let lu = |n: &str| std::env::var(n).unwrap_or_default(); photographier("dodo", "complet", |f, a, joue| { let mut j = ouvrir(f, 7, false, a).unwrap(); if joue { let l: Vec<usize> = lu("BEBES").split(',').filter_map(|x| x.parse().ok()).collect(); j.soir(lu("SOIR").parse().unwrap_or(1), 7., &l); match lu("ETAPE").as_str() { "" => {} "fin" => { j.etape("caresse"); j.finir_vite(); } e => { j.etape(e); } } j.robot(true); } j }); }
