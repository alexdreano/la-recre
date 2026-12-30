# Plouf et Zou : une seule réserve d'exemplaires

**But** : `outils/scene-test/moteur/src/semis.rs` (beaucoup d'exemplaires d'une forme en un seul dessin) vient de `plouf/src/formes.rs`, qui en garde sa copie. Faire lire la version commune à Plouf et retirer la copie.

**Permis** : `outils/scene-test/plouf/`, `outils/scene-test/moteur/src/semis.rs`, le module de `games/plouf/rust/`. Rien ne doit changer pour les joueurs.

**Fini quand** `plouf photo dossier 0 3` rend la même image au pixel près avant et après, `robots 400` et la page passent, et le module est refait.
