# Passer un jeu dans le moteur Rust

Décision de l'utilisateur, 30 décembre 2026 : **Rust devient le moteur normal de La Récré.** Ordre : Patatras, Plouf, Zou, Chut, Scritch, Badaboum, Boing. L'agent de fond (`outils/fond/LISEZMOI.md`) s'en charge, un jeu à la fois, après le socle commun. Le but n'est pas de copier le JavaScript mais de faire **plus beau, plus juste, plus fluide**, sans perdre ce qui fait le jeu.

## Ce qui ne change pas

- **L'adresse, le nom, le record, les réglages gardés.** Un jeu passé en Rust reste `games/patatras/` et s'appelle « Patatras » : plus de « Rust » dans un titre, une carte ou une étiquette.
- **L'idée, les règles, les gestes et la difficulté.** Une nouveauté seulement si elle est nécessaire : un défaut à corriger, ou un manque que le nouveau moteur rend visible. La dire dans le bilan.
- **Le contrat** (`start`, `etat`, `bilan`, `pause`… dans `CLAUDE.md`), les fiches, les sons et la musique en JavaScript : le moteur dit ce qui se passe (`faits`), la page joue le son.
- **Le jeu en JavaScript reste dans le dossier, comme secours** : sans WebGPU, à la moindre erreur ou si le démarrage traîne, il prend le relais tout seul.

## Les étapes

Une étape = un essai qui passe, un commit, une note dans la file.

1. **Regarder.** Lire tout le jeu. Photographier la version actuelle, chaque lieu et chaque moment, en plein jeu : ordinateur, 844 × 390, 390 × 844. Écrire la liste de ce qui est réussi (à garder), de ce qui cloche (à corriger) et de ce qui existe déjà dans le fonds commun.
2. **Les règles, sans image.** Pas de temps fixe, hasard à graine, même résultat partout. Des robots de trois adresses jouent en Rust et en JavaScript : durées, scores et échecs doivent se ressembler. Un contrôle dit si quelque chose se traverse, se coince ou sort du monde.
3. **L'image.** Tout ce qui peut venir du fonds commun en vient, réglé pour ce lieu. Ce qui est nouveau et réutilisable entre dans le fonds, pas dans le jeu. Suivre « Le standard » de `CLAUDE.md`.
4. **La page.** `games/<jeu>/rust/`, comme `games/paf/rust/`, choisi par défaut, JavaScript en secours. Clavier et doigt, pause, reprise, rotation, record, revanche, sans réseau, et dans le paquet des applications.
5. **Comparer.** Mêmes moments, photo contre photo, avec l'ancien jeu et avec `games/chut/`, `games/miam/`, `games/hop/`. Plus pauvre quelque part : pas fini.
6. **L'habiller.** Écran d'accueil du jeu, vignette (`portail/img/`, 1100 × 688), trois scènes, image de cube, miniatures, toutes prises dans le nouveau moteur et jugées en petit au milieu des autres.
7. **Livrer.** `CLAUDE.md` (tableau, « Tester un changement »), `A_FAIRE.md`, puis `dev`.

## Tenir la vitesse

Repères à noter avant et après, sans carte graphique : appels par image (Paf : environ 265 debout), dessins, triangles, octets envoyés, programmes à traduire au premier démarrage, poids. Plafonds : **350 appels par image, 6 Mo par jeu hors musique** ; le premier démarrage ne doit pas demander plus de programmes que Paf (45), et moins si possible, car c'est ce qui fait attendre. Rien ne s'alloue pendant une image. Au repos (pause, onglet caché), rien ne se calcule. Un dépassement se paie ailleurs ou se réserve à l'ordinateur.

## Le fonds commun

Relevé du 30 décembre 2026 sur les sept jeux, hors fichiers communs : chacun a son propre `formes.js` ou `bois.js` qui refait presque les mêmes outils.

| Refait dans | Quoi |
|---|---|
| 5 jeux | feuillages (`Feuilles`), bruit des matières, pose d'une pièce, planche de feuilles ou de bois |
| 4 jeux | fourrure, nappes, pièces peintes |
| 3 jeux | liseré de lumière, matières greffées, image finale, tiges, tubes, pavés arrondis |

Ce sont les mêmes noms, **pas forcément les mêmes dessins** : à comparer image contre image. Le moteur en a déjà une bonne part : `modeles/decor/feuille.rs` (seize feuilles et fleurs), `forme.rs` (pavés, pièces tournées, tubes), `lumiere.rs` (lumière préparée d'avance), `modeles/corps.rs` et `especes.rs` (neuf animaux), `commun/pelage.wgsl`. **`CATALOGUE.md` est l'étude de référence** : liste ordonnée des éléments à construire, physique, charte, comptages, et photos dans `etude/`. À lire avant de commencer un jeu.

**Harmoniser n'est pas uniformiser** : mêmes arbres, mêmes animaux, même façon de tenir la lumière, mais chaque jeu garde son lieu, son heure, ses deux ou trois couleurs et quelques objets à lui.
