# Paf, la refonte : la meilleure expérience possible, en Rust

Demande de l'utilisateur, 29 décembre 2026 : **Rust est le moteur choisi.** Partir du moteur existant et tout améliorer : image, modèles, personnages, physique, animations, effets, couleurs, lumières, balle. Carte blanche sur les moyens. Ce que le moteur sait faire et comment il est rangé : [FEUILLE_DE_ROUTE.md](FEUILLE_DE_ROUTE.md).

## État

**Étapes 1 à 7 faites pour le lieu « mer » et les neuf animaux, contrôles passés (29 décembre 2026). Prochaine étape : les finitions (étape 8) : ombre de contact sous les pieds, grillage qui vibre, sons accordés à la force du coup.**

- **Le décor est bâti, planté et éclairé par le code**, dans `modeles/decor/` : `terrasse.rs` (balustrade, bacs, arbres, cage, lampes), `baie.rs` (îles, village, phare), `feuille.rs` (seize dessins de feuilles et de fleurs, ce qui pousse), `lumiere.rs` (soleil, ciel et rebonds par lancer de rayons), `forme.rs` (pavés, pièces tournées, tubes). Dans `moteur/`, `cargo run --release -- batir` (six secondes) écrit `jeu/decor.bin` ; `node web/construire.mjs --betes` refait tout et le range dans `paf.bin`, d'où l'ancien décor est retiré.
- Côté moteur : `decor.rs` et `commun/decor.wgsl` (lecture, pierre, feuille : communs), `paf/decor.rs` et `paf/decor.wgsl` (sol, vitre) ; ciel et nuages dans `paf/effets.wgsl`. Le filet, le grillage, la mer, les voiliers et les mouettes viennent encore de l'export JavaScript.
- Effets, dans `paf/partie.rs` : balle qui s'écrase puis s'étire, traînée selon le coup et la force, marque et sable au rebond, onde dans le reflet de la vitre, temps retenu une demi-seconde après mon smash, caméra qui respire.
- **Juger et mesurer** : `cargo run --release -- plateau dossier pc debout couche accueil` photographie un vrai échange (`VUE=x,y,z,bx,by,bz,angle` place la caméra) ; `effets dossier` photographie rebond, vitre et smash de près ; `couts debout` dit ce que coûte chaque partie de l'image. Avant et après : `refonte/apres/04` à `07`.

- Les neuf animaux sont sculptés par le code : `modeles/` (`champ.rs` les formes, `maillage.rs`, `corps.rs` ce qui sert à tous, `renard.rs`, et `especes.rs` pour les huit autres). Dans `especes.rs`, un « patron » par animal dit ce qui lui est propre (mesures, tête, oreilles, museau, pelage, queue) et `modele` en fait la sculpture. `node web/construire.mjs --betes` les resculpte et les range à la suite de `paf.bin`.
- Pour travailler vite : `cargo build --profile rapide -j 6` (mêmes calculs, compilé par morceaux), puis `target/rapide/scene-paf sculpter`, `reunir ../../../games/paf/rust/paf.bin jeu/decor.bin jeu/betes.bin`, et `VUES=face,visage … poser tous dossier`. Ne pas photographier dans deux programmes à la fois : le compilateur d'images du pilote AMD plante, puis recommence.
- L'ordinateur se bride quand il chauffe : `pmset -g therm` donne `CPU_Speed_Limit`. En dessous de 100, aucune mesure de vitesse ne vaut.
- **La queue** : son élan (`queue_v`) ne compte jamais les poussées qui l'écartent du corps, et elle garde un moment la déviation trouvée (`devie`). Avant, elle sautait et revenait à chaque image, à plus de 15 m/s. `corps` vérifie maintenant qu'elle dépasse 9 m/s dans moins d'une image sur cent (0,3 %, pendant les gros coups).
- **Une seule ombre pour la balle**, la ronde, juste dessous : `paquet.rs` lui retire celle du soleil. Les têtes de lampadaire ne marquent plus le sol. Pour filmer des ombres, prendre toutes les images (`filmer.mjs … 1`) : la carte d'ombre n'est refaite qu'une image sur deux.
- Dans `moteur/src/betes/`, commun à tous les jeux : `squelette.rs`, `bete.rs` et `bete.wgsl` (peau, poils, visage). Dans `moteur/src/paf/` : `volumes.rs` (volumes de choc), `pose.rs` (un geste par coup), `vie.rs` (appuis, bras, regard, oreilles, queue, corrections).
- **Contrôle « rien ne se traverse »** : dans `moteur/`, `cargo run --release -- corps 20`. Il passe pour les neuf espèces : 20 matchs, 281 753 images, 0,8 cm au pire ; pied posé stable à 0,1 mm ; 27 à-coups de raquette (limite : un pour 15 000 images par joueur) ; balle sur le tamis dans 2 453 frappes sur 2 497 (limite : 96 %). `DES=6 … corps 6` ne rejoue que le match 6. Pour chercher un défaut : `CAS="tete / main"`, `PAS="match joueur seconde"`, `SAUTS=1`, `TOUCHES=1`, `SUIVI="7 1"` devant la commande. `mesurer [espèce…]` essaie chaque geste sur une grille de 1 225 balles : 93 à 95 % bien frappées selon l'espèce (cochon 1 139, renard 1 166).
- Un secours qui règle un choc peut créer un à-coup : regarder les deux chiffres ensemble.
- `node console.mjs` dit pourquoi une page retombe sur le JavaScript. Les navigateurs refusent des choses que le moteur natif accepte : `fwidth` dans une condition, plus de huit suites par sommet. Toujours essayer la page. `REQUETE='&animal=renard&autre=lapin'` devant `filmer.mjs` ou `vitesse.mjs` impose les animaux ; deux fois le même n'en montre qu'un.

