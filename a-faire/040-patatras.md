# Patatras dans le moteur Rust

**But** : Patatras refait dans le moteur Rust en suivant `outils/scene-test/MIGRER.md` de bout en bout, écran d'accueil, vignette, scènes et image de cube comprises. Il garde son nom, son adresse et ses records.

**Ce qui fait le jeu, à garder** : l'animal tiré au hasard, les figures, les grinds, le jeu libre sans chronomètre, les chutes qui font rire, le parc fleuri au matin, au couchant et le soir.

**Ce qui demandera le plus de soin** : la planche sur le relief (`plan.js` dit tout ce qu’elle touche, le décor le suit), les pieds qui restent dessus, la chute en corps souple, les lampions du soir. Sauvegardes : `skate:record` et `skate:moment`.

**Permis** : `games/patatras/`, le moteur, le fonds commun, ses images dans `portail/img/`, sa fiche dans `projets.json` et `chiffres/noms.js`, la documentation. Les autres jeux ne changent pas. Le jeu JavaScript reste, comme secours.

**Fini quand** les sept étapes de `MIGRER.md` sont passées et que le jeu est sur `dev`. Trop long pour un passage : avancer étape par étape, une note à chaque fois. Ce qui demande un vrai téléphone ou une oreille va dans `A_FAIRE.md`, « À mesurer ».

**Note du 2026-12-30T04:14Z.** Étape 2 (règles) faite : `outils/scene-test/patatras/` (`plan.rs`, `chute.rs`, `regles.rs`, `robot.rs`). `patatras robots 120` : 0 faute (rien ne se traverse, rien ne se coince) ; `patatras-js.mjs` rejoue les mêmes touches dans le vrai jeu : 23 suites sur 24 identiques jusqu'à la première chute, chutes 98 contre 95. La 24e : le JavaScript accepte ou non un saut lâché 0,05 s trop tôt selon un arrondi ; en Rust le délai est de 4 pas (0,0375 s). Corrigé en passant : un bras ou un pied restait coincé dans un mur pendant la chute. `Jeu.pose` attend du dessin les 13 articulations au moment de tomber.
Étape 1 (photos) : celles de `etude/patatras.webp` suffisent pour commencer ; refaire les mêmes angles pour comparer à la fin.
Suite : étape 3, le parc (`patatras/src/lieu.rs`) avec le fonds commun, puis l'animal sur la planche.
