# Les applications Android et iOS

Une coque Capacitor 9 autour des jeux du site. Il faut Node 24 ou plus, Xcode et le SDK Android 37.

```bash
npm ci                    # une fois
npm run preparer          # refait www/ depuis le site, puis le copie dans les deux projets
npx cap open ios          # ou : npx cap open android
```

- `www/` est refait à chaque fois par `outils/embarquer.mjs` : ne rien y modifier.
- `pont.js` remplace le navigateur : feuille de partage, bouton retour d'Android, écran de lancement.
- Le nom affiché est dans `Info.plist` (`CFBundleDisplayName`), `strings.xml` et `capacitor.config.json`. L'identifiant `com.appmoi.larecre` ne change plus après la première publication.
- Icône Android : `ic_launcher_foreground.xml`, d'après `portail/img/icone.svg`. Icône iOS : `icone-1024.png`, sans transparence.
- Le dépôt est public : ni clé, ni certificat, ni identifiant de compte ici.

## Game Center

`Records.swift` parle à Game Center, `pont.js` décide quoi envoyer, au passage par l'accueil. Les identifiants à créer dans App Store Connect :

- classements : `com.appmoi.larecre.record.<jeu>`, un par jeu de la table `CLASSEMENTS` de `pont.js` ; Badaboum est en dixièmes de mètre, Couic (`tofu`) en centièmes de seconde ; Vroum, Froufrou et Scritch n'en ont pas ;
- succès : `com.appmoi.larecre.succes.decouvertes.5`, `.10` et `.20` (jeux ouverts), `com.appmoi.larecre.succes.records.5` et `.10` (jeux avec un record).

Sans compte Game Center, ou si le contrôle parental le refuse, rien ne change dans les jeux.