À savoir : le contrôle a laissé passer 27 à-coups au lieu de 21 quand la main a été mieux écartée de la tête. Regarder les deux chiffres ensemble.

**Moteur allégé de `dev` repris le 29 décembre** (objets dans un seul tableau, profondeur jamais gardée, formes partagées) : même image à 0,1 sur 255 près en moyenne, et environ 265 appels par image au lieu de 840 debout (`node appels.mjs`). Mesures alternées, ordinateur froid, renard contre lapin, avant puis après l'allègement : debout 8,7 → 8,4 ms, ordinateur 13,8 → 12,5 ms (variable d'une série à l'autre).

**La galerie montre les animaux sculptés** (`vitrine.rs` demande à `Vie` les mêmes gestes que le match). `animaux.bin` passe de 0,5 à 2,4 Mo, `paf.bin` de 5,2 à 4,9 Mo : `reunir` retire l'ancien dessin des espèces sculptées, sauf leur raquette. La visière n'existe pas encore sur les nouveaux animaux : son bouton est caché, à modeler si on la veut.

- La balle est dans `moteur/src/paf/physique.rs` : pas fixe de 1/240 s, air, effet Magnus, rotation, une matière par surface. Les règles (`regles.rs`) avancent à pas fixe de 1/120 s et l'affichage interpole. Une frappe est préparée (`Elan`) : on sait à l'avance où et quand la raquette touchera la balle, le geste part donc avant.
- **Trois caméras** (`camera()` dans `partie.rs`, bouton sous la pause ou V, gardé dans `padel:camera`) : 0 de loin (ordinateur au départ), 1 de près (téléphone au départ), 2 derrière l'épaule, à l'essai. `CAMERA=1` les photographie avec `plateau`.
- **Règles** : le filet touché en jeu ne compte pas ; au service seulement, balle qui touche la bande puis tombe bien = à rejouer. Balle revenue d'elle-même après un rebond en face = point pour celui qui l'a jouée. Sa propre vitre est permise avant de passer le filet, pas le grillage. Écart gardé : un service qui touche le grillage après son rebond reste en jeu (au vrai padel, c'est une faute).
- **Déplacements** : `allure` contrôle vitesse et élan, frappe comprise. L'élan de la fente vient des jambes (`fente` dans `vie.rs`), jamais d'un saut du corps entier.
- **Écrans noirs** : un point incalculable s'étale avec le flou. `sain()` (`base.wgsl`) l'arrête, et la toile ne change de taille que juste avant d'être redessinée. Contrôles : `noir dossier 40` (sans fenêtre) et `node noir.mjs dossier 40` (dans Chrome), smashs compris. Jamais reproduits sur l'ordinateur d'essai.
- **Carte du jeu** : `INSTANT=0.79 VUE=1.5,0.6,7.5,-0.17,1.33,4.4,33.5 BALLE=-0.86,1.86,5.0 scene-paf vignette renard smash image.png`, puis 1100 × 688 en JPEG.
- Contrôle de la difficulté et de la balle : dans `moteur/`, `cargo run --release -- robots 100` (deux secondes). Il échoue si une part de victoires s'écarte de plus de 14 points de celles du Paf d'origine, si une balle se perd, se coince ou entre dans une paroi.

- Liste illustrée : `refonte/index.html`, photos dans `refonte/avant/`.
- `node filmer.mjs dossier [pc|debout|couche] …` : un robot joue, l'écran est photographié image par image. `node vitesse.mjs [pc|debout|couche]` : millisecondes par image sur la vraie carte graphique.
- Sur un Mac sans les outils de ligne de commande d'Apple, Rust peut compiler avec l'éditeur de liens livré avec lui (`gcc-ld/ld64.lld`) et un faux dossier de bibliothèques. Il faut aussi `wasm-bindgen` 0.2.131, et `meshoptimizer` et `binaryen@124` dans le dossier `PW`. Node 22 suffit.

| Radeon Pro 5300M, ms par image | ordinateur 2347 × 1320 | debout 682 × 1477 | couché 1477 × 682 | à télécharger, compressé |
|---|---|---|---|---|
| avant la refonte | 13,9 | 5,9 | 5,9 | 2,96 Mo |

Le résultat change de plusieurs millisecondes selon ce que fait l'ordinateur : comparer seulement deux versions mesurées en alternance, le même jour. Mesures alternées du 29 décembre, moyennes :

| | ordinateur | debout | couché | à télécharger, compressé |
|---|---|---|---|---|
| départ | 14,0 | 7,3 | 7,6 | 2,96 Mo |
| renard, 12 couches de poils | 14,6 (14 couches) | 8,3 | 8,0 | 3,67 Mo |

Avec le nouveau décor et les effets, renard contre lapin, mesures alternées (deux séries, quatre debout) :

| | ordinateur | debout | couché | à télécharger, compressé |
|---|---|---|---|---|
| départ | 14,1 | 8,5 | 8,1 | 2,96 Mo |
| décor, lumière et effets | 13,2 | 9,0 | 8,1 | 4,01 Mo |

Pas encore vérifié : le ralenti du smash et la caméra en mouvement, vus par un joueur ; la vitesse sur un vrai téléphone. Pas encore fait : ombre de contact sous les pieds, grillage qui vibre, sons accordés à la force du coup.

**Premier lancement** : la carte graphique traduit 45 programmes, que wgpu demande un par un. `rust/charger.js` les demande tous ensemble : 10,5 → 5,2 à 6,1 s à froid, environ 1 s ensuite. Un MacBook Pro M2 (Chrome 159) dépassait les 30 s et retombait sur le JavaScript : le délai porté à 90 s et les programmes demandés ensemble **n'ont pas suffi** (29 décembre, « trop long » à nouveau). Cause inconnue. Le message détaillé (toucher la bande en haut) contient maintenant un journal, « v2 » : étapes avec leur heure, programmes finis et noms de ceux qui manquent, perte de la carte graphique. Partir de là. Le plus cher à traduire : `sol` (1,5 s), `peau`, `pelage`. Aucune mesure sur un vrai iPhone.

## Règles

- Partir de `dev` à jour, sur une nouvelle branche. Jamais `main` ni `dev`, ni pull request, ni envoi d'application, sans accord exprès. Le dépôt est public : aucun nom, aucune clé, aucun chemin personnel.
- Suivre `CLAUDE.md`, surtout « Le standard » : matin, couchant ou nuit précis, vraies matières, trois plans, animaux ronds et attachants, rien de générique. Textes et commits en français.
- **On n'imite plus le JavaScript** : `games/paf/jeu.js` reste la version de secours, sans changement. Les essais qui comparent Rust au JavaScript (`suivre`, `rejouer`, `gestes`) ne sont plus la référence dès qu'une règle ou un geste change : les remplacer par les contrôles ci-dessous, ne pas les faire taire.
- **Toujours une version jouable.** Une amélioration à la fois : photo avant, photo après, essais, commit. Pousser au moins toutes les 45 minutes.
- Regarder l'écran lui-même (`versions.mjs`), en plein échange, ordinateur et téléphone, debout et couché. Un défaut est déjà passé parce que les essais relisaient l'image par un autre chemin.
- **La galerie du site montre ces personnages** (`moteur/src/paf/vitrine.rs`) : elle doit suivre chaque changement. La contrôler et regarder ses photos avec `node galerie/essai.mjs dossier`.
- Ne jamais inventer une mesure ni dire qu'un essai a été fait s'il ne l'a pas été.

## Tenir la vitesse

But : 60 images par seconde après 10 minutes sur iPhone. **La première version était trop lente sur un vrai iPhone** ; le moteur a été allégé depuis : partir de `dev` à jour, et ne pas rendre ce qui a été gagné (`node outils/scene-test/appels.mjs` compte les appels par image : 343, dont 10 envois). Pelage éclairé par sommet, ombre à 4 lectures, profondeur jamais gardée, objets dans un seul tableau (455 au plus), formes immobiles et indices dans des tampons partagés : à conserver. Noter avant de commencer, puis à chaque étape : millisecondes par image sur la vraie carte graphique de cet ordinateur, dessins, triangles, poids à télécharger (`web/peser.mjs`). Une amélioration qui coûte plus de 10 % se paie ailleurs, ou se réserve à l'ordinateur. Poids total visé : moins de 6 Mo hors musique.

## Ordre de travail

1. **État des lieux.** Construire, jouer, filmer dix échanges au ralenti. Dresser la liste illustrée de tout ce qui cloche : traversées, pieds qui glissent, gestes raides, ombres absentes, matières plates. Cette liste guide la suite.
2. **Rien ne se traverse.** Des volumes simples (capsules, sphères, boîtes) pour tête, oreilles, ventre, bras, queue, raquette, balle, filet, vitres, poteaux. La raquette contourne le corps ; queue et oreilles ne rentrent ni dans le dos ni dans la vitre ; les joueurs ne traversent ni filet ni murs. **Contrôle automatique** : 20 matchs sans image, neuf espèces, profondeur de chaque traversée mesurée ; échec au-delà de 1 cm.
3. **Balle et physique.** Poids, rotation, effet Magnus, frottement et perte d'énergie au rebond, vitre, grillage et bande du filet qui répondent chacun à leur façon, impact à l'endroit réel du tamis. Pas de temps fixe et résultat identique partout. Rester juste et lisible : un enfant doit pouvoir gagner en facile. **Contrôle** : des robots de trois adresses gardent des taux de victoire proches de ceux d'aujourd'hui, aucune balle coincée ni sortie du décor.
4. **Personnages.** Refaire les neuf espèces avec plus de caractère : silhouettes distinctes, vraies mains qui tiennent le manche, visages expressifs, fourrure qui suit le mouvement et la lumière. Une seule espèce d'abord, jusqu'à la perfection, puis les autres.
5. **Animations.** Appuis au sol sans glissade, transfert de poids, préparation, frappe qui touche la balle au bon instant, accompagnement, regard qui suit la balle, déséquilibre et rattrapage, oreilles, queue et ventre souples. Des gestes différents pour coup droit, revers, volée, lob, smash, service, joie et dépit.
6. **Image et lumière.** Revoir les couleurs du bord de mer ; soleil bas, lumière qui rebondit, ombres douces et colorées, contacts au sol, mer et vitres qui reflètent, profondeur, lueurs mesurées. Végétation et court plus détaillés, aucun élément répété à l'identique.
7. **Effets et sensations.** Balle qui s'écrase et laisse une traînée selon sa force, poussière et sable aux appuis, marque au rebond, vitre qui vibre, filet qui ondule, court ralenti sur un beau smash, légère secousse, caméra qui respire sans donner mal au cœur. Sons accordés à la force du coup.
8. **Finitions.** Écrans, premiers instants, chargement, téléphone debout et couché, doigt et clavier, pause, reprise, sans réseau. Puis les trois autres lieux, s'il reste du temps.

## Les modèles

Aujourd'hui ils sont fabriqués par le JavaScript de `games/paf`, puis exportés (`exporter.mjs`). Pour la refonte, leur donner une source à eux, dans `outils/scene-test/modeles/`, que Rust lit après préparation. Outil libre : modélisation par le code, ou Blender s'il est déjà installé (sinon demander avant d'installer). Tout doit être original : aucun modèle ni texture pris ailleurs, sauf licence libre de tout usage, notée à côté du fichier. Les volumes de choc sont décrits à part du dessin.

## Fini quand

- les contrôles des points 2 et 3 passent, et une planche avant / après montre chaque point ;
- posées à côté de `games/chut/`, `games/miam/` et `games/hop/`, les captures tiennent la comparaison ;
- la vitesse est mesurée, et ce qui n'a pas pu l'être est dit ;
- ce fichier dit, en tête, ce qui est fait, ce qui reste et la prochaine étape, pour une session qui repart de zéro.
