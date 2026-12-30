//! Les animaux sculptés des trois jeux et leurs habits : écharpe et baskets à la couleur de chacun, comme leurs anciens pantins.
use scene_paf::modeles::{Habit::*, Tenue};
/// (nom dans le fichier, espèce, couleur)
pub const TROUPE: [(&str, &str, &str); 14] = [("biscotte", "souris", "#ff6f8f"), ("cacahuete", "tamia", "#f2a02a"), ("nougat", "lapin", "#5a8be8"), ("tartine", "cochon", "#2fb3a0"), ("flocon", "neige", "#4f9fe8"), ("reglisse", "raton", "#e8503c"), ("roupille", "koala", "#9a6fe0"), ("paprika", "roux", "#34b3c8"), ("filou", "renard", "#e8b52e"), ("pirouette", "renard", "#2fae7a"), ("tarte", "ours", "#ff6b57"), ("mousse", "raton", "#2f9fe8"), ("tempo", "lapin", "#e84f9a"), ("comete", "chat", "#7a5cf0")];
pub fn tenue(nom: &str, c: &str) -> Tenue { let t = Tenue::nue().avec(Echarpe, c, "#fff0da").avec(Baskets, c, "#fff0da"); match nom { "filou" => t.avec(Lunettes, c, "#2fb5c0"), "flocon" | "tarte" => t.avec(Bonnet, c, "#fff0da"), _ => t } }
