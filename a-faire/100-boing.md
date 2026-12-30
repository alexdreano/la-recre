# Boing dans le moteur Rust

**But** : Boing refait dans le moteur Rust en suivant `outils/scene-test/MIGRER.md` de bout en bout, écran d'accueil, vignette, scènes et image de cube comprises. Il garde son nom, son adresse et ses records.

**Ce qui fait le jeu, à garder** : les dix-huit trous, l'animal en balle, seul ou jusqu'à quatre, les étoiles, les pointillés qui disent vrai, les trois parcours.

**Ce qui demandera le plus de soin** : roulement et machines : `parcours.mjs` prouve que chaque trou se finit dans le par ; son équivalent en Rust doit prouver la même chose. La caméra ne traverse pas les grosses machines.

**Permis** : `games/boing/`, le moteur, le fonds commun, ses images dans `portail/img/`, sa fiche dans `projets.json` et `chiffres/noms.js`, la documentation. Les autres jeux ne changent pas. Le jeu JavaScript reste, comme secours.

**Fini quand** les sept étapes de `MIGRER.md` sont passées et que le jeu est sur `dev`. Trop long pour un passage : avancer étape par étape, une note à chaque fois. Ce qui demande un vrai téléphone ou une oreille va dans `A_FAIRE.md`, « À mesurer ».
