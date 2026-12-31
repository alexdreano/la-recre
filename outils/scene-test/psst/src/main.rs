//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [énigme]
use psst::*; use vivant::*;
fn main() {
    photographier("psst", "complet", |f, a, joue| {
        let mut j = ouvrir(f, 7, false, a).unwrap(); if joue { let nom = std::env::args().nth(6).unwrap(); if let Some(i) = regles::NOMS.iter().position(|n| *n == nom) { j.presse = true; j.commencer(true); j.charger(i, None); if let Ok(c) = std::env::var("ROBOT") { j.robot(c.parse().unwrap()); } } else if let Some(n) = nom.strip_prefix("coffre").and_then(|n| n.parse().ok()) { j.montrer_coffre(n, true); } } j
    });
}
