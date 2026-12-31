# Paf, premier jeu : la meilleure image, fluide sur téléphone

But : un Paf complet, aussi beau qu'aujourd'hui et fluide sur téléphone, mené jusqu'au bout **sans attendre de validation**. **Seuil fixé d'avance : 60 images par seconde stables après 10 minutes sur téléphone, avec une image au moins aussi belle.** Deux voies, dans cet ordre :

- **Voie A, JavaScript allégé.** Utile dans tous les cas : c'est aussi d'elle que Rust reçoit sa scène.
- **Voie B, moteur Rust (`wgpu`), avec et sans MetalFX.** Menée jusqu'au bout, quelles que soient les mesures de la voie A (décision de l'utilisateur, 29 décembre 2026).

## Règles

- Partir de `dev` à jour, sur une nouvelle branche. **Rien sur `main` ni `dev` sans accord** : elles publient le site et les applications. Pas d'envoi TestFlight ni Play Store, pas de crédit payant.
- Sur cette branche, on peut modifier `games/paf/`, `commun/rendu/` et `outils/scene-test/`. Les autres jeux gardent exactement leur image. Le dépôt est public : aucune clé, aucun nom, aucun chemin personnel.
- Suivre `CLAUDE.md` : textes, code et commits en français ; `node outils/hors-ligne.mjs` puis `node outils/verifier.mjs` après un changement de fichier du site.
- **Ne rien attendre de l'utilisateur.** Devant un choix, prendre le plus prudent, l'écrire dans « Décisions », continuer. Si une étape bloque après deux passages, noter pourquoi et passer à une autre qui peut avancer.
- Un passage démarre juste après chaque remise à zéro du quota, environ toutes les 5 heures : **enchaîner les étapes tant qu'il reste du travail utile**, sans s'arrêter après la première. Finir chaque étape par : essais, case cochée ici, « État » mis à jour, commit, push sur cette branche. Enregistrer aussi en cours de route, pour ne rien perdre si le passage est coupé.
- Au début d'un passage, écrire « Passage en cours depuis (heure UTC) » dans « État » et pousser ; le retirer à la fin. Si un autre passage est marqué depuis moins de 5 heures et a poussé depuis moins d'une heure, s'arrêter là. Pousser au moins toutes les 45 minutes, pour que cette règle marche.
- Une machine du cloud n'a pas de vraie carte graphique : y vérifier que l'image est juste, **jamais y mesurer la vitesse**. Ne jamais inventer un chiffre, ni dire qu'un essai a été fait s'il ne l'a pas été.
- Tout fini, galerie comprise, ou plus rien à avancer sans appareil : l'écrire en tête d'« État », et ne plus rien changer aux passages suivants.

## État

**Tout ce travail est dans `dev` et `main` depuis le 29 décembre 2026.** Ce qui reste : `A_FAIRE.md`, à la racine. La suite de cette partie est gardée pour mémoire.

**Dernier passage : 29 décembre 2026, 14 h 06 à 15 h 10 UTC.** Prochaine étape, sans appareil : relancer l'essai des deux applications iPhone (`gh api -X POST repos/alexdreano/la-recre/actions/runs/52542669248/rerun-failed-jobs`) et regarder les photos ; GitHub n'avait plus de Mac libre. Ensuite, tout attend un vrai téléphone : B4 (MetalFX), B8 (dix minutes de mesures), et la confirmation que l'allègement suffit.

**L'utilisateur a choisi Rust (29 décembre 2026).** La suite du jeu est dans [REFONTE_RUST.md](REFONTE_RUST.md). Ici restent les vrais téléphones, et le branchement du moteur natif dans La Récré (`natif/LISEZMOI.md`). Les applications sont prêtes ; leur envoi attend la variable `APPLICATIONS` du dépôt, que seul l'utilisateur peut changer.

