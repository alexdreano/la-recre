//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [jeu]
//! `GESTE=garnit,0.8` devant : joue jusqu'à ce geste, 0,8 seconde après son début (noms : ceux de `jeu.dbg.aller`).
use miam::*; use vivant::*;
fn main() {
    photographier("miam", "complet", |f, a, joue| { let mut j = ouvrir(f, 7, false, a).unwrap(); if joue { j.commencer(); j.auto = true; }
        if let Ok(g) = std::env::var("GESTE") { let (nom, t) = g.split_once(',').unwrap_or((&g, "0")); let t: f64 = t.parse().unwrap(); let k = ["pate", "sauce", "roule", "saute", "garnit", "secoue", "creme", "four", "coupe", "sert"].iter().position(|x| *x == nom).expect("geste inconnu") as f64; let mut n = 0; while n < 18000 && !(j.tableau()[23] == k && j.tableau()[25] > t) { j.avancer(1. / 60., 0, a); j.photos(); n += 1; } } j });
}
