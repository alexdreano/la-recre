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
- Les vingt-sept jeux dessinés par le théâtre, sur un vrai téléphone et dans Safari : démarrage, images par seconde, dix minutes de jeu, chaleur. Les vignettes et les scènes de la liste sont encore celles du JavaScript.
- Zou en Rust sur un vrai téléphone et un vrai ordinateur : démarrage, images par seconde, dix minutes de vol, mémoire, et si les anneaux tout proches gênent la vue.
- L'application en mode avion sur un vrai iPhone et un vrai Android : ouvrir cinq jeux jamais ouverts, avec leur musique.
- Du doigt sur « Jouer » à l'écran de départ, sur un vrai téléphone : Hop, Fonce, Dodo. Au-delà de deux secondes, étudier un moteur gardé en vie d'un jeu à l'autre (gros chantier).
- Musique allégée : écouter 96 et 80 kbit/s à côté de l'actuelle, puis décider (134 Mo aujourd'hui, 97 Mo en 80).

**Paf en Rust**
- Ombre sous les pieds, grillage qui vibre, sons selon la force du coup.
- Queue encore trop vive pendant quelques gros coups.
- Regarder la serre, l'aurore et l'océan sur un vrai appareil : fluidité, Safari, et les applications iPhone et Android (deux fichiers à ouvrir au lieu d'un).
- La visière des animaux.
- Le moteur natif dans l'application Android.

**Les jeux dessinés par le théâtre**
- Animaux sculptés comme à Paf dans les autres jeux : seuls Clac et Ouste ! les ont, chaque jeu a ses propres animaux et gestes.

**Apple TV** (`natif/tvos/LISEZMOI.md`)
- Sur une vraie Apple TV : images par seconde, télécommande (le pouce comme manche, les pas dans les fiches), manette, son à l'oreille.
- Les vingt-sept autres jeux, à mesure que leurs règles et leurs scènes passent en Rust.
- L'envoi sur TestFlight ; les records partagés entre appareils.

**La galerie**
- L'atelier d'images sur un vrai téléphone : pincer, enregistrer, partager, et la mémoire sur un ancien iPhone.

**En fond, dans le cloud**
- Scènes construites plus vite : Fonce, Dodo, Toc Toc, Vroum, Ouste, Dring.
- La galerie : émotions, accessoires et pelages dans le moteur ; la page les affichera dès qu'il les annonce.
- Le moteur Rust pour Chut, Scritch, Badaboum et Boing, et le fonds commun de décors et d'animaux : `node outils/fond/file.mjs` dit où ça en est.
