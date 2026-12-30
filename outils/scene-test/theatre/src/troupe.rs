//! Les animaux sculptés des trois jeux et leurs habits : écharpe et baskets à la couleur de chacun, comme leurs anciens pantins. Leur chapeau reste modelé par le jeu (`coiffer`), posé sur la tête.
use scene_paf::modeles::{Habit::*, Tenue};
/// (nom dans le fichier, espèce, couleur)
pub const TROUPE: [(&str, &str, &str); 14] = [("biscotte", "souris", "#ff6f8f"), ("cacahuete", "tamia", "#f2a02a"), ("nougat", "lapin", "#5a8be8"), ("tartine", "cochon", "#2fb3a0"), ("flocon", "neige", "#4f9fe8"), ("reglisse", "raton", "#e8503c"), ("roupille", "koala", "#9a6fe0"), ("paprika", "roux", "#34b3c8"), ("filou", "renard", "#e8b52e"), ("pirouette", "renard", "#2fae7a"), ("tarte", "ours", "#ff6b57"), ("mousse", "raton", "#2f9fe8"), ("tempo", "lapin", "#e84f9a"), ("comete", "chat", "#7a5cf0")];
/// les têtes que les autres jeux posent sur leurs animaux : sans corps ni habit, une par espèce
pub const TETES: [&str; 33] = ["renard", "lapin", "tamia", "panda", "raton", "neige", "souris", "chat", "koala", "roux", "cochon", "ours", "pingouin", "poussin", "canard", "lion", "loutre", "castor", "vache", "mouton", "tigre", "herisson", "ecureuil", "elephant", "girafe", "grenouille", "hibou", "chien", "minou", "creme", "polaire", "dalmatien", "gerboise"];
/// ne garde que ce qui suit la tête, les oreilles et les sourcils
pub fn tete_seule(mut m: scene_paf::betes::bete::Modele) -> scene_paf::betes::bete::Modele {
    use scene_paf::betes::squelette::*; let a_elle = |o: u8| { let o = o as usize; o == TETE || o == MACHOIRE || (OREILLES[0]..=SOURCILS[1]).contains(&o) }; let garde: Vec<bool> = m.sommets.iter().map(|s| (0..4).filter(|k| a_elle(s.os[*k])).map(|k| s.poids[k] as u32).sum::<u32>() > 100).collect();
    let bon = |t: &[u32; 3]| t.iter().any(|i| garde[*i as usize]); m.lisses.retain(bon); m.poilus.retain(bon); let mut neuf = vec![u32::MAX; m.sommets.len()]; let mut l = vec![]; for t in m.lisses.iter_mut().chain(m.poilus.iter_mut()) { for i in t.iter_mut() { let k = *i as usize; if neuf[k] == u32::MAX { neuf[k] = l.len() as u32; l.push(m.sommets[k]); } *i = neuf[k]; } } m.sommets = l; m.volumes.clear(); m
}
pub fn tenue(_: &str, c: &str) -> Tenue { let t = Tenue::nue().avec(Echarpe, c, "#fff0da").avec(Baskets, c, "#fff0da"); t }
