//! Les six heures de Zou, une par étape : la maison au matin, le village à midi, la mer au couchant, puis la maison le soir, le village la nuit et la mer à l'aube. Leurs soleils viennent de trois côtés, préparés d'avance dans le décor.
use scene_paf::{chantier::C, geo::*, heures::{forte, teinte, Moment}, scene::Finale};
/// d'où vient la lumière : la maison, le village, la mer
pub const COTES: [V; 3] = [V(0.750, 0.500, -0.433), V(0.527, 0.616, -0.586), V(0.456, 0.242, -0.857)];
pub struct Heure { pub m: Moment, /// l'astre tel qu'on le voit
    pub astre: V, /// l'eau : au large, près du bord
    pub prof: C, pub clair: C }
fn astre(az: f64, el: f64) -> V { let (a, e) = (az.to_radians(), el.to_radians()); V(libm::sin(a) * libm::cos(e), libm::sin(e), -libm::cos(a) * libm::cos(e)) }
#[allow(clippy::too_many_arguments)] fn h(nom: &'static str, cote: usize, ciel: [&str; 4], eau: [&str; 2], sol: (&str, f32), autre: (&str, f32), terre: &str, a: (f64, f64), (nuit, lampes, fort): (f32, f32, f32), brume: (f32, f32), (eclat, sat, vign): (f32, f32, &str)) -> Heure {
    let t = teinte; Heure { astre: astre(a.0, a.1), prof: t(eau[0]), clair: t(eau[1]), m: Moment { nom, vers: COTES[cote].unit(), soleil: forte(t(sol.0), sol.1), contre: (forte(t(autre.0), autre.1), V(-0.5, 0.35, 0.8)), haut: t(ciel[0]), milieu: t(ciel[1]), bas: t(ciel[2]), terre: t(terre), ciel: fort, rebond: forte(t(terre), if nuit > 0.5 { 0.5 } else { 0.4 }), halo: forte(t(sol.0), 0.7), nuit, lampes, heros: if nuit > 0.5 { 1.6 } else { 1.1 }, brume: (t(ciel[3]), brume.0, brume.1), finale: Finale { net: 26., vite: 40., fond: 190., flou: 2.2, eclat, sat, ombre: t(vign) }, exposition: 1. } }
}
/// une heure par étape, à tour de rôle
pub fn heures() -> Vec<Heure> { vec![
    h("matin", 0, ["#1f7fe8", "#7cc4fa", "#dff2f6", "#cfe9f5"], ["#0a5f9c", "#43d6cf"], ("#ffe2b4", 4.6), ("#cfe2ff", 0.7), "#e0b890", (60., 30.), (0., 0.08, 1.), (90., 620.), (0.45, 1.12, "#2a3a7c")),
    h("midi", 1, ["#1272e6", "#58b4fa", "#cdeefa", "#bfe6fa"], ["#0560a6", "#33d6d6"], ("#fff0d0", 4.7), ("#cfe2ff", 0.7), "#d8bf94", (42., 38.), (0., 0., 1.), (90., 620.), (0.4, 1.14, "#1c4a92")),
    h("couchant", 2, ["#3f74d8", "#f0a8a0", "#ffcf96", "#ffbf96"], ["#1c5296", "#5fcfc0"], ("#ffab62", 5.2), ("#d0b8ff", 0.9), "#d59a80", (26., 11.), (0.05, 0.4, 0.95), (80., 560.), (0.6, 1.12, "#3b2468")),
    h("soir", 0, ["#3a3aa6", "#d06aa8", "#ffb07c", "#f39aa0"], ["#33348c", "#a080d8"], ("#ff9a5c", 4.6), ("#b9a4ff", 1.), "#b87a78", (58., 15.), (0.34, 0.8, 1.05), (80., 560.), (0.75, 1.12, "#2b1a5e")),
    h("nuit", 1, ["#0a1250", "#24389c", "#5f7ee0", "#3c55b8"], ["#0a175a", "#2f7ad0"], ("#b4c8ff", 2.6), ("#ffc090", 0.5), "#4a5290", (36., 24.), (1., 1., 1.35), (70., 520.), (0.95, 1.16, "#0a0f40")),
    h("aube", 2, ["#3448b0", "#d890c4", "#ffc8b0", "#f2b4bc"], ["#2a4a98", "#80c8dc"], ("#ffb890", 4.1), ("#c8c0ff", 1.), "#c49aa4", (24., 9.), (0.2, 0.5, 1.05), (80., 560.), (0.65, 1.12, "#2a2468"))] }
/// laquelle des trois directions éclaire l'heure `n`
pub fn cote(n: usize) -> usize { n % 3 }
