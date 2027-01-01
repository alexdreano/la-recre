# La Récré

Des petits jeux à ouvrir et à jouer : https://alexdreano.github.io/la-recre/

## Travailler dessus

```bash
git clone https://github.com/alexdreano/la-recre.git
cd la-recre
claude
```

Le site fonctionne sans compilation. [CLAUDE.md](CLAUDE.md) présente le dépôt, ses règles et les essais.

Pour une nouvelle copie de travail plus légère, `git clone --single-branch --branch dev https://github.com/alexdreano/la-recre.git` garde l'historique de développement et évite de télécharger celui des autres branches. Les fichiers `.bin` et `.wasm` de `games/` sont nécessaires pour jouer, y compris hors ligne.

Pour jouer en local :

```bash
python3 -m http.server 8140
```

Puis ouvrir http://localhost:8140/.

## Rust et espace disque

Avec Cargo stable à jour, les projets de `outils/scene-test/` partagent les
fichiers intermédiaires dans `outils/scene-test/target/`. Les sorties finales
restent dans le `target/` de chaque projet pour les scripts web et natifs.
Lancer Cargo depuis le dépôt pour charger [la configuration](.cargo/config.toml).

Dans le dossier du jeu, par exemple `outils/scene-test/houla/`, commencer par
`cargo check --locked`. En développement et en test, les traces gardent les
numéros de ligne du projet. Les dépendances sont compilées sans
informations de débogage. Pour examiner les variables du jeu, utiliser
`CARGO_PROFILE_DEV_DEBUG=full cargo build --locked`. Les profils `rapide` et
`release` gardent leurs réglages.

À la racine du dépôt, `make verifier-rust` vérifie tous les projets avec
`cargo check --locked --all-targets` sans créer de cache incrémental pour
chaque jeu. La compilation incrémentale reste active pour le travail courant.

Trois commandes gèrent les compilations locales depuis la racine.

- `make espace` mesure leur taille totale. Les seuils de 2 Gio (surveillance) et 5 Gio (nettoyage conseillé) sont indicatifs.
- `make apercu-nettoyage` simule la suppression avec `cargo clean --dry-run`.
- `make nettoyage` efface le cache commun et les sorties locales de tous les projets, exécutables compris. Attendre la fin des compilations avant de le lancer.

Un `cargo clean` lancé dans un seul jeu peut aussi vider le cache commun.
Conserver ce cache entre les sessions pour accélérer les compilations.

## Publier

Pousser sur `main` met le site en ligne. Le travail passe d'abord par `dev` : [les branches et la CI en deux schémas](outils/livraison/LISEZMOI.md). Il faut être connecté à GitHub (`gh auth login`) avec un compte qui a accès au dépôt ; sinon, faire un fork et proposer une pull request.
