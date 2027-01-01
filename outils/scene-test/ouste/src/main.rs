//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [étape, de 0 à 49]. Sans étape, l'accueil
use ouste::*; use vivant::*;
fn main() {
    let k: Option<usize> = std::env::args().nth(6).and_then(|v| v.parse().ok()); let c = k.map_or(0, |k| (k / tables::N).min(4));
    photographier("ouste", "complet", |f, a, _| { let l = std::fs::read(format!("{}/../../../games/ouste/rust/{}-complet.bin", env!("CARGO_MANIFEST_DIR"), lieux::nom(c))).expect("relevé du pays absent"); let mut j = ouvrir(&[f, &l].concat(), 7, false, a).unwrap(); if let Some(k) = k { j.f(|t| t.auto = Some(0.7)); let p = j.f(|t| t.toute_prete(c, k % tables::N, 1)); j.lancer(p, None); } j });
}
