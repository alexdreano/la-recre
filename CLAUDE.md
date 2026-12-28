# La Récré

Portail de petits jeux web, public : https://alexdreano.github.io/la-recre/
HTML, CSS et modules JavaScript, sans build ni dépendance à installer. Textes du site, code et commits en français.

## Démarrer

```bash
python3 -m http.server 8140     # puis http://localhost:8140/
node outils/hors-ligne.mjs      # après un changement : la liste des fichiers de l'application
node outils/pages.mjs           # après un changement de projets.json : les pages du site
node outils/embarquer.mjs       # facultatif : le paquet des applications Android et iOS, dans natif/www/
node outils/verifier.mjs        # syntaxe, imports, fichiers communs, projets.json, pages, recherche
```

Ouvrir les fichiers directement (`file://`) ne marche pas : il faut le serveur.

**Pousser sur `main` publie le site** (GitHub Pages, une minute environ). Vérifier avant, et ne pousser que si on te l'a demandé. Le travail passe d'abord par la branche `dev`, qui publie le site de développement sur Cloudflare (`outils/cloudflare/LISEZMOI.md`). Branches et CI en deux schémas : `outils/livraison/LISEZMOI.md`.

## Plan du dépôt

| Chemin | Rôle |
|---|---|
| `index.html`, `jeux/`, `concept/`, `carnet/`, `aide/`, `installer/`, `vie-privee/`, `404.html` | le site simple, celui qu'on voit par défaut. En-tête, pied et listes sont recopiés par `outils/pages.mjs` entre des marqueurs `<!-- commun:… -->` : ne pas les modifier à la main |
| `portail/` | ce que partagent le site, la table de cubes et l'application : voir « Le portail » |
| `app/`, `sw.js`, `hors-ligne.json`, `manifest.webmanifest` | l'application à installer : une seule page, tout sans réseau ; voir « L'application » |
| `chiffres/` | « Les chiffres », les statistiques du site, publiques ; voir « Mesure des parties » |
| `patatras/` | « Patatras », un animal tiré au hasard en planche dans un parc fleuri, au matin, au couchant ou le soir : figures, grinds et règles (`jeu.js`), relief et obstacles sans dessin (`plan.js`), chutes (`chute.js`), modules (`parc.js`), sol peint (`sol.js`), massifs, fresque et lampions (`jardin.js`), ciel, ville et heures (`ciel.js`), lumière (`scene.js`), flou et lueurs (`image.js`), poussière, étoiles et pétales (`effets.js`), animaux (`perso.js`), planches (`planche.js`), matières et outils (`formes.js`), bruitages et lecture de la musique (`musique.js` lit `musique/*.m4a`, enregistrés avec `orchestre.js`) |
| `paf/` | « Paf », padel entre animaux tirés au hasard : un match, 3 niveaux ; règles et balle (`jeu.js`), court et rendu (`terrain.js`), quatre lieux tirés au hasard (`decor-*.js`), animaux en fourrure et raquettes (`perso.js`), végétation et lanternes (`flore.js`), matières, fourrure et outils (`formes.js`), flou et lueurs (`image.js`), bruitages et lecture de la musique (`musique.js` lit `musique/*.m4a`, un morceau par lieu, enregistrés avec `orchestre.js`) |
| `tofu/` | « Couic », esquiver le couteau d'un panda roux cuisinier : règles et mise en scène (`jeu.js`), les trois moments du jour (`ambiances.js`), cuisine et planche (`cuisine.js`), lac et montagnes (`paysage.js`), panda (`cuisinier.js`), tofu, tranches et ligne du couteau (`tofu.js`), rendu (`scene.js`, `image.js`, `effets.js`), matières et fourrure (`formes.js`), bruitages et lecture de la musique (`musique.js` lit `musique/*.m4a`, enregistrés avec `orchestre.js`) |
| `plouf/` | « Plouf », une grenouille bondit en musique de nénuphar en nénuphar ; règles (`jeu.js`), neuf heures du jour (`ambiances.js`), ciel (`ciel.js`), eau miroir (`eau.js`), rives (`rives.js`), assemblage de la scène (`scene.js`), flore (`flore.js`), grenouille (`perso.js`), frelon, plante carnivore et brochet (`dangers.js`), flou et lueurs (`image.js`), outils communs (`formes.js`) ; quatre airs (`airs.js`) joués bond par bond (`musique.js`) avec les notes de `musique/*.m4a`, enregistrées avec `orchestre.js` |
| `tralala/` | « Tralala », jeu de rythme à quatre pistes, un animal au marimba dans les nuages : cinq morceaux tirés au hasard et leurs notes (`morceaux.js`), orchestre enregistré (`musique/*.m4a`, écrit dans `orchestre.js`), marimba joué en direct (`voix.js`, `musique.js`), une ambiance par morceau (`decors.js`), scène et lumières (`scene.js`), nuages en volume (`nuages.js`, planche calculée par `atelier.js`), animaux (`betes.js`), instrument (`marimba.js`) et gestes calés sur les notes (`gestes.js`), flou et lueurs (`image.js`), matières (`formes.js`) |
| `vroum/` | « Vroum », course de karts : cinq circuits ou au hasard, trois tours, sept adversaires, trois vitesses ; circuits (`circuits.js`), calcul de la piste (`piste.js`), conduite et pilotes automatiques (`physique.js`), outils de décor (`decor.js`) et un décor par circuit (`decor-*.js`), karts et animaux (`kart.js`), surprises (`objets.js`), fumée et traces (`effets.js`), musique et moteurs (`musique.js`) |
| `hop/` | « Hop », jeu de plateforme vu de côté : cinq mondes dessinés à la main (`mondes.js`), saut et collisions sans Three.js (`physique.js`), sol (`terrain.js`), décors (`decor.js`), nuages, montagnes et cascades (`lointains.js`), rendu final : flou des lointains, lueurs, couleurs (`image.js`), plateformes et étoiles (`objets.js`), animal et adversaires (`perso.js`), musique (`musique.js` lit `musique/*.m4a`, enregistrés avec `orchestre.js`) |
| `pop/` | « Pop », lance-bulles : trois bulles pareilles éclatent, le reste tombe dans le lac ; grille et trajectoires sans image (`grille.js`), bulles et éclats en shader (`bulles.js`), ciels, eau et canard (`decor.js`), rives, glycine et lampions (`flore.js`), flou et lueurs (`image.js`), sons (`musique.js`) |
| `splatch/` | « Splatch », des mondes blancs à colorier en lançant de la peinture : taches et coulures dans un atlas unique (`peinture.js`), objets et leur éveil (`objets.js`), quatre mondes (`mondes.js`), formes de base (`formes.js`), lumière et particules (`scene.js`), musique (`musique.js`) |
| `zou/` | « Zou », un avion en papier plane de la maison au village puis à la mer, sans fin ; vol, chocs et caméra (`jeu.js`, réglages dans `REG`), suite des lieux et contacts (`monde.js`), pièces (`maison.js`), village (`toits.js`), îles (`mer.js`), ciel, mer et heures du jour (`scene.js`), courants et anneaux (`air.js`), avion (`avion.js`), matière et outils (`formes.js`), musique (`musique.js`) |
| `chut/` | « Chut », Squatteur Black, gros chat noir, vole des biscuits la nuit sans faire de bruit : plan des nuits, chemins et difficulté (`nuits.js`, sans affichage), maison et effets au sol (`scene.js`), meubles (`meubles.js`), chat (`chat.js`), chien, robot et perroquet (`gardiens.js`), bruitages et musique (`musique.js`) |
| `miam/` | « Miam », crêpes et pizzas de plus en plus folles : les gestes (`gestes.js`), les commandes (`recettes.js`), la surface des plats (`plat.js`), les garnitures (`garnitures.js`), les animaux gourmands (`betes.js`), la cuisine et le four (`cuisine.js`), le paysage et le kiosque (`decor.js`), musique et bruits (`musique.js`) |
| `ding/` | « Ding », flipper-fête foraine : trois billes, quatre attractions à allumer puis trois billes à la fois ; tracé (`plateau.js`), bille et batteurs (`physique.js`, sans dessin), table en bois et pelouse (`decor.js`), jardin autour (`flore.js`), manège, roue, rails (`attractions.js`), étincelles (`effets.js`), flou et lueurs (`image.js`), bruits et lecture de la musique (`musique.js` lit `musique/*.m4a`, enregistrés avec `orchestre.js`), matières et outils (`formes.js`) |
| `badaboum/` | « Badaboum », la tour à empiler : une grue balance 18 objets, trois par terre et tout s'écroule ; formes d'appui, poids et hauteurs des décors (`catalogue.js`), moteur physique maison (`physique.js`), objets modelés (`objets.js`), grue et planchers à ballons (`grue.js`), jardin, toits, nuages, étoiles (`decor.js`), sons (`bruits.js`) |
| `froufrou/` | « Froufrou », la poupée à habiller, femme ou homme : 26 thèmes, plus de 200 articles pour chacun ; voir plus bas |
| `gloups/` | « Gloups », le serpent en chenille : règles sur grille sans affichage (`grille.js`), chenille, cocon et papillon (`chenille.js`), fruits et obstacles (`fruits.js`), jardin (`jardin.js`), lumière et caméra (`scene.js`), musique (`musique.js`) |
| `oups/` | « Oups », un serveur traverse une longue salle en plein air avec un plateau de plus en plus chargé, au milieu de dizaines d'animaux attablés : ce que font les plats (`plateau.js`) et le parcours, les convives, ceux qui se lèvent et la difficulté (`salle.js`), tous deux sans affichage ; trois lieux qui s'enchaînent à pied, sans coupure (`lieux.js`), convives dessinés par espèce et leurs gestes (`peuple.js`), tables et obstacles (`meubles.js`), plats (`plats.js`), espèces et serveur (`betes.js`), feuillages (`flore.js`), flou et lueurs (`image.js`), musique (`musique.js` lit `musique/*.m4a`, enregistrés avec `orchestre.js`), matières et outils (`formes.js`) |
| `ouf/` | « Ouf », un pompier au secours de la ville : quinze situations, trois outils (échelle, lance, toile) et la difficulté (`secours.js`, sans affichage) ; décor de chaque situation et ses témoins (`lieux.js`), ville, ciel et heures (`ville.js`), camion et outils (`engins.js`), objets qui tombent ou gênent (`objets.js`), flammes, fumée et confettis (`effets.js`), animaux et tenues (`betes.js`), feuillages (`flore.js`), flou et lueurs (`image.js`), musique (`musique.js` lit `musique/*.m4a`, enregistrés avec `orchestre.js`), matières et outils (`formes.js`) |
| `scritch/` | « Scritch », l'atelier de dessin sans fin, avec un caméléon : mise en place, gestes et surprises (`jeu.js`), moteur de peinture sur la carte graphique, eau et retours en arrière (`encre.js`), du doigt au trait (`trait.js`), six supports (`supports.js`), dix outils, palette et bocal (`outils.js`), table et lumières (`atelier.js`), bois (`bois.js`), objets à attraper (`physique.js`), caméléon (`cameleon.js`), poussière et éclats (`effets.js`), dessins gardés et image à emporter (`memoire.js`), envies de dessin (`idees.js`), outils qui dessinent tout seuls (`demo.js`) et les dix œuvres qu'ils savent faire (`oeuvres.js`, vignettes dans `img/oeuvres/`), bruits (`sons.js`) et lecture de la musique (`musique.js` lit `musique/*.m4a`, enregistrés avec `orchestre.js`) |
| `cling/` | « Cling », circuit de billes à construire : poser des objets, lâcher la bille, viser la tasse ; 24 niveaux et leurs montages enregistrés (`niveaux.js`), objets et déroulement d'un essai (`pieces.js`), moteur physique maison (`physique.js`), tous trois sans affichage ; construction à la souris, au doigt et au clavier (`atelier.js`), circuit de l'accueil et du bac libre (`vitrine.js`), objets modelés (`modeles.js`), billes de verre calculées (`billes.js`), quatre lieux (`lieux.js`), animal gourmand (`bete.js`), lumière, caméra, loupe et trace (`scene.js`), bois (`bois.js`), flou et lueurs (`image.js`), roulement, chocs et lecture de la musique (`musique.js` lit `musique/*.m4a`, enregistrés avec `orchestre.js`), matières et outils (`formes.js`) |
| `psst/` | « Psst », vingt énigmes à manipuler, tirées au hasard, cinq par coffre, dans un grenier la nuit : règles, tirages, solution et indices de chaque énigme, sans affichage (`regles.js`), mise en scène des énigmes (`enigmes-1.js` à `enigmes-4.js`), gestes à la souris, au doigt et au clavier (`mains.js`), déroulement, indices et coffre (`jeu.js`), grenier et caméra (`scene.js`), coffre, lueurs et dormeurs (`objets.js`), animaux et accessoires (`jouets.js`), matières et outils (`formes.js`), flou et lueurs (`image.js`), bruits (`bruits.js`) et lecture de la musique (`musique.js` lit `musique/*.m4a`, enregistrés avec `orchestre.js`) |
| `bim/` | « Bim », onze mini-duels à deux sur le même écran, ou seul contre un animal (trois niveaux) : règles, robots et noms des duels sans affichage (`regles.js`), déroulement d'une rencontre, fiches et tableau de bord (`jeu.js`), commandes à deux au clavier et au doigt (`commandes.js`), duel en cours et son décor (`theatre.js`), mises en scène (`duels-1.js` : la fête et la coupe ; `duels-2.js` : les autres), quatre lieux (`lieux.js`), lumière et caméras, une ou deux vues (`monde.js`), animaux (`betes.js`), feuillages (`flore.js`), effets (`effets.js`), flou et lueurs (`image.js`), bruitages et lecture de la musique (`musique.js` lit `musique/*.m4a`, enregistrés avec `orchestre.js`), matières et outils (`formes.js`) |
| `toctoc/` | « Toc Toc », une île à construire, où 22 animaux viennent frapper à la porte : ce qu'on pose, ce que veut chaque animal, sans affichage (`regles.js`) ; déroulement, gestes, palette, carnet et sauvegarde (`jeu.js`), maisons et ponts qui s'accordent à leurs voisins (`batir.js`), plantes (`plantes.js`), objets (`objets.js`), sol, eau et rebonds (`ile.js`), quatre îles à quatre moments du jour (`ambiances.js`), îles de l'accueil (`vitrines.js`), animaux (`betes.js`), leur vie, leurs visites et leurs envies (`vie.js`), chemins (`chemins.js`), lumière et caméra (`scene.js`), flou et lueurs (`image.js`), poussière et confettis (`effets.js`), musique et bruitages (`musique.js` lit `musique/*.m4a`, enregistrés avec `orchestre.js`), matières et outils (`formes.js`) |
| `dring/` | « Dring », une petite épicerie qui grandit : quatre boutiques à la suite (village, port, montagne, marché de nuit), plans et contenu (`boutiques.js`), règles, clients, aides, imprévus et robot sans affichage (`economie.js`), chemins (`chemins.js`), prix calculés (`prix.js`) ; mise en scène, écrans et sauvegarde (`jeu.js`), lieux, sols et clôtures (`lieux.js`), étals, ateliers, cultures et décorations (`postes.js`), marchandises (`biens.js`), espèces (`betes.js`) dessinées par groupes avec leurs gestes (`peuple.js`), pièces, bulles, pancartes et photos des objets (`effets.js`), feuillages (`flore.js`), flou et lueurs (`image.js`), musique en deux bandes qui se superposent (`musique.js` lit `musique/*.m4a`, enregistrés avec `orchestre.js`), matières et outils (`formes.js`) |
| `fonce/` | « Fonce », course sans fin dans les rues d'un marché, vue de dos, sur trois files : le parcours, toujours franchissable (`parcours.js`), saut et collisions (`physique.js`), pilote automatique (`robot.js`) et preuve (`essai.mjs`), tous sans affichage ; cinq lieux qui s'enchaînent, en tronçons réutilisés (`lieux.js`, `bati.js`, `accessoires.js`), ciel et lumières de chacun (`ciel.js`), obstacles, fruits et surprises (`obstacles.js`), pastèque géante, bulle et arche du record (`hautsfaits.js`), cinq animaux et leurs chapeaux (`coureurs.js`, fourrure dans `pelage.js`), défis (`defis.js`), caméra et rendu (`scene.js`, `image.js`, `effets.js`), matières, outils et courbure du monde (`formes.js`), airs (`airs.js`), bruitages et lecture de la musique (`musique.js` lit `musique/*.m4a`, enregistrés avec `orchestre.js`) |
| `dodo/` | « Dodo », coucher un bébé animal, du bain à la berceuse : la soirée, ses envies et ses imprévus, sans affichage (`soirees.js`) ; déroulement, main du joueur, clavier, bêtises, album (`jeu.js`), chaque geste (`gestes.js`), dix bébés (`betes.js`), leur peau, leur fourrure et la mousse, qui se salissent, moussent, se mouillent et gonflent point par point (`pelage.js`), chambre et lampes (`chambre.js`), lits et couette (`lit.js`), baignoire (`bain.js`), ciel et météo (`dehors.js`), théâtre d'ombres (`theatre.js`), objets, doudous et pyjamas (`objets.js`), gouttes et bulles (`eclats.js`), lumière (`scene.js`), flou, lueurs et nuit (`image.js`), bruitages et voix (`bruits.js`), lecture de la musique (`musique.js` lit `musique/*.m4a`, enregistrés avec `orchestre.js`), matières et outils (`formes.js`) |
| `grenouille/`, `skate/`, `padel/` | anciennes adresses de Plouf, Patatras et Paf, simples redirections |
| `commun/` | ce qui vient d'ailleurs, hébergé avec le site : Three.js, Rapier et les lettres, chacun avec sa licence. Le numéro de version est dans le nom du dossier |
| `natif/` | les projets Android et iOS, voir « Le paquet Android et iOS » |
| `outils/` | paquet des applications (`embarquer.mjs`), vérification, objets 3D pour les vignettes, photos des cubes (`cubes.mjs`, `studio-cubes.js`) et leur planche (`planche-cubes.html`) ; rien n'est utilisé par le site |

