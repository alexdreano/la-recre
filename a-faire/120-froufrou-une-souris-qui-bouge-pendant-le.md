# Froufrou : une souris qui bouge pendant le chargement

**But** : `games/froufrou/js/game.js`, écouteur `pointermove` de la fenêtre (vers la ligne 281) : il écrit `doll.regard` alors que `doll` n'existe pas encore, d'où « Cannot set properties of undefined (setting 'regard') ». Vu une fois sur quatre dans `essai-jeux.mjs`, machine très chargée ; sans effet visible, mais l'erreur fait échouer le contrôle. Ajouter `doll &&` à la condition.
**Permis** : ce fichier, et `hors-ligne.json` par son outil. Rien d'autre ne bouge.
**Fini quand** `essai-jeux.mjs froufrou` passe plusieurs fois, souris déplacée pendant le chargement. À grouper avec un prochain envoi sur `dev`.
