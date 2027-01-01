# L'application Apple TV

Une Apple TV n'affiche pas de page web : cette application n'en contient aucune. Les jeux sont ceux du moteur Rust, dessinés avec Metal ; l'accueil et les fiches sont en SwiftUI. Il faut Xcode, son simulateur tvOS et [Rust](https://rustup.rs).

```bash
open natif/tvos/LaRecre.xcodeproj       # puis choisir une Apple TV et lancer
cd outils/scene-test/salon
cargo test --profile rapide             # chaque jeu mené comme à la télécommande : accueil, partie, pause, fin, records
cargo run --profile rapide -- partie houla dossier 20   # photos et son d'une partie, sans téléviseur
```

| Où | Quoi |
|---|---|
| `outils/scene-test/salon/` | **le salon** : tous les jeux prêts, sans page. `son.rs` fabrique les bruits et joue les musiques ; `cadre.rs` tient fiches, commandes, pause et records ; `jeux/<jeu>.rs` reprend le déroulé de `games/<jeu>/rust/jeu.js` et `musique.js` ; `porte.rs` et `include/salon.h` sont les fonctions C |
| `App/` | `Accueil.swift` (l'accueil et l'écran de recherche), `Rangees.swift` (ce que contient chaque rangée, derniers joués et favoris), `Recherche.swift` (la recherche du site, recopiée), `EcranJeu.swift` (la couche Metal et l'horloge), `Surimpression.swift` (fiches et tableau de bord, d'après la `Vue` du salon), `Commandes.swift` (télécommande, manette, clavier), `Sono.swift` (sortie audio, décodage des musiques) |
| `moteur.sh` | lancé par Xcode : construit le salon, puis range dans l'application les fichiers des jeux qu'il connaît et leur fiche tirée de `projets.json` |
| `icones.py` | refait l'icône en couches et l'image du haut de l'écran d'accueil |

## Ajouter un jeu

Ses règles et son image doivent être en Rust, sans rien du navigateur hors de `web.rs` : `vue::ouvrir(fichier, graine)` et `Regles` (`moteur/src/table.rs`), comme Zou ; ou, pour un décor relevé, `ouvrir` et `Regles` du socle `vivant/`, comme Pop : le salon dessine les deux (`Decor` et `Image` dans `cadre.rs`). Ensuite, un fichier dans `salon/src/jeux/`, une ligne dans `JEUX` (`mod.rs`), et un essai dans `salon/tests/seances.rs`. L'application le montre toute seule, à sa place dans `projets.json`.

Le plus simple est de partir du jeu déjà branché qui ressemble le plus :

| Modèle | Pour un jeu qui |
|---|---|
| `hop.rs` | change de lieu (`Cadre::aller`, `quitter_lieu`, `arriver`), joue des musiques enregistrées (`son::Disque`), a des niveaux à ouvrir (`Bouton::ferme`, `etoiles`, `couleur`) |
| `splatch.rs` | se touche du doigt (`Curseur` : la main va au manche ou au pouce, et se pose sur un `aimant`), fabrique sa musique note à note (`Mesure`) |
| `scritch.rs`, `cling.rs`, `toctoc.rs` | pose et range des choses : une « boîte » ouverte avec la seconde action (`Phase::Choix`) porte les réglages que le site met en boutons |
| `psst.rs`, `dodo.rs` | va d'un objet à l'autre à la croix (`Pas`), avec une étagère en bas (`Vue::etagere`) |
| `ouste.rs`, `clac.rs` | a ses propres écrans, des dialogues et des cartes : les faits du moteur deviennent des fiches |
| `froufrou.rs` | fait essayer en passant dessus (`option`), lit ses fichiers un par un (`Cadre::dossier`) |
| `pop.rs`, `gloups.rs` | se joue d'un bout à l'autre sans changer de lieu |

- `Image::Vivant(&mut partie)` : pour tout jeu du socle `vivant/`, ses propres passes et ses vues dans une image comprises.
- `Phase::Choix` : une fiche ouverte en pleine partie (un cadeau, une carte). Ses boutons arrivent dans `choix`, Retour y devient « retour ». `Bouton::image` y pose une image de `games/<jeu>/img/`, ou une case d'une planche.
- `Cadre::vue.etiquettes` : un petit mot ou une barre qui suit un objet. `Cadre::relire` lit ce que le site garde en JSON.
- Chaque jeu a ses essais dans `salon/tests/seances.rs` : `tour`, puis une partie menée par son robot jusqu'à la fin, puis ce qu'il garde. Ils passent sans carte graphique ni Mac ; les photos et l'application, elles, se regardent sur un Mac.
- L'application ouvre un jeu sur un fil et le dessine sur un autre : rien de ce que la partie garde ne doit rester dans un `thread_local!`.
- Les mots de Pfiou, Ouste et Clac, les dessins d'Ouste et l'ordre des vignettes de Froufrou viennent des fichiers du site. Après un changement dans `games/<jeu>/textes.js`, `icones.js` ou `thumbs.js` : `node natif/tvos/mots.mjs`.

**Une règle ou un bruit changés dans `rust/jeu.js` ou `musique.js` se recopient dans `salon/src/jeux/`**, et inversement.

## L'accueil

- Les rangées viennent de `projets.json` : `ajoute` pour les cinq nouveautés, l'ordre du fichier pour « Notre choix », `tags` pour les catégories (`CATEGORIES`, dans `Rangees.swift`). Un nouveau jeu s'y range tout seul si l'une de ses étiquettes y est déjà.
- Derniers joués et favoris gardent les clés du site (`recre:vus`, `recre:favoris`).
- Après un changement de `portail/recherche.js`, le recopier dans `Recherche.swift`, puis `natif/tvos/essai-recherche.sh` compare les deux sur un millier de mots. Les familles de mots, elles, sont lues dans le fichier du site.
- Seul le Swift change ? `xcodebuild … SALON_PRET=chemin/libsalon.a` reprend un salon déjà construit.
- Essayer : `-recherche YES -cherche chat` ouvre la recherche sur ce mot.

## Commandes

| | Télécommande | Manette | Clavier |
|---|---|---|---|
| diriger | le pouce posé sur la surface, comme un manche | joystick gauche ou croix | flèches |
| action | clic | A | Espace, Entrée |
| seconde action (flip, lob) | lecture/pause | B | F |
| en plus | | X (attraper), Y (caméra) | G, V |
| pause, retour | Retour | Menu | Échap |

Les records gardent les noms du site (`houla:etoiles`…), dans les réglages de l'application ; ils ne se partagent pas encore entre appareils.

Essayer : les arguments `-jeu houla` ouvrent un jeu, `-robot 0.8` le fait jouer tout seul. Au simulateur, les flèches, Entrée et Échap du clavier suffisent.

À la première ouverture d'un jeu, la carte graphique traduit ses programmes : plusieurs à la fois, ceux de la première image d'abord, le reste pendant l'accueil (`moteur/src/fils.rs`). Chronométrer, dans `outils/scene-test/salon` : `cargo run --profile rapide -- ouvrir boing`. L'appareil garde les traductions : la deuxième fois ne mesure plus rien.

Les 32 jeux y sont. Ce que le site a en plus : les photos de l'album de Froufrou, les portraits de celui de Dodo, l'image à enregistrer et les dessins gardés d'une fois à l'autre de Scritch, les petites surprises à toucher de Psst.

Pas encore fait : Game Center, l'envoi automatique depuis `dev` (sur TestFlight, à la main : voir « L'Apple TV » dans [../LISEZMOI.md](../LISEZMOI.md)).