Dans chaque jeu, sauf Froufrou : `index.html` → `main.js` (commandes tactiles) → `cadre.js` (`lancer`) → `jeu.js` (`start`) → décor et personnages.

## Règles du projet

- **Un dossier = un jeu autonome.** Jamais d'import d'un jeu vers un autre, chemins relatifs uniquement.
- **Cinq fichiers sont communs et copiés** : `cadre.js`, `son.js`, `tactile.js`, `mesure.js`, `cadre.css`. Une correction dans l'un se recopie dans tous les jeux ; le vérificateur le contrôle. Froufrou n'utilise que `mesure.js`, dans `froufrou/js/`.
- **Clavier et doigt**, ordinateur et téléphone, pour chaque jeu et chaque nouvelle action. Sur téléphone, un jeu se joue debout comme couché : la caméra s'adapte quand `cam.aspect < 1`.
- **Même expérience partout** : « La Récré » en haut à gauche hors partie, pause et son en haut à droite. Boutons « Jouer », « Reprendre » (Espace), « Recommencer » (R), « Rejouer », « La Récré » (Échap). Le record est rappelé au départ et à la fin.
- **Neutre** : aucun vrai prénom (un surnom inventé et drôle est permis, comme Squatteur Black), aucune allusion à des proches, à une marque ou à un autre projet, aucun cliché sur un pays.
- **Personnages tirés au hasard**, jamais de choix homme / femme (seule exception : Froufrou, où on choisit au départ). Pas de spectateurs ni de figurants (sauf les clients d'Oups).
- **Discret sur sa fabrication** : le site ne dit nulle part comment le projet est géré et ne renvoie pas vers son dépôt.
- **Aucune promesse** : ne parler ni d'argent (gratuit, payant, achat, publicité), ni d'inscription ou de compte, ni de ce que le site sera plus tard.
- **« Notre choix »** est l'ordre de `projets.json`, décidé à la main (Patatras, Paf, Plouf, Oups, Zou, Chut en tête) : un nouveau jeu s'ajoute à la fin, sa date `ajoute` suffit à le mettre en avant.
- **Peu de texte.** Simple, clair, pas d'âge conseillé.
- **Beau d'abord** : suivre le standard ci-dessous, pas de jaune partout ni de style générique.
- **Pas de mur invisible** : une limite se voit, et on ne traverse pas les éléments.
- **Vignettes** : toutes composées de la même façon, voir « Vignettes » dans le standard. JPEG de 1100 × 688.

## Le standard

Tout nouveau jeu et toute refonte le suivent d'office. L'idée : **un monde miniature qu'on a envie de toucher**. Chaque jeu a son lieu et son ambiance, mais tous semblent venir du même film d'animation. Références : `chut/` (nuit, fourrure), `miam/` (couchant, matières), `hop/` (nature, profondeur, musique), `zou/` (grands espaces).

**Image**
- Un moment précis (matin, couchant, nuit de lune…) : une lumière principale chaude, des ombres douces et colorées, jamais noires ; le soleil et les lampes rayonnent. Même la nuit reste colorée et lisible.
- Couleurs franches et harmonieuses, deux ou trois teintes dominantes par lieu, jamais d'image voilée ou délavée.
- Trois plans : premier plan détaillé, zone de jeu nette, lointains légèrement flous (`hop/image.js`, à copier dans le jeu).
- De vraies matières : fourrure, bois ciré, céramique, feuillage dense, eau qui reflète. Ni plastique lisse, ni contour noir, ni aplat de dessin animé, ni grand sol vide, ni élément répété à l'identique.
- Le décor vit même quand on ne joue pas (herbe, pétales, eau, lumières). Plusieurs ambiances par jeu.

**Personnages**
- Des animaux ou des objets ronds, grands yeux brillants, joues roses, un détail qui les rend uniques. Pas d'humain, sauf la poupée de Froufrou.
- Ils respirent, clignent des yeux, réagissent. L'échec fait rire.

**Musique et bruitages**
- Instruments doux : cordes frottées, flûte, piano feutré, cor, basson, marimba, chœur, cloches douces. **Interdits** : guitare, clavecin, corde pincée de synthèse (`audio.pluck`), ondes carrées ou en dents de scie à nu, sons de vieille console, aigus stridents.
- Une vraie mélodie originale (ou du domaine public pour Tralala), en plusieurs parties, d'au moins une minute avant de boucler, adaptée au jeu et différente selon les mondes.
- Méthode : écrire la partition et l'orchestre dans `orchestre.js`, enregistrer en `musique/*.m4a`, comme `hop/` et `ding/`.
- Bruitages ronds, courts, boisés, accordés à la musique. Réussir fait monter les notes, rater donne un son grave et drôle. La musique reste derrière.

**Interface**
- Le tableau de bord est fait de `.capsule` (dans `cadre.css`) : icônes en relief, gros chiffres, rien posé à nu sur l'image. Tout glisse ou rebondit doucement, rien n'apparaît d'un coup. L'image explique plus que le texte.

**Jeu**
- Compris en cinq secondes. Facile au début, puis la difficulté monte sans plafonner. Rien d'injuste : pas de sol qui disparaît, un danger se voit venir.

**Vignettes** : côte à côte sur l'accueil, elles doivent former une seule collection.
- **Un seul héros** (l'animal ou l'objet du jeu), entier, en gros plan : 60 à 70 % de la hauteur de l'image. De trois quarts, à hauteur de ses yeux, il regarde vers nous et il est en pleine action, joyeux.
- **Au centre** : le héros et l'action tiennent dans le carré central (688 × 688), car le téléphone coupe les côtés ; rien d'important à moins de 50 px du haut et du bas.
- **Autour** : un ou deux objets qui racontent le jeu, plus petits. Derrière, le vrai lieu du jeu, reconnaissable mais flou.
- **Lumière** : chaude, venant du haut à gauche, un liseré clair qui détache le héros, une ombre douce sous lui. Couleurs franches, jamais de grande zone vide, noire ou blanche.
- Ni texte, ni interface, ni humain (sauf la poupée de Froufrou). La dominante s'accorde à la `couleur` de la carte.
- La juger en petit (300 px de large), au milieu des autres, sur ordinateur et sur téléphone.

**Images des cubes** (`portail/img/cubes/`, WebP de 780 × 450, moins de 60 Ko) : sur l'accueil, un cube fait 80 à 130 px de large ; la vignette y serait illisible.
- Un seul héros, le vrai objet 3D du jeu, à 75–93 % de la hauteur, liseré crème, disque clair derrière, fond uni vif accordé à la `couleur`. Pas de décor, un accessoire au plus. Une grosse tête se lit mieux qu'un corps entier (`coupe`).
- La pose se décrit dans `POSES` de `outils/studio-cubes.js`, puis `node outils/cubes.mjs mon-jeu` prend la photo (`tout` : toutes ; sans nom : celles qui manquent). Juger sur `outils/planche-cubes.html` et sur l'accueil, `?heure=jour`, `soir` et `nuit`.
- Facultative : sans elle, le cube montre la miniature, puis la vignette.

**Avant de montrer un jeu**
1. Comparer ses captures à celles de `chut/`, `miam/` et `hop/` : s'il paraît plus pauvre à côté, il n'est pas fini.
2. Le regarder en pleine partie, pas seulement sur la vignette : ordinateur, 844 × 390 et 390 × 844.
3. Mesurer la fluidité, et les aigus et la saturation de la musique ; dire ce qui n'a pas pu être écouté ou essayé sur un vrai téléphone.

## Le contrat d'un jeu

`main.js` appelle `lancer(start, 'identifiant', commandes)`. `start(scene, { best, garder, tactile, done })` doit renvoyer :

```js
{ etat: () => st,        // 'play' pendant la partie, 'pause' en pause ; le reste est libre
  bilan: () => ({ score, choix, gagne }), // pour la mesure, tout est facultatif ; `libre: true` si le jeu n'a pas de fin
  pause, reprendre,      // appelés quand on quitte l'onglet, puis après un décompte au retour
  sonNeuf(),             // le moteur audio a été recréé : relancer la musique
  destroy(),
  dbg: { vis: {} } }     // accès de test ; vis.off = true coupe la pause automatique
```

- Les boutons des fiches et du tactile envoient de vraies touches (`data-touche="Space"`) : un jeu n'écoute que le clavier.
- Sauvegardes préfixées (`skate:record` ; Patatras et Paf gardent leurs anciens préfixes `skate:` et `padel:` pour ne perdre aucun record) : tous les jeux partagent le stockage du navigateur. Les clés `recre:` sont celles du portail ; un jeu ne lit que `recre:muet`, `recre:moi` et `recre:retour`, Froufrou compris.
- Three.js 0.170 vient de `commun/` par l'`importmap`, à la même adresse partout : il n'est téléchargé qu'une fois. Rien ne se charge depuis un autre site, le vérificateur le refuse ; un module de Three.js qui manque s'ajoute dans `commun/three-0.170.0/jsm/`.
- `start` reçoit `tactile` : s'en servir pour alléger ombres, résolution et feuillages sur téléphone.

- Les fiches sont des `.carte` dans un `.panneau`, le chargement un `.charge` : leur style vient de `cadre.css`. Le `style.css` d'un jeu règle `--ink` (couleur foncée) et `--vif` (la `couleur` de sa carte dans `projets.json`), puis son propre tableau de bord, caché hors partie.
- `data-st` sur `.jeu` (`load`, `intro` ou `choix`, `play`, `pause`, `end`) décide des boutons visibles. Échap en pause ou à la fin doit garder le record puis appeler `done`.
- Le coin haut droit (122 px) est réservé à la pause et au son.

## Le portail

| Fichier de `portail/` | Contenu |
|---|---|
| `site.js`, `site.css` | le site simple : recherche rapide (`/`), accueil, carnet, surprises |
| `liste.js`, `tris.js`, `recherche.js` | cartes, tris et filtres ; recherche tolérante, sans serveur (fautes, sons proches, mots voisins) |
| `fiche.js` | la fiche d'un jeu, passage obligé avant de jouer ; tout lien vers un jeu l'ouvre. Adresse `?jeu=hop` |
| `tirage.js` | le tirage au sort, avec « Relancer » |
| `carnet.js` | ce que le navigateur retient : jeux explorés, favoris, records, secrets (`SECRETS`), version préférée |
| `cubes.js` | la table de cubes : physique, gestes, passage d'une page à l'autre sans rechargement |
| `cubes-pages.js`, `cubes-pieces.js` | ce que chaque page pose sur la table ; plaques, petits cubes, jetons, cœurs |
| `cubes-scene.js`, `cubes-objets.js`, `cubes-bois.js`, `cubes-sons.js` | lumière et caméra, objets, bois, sons |
| `installer.js` | bouton d'installation, et marche à suivre selon l'appareil |

- La version (`data-mode` sur `<html>` : `simple` ou `cubes`) se change à tout moment ; `?mode=cubes` la force. Sans WebGL ou en cas d'erreur, le site simple reprend la main.
- Une nouvelle fonction du site se fait **dans les deux versions**, et dans l'application si elle concerne la liste des jeux.
- `recre:retour` (stockage de session) note d'où l'on est parti : « La Récré », dans un jeu, y ramène (`cadre.js`).
- Essayer : `node outils/servir.mjs 8140` (page 404 comprise), `?test` expose `window.cubes`, `node outils/essai-recherche.mjs` vérifie la recherche.

## L'application

- `outils/hors-ligne.mjs` écrit `hors-ligne.json` : chaque fichier avec son empreinte et sa taille. **À relancer après tout changement**, sinon l'application ne le verra pas ; le vérificateur le contrôle.
- `app/hors-ligne.js` télécharge, vérifie la taille, puis bascule d'un coup sur la nouvelle version ; seuls les fichiers changés sont repris. `sw.js` ne fait que servir ces fichiers à l'application et aux jeux ; le site passe toujours par le réseau.
- Une fois l'application ouverte sur un appareil, ses jeux viennent de cette réserve : en développant, travailler dans un navigateur où elle n'a pas été téléchargée, ou effacer les données du site.

## Le paquet Android et iOS

- `outils/embarquer.mjs` assemble `natif/www/` (hors du dépôt) à partir de `hors-ligne.json` : l'application et les jeux, sans le site, ni chiffres ni mesure d'audience. Le lancer après `outils/hors-ligne.mjs`. Il échoue si un fichier, un import ou un lien manque, ou si une adresse extérieure reste.
- Il pose `data-natif` sur `<html>`. Le code partagé s'en sert (`natif` et `page()` dans `portail/liste.js`, `cadre.js`, `tactile.js`) : pas de réserve à télécharger, pas de service worker, pas de plein écran du navigateur.
- Dans ce paquet, un lien vers un dossier (`hop/`) ouvre l'accueil : toujours écrire `hop/index.html`, ce que fait `page()`.

- `natif/` contient les deux projets Capacitor ; mode d'emploi dans `natif/LISEZMOI.md`. `natif/pont.js`, chargé en tête de chaque page du paquet, fait le partage d'image, le bouton retour d'Android et l'écran de lancement. Il ne sert pas au site.
- **`dev` envoie les applications en test, `main` les met en ligne** (`.github/workflows/applications.yml`), dès que la variable de dépôt `APPLICATIONS` vaut `oui`. La version affichée n'est écrite que dans `natif/package.json`. Voir « Publier » dans `natif/LISEZMOI.md`. Aucune clé dans le dépôt, qui est public.

## Le thème

`portail/theme.js` : système (d'origine), clair ou sombre, gardé dans `recre:theme` ; tout bouton `.theme` fait passer au suivant. Un petit script en tête de page (dans `outils/pages.mjs`, et dans `app/index.html`) pose `data-theme` et `data-choix` sur `html` avant l'affichage. Les couleurs sombres sont à la fin de `portail/site.css`, `portail/cubes.css` et `chiffres/style.css` : dans une nouvelle règle, prendre les variables (`--carte`, `--brume`, `--encre`…), jamais `#fff` en fond. Sur la table de cubes, sombre veut dire nuit, clair veut dire jour, ou couchant de 17 h à 21 h ; `?heure=soir` force un moment. Les jeux gardent leur propre lumière.

## Mesure des parties, ouverte à tous

- `mesure.js` suit `data-st` et signale l'ouverture du jeu, la fin du chargement (l'état quitte `load`), puis début, fin ou abandon de chaque partie, avec durée, score, choix, rang dans la visite et images par seconde. Rien n'est envoyé hors du site publié ni avec `?test` ; en local, écouter l'événement `mesure` sur `window`. L'accueil et `chiffres/` utilisent la même copie, `portail/mesure.js`.
- **Anonyme** : ni cookie, ni identifiant, ni adresse IP enregistrée, ni rien de ce que le joueur écrit. Tout ce qui est noté tient dans une phrase de `vie-privee/` : une nouvelle mesure s'y ajoute.
- `chiffres/` est la page publique (`#hop` ouvre le détail d'un jeu). `noms.js` décrit l'unité du score et les choix de chaque jeu : un choix absent de cette liste n'est jamais affiché, car n'importe qui peut en envoyer un. **À compléter pour un nouveau jeu ou un nouveau choix.**
- `portail/donnees.js` lit les chiffres, pour cette page et pour l'accueil (étoile du jeu du moment, parties jouées dans l'étiquette). Le site doit rester parfait sans eux : compteurs vides ou serveur en panne.
- `outils/mesure/` est le programme Cloudflare gratuit : `serveur.js` reçoit les parties et rend `GET /accueil` et `GET /stats?jours=30`, sans clé ; `schema.sql` décrit la base D1. Les nouvelles lignes de `parties` sont ajoutées toutes les minutes au plus à `resume` (un total par jour), à la demande : il n'y a rien à lancer. Il se publie à part, depuis ce dossier : `npx wrangler deploy`. Une nouvelle colonne s'ajoute dans `schema.sql` et, avant de publier, par un `ALTER TABLE` sur la base en ligne. Repartir de zéro : vider les deux tables.
- Essai en local : `npx wrangler dev --port 8799`, puis `?serveur=http://localhost:8799` sur l'accueil ou `chiffres/`.
- Sur Cloudflare, le site et la mesure partagent une adresse (`/mesure/`) : `outils/cloudflare/publier.mjs` remplace les adresses de GitHub Pages dans une copie, `.publication/`. Voir `outils/cloudflare/LISEZMOI.md`. Un nouveau fichier qui cite l'adresse du site l'écrit en entier, comme les autres, pour être remplacé.
- `?moi=1` sur un jeu publié : cet appareil n'est plus compté (`recre:moi`), ni pour les parties ni pour les visites ; `?moi=0` annule.

## Froufrou

Jeu d'habillage, à la souris et au doigt, en portrait comme en paysage : il a sa propre interface et ne suit pas le contrat ci-dessus.

| Fichier de `froufrou/js/` | Contenu |
|---|---|
| `themes.js` | les 26 thèmes : noms, indices, couleurs |
| `clothes.js`, `clothes2.js` | hauts, bas, robes et ensembles |
| `homme.js`, `homme2.js` | articles propres à l'homme : hauts, bas et ensembles ; accessoires |
| `catalog.js` | tous les articles ; qui porte quoi (`va`), noms et couleurs adaptés à l'homme (`nom`, `teintes`) |
| `accessories.js`, `accessories2.js` | chaussures, bijoux, coiffes, lunettes, ailes et capes, gants et objets |
| `body.js`, `visage.js`, `hair.js`, `doll.js` | corps (deux gabarits, `f` et `h`), visage dessiné par la matière (yeux, bouche, clignements), coiffures et barbes, assemblage, poses et réactions |
| `materials.js`, `matiere.js`, `image.js` | tissus, peau et cheveux ; matières du décor et herbe ; rendu final : ombres douces, lointains flous, lueurs, couleurs |
| `scenes*.js`, `decor.js`, `betes.js` | décors, éléments communs aux décors, petits animaux qui les habitent (table `BETES`) |
| `game.js`, `audio.js`, `orchestre.js` | niveaux, notes, album, interface ; lecture de la musique et bruitages ; partition des six airs de `musique/*.m4a` (`LIEUX` dans `audio.js` dit quel air va avec quel thème) |
| `thumbs.js`, `thumbs-h.js` | ordre des vignettes dans `img/vignettes.webp` (femme) et `img/vignettes-h.webp` (homme) |

- `th: 'h2 a1'` dans un article : points rapportés par thème ; le code est le `k` de `themes.js` (`h` hiver, `va` Saint-Valentin).
- Le choix Femme / Homme est à l'accueil ; Échap (ou la flèche retour) y ramène à tout moment. Chacun a son niveau et sa tenue : `S.m` dit qui joue, `S.alt` garde la partie de l'autre.
- `gabarit('f' ou 'h')` change le corps actif (`MOD`) ; `new Doll(m)` l'appelle. Un vêtement doit donc lire `torsoA`, `J`… au moment où il est construit, jamais au chargement du module.
- Un article sans `m` va aux deux, sauf ceux de la liste `FEMME` de `catalog.js` ; `m: 'h'` le réserve à l'homme. Garder au moins un article à 2 points par thème pour les hauts, les bas, les ensembles et les chaussures de l'homme.
- Tout est disponible dès le départ, rien à débloquer.
- Un article absent de `thumbs.js` est dessiné par le jeu. Si l'apparence d'un article change, vider la liste (`export default [];`) pour tout redessiner. `?test` puis `jeu.dbg.vignettes('f')` ou `('h')` rend une planche : `L` est la liste, `png` l'image (à passer en WebP).
- Pour regarder de près : `jeu.dbg.vue({ m: 'h', decor: 'noel', tenue: { haut: 'pull', bas: 'jean' }, vue: 'visage', ry: .4 })` ; `vitrine: 1` met la tenue d'accueil du décor.
- Un décor règle sa lumière dans ce qu'il renvoie (`key`, `hemi`, `rim`, `env`, et `eclat`, `sat`, `flou`, `expo` pour l'image finale). Les couleurs passent à l'écran une seule fois, à la fin, dans `image.js`.
- Three.js est ici une version réduite, dans `vendor/` : une classe qui n'y est pas encore doit y être ajoutée en la reconstruisant.
- Les sauvegardes gardent l'ancien nom (`girlz-v1`, base `girlz`) pour ne perdre ni niveau ni photo.

