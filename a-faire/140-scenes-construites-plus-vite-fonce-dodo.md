# Scènes construites plus vite : Fonce, Dodo, Toc Toc, Vroum, Ouste, Oups, Dring

**But** : réduire le temps de calcul entre l'ouverture d'un jeu et son écran de départ, une fois tout en cache. Un jeu à la fois, du plus lent au plus rapide.

**Déjà fait** (branche claude/vitesse, à attendre sur `dev`) : manette écoutée après le chargement, `commun/rendu/souder.js` à la place de `mergeVertices`, couleurs écrites sans tableau intermédiaire. Ne pas les refaire.

**Où sont les lenteurs**, vues au profileur sur un Mac chargé (ordres de grandeur) :
- Fonce : `construire` (lieux.js) 1100 ms, dont `dans` et `p` (formes.js) 670 ms, `getPoint` des courbes 128 ms.
- Dodo : `ell` et `toucher` (pelage.js) 300 à 450 ms.
- Toc Toc : `photo` (jeu.js) 400 ms de relecture d'image, `courber` et `refaire` (ile.js) 290 ms.
- Vroum : `tete` et `portraits` (kart.js) 300 à 440 ms, refaits à chaque ouverture.
- Ouste : `monter` (lieu-val.js) 400 ms, dont `peint` 135 ms.
- Oups : `monter` (lieux.js) 260 ms. Dring : `espece` (peuple.js) 250 ms.

**Pistes** : calculer une forme répétée une seule fois ; écrire directement dans les tableaux au lieu de passer par des objets ; construire après la première image ce qui ne se voit pas à l'accueil ; garder une image déjà calculée.

**Permis** : `games/<jeu>/`, `commun/rendu/` pour ce qui sert à plusieurs. Pas les jeux en migration.

**Ne bouge pas** : l'image (formes comparées tableau par tableau, ou `outils/banc/banc.mjs` : aucun pixel changé), les règles, l'ordre et le nombre des tirages au hasard.

**Fini quand** : pour chaque jeu ci-dessus, temps de calcul avant et après au même endroit, contrôles verts, sur `dev`. À lire sur un vrai téléphone : le noter dans A_FAIRE.md.
