# Paf : une seule carte, sans « Rust » dans le nom

**But** : il y a trois cartes (Paf, Paf JS allégé, Paf Rust). L'utilisateur veut que Rust soit la normalité : il ne doit rester que « Paf », en Rust, avec le JavaScript en secours.

**À vérifier d'abord** (`A_FAIRE.md`, `REFONTE_RUST.md`) : la panne de démarrage sur MacBook Pro M2. Tant qu'elle n'est pas réglée, ne pas faire de Rust le choix d'origine de Paf : on y attendrait jusqu'à 90 secondes. Dans ce cas, avancer le reste et poser la question. De même pour la comparaison du JavaScript allégé notée dans `A_FAIRE.md` : la question avant de retirer sa carte.

**Étapes** : les trois autres lieux (serre, aurore, océan) avec le fonds commun ; ce qui reste de l'étape 8 de `REFONTE_RUST.md` ; un secours rapide si le démarrage traîne ; puis `projets.json`, et les anciennes adresses redirigées vers `/games/paf/` (`DEMENAGES` dans `outils/pages.mjs`, `_redirects`). Records gardés.

**Fini quand** une seule carte ouvre les quatre lieux en Rust, que sans WebGPU le JavaScript joue, et que tout est sur `dev`.
