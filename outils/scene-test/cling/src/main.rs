//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [niveau, ou essai:niveau]
use cling::{scene::Rect, *}; use vivant::*;
fn main() {
    let quoi = std::env::args().nth(6).unwrap_or_default();
    photographier("cling", "complet", |f, a, joue| {
        let mut p = ouvrir(f, 7, false, a).unwrap(); if !joue { return p; } let (essai, n) = quoi.strip_prefix("essai:").map_or((false, quoi.as_str()), |n| (true, n)); p.commencer(n.parse::<usize>().unwrap_or(1).max(1) - 1, false);
        let [l, h] = p.sc.fenetre; p.viser(if l < h { Rect { x: 0., y: 62., l, h: h - 222. } } else { Rect { x: 150., y: 6., l: l - 272., h: h - 12. } }, true); if essai { p.robot(0.); } else { p.montage(0); } p.sc.fixer(); p
    });
}
