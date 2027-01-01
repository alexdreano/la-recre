# La Récré

Lire les sections utiles de [CLAUDE.md](CLAUDE.md). Le code, les commentaires
et les textes sont en français. Vérifier le site avec `node outils/verifier.mjs`.

## Rust

- Dans le projet concerné sous `outils/scene-test/`, commencer par `cargo check --locked`, puis lancer les tests concernés. Utiliser `--profile rapide` pour les simulations qui en ont besoin. Réserver les autres architectures et la publication aux tâches qui les demandent.
- Pour vérifier tous les projets, préférer `make verifier-rust` à la racine. Cette commande désactive la compilation incrémentale le temps du contrôle.
- Conserver les `Cargo.lock` et les ressources publiées sous `games/`. Ne jamais versionner les dossiers `target/`.
- Après compilation, lancer `make espace` à la racine. Surveiller à partir de 2 Gio. À partir de 5 Gio, lancer `make apercu-nettoyage` et signaler le volume récupérable. Éviter les nettoyages systématiques, le cache est partagé entre les jeux.
