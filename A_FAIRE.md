# À faire

Ce qui reste, en une ligne chacun. Quand c'est fait, retirer la ligne ; quand quelque chose est remis à plus tard, l'ajouter.

**À corriger**
- Paf en Rust ne démarre pas sur un MacBook Pro M2 (« trop long ») : lire le journal « v2 » dans la bande en haut du jeu.

**À mesurer**
- Paf JS contre Paf JS allégé, sur ordinateur et sur téléphone. Décider ensuite si l'allégé devient la norme des jeux JS.
- Paf en Rust sur un vrai iPhone : images par seconde, puis dix minutes de jeu.
- Paf en Rust : dire si les écrans noirs au smash ont disparu, et quelle caméra garder sur téléphone (la troisième, derrière l'épaule, est un essai).
- Patatras en Rust sur un vrai téléphone et un vrai ordinateur : démarrage, images par seconde, dix minutes de jeu, roulement et bruitages à l'oreille.
- Plouf en Rust sur un vrai téléphone et un vrai ordinateur : démarrage, images par seconde, dix minutes de jeu, et l'accord entre bond et note à l'oreille.
- Fluidité des jeux Rust (30 décembre) : ouvrir Patatras, Plouf et Zou, jouer une minute, regarder si ça saccade ; dans la console, `localStorage['patatras:finesse']` (ou `plouf:`, `zou:`) donne le cran gardé : rien (`undefined`), c'est l'image la plus fine ; sinon, plus le premier nombre est grand, plus l'appareil a peiné.
- Clac, Pfiou et Ouste en Rust à côté de leur « JS allégé », sur un vrai ordinateur et un vrai téléphone (Safari compris) : démarrage, images par seconde, dix minutes de jeu. Décider ensuite quelle version garder ; la vignette et les trois scènes sont encore celles du JavaScript.
- Zou en Rust sur un vrai téléphone et un vrai ordinateur : démarrage, images par seconde, dix minutes de vol, mémoire, et si les anneaux tout proches gênent la vue.

**Paf en Rust**
- Ombre sous les pieds, grillage qui vibre, sons selon la force du coup.
- Queue encore trop vive pendant quelques gros coups.
- Les trois autres lieux : serre, aurore, océan.
- La visière des animaux.
- Le moteur natif dans l'application Android.

**En fond, dans le cloud**
- Le moteur Rust pour Chut, Scritch, Badaboum et Boing, et le fonds commun de décors et d'animaux : `node outils/fond/file.mjs` dit où ça en est.
