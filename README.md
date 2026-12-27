# La Récré

https://alexdreano.github.io/la-recre/ : un portail et ses petits jeux, dans un seul dépôt.

```
index.html, projets.json   l'accueil et la liste des jeux
portail/                   style, script et images de l'accueil
skate/  padel/  tofu/      un dossier autonome par jeu
```

## Ajouter un jeu ou un outil

1. Créer un dossier avec son `index.html`, en chemins relatifs (`./js/...`).
2. Mettre une image 16:10 (1100 × 688) dans `portail/img/`.
3. Ajouter une ligne dans `projets.json` :

```json
{ "titre": "Mon jeu", "type": "jeu", "image": "portail/img/mon-jeu.jpg", "lien": "mon-jeu/" }
```

`type` : `jeu`, `outil` ou `autre`. Les filtres apparaissent dès qu'il y a deux types.
`"bientot": true` affiche la carte sans lien.

## Règles

- Chaque jeu marche au clavier **et** au doigt, sur ordinateur et sur téléphone.
- Un jeu n'utilise jamais les fichiers d'un autre : on peut le modifier ou le supprimer sans risque. `cadre.js`, `tactile.js` et `son.js` sont donc copiés dans chaque dossier.
- Préfixer les sauvegardes (`skate:record`), car tous les jeux partagent le stockage du navigateur. Seule `recre:muet` est commune.
- Three.js vient de jsDelivr à la même adresse partout : il n'est téléchargé qu'une fois pour tous les jeux.

## Tester

```bash
python3 -m http.server 8140
```

`?tactile` force les commandes tactiles, `?test` donne accès au jeu dans la console (`jeu.dbg`).
Pousser sur `main` met le site en ligne.
