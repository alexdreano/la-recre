# Paf, premier jeu : la meilleure image, fluide sur téléphone

But : un Paf complet, aussi beau qu'aujourd'hui et fluide sur téléphone, mené jusqu'au bout **sans attendre de validation**. **Seuil fixé d'avance : 60 images par seconde stables après 10 minutes sur téléphone, avec une image au moins aussi belle.** Deux voies, dans cet ordre :

- **Voie A, JavaScript allégé.** Utile dans tous les cas : c'est aussi d'elle que Rust reçoit sa scène.
- **Voie B, moteur Rust (`wgpu`), avec et sans MetalFX.** Seulement si la voie A n'atteint pas le seuil sur le téléphone, ou si aucune mesure n'est encore arrivée une fois la voie A finie.

## Règles

- Travailler sur la branche `claude/scene-test-wgpu` seulement. **Jamais de push sur `main` ni `dev`** : elles publient le site et les applications. Pas de pull request, pas de fusion, pas d'envoi TestFlight ni Play Store, pas de crédit payant.
- Sur cette branche, on peut modifier `games/paf/`, `commun/rendu/` et `outils/scene-test/`. Les autres jeux gardent exactement leur image. Le dépôt est public : aucune clé, aucun nom, aucun chemin personnel.
- Suivre `CLAUDE.md` : textes, code et commits en français ; `node outils/hors-ligne.mjs` puis `node outils/verifier.mjs` après un changement de fichier du site.
- **Ne rien attendre de l'utilisateur.** Devant un choix, prendre le plus prudent, l'écrire dans « Décisions », continuer. Si une étape bloque après deux passages, noter pourquoi et passer à une autre qui peut avancer.
- Un passage démarre juste après chaque remise à zéro du quota, environ toutes les 5 heures : **enchaîner les étapes tant qu'il reste du travail utile**, sans s'arrêter après la première. Finir chaque étape par : essais, case cochée ici, « État » mis à jour, commit, push sur cette branche. Enregistrer aussi en cours de route, pour ne rien perdre si le passage est coupé.
- Au début d'un passage, écrire « Passage en cours depuis (heure UTC) » dans « État » et pousser ; le retirer à la fin. Si un autre passage est marqué depuis moins de 5 heures et a poussé depuis moins d'une heure, s'arrêter là. Pousser au moins toutes les 45 minutes, pour que cette règle marche.
- Une machine du cloud n'a pas de vraie carte graphique : y vérifier que l'image est juste, **jamais y mesurer la vitesse**. Ne jamais inventer un chiffre, ni dire qu'un essai a été fait s'il ne l'a pas été.
- Tout fini, ou plus rien à avancer sans appareil : l'écrire en tête d'« État », et ne plus rien changer aux passages suivants.

## État

Passage en cours depuis 2026-12-29 00:08 UTC (A3).

A1, A2 et A2 bis finies. **Prochaine étape : A3**, dans `leger.js` d'abord (jamais dans `perso.js` avant A4) : après `alleger`, parcourir `me.g` et `him.g`, réunir par matière les pièces rigides qui ont le même parent et ne bougent pas l'une par rapport à l'autre (les repérer comme `bouge` dans `leger.js` : comparer leurs matrices locales sur une partie de robot), puis retirer `castShadow` des plus petites. Comparer avec `node compare.mjs debout dossier mer 150`, puis 600 et 1100.

À demander à l'utilisateur, sans l'attendre : sur l'iPhone, le nouveau bouton « Comprendre ce qui freine » de `telephone/` (7 essais de 20 s, 5 minutes environ).

Premières mesures sur iPhone reçues (voir plus bas) : l'allègement gagne environ moitié plus d'images par seconde, mais **reste loin du seuil de 60**. La maquette seule ne suffit pas.

## Décisions

- **Un seul lieu pour commencer : le bord de mer (`mer`)**, choisi par l'utilisateur. Les trois autres (`serre`, `aurore`, `ocean`) attendent la fin de ce premier jeu et gardent leur image actuelle.
- La maquette gère aussi les trois autres lieux (fait avant de recevoir le choix ci-dessus) : gardé, sans y passer plus de temps. Aucun fichier du jeu n'a changé.
- Un sol dessiné pixel par pixel garde sa vraie matière, sauf s'il ne reçoit pas d'ombre (sable et récif) : sa lumière est alors cuite et seul son dessin est recalculé.
- Sur téléphone, l'ombre des animaux n'est refaite qu'une image sur deux, comme dans le jeu actuel. La maquette la refaisait à chaque image : les mesures sur iPhone du tableau datent d'avant cette correction.
- Paf allégé vise d'abord le téléphone. Sur ordinateur, garder l'image actuelle là où l'allègement se voit.

## Étapes

