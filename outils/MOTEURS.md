# JavaScript ou Rust : ce qu'on a appris

Paf a été fait de quatre façons, les 28 et 29 décembre 2026, pour choisir un moteur. **Choix du 29 décembre : Rust pour les jeux qui le méritent. Depuis le 30 décembre, Rust devient le moteur normal**, et les jeux y passent un à un (`scene-test/MIGRER.md`) ; un nouveau jeu commence toujours en JavaScript. Unity est abandonné. La marche à suivre est dans `CLAUDE.md`, « Quel moteur pour un jeu ».

| | JavaScript | JavaScript allégé | Rust |
|---|---|---|---|
| Idée | tout est calculé dans la page | décor et lumière préparés d'avance, moins de dessins | moteur à nous, en WebAssembly, et Metal sur iPhone |
| Mac Radeon, debout, première scène | 5,0 ms par image | 3,45 ms | pas mesuré dans la même série |
| iPhone, dans Chrome, 60 s | 21 à 22 images/s | 30 à 33 images/s | **jamais mesuré** |
| Dessins par image, debout | 227 | 124 | 84 |
| Triangles par image, debout | 700 000 | 410 000 | 1 190 000 (animaux et décor refaits, plus détaillés) |
| À télécharger, sans musique | 0,3 Mo | 2,2 Mo | 5,6 Mo |
| Lieux | quatre | un, le bord de mer | un, le bord de mer |

**JavaScript** : le plus rapide à écrire, marche partout. Trop lent sur iPhone pour un jeu aussi chargé que Paf.

**JavaScript allégé** : environ moitié plus d'images par seconde sur iPhone, image presque identique, sans changer de moteur. Mais encore loin de 60, et chaque lieu demande sa préparation. Les mesures sur iPhone viennent de la maquette, pas du jeu fini.

**Rust** : la plus belle image et la meilleure physique, refaites pour lui ; rien ne se traverse, et un contrôle le prouve. Sur un Mac, 60 images par seconde (le plafond de l'écran) là où l'allégé en faisait 35, mais les deux n'utilisaient peut-être pas la même carte graphique. Le plus long et le plus cher à faire, premier démarrage plus lent, WebGPU obligatoire (sinon le JavaScript prend le relais), et un MacBook Pro M2 où il ne démarre pas encore. La première version était trop lente dans l'application iPhone ; elle a été allégée depuis, sans nouvelle mesure.

**Unity** : jeu complet et même image, environ 60 images par seconde sur iPhone lors d'un court essai, 8,3 Mo à télécharger. Abandonné par choix : il demande un logiciel et une licence sur l'ordinateur, il est plus lourd, et le moteur Rust est à nous.

Détails et conditions des mesures : [FEUILLE_DE_ROUTE.md](scene-test/FEUILLE_DE_ROUTE.md) et [REFONTE_RUST.md](scene-test/REFONTE_RUST.md).
