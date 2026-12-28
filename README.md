# La Récré

Des petits jeux à ouvrir et à jouer : https://alexdreano.github.io/la-recre/

## Travailler dessus

```bash
git clone https://github.com/alexdreano/la-recre.git
cd la-recre
claude
```

Rien à installer : le projet n'a ni build ni dépendance. Claude Code lit [CLAUDE.md](CLAUDE.md), qui explique le dépôt, ses règles et comment tester. C'est aussi la bonne lecture pour un humain.

Pour jouer en local :

```bash
python3 -m http.server 8140
```

Puis ouvrir http://localhost:8140/.

## Publier

Pousser sur `main` met le site en ligne. Le travail passe d'abord par `dev` : [les branches et la CI en deux schémas](outils/livraison/LISEZMOI.md). Il faut être connecté à GitHub (`gh auth login`) avec un compte qui a accès au dépôt ; sinon, faire un fork et proposer une pull request.
