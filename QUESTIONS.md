# Questions pour l'utilisateur

Ce que l'agent de fond ne décide pas seul. Une question réglée se retire avec `file.mjs reponse "Titre"`.

## Nettoyer l'historique de claude/atelier : 178 Mo envoyés par erreur

Le 30 décembre 2026, l'agent de fond a envoyé par erreur le dossier de compilation de Zou (`outils/scene-test/zou/target/`, 1111 fichiers, 178 Mo une fois comprimés) dans le commit 3330b27 de `claude/atelier`. Le commit suivant le retire, mais il reste dans l'historique : toute copie complète de la branche le télécharge. `dev` et `main` ne l'ont pas. Le contenu est du code compilé : ni clé, ni nom trouvés dedans.

L'enlever pour de bon demande de réécrire l'historique de `claude/atelier`, ce que l'agent n'a pas le droit de faire.

**À décider** : autoriser cette réécriture, sur cette branche seulement (repartir de c20c5e9, y remettre le travail de Zou sans `target/`, envoi forcé). C'est le plus propre.

**En attendant** : `claude/atelier` ne doit JAMAIS être fusionnée telle quelle dans `dev`, sinon les 178 Mo y entrent aussi. Une publication passe par un commit unique posé sur `dev` (`git merge --squash`).
