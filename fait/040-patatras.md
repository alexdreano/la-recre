# Patatras dans le moteur Rust

**But** : Patatras refait dans le moteur Rust en suivant `outils/scene-test/MIGRER.md` de bout en bout, écran d'accueil, vignette, scènes et image de cube comprises. Il garde son nom, son adresse et ses records.

**Ce qui fait le jeu, à garder** : l'animal tiré au hasard, les figures, les grinds, le jeu libre sans chronomètre, les chutes qui font rire, le parc fleuri au matin, au couchant et le soir.

**Ce qui demandera le plus de soin** : la planche sur le relief (`plan.js` dit tout ce qu’elle touche, le décor le suit), les pieds qui restent dessus, la chute en corps souple, les lampions du soir. Sauvegardes : `skate:record` et `skate:moment`.

**Permis** : `games/patatras/`, le moteur, le fonds commun, ses images dans `portail/img/`, sa fiche dans `projets.json` et `chiffres/noms.js`, la documentation. Les autres jeux ne changent pas. Le jeu JavaScript reste, comme secours.

**Fini quand** les sept étapes de `MIGRER.md` sont passées et que le jeu est sur `dev`. Trop long pour un passage : avancer étape par étape, une note à chaque fois. Ce qui demande un vrai téléphone ou une oreille va dans `A_FAIRE.md`, « À mesurer ».

**Note du 2026-12-30T04:14Z.** Étape 2 (règles) faite : `outils/scene-test/patatras/` (`plan.rs`, `chute.rs`, `regles.rs`, `robot.rs`). `patatras robots 120` : 0 faute (rien ne se traverse, rien ne se coince) ; `patatras-js.mjs` rejoue les mêmes touches dans le vrai jeu : 23 suites sur 24 identiques jusqu'à la première chute, chutes 98 contre 95. La 24e : le JavaScript accepte ou non un saut lâché 0,05 s trop tôt selon un arrondi ; en Rust le délai est de 4 pas (0,0375 s). Corrigé en passant : un bras ou un pied restait coincé dans un mur pendant la chute. `Jeu.pose` attend du dessin les 13 articulations au moment de tomber.
Étape 1 (photos) : celles de `etude/patatras.webp` suffisent pour commencer ; refaire les mêmes angles pour comparer à la fin.
Suite : étape 3, le parc (`patatras/src/lieu.rs`) avec le fonds commun, puis l'animal sur la planche.

**Note du 2026-12-30T04:23Z.** Étape 3 commencée : le parc entier est bâti (`patatras/src/lieu.rs`, `peinture.rs`, `matieres.wgsl`) et photographié aux trois heures, sans animal. Dans `patatras/` : `cargo run --profile rapide -- lieu photos 0 1 2` (une minute ; `GARDE=1` pour ne pas rebâtir, `VUE=place`). Compté : décor 4,8 Mo comprimé, 104 000 images de feuilles, 245 zones dont 30 à 125 à l'écran, 37 à 133 dessins, 9 programmes ; la peinture (3072 × 2048) n'est pas encore dans un fichier.

Prochaine étape précise :
1. `patatras/src/pose.rs` : l'animal sur la planche, d'après `animate()` et `Animal.pose` (`games/patatras/jeu.js`, `perso.js`). Pieds imposés sur la planche, genoux et coudes par deux os, flips (`Figure::geste`), prises, glisses ; donner `Jeu.pose` (13 points, ordre dans `chute.rs`) et, pendant la chute, l'inverse : des 13 points vers les os. Les cinq animaux et leurs tenues existent (`sculpter_en`, exemple dans `fonds/src/main.rs`). L'écharpe : quatre os à partir de `TRAINE`, à mener par `physique::Fil`.
2. `planche.rs` : planche d'après `planche.js` (trois décors), roues qui tournent.
3. La caméra de `camera()` ; sur téléphone, voir l'animal de trois quarts et non de dos.
4. Effets : poussière, étoiles, étincelles, pétales, jets du bassin.
5. `web.rs` et la page `games/patatras/rust/`, sur le modèle du témoin.

À surveiller : fichier sous 6 Mo hors musique et 350 appels (133 dessins vus de haut, chacun avec sa liaison : regrouper si besoin) ; ombre du mur sur la fresque absente ; murets de l'escalier à regarder de près ; peinture du sol à comprimer (aplats).

**Note du 2026-12-30T05:05Z.** Étapes 3 et 4 faites. Dans `outils/scene-test/patatras/` : `batir` puis `animaux` écrivent `web/*.bin`, à copier dans `games/patatras/rust/` ; `photo dossier renard 1 roule pres` photographie un moment (liste dans SCENES). Module web : `PW=… node web/module.mjs patatras ../../games/patatras/rust` (il faut wasm-bindgen-cli 0.2.131, binaryen@124 et playwright dans PW). La page est `games/patatras/rust/jeu.js`, choisie par défaut par `main.js`, JavaScript en secours (`?moteur=js` le force).
Vérifié dans Chromium : 291 appels debout, 323 sur ordinateur, 334 couché ; 26 programmes ; touches, saut, flip, pause, rotation, retour au départ, quitter ; secours sans WebGPU et avec un fichier abîmé ; robots sans faute ; paquet des applications.
Poids : parc 5,0 Mo, animal 0,3 Mo (un seul par visite), moteur 0,78 Mo (0,32 comprimé).
Suite : étape 5 (comparer à Chut, Miam, Hop et à l'ancien), étape 6 (vignette, trois scènes, cube, miniatures), étape 7 (CLAUDE.md, A_FAIRE.md, puis dev).

## Bilan, 2026-12-30T05:20Z

**Fait.** Patatras tourne dans le moteur Rust, par défaut, à la même adresse, avec ses records ; le JavaScript reste en secours. Parc, cinq animaux et leurs tenues, planches, figures, prises, chute en peluche, redressement, poussière, étoiles, pétales, jet du bassin. Nouvelles vignette, scènes et image de cube. Publié sur dev (27ca016).

**Vérifié.** Robots : 180 parties de deux minutes, 0 faute (rien ne se traverse ni ne se coince). 200 images dessinées, aucune noire. Dans Chromium : démarrage aux trois formats, 323 appels par image sur ordinateur, 233 debout, 334 couché (plafond 350), 26 programmes ; touches, saut, flip, pause, rotation, retour au départ, quitter ; secours JavaScript sans WebGPU et avec un fichier abîmé. Les 31 jeux s'ouvrent, vérificateur vert, paquet des applications assemblé.

**Pas pu être vérifié.** Images par seconde, vrai téléphone, sons à l'oreille : noté dans A_FAIRE.md. Le jeu Rust n'a pas été joué au doigt : le joystick reprend le code de la version JavaScript, seul son affichage a été vu.

**Choix pris.** Caméra plus de côté sur téléphone, pour voir le visage. Un seul animal est téléchargé par visite. Poids de la première visite : environ 5,6 Mo hors musique. L'image du cube ne se refait plus avec cubes.mjs mais avec « patatras habiller ».

**Corrigé dans le fonds commun.** Semelle des baskets ouverte par-dessous ; feuillages rangés sur une même grille (un tiers d'appels en moins). Paf n'a pas été recompilé avec ces changements : ses essais sont à refaire à sa prochaine compilation.

**Reste imparfait.** La peinture usée du sol paraît un peu carrelée de très près ; pas d'ombre du mur sur la fresque.