- **Trop lent sur TestFlight** (version 1.0.0 (7), signalé par l'utilisateur) : Rust y passait par la page web. Deux réponses, **pas encore mesurées sur un vrai téléphone** : le moteur natif est branché dans l'application iPhone, et chaque image coûte bien moins (ci-dessous). Si l'appareil peine quand même, la finesse baisse seule : 100, 84, 71 puis 60 % (`Rythme`, `natif.rs`). L'étiquette donne les images par seconde du moteur et la finesse.
- **Moteur allégé, même image** (écart moyen 0,5 sur 255) : ombre lue 4 fois par point au lieu de 16 ; pelage éclairé par sommet ; profondeur jamais gardée en mémoire ; 10 envois de données au lieu de 66.
- **Appels par image (`node appels.mjs`) : 876, puis 555, maintenant 343 à 348** selon les animaux tirés, sans un pixel de différence avec la version à 555 (18 photos, 480 images de match filmées). `setBindGroup` : 194 → 92 ; `setVertexBuffer` : 105 → 49 ; `setIndexBuffer` : 54 → 4. Trois moyens, dans `rendu.rs` : tous les objets dans un seul tableau, retrouvés par le rang de l'exemplaire (`Qui`) ; formes immobiles et indices dans des tampons partagés ; matières identiques sur une même liaison (`jumelle`), que `detacher` sépare dès que le jeu en règle une. Restent surtout les 56 `setPipeline` et une soixantaine de matières. **Android simulé** : réussi, photos regardées, moteur seul et vraie application. **iPhone simulé : pas encore confirmé.** Le moteur seul y est arrivé jusqu'à l'étape « jeu » sans erreur, puis la capture d'écran du simulateur s'est figée et a coupé le script (il continue maintenant sans la photo) ; la vraie application n'a jamais obtenu de Mac. Effet sur la vitesse non mesuré.
- **La galerie montre le moteur Rust** (demande de l'utilisateur, 29 décembre 2026) : `galerie/` sur le site, `app/animaux/` dans l'application. `paf/vitrine.rs` y pose un animal avec les formes et les gestes du jeu ; `catalogue()` donne espèces, couleurs et gestes. **Un geste ou un champ ajouté à `animal::Etat`, une articulation, une matière : vérifier que `vitrine.rs` suit**, puis `node galerie/essai.mjs dossier`. Elle ouvre `animaux.bin` (0,5 Mo), écrit par `emballer.mjs` à partir de `paf.bin` : les objets du décor y gardent leur rang, marqués `absent`. `Studio.decoupe` rend l'image transparente (`detoure`, `finale.wgsl`) avec sa vraie ombre. Pas encore branchée sur le moteur natif : dans l'application, elle passe par WebGPU ou, à défaut, montre les photos.
- **iPhone, navigateur** : Rust s'y disait indisponible. Cause probable corrigée (limites réclamées à l'appareil, `refus.mjs`), pas encore confirmée sur l'appareil ; l'étiquette donne maintenant la raison exacte.
- **iPhone simulé, moteur natif** : réussi (Metal, échange, image réduite puis agrandie, pause, reprise), photos regardées. wgpu y essaie à l'ouverture les commandes indirectes de Metal, que le simulateur punit en fermant l'application : `Essai.swift` les neutralise, dans le simulateur seulement. Reste à voir sur un vrai iPhone, où MetalFX n'a jamais tourné.
- **Android simulé, moteur natif** : réussi, photos regardées.
- **La vraie application, iPhone simulé** : réussi, même visite, notes du robot relues (peu de photos : le simulateur est lent). Le simulateur ne propose pas de carte à WebGPU : Paf Rust y joue en JavaScript.
- **La vraie application, Android simulé** : réussi, accueil, quatre Paf et Hop joués, photos regardées. Sa page web n'y propose pas WebGPU : Paf Rust y joue en JavaScript. L'émulateur tombe avec `swiftshader_indirect`, pas avec `swangle_indirect`.

**Voie A finie. Voie B : B1, B2, B3, B5, B6 et B7 bis finies ; prochaine étape : B7, iOS puis Android.** Paf en Rust se joue en entier dans le navigateur et dans la PWA, au bord de mer : `games/paf/index.html?moteur=rust` (3,5 Mo : moteur 0,8, scène 2,7). Sans WebGPU ou à la moindre erreur, le JavaScript prend le relais tout seul. Sans ce paramètre, rien ne change. Rien n'est publié sur le site.

Comment c'est rangé :

- `moteur/src/scene.rs` : la scène, et `Etat`, tout ce qui change d'une image à l'autre ; `rendu.rs` dessine un `Etat`, sans savoir d'où il vient. `paquet.rs` ouvre `paf.bin`. Rien là-dedans ne connaît Paf.
- `moteur/src/paf/partie.rs` : règles, animaux, balle, caméra, effets et décor vivant tiennent un `Etat` à jour. `web.rs` : la classe `Jeu` offerte à la page.
- `moteur/src/ecran.rs`, `table.rs`, `telephone.rs` : ce que tous les jeux partagent (voir « Écrire un jeu dans le moteur » dans `MIGRER.md`). `jeu.rs` : ce que navigateur et téléphones partagent pour Paf. `web.rs` et `natif.rs` (fonctions C) ne sont que des passages.
- `natif/ios/PafMoteur.swift` et `natif/android/PafMoteur.java` : la couche Metal ou Vulkan sous la page, rendue transparente ; se branchent sur n'importe quelle page web d'application, celle de Capacitor comprise. `games/paf/rust/natif.js` parle avec elles et imite la classe `Jeu`.
- `agrandir.rs` : image calculée plus petite puis agrandie (`?reduire=67` dans l'application), par MetalFX sur un vrai appareil Apple, sinon par un lissage.
- `app/animaux/` : la galerie 3D des animaux, dans l'application ; `galerie/` : son serveur de comparaison et ses contrôles.
- `games/paf/rust/` : `jeu.js` (fiches, tableau, touches, sons : même contrat que `../jeu.js`), et trois fichiers fabriqués, `moteur.js`, `moteur_bg.wasm`, `paf.bin`. **Ne pas les modifier à la main : `node web/construire.mjs`**, avec `--scene` après tout changement de `games/paf`.
- `troupe.js` prépare les neuf espèces et donne un rôle à tout ce qui bouge ; `exporter.mjs jeu` et `temoin.mjs` écrivent la scène et un match témoin ; `emballer.mjs` comprime (59 Mo → 2,7).

Vérifié : un match témoin entier (7 271 images, fin comprise) refait en Rust, 467 états complets comparés au JavaScript, écart sous 1e-4 ; trois images contre Three.js, écart moyen 1,6 sur 255, invisible à l'œil ; matchs entiers dans Chromium, pause, reprise, rotation, record, revanche, quatre pannes provoquées ; partie sans réseau depuis la réserve de l'application.

**Pas encore essayé sur un vrai téléphone**, ni écouté : musique et bruitages sont ceux du jeu actuel, appelés aux mêmes moments.

Demandé à l'utilisateur, sans l'attendre : ouvrir la page privée sur l'iPhone, y jouer, et lancer « Comparer les vitesses ». S'il donne des chiffres, les noter plus bas ; elles guident les réglages, elles n'arrêtent plus la voie B.

Premières mesures sur iPhone reçues (voir plus bas) : l'allègement gagne environ moitié plus d'images par seconde, mais **reste loin du seuil de 60**. La maquette seule ne suffit pas.

## Décisions

- **Trois Paf côte à côte, puis `dev`** (demande de l'utilisateur, 29 décembre 2026) : `games/paf/` (version actuelle), `games/paf-leger/`, `games/paf-rust/`, chacun avec sa carte. Même lieu (mer), mêmes sons, même définition ; une étiquette (`games/paf/version.js`) dit la version qui tourne, son temps de chargement et ses images par seconde. Sur `dev`, puis `main` à la demande de l'utilisateur (« termine tout, et la prod »). La page de Paf garde ses quatre lieux et la version actuelle (`data-version`) ; les deux autres se jouent au bord de mer (`data-decor`).
- **Défaut corrigé, trouvé par l'utilisateur sur `dev`** : l'image Rust restait figée sur l'accueil pendant le match. Un portrait refait l'image de travail, l'image finale lisait encore l'ancienne ; `pixels()` et un changement de taille cachaient le défaut aux essais. Règle : vérifier ce qui s'affiche par une vraie capture d'écran (`versions.mjs`), jamais seulement par `pixels()`.
- **La vraie application est essayée sans clé** par le workflow (`app-ios`, `app-android`) : `natif/application/visite.js` y visite seule l'accueil et cinq jeux. Dans l'application iPhone, Rust dessine maintenant avec Metal, sans la page web (voir plus bas) ; sur Android, il passe encore par la page, avec le JavaScript en secours.
- `node versions.mjs dossier paf-rust [pc]` ouvre une des trois pages, joue et photographie.
- **Rapport et film demandés par l'utilisateur** (29 décembre 2026) : `rapport/index.html`, tenu à jour sur `https://claude.ai/artifact/5MbQjic4dEWbwwXUtu79Mo` ; `film/` (36 s, vertical), tout refait par `faire.mjs` et `musique.mjs`. Rien n'y est inventé : quand une mesure de Rust sur iPhone arrive, corriger les deux.
- **La page privée compare trois versions** : actuelle (`&leger=0`), allégée, Rust. Chacune joue un vrai match, deux fois.
- **La galerie va dans l'application de La Récré**, demandé par l'utilisateur le 29 décembre 2026 : page dédiée aux personnages, `app/animaux/`, ouverte depuis l'accueil. Faite sur cette branche ; c'est pourquoi `app/`, `outils/hors-ligne.mjs`, `outils/verifier.mjs` et `CLAUDE.md` y ont changé. En ligne seulement avec son accord. Les personnages d'autres jeux s'y ajouteront.
- **Rust reste à demander (`?moteur=rust`) tant qu'aucune mesure de téléphone ne l'a comparé en partie réelle** : le plus prudent. Le jour venu, inverser le test dans `games/paf/main.js`.
- **La comparaison de la page privée fait jouer un vrai match des deux côtés** : règles et gestes comptent aussi pour Rust. Les mesures d'avant rejouaient une partie enregistrée.
- **Rust jusqu'au bout** (utilisateur, 29 décembre 2026, après la première comparaison sur son Mac) : tout le plan est à mener, B6, PWA, B7 iOS puis Android, B4 et B8, puis la galerie C1. L'ancienne règle « seuil atteint par le JavaScript, on s'arrête » ne s'applique plus. Le JavaScript allégé reste le repli quand WebGPU manque.
- **Ordre des plateformes, fixé par l'utilisateur le 29 décembre 2026 : d'abord jouable dans l'application web et la PWA, ensuite iOS, enfin Android.** Donc : B7 bis, puis B5 et B6 directement dans le navigateur, puis la PWA sans réseau, puis B7 (iOS avant Android). Mettre en ligne reste interdit sans son accord exprès.
- **La matière garde sa propre liaison** au lieu d'un grand tableau lu par numéro comme les objets : cette lecture se ferait pour chaque pixel et pourrait ralentir un téléphone, ce qui ne se mesure pas dans le cloud. Les objets, eux, ne sont lus que par sommet.
- **Un seul lieu pour commencer : le bord de mer (`mer`)**, choisi par l'utilisateur. Les trois autres (`serre`, `aurore`, `ocean`) sont venus ensuite, sans toucher à la mer. Chacun est un fichier de `games/paf/rust/`, sans les animaux ; la page le colle devant `animaux.bin`. `lieux.js` les prépare à l'export (lumière cuite par `leger.js`), `moteur/src/paf/lieux.rs` refait leurs mouvements, `moteur/src/paf/lieux/*.wgsl` leurs matières propres. **Après un changement de `games/paf/decor-serre.js`** (ou d'un autre) : `node web/construire.mjs --lieu=serre`. `LIEU=serre cargo run --profile rapide -- plateau dossier pc` les photographie, `node web/jouer.mjs dossier lieux` les ouvre dans le navigateur (`LIEUX=serre`, `PLUS='&moteur=webgl'`).
- La maquette gère aussi les trois autres lieux (fait avant de recevoir le choix ci-dessus) : gardé, sans y passer plus de temps. Aucun fichier du jeu n'a changé.
- Un sol dessiné pixel par pixel garde sa vraie matière, sauf s'il ne reçoit pas d'ombre (sable et récif) : sa lumière est alors cuite et seul son dessin est recalculé.
- Sur téléphone, l'ombre des animaux n'est refaite qu'une image sur deux, comme dans le jeu actuel. La maquette la refaisait à chaque image : les mesures sur iPhone du tableau datent d'avant cette correction, et d'avant A3 : à refaire.
- Paf allégé vise d'abord le téléphone. Sur ordinateur, garder l'image actuelle là où l'allègement se voit.

- Décor livré : celui d'une seule graine (777), toujours le même au bord de mer sur téléphone. Mouettes, pétales, dalles et animaux restent tirés au hasard.
- Le décodeur meshoptimizer est dans `commun/rendu/meshoptimizer-1.3.0/` et non dans `commun/` : `outils/hors-ligne.mjs`, hors du périmètre de cette branche, ne suit que les fichiers de `commun/rendu/`.
- L'animal dont les pièces sont réunies ne sert que là où le décor est cuit : les trois autres lieux gardent exactement leur image.
- À faire le jour de la fusion, hors du périmètre de cette branche : ajouter à `CLAUDE.md` et à `outils/verifier.mjs` la règle `node outils/scene-test/cuire.mjs mer --verifier` après tout changement de `decor-mer.js`, `terrain.js`, `flore.js` ou `formes.js`.

- **Un seul moteur Rust partout, web compris** (souhait de l'utilisateur). Dès B2, le code commun ne dépend d'aucune plateforme : Metal, MetalFX, fenêtre, son et fichiers restent dans des parties séparées, activées selon la cible. Le moteur doit toujours compiler aussi pour `wasm32-unknown-unknown`. Sur le web : WebGPU, repli sur WebGL 2 si l'image le permet, sinon le jeu JavaScript. L'ordre des étapes ne change pas.

- **Livrer chaque étape testable sans attendre de retour** (demande de l'utilisateur, 29 décembre 2026) : une page privée claude.ai, « Paf, JavaScript contre Rust », `https://claude.ai/artifact/UatyuYJEJFi7ME97Wwvq1D`, à mettre à jour avec le contenu de `web/paquet/`. Aucune mise en ligne du site.

## Étapes

- [x] **Mesurer Paf** : `couts.mjs`.
- [x] **Maquette allégée**, lieu « mer » : `leger.js`, comparée par `compare.mjs`. Image presque identique, debout comme couché ; les rayures des pots restent un peu effacées.
- [x] **Test sur téléphone** : `telephone/serveur.mjs`, essayé dans un téléphone simulé.

### Voie A : Paf complet en JavaScript allégé

- [x] **A1. Essais dans le cloud.** `commun.mjs` et `compare.mjs` marchent aussi sans carte graphique (Chromium et SwiftShader). Fini quand les deux photos du lieu « mer » sortent.
- [x] **A2. Le bord de mer, irréprochable.** Debout, couché et sur tablette, à plusieurs moments d'un match. Fini quand toutes les paires de photos ont été regardées et que chaque écart visible, rayures des pots comprises, est corrigé ou expliqué. Comparé couché, debout et sur tablette, aux images 150, 600 et 1100 (pas toutes les combinaisons). Écarts qui restent : fleurs et herbes penchées autrement par le vent, ombres fines du décor un peu plus nettes, feuillage flou des îles.
- [x] **A2 bis. Comprendre l'écart sur iPhone.** Ajouter à `telephone/` des essais courts : définition réduite de moitié, sans animaux, sans image finale, temps de calcul seul. Ils se lancent sur le téléphone de l'utilisateur ; ne pas les attendre pour avancer.
- [x] **A3. Moins de dessins.** `animaux.js` : une seule pièce par matière, qui suit les articulations du jeu. Au bord de mer, à l'image 150 debout : 206 dessins pour Paf actuel, 102 pour Paf allégé (177 avant cette étape). Les neuf espèces, dans cinq humeurs, donnent la même image à presque rien près (`betes.mjs`).
- [x] **A4. Dans le vrai jeu.** `cuire.mjs` écrit `games/paf/leger/mer.bin` (1,75 Mo) et `mer.webp` (91 Ko) ; `games/paf/leger.js` les affiche, `games/paf/animaux.js` réunit les pièces des animaux. À l'image 150 debout : 219 dessins pour l'image complète, 114 allégée. Toute panne ramène à l'image complète (`repli.mjs`, sept pannes provoquées). Ordinateur et trois autres lieux : aucun pixel changé (`pareil.mjs`).
- [x] **A5. Partie complète.** `partie.mjs` : un match entier à chaque niveau au bord de mer, avec les vraies touches ; mêmes échanges et même score avec et sans décor cuit, puis pause, reprise, rotation, son, record, cinq revanches sans mémoire qui grossit. Une minute de match dans chacun des trois autres lieux.
- [x] **A6. Bilan.** Aucune mesure du téléphone sur cette version : selon la règle, voie B.

### Voie B : moteur Rust

`moteur/` ne contient qu'un essai qui liste les cartes graphiques. Tout le code Rust compile ; la liaison finale sur le Mac a été interrompue, donc rien n'a encore tourné avec `wgpu`.

- [x] **B1. Exporter la scène allégée** (`exporter.mjs`) : `scene.json` + `scene.bin`, 120 images d'une partie. Fini quand un relecteur retrouve le même nombre d'objets et de triangles que Three.js. Garder les gros fichiers hors du dépôt : ils se refont. Fait : mêmes nombres d'appels, de triangles et de points que le compteur de Three.js, aux images 0, 60 et 119.
- [x] **B2. Objets opaques** : décor cuit, feuilles, sol, animaux, fourrure, ombre des animaux. Fini quand `moteur/` écrit un PNG sans fenêtre, comparé à la photo de Three.js. Fait : écart moyen de 0,5 sur 255, seulement sur les bords lissés et les poils.
- [x] **B3. Le reste de l'image** : ciel, mer et miroir, verre, grillages, halos, particules, repère et sillage, image finale. Fini quand l'écart moyen avec Three.js est petit et expliqué. Fait : 0,5 sur 255 pour la scène, 1,1 pour l'image finie, debout ; couché vérifié à une image. Restent les bords lissés, les poils et un léger écart d'arrondi : Three.js range ses couleurs sur 32 bits, Rust sur 64.
- [ ] **B4. MetalFX** : image calculée à 50 et 67 %, agrandie par le mode spatial, activable au lancement. Ne se vérifie que sur un appareil Apple.
- [x] **B5. Le jeu en Rust** : règles, balle, adversaires et animation portés de `jeu.js` et `perso.js`. Fini quand une partie rejouée avec les mêmes commandes donne la même trajectoire et le même score qu'en JavaScript. Fait : 54 800 images de match (écart sous 1e-13 m, victoires et défaites) et 504 poses des neuf espèces (écart sous 1e-5 m).
- [x] **B6. Jeu complet**, au bord de mer : commandes, son, tableau de bord, pause, record, rotation de l'écran. Fait dans le navigateur et la PWA.
- [x] **B7. iPhone et Android** (essais simulés réussis ; pas branché dans La Récré, voir `natif/LISEZMOI.md`) : bibliothèque native et plugin Capacitor en plein écran. Compilée par un workflow séparé, déclenché par un push sur cette seule branche (GitHub n'offre le lancement à la main que pour un workflow déjà présent sur `main`), sans toucher à `applications.yml` ni aux clés, et sans envoi.
- [x] **B7 bis. Le même moteur sur le web** : compilé en WebAssembly, ouvert dans une page d'essai de `outils/scene-test/`, sans remplacer le jeu publié. Fini quand la page affiche le bord de mer comme la version native et que le poids à télécharger est noté. La vitesse se compare à Paf allégé sur un vrai téléphone, dans le même navigateur.
- [ ] **B8. Mesures sur téléphone**, même définition, 10 minutes chacun, puis conclusion. Demande l'utilisateur : ne pas l'attendre pour finir le reste.

## Dès que le jeu est complètement terminé : la galerie 3D

**Demandée par l'utilisateur le 29 décembre 2026 : l'enchaîner tout de suite, sans redemander.**

- [x] **C1. Galerie des personnages de Paf.** Faite : `app/animaux/`, vérifiée par `galerie/verifier.mjs` et `galerie/application.mjs`, et sur la page privée (sans l'avant/après, qui demande git). Une page pour tourner autour de chaque animal en 3D, à la souris comme au doigt : les neuf espèces, leurs tenues et raquettes, leurs gestes (course, coup droit, revers, smash, lob, joie, dépit), la lumière à changer, avant et après une retouche. Elle montre les vrais modèles du jeu, jamais des copies, pour rester juste quand ils changent. Page d'essai sur cette branche, rien de publié.

## Après le moteur Rust : à évoquer avec l'utilisateur

Ne rien commencer ici sans lui : ces sujets attendent la fin du moteur. En revanche, construire dès maintenant le moteur et l'outil d'export pour qu'ils les permettent (rien de propre à Paf dans ce qui peut être commun).

- **Atelier 3D, la suite de la galerie** : les objets et les décors, puis les personnages des autres jeux.
- **Troupe commune d'animaux** : un modèle par animal, des animations communes, des tenues par jeu.
- **Catalogue de décors et d'objets communs** : premier relevé et principes dans `CATALOGUE.md`. L'utilisateur est prêt à retravailler les jeux pour s'y adapter.
- **Assets améliorables un par un**, sans refaire les jeux.
- **Deuxième jeu**, assez différent de Paf, pour vérifier que la base se réutilise vraiment.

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

### Page de comparaison sur Mac (Chrome 159, toile 1606 × 746, 30 s par essai, 29 décembre 2026)

| | images/s | médiane | 95e centile | code | rafale |
|---|---|---|---|---|---|
| Paf allégé | 34,7 puis 34,8 | 33 ms | 34 ms | 4,5 ms | 28,6 puis 28,5 ms |
| Moteur Rust | 60 puis 60 (plafond de l'écran) | 16,7 ms | 17,6 ms | 0,7 puis 1 ms | 4,1 puis 4,0 ms |

**À ne pas conclure tel quel** : ce même JavaScript allégé coûtait 3,87 ms sur un MacBook Pro à Radeon, à une taille voisine. Hypothèse à vérifier : WebGL a pris la puce Intel et WebGPU la Radeon. La page affiche désormais la carte de chaque essai. Rust ne calcule en outre ni les règles ni les gestes (« code »).

### Ce qui se compte sans carte graphique (`web/peser.mjs`, moyenne de 48 images d'un échange, 29 décembre 2026)

| debout / couché | actuelle | allégée | Rust |
|---|---|---|---|
| dessins par image | 223 / 232 | 118 / 123 | 107 / 108 |
| triangles par image | 708 000 / 706 000 | 404 000 / 424 000 | 384 000 / 421 000 |
| envoyé par image | 99 / 88 ko | 99 / 98 ko | 95 / 108 ko |
| à télécharger, sans musique | 0,30 Mo | 2,16 Mo | 3,23 Mo |

En Rust, `index.html` précharge encore Three.js (691 ko, 0,17 comprimé) pour rien : à éviter le jour où Rust devient le moteur habituel.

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

- **Équité** : les deux moteurs reçoivent la même géométrie, les mêmes textures, la même définition, les mêmes effets. `games/paf/leger/mer.bin` et `mer.webp` contiennent déjà le décor cuit et son ombre ; `sc.sols` donne les sols. Rust rejoue des images enregistrées : ne pas lui compter le calcul du jeu (0,6 ms côté JavaScript), et le dire.
- `ZONE` place l'image d'ombre sur le sol. Le miroir n'est refait qu'une image sur huit. Couches Three.js : le bit 2 désigne ce qui se voit dans le miroir.
- Animaux : tubes dont positions et normales changent à chaque image, plus des pièces rigides. Aucun squelette. Fourrure : 9 couches de près, 5 de loin.
- À porter en WGSL : l'éclairage standard de Three.js r170 (GGX, diffus / π, multi-diffusion), sa lecture d'environnement `textureCubeUV`, le liseré `LISERE`, le bruit `bn` et `bf` répété tous les 289 carreaux, la courbe de couleurs « Neutral ».
- `node exporter.mjs debout 120 150` (30 s) écrit `moteur/scene/`, puis dans `moteur/` : `cargo run --release -- compter scene` et `-- photo scene 60 dossier opaque|scene|finale` (images de référence : la première, celle du milieu, la dernière).
- Sous Linux : `apt-get install mesa-vulkan-drivers libvulkan1` donne une carte graphique logicielle à wgpu. `rustup target add wasm32-unknown-unknown` pour vérifier le web.
- `rendu.rs` écrit un programme par matière en assemblant `commun/` (éclairage, décor cuit, image finale) et ce que donne le jeu (`Programmes`, dans `scene.rs` ; pour Paf, `paf/programmes.rs`). Une matière nouvelle s'ajoute dans `RECETTES` (`exporter.mjs`) et dans `paf/`. Changer un calcul de `games/paf` oblige à changer sa traduction.
- Three.js r170 ignore `envMapIntensity` quand le ciel vient de la scène : seule compte `environmentIntensity`.
- Équité à revoir avant B8 : wgpu exige une couche alpha pour les poils (`alpha_to_coverage`), donc 64 bits par pixel au lieu de 32 ; et la profondeur en quatre points est gardée pour l'image finale. Une piste : écrire l'éloignement dans l'alpha.
- wgpu 31 : `buffers`, `targets` et `bind_group_layouts` prennent des `Option` ; `TRANSIENT_ATTACHMENT` évite d'écrire la profondeur en mémoire ; `as_hal`, `as_hal_mut` et `raw_command_buffer` donnent accès à Metal pour MetalFX (`objc2-metal-fx`). Le crate `bevy_metalfx` est un exemple à lire.
- Sous Linux, remplacer la fonction `metal` de wgpu par `vulkan` selon la cible, et dessiner avec un pilote logiciel (Mesa lavapipe) si l'on peut l'installer.
- `node cuire.mjs` refait le décor cuit (15 s dans le cloud), à lancer après tout changement de `decor-mer.js`, `terrain.js`, `flore.js` ou `formes.js` ; `--verifier` dit s'il est à jour. `node repli.mjs dossier`, `node pareil.mjs ../avant` et `node partie.mjs dossier mer-1` prennent une à deux minutes : lancer les cas de `partie.mjs` et de `pareil.mjs` à part, trois à la fois au plus.
- Le banc fige l'horloge de la page : `waitForFunction` de Playwright n'y avance pas, attendre depuis Node. `commun.mjs` resème le hasard à trois endroits (`SEMIS`), sinon décor cuit et décor complet n'ont ni les mêmes feuilles ni les mêmes animaux.
- `mer.bin` : longueur de l'en-tête (4 octets), en-tête JSON (`zone`, `lots`), puis pour chaque lot quatre blocs comprimés par meshoptimizer : place (x, y, z entre `org` et `org + 65535 × pas`, racine de la force du vent), lumière (rgb × échelle × 4, sur 8 bits), uv, triangles.
- `node compare.mjs couche dossier mer 600` (`debout`, `tablette`, `pc` ; lieu ; moment du match en images, 0 pour l'accueil) écrit les photos avant, allégée et leur écart multiplié par quatre. Il demande `playwright-core` ou `playwright`, et `meshoptimizer` (`PW=` leur dossier).
- Dans le cloud : `npm i meshoptimizer` dans un dossier temporaire, y lier le Playwright déjà installé dans `node_modules/playwright`, puis `PW=ce/dossier DENSITE=2`. Une paire de photos prend une trentaine de secondes ; en lancer trois ou quatre à la fois. La vitesse n'y est pas mesurée.
- `telephone/` : `version-essai` dans l'adresse (`leger-demi`, `-animaux`, `-image`, `-calcul`, `-rien`). `travail` est le temps médian passé dans le code à chaque image ; le reste de l'intervalle est de l'attente. `-image` retire aussi les bords lissés.
- `node betes.mjs dossier` : chaque espèce de face, avant et après `regrouper`, écart chiffré et planche `betes.jpg` (un peu plus d'une minute dans le cloud).
- Règles et gestes : `node tracer.mjs` puis `cargo run --release -- rejouer scene` ; `node gestes.mjs` puis `-- gestes scene`. À relancer après tout changement de `jeu.js`, `perso.js` ou `formes.js`.
- Web : `node web/construire.mjs`, `node ../hors-ligne.mjs`, `node web/assembler.mjs` ; puis, avec `CHROME=/opt/pw-browsers/chromium xvfb-run -a`, `node web/jouer.mjs dossier accueil` (`match`, `formats`, `pannes` : environ une minute chacun) et `node web/verifier.mjs dossier` pour la page privée. Il faut aussi `npm i binaryen@124` dans le dossier `PW` : le `wasm-opt` d'Ubuntu abîme le module. Un Chromium sans écran perd la carte graphique dès qu'une toile WebGPU s'affiche. Chrome est plus strict que wgpu sur le WGSL.
- Jeu en Rust contre JavaScript : `node exporter.mjs jeu` puis, dans `moteur/`, `cargo run --release -- suivre jeu` (tout le match, quelques secondes) et `-- suivre jeu 40 dossier` (photo comparée ; 6, 40 ou 90). `BRUT=1` lit la scène non comprimée ; **`web/construire.mjs` crée `jeu/paf.bin`, que l'outil lit alors à la place** : comparer deux moteurs sur la même source, sinon tout le feuillage semble changer. Pour comparer aussi une suite d'images : `film jeu 240 160 346 7`, même graine des deux côtés.
- Pendant `await moteur.pixels()` (essais seulement), aucun autre appel au moteur n'est possible. `portrait()` dessine tout de suite et ne rend que la lecture plus tard.
- Galerie : `node galerie/serveur.mjs [version git]`, puis `http://localhost:8141/app/animaux/index.html?atelier`. Espèces, tenues et couleurs viennent de `tirage()` ; un geste s'ajoute dans `GESTES` et `etat` de `app/animaux/animaux.js`.
- Téléphones : `.github/workflows/scene-test.yml` construit les deux applications d'essai et les fait jouer par un robot (simulateur d'iPhone, émulateur Android), à chaque push qui touche au moteur. Les Mac de GitHub sont lents : compter 20 minutes, ne pas annuler trop tôt. D'ici, le stockage de GitHub est refusé mais pas les journaux : `bash natif/photos-du-journal.sh numéro-du-job dossier` y retrouve les photos.
- Sur un iPhone, WebGPU demande une page en `https` : le serveur local de `telephone/` ne suffit pas pour Rust.
- `node pwa.mjs` : Paf dans la réserve de l'application, serveur coupé.
- Pièges rencontrés en cuisant : une matière vue d'un seul côté doit le rester, sinon elle bouche le miroir ; Three.js retourne la lumière des faces vues de dos ; une ombre au milieu d'une longue pièce demande des sommets (`decouper`) ; la simplification se juge sur la racine de la lumière, plus proche de l'œil.
