# Livrer

## Avec les branches

![Une branche part de dev, y revient par une pull request, s'essaie, puis dev passe dans main, qui met en ligne](branches.svg)

- Aucun contrôle ne tourne sur une pull request : lancer `node outils/verifier.mjs` avant de fusionner.
- `main` et `dev` ne se suppriment pas. Une autre branche l'est après sa fusion, sauf si elle a reçu de nouveaux commits ou sert encore à une pull request.
- Un changement arrivé dans `main` sans passer par `dev` : fusionner ensuite `main` dans `dev`, pour que les deux ne s'écartent pas.

## Ce que la CI publie

![Un changement sur dev publie le site de développement et les applications de test ; un changement sur main publie le site public et promeut les applications déjà testées](ci.svg)

- Un contrôle en échec arrête la publication sur Cloudflare et celle des applications, pas GitHub Pages.
- Une version d'application déjà en ligne n'est pas renvoyée : changer son numéro d'abord.
- Relancer à la main : [Actions](https://github.com/alexdreano/la-recre/actions), choisir le workflow, « Run workflow », puis `dev` ou `main`.

## En savoir plus

| Sujet | Où |
|---|---|
| Site, adresses et réglages Cloudflare | [outils/cloudflare/LISEZMOI.md](../cloudflare/LISEZMOI.md) |
| Mac d'Apple, de GitHub ou à soi, et runners | [natif/MACS.md](../../natif/MACS.md) |
| Applications, versions et clés | [natif/LISEZMOI.md](../../natif/LISEZMOI.md) |
| Suppression des branches fusionnées | [menage.yml](../../.github/workflows/menage.yml) |
