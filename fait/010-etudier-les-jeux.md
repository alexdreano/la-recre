# Étudier les jeux et leurs décors, décider ce qui devient commun

**But** : savoir, image à l'appui, ce que Patatras, Plouf, Zou, Chut, Scritch, Badaboum, Boing et Paf ont en commun, et ce que chacun doit garder pour lui. Tout le reste de la file s'appuie dessus. Demande de l'utilisateur : harmoniser un peu plus les jeux, réutiliser quand c'est possible, n'ajouter du neuf que si c'est nécessaire.

**Étapes**
1. Photographier chaque jeu en pleine partie, tous ses lieux ou moments, ordinateur et téléphone debout (`?test`, `vis.off = true`, `sim()` : voir « Tester un changement » dans `CLAUDE.md`). Regarder vraiment les photos.
2. Relever par famille : animaux (espèce, proportions, pelage, yeux), végétation, sols, bois et pierre, eau, ciel et nuages, lampes, bâti, mobilier, effets, image finale. Pour chacune : quels jeux, le meilleur dessin d'aujourd'hui et pourquoi, ce que le moteur Rust a déjà, ce qui manque.
3. Physique : quels besoins (bille sur relief, saut, empilement, planche, avion, objets souples), et ce qui peut partager un même noyau.
4. Trancher : une liste ordonnée d'éléments communs à construire, chacun avec ses réglages, les jeux qui s'en servent et l'ordre utile pour Patatras d'abord. Et une charte courte : ce qui se ressemble partout, ce qui reste propre à chaque jeu.

**Permis** : `outils/scene-test/CATALOGUE.md` (à réécrire), `outils/scene-test/etude/` (planches en WebP, moins de 3 Mo en tout), `outils/scene-test/MIGRER.md`. **Aucun jeu ne change.**

**Fini quand** `CATALOGUE.md` suffit à une session qui repart de zéro pour construire le premier élément, et que son début dit ce que l'étude change aux travaux 020, 030 et 040.

**Note du 2026-12-30T01:47Z.** Passage 1 : code des huit jeux et du moteur lu, photos prises. Trouvé : la lumière cuite du moteur mélange couleur et heure (SOLEIL, VERS et couchant fixes dans modeles/decor/lumiere.rs et paf/decor.wgsl), donc un seul moment possible ; le maillot est soudé au corps ; quatre des cinq animaux de Patatras existent déjà (renard, roux, lapin, raton ; manque l'ours). Suite : regarder les photos restantes, compter les appels, écrire CATALOGUE.md et les planches dans etude/.

## Bilan, 2026-12-30T02:03Z

**Fait** : les huit jeux lus et photographiés (tous les lieux et moments, ordinateur ; un choix debout). `CATALOGUE.md` réécrit : ce que l'étude change à 020, 030 et 040, quinze éléments communs dans l'ordre, format de lumière à construire en premier, familles, physique, charte, comptages. Neuf planches dans `etude/` (1,6 Mo). `MIGRER.md` y renvoie. Aucun jeu ne change.

**Vérifié** : photos regardées ; `verifier.mjs` et `essai-jeux.mjs` passent ; `hors-ligne.json` inchangé.

**Limites** : les étoiles de Badaboum sont le décor seul ; pour Scritch, quatre supports sur six sont pris depuis l'accueil et un seul debout ; les appels par image ne sont comptés que debout, sur un ou deux moments par jeu. Aucune vitesse mesurée.

**Choix pris** : deux façons de tenir l'ombre (préparée pour un lieu fixe, vivante pour ce qui défile) ; Badaboum garde sa physique, Scritch reste sur Rapier.
