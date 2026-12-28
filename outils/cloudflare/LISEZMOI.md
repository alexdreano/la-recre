# Publier sur Cloudflare

Le site et sa mesure partent ensemble dans un seul Worker, à une seule adresse : les fichiers sont servis directement, `/mesure/` reçoit les parties et rend les chiffres. GitHub Pages continue de marcher à côté, sans changement.

| Branche | Site | Worker et base | Adresse sans domaine |
|---|---|---|---|
| `dev` | de développement | `portail-dev`, `mesure-dev` | `https://portail-dev.<sous-domaine>.workers.dev` |
| `main` | public | `portail`, `mesure` | `https://portail.<sous-domaine>.workers.dev` |

On travaille sur `dev`, on regarde le site de développement, puis une pull request de `dev` vers `main` publie. Les deux sites ne partagent ni adresse, ni parties, ni records. Seul `main` publie aussi GitHub Pages. Une branche fusionnée dans `dev` ou `main` est supprimée toute seule (`.github/workflows/menage.yml`) ; `dev` et `main` restent.

## Une seule fois

1. **Le compte.** Un compte Cloudflare qui ne contient que ce site : [créer un compte](https://developers.cloudflare.com/fundamentals/account/create-account/). Y ouvrir une fois « Workers & Pages » pour choisir le sous-domaine `workers.dev`.
2. **L'administrateur.** Dans ce compte, « Members », puis « Invite » : tout le compte, rôle « Super Administrator ». Prendre une adresse qui n'est membre d'aucun autre compte.
3. **Le jeton.** [Créer un jeton du compte](https://dash.cloudflare.com/?to=/:account/api-tokens&permissionGroupKeys=%5B%7B%22key%22%3A%22workers_scripts%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22d1%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22workers_routes%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22account_settings%22%2C%22type%22%3A%22read%22%7D%5D&name=publication) en choisissant bien le compte dédié. Droits : Workers Scripts, D1 et Workers Routes en modification, Account Settings en lecture.
4. **GitHub.** Dans les réglages du dépôt, « Secrets and variables », « Actions » :

| Nom | Genre | Valeur |
|---|---|---|
| `CLOUDFLARE_API_TOKEN` | secret | le jeton |
| `CLOUDFLARE_ACCOUNT_ID` | variable | l'identifiant du compte dédié. Tant qu'elle manque, rien n'est publié |
| `ADRESSE` | variable, facultative | `https://exemple.fr`. Sans elle, l'adresse est `https://portail.<sous-domaine>.workers.dev` |
| `ADRESSE_DEV` | variable, facultative | la même chose pour `dev`, par exemple `https://dev.exemple.fr` |
| `BALISE_AUDIENCE` | variable, facultative | le jeton du site dans Cloudflare Web Analytics. Sans elle, pas de mesure d'audience. Jamais sur `dev` |

Ensuite, pousser sur `dev` ou sur `main` publie le site qui correspond ; « Actions », « Publier sur Cloudflare », « Run workflow » le fait à la main. Chaque base est créée au premier passage, dans l'Union européenne.

## Essayer

```bash
node outils/cloudflare/publier.mjs --preparer
npx wrangler d1 execute mesure --local --config .publication/wrangler.json --file outils/mesure/schema.sql
npx wrangler dev --config .publication/wrangler.json
```

Pour publier depuis un poste : mêmes noms, en variables d'environnement, puis `node outils/cloudflare/publier.mjs --dev`, ou sans `--dev` pour le site public.

## Ce qui se change mal

- **L'adresse.** Records, favoris et application installée sont rangés dans le navigateur, par adresse : en changer les fait repartir de zéro. Choisir la définitive avant de la faire connaître. Le domaine doit être dans le même compte Cloudflare.
- **Le Worker et la base** (`reglages.json`) portent des noms neutres, `portail` et `mesure`, pour ne pas dépendre du nom du site. Les changer crée un nouveau Worker ou une base vide, sans supprimer les anciens.
- **Les chiffres déjà comptés** restent dans la base de GitHub Pages ; la nouvelle commence vide.
