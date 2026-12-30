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
