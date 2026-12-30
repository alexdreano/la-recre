//! Les neuf heures de Plouf : une par couronne de fleurs. Les quatre dernières reviennent ensuite à tour de rôle. Leurs soleils viennent de trois côtés, préparés d'avance dans les rives.
use scene_paf::{chantier::C, geo::*, heures::{forte, teinte, Moment}, scene::Finale};
/// d'où vient la lumière : la gauche, la droite, ou droit devant, bas sur la rivière
pub const COTES: [V; 3] = [V(-0.70, 0.62, -0.22), V(0.70, 0.60, -0.26), V(-0.34, 0.42, -0.84)];
pub struct Heure { pub m: Moment, /// laquelle des trois directions
    pub cote: usize, /// l'astre tel qu'on le voit : plus bas que la lumière qu'il donne, pour rester dans l'image
    pub astre: V, /// l'eau : au large, près du bord
    pub prof: C, pub clair: C, pub pluie: f32, pub aurore: f32, /// jusqu'où l'on voit
    pub loin: f32, /// l'air que joue la page, et de combien de demi-tons il monte
    pub air: &'static str, pub ton: i32 }
/// l'heure après `n` changements
pub fn rang(n: usize) -> usize { if n < 9 { n } else { 5 + (n - 5) % 4 } }
#[allow(clippy::too_many_arguments)] fn h(nom: &'static str, air: &'static str, ton: i32, ciel: [&str; 4], eau: [&str; 2], sol: (&str, f32), autre: (&str, f32), terre: &str, astre: (f64, f64), (nuit, lampes, heros): (f32, f32, f32), (pluie, aurore, loin): (f32, f32, f32), (eclat, sat, vign): (f32, f32, &str)) -> Heure {
    let t = teinte; let vers = if astre.0 < -0.05 { 0 } else if astre.0 > 0.05 { 1 } else { 2 }; let soleil = forte(t(sol.0), sol.1);
    Heure { cote: vers, astre: V(astre.0, astre.1, -1.).unit(), prof: t(eau[0]), clair: t(eau[1]), pluie, aurore, loin, air, ton, m: Moment { nom, vers: COTES[vers], soleil, contre: (forte(t(autre.0), autre.1), V(0.24, 0.45, 0.9)), haut: t(ciel[0]), milieu: t(ciel[1]), bas: t(ciel[2]), terre: t(terre), ciel: if nuit > 0.1 { 1.25 } else { 1. }, rebond: forte(t(terre), if nuit > 0.1 { 0.6 } else { 0.42 }), halo: forte(t(sol.0), 0.75), nuit, lampes, heros, brume: (t(ciel[3]), loin * 0.3, loin * 1.9), finale: Finale { net: 22., vite: 26., fond: 90., flou: 2.4, eclat, sat, ombre: t(vign) }, exposition: 1.02 } }
}
pub fn heures() -> Vec<Heure> { vec![
    h("matin", "matin", 0, ["#2579f2", "#86c6ff", "#ffd9c0", "#f7d6cc"], ["#0a6a96", "#3cd8c6"], ("#ffdba0", 4.2), ("#d3e3ff", 0.9), "#a5c66e", (-0.3, 0.13), (0., 0.12, 1.1), (0., 0., 122.), (0.55, 1.14, "#24407e")),
    h("midi", "matin", 2, ["#0c62ee", "#4fb0ff", "#c6efff", "#b3e3fb"], ["#0467ac", "#27d2e6"], ("#fff0cd", 4.4), ("#d8ecff", 0.9), "#9cd06a", (0.34, 0.3), (0., 0.1, 1.1), (0., 0., 122.), (0.5, 1.16, "#1c4a92")),
    h("couchant", "soir", 0, ["#4a45c4", "#ff8276", "#ffc765", "#ffa673"], ["#3b3c9c", "#f58d86"], ("#ff9c4e", 4.6), ("#ffc9c4", 0.9), "#cf8a62", (-0.14, 0.075), (0., 0.4, 1.15), (0., 0., 122.), (0.7, 1.12, "#4b1f6e")),
    h("crepuscule", "soir", -2, ["#28288f", "#a453c4", "#ff9bb4", "#c981cf"], ["#29277e", "#a06fe6"], ("#ffa0ac", 3.2), ("#c9b8ff", 1.1), "#a26aa2", (0.2, 0.08), (0.34, 0.7, 1.35), (0., 0., 122.), (0.8, 1.14, "#2b1a66")),
    h("nuit", "nuit", 0, ["#0b1356", "#2338a4", "#6a86ee", "#3e56bd"], ["#0b1560", "#2f74d6"], ("#bcd0ff", 2.3), ("#8fa2ff", 1.3), "#37528c", (-0.24, 0.22), (1., 1., 1.8), (0., 0., 122.), (0.9, 1.16, "#0a0f40")),
    h("orage", "orage", 0, ["#1d4470", "#4d93ad", "#b5e6d6", "#7fbcc0"], ["#0b4156", "#38a3a2"], ("#e9f5dc", 2.4), ("#a8cddc", 1.2), "#5f8a66", (0.12, 0.16), (0.15, 0.6, 1.3), (1., 0., 70.), (0.7, 1.18, "#0c2c48")),
    h("braise", "orage", 2, ["#43186e", "#d63a68", "#ffb457", "#f07868"], ["#2f1a6a", "#d1558c"], ("#ff9450", 3.8), ("#d9b0ff", 1.2), "#7a4a9a", (0., 0.08), (0.28, 0.7, 1.4), (0., 0., 90.), (0.8, 1.1, "#2a0a4a")),
    h("brume", "nuit", 3, ["#17837f", "#74d3b4", "#e2f8cd", "#a3e0bd"], ["#0a5450", "#5fd2a4"], ("#f1ffd2", 2.8), ("#c4f2de", 1.1), "#5fa478", (-0.2, 0.14), (0.2, 0.6, 1.3), (0., 0., 42.), (0.75, 1.18, "#0b3d44")),
    h("aurore", "orage", -2, ["#160f4e", "#4529a0", "#8f66e0", "#5b3cae"], ["#130e48", "#8150dc"], ("#d3b4ff", 2.3), ("#a993ff", 1.3), "#4c3c88", (0.22, 0.2), (0.9, 1., 1.8), (0.9, 1., 58.), (1., 1.16, "#120a40"))] }
