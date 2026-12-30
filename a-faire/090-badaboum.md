# Badaboum dans le moteur Rust

**But** : Badaboum refait dans le moteur Rust en suivant `outils/scene-test/MIGRER.md` de bout en bout, écran d'accueil, vignette, scènes et image de cube comprises. Il garde son nom, son adresse et ses records.

**Ce qui fait le jeu, à garder** : la grue, 18 objets, trois par terre et tout s'écroule, une hauteur en mètres, du jardin aux étoiles.

**Ce qui demandera le plus de soin** : l’empilement : stable quand il doit l’être, sans tremblement ni objet qui s’enfonce, même à trente objets ; formes d’appui et dessin aux mêmes mesures (`catalogue.js`). La difficulté reste celle d’aujourd’hui.

**Permis** : `games/badaboum/`, le moteur, le fonds commun, ses images dans `portail/img/`, sa fiche dans `projets.json` et `chiffres/noms.js`, la documentation. Les autres jeux ne changent pas. Le jeu JavaScript reste, comme secours.

**Fini quand** les sept étapes de `MIGRER.md` sont passées et que le jeu est sur `dev`. Trop long pour un passage : avancer étape par étape, une note à chaque fois. Ce qui demande un vrai téléphone ou une oreille va dans `A_FAIRE.md`, « À mesurer ».