## Tester un changement

- `?test` expose `window.jeu.dbg`. Les noms varient un peu ; voir la fin de `jeu.js`. En général `begin()` lance la partie, `sim(secondes)` avance sans attendre et `sc` donne la scène (`S`), la caméra (`cam`) et le rendu (`R`).
- `?tactile` force les commandes au doigt. Regarder aussi en 844 × 390 et en 390 × 844.
- Couic : `?ambiance=matin`, `couchant` ou `nuit` force un moment du jour ; sinon il avance à 28 s et à 58 s, et chaque partie commence au suivant. `jeu.dbg.sim(secondes, robot)` avance la partie. La difficulté est dans `STAGES` et `speedAt`, en tête de `jeu.js`.
- Paf : `?decor=mer`, `serre`, `aurore` ou `ocean` force un lieu ; `jeu.dbg.pick(0 à 2)` lance un match à ce niveau, `sim(secondes, robot)` avance, `go()` relance l'affichage. En ajouter un : créer `decor-nom.js` (exports `reglages`, lumière et couleurs du court, et `monter`, qui rend son animation), l'inscrire dans `DECORS` de `terrain.js`, puis dans `DUREES` et `GAMMES` de `musique.js` avec un air du même nom dans `orchestre.js`. Un animal s'ajoute dans `ESPECES` de `perso.js`. Portée et moment des frappes sont dans `jeu.js` : l'animation les suit, elle ne les décide pas.
- Patatras : `jeu.dbg.animal('renard')` (`roux`, `lapin`, `raton`, `ours`) change l'animal, `jeu.dbg.heure('matin', true)` (`couchant`, `soir`) l'ambiance. Tout ce que la planche touche est dans `plan.js` : le décor le suit, jamais l'inverse. Sauvegardes : `skate:record` et `skate:moment`.
- Plouf : la difficulté suit `niveau(i)` (une couronne ou 34 rangs) et se règle en tête de `jeu.js` : `REBOND`, `ECART`, `RAYON`, et `DES` pour le niveau où chaque danger apparaît. Un rang doit toujours rester franchissable ; `jeu.dbg.sim(secondes, robot)` permet de le mesurer. L'heure du jour ne change rien aux règles : elle avance à chaque couronne ou au bout de 45 rangs (`jeu.dbg.heure()` passe à la suivante), seule la portée de la vue suit les couronnes. `jeu.dbg.avance(secondes)` anime sans attendre, même à l'accueil. L'orchestre suit le bond : chaque note enregistrée est rejouée à la bonne hauteur et à la bonne durée. Pour refaire un instrument : `(await import('/plouf/orchestre.js')).wav('flute')`, puis convertir en m4a.
- Tralala : `?morceau=ode`, `cancan`, `roi`, `lune` ou `huit` force un morceau, `?animal=roux`, `lapin`, `loutre`, `koala`, `chat` ou `ours` un musicien ; `jeu.dbg.sim(secondes, part)` joue tout seul (`part` : proportion de notes réussies), `jeu.dbg.vis.sec = 1` lance sans attendre la musique, `jeu.dbg.vis.auto = true` joue en temps réel avec le son. L'accompagnement ne contient jamais les notes de l'enfant. Un « top » à 0,1 s de chaque bande, retiré à la lecture, annule le décalage du décodeur : le morceau commence à 0,5 s (`TOP` et `DEBUT`, les mêmes dans `orchestre.js` et `musique.js`). Ajouter un morceau : une entrée dans `MORCEAUX`, un arrangement dans `orchestre.js` à enregistrer en deux bandes (`nom.m4a`, et `nom-eclat.m4a` qui monte quand on joue bien), une ambiance du même nom dans `decors.js`. Ne prendre que des airs originaux ou du domaine public.
- Vroum : `jeu.dbg.vis.auto = true` laisse le pilote automatique conduire pendant `sim()`. `?circuit=prairie`, `lagon`, `banquise`, `cosmos` ou `ville` force un circuit. La conduite se règle dans `REG` (`physique.js`). Le record est un temps, gardé par circuit et par vitesse (`vroum:record:lagon:0` à `2` ; la prairie garde `vroum:record:0` à `2`). Ajouter un circuit : une entrée dans `CIRCUITS` (tracé, relief, lieux), un `decor-nom.js` bâti avec les outils de `decor.js`, un air original dans `MORCEAUX` de `musique.js`, une image `img/nom.jpg` (528 × 363).
- Hop : `?monde=1` à `5` ouvre un monde ; `jeu.dbg.charger(i)`, `va(x, y)` et `sim(s)` pour s'y placer. Après tout changement de `mondes.js` ou de `physique.js`, lancer `node hop/parcours.mjs` : il vérifie que chaque monde se finit et que chaque étoile s'attrape. Sauvegardes : `hop:mondes` et `hop:record`.
- Pop : `jeu.dbg.sim(secondes, part, rythme)` joue tout seul (`part` : proportion de bons tirs, −1 pour ne pas tirer ; `rythme` : secondes entre deux tirs). `grille.js` s'importe seul dans Node pour vérifier la grille.
- Splatch : `jeu.dbg.charger(0 à 3)` ouvre un monde, `jeu.dbg.sim(secondes, cadence)` laisse un robot lancer `cadence` boules par seconde, puis `jeu.dbg.go()` relance l'affichage. Ajouter un monde : une entrée dans `MONDES` et un air du même rang dans `AIRS`. Record : `splatch:record` (mondes finis d'affilée) et `splatch:temps` (meilleur temps des quatre).
- Gloups : `jeu.dbg.vis.auto = true` fait jouer un pilote automatique pendant `sim()`. Vitesse, obstacles, métamorphose et points se règlent dans `REG` (`grille.js`).
- Zou : `jeu.dbg.vis.auto = true` fait suivre la route des anneaux pendant `sim()`. Un lieu est une fonction de `maison.js`, `toits.js` ou `mer.js` : décor, contacts, courants et routes d'anneaux y sont posés ensemble.
- Chut : `jeu.dbg.begin(nuit, graine)` ouvre une nuit précise, `jeu.dbg.sim(secondes, true)` laisse le joueur automatique la jouer. La difficulté est la liste `NUITS` de `nuits.js` ; chaque plan est refait tant qu'il n'est pas faisable.
- Miam : `jeu.dbg.aller('garnit')` joue tout seul jusqu'au début d'un geste (`pate`, `roule`, `saute`, `sauce`, `secoue`, `garnit`, `creme`, `four`, `coupe`, `sert`) ; `jeu.dbg.vis.rate = 1` rate exprès. Une garniture s'ajoute dans `G` de `garnitures.js`, un enchaînement de gestes dans `recettes.js`.
- Ding : `jeu.dbg.sim(secondes, adresse)` joue tout seul (`adresse` de 0 à 1) et rend score, billes coincées et sorties, qui doivent rester à 0. Tout ce que la bille touche est dans `plateau.js` : le dessin le suit pour les parois simples, pas pour les attractions. `jeu.dbg.heure(0 à 1)` va du jour au soir, qui tombe pendant les trois billes.
- Oups : `jeu.dbg.sim(secondes, adresse)` joue tout seul (`adresse` de 0 à 1) ; `jeu.dbg.lieu(0 à 2, mètres)` part de la terrasse, du bateau ou de la neige, à cette distance du départ (un passage vers le lieu suivant commence à 192 m, puis tous les 224). Tout est construit au chargement et posé 122 m devant, dans la brume : ne rien faire naître plus près. L'équilibre (`REG`, `PLATS` dans `plateau.js` ; `exigence`, `DEBUT`, `APPARAIT` dans `salle.js`) est un entre-deux voulu : un plat qui bascule laisse un répit et s'arrêter le sauve, continuer tout droit non ; une tournée sans casse rend une cloche. L'eau et la glace font déraper dès qu'on y entre à plus de `PRUDENT` m/s, jamais au pas, avec une force `GLISSE`. Repères : un enfant sert 13 plats et voit la première chute vers 1 min, un joueur habile une trentaine. `salle.js` s'importe seul dans Node pour mesurer la difficulté avec `G.robot(adresse)`. Ici, et ici seulement, les figurants sont voulus : ce sont les clients, et certains deviennent des obstacles, toujours annoncés par un geste.
- Ouf : `jeu.dbg.secours(nom, n)` ouvre une situation (`chat`, `balcon`, `ballons`, `etoile`, `oisillons` ; `barbecue`, `gateau`, `fleurs`, `maison`, `dragon` ; `chatons`, `oeufs`, `piano`, `lessive`, `danseuse`) à la difficulté du n-ième secours ; `jeu.dbg.sim(secondes, adresse)` joue tout seul (`adresse` de 0 à 1). Ajouter une situation : une entrée dans `SECOURS` et `PAR` (`secours.js`), son décor du même nom dans `lieux.js`. Les dames à secourir sont des animaux en tenue (`TENUES` de `betes.js`), jamais des humains. Record : `ouf:record`, en sauvetages.
- Toc Toc : après tout changement de `regles.js`, lancer `node toctoc/parcours.mjs` : il vérifie que tout s'annule et se relit, et que les 22 animaux de chaque île peuvent venir. `jeu.dbg.begin('pre')` (`lagon`, `automne`, `neige`) ouvre l'île gardée, `village('neige', 14)` celle de l'accueil avec 14 habitants, sans rien sauver ; `regler(0 à 3)` change le moment, `robot(n)` construit ce que demandent les visiteurs jusqu'à n habitants, `sim(secondes)` avance, puis `go()`. Un élément s'ajoute dans `ELEMENTS` et `FAMILLES`, avec son dessin dans `batir.js`, `plantes.js` ou `objets.js` ; un animal dans `HABITANTS` et dans `ESPECES` de `betes.js`. Il n'y a rien à perdre et pas de fin : `bilan` rend `libre`. Sauvegardes : `toctoc:ile:pre:a` et `:b` (deux copies à tour de rôle, la plus récente qui soit entière est reprise), `toctoc:ici`, `toctoc:fetes`, `toctoc:record`.
- Dodo : `jeu.dbg.soir(n, graine, ['ours', 'lapin'])` ouvre le soir n avec ces bébés (`ours`, `elephant`, `herisson`, `poulpe`, `girafe`, `chauve`, `dragon`, `lapin`, `agneau`, `tigre`), `etape('histoire')` saute à une étape (`savon`, `rince`, `seche`, `biberon`, `puree`, `dents`, `brosse`, `pyjama`, `doudou`, `couette`, `ombre`, `lampes`, `berce`, `caresse`…), `sim(secondes, true)` laisse le robot jouer : par tranches d'une ou deux secondes, sinon la caméra ne suit pas. Un geste s'ajoute dans `X` (`gestes.js`) : `agir` dit ce que fait la main, `aide` où elle devrait aller (clavier, démonstration et robot s'en servent) ; ne pas nommer un champ de l'état `q` `d`, `nom`, `w` ou `t`, déjà pris. La boîte à musique (`boite`) est la berceuse, mesure pour mesure, et prend le relais au même endroit : changer l'une, c'est réenregistrer les deux. Rien ne se perd : si on tarde, le bébé fait une bêtise. Sauvegardes : `dodo:album`, `dodo:soir`, `dodo:derniers`, `dodo:record` (bébés endormis en tout).
- Badaboum : `jeu.dbg.sim(secondes, écart)` joue tout seul en visant le sommet à cet écart près (0.05 monte jusqu'aux étoiles, 9 fait tout rater). Un objet se décrit deux fois, avec les mêmes mesures : ses « formes » dans `catalogue.js`, son dessin dans `objets.js`. Le record est une hauteur en mètres.
- Accueil : `?test` expose `window.cubes` (`off = true` fige l'affichage, `sim(secondes)` avance, `sansOuvrir = true` empêche d'ouvrir un jeu) ; `?heure=jour`, `soir` ou `nuit` force la lumière. La grille se range seule quel que soit le nombre de jeux. Physique : Rapier, chargé en arrière-plan ; sans 3D, l'accueil devient une simple liste.
- Scritch : `jeu.dbg.changer('papier')` (`carton`, `toile`, `tableau`, `vitre`, `galet`) ouvre un support ; `prendre('pinceau', true)`, `colorier(0 à 11, true)` puis `trait([[x, y], …], vitesse)` dessinent sans souris, en unités de la feuille (8,8 × 6,6 couchée, 6,1 × 7,4 debout). La matière d'un outil est dans `TRACES` (`encre.js`), sa taille et son mélange avec le support dans `trait.js`. Un support s'ajoute dans `SUPPORTS` (`supports.js`) et dans `chiffres/noms.js`. Le calque des boutons laisse passer la souris : essayer avec de vrais clics, pas seulement avec `trait()`. `montrer(0 à 9)` lance une démo, `aToi()` rend son dessin à l'enfant ; une œuvre s'ajoute dans `OEUVRES` (`oeuvres.js`), à regarder debout et couchée, avec sa vignette de 400 px de large. Chaque support garde son dernier dessin (base `scritch` du navigateur).
- Cling : après tout changement de `physique.js`, `pieces.js` ou `niveaux.js`, lancer `node cling/parcours.mjs` : il rejoue les montages enregistrés et contrôle stock, place, étoiles et déterminisme. La physique n'emploie que + − × ÷ √ (ses `sin` et `cos` sont maison) pour donner le même résultat sur tous les appareils : ne pas y mettre de `Math.sin`. `jeu.dbg.begin(0 à 23)`, `montage(j)` pose la solution j, `lancer()`, `sim(secondes)`, puis `go()` ; `bac()` ouvre le bac libre, `regler(0 à 2)` la difficulté : facile montre où poser, difficile limite au minimum d'objets (`peu` ; le premier montage de chaque niveau y tient toujours). Tous les niveaux sont ouverts dès le départ. La première bille dans la tasse termine la partie et propose la suite, bac libre compris. Un objet s'ajoute dans `PIECES` (`pieces.js`), avec son dessin aux mêmes mesures dans `modeles.js`. Sauvegardes : `cling:etoiles`, `cling:mode`, `cling:record`, `cling:bac`, `cling:teinte`.
- Psst : après tout changement de `regles.js`, lancer `node psst/resoudre.mjs` : il résout chaque énigme dans toutes ses variantes, même après des gestes au hasard. `?enigme=ombre` (les noms sont les clés de `REGLES`) force une énigme, `&graine=3` son tirage ; `jeu.dbg.charger('ombre')` l'ouvre, `sim(secondes, cadence)` la joue avec les bons gestes. Une énigme est décrite deux fois : ses règles dans `regles.js` (`conseil` donne le prochain bon geste depuis n'importe quel état, donc aussi le dernier indice), son décor dans un `enigmes-N.js`. Essayer aussi avec de vrais clics : `sim` ne passe pas par `mains.js`. Sauvegardes : `psst:carnet` et `psst:record`.
- Bim : après tout changement de `regles.js`, lancer `node bim/equite.mjs` (une minute ; `node bim/equite.mjs 2000 corde` pour un seul duel) : des robots vérifient que les deux côtés ont les mêmes chances et que les trois niveaux se suivent. `?test&graine=7&animal=panda&autre=roux` fixe le tirage ; `jeu.dbg.begin('tarte', { duo: true })` ouvre un duel (`tambour`, `corde`, `canards`, `oreillers`, `sacs`, `chaise`, `lucioles`, `tarte`, `luge`, `ballon`, `neige` ; sans nom, une rencontre), `prets()` passe la règle, `sim(secondes, [1, 1])` fait jouer deux robots. À deux sur un téléphone debout, l'image est double et la moitié du haut est retournée : une mise en scène doit tenir dans un cadre large (`cadre`) et ne rien écrire dans le décor. Ajouter un duel : une classe et une entrée dans `DUELS` (`regles.js`), sa mise en scène du même nom, `BORD` dans `jeu.js`, ses bruits dans `musique.js`, son image `img/nom.jpg` (480 × 320). Le record est un nombre de coupes d'affilée, seul. Sauvegardes : `bim:record`, `bim:serie`, `bim:deux`, `bim:niveau`, `bim:but`.
- Dring : après tout changement de `boutiques.js` ou d'`economie.js`, lancer `node dring/parcours.mjs regler` (recalcule les prix) puis `node dring/parcours.mjs` : des robots tiennent chaque boutique du début à la fin et contrôlent chemins, rythme et absence de blocage. `?boutique=village`, `port`, `montagne` ou `marche` ouvre une boutique même fermée, `&animal=koala` choisit l'épicier. `jeu.dbg.begin()`, `construire(n)` offre les n agrandissements suivants, `sim(secondes, adresse)` joue tout seul, `vivre(secondes)` anime aussi l'image, `aller(x, z)` déplace, `G.imprevu('pointe')` (`livraison`, `souris`, `vedette`, `pluie`) déclenche une surprise ; `vis.nu = 1` retire bulles et pancartes, `vis.cam = { fov, vu, de }` place la caméra. Un objet à construire est un poste de `boutiques.js`, son dessin est dans `postes.js`. L'absence ne fait rien perdre ni gagner. Musique : la bande `-plein` monte avec la boutique (`grandir`). Sauvegardes : `dring:partie:<boutique>`, `dring:ouvertes`, `dring:lieu`, `dring:record` (clients ravis en tout).
- Fonce : après tout changement de `parcours.js` ou de `physique.js`, lancer `node fonce/essai.mjs 12 5000` (douze courses de 5 km) : il suit tous les états possibles d'un coureur qui ne décide que cinq fois par seconde, et échoue si un seul passage est bloqué. Tout dépend de la distance parcourue, y compris la vitesse, qui monte sans plafond. `?lieu=port` (`marche`, `vignes`, `neige`, `fete`) choisit le départ, `?coureur=lama` (`autruche`, `pingouin`, `herisson`, `kangourou`) l'animal. `jeu.dbg.a(mètres, 0 à 4, graine)` part de cette distance, `sim(secondes, robot)` avance, puis `go()` relance l'affichage ; `vis.auto = true` joue en temps réel avec le son ; `pres('lama', angle, distance, hauteur, visée)` montre un coureur de près. Le monde se courbe dans la carte graphique (`courbe` dans `formes.js`) : poser tout droit, en x, y et −distance ; un matériau neuf doit reprendre `DECOR` ou `COURBE`. Un lieu s'ajoute dans `LIEUX` et `TEMPO` (`parcours.js`), `AMB` (`ciel.js`), `lieux.js`, les tables d'`obstacles.js` et `AIRS` (`airs.js`), dont les accords servent aussi à accorder les fruits. Sauvegardes : `fonce:record`, `fonce:defis`, `fonce:lieu`.
- Un navigateur piloté tourne au ralenti et met les jeux en pause : faire `jeu.dbg.vis.off = true`, puis `sim()`. Éviter les longues simulations en un seul appel.
- Regarder une capture avant de dire qu'un décor est réussi, et vérifier la console.

## Ajouter un jeu

1. Créer `mon-jeu/` avec `index.html`, `main.js`, `jeu.js`, `style.css`, et y copier les cinq fichiers communs. `hop/` est le modèle, pour la structure, l'image et la musique ; suivre « Le standard » de bout en bout.
2. Mettre sa vignette dans `portail/img/`.
3. L'ajouter à `projets.json` : `texte` (une ou deux phrases courtes pour les enfants), `detail` (la fiche, trois phrases), `tags` (3 ou 4), `mots` (tout ce qu'on pourrait taper pour le chercher), `ajoute` (date et heure avec le fuseau, `2026-12-28T08:06+01:00`, sinon l'ordre dépend de l'ordinateur : les cinq plus récents forment l'éventail en haut de l'accueil, tout seuls), `scenes` (textes alternatifs de trois images de parties, `portail/img/scenes/mon-jeu-1.webp` à `-3.webp`, 1100 × 688, sans interface), `couleur` (fond clair de la carte), `type` ; `"bientot": true` pour une carte sans lien.
4. Garder en bas de son `index.html` le script de mesure d'audience (Cloudflare Web Analytics, sans cookie, actif seulement sur le site publié) ; les redirections n'en ont pas.
5. Décrire son score et ses choix dans `chiffres/noms.js`.
6. L'ajouter au tableau ci-dessus, puis lancer `node outils/minis.mjs` (miniatures de l'accueil, à relancer aussi quand une vignette change) et le vérificateur.
7. Dessiner son image de cube, voir « Images des cubes » dans le standard.

Pour une vignette, ouvrir un jeu avec `?test`, placer l'objet et la caméra depuis la console (`await import('/outils/vignettes.js')` fournit `skate()`, `balle()` et `cache()`, qui masque l'interface), puis capturer en 1280 × 800.
