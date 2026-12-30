# Catalogue : ce que les jeux partagent, ce que chacun garde

Étude du 30 décembre 2026 sur Patatras, Plouf, Zou, Chut, Scritch, Badaboum, Boing et Paf : code lu, jeux photographiés en pleine partie, ordinateur et téléphone debout. Planches dans [`etude/`](etude/), une par jeu, plus `familles.webp`, qui met côte à côte le même élément vu par chaque jeu. Les autres jeux du site n'ont pas été étudiés. Dans la planche de Badaboum, les étoiles sont le décor seul, sans la tour ; dans celle de Scritch, seuls le papier et la toile montrent une vraie démo. La marche à suivre pour passer un jeu : [`MIGRER.md`](MIGRER.md).

## Où en est le fonds, 30 décembre 2026

Les éléments 1 à 9 de la liste existent, sans toucher à l'image de Paf (identique à l'octet). Planche : [`etude/fonds.webp`](etude/fonds.webp), refaite par `fonds/` (mode d'emploi en tête de `fonds/src/main.rs`).

| Élément | Où | Comment s'en servir |
|---|---|---|
| Lumière à plusieurs heures | `moteur/src/heures.rs`, `commun/{air,heures,lieu}.wgsl`, `modeles/decor/jour.rs` | une liste de `Moment` (trois au plus) ; `Lieu` prépare le décor ; `Etat.jour = heures::jour(…, heure, …)` à chaque image. `heures::parc()` : matin, couchant, soir |
| Lampes et leur clarté | `jour.rs` (`Lampe`, `carte`), `lampes.rs` | tout ce qui est près d'une lampe prend sa couleur, animaux compris |
| Ciel, lune, étoiles, cumulus, ville, collines | `commun/ciel.wgsl`, `moteur/src/lointains.rs` | `chantier::ciel`, `lointains::nuages`, `lointains::anneaux("ville" ou "collines", …)` |
| Arbres et semis | `modeles/decor/arbres.rs` | `rond`, `pleureur`, `pin`, `sapin` (neige), `cypres`, `palmier`, `semis` ; `fin` règle la finesse |
| Bois, mosaïque, métal | `commun/matieres.wgsl`, `forme.rs` (`pave_bois`, `.matiere(…)`) | une seule matière pour tout le bâti : un seul dessin |
| Terrazzo, pochoir | `commun/images.wgsl` (`calculee`), `matieres.wgsl` (`pochoir`) | calculé par la carte graphique au chargement : rien à télécharger |
| Ours, tenues | `especes.rs`, `modeles/tenues.rs` | `sculpter_en("ours", &Tenue::nue().avec(Habit::Sac, …))` ; l'écharpe a quatre os à mener (`TRAINE`) |
| Montagnes, sol d'herbe | `commun/ciel.wgsl` (`montagnes`), `lieu.wgsl` (`TERRE`) | `lointains::anneaux("montagnes", …)` ; `.matiere(TERRE, …)` |
| Zones cachées hors de la vue | `decor::{zones, cacher}`, `Lieu::feuillages` | indispensable dans un grand lieu |

**À savoir** : au loin, un arbre en fleurs se fait avec `rond(…, FLEURS, 0.2)` ; `arbre` s'y troue, et le changer changerait la baie de Paf. Les volumes de choc d'un décor restent au jeu, avec les mêmes mesures que le dessin. Restent les éléments 10 à 15.

## Ce que l'étude change aux travaux suivants

**020, le moteur pour tous**
1. **Séparer la lumière préparée d'avance de l'heure qu'il est.** C'est le vrai verrou. Aujourd'hui, `decor/lumiere.rs` et `paf/decor.wgsl` écrivent en dur un seul soleil (`VERS`, `SOLEIL`) et un seul ciel (`couchant`), et la couleur rangée dans chaque sommet contient déjà cette lumière. Patatras a trois moments, Plouf neuf, Zou six. Format proposé plus bas (« La lumière »).
2. **Une carte de clarté pour les lampes.** Le moteur ne connaît que trois soleils. Patatras (lampions), Chut (veilleuses), Plouf (lanternes) et Zou (fenêtres) ont tous besoin de dizaines de petites lumières.
3. **Des mesures de lieu réglables** : `ZONE` (coin et taille du sol) et la grille du feuillage (`COTE`, 18 cases de côté) sont à la taille d'un court de padel. Le parc de Patatras fait 108 × 72 m.
4. **Sortir l'animal de `paf/`** : `squelette`, `bete`, `volumes` et la plus grande part de `vie` sont généraux ; `pose` parle de raquette et reste à Paf. `vie` suppose des pieds posés sur un sol plat : il faut aussi « les pieds sont là, on me dit où » (planche, balle, nénuphar).
5. **Le noyau physique est petit** (voir « Physique ») : ni Badaboum ni Scritch n'y entrent. Ne pas écrire un moteur physique complet.

**030, le fonds commun**
- La végétation du moteur est déjà la meilleure de toutes : ne pas la redessiner, lui **ajouter** ce qui manque (couleurs par lieu, arbre vert rond, herbe et fleurs en semis, finesse lointaine).
- Quatre des cinq animaux de Patatras existent déjà (renard, roux, lapin, raton). Il manque **l'ours**, et surtout **les tenues** : le maillot est aujourd'hui soudé au corps.
- L'ordre à suivre est la liste numérotée ci-dessous. Les éléments 1 à 9 suffisent à Patatras.

**040, Patatras**
- Ses règles avancent avec la durée de l'image (`dt` jusqu'à 0,05 s) ; seule la chute est à pas fixe. Le passage au pas fixe changera un peu la sensation : comparer hauteurs de saut et vitesses avant tout dessin.
- À corriger au passage, vu sur les photos : le pelage clair est moucheté comme du sable (lapin) ; le soir, l'ours sombre se perd devant le sol rouge ; un module tout proche peut remplir le bas de l'image ; sur téléphone, l'animal est souvent de dos ou caché par la bulle d'aide.
- Partir de 1 221 appels par image pour arriver sous 350.

