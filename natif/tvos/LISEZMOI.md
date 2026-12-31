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
| `App/` | `Accueil.swift` (choix du jeu), `EcranJeu.swift` (la couche Metal et l'horloge), `Surimpression.swift` (fiches et tableau de bord, d'après la `Vue` du salon), `Commandes.swift` (télécommande, manette, clavier), `Sono.swift` (sortie audio, décodage des musiques) |
| `moteur.sh` | lancé par Xcode : construit le salon, puis range dans l'application les fichiers des jeux qu'il connaît et leur fiche tirée de `projets.json` |
| `icones.py` | refait l'icône en couches et l'image du haut de l'écran d'accueil |

## Ajouter un jeu

Ses règles et son image doivent être en Rust, sans rien du navigateur hors de `web.rs` : `vue::ouvrir(fichier, graine)` et `Regles` (`moteur/src/table.rs`), comme Zou ; ou, pour un décor relevé, `ouvrir` et `Regles` du socle `vivant/`, comme Pop : le salon dessine les deux (`Decor` et `Image` dans `cadre.rs`). Ensuite, un fichier dans `salon/src/jeux/`, une ligne dans `JEUX` (`mod.rs`), et un essai dans `salon/tests/seances.rs`. L'application le montre toute seule, à sa place dans `projets.json`.

**Une règle ou un bruit changés dans `rust/jeu.js` ou `musique.js` se recopient dans `salon/src/jeux/`**, et inversement.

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

Pas encore fait : l'envoi sur TestFlight (`scripts/publie.sh` ne connaît que l'iPhone et Android), Game Center, un essai sur une vraie Apple TV.
