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
