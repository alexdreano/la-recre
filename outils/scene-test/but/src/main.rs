//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [jeu]     LIEU=plage GARDIEN=girafe MODE=coupe, garde, trophee ou un numéro de défi
use but::{defis::LIEUX, gardiens::NOMS, *}; use vivant::*;
fn main() {
    let v = |n: &str| std::env::var(n).unwrap_or_default(); let lieu = LIEUX.iter().position(|l| *l == v("LIEU")).unwrap_or(0); let g = NOMS.iter().position(|l| *l == v("GARDIEN")); let mode = v("MODE");
    photographier("but", "complet", |f, a, joue| {
        let mut f = f.to_vec(); f.extend(std::fs::read(format!("{}/../../../games/but/rust/{}-complet.bin", env!("CARGO_MANIFEST_DIR"), LIEUX[lieu])).expect("terrain absent")); let mut j = ouvrir(&f, 7, false, a).unwrap(); j.accueil(g); j.fenetre(840. * a, 840.);
        if joue { j.vite = true; let n = mode.parse::<i32>().unwrap_or(-1); j.forcer(lieu as i32, g.map_or(-1, |g| g as i32), n); if n >= 0 { j.defis(); } else { j.coupe(false); j.passer(); if mode == "garde" { j.leur_tour(); } } } j
    });
}
