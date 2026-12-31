# Galerie : émotions, accessoires et couleurs pour chaque personnage

**Demande de l'utilisateur (31 décembre 2026).** La galerie (`galerie/`, `app/animaux/`) ne doit plus parler de padel : c'est la galerie de tous les personnages. On doit pouvoir donner à chacun une émotion, des accessoires et des couleurs. Un outil de création d'images (fonds d'écran, partages) s'en servira aussi.

**Partage du travail.** Une session de l'ordinateur fait en ce moment la page : `app/animaux/*.js`, `*.css`, `*.html`, `galerie/`. **Ne pas toucher à ces fichiers** tant que ce n'est pas arrivé sur `dev`. Ce travail-ci est le moteur : `outils/scene-test/moteur/` (surtout `src/paf/vitrine.rs`, `src/web.rs`, `src/betes/`), `outils/scene-test/galerie/`, `outils/scene-test/web/construire.mjs`, et ce qu'ils produisent : `games/paf/rust/` et les photos `app/animaux/img/`.

**Le contrat, à respecter à la lettre** : la page lit déjà ces noms et n'affiche que ce que le moteur annonce.

`catalogue()` rend en plus, à côté de `especes`, `camps` et `gestes` :
- `emotions` : `[["calme", "Calme"], ["joie", "Joie"], …]`, la première est celle d'origine. Au moins : calme, joie, fou rire, surprise, tristesse, colère, timide, fier, endormi, amoureux, malicieux, peur. Visage (`Visage` : paupières, sourcils, bouche, joues, pupilles), oreilles, tête, queue et posture ensemble.
- `accessoires` : `[{ "cle": "tete", "nom": "Sur la tête", "choix": [["casquette", "Casquette"], …] }, …]`. Emplacements : `tete` (visière, casquette, bonnet, couronne, chapeau de paille, chapeau de fête, couronne de fleurs, casque audio…), `yeux` (lunettes rondes, de soleil, en cœur, masque de héros…), `cou` (écharpe, nœud papillon, collier de fleurs, foulard, cape…), `main` (ballon, fleur, glace, ballon gonflable, livre, baguette étoilée, raquette…), `dos` (sac, petites ailes…). « Rien » n'est pas dans la liste : la page l'ajoute.
- `pelages` : `[["naturel", "Naturel", "#d9783a"], ["rose", "Rose", "#f29ab8"], …]`, la couleur sert de pastille. Naturel d'abord, puis une dizaine de teintes douces ; les marques du pelage restent lisibles, les yeux ne changent pas.

`habiller(json)`, nouvelle fonction de `Jeu` côté web, appelée après `exposer` et à chaque réglage : `{ "emotion": "joie", "accessoires": { "tete": "casquette" }, "teintes": { "tete": "#e8604c" }, "pelage": "rose" }`. Elle remplace tout le précédent, ne recommence ni le geste ni la pose ; une clé absente ou inconnue vaut « d'origine » ; jamais de panne.

`gestes` : d'abord des gestes de tous les jours (repos, course, saut, joie, danse, coucou, assis, dort, dépit…), chacun `[cle, nom]`. Retirer coup droit, revers, smash, lob et service de la galerie.

**Sans rien demander, l'animal n'a ni raquette, ni balle, ni visière.** La raquette n'est plus qu'un accessoire. `exposer`, `montrer`, `saut`, `transparente` gardent leur forme. `montrer` avec `dt` à 0 redessine la même pose à l'identique : l'outil d'images fige ainsi un personnage, puis le redessine en grand (jusqu'à 4096 points de côté).

**Qualité.** Les accessoires sont modelés comme le reste (tissu, paille, métal doux), s'accordent à chaque gabarit et chaque forme d'oreilles, ne traversent ni la tête ni les poils, suivent la tête et les mains. Aucun humain, aucune marque, aucun texte.

**Ce qui ne bouge pas** : Paf. Son image, ses règles et ses gestes restent les mêmes ; vérifier par comparaison de photos.

**Étapes** (une étape = un essai vert, un commit, une note) : 1. raquette et balle retirées, gestes de tous les jours, `habiller` et `emotions` ; publier. 2. `pelages` ; publier. 3. `accessoires`, un emplacement à la fois. 4. photos de `app/animaux/img/` refaites sans raquette. 5. déposer dans la file la suite : les personnages des autres jeux dans la galerie, à partir de ceux déjà sculptés dans `commun/rendu/theatre/`.

**Fini quand** les neuf espèces ont été photographiées et regardées avec chaque émotion, chaque accessoire et chaque pelage, `galerie/essai.mjs` et `verifier.mjs` passent, le poids de `animaux.bin` et du moteur est dit avant et après, et c'est sur `dev`.
