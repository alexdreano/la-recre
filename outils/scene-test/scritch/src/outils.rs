//! Les outils et les couleurs : ce qu'ils pèsent, comment on les tient. Leur dessin est dans le relevé, la pointe vers +x.
use vivant::{Q, V, euler, qmul};
pub const COULEURS: [(&str, &str); 12] = [("rouge", "#e2332c"), ("orange", "#f5821f"), ("jaune", "#ffc61a"), ("vert pomme", "#86c232"), ("vert", "#15904f"), ("turquoise", "#16b3b5"), ("bleu", "#2560d8"), ("violet", "#7a3cc2"), ("rose", "#f25c9c"), ("brun", "#8a4a26"), ("noir", "#1d1b26"), ("blanc", "#fbf8f0")];
/// dans l'ordre des touches 1 à 0, puis le doigt
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug)] #[repr(u8)] pub enum Outil { Crayon, Feutre, Craie, Pinceau, Aquarelle, Brosse, Tampon, Paillettes, Gomme, Eponge, Doigt }
pub const OUTILS: [Outil; 11] = { use Outil::*; [Crayon, Feutre, Craie, Pinceau, Aquarelle, Brosse, Tampon, Paillettes, Gomme, Eponge, Doigt] };
/// la forme pour les chocs, en unités, le long de x
#[derive(Clone, Copy, Debug)] pub enum Forme { Capsule { l: f64, r: f64, dx: f64 }, Prisme { l: f64, r: f64 }, Pave { x: f64, y: f64, z: f64, r: f64 }, Cylindre { l: f64, r: f64 }, Cameleon }
/// `dens`, `frot`, `reb`, `tourne` : masse, frottement, rebond, tournoiement freiné ; `tenue` : en main ; `vole` : reste au-dessus de la feuille
#[derive(Clone, Copy, Debug)] pub struct Fiche { pub id: &'static str, pub pointe: V, pub dim: [f64; 3], pub forme: Forme, pub dens: f64, pub frot: f64, pub reb: f64, pub tourne: f64, pub son: &'static str, pub ton: f64, pub tenue: Q, pub trempe: bool, pub vole: f64 }
fn q(x: f64, y: f64, z: f64) -> Q { euler(V(x, y, z), *b"YXZ") }
/// pointe en bas, le manche part vers la droite et vers le haut
fn main(cap: f64, inc: f64) -> Q { qmul(qmul(q(0., cap, 0.), q(0., 0., inc)), q(0., PI, 0.)) } use std::f64::consts::PI; const K: f64 = 0.9;
/// les dix outils, puis le taille-crayon, puis le caméléon
pub const TAILLE: usize = 10; pub const CAMELEON: usize = 11;
pub fn fiches() -> [Fiche; 12] {
    let f = |id, pointe, dim: [f64; 3], forme, dens, frot, reb, tourne, son, ton, tenue| { let k = if dim[0] > 1.1 && id != "cameleon" { K } else { 1. }; Fiche { id, pointe: V(pointe, 0., 0.) * k, dim: dim.map(|v| v * k), forme, dens, frot, reb, tourne, son, ton, tenue, trempe: false, vole: 0. } }; let caps = |l: f64, r: f64, dx: f64| Forme::Capsule { l: l * K, r: r * K, dx: dx * K };
    [
        f("crayon", 1.2, [2.25, 0.25, 0.25], Forme::Prisme { l: 2.3 * K, r: 0.125 * K }, 0.7, 0.4, 0.2, 0.35, "bois", 12., main(0.62, 0.92)), f("feutre", 1., [2., 0.33, 0.33], caps(1.9, 0.165, 0.), 0.6, 0.35, 0.3, 0.3, "bois", 8., main(0.6, 0.98)), f("craie", 0.6, [1.2, 0.28, 0.28], caps(1.2, 0.14, 0.), 0.9, 0.5, 0.12, 0.4, "craie", 6., main(0.6, 0.8)),
        Fiche { trempe: true, ..f("pinceau", 1.13, [2.4, 0.3, 0.3], caps(2.35, 0.12, -0.04), 0.6, 0.4, 0.2, 0.4, "bois", 9., main(0.62, 1.)) }, Fiche { trempe: true, ..f("aquarelle", 1.13, [2.4, 0.2, 0.2], caps(2.4, 0.09, -0.05), 0.6, 0.4, 0.2, 0.4, "bois", 14., main(0.62, 1.)) },
        Fiche { vole: 0.5, pointe: V(0.76, -0.3, 0.) * K, ..f("brosse", 0., [2.35, 0.4, 0.32], Forme::Pave { x: 1.1 * K, y: 0.1 * K, z: 0.1 * K, r: 0.05 }, 0.6, 0.4, 0.25, 0.5, "bois", 10., qmul(qmul(q(0., 0.5, 0.), q(0., 0., 0.22)), q(0., PI, 0.))) }, f("tampon", 0.36, [0.86, 0.56, 0.56], Forme::Pave { x: 0.38, y: 0.22, z: 0.22, r: 0.05 }, 0.7, 0.5, 0.25, 0.8, "bois", 2., q(0., 0., -PI / 2.)),
        Fiche { vole: 0.75, ..f("paillettes", 0.43, [0.88, 0.5, 0.5], Forme::Cylindre { l: 0.86, r: 0.24 }, 0.8, 0.4, 0.3, 0.6, "verre", 0., q(0., 0., -PI / 2. - 0.35)) }, Fiche { pointe: V(0.4, -0.15, 0.), ..f("gomme", 0., [0.95, 0.32, 0.52], Forme::Pave { x: 0.395, y: 0.08, z: 0.18, r: 0.08 }, 0.9, 0.95, 0.35, 0.4, "mou", 0., qmul(qmul(q(0., 0.45, 0.), q(0., 0., 0.3)), q(0., PI, 0.))) },
        Fiche { pointe: V(0., -0.18, 0.), ..f("eponge", 0., [1.05, 0.4, 0.72], Forme::Pave { x: 0.4, y: 0.08, z: 0.24, r: 0.12 }, 0.25, 0.9, 0.5, 0.6, "mou", -5., q(0., 0.35, 0.)) }, f("taille", 0., [0.7, 0.3, 0.46], Forme::Pave { x: 0.29, y: 0.09, z: 0.16, r: 0.05 }, 2., 0.5, 0.15, 0.5, "verre", -5., q(0., 0., 0.)), f("cameleon", 0., [1.4, 1.1, 1.5], Forme::Cameleon, 0.6, 0.7, 0.25, 1.4, "mou", 4., q(0., 0., 0.)),
    ]
}