## La liste à construire, dans l'ordre

| | Élément | Réglages | Sert à | Aujourd'hui dans le moteur |
|---|---|---|---|---|
| 1 | **Lumière d'un lieu** : heure, passage d'une heure à l'autre | soleil, ciel en trois couleurs, brume, nuit de 0 à 1, image finale | les huit | une seule heure, en dur |
| 2 | **Carte de clarté** des lampes, et halo | place, couleur, rayon, force, heure d'allumage | Patatras, Plouf, Zou, Chut, Paf | rien |
| 3 | **Ciel, cumulus, astre, étoiles, lointains** | couleurs de l'heure, nombre et hauteur des nuages, silhouette du fond (ville, montagnes, îles) | tous sauf Chut et Scritch | ciel de Paf seulement, au couchant |
| 4 | **Feuillage et arbres** : fleuri, rond, pleureur, pin, sapin, palmier | ton, motif, taille, penché, saison, finesse, graine | tous sauf Scritch | arbre en fleurs, massifs, 16 dessins ; ni rond ni lointain |
| 5 | **Herbe et fleurs en semis**, par zones | densité, hauteur, couleurs, vent | Patatras, Plouf, Boing, Badaboum, Chut | herbes en cartes, sans zones |
| 6 | **Bois** : lattes, planches, poutre | essence en trois teintes, largeur, sens, vernis, usure, bande peinte | Patatras, Zou, Chut, Scritch, Boing | rien |
| 7 | **Sol peint** : terrazzo, dalles, dessin au pochoir, joints | image vue de dessus, usure, brillance, grain | Patatras, puis Paf, Chut, Boing | sol de Paf, propre à lui |
| 8 | **Animal debout** : corps, tenue, vie, chute | espèce, robe, tenue, pieds imposés, humeur | Patatras, Paf, puis Boing (têtes) | neuf espèces ; tenue soudée |
| 9 | **Fils, tubes et lampions** : guirlande, câble, barre, garde-corps | points, creux, épaisseur, ce qu'on y accroche | Patatras, Paf, Chut, Badaboum, Zou | `tube`, `courbe` |
| 10 | **Eau** : rivière, mer, bassin | reflet vrai ou reflet du ciel, rides, fond, rivage, ronds, écume | Plouf, Zou, Patatras, Paf | mer de Paf, venue du JavaScript ; le vrai miroir existe |
| 11 | **Peau lisse et vernie** | taches, vernis, lumière qui traverse | Plouf, Boing (grenouille), Scritch (caméléon) | rien |
| 12 | **Animal à quatre pattes** | longueur, hauteur, queue, pelage | Chut (chat, chien), Badaboum (vache, mouton, éléphant) | rien |
| 13 | **Bâti à assembler** : mur, toit de tuiles, fenêtre, volets, cheminée | mesures, enduit, couleurs, fenêtres allumées | Zou, Badaboum, fonds de Patatras et de Paf | petit village lointain (`baie.rs`) |
| 14 | **Mobilier** : lit, piano, canapé, étagère, baignoire, frigo, livres | mesures, bois, tissu, couleurs | Chut, Zou, Badaboum | rien |
| 15 | **Papier et tissu** | pli, épaisseur, motif, vent | Zou (avion, rideaux), Scritch, Boing (nappe) | rien |

