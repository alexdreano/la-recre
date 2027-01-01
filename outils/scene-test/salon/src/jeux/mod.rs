//! Le déroulé de chaque jeu, et la liste de ceux qui sont prêts. Pour en ajouter un : un fichier ici, une ligne dans `JEUX`.
pub mod airs; pub mod gloups; pub mod houla; pub mod paf; pub mod patatras; pub mod plouf; pub mod pop; pub mod zou;
use crate::cadre::*;
type Ouvert = Result<(Decor, Box<dyn Jeu>), String>;
/// `nom` : le dossier de `games/` ; `cle` : celle du record sur le site ; `fichiers` : dans `games/<nom>/rust/`, mis bout à bout
pub struct Carte { pub nom: &'static str, pub cle: &'static str, pub fichiers: fn(u64) -> Vec<&'static str>, pub ouvrir: fn(&[u8], u64, &mut Cadre) -> Ouvert }
pub const JEUX: [Carte; 7] = [
    Carte { nom: "houla", cle: "houla", fichiers: |_| vec!["plateaux.bin", "animaux.bin"], ouvrir: houla::ouvrir },
    Carte { nom: "zou", cle: "zou", fichiers: |_| vec!["zou.bin"], ouvrir: zou::ouvrir },
    Carte { nom: "plouf", cle: "plouf", fichiers: |_| vec!["rives.bin", "formes.bin"], ouvrir: plouf::ouvrir },
    Carte { nom: "patatras", cle: "skate", fichiers: |g| vec!["parc.bin", patatras::ANIMAUX[(g % 5) as usize]], ouvrir: patatras::ouvrir },
    Carte { nom: "paf", cle: "padel", fichiers: |_| vec!["paf.bin"], ouvrir: paf::ouvrir },
    Carte { nom: "pop", cle: "pop", fichiers: |_| vec!["complet.bin"], ouvrir: pop::ouvrir },
    Carte { nom: "gloups", cle: "gloups", fichiers: |_| vec!["complet.bin"], ouvrir: gloups::ouvrir },
];
