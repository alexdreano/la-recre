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

## Écrire un jeu dans le moteur

**Premier jeu passé : Patatras** (`patatras/`), à lire après le témoin. `corps.rs` pose un animal du fonds (pieds collés, membres pliés, chute, queue, écharpe, oreilles, humeurs), `vue.rs` tient caméra et effets (300 points, un seul dessin), `parc.rs` pose le décor, `main.rs` photographie et habille (`chambre::cube` fait l'image du cube), `games/patatras/rust/jeu.js` est la page. Mesuré : 233 appels par image debout, 323 sur ordinateur, 334 couché ; 26 programmes ; 5,0 Mo de parc, 0,3 par animal, 0,32 de moteur comprimé.

**Deuxième jeu passé : Plouf** (`plouf/`), à lire pour un lieu qui défile. `rives.rs` prépare quatre tronçons éclairés avec les bords de leurs voisins, `vallee.rs` les pose à la suite en changeant seulement leur origine ; `heures::passage` donne autant de moments qu'on veut, leurs soleils venant de trois côtés ; `formes.rs` dessine beaucoup d'exemplaires d'une forme en un seul appel (matrice et teinte par exemplaire) ; la matière nommée « mer » reçoit l'image reflétée, `os[…]` lui donne ses réglages. Chrome refuse `fwidth` dans un `switch` et `&&` mêlé à `||` sans parenthèses, que wgpu laisse passer : essayer la page tôt.

**Troisième jeu passé : Zou** (`zou/`), à lire pour de grands espaces et des pièces fermées. `atelier.rs` pose décor et solides d'un même geste, avec le hasard du JavaScript tiré dans le même ordre : `pareil` compare les solides un à un, donc le jeu est le même par construction. `cuisson.rs` coupe les triangles là où l'ombre commence (taches de soleil nettes sans image du sol), fait rebondir la lumière dans les pièces, et range les petites pièces à la fin pour ne pas les dessiner au loin (`Etat::retraits`). `pays.rs` pose les tronçons, retournés ou non (pas négatif en x, faces « derriere »). Nouveau dans le fonds : matières de maison et de village (`TUILE` à `DORE`), souplesse au vent (lueur négative), `semis.rs` (beaucoup d'exemplaires en un dessin), `Monde::masque` et `frapper`.

Le modèle est [`temoin/`](temoin/) : une bille, un arbre, un renard, sans une ligne de Paf. Le recopier, changer le nom dans `Cargo.toml`, puis remplacer pièce par pièce.

| Fichier du témoin | Rôle |
|---|---|
| `src/lib.rs` | le lieu que la physique touche, la lumière, et `Regles` : `avancer(dt, touches, aspect)`, `etat()`, `faits()`, `tableau()` |
| `src/decor.wgsl` | les matières propres au jeu ; bâti et feuillage viennent de `moteur/src/commun/lieu.wgsl`, le ciel de `ciel.wgsl` |
| `src/web.rs` | la classe `Jeu` offerte à la page, dix fonctions |
| `src/main.rs` | bâtit le fichier du jeu (`batir`), le photographie (`photo`), cherche les images noires (`noir`) |
| `web/index.html` | la page la plus courte possible |

Ce que le moteur donne à tous, dans `moteur/src/` : `chantier.rs` (une scène bâtie par le code, ciel, caméra), `decor.rs` (décor préparé), `betes/` (animaux sculptés), `physique.rs` (relief, volumes, bille, points reliés), `horloge.rs` (pas fixe, hasard rejouable), `heures.rs` (la lumière du moment), `lointains.rs` (nuages, ville, collines), `table.rs` (l'interface), `ecran.rs`, `chambre.rs` (contrôles), `telephone.rs` (application). Paf est derrière l'option `paf` : un autre jeu prend le moteur avec `default-features = false`.

```bash
cd outils/scene-test/temoin
cargo test --profile rapide                                  # la bille ne traverse rien
cargo run --profile rapide -- batir                          # web/temoin.bin, deux secondes
cargo run --profile rapide -- photo dossier 2.4              # les trois formats
cargo run --profile rapide -- film 150 800 450 | ffmpeg -f rawvideo -pix_fmt rgb24 -s 800x450 -r 30 -i - film.mp4
cd .. ; PW=dossier node web/module.mjs temoin temoin/web     # le module du navigateur (npm i binaryen@124 dans PW)
PW=dossier CHROME=/opt/pw-browsers/chromium xvfb-run -a node web/essayer.mjs outils/scene-test/temoin/web/index.html dossier pc
```

- **Un module par jeu.** Mesuré le 30 décembre 2026 : le témoin pèse 0,57 Mo (0,24 compressé), Paf 1,13 (0,45), et chacun se compile en 45 secondes environ dans le cloud. Un seul module pour tous ferait télécharger les règles de sept jeux pour en ouvrir un, et chaque retouche d'un jeu changerait le fichier de tous les autres. Prix à payer : le moteur, environ 0,2 Mo compressé, est téléchargé une fois par jeu.
- **La page** passe par `commun/rendu/moteur.js` : `charger` (programmes demandés ensemble, journal de démarrage, pannes entendues) et `avecSecours` (JavaScript si Rust ne démarre pas). `games/paf/rust/charger.js` en est l'original, gardé tant que la panne du MacBook Pro M2 s'y cherche : **une correction se recopie dans les deux**.
- Les attributs d'une forme sont dans l'ordre que donne `rendu.rs` ; une matière du jeu les lit par leur nom (`e.position`, `e.normale`, `e.couleur`, ou `e.place`, `e.lumiere` pour un décor préparé). Une matière qui fait de l'ombre a aussi une entrée `vsOmbre`. `EXPLIQUE=1` dit où un programme est mal écrit.
- La lumière a jusqu'à trois heures par lieu (`heures.rs`) ; le témoin en change toutes les 20 secondes. L'ombre d'un sol se lit dans une image vue de dessus, relief compris (`Lieu::sol`, `auSol` dans un programme) : préparée aux sommets, elle se verrait en escalier.
- Ce qui existe déjà dans le fonds commun : tableau en tête de `CATALOGUE.md`. Le regarder avant de dessiner quoi que ce soit.

## Le théâtre : un jeu Three.js dessiné par le moteur

Vingt-sept jeux suivent un autre chemin : règles, mise en scène et matières restent en JavaScript, le moteur dessine tout ce que montre la scène Three.js. Rien à réécrire, et les deux versions restent pareilles. Pour un jeu où les calculs eux-mêmes coûtent cher, préférer la méthode ci-dessus.

- **Brancher un jeu** : dans `index.html`, « three » mène à `commun/rendu/three.js` ; dans `main.js`, `await choisirMoteur({ jeu })` puis `await import('./jeu.js')` ; dans `projets.json`, `"moteurs": ["rust", "js"]`. Sans WebGPU, ou à la moindre erreur, le jeu continue avec Three.js.
- **Le pont** : `commun/rendu/theatre.js` remplace le `WebGLRenderer` et envoie une liste d'objets par image. L'éclairage, les ombres (un soleil, et quatre lampes ou autres soleils), les creux et l'image finale sont ceux du moteur ; les réglages de `commun/rendu/image.js` et `lueurs.js` sont repris.
- **Les matières** : `commun/rendu/glsl.js` prépare le GLSL d'une matière, retouches `onBeforeCompile` comprises, et `theatre/src/traduction.rs` le traduit en WGSL (naga). Un morceau de Three.js que le traducteur ne connaît pas se rajoute dans `SOMMETS` ou `POINTS`. Une matière refusée est annoncée dans la console (« théâtre : … ») et n'est pas dessinée.
- **À savoir** : `R.rust` dit au jeu qu'il est dessiné par le moteur. Une photo faite dans un coin de l'écran (`setViewport`) passe par `R.rust.photo(R, scène, caméra, points)`, qui la rend détourée. Une texture de profondeur ne se lit pas : l'écrire dans une image ordinaire (voir `games/splatch/peinture.js`). Pas de `CubeTexture`.
- **Ce qui vient de Paf, pour tous** : rayons et brume du côté du soleil (`rayons`, `finale.wgsl` ; réglés par `scene.userData.rayons`, 0 pour aucun ; Paf, Patatras, Plouf, Zou et Houla ne les demandent pas), couleur du sol rendue dans les creux (`creux.wgsl`), et poussières dans la lumière pour un jeu dont l'air est vide (`choisirMoteur({ jeu, poussieres: { loin } })`, `loin` : distance de la scène à l'œil).
- **Jamais d'image à trous** : l'image se peint à part (`Ecran`, `theatre.js`) et n'arrive à l'écran qu'entière. Tant que des programmes se traduisent, l'écran de chargement reste, puis, en pleine partie, l'image d'avant (0,4 s au plus). `EXPLIQUE=1` dans la page range dans `TROUS` ce qui manquait.
- **Entre deux scènes** : le rond commun est dans `commun/iris.css` ; `volte` (`commun/rendu/camera.js`) dit quand couper au lieu de glisser.
- **Clac, Pfiou et Ouste** ont en plus des matières écrites pour le moteur : `enRust(matiere, programme, reglages)` (`commun/rendu/peintre.js`) relie une matière à un programme de `theatre/src/programmes.wgsl`, et des animaux sculptés (`theatre/src/troupe.rs`, `cargo run --profile rapide -- batir nom`) remplacent les pantins. `commun/rendu/theatre/programmes-<jeu>.txt` liste leurs programmes, traduits dès le chargement ; à refaire avec `(jeu.dbg.M || jeu.dbg.sc).R.rust.M.cles()` après une partie en `?test`.
- **Refaire le module** : `PW=dossier node web/module.mjs theatre ../../commun/rendu/theatre`. Contrôler les programmes d'abord : `EXPLIQUE=1 cargo run --profile rapide -- programmes`.

Mesuré le 30 décembre 2026 sur un MacBook Pro M1 Pro, fenêtre de 1440 × 810 points à double densité, finesse entière, écran à 120 images par seconde : de 77 à 120 images par seconde selon le jeu, contre 85 à 120 en JavaScript (But : 79 contre 47). Une seule mesure par jeu. Le démarrage est souvent plus court. Jamais mesuré sur un vrai téléphone ni dans Safari.

## Tenir la vitesse

Repères à noter avant et après, sans carte graphique : appels par image (Paf : environ 265 debout), dessins, triangles, octets envoyés, programmes à traduire au premier démarrage, poids. Plafonds : **350 appels par image, 6 Mo par jeu hors musique** ; le premier démarrage ne doit pas demander plus de programmes que Paf (45), et moins si possible, car c'est ce qui fait attendre. Rien ne s'alloue pendant une image. Au repos (pause, onglet caché), rien ne se calcule. Un dépassement se paie ailleurs ou se réserve à l'ordinateur.

**Compter ce que calcule la carte graphique** : `COMPTE=1` devant une commande `photo` donne, passe par passe, les sommets et les points calculés (en nombre de points de l'image : 1 serait parfait), les matières les plus chères, et le temps du processeur. À faire avant et après, sur ordinateur et `FORMAT=debout`.

Ce que le moteur fait pour un nouveau jeu, à demander :
- `Etat::clair` : distance où les feuillages s'éclaircissent, chaque feuille grandissant d'autant ; le reflet n'en garde que 40 %. Dans un jeu qui avance toujours vers les z négatifs, `Feuillage::ranger` retire en plus ce qui ne serait jamais assez près, et `Pierre::devant` range les triangles du plus proche au plus lointain, une fois, au chargement.
- `decor::cacher` note aussi la distance de chaque zone (`Etat::loins`) : à ordre égal, le plus proche se dessine d'abord. Les grandes surfaces (sol, mur) prennent un `ordre` plus grand que le bâti qui les cache.
- `Etat::alterner` : reflet une image sur deux, lu avec la vue où il a été dessiné.
- Fourrure : moins de couches quand l'animal est petit (voir `patatras/src/vue.rs`).

Mesuré le 30 décembre 2026 (milliers de sommets, reflet compris ; points calculés par point de l'image, hors reflet), avant → après :

| Jeu, moment | Sommets, ordinateur | Points, ordinateur | Sommets, debout | Points, debout |
|---|---|---|---|---|
| Patatras, accueil | 801 → 724 | 2,45 → 2,21 | 680 → 602 | 2,57 → 2,29 |
| Patatras, en roulant | 1059 → 814 | 2,25 → 2,13 | 967 → 735 | 2,28 → 2,08 |
| Plouf, accueil | 1868 → 1142, puis 772 | 2,49 → 2,47 | 1872 → 1143, puis 773 | 2,34 → 2,30 |
| Plouf, en jeu | 1996 → 1191, puis 800 | 2,70 → 2,65 | 1996 → 1188, puis 798 | 2,48 → 2,44 |
| Zou, salon | 1001 → 1278, puis 792 | 3,48 → 2,75 | 1001 → 1278, puis 792 | 4,22 → 3,16 |
| Zou, toits | 1148 → 821 sans reflet | 3,62 → 2,79 | 1141 → 814 sans reflet | 3,58 → 2,68 |

« puis » : l'image d'après, qui garde le reflet. Les triangles de Zou, rangés par distance, se partagent moins de sommets : c'est le prix des points gagnés. Écarté, avec la raison : l'ombre une image sur deux (elle ne coûte que des sommets, 1 à 120 milliers, et l'ombre du héros sur lui-même tremblerait) ; fondre les huit passes finales (les sept petites font ensemble 0,4 point par point de l'image) ; des listes de dessin toutes prêtes (`RenderBundle` : préparer une image prend 0,3 à 0,4 ms) ; l'ombre calculée aux sommets des poils (ils sont presque aussi nombreux que les points : une seule lecture au lieu de quatre a suffi).

## Le fonds commun

Relevé du 30 décembre 2026 sur les sept jeux, hors fichiers communs : chacun a son propre `formes.js` ou `bois.js` qui refait presque les mêmes outils.

| Refait dans | Quoi |
|---|---|
| 5 jeux | feuillages (`Feuilles`), bruit des matières, pose d'une pièce, planche de feuilles ou de bois |
| 4 jeux | fourrure, nappes, pièces peintes |
| 3 jeux | liseré de lumière, matières greffées, image finale, tiges, tubes, pavés arrondis |

Ce sont les mêmes noms, **pas forcément les mêmes dessins** : à comparer image contre image. Le moteur en a déjà une bonne part : `modeles/decor/feuille.rs` (seize feuilles et fleurs), `forme.rs` (pavés, pièces tournées, tubes), `lumiere.rs` (lumière préparée d'avance), `modeles/corps.rs` et `especes.rs` (neuf animaux), `commun/pelage.wgsl`. **`CATALOGUE.md` est l'étude de référence** : liste ordonnée des éléments à construire, physique, charte, comptages, et photos dans `etude/`. À lire avant de commencer un jeu.

**Harmoniser n'est pas uniformiser** : mêmes arbres, mêmes animaux, même façon de tenir la lumière, mais chaque jeu garde son lieu, son heure, ses deux ou trois couleurs et quelques objets à lui.