Les éléments 1 à 9 sont pour Patatras ; 10 et 11 arrivent avec Plouf ; 13 à 15 avec Zou et Chut.

**Commencer par le 1.** Rien d'autre ne peut se juger au matin, au couchant et la nuit sans lui, et tout ce qui est rangé dans `decor.bin` changera de format avec lui.

## La lumière (élément 1), en détail

Un sommet range aujourd'hui *couleur × lumière du couchant*. À la place, ranger **ce qui ne dépend pas de l'heure** :

| Donnée | Taille | Usage |
|---|---|---|
| couleur propre | 3 octets | multipliée par la lumière du moment |
| part de ciel visible | 1 octet | creux et coins sombres, à toute heure |
| part de soleil visible, pour trois directions au plus | 3 octets | une par moment du lieu |
| clarté reçue des lampes | 1 octet | s'allume avec la nuit ; la teinte vient de la carte de clarté |

- C'est 8 octets, contre 4 pour la lumière et 1 pour le soleil aujourd'hui : poids à mesurer, et une seule version du décor pour toutes les heures.
- Le rebond coloré (le mur rose qui rosit le sol) est perdu dans ce rangement. Le remplacer par une couleur de rebond par lieu et par heure, pesée par la part de ciel **non** visible. Si Paf y perd, il garde l'ancien format : les deux peuvent vivre ensemble.
- Le sol, vu de près, garde une image à part : une couche par moment, plus le ciel. Un point tous les 5 cm comme à Paf donnerait 2 160 × 1 440 pour Patatras.
- **Deux façons de tenir l'ombre**, au choix du lieu. *Préparée* pour un lieu fixe : Patatras, Paf, Boing. *Vivante* (carte d'ombre), avec seulement la part de ciel préparée, pour ce qui défile, se retourne ou change d'heure en route : Plouf, Zou, Badaboum, Chut (les murs changent chaque nuit).
- D'une heure à l'autre, les couleurs glissent ; le soleil préparé passe d'une direction à la suivante en fondu, il ne tourne pas.
- **Fini quand** une même scène d'essai (un arbre, un muret, un lampion, un animal) est photographiée au matin, au couchant et la nuit sans être recalculée, et que Paf ne change pas d'un point.

## Famille par famille

« Meilleur » : le plus réussi aujourd'hui, photo contre photo.

**Végétation.** `Feuilles` est réécrit dans six jeux (Patatras, Plouf, Zou, Badaboum, Boing, Paf), avec la même idée : cartes découpées et éclairées comme une boule. *Meilleur : le moteur Rust* ; on y distingue de vraies fleurs, des creux et des nuages de fleurs séparés, là où les autres montrent des écailles. À reprendre ailleurs : la silhouette ronde et le saule de Plouf, le sapin enneigé et les palmes de la serre de Paf, le feuillage large de Boing. Les plus faibles : cyprès et haies de Zou, troués et ternes ; buissons de Chut, lisses comme de la pâte. Herbe : *Plouf et Badaboum*, dense, à contre-jour.

**Animaux.** *Meilleur : le moteur Rust* (regard, poils orientés, mains). Sur les photos, le pelage en couches du JavaScript paraît granuleux dès qu'il est clair.

| Espèce | Patatras | Paf | Boing | Chut | Autres | Moteur |
|---|---|---|---|---|---|---|
| renard | ✓ | ✓ | ✓ | | | ✓ |
| lapin | ✓ | ✓ | ✓ | | | ✓ |
| panda roux | ✓ | ✓ | | | | ✓ |
| raton | ✓ | ✓ | | | | ✓ |
| panda, koala, cochon | | ✓ | ✓ | | | ✓ |
| tamia, léopard des neiges (`neige`) | | ✓ | | | | ✓ |
| ours | ✓ | | | | | à faire |
| chat | | | ✓ | ✓ à quatre pattes | | à faire, deux corps |
| grenouille | | | ✓ | | Plouf | à faire, peau lisse |
| poussin | | | ✓ | | | à faire |
| chien, perroquet | | | | ✓ | | à faire |
| caméléon | | | | | Scritch | à faire, peau lisse |
| vache, éléphant, mouton, tortue, souris | | | | | Badaboum | à faire, formes simples |

La robe change d'un jeu à l'autre (lapin crème à Patatras, miel à Paf) : la couleur est un réglage, la sculpture est commune. Boing n'a besoin que des têtes.

