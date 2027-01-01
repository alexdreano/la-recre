# Les applications Android et iOS

Une coque Capacitor 9 autour des jeux du site. Il faut Node 24 ou plus, Xcode, le SDK Android 37, et [Rust](https://rustup.rs) pour l'iPhone : Xcode y construit le moteur de Paf (`ios/App/moteur.sh`, code dans `outils/scene-test/moteur/`).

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

## Publier

| Branche | Ce qui part |
|---|---|
| `dev` | un nouveau build sur TestFlight et sur la piste interne de Google Play |
| `main` | le dernier build de test de cette version, sans reconstruire : soumis à la revue Apple (en ligne dès sa validation) et promu en production sur Google Play |

`.github/workflows/applications.yml` le fait à chaque push. Depuis un Mac, avec un Ruby de Homebrew :

```bash
npm run publie -- test --sec         # tous les contrôles, rien n'est envoyé
npm run publie -- test               # ou : production ; --ios ou --android pour un seul store
npm run publie -- production remplace  # retire d'abord de la revue Apple la version précédente qui y attend
npm run fastlane -- ios fiche        # les textes de la fiche seulement, sans rien soumettre ; pareil pour android
npm test                             # les essais du script et des décisions
```

- **Nouvelle version** : changer `version` dans `package.json`, lancer `node scripts/version.mjs` (le projet Xcode suit, Gradle lit le fichier), écrire les nouveautés dans `fastlane/metadata/ios/fr-FR/release_notes.txt` et `android/fr-FR/changelogs/default.txt` (500 caractères au plus). Le numéro de build se calcule seul : le dernier du store + 1.
- Une version déjà en ligne n'est plus envoyée, ni en test ni en production : tant que `version` ne change pas, un push ne publie rien et reste vert.
- **Quel Mac construit l'application iPhone** (Apple, GitHub ou un Mac à soi), et comment en viser un : [MACS.md](MACS.md).
- Un envoi iOS resté sans Mac chez GitHub est relancé tout seul, six fois au plus, par `.github/workflows/relance.yml`.
- Un push sur `main` sans build de test de cette version échoue : passer d'abord par `dev`.
- Les textes de la fiche ne partent pas tout seuls : seules les nouveautés suivent chaque version. Apple n'en prend pas pour une première version.
- Les décisions (envoyer, sauter, refuser) sont dans `fastlane/publication.rb`, les voies dans `fastlane/Fastfile`, l'enchaînement et les contrôles dans `scripts/publie.sh`.

### L'Apple TV

La même fiche, le même identifiant, une autre plateforme. L'envoi se fait à la main, depuis un Mac ; `dev` et `main` n'envoient que l'iPhone, l'iPad et Android.

```bash
npm run fastlane -- ios tv_beta            # construit, signe et envoie sur TestFlight
npm run fastlane -- ios tv_construit       # la même chose, sans rien envoyer
```

`tv_beta ipa:construction/tvos/LaRecreTV.ipa` envoie celle que `tv_construit` a laissée. Le numéro de build se calcule seul, au-dessus des derniers builds des deux plateformes. `salon:chemin/libsalon.a` reprend les jeux en Rust déjà construits, quand seul le Swift a changé. L'application : [tvos/LISEZMOI.md](tvos/LISEZMOI.md).

### Les clés

Jamais dans le dépôt, ni dans une capture : le dépôt et les journaux de GitHub Actions sont publics. Sur un Mac, les fichiers et `cles.env` (lignes `NOM=valeur`, valeurs entre apostrophes) sont dans `~/.config/recre/`, en lecture pour soi seul (`chmod 600`).

| Sur un Mac, dans `cles.env` | Secret GitHub | Contenu |
|---|---|---|
| `RECRE_ASC_KEY_ID` | le même | identifiant de la clé App Store Connect |
| `RECRE_ASC_ISSUER_ID` | le même | identifiant de l'émetteur |
| `RECRE_ASC_KEY_PATH` : chemin du `.p8` | `RECRE_ASC_KEY_P8` : son texte | clé de rôle Admin, qui signe aussi l'application |
| `RECRE_APPLE_TEAM_ID` | le même | identifiant de l'équipe Apple |
| `RECRE_ANDROID_KEYSTORE_PATH` : chemin | `RECRE_ANDROID_KEYSTORE_BASE64` : le fichier en base64 | clé d'envoi Android |
| `RECRE_ANDROID_KEYSTORE_PASSWORD` | le même | mot de passe du fichier |
| `RECRE_ANDROID_KEY_ALIAS` | le même | nom de la clé |
| `RECRE_ANDROID_KEY_PASSWORD` | le même | mot de passe de la clé |
| `RECRE_PLAY_JSON_PATH` : chemin | `RECRE_PLAY_JSON` : son texte | compte de service Google |

Variables GitHub, qui ne sont pas secrètes : `APPLICATIONS` à `oui` met en marche les envois en test depuis `dev` ; `APPLICATIONS_EN_LIGNE` à `oui`, en plus, autorise `main` à mettre en ligne (à ne poser qu'une fois le nom et les fiches décidés) ; `APPLICATIONS_IOS` ou `APPLICATIONS_ANDROID` à `non` coupe un store ; `TESTFLIGHT` et `RECRE_MAC` choisissent le Mac, voir [MACS.md](MACS.md) ; `RECRE_PLAY_BROUILLON` à `oui` tant que Google Play présente l'application comme un brouillon.

### À faire une fois, à la main

**Apple**

1. [Identifiants](https://developer.apple.com/account/resources/identifiers/list) : créer `com.appmoi.larecre`, avec Game Center.
2. [App Store Connect](https://appstoreconnect.apple.com/apps) : créer l'application iOS « La Récré », en français, avec cet identifiant.
3. [Clés d'API](https://appstoreconnect.apple.com/access/integrations/api) : créer une clé d'équipe de rôle Admin. Le `.p8` ne se télécharge qu'une fois.
4. TestFlight : créer un groupe de testeurs internes, avec la distribution automatique.
5. Game Center : créer les classements et les succès listés plus haut.
6. Remplir ce qui n'est pas dans `fastlane/metadata` : catégorie (Jeux), droits d'auteur, adresses d'assistance et de confidentialité, prix, pays, captures d'iPhone et d'iPad, confidentialité des données, questionnaire de classification, contact pour la revue. La catégorie « Enfants » est un choix à part, difficile à défaire : lire ses règles avant.
7. Pour la première version, une fois un build sur TestFlight : `npm run fastlane -- ios fiche`, puis rattacher les classements et les succès à la version.

**Google**

1. [Play Console](https://play.google.com/console) : créer l'application « La Récré », de type jeu, en français, et accepter la signature par Google Play.
2. Créer la clé d'envoi, et en garder une copie sûre : `keytool -genkeypair -keystore ~/.config/recre/envoi.jks -alias envoi -keyalg RSA -keysize 4096 -validity 10000`
3. [Google Cloud](https://console.cloud.google.com/iam-admin/serviceaccounts) : créer un compte de service et sa clé JSON, et activer l'[API Google Play Android Developer](https://console.cloud.google.com/apis/library/androidpublisher.googleapis.com).
4. Play Console, « Utilisateurs et autorisations » : inviter l'adresse du compte de service, pour cette application, avec le droit de publier en test et en production, et de modifier la fiche.
5. Construire le premier AAB, `npm run fastlane -- android construit numero:1`, et le déposer à la main sur la piste interne : l'API ne connaît pas l'application avant. Nommer cette version comme dans `package.json`.
6. Créer la liste des testeurs internes.
7. Remplir la fiche (`npm run fastlane -- android fiche` envoie les textes ; icône, image de présentation et captures à la main) et les déclarations : confidentialité, sécurité des données, classification du contenu, public visé. Un public qui compte des enfants engage à suivre les règles « Familles ».

**GitHub**

1. [Environnements](https://github.com/alexdreano/la-recre/settings/environments), réservé au propriétaire du dépôt : créer `applications` et n'y autoriser que les branches `main` et `dev`. Y mettre les secrets, plutôt que dans le dépôt : une autre branche ne pourra pas les lire.
2. Créer les neuf secrets du tableau. Pour le fichier Android : `base64 -i ~/.config/recre/envoi.jks | pbcopy`
3. [Variables](https://github.com/alexdreano/la-recre/settings/variables/actions) : `RECRE_PLAY_BROUILLON` à `oui` au début.
4. En dernier, `APPLICATIONS` à `oui`. Essayer d'abord par [Actions](https://github.com/alexdreano/la-recre/actions), « Publier les applications », avec « Tout contrôler sans rien envoyer ».
