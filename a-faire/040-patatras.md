# Patatras dans le moteur Rust

**But** : Patatras refait dans le moteur Rust en suivant `outils/scene-test/MIGRER.md` de bout en bout, écran d'accueil, vignette, scènes et image de cube comprises. Il garde son nom, son adresse et ses records.

**Ce qui fait le jeu, à garder** : l'animal tiré au hasard, les figures, les grinds, le jeu libre sans chronomètre, les chutes qui font rire, le parc fleuri au matin, au couchant et le soir.

**Ce qui demandera le plus de soin** : la planche sur le relief (`plan.js` dit tout ce qu’elle touche, le décor le suit), les pieds qui restent dessus, la chute en corps souple, les lampions du soir. Sauvegardes : `skate:record` et `skate:moment`.

**Permis** : `games/patatras/`, le moteur, le fonds commun, ses images dans `portail/img/`, sa fiche dans `projets.json` et `chiffres/noms.js`, la documentation. Les autres jeux ne changent pas. Le jeu JavaScript reste, comme secours.

**Fini quand** les sept étapes de `MIGRER.md` sont passées et que le jeu est sur `dev`. Trop long pour un passage : avancer étape par étape, une note à chaque fois. Ce qui demande un vrai téléphone ou une oreille va dans `A_FAIRE.md`, « À mesurer ».
