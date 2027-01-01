//! Les quatre mondes, chacun à son heure de la nuit : couleurs du ciel, du sol, des feuillages et de la brume qui cache ce qu'on n'a pas éclairé.
type T = &'static str; type Deux = [T; 2];
#[derive(Debug)] pub struct Ambiance { pub nom: T, pub feux: f64, pub haut: T, pub bas: T, pub sol: T, pub force: f64, pub ambi: f64, pub terre: T, pub astre: [f64; 3], pub nuit: T, pub brume: Deux, pub s: [T; 3], pub eau: Deux, pub etoiles: f64, pub aurore: f64, pub expo: f64, pub sat: f64, pub ombre: T, pub chaud: T,
    pub ecorce: T, pub feuillages: &'static [Deux], pub fleurs: &'static [T], pub herbe: Deux, pub roche: &'static [T], pub cristaux: &'static [T], pub sapin: Deux, pub nuages: &'static [T], pub etoile: &'static [T] }
const ROCHE: &[T] = &["#8f96b8", "#a7aece"];
pub static AMBIANCES: [Ambiance; 4] = [
    Ambiance { nom: "foret", feux: 0.92, haut: "#27378f", bas: "#6f86e0", sol: "#cfdcff", force: 1.5, ambi: 1.15, terre: "#2f5a62", astre: [-0.55, 0.75, 0.3], nuit: "#6c86ff", brume: ["#8ea2f2", "#4b56b8"], s: ["#46a45c", "#1f7360", "#b4e86c"], eau: ["#2f6fc8", "#8fd8f0"], etoiles: 1., aurore: 0., expo: 1.12, sat: 1.16, ombre: "#1a1a5c", chaud: "#ffab52",
        ecorce: "#9a6650", feuillages: &[["#1c6e62", "#6fd09a"], ["#3450a8", "#93a8ff"], ["#7a3f9e", "#e29be8"], ["#1f7f5a", "#a6e87c"]], fleurs: &["#ff9ad0", "#8fd0ff", "#fff2a8", "#c79aff"], herbe: ["#2b8a5e", "#9fe070"], roche: ROCHE, cristaux: &[], sapin: ["", ""], nuages: &[], etoile: &[] },
    Ambiance { nom: "grotte", feux: 1., haut: "#33206e", bas: "#8a4fb8", sol: "#e6ccff", force: 1.25, ambi: 1.2, terre: "#5a3a80", astre: [-0.45, 0.8, 0.35], nuit: "#8a6cf2", brume: ["#a88af0", "#5a3ca8"], s: ["#9672c8", "#5f4498", "#d2a8f0"], eau: ["#1690b8", "#7ffbe8"], etoiles: 0., aurore: 0., expo: 1.14, sat: 1.18, ombre: "#2a0f50", chaud: "#ffa758",
        ecorce: "", feuillages: &[], roche: &["#7f5fb0", "#a27cc8", "#6a4c9c"], cristaux: &["#5ff0ff", "#ff86dc", "#ffd76a", "#9d8cff"], fleurs: &["#7ffbe8", "#ff9ae6"], herbe: ["#4a3a90", "#8f7ae0"], sapin: ["", ""], nuages: &[], etoile: &[] },
    Ambiance { nom: "neige", feux: 0.62, haut: "#1f3a8a", bas: "#7fa6f0", sol: "#dce8ff", force: 1.55, ambi: 1.1, terre: "#5a7ac0", astre: [-0.5, 0.75, 0.35], nuit: "#6f94ff", brume: ["#b4ccff", "#5f80d8"], s: ["#e4ecff", "#a9bff2", "#ffffff"], eau: ["#58b4e8", "#d8fbff"], etoiles: 1., aurore: 1., expo: 1.02, sat: 1.14, ombre: "#12205c", chaud: "#ffab55",
        ecorce: "#8a5f58", sapin: ["#1a5a6a", "#4aa08a"], fleurs: &["#ffffff", "#bfe4ff"], herbe: ["#8fb0f0", "#ffffff"], feuillages: &[], roche: ROCHE, cristaux: &[], nuages: &[], etoile: &[] },
    Ambiance { nom: "ciel", feux: 0.5, haut: "#3b2f9a", bas: "#ff9fc4", sol: "#ffe0ec", force: 1.45, ambi: 1.15, terre: "#a070c0", astre: [-0.5, 0.7, 0.4], nuit: "#a088ff", brume: ["#d8b4ff", "#8a68d8"], s: ["#ffe2f0", "#dcb2f0", "#fff8ea"], eau: ["#2a2a8f", "#8f8cff"], etoiles: 1., aurore: 0., expo: 1., sat: 1.16, ombre: "#2a1660", chaud: "#ffb060",
        nuages: &["#ffffff", "#ffd9ec", "#e6d4ff"], etoile: &["#ffe27a", "#ffb0d8", "#9fe0ff"], fleurs: &["#ffe27a", "#ffffff"], herbe: ["#ffffff", "#ffd0ea"], ecorce: "", feuillages: &[], roche: ROCHE, cristaux: &[], sapin: ["", ""] },
];
impl Ambiance { /// son rang, de la forêt au ciel
    pub fn monde(&self) -> f64 { AMBIANCES.iter().position(|a| a.nom == self.nom).unwrap() as f64 } }
