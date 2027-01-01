//! Le déroulé de chaque jeu, et la liste de ceux qui sont prêts. Pour en ajouter un : un fichier ici, une ligne dans `JEUX`.
pub mod airs; pub mod froufrou; pub mod clac; pub mod toctoc; pub mod pfiou; pub mod ouste; pub mod dodo; pub mod psst; pub mod cling; pub mod scritch; pub mod boing; pub mod bim; pub mod miam; pub mod tralala; pub mod but; pub mod dring; pub mod vroum; pub mod tofu; pub mod ouf; pub mod badaboum; pub mod chut; pub mod fonce; pub mod ding; pub mod gloups; pub mod hop; pub mod houla; pub mod oups; pub mod paf; pub mod patatras; pub mod plouf; pub mod pop; pub mod splatch; pub mod zou;
use crate::cadre::*; use std::collections::BTreeMap;
type Ouvert = Result<(Decor, Box<dyn Jeu>), String>;
/// les valeurs gardées, par clé
pub type Garde = BTreeMap<String, String>;
/// `nom` : le dossier de `games/` ; `cle` : celle du record sur le site ; `fichiers` : dans `games/<nom>/rust/`, mis bout à bout ; choisis d'après un tirage et ce qui est gardé
pub struct Carte { pub nom: &'static str, pub cle: &'static str, pub fichiers: fn(u64, &Garde) -> Vec<&'static str>, pub ouvrir: fn(&[u8], u64, &mut Cadre) -> Ouvert }
pub const JEUX: [Carte; 32] = [
    Carte { nom: "houla", cle: "houla", fichiers: |_, _| vec!["plateaux.bin", "animaux.bin"], ouvrir: houla::ouvrir },
    Carte { nom: "zou", cle: "zou", fichiers: |_, _| vec!["zou.bin"], ouvrir: zou::ouvrir },
    Carte { nom: "plouf", cle: "plouf", fichiers: |_, _| vec!["rives.bin", "formes.bin"], ouvrir: plouf::ouvrir },
    Carte { nom: "patatras", cle: "skate", fichiers: |g, _| vec!["parc.bin", patatras::ANIMAUX[(g % 5) as usize]], ouvrir: patatras::ouvrir },
    Carte { nom: "paf", cle: "padel", fichiers: |_, _| vec!["paf.bin"], ouvrir: paf::ouvrir },
    Carte { nom: "pop", cle: "pop", fichiers: |_, _| vec!["complet.bin"], ouvrir: pop::ouvrir },
    Carte { nom: "gloups", cle: "gloups", fichiers: |_, _| vec!["complet.bin"], ouvrir: gloups::ouvrir },
    Carte { nom: "hop", cle: "hop", fichiers: |_, g| vec!["complet.bin", hop::MONDES[hop::depart(g)].3], ouvrir: hop::ouvrir },
    Carte { nom: "splatch", cle: "splatch", fichiers: |_, _| vec!["complet.bin"], ouvrir: splatch::ouvrir },
    Carte { nom: "oups", cle: "oups", fichiers: |_, _| vec!["complet.bin"], ouvrir: oups::ouvrir },
    Carte { nom: "ding", cle: "ding", fichiers: |_, _| vec!["complet.bin"], ouvrir: ding::ouvrir },
    Carte { nom: "fonce", cle: "fonce", fichiers: |_, _| vec!["complet.bin"], ouvrir: fonce::ouvrir },
    Carte { nom: "chut", cle: "chut", fichiers: |_, _| vec!["complet.bin"], ouvrir: chut::ouvrir },
    Carte { nom: "badaboum", cle: "badaboum", fichiers: |_, _| vec!["complet.bin"], ouvrir: badaboum::ouvrir },
    Carte { nom: "ouf", cle: "ouf", fichiers: |_, _| vec!["complet.bin"], ouvrir: ouf::ouvrir },
    Carte { nom: "tofu", cle: "tofu", fichiers: |_, _| vec!["complet.bin"], ouvrir: tofu::ouvrir },
    Carte { nom: "vroum", cle: "vroum", fichiers: |g, k| vec!["complet.bin", vroum::CIRCUITS[vroum::depart(g, k)].3], ouvrir: vroum::ouvrir },
    Carte { nom: "dring", cle: "dring", fichiers: |_, k| vec!["complet.bin", dring::BOUTIQUES[dring::depart(k)].3], ouvrir: dring::ouvrir },
    Carte { nom: "but", cle: "but", fichiers: |g, _| vec!["complet.bin", but::RELEVES[g as usize % 4]], ouvrir: but::ouvrir },
    Carte { nom: "tralala", cle: "tralala", fichiers: |_, _| vec!["complet.bin"], ouvrir: tralala::ouvrir },
    Carte { nom: "miam", cle: "miam", fichiers: |_, _| vec!["complet.bin"], ouvrir: miam::ouvrir },
    Carte { nom: "bim", cle: "bim", fichiers: |_, _| vec!["complet.bin", "fete-complet.bin", "pre-complet.bin", "nuit-complet.bin", "neige-complet.bin"], ouvrir: bim::ouvrir },
    Carte { nom: "boing", cle: "boing", fichiers: |_, _| vec!["complet.bin"], ouvrir: boing::ouvrir },
    Carte { nom: "scritch", cle: "scritch", fichiers: |_, _| vec!["complet.bin"], ouvrir: scritch::ouvrir },
    Carte { nom: "cling", cle: "cling", fichiers: |_, _| vec!["complet.bin"], ouvrir: cling::ouvrir },
    Carte { nom: "psst", cle: "psst", fichiers: |_, _| vec!["complet.bin"], ouvrir: psst::ouvrir },
    Carte { nom: "dodo", cle: "dodo", fichiers: |_, _| vec!["complet.bin"], ouvrir: dodo::ouvrir },
    Carte { nom: "ouste", cle: "ouste", fichiers: |_, k| vec!["complet.bin", ouste::LIEUX[ouste::depart(k)]], ouvrir: ouste::ouvrir },
    Carte { nom: "pfiou", cle: "pfiou", fichiers: |_, _| vec!["complet.bin"], ouvrir: pfiou::ouvrir },
    Carte { nom: "toctoc", cle: "toctoc", fichiers: |_, _| vec!["complet.bin"], ouvrir: toctoc::ouvrir },
    Carte { nom: "clac", cle: "clac", fichiers: |_, k| vec!["complet.bin", clac::depart(k)], ouvrir: clac::ouvrir },
    Carte { nom: "froufrou", cle: "froufrou", fichiers: froufrou::fichiers, ouvrir: froufrou::ouvrir },
];
