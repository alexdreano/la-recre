# Rendre les jeux Rust nettement plus fluides

**But** : l'utilisateur a joué aux jeux Rust le 30 décembre et les trouve **pas encore assez fluides**. Il demande d'optimiser encore. Patatras et Plouf d'abord, puis Paf, avant de migrer Zou. L'appareil n'est pas connu : viser le téléphone et l'ordinateur. Zou reprendra ensuite où sa note s'arrête, avec ces gains.

**Déjà trouvé, à la lecture du code.** Le premier point est vérifié par une simulation, les autres sont des pistes à compter avant et après.
1. **`commun/rendu/finesse.js` ne voit pas les à-coups.** Il juge sur la médiane de 28 images. Simulé avec un cinquième d'images en retard (16,7 ms, parfois 33,4) : 50 images par seconde en moyenne, des saccades, et la finesse reste à 1. Juger aussi sur la part d'images en retard ou sur la moyenne, sans casser l'écran bridé à 30 ni l'à-coup isolé. Même défaut dans `Rythme` (`moteur/src/telephone.rs`). Ce fichier sert aussi aux jeux JavaScript : les essayer.
2. **Chaque visite recommence à pleine finesse** et saccade le temps de redescendre. Retenir le dernier cran qui tenait, par jeu et par appareil, et laisser remonter.
3. **Le prix du pixel.** La scène est calculée en `Rgba16Float` et `Depth32Float` avec 4 points par pixel, jusqu'à 3,1 millions de pixels sur ordinateur et 1,2 sur téléphone, puis huit passes d'image finale. Essayer un plafond plus bas sur ordinateur, et des passes finales regroupées ou plus petites. Comparer les photos.
4. **Ce qui est caché est quand même calculé.** Les opaques sont triés par programme (`rendu.rs`, fin de `nouveau`), pas du plus près au plus loin. Pour les matières chères (sol, mur, bois), dessiner d'abord ce qui est près, ou poser la profondeur avant. Compter les pixels calculés pour rien.
5. **Le pelage** : douze couches sur l'animal de Patatras (`couches[b.poils] = Some(12)`), chacune avec quatre lectures d'ombre par pixel. Moins de couches quand l'animal est petit à l'écran, ombre lue par sommet.
6. **L'ombre et le reflet** : `Etat::ombre` et `Etat::reflet` valent vrai au départ. Vérifier que Patatras et Plouf ne refont pas tout à chaque image, et passer à une image sur deux là où cela ne se voit pas, comme Paf sur téléphone.
7. **Le temps de calcul** : `dessiner` refait à chaque image une liste triée de tous les dessins et copie des tampons ; `faits()` passe par du JSON à chaque image, même vide. Des paquets d'appels préparés (`RenderBundle`) pour le décor immobile éviteraient des centaines d'appels : 323 sur ordinateur pour Patatras, 256 pour Plouf.

**Commencer par** 1 et 2, sûrs et rapides, envoyés sur `dev` dès qu'ils sont vérifiés. Ensuite 5, 6, 4, 3, 7, un par un, pour savoir ce que chacun apporte.

**Permis** : `commun/rendu/finesse.js`, `outils/scene-test/moteur/`, `patatras/`, `plouf/`, `games/{patatras,plouf,paf}/rust/`, la documentation.

**Ne bouge pas** : les règles, les gestes, les records, le secours en JavaScript. L'image reste au moins aussi belle à l'œil ; tout écart se montre par des photos avant et après.

**Fini quand** : chaque point est fait, ou écarté avec sa raison ; un tableau avant et après donne, par jeu et par format, appels, triangles, pixels calculés, passes et temps de calcul du code ; une simulation montre que la finesse réagit aux à-coups ; tous les jeux s'ouvrent ; c'est sur `dev`. Les images par seconde ne se mesurent pas ici : écrire dans `A_FAIRE.md` quoi ouvrir et quel chiffre lire sur un vrai appareil.

## Bilan, 2026-12-30T08:14Z

Les sept points sont faits ou écartés, sur dev. Aucune vitesse n'a été mesurée : il faut un vrai appareil.
1 et 2. La finesse voit les saccades (part d'images en retard) et garde le cran qui tenait. Simulation : avec une image sur cinq en retard, 20 appareils sur 20 redeviennent fluides, 0 avant.
3. Plafond sur ordinateur : 2,2 millions de points au lieu de 3,1. Passes finales gardées : les sept petites font 0,4 point par point de l'image.
4. À ordre égal, le plus proche d'abord ; triangles de Plouf et de Zou rangés au chargement. Zou : 4,2 → 3,2 points calculés par point de l'image dans le salon debout, image identique.
5. Fourrure : 8 ou 9 couches en jeu au lieu de 12, une lecture d'ombre au lieu de quatre, aucune lecture des lampes quand elles sont éteintes.
6. Reflet une image sur deux dans Plouf et Zou, avec 40 % des feuilles dans Plouf. Patatras n'a pas de reflet. Ombre laissée à chaque image : elle coûte peu, et elle tremblerait sur le héros.
7. Écarté : préparer une image prend 0,3 à 0,4 ms de processeur.
En plus : au loin, moins de feuilles mais plus grandes. Plouf en jeu : 1996 milliers de sommets par image avant, 1191 puis 800 en alternance. Patatras en roulant : 1059 → 814.
Contrepartie : dans le salon de Zou, une image sur deux demande plus de sommets qu'avant (1278 milliers au lieu de 1001).
Vérifié : photos avant et après regardées, robots des trois jeux, aucune image noire, trois jeux ouverts dans le navigateur (ordinateur et debout), 33 pages ouvertes sans échec.
Paf : seul le plafond change ; son module n'a pas été recompilé, et l'effet du nouveau moteur sur lui n'a pas été regardé.
Tableau et mode d'emploi : « Tenir la vitesse », dans outils/scene-test/MIGRER.md. À lire sur un vrai appareil : première ligne « Fluidité » d'A_FAIRE.md.