**Tenues.** Patatras : tricot rayé, écharpe, foulard, bonnet, lunettes, sac à dos, baskets. Paf : maillot, bandeau, poignets. Une tenue doit devenir une pièce posée sur le corps, qui dit où elle couche le poil. Écharpes, oreilles et queues qui traînent : une seule chaîne de points pour toutes.

**Sols.** Terrazzo et pochoir (Patatras), carreaux hexagonaux et damiers (Chut), gazon ras (Boing), dalles (Paf). *Meilleurs : Patatras* pour la richesse, *Chut* pour la lisibilité. Le grain, l'usure, les joints et la brillance se partagent ; le dessin reste au jeu.

**Bois.** Au moins cinq calculs différents. *Meilleurs : Patatras* (lattes cirées, vis, reflet du soleil) et *Scritch* (veines, nœuds, relief). Prendre les veines de Scritch et les lattes de Patatras. Le biscuit marbré de Boing et le parquet de Zou se contenteront du même.

**Pierre et roche.** *Meilleurs : le moteur Rust* pour la pierre taillée, *Plouf* pour les rochers ronds. Les piliers de roche de Zou sont lisses et répétés.

**Eau.** *Meilleur : Plouf*, vrai miroir ridé, fond clair au bord, ronds colorés. Zou : lagons et écume autour des îles, à garder pour la mer. Le bassin de Patatras et la mer de Paf se contentent d'un reflet du ciel.

**Ciel et nuages.** Patatras et Plouf ont **le même calcul de cumulus**, recopié : à reprendre tel quel. Badaboum a des mers de nuages plus belles encore, mais propres à lui. Les cumulus de Zou sont voilés et sans relief. Lointains : montagnes de Plouf, ville de Patatras, îles de Paf, trois fonds pour le même élément.

**Lampes.** Lampions de Patatras, lanternes flottantes de Plouf, veilleuses de Chut, fenêtres de Zou, lanternes de Paf. *Meilleur : Chut*, où chaque lampe colore vraiment son coin. Patatras a la bonne méthode pour les compter toutes : une carte de clarté vue de dessus.

**Bâti et mobilier.** Zou et Badaboum ont chacun leurs maisons à toit rouge, murs clairs et volets : mêmes pièces, réglées autrement. Le mobilier de Chut, tout en rondeurs, est le meilleur ; celui de Zou est plus anguleux. Le piano, le canapé, le lit et la baignoire existent chacun dans au moins deux jeux.

**Effets.** Poussière, étoiles, pétales, lucioles, gouttes, confettis : partout, sous des noms différents. Un seul semeur de particules suffit, avec une image et un mouvement par sorte.

**Image finale.** Patatras, Plouf, Boing et Paf partagent `commun/rendu/image.js`, déjà traduit dans `finale.wgsl`. Chut et Badaboum ont leur propre chaîne, Zou et Scritch aucune : c'est une grande part de l'air un peu plat de Zou.

## Physique

| Jeu | Ce qui bouge | Contre quoi | Pas de temps |
|---|---|---|---|
| Patatras | un point qui suit la pente, saute, glisse sur des barres ; une chute de 14 points reliés | hauteur du sol, segments, ronds | variable ; chute à 1/120 s |
| Boing | une balle | hauteur du sol, bords, machines qui suivent le temps | fixe, 1/120 s |
| Paf | une balle qui tourne | plans, filet, poteaux | fixe, 1/240 s |
| Zou | quelques points de l'avion | sphères, cylindres, volumes à faces planes | variable |
| Chut | des ronds, vus de dessus | rectangles, murs | variable |
| Plouf | un bond calé sur la musique | rien : on regarde où il tombe | variable |
| Badaboum | une pile de formes à plat | elles-mêmes | 1/60 s au plus, 8 sous-pas |
| Scritch | outils et objets de la table | table et rebord | fixe, 1/60 s (Rapier) |

**Noyau commun** :
- l'horloge à pas fixe, avec image entre deux pas, et le hasard à graine ;
- un **sol** : hauteur, normale et matière en un point (Patatras, Boing) ;
- les distances à une sphère, une capsule, un cylindre, une boîte, un segment (Patatras, Boing, Zou, Paf, Chut) ;
- un choc : ce qui est rendu, ce qui frotte. `paf/physique.rs` donne le modèle ;
- des **points reliés** : chute, queue, écharpe, guirlande, câble.

**À part** : la pile de Badaboum, à traduire telle quelle, car sa façon de plier fait le jeu ; les objets de Scritch, pour lesquels Rapier est lui-même écrit en Rust (poids à mesurer avant de choisir).

