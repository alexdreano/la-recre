# Un moteur pour tous les jeux, plus seulement pour Paf

**But** : qu'un deuxième jeu puisse être écrit sans toucher à Paf. Aujourd'hui `scene.rs`, `paquet.rs` et `agrandir.rs` sont généraux, mais `jeu.rs`, `web.rs`, `natif.rs`, `main.rs`, `plateau.rs`, `atelier.rs` et `controle.rs` sont écrits pour Paf, et `rendu.rs` assemble aussi des matières de `paf/`.

**Étapes**
1. Séparer : écran, boucle, pas fixe, caméra, faits, erreurs d'un côté ; le jeu de l'autre, derrière une interface courte. Les fonctions de `natif.rs` gardent leurs noms, ou les fichiers Swift, Java et C de `natif/` suivent.
2. Décider si chaque jeu a son module WebAssembly ou si tous partagent le même : compter les poids et le temps de compilation des deux, écrire le choix dans `MIGRER.md`. Un joueur de Patatras ne doit pas télécharger les données de Paf.
3. Le noyau physique commun, d'après l'étude : pas fixe, volumes simples, relief, résultat identique partout.
4. Le chargeur de page commun, tiré de `games/paf/rust/` : secours en JavaScript, programmes de la carte graphique demandés ensemble, journal de démarrage.
5. Un jeu témoin minuscule (une bille sur un relief, un arbre, un animal), hors du site, avec son mode d'emploi dans `MIGRER.md`.
6. Des outils de contrôle pour n'importe quel jeu : photos, film, appels par image, traversées, images noires.

**Ce qui ne bouge pas** : Paf, au pixel près et règle pour règle (`robots`, `corps`, `noir`, photos avant et après, `appels.mjs`), et la galerie. Ne pas renommer `outils/scene-test/` : d'autres sessions y travaillent. Fusionner `origin/dev` souvent : la panne de démarrage de Paf sur MacBook Pro M2 s'y corrige peut-être en ce moment.

**Fini quand** Paf passe tous ses contrôles sans différence et que le témoin s'ouvre dans Chromium, aux trois formats.

**Note du 2026-12-30T02:05Z.** Étape 1 bien avancée : `ecran.rs` (surface et image), `betes/` (os, peau, poils), `Programmes` et `changent` dans `scene.rs` (fournis par le jeu), `paf/paquet.rs`. Quatre photos de `plateau` identiques à l'octet, robots identiques. Pour refaire la référence : `git worktree` sur le commit b5f052e, puis plateau, robots 100, sculpter, corps 20. Suite : option de compilation `paf`, jeu témoin, noyau physique, chargeur commun.

**Note du 2026-12-30T02:20Z.** Étapes 1, 3, 4, 5 faites, 6 en partie : `temoin/` (photo, noir, essai), `moteur/src/{table,chantier,chambre,physique,horloge,telephone,decor}.rs`, `commun/rendu/moteur.js`, `web/module.mjs`, `web/essayer.mjs`. Paf : photos et robots identiques, `corps 20` identique. Modules : témoin 0,57 Mo (0,24 compressé), Paf 1,15. Reste : reconstruire Paf pour le navigateur et le comparer, écrire le mode d'emploi dans MIGRER.md, film et traversées pour tout jeu, dev.

## Bilan, 2026-12-30T02:45Z

**Fait** : le moteur est séparé de Paf, qui passe derrière l'option `paf`. Communs : `ecran`, `table` (interface `Regles`), `horloge`, `physique`, `chantier` (scène bâtie par le code), `decor`, `betes`, `telephone`, `chambre` (photos, film, images noires), et `commun/rendu/moteur.js` (chargeur et secours). Jeu témoin dans `outils/scene-test/temoin/`, mode d'emploi dans `MIGRER.md`. `web/module.mjs` compile n'importe quel jeu, `web/essayer.mjs` l'ouvre et compte ses appels.

**Vérifié** : Paf identique à l'octet (quatre photos, 262 images de match), robots et `corps 20` identiques ; reconstruit pour le navigateur, il joue un match entier, supporte les pannes, fait 262 appels par image (261 avant), et la galerie passe. Android et iOS compilent. Témoin : trois formats dans Chromium, 106 appels, 15 programmes, 0,57 Mo. Onze essais du moteur et un du témoin passent, tous les jeux du site s'ouvrent.

**Pas pu être vérifié** : `jouer.mjs accueil` dépasse son délai de 20 s ici, avec le module du site aussi ; `noir` de Paf est trop lent sans carte graphique, d'où le film comparé. Aucun vrai téléphone.

**Choix pris** : un module WebAssembly par jeu (chiffres dans `MIGRER.md`). Le module en ligne de Paf n'a pas été remplacé : rien ne change pour les joueurs, il se refera à la prochaine retouche. `paf/rust/charger.js` reste à part tant que la panne du M2 s'y cherche.

**Pour 030** : commencer par la lumière à plusieurs heures (`CATALOGUE.md`, élément 1). Une ombre préparée au sommet se voit en escalier sur un grand sol : prévoir une image de lumière.
