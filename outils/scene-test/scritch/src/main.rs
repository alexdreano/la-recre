//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [jeu]. `OEUVRE=3` : une démo ; `SUPPORT=4` : un support, où un robot dessine
use scritch::{robot::Robot, *}; use vivant::*;
fn main() {
    let n = |k: &str| std::env::var(k).ok().and_then(|v| v.parse::<usize>().ok()); photographier("scritch", if n("LEGER").is_some() { "leger" } else { "complet" }, |f, a, joue| { let mut p = ouvrir(f, 7, n("LEGER").is_some(), a).unwrap(); let va = |p: &mut Partie, s: f64| for _ in 0..(s * 60.) as usize { p.avancer(1. / 60., 0, a); };
        if let Some(i) = n("OEUVRE") { va(&mut p, 1.5); p.montrer(i); } else if joue { va(&mut p, 1.5); p.commencer(n("SUPPORT").unwrap_or(0)); va(&mut p, 1.5); p.robot = Some(Robot::nouveau(n("GRAINE").unwrap_or(3) as u64, 0.95)); } p });
}
