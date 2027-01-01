//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [jeu]
//! BOUTIQUE=port choisit la boutique, CONSTRUIRE=30 offre des agrandissements, ANIMAL=panda choisit l'épicier, VUE=x,y,z,x,y,z,ouverture place la caméra (ce qu'elle regarde, où elle est), TELEPHONE=1 prend le décor allégé
use dring::*; use vivant::*;
fn main() {
    let v = |n: &str| std::env::var(n).ok(); let id = v("BOUTIQUE").unwrap_or("village".into()); let leger = v("TELEPHONE").is_some(); let taille = if leger { "leger" } else { "complet" }; let lieu = std::fs::read(format!("{}/../../../games/dring/rust/{id}-{taille}.bin", env!("CARGO_MANIFEST_DIR"))).expect("relevé absent");
    photographier("dring", taille, |f, a, joue| { let mut j = ouvrir(&[f, &lieu].concat(), 7, leger, a).unwrap(); if joue { j.charger(false, ""); j.jouer(true); j.construire(v("CONSTRUIRE").and_then(|n| n.parse().ok()).unwrap_or(0)); if let Some(n) = v("IMPREVU") { j.imprevu(&n); } j.robot = Some(0.9); if let Some(n) = v("ANIMAL") { j.choisir(&n); } } if let Some(c) = v("VUE") { let n: Vec<f64> = c.split(',').filter_map(|x| x.parse().ok()).collect(); j.viser(Some((V(n[0], n[1], n[2]), V(n[3], n[4], n[5]), n[6]))); } j });
}