Pour un résultat identique partout : `libm` pour les sinus, jamais ceux du système. Boing utilise aujourd'hui ceux du navigateur.

## La charte

**Pareil partout**
- Un monde miniature, vu à hauteur de jouet : arêtes rondes, bois ciré, feuillage dense, pas de grand aplat.
- Une lumière principale chaude ou lunaire, des ombres colorées, jamais noires. La nuit reste lisible : le héros y est toujours plus clair que son fond.
- Les mêmes animaux, le même regard, deux éclats dans l'œil, joues roses ; ils respirent et clignent.
- Le premier plan net, les lointains doux, la même courbe de couleurs.
- Le vent est le même pour tout ce qui plie dans une scène.

**Propre à chaque jeu**

| Jeu | Son lieu, ses couleurs | Ce qui n'est qu'à lui |
|---|---|---|
| Patatras | parc fleuri ; corail, pétrole, crème | sol peint, fresque, bassins en mosaïque, planche |
| Plouf | rivière bordée de fleurs ; l'heure donne la couleur | miroir, nénuphars, pont rouge, grenouille vernie |
| Zou | maison, village, mer ; papier blanc et bleu | avion plié, anneaux, courants d'air |
| Chut | maison la nuit ; bleu, violet, taches de lampes | vue plongeante, chat noir, faisceaux |
| Scritch | table d'atelier ; miel | peinture, six supports, caméléon |
| Badaboum | du jardin aux étoiles ; ciel d'abord | objets à empiler, grue, mer de nuages |
| Boing | potager, goûter, étoiles | animal-balle, légumes et gâteaux géants |
| Paf | terrasse au-dessus de la mer ; bleu et corail | court, vitres, raquettes |

**Règles d'un élément commun**
- Un modèle réglable, jamais une copie figée ; deux exemplaires voisins ne sont jamais identiques.
- Trois finesses : proche, moyenne, lointaine.
- Les volumes de choc sont à part du dessin.
- Améliorer un élément ne change un jeu qu'après comparaison de ses photos avant et après.
- Un élément entre dans le fonds quand un deuxième jeu en a besoin, pas avant.

## Ce qui se compte aujourd'hui

Version JavaScript, téléphone debout, moyenne de 8 images en pleine partie, 30 décembre 2026. Les programmes comptent aussi ceux qui ne servent qu'au chargement. Aucune vitesse mesurée : cette machine n'a pas de carte graphique.

| | appels | dessins | triangles | programmes |
|---|---|---|---|---|
| Patatras, couchant | 1 221 | 174 | 1 172 000 | 52 |
| Plouf, matin | 1 695 | 244 | 1 269 000 | 56 |
| Zou, maison / village | 368 / 353 | 60 / 45 | 444 000 / 436 000 | 39 |
| Chut, nuit 6 | 1 083 | 218 | 637 000 | 39 |
| Badaboum, jardin | 690 | 107 | 915 000 | 45 |
| Boing, trous 1 / 7 | 612 / 615 | 76 / 108 | 654 000 / 664 000 | 53 / 64 |
| Paf, mer | 1 667 | 219 | 716 000 | 82 |
| Scritch, papier | 1 717 | 328 | 277 000 | 56 |

Plafond à tenir en Rust : 350 appels. Paf en Rust en faisait environ 265 le 29 décembre.
Zou est déjà peu coûteux, car chaque tronçon est une seule forme : garder ce principe.

## Refaire les photos

Ouvrir `games/<jeu>/index.html?test`, puis `jeu.dbg.vis.off = true` et :
- Patatras : `heure('soir', true)`, `begin()`, `animal('ours')`, `sim(6, (P, touches) => { touches.add('U'); })` ;
- Plouf : `begin()`, `heure()` autant de fois que voulu, `sim(6, robot)` avec un robot qui met dans `G.cible` la place du prochain nénuphar ;
- Zou : `begin()`, `vis.auto = true`, `sim(2)` répété ; village vers 34 s, mer vers 52 s ;
- Chut : `begin(6, 7)`, `sim(6, true)` ; Boing : `await begin(12, 1)`, `await sim(9, .8)`, `image(3)` ;
- Badaboum : `sim(3, .03)` répété ; un décor seul : `stop()`, `sc.tick(1 / 60, hauteur)` 240 fois, `sc.rendu()` ;
- Scritch : `changer` et `montrer` attendent l'image suivante. Avec `vis.off`, appeler `sim(.12, .06)` jusqu'à ce que leur promesse aboutisse, sinon la page reste bloquée.
