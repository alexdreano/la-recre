//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [jeu] [duel, ou coupe] [animal] [autre] [duo]
use bim::*; use vivant::*;
fn main() {
    let a: Vec<String> = std::env::args().skip(1).collect(); let mot = |i: usize| a.get(i).map(|s| s.as_str()).unwrap_or(""); let id = rang(mot(6)).unwrap_or(if mot(6) == "coupe" { 11 } else { 0 }); let qui = |n: &str| bete::NOMS.iter().position(|x| *x == n);
    photographier("bim", "complet", |f, aspect, _| { let lieu = std::fs::read(format!("{}/../../../games/bim/rust/{}-complet.bin", env!("CARGO_MANIFEST_DIR"), LIEUX[id])).expect("lieu absent"); let mut p = ouvrir(&[f, &lieu].concat(), 7, false, aspect).unwrap(); p.equipe([qui(mot(7)), qui(mot(8))]); if id == 11 { p.coupe(0); } else { p.ouvrir(id, Some(7)); } if mot(9) == "duo" { p.marges = Marges { duo: true, haut: 0.13, bas: 0.17, dx: 0., zoom: 1. }; } p });
}
