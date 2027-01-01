//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [jeu]
//! GRAINE=9 change le tirage et l'animal de l'accueil, dans l'ordre de `ANIMAUX`. PARTIE='{"graine":7,"animal":"chat","n":5,…}' ouvre une clairière précise (les cadeaux en paires), ROBOT=0.9 l'adresse du joueur
//! portraits dossier : chaque animal seul, 768 × 768, puis le même fond sans lui ; `detourer.py` en fait les images des fiches
use pfiou::*; use vivant::*;
fn portraits(dossier: &str) {
    let f = std::fs::read(concat!(env!("CARGO_MANIFEST_DIR"), "/../../../games/pfiou/rust/complet.bin")).unwrap(); let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle());
    for nom in regles::ANIMAUX.into_iter().chain(["hibou", "ours", "mammouth"]) { let mut v = ouvrir(&f, 1, false, 1.).unwrap(); let mut t = pollster::block_on(Toile::ouvrir(&i, None, (768, 768), &mut v.s.m)).unwrap(); let (n, im) = v.s.portrait(nom); let avec = pollster::block_on(t.pixels(&mut v.s.m, &im)).unwrap(); v.s.m[n].vu = false; let sans = pollster::block_on(t.pixels(&mut v.s.m, &im)).unwrap(); std::fs::write(format!("{dossier}/{nom}.rgba"), [avec, sans].concat()).unwrap(); }
}
fn main() { let a: Vec<String> = std::env::args().collect(); if a.get(1).is_some_and(|x| x == "portraits") { return portraits(&a[2]); } photographier("pfiou", "complet", |f, a, joue| { let mut v = ouvrir(f, std::env::var("GRAINE").ok().and_then(|g| g.parse().ok()).unwrap_or(7), false, a).unwrap(); if joue { match std::env::var("PARTIE").ok().map(|p| lire(&p).expect("partie illisible")) { Some(r) => v.lancer(regles::Partie::reprise(r)), None => v.commencer(0) } v.robot = std::env::var("ROBOT").ok().and_then(|r| r.parse().ok()); } v }); }
