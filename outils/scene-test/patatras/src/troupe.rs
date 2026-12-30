//! Les cinq animaux de Patatras et leurs habits, sculptés d'avance : un fichier chacun, la page n'en charge qu'un.
use scene_paf::modeles::{Habit::*, Tenue};
fn bas(t: Tenue, a: &str, b: &str) -> Tenue { t.avec(Baskets, a, b) }
pub const TROUPE: [(&str, fn() -> Tenue); 5] = [("renard", || bas(Tenue::nue().avec(Echarpe, "#22a7a0", "#fff0da"), "#22a7a0", "#ff8f5c")), ("lapin", || bas(Tenue::nue().avec(Rayures, "#ffffff", "#fff0da"), "#7d68d8", "#ffd9a0")), ("roux", || bas(Tenue::nue().avec(Bonnet, "#7d68d8", "#fff0da"), "#f0604f", "#3f79c0")), ("raton", || bas(Tenue::nue().avec(Lunettes, "#e8a03c", "#2fb5c0").avec(Foulard, "#f0604f", "#fff0da"), "#ff9f55", "#7d68d8")), ("ours", || bas(Tenue::nue().avec(Sac, "#22a7a0", "#ffc24d").avec(Foulard, "#f0604f", "#fff0da"), "#3f79c0", "#ffc24d"))];
