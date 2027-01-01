# Convertir un jeu du théâtre en Rust

Décision de l'utilisateur, 31 décembre 2026 : **les jeux ne gardent que Rust, plus de Three.js.** Vingt-sept jeux étaient dessinés par le moteur mais menés par du JavaScript (« le théâtre », dans [`MIGRER.md`](MIGRER.md)). Ce guide dit comment en convertir un. Un jeu par agent.

**Faits, à lire comme modèles :** Pop, Gloups, Badaboum (dossiers [`pop/`](pop/), [`gloups/`](gloups/), [`badaboum/`](badaboum/), et leurs pages dans `games/`). Commencer par celui qui ressemble le plus : Pop (beaucoup de petites choses dessinées d'un coup, un miroir), Gloups (modèles copiés en route, animal articulé), Badaboum (physique, textes peints en route, deux décors).

## L'idée

Le décor n'est pas réécrit. On ouvre une dernière fois le jeu Three.js, et on **relève** sa scène : formes, matières et leurs programmes déjà traduits, images, objets, lumières, caméra. Le jeu en Rust relit ce fichier, retrouve ses objets par leur nom, et les bouge. L'image est donc la même par construction : **même décor, même lumière, mêmes couleurs, mêmes textes, mêmes règles, même difficulté.** Une différence visible est un défaut.

| Où | Quoi |
|---|---|
| `outils/scene-test/vivant/` | le socle : `releve.rs` (lit le fichier), `monde.rs` (objets, matières, réglages), `toile.rs` (dessin), `calcul.rs` (matrices, couleurs, caméra), `peinture.rs` (étiquettes peintes en route), `pinceau.rs` (passes de dessin écrites par le jeu), `lib.rs` (`Regles`, `Faits`, `page!`, `photographier`) |
| `outils/scene-test/vivant/relever.{mjs,js}` | le relevé |
| `outils/scene-test/<jeu>/src/` | le jeu : règles, mouvements, caméra (`lib.rs` et ses fichiers), `web.rs`, `main.rs` |
| `games/<jeu>/rust/` | `complet.bin` (ordinateur), `leger.bin` (téléphone), `moteur.js`, `moteur_bg.wasm` |
| `games/<jeu>/jeu.js` | la page : fiches, touches, doigt, sons. Aucune règle |
| `commun/rendu/scene.js`, `ouvrir.js` | ce que toutes les pages partagent |

## Les étapes

1. **Lire tout le jeu.** Noter ce qui est bâti une fois (à relever) et ce qui change en route (à écrire en Rust) : objets créés pendant la partie, attributs réécrits, images peintes en route, rendus dans une image (`setRenderTarget`), `Raycaster`.
2. **Nommer.** Ajouter au jeu Three.js une fonction `dbg.releve()` qui rend `{ scenes, cameras, noms, textures, polices, plus }` : voir `git log -p -- games/gloups/jeu.js` et `games/badaboum/jeu.js`.
   - `noms` : des objets, des listes, des groupes de noms. Un objet Three.js se retrouve par `m.n("chen.tete.g")`, une liste par `m.liste("yeux")`, une matière par `m.mats("…")`, un réglage partagé (`{ value }`) par `m.partage("U.uT")`.
   - Un modèle créé pendant la partie (fruit, obstacle) : en créer un de chaque sorte, `visible = false`, dans la scène ; en Rust, `m.cloner`. Une version retournée (`scale.x = -1`) se relève aussi.
   - `polices` : `{ nom: { css, signes } }` pour les textes peints en route. `textures` : des listes d'images à échanger. `plus` : des nombres. `brutes` : les formes dont le jeu réécrit les sommets, à garder telles quelles.
   - Un décor qui change selon le niveau ou le format : relever chaque version, montrer la bonne.
   - Le hasard du décor est figé par le relevé : c'est accepté.
3. **Enregistrer cette dernière version Three.js** dans un commit à part, « <Jeu> : ce que son relevé nomme, dernière version Three.js ». Elle permet de refaire le relevé.
4. **Relever** : `PW=<dossier où sont playwright et binaryen@124> node outils/scene-test/vivant/relever.mjs <jeu>`. Viser moins de 5 Mo par fichier.
5. **Écrire le jeu**, `outils/scene-test/<jeu>/` : copier `Cargo.toml` de Pop et changer le nom. `pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Partie, String>`, puis `impl vivant::Regles for Partie`.
   - Tout est dans la partie : score, vies, niveaux, fin, étoiles, caméra. Ni `web_sys`, ni son, ni texte affiché, sauf dans `web.rs`. Le hasard vient de `De`, avec la graine. L'Apple TV reprend ce même code.
   - `faits()` raconte à la page (`["pop", 3]`) ; `tableau()` donne les nombres qu'elle affiche, dans un ordre fixe écrit en commentaire.
   - `robot(…)` joue seul, et s'arrête (valeur négative ou `false`) : les essais et l'Apple TV s'en servent.
   - `ombres()` rend vrai seulement si quelque chose qui porte une ombre a bougé ; `dessus()` liste les scènes posées après l'image finale.
   - L'image finale : `Image::simple` si le jeu passait par `imageSimple` ou `creerChaine` (mêmes nombres : `eclat × 0,8`, `sat × 0,95`), `Image::nue` sinon.
   - Couleurs : `teinte("#…")` pour `new THREE.Color("#…")`, `brute("#…")` pour `setStyle(…, LinearSRGBColorSpace)`. `emissive` se règle déjà multiplié par sa force.
   - Un objet tourné par `quaternion` : `q = Some(…)` ; par `rotation` : `r`, et `ordre` si ce n'est pas XYZ.
6. **La page** : `jeu.js` et `main.js` sur le modèle de Gloups. Mêmes fiches, mêmes classes, mêmes touches et gestes, mêmes clés dans `localStorage` (record, réglages). Dans `projets.json`, `"moteurs": ["rust"]`. Effacer les fichiers Three.js du jeu, et sa pose dans `outils/studio-cubes.js`.
7. **Compiler** : `rustup target add wasm32-unknown-unknown`, `cargo install wasm-bindgen-cli --version 0.2.131`, puis dans `outils/scene-test` : `PW=… node web/module.mjs <jeu> ../../games/<jeu>/rust`.
8. **Contrôler**, puis rendre le jeu.

## Les contrôles

- `cargo test --profile rapide` : un robot joue des parties entières. Rien ne se traverse, ne se bloque ni ne sort du monde ; aucune valeur infinie ; le nombre d'objets ne grandit pas sans fin ; un bon robot fait mieux qu'un mauvais ; même graine, même partie. Comparer les scores et les durées à ceux du jeu Three.js, dont `dbg.sim` joue souvent tout seul.
- `cargo run --profile rapide -- photo <dossier> 4 1350 840 [jeu]` : écrit `<jeu>.rgba`. Regarder l'accueil et plusieurs moments de la partie, couché et debout (`390 844`), à côté du jeu Three.js : objet par objet, sol, ciel, ombres. Un sol qui passe devant un autre, une couleur fade, un objet absent se voient là.
- La page dans Chrome : `?test` pose `window.jeu` ; jouer, mettre en pause, reprendre, perdre, rejouer, tourner l'écran ; aucune erreur dans la console.
- `node outils/chargement.mjs`, `hors-ligne.mjs`, `pages.mjs`, `verifier.mjs`.

**Sans carte graphique (cloud)** :
- le relevé marche, ordinateur et téléphone, en moins de deux minutes : `PW=/opt/node-tools CHROME=/opt/pw-browsers/chromium node outils/scene-test/vivant/relever.mjs <jeu>` ;
- `apt-get update && apt-get install mesa-vulkan-drivers libvulkan1` donne une carte logicielle à wgpu, donc à `photo` ;
- **la comparaison finale des images et la fluidité se jugent sur le Mac.** Dire dans le bilan ce qui n'a pas pu être vérifié ; ne jamais annoncer un essai qui n'a pas été fait, ni un nombre d'images par seconde mesuré sans vraie carte graphique.

**Regarder le décor avant d'écrire le jeu** : le relevé marche aussi sans `releve()` (il prend `dbg.sc.S` et `dbg.sc.cam`). Puis, dans `vivant/`, `cargo run --profile rapide --example voir -- ../../../games/<jeu>/rust/complet.bin image.rgba` le photographie. Ce qui manque au socle se voit là, en deux minutes.

## Corriger le socle

Un jeu demande une pièce qui manque, ou révèle un défaut : **le corriger dans le socle, pas dans le jeu.** Fichiers communs : `outils/scene-test/vivant/`, `theatre/`, `moteur/`, `commun/`, `outils/*.mjs`.

- Un **commit à part** par correction, « Socle : … », avec dans le message pourquoi, et ce que cela change pour les autres jeux.
- Sans casser les jeux faits : lancer `cargo test --profile rapide` dans `pop`, `gloups` et `badaboum`, et comparer une photo de chacun avant et après.
- Ajouter plutôt que changer une fonction déjà utilisée. Une option nouvelle garde l'ancien comportement par défaut.
- À la fin du jeu, **une passe de vérification** : chaque correction utile à d'autres est-elle bien dans le socle, et pas recopiée dans le jeu ? La liste va dans le bilan. La session du Mac la refait sur l'ensemble quand elle réunit les jeux.

## Rendre un jeu

Partir de la dernière `claude/rust-seulement`, travailler sur `claude/rust-<jeu>`. Le dépôt est public : aucun nom, aucune clé, aucun chemin personnel. Rien dans `dev`, `main` ni `site-complet` ; pas de pull request.

- Les commits : le relevé nommé, chaque correction du socle, le jeu. `hors-ligne.json`, `installer/index.html`, les pages réécrites par `chargement.mjs`, `programmes.json` et `marques.json` sont refaits par la session du Mac : ne pas les livrer évite les conflits.
- Un **bundle git** depuis la base : `git bundle create rust-<jeu>.bundle claude/rust-seulement..claude/rust-<jeu>`.
- Un **bilan** court : ce qui est vérifié et comment, ce qui ne l'est pas, les corrections du socle, les différences voulues, les scores du robot avant et après.

## Ce que le socle sait faire de plus

- **Têtes sculptées** (`teteSculptee`) : relevées avec le reste, copiées par `cloner`. `m.sculpte(groupe).unwrap().vivre(dt, humeur, joues, saut, vz)` à chaque image. La tête d'origine revient d'elle-même de très loin. Une foule (`fouleSculptee`) : relever une tête par espèce, copier, rendre avec `oter`.
- **Animal entier** du moteur : `sculpte(n).bete.anime(dt, &Demande { … })`, puis `bete.tenues` (ses mains) et `bete.tete()`.
- **Image face à l'œil** (`Sprite`) : relevée, bouge comme un autre objet.
- **Matière écrite pour le moteur** (`enRust`) : ses nombres se règlent par `regler(mat, "v16", …)` ; ceux de l'objet par `m[n].plus` et `m[n].teinte`.
- **Figurine à os** (`userData.os`) : `m.palettes[m[n].palette.unwrap()]`, 64 matrices au plus, déjà dans le monde (chapeau et accessoires compris). **Feuilles du moteur** (`userData.cartes`), **ciel d'après `userData.air`**, **lumière du lieu** (`userData.U`, `plus`) : relevés ; `m.scenes[i].lieu`, `.plus` et `.air` les changent.
- **Deux images lues par toutes les matières d'une scène** (carte de ce qu'on voit, plan du sol) : `m.scenes[i].partagees = [Some(vu), Some(plan)]`, lues par `vuT` et `planT` dans `programmes.wgsl` ; les changer avec `repeindre`.
- **Objets fabriqués en route** (`volumes.rs`) : `Volume` refait les formes de base de Three.js, sommet pour sommet (`arrondie`, `cylindre`, `sphere`, `tour`, `tore`, `fil`, `couronne`, `capsule`, `plaque` découpée d’après un `Trace`…), à `deplacer`, `peindre` et `ajouter` les unes aux autres. `Maquette` empile des morceaux colorés et rend deux formes, mate et lumineuse (`volumes::o()` : ses options). `Tuyau` redessine un corps souple, une patte ou une queue à chaque image, avec ou sans relevé (`tuyau.volume`). Une forme n'est jamais libérée : `volume.forme()` une fois, puis `volume.verser(&mut m.formes[i])`.
- **La lumière commune a changé** (`moteur/src/commun/lumiere.wgsl`) : son texte est recopié dans chaque relevé. `node outils/scene-test/vivant/reprendre.mjs ancienne-lumiere.wgsl games/*/rust/{complet,leger}.bin` le remet à jour sans rouvrir les jeux.
- **Plusieurs lieux** (circuits, boutiques, décors) : un relevé commun et un par lieu. `dbg.lieux = ['port', …]` les nomme ; `releve(lieu)` est appelé avec `''`, puis avec chaque nom, et doit rendre la scène de ce lieu seul. Fichiers : `complet.bin`, `port-complet.bin`, `port-leger.bin` (`relever.mjs vroum '&circuit=lagon' lagon` : un seul lieu, dans une page à part). Si le décor est le même sur tous les appareils, `dbg.unique = true`, et `unique: true` dans `ouvrirScene` : `commun.bin` et `port.bin` seulement ; `partager.mjs` y range une fois ce que les lieux ont en commun (Froufrou). En Rust, `Monde::ouvrir` accepte les fichiers bout à bout ; les noms d'un lieu commencent par le sien : `m.n("port.mur")`, `m.scene("port.lieu")`, `m.lieu("port").unwrap().plus`. Un réglage partagé de même nom des deux côtés (`U.uT`) n'en fait qu'un : au changement de lieu, remettre ses valeurs. Des héros communs dans le décor d'un lieu : garder leur scène à part et la mettre dans `aussi` de la passe (`(m.scene("heros"), false)`) ; les lampes, la brume et l'ombre viennent de la première scène. Page : `ouvrirScene(root, { …, lieu: 'port' })`, puis `await changerScene('neige')` : l'ancien lieu est rendu, le nouveau chargé, ses programmes traduits. Côté Rust, ne plus rien montrer de l'ancien : le jeu l'apprend par sa propre commande, à appeler avant le premier dessin. Des feuillages du moteur dans plusieurs lieux : `releve('')` rend aussi `feuilles: true` et `releve(lieu)` `feuilles: false`, pour ne ranger leur planche (0,65 Mo) qu'une fois, dans le relevé commun. Contrôle du socle : `cargo run --profile rapide --example joindre`.
- **Relevé trop lourd** à cause d'un grand décor fondu en une seule forme : `releve()` rend aussi `serre: .003`, en mètres. Une forme de plus de 40 m garde alors deux octets par nombre au lieu de quatre tant que deux points voisins ne s'écartent pas de plus que cela de leur place. Sans `serre`, rien ne change.
- **Couleur de fond** : `S.background` peint le fond et ne change rien à la lumière, comme dans Three.js. Pour éclairer un objet comme pour une photo (reflets forts, sans brume), le demander : `scene.userData.studio = true` au relevé, ou `m.scenes[i].studio = true`.
- **Bas du décor fondu** (`BAS`, `bas` dans `rendre(…)`) : `m.scenes[i].bas`, de 0 à 1.
- **Feuillages en cartes** (buissons, arbres, sapins faits de rectangles fondus en une forme) : rien à faire, le relevé les reconnaît et garde le milieu, la rotation et la taille de chaque rectangle au lieu de ses quatre coins. Une forme qui n'est pas faite que de rectangles reste comme avant. Une forme retouchée en route (`brutes`) aussi.
- **Grandes images peintes** : à partir de 512 × 512, en couleurs et sans transparence, le relevé les range en WebP. `texture.userData.exact = true` garde les points exacts, pour une image lue comme des nombres.
- **Rayon** (`Raycaster`) : `cam.rayon(x, y)` donne la direction, `m.rayon(de, vers, &objets, loin)` ce qui est touché.
- **Dessin dans une image** (`setRenderTarget`) : si elle est peinte une fois au départ, le relevé la relit, rien à faire. Si elle change en route, la nommer dans `cibles` et dans `textures`, et rendre des `Vers` dans `Regles::avant()`. L'image d'un projecteur (`light.map`) peut se repeindre ainsi : le socle la débranche le temps de la peindre.
- **Peindre soi-même dans une image** (feuille, atlas, eau qui coule, retour en arrière) : `Pinceau`, dans `pinceau.rs`. Le jeu écrit ses programmes, les crée dans `Regles::peindre(&mut self, t: &mut Toile)`, appelé avant chaque image, dessine avec `tracer` (carrés répétés, zone, fondu, six images lues, 64 réglages), puis `finir`. `Pinceau::image` crée une image, `t.confier(&monde, i, image)` la donne au décor à la place de l'image `i` du relevé (nommée dans `cibles` et `textures`), `t.reduire(i)` refait ses versions réduites, `relire` la fait revenir sans attendre, pour un dessin à garder. Passes de dessin seulement, sans calcul ni « storage » : cela reste possible en WebGL 2. Exemples dans les essais du fichier.
- **Photos d'objets pour la page** (vignettes, inventaire) : les faire une fois avec le jeu Three.js et les livrer en WebP dans `games/<jeu>/img/`.
- **Photo d'un objet en pleine partie** (il change à chaque fois) : rendre un `Cliche` dans `Regles::photos()`, avec une scène éclairée à part, relevée elle aussi ; nommer dans `photographies()` ce qui sera photographié, pour préparer ses programmes. L'image, détourée, arrive à la page par `jeu.photos()` une ou deux images plus tard, sans rien figer. Pas pour une fourrure en couches : ses poils n'ont pas d'opacité.
- **Velours** (`sheen`, `sheenColor` et `sheenRoughness` d'une `MeshPhysicalMaterial`) : rien à écrire, seules les matières qui en ont reçoivent le calcul. Sans `sheenColor`, Three.js le prend noir : il ne se voit pas, et rien n'est ajouté. Un relevé fait avant cette pièce ne l'a pas : le refaire, `reprendre.mjs` ne suffit pas.
- **Fenêtres et lampes très claires dans le décor des reflets** (`pm.fromScene`, couleurs au-dessus de 1) : le relevé garde leur surplus dans `Air::percee`, et le socle en fait une lumière sans ombre, de la bonne couleur et du bon côté. Rien à écrire dans le jeu ; copier `air` en entier quand on change de lieu.

## Sans WebGPU

`node web/module.mjs` compile deux modules : `moteur` (WebGPU) et `secours` (WebGL 2, pris seulement là où WebGPU manque). Rien à écrire dans le jeu. Essayer avec `?moteur=webgl` : même image, sans les ombres des creux. `SANS_SECOURS=1` devant la commande ne compile que le premier, plus vite, pendant le travail. Pour que cela marche, un programme écrit par le jeu ne lit que des images et des réglages : ni calcul, ni tampon « storage », ni lecture de la profondeur, ni `sample_mask` (choisir les points couverts d'un pixel). Et un dessin part toujours du début de son tampon de sommets (`base_vertex` à 0) : une forme, un tampon. Une panne du moteur s'écrit en clair dans la console.

## Les jeux qui restent

| Jeu | À savoir |
|---|---|
| Fonce, Ding, Couic (`tofu`) | pris |
| Boing, Chut, But, Scritch, Dodo, Psst | voir s'ils ont des `Sprite`, un `Raycaster`, des rendus dans une image |
| Hop, Oups, Tralala, Cling, Miam, Ouf, Vroum, Bim, Toc Toc | têtes sculptées |
| Dring (fait) | têtes sculptées, photos des objets prises en pleine partie, étiquettes de prix |
| Splatch | peinture dans un atlas : `Pinceau` |
| Clac, Pfiou, Ouste | matières écrites pour le moteur (`enRust`), dont les fonctions `objet` et `maj` sont à refaire en Rust, animaux entiers, figurines à os : les plus longs. Leur décor d'accueil passe déjà |
| Froufrou | code dans `games/froufrou/js/`, sa propre bibliothèque Three.js, démarrage à part |
