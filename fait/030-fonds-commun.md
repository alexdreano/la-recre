# Le fonds commun : animaux, plantes, sols, ciels, matières

**But** : construire dans `outils/scene-test/modeles/` et les matières communes du moteur les éléments choisis dans `CATALOGUE.md`, dans l'ordre utile à Patatras puis à Plouf. Pas tout le catalogue : le reste viendra avec les jeux qui en ont besoin.

**Pour chaque élément** : réglable (taille, couleurs, saison, usure, graine), jamais deux fois identique à l'écran, trois finesses, lumière préparée d'avance s'il est immobile, volumes de choc à part du dessin, et une planche photo au matin, au couchant et la nuit. Les animaux partagent squelette, pelage, regard et gestes de base ; chaque jeu ajoute sa tenue et ses gestes.

**Ce qui ne bouge pas** : l'image de Paf, sauf si un élément y est nettement plus beau, photos avant et après à l'appui. La galerie suit les animaux (`paf/vitrine.rs`, `galerie/essai.mjs`).

**Fini quand** les éléments nécessaires au parc de Patatras existent, qu'une planche les réunit dans une même lumière, et qu'elle tient la comparaison avec `games/chut/`, `games/miam/` et `games/hop/`.

## Bilan, 2026-12-30T04:06Z

**Fait** : les éléments 1 à 9 du catalogue. Lumière à trois heures sans rien recalculer, lampes qui colorent leur coin, ciel avec lune et étoiles, cumulus, ville et collines, six arbres de plus et semis de fleurs, bois, mosaïque, terrazzo calculé au chargement, ours, tenues séparées du corps (rayures, écharpe, foulard, bonnet, lunettes, sac, baskets), zones cachées hors de la vue. Planche `etude/fonds.webp`, caisse `fonds/`, tableau en tête de `CATALOGUE.md`. Le témoin change d'heure toutes les 20 s. Sur `dev`, commit 06b0d3a : rien ne change pour les joueurs.

**Vérifié** : Paf identique à l'octet (deux photos de `plateau`, `decor.bin`, `betes.bin`) ; 12 essais du moteur, 1 du témoin ; témoin dans Chromium aux trois formats, 121 appels, 19 programmes, 0,63 Mo ; photos regardées aux trois heures et comparées aux scènes de Chut, Miam et Hop ; `verifier.mjs` passe. `essai-jeux.mjs` : une erreur sur Froufrou, sans lien (aucun fichier du site changé), absente aux trois essais suivants, déposée en 120.

**Pas pu être vérifié** : le nouveau code sur un vrai téléphone, la vitesse, Android et iOS (non recompilés), Paf et la galerie dans le navigateur (module non refait, celui en ligne n'a pas bougé), `robots` et `corps` de Paf (non relancés : aucune règle touchée).

**Choix pris** : le rebond coloré devient une couleur par heure. Une seule matière pour tout le bâti. Les tenues sont dans la peau, donc aucun dessin de plus. `arbre` se troue au loin : prendre `rond` avec des fleurs, pour ne pas changer la baie de Paf. Les volumes de choc des décors ne sont pas dans le fonds : ils restent à chaque jeu.