- [x] **Mesurer Paf** : `couts.mjs`.
- [x] **Maquette allégée**, lieu « mer » : `leger.js`, comparée par `compare.mjs`. Image presque identique, debout comme couché ; les rayures des pots restent un peu effacées.
- [x] **Test sur téléphone** : `telephone/serveur.mjs`, essayé dans un téléphone simulé.

### Voie A : Paf complet en JavaScript allégé

- [x] **A1. Essais dans le cloud.** `commun.mjs` et `compare.mjs` marchent aussi sans carte graphique (Chromium et SwiftShader). Fini quand les deux photos du lieu « mer » sortent.
- [x] **A2. Le bord de mer, irréprochable.** Debout, couché et sur tablette, à plusieurs moments d'un match. Fini quand toutes les paires de photos ont été regardées et que chaque écart visible, rayures des pots comprises, est corrigé ou expliqué. Comparé couché, debout et sur tablette, aux images 150, 600 et 1100 (pas toutes les combinaisons). Écarts qui restent : fleurs et herbes penchées autrement par le vent, ombres fines du décor un peu plus nettes, feuillage flou des îles.
- [x] **A2 bis. Comprendre l'écart sur iPhone.** Ajouter à `telephone/` des essais courts : définition réduite de moitié, sans animaux, sans image finale, temps de calcul seul. Ils se lancent sur le téléphone de l'utilisateur ; ne pas les attendre pour avancer.
- [ ] **A3. Moins de dessins.** Réunir les pièces fixes des animaux, retirer l'ombre des plus petites. Mêmes photos, moins d'appels.
- [ ] **A4. Dans le vrai jeu.** Porter l'allègement dans `games/paf/` pour les téléphones, dans le lieu « mer » seulement : simplificateur hébergé dans `commun/` avec sa licence, ou formes calculées d'avance si le chargement devient trop long ; retour à l'image actuelle si la préparation échoue. Exposer le miroir dans `terrain.js` : `leger.js` rappelle aujourd'hui tout l'ancien rendu, image finale comprise, une image sur huit rien que pour le mettre à jour. La préparation ne doit pas figer l'écran.
- [ ] **A5. Partie complète.** Des robots jouent des matchs entiers aux trois niveaux, au bord de mer, et un match court dans chacun des trois autres lieux pour vérifier que rien n'y a changé : aucune erreur, mêmes règles, pause, reprise, rotation de l'écran, record et son. `hors-ligne.mjs` et `verifier.mjs` passent.
- [ ] **A6. Bilan.** Avec les mesures du téléphone s'il y en a : seuil atteint, on s'arrête ici ; sinon, voie B.

### Voie B : moteur Rust

`moteur/` ne contient qu'un essai qui liste les cartes graphiques. Tout le code Rust compile ; la liaison finale sur le Mac a été interrompue, donc rien n'a encore tourné avec `wgpu`.

