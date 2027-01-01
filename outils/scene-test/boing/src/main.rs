//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [jeu]
//! TROU=1 à 18, JOUEURS, PHASE=vise (roule, trou…) : s'arrête à ce moment-là, puis laisse passer les secondes demandées ; LEGER=1 : le décor du téléphone
use boing::*; use vivant::*;
fn main() {
    let n = |k: &str, d: usize| std::env::var(k).ok().and_then(|v| v.parse().ok()).unwrap_or(d); let leger = std::env::var("LEGER").is_ok();
    photographier("boing", if leger { "leger" } else { "complet" }, |f, a, joue| { let mut p = ouvrir(f, n("GRAINE", 7) as u64, leger, a).unwrap(); p.animal("renard"); p.fenetre(800. * a, 800.); p.points(840.); if joue { p.vite = true; let t = n("TROU", 1) - 1; p.jouer(t / 6, t % 6, n("JOUEURS", 1)); if let Ok(ph) = std::env::var("PHASE") { p.robot(1.); for _ in 0..60 * 240 { if PHASES[p.ph as usize] == ph { break; } p.avancer(1. / 60., 0, a); } if ph == "vise" { p.robot(-1.); p.commencer_visee(); p.tenir(0., 0.55); } } p.vite = false; } p });
}