- [ ] **B1. Exporter la scène allégée** (`exporter.mjs`) : `scene.json` + `scene.bin`, 120 images d'une partie. Fini quand un relecteur retrouve le même nombre d'objets et de triangles que Three.js. Garder les gros fichiers hors du dépôt : ils se refont.
- [ ] **B2. Objets opaques** : décor cuit, feuilles, sol, animaux, fourrure, ombre des animaux. Fini quand `moteur/` écrit un PNG sans fenêtre, comparé à la photo de Three.js.
- [ ] **B3. Le reste de l'image** : ciel, mer et miroir, verre, grillages, halos, particules, repère et sillage, image finale. Fini quand l'écart moyen avec Three.js est petit et expliqué.
- [ ] **B4. MetalFX** : image calculée à 50 et 67 %, agrandie par le mode spatial, activable au lancement. Ne se vérifie que sur un appareil Apple.
- [ ] **B5. Le jeu en Rust** : règles, balle, adversaires et animation portés de `jeu.js` et `perso.js`. Fini quand une partie rejouée avec les mêmes commandes donne la même trajectoire et le même score qu'en JavaScript.
- [ ] **B6. Jeu complet**, au bord de mer : commandes, son, tableau de bord, pause, record, rotation de l'écran.
- [ ] **B7. iPhone et Android** : bibliothèque native et plugin Capacitor en plein écran. Compilée par un workflow séparé, déclenché par un push sur cette seule branche (GitHub n'offre le lancement à la main que pour un workflow déjà présent sur `main`), sans toucher à `applications.yml` ni aux clés, et sans envoi.
- [ ] **B8. Mesures sur téléphone**, même définition, 10 minutes chacun, puis conclusion. Demande l'utilisateur : ne pas l'attendre pour finir le reste.

## Mesures déjà faites

MacBook Pro Intel, Radeon Pro 5300M, Chrome, attente de la carte graphique comprise. Meilleure série ; aucune mesure sur téléphone.

| | Paf actuel | Paf allégé |
|---|---|---|
| couché, 1477 × 682 | 6,64 ms | 3,87 ms |
| debout | 5,00 ms | 3,45 ms |
| processeur (couché) | 3,48 ms | 3,17 ms |
| dessins / triangles (couché) | 228 / 693 000 | 215 / 420 000 |

- Dans Paf actuel, le plus cher est le feuillage découpé (1,5 ms sur 7,6), puis l'image finale (environ 1,6 ms). La fourrure coûte peu.
- Une fois allégé, **c'est le processeur qui limite sur ce Mac** : environ 45 objets par animal, dessinés aussi dans l'ombre. Regrouper les pièces fixes de la tête profiterait autant au JavaScript qu'à Rust : le faire des deux côtés, ou d'aucun.

### Sur iPhone (iOS 27, Chrome, debout, 682 × 1181, 60 s par essai, dans cet ordre)

| | images/s | médiane | 95e centile | coût en rafale |
|---|---|---|---|---|
| Paf actuel | 21,4 | 46 ms | 55 ms | 14,6 ms |
| Paf allégé | 32,8 | 30 ms | 37 ms | 11,5 ms |
| Paf actuel | 22,1 | 46 ms | 56 ms | 14,4 ms |
| Paf allégé | 29,9 | 31 ms | 51 ms | 23,8 ms |

- **Écart à expliquer avant de choisir la suite** : dessinées à la suite, dix images coûtent bien moins chacune que l'intervalle mesuré à l'écran. La limite n'est donc peut-être pas le dessin lui-même : fréquence de la puce qui baisse entre deux images, économie d'énergie, attente de l'affichage du navigateur ou défaut de la mesure en rafale. Ne pas conclure sans essai.
- **Préparer le décor prend près de 14 s sur l'iPhone** : inacceptable en jeu. Les formes cuites doivent être calculées d'avance et livrées en fichier (étape A4).
- Aucun test de 10 minutes pour l'instant. Les animaux tirés au hasard diffèrent d'un essai à l'autre.

## Ce qu'il faut savoir

- **Équité** : les deux moteurs reçoivent la même géométrie, les mêmes textures, la même définition, les mêmes effets. `L.rendus`, `L.uV` (ombre du décor sur le sol), `L.sols` et `L.image` de `leger.js` servent à l'export. Rust rejoue des images enregistrées : ne pas lui compter le calcul du jeu (0,6 ms côté JavaScript), et le dire.
- `cuit` : rgb = lumière / 4 sur 16 bits, a = force du vent. `ZONE` place l'image d'ombre sur le sol. Le miroir n'est refait qu'une image sur huit. Couches Three.js : le bit 2 désigne ce qui se voit dans le miroir.
- Animaux : tubes dont positions et normales changent à chaque image, plus des pièces rigides. Aucun squelette. Fourrure : 9 couches de près, 5 de loin.
- À porter en WGSL : l'éclairage standard de Three.js r170 (GGX, diffus / π, multi-diffusion), sa lecture d'environnement `textureCubeUV`, le liseré `LISERE`, le bruit `bn` et `bf` répété tous les 289 carreaux, la courbe de couleurs « Neutral ».
- wgpu 31 : `buffers`, `targets` et `bind_group_layouts` prennent des `Option` ; `TRANSIENT_ATTACHMENT` évite d'écrire la profondeur en mémoire ; `as_hal`, `as_hal_mut` et `raw_command_buffer` donnent accès à Metal pour MetalFX (`objc2-metal-fx`). Le crate `bevy_metalfx` est un exemple à lire.
- Sous Linux, remplacer la fonction `metal` de wgpu par `vulkan` selon la cible, et dessiner avec un pilote logiciel (Mesa lavapipe) si l'on peut l'installer.
- `node compare.mjs couche dossier mer 600` (`debout`, `tablette` ; lieu ; moment du match en images) écrit les photos avant, allégée et leur écart multiplié par quatre. Il demande `playwright-core` ou `playwright`, et `meshoptimizer` (`PW=` leur dossier).
- Dans le cloud : `npm i meshoptimizer` dans un dossier temporaire, y lier le Playwright déjà installé dans `node_modules/playwright`, puis `PW=ce/dossier DENSITE=2`. Une paire de photos prend une trentaine de secondes ; en lancer trois ou quatre à la fois. La vitesse n'y est pas mesurée.
- `telephone/` : `version-essai` dans l'adresse (`leger-demi`, `-animaux`, `-image`, `-calcul`, `-rien`). `travail` est le temps médian passé dans le code à chaque image ; le reste de l'intervalle est de l'attente. `-image` retire aussi les bords lissés.
- Pièges rencontrés dans `leger.js` : une matière vue d'un seul côté doit le rester, sinon elle bouche le miroir ; Three.js retourne la lumière des faces vues de dos ; une ombre au milieu d'une longue pièce demande des sommets (`decouper`) ; la simplification se juge sur la racine de la lumière, plus proche de l'œil.
