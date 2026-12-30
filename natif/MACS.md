# Quel Mac construit l'application iPhone

Construire l'application demande un Mac avec Xcode 27. Trois possibilités, la première d'habitude :

| | Qui construit | Quand |
|---|---|---|
| 1 | les Mac d'Apple (Xcode Cloud) | à chaque changement sur `dev`, une fois le branchement ci-dessous fait |
| 2 | les Mac de GitHub (`xcode-27`) | tant que la variable `TESTFLIGHT` ne vaut pas `apple`, ou à la demande |
| 3 | un Mac à soi | à la demande, en secours |

Mettre en ligne depuis `main` ne construit rien : le build déjà testé est promu, et une machine Linux suffit.

**Pourquoi pas GitHub seulement ?** Fin décembre 2026, il manque de Mac à puce Apple : après 15 minutes d'attente, il abandonne sans avoir commencé (« The job was not acquired by Runner »). Du 28 au 30 décembre, 26 demandes sur 39 ont fini ainsi. Ses Mac Intel sont libres, mais n'ont pas Xcode 27, que Capacitor 9 exige. Ses Mac payants sont réservés aux organisations.

## 1. TestFlight par Apple (Xcode Cloud)

`ios/App/ci_scripts/ci_post_clone.sh` prépare le projet (Node, Rust, les jeux) ; Apple construit, signe et envoie, sans aucune clé à lui donner.

À brancher une fois, depuis un Mac où Xcode est relié au compte Apple :

1. `npm ci && npm run preparer`, puis `npx cap open ios`. Dans Xcode : navigateur de rapports (Cmd + 9), « Cloud », « Get Started », choisir l'application « App ». Si Xcode répond « Could not find item », un défaut connu : « File », « Save As Workspace… », rouvrir ce fichier et recommencer, puis valider dans le dépôt le `.xcworkspace` obtenu.
2. « Grant Access » : relier son compte GitHub. **Le propriétaire du dépôt doit accepter l'application GitHub « Xcode Cloud »**, pour ce dépôt seulement.
3. Régler le workflow (« Edit Workflow »). Apple propose de partir de `main` et des pull requests : **changer les deux**.
   - départ : « Branch Changes », branche `dev`, avec « Auto-cancel Builds » pour que seul le dernier changement soit construit. **Jamais de départ sur une pull request** : le dépôt est public ;
   - environnement : la dernière version d'Xcode 27 ;
   - action : « Archive », iOS, schéma « App », distribution « TestFlight and App Store ». Pas « TestFlight (Internal Testing Only) » : un tel build ne peut pas aller ensuite sur l'App Store ;
   - après : « TestFlight Internal Testing », groupe « Équipe ».
4. [App Store Connect](https://appstoreconnect.apple.com/apps), l'application, onglet « Xcode Cloud », réglages, « Build Number » : mettre un nombre plus grand que le dernier build de TestFlight, sinon Apple refuse l'envoi. Ce réglage n'apparaît qu'après le tout premier build, qui porte le numéro 1 : il est normal que son envoi échoue.
5. Lancer un build à la main et vérifier qu'il arrive dans TestFlight.
6. Seulement alors, dans les [variables GitHub](https://github.com/alexdreano/la-recre/settings/variables/actions) : `TESTFLIGHT` à `apple`. GitHub n'envoie plus rien tout seul depuis `dev`.

L'abonnement développeur comprend 25 heures par mois, **pour toutes les applications de l'équipe**. Un build prend 10 à 20 minutes : compter 75 à 150 builds. Au-delà, l'offre suivante est de 100 heures par mois ; ou grouper les changements avant de les passer dans `dev`.

Pour revenir à GitHub : supprimer la variable `TESTFLIGHT` et suspendre le workflow chez Apple.

## 3. Un Mac à soi

Ce Mac exécute ce que contient le dépôt, avec les droits de la session ouverte. Comme le dépôt est public, quelqu'un pourrait proposer une pull request qui vise ce Mac. D'où deux règles :

- le propriétaire règle [Actions](https://github.com/alexdreano/la-recre/settings/actions) sur « Require approval for all external contributors », et n'approuve jamais l'exécution d'une pull request venue d'un inconnu ;
- le Mac n'écoute que le temps d'un envoi, dans un Terminal ouvert, jamais installé en service permanent.

### Préparer le Mac, une fois

1. Installer Xcode 27 (l'ouvrir une fois), [Homebrew](https://brew.sh), puis :

   ```bash
   brew install node ruby
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   ```

2. Rouvrir le Terminal et vérifier : `node -v` (24 ou plus), `xcodebuild -version` (27), `cargo -V`.
3. Ouvrir [Nouveau runner](https://github.com/alexdreano/la-recre/settings/actions/runners/new?arch=arm64&os=osx), réservé au propriétaire du dépôt. Suivre « Download » dans un dossier à part, `~/runner-la-recre`.
4. Pour « Configure », reprendre la commande affichée et y ajouter le nom et l'étiquette du Mac :

   ```bash
   ./config.sh --url https://github.com/alexdreano/la-recre --token LE_JETON_AFFICHÉ --name mac-alexdreano --labels mac-alexdreano --unattended
   ```

   Pour l'autre Mac : `mac-vincentdreano`, aux deux endroits. Le propriétaire ouvre alors la page et transmet le jeton en privé : il ne sert qu'à inscrire un Mac et expire au bout d'une heure.

Aucune clé Apple à copier : GitHub les prête au Mac pendant l'envoi, puis elles sont effacées.

### Lancer un envoi sur un Mac précis

1. Sur ce Mac, branché et réveillé : `cd ~/runner-la-recre && caffeinate -i ./run.sh`. Attendre « Listening for Jobs ».
2. [Publier les applications](https://github.com/alexdreano/la-recre/actions/workflows/applications.yml), « Run workflow » : branche `dev`, décocher « Tout contrôler sans rien envoyer », choisir le Mac par son étiquette. Ou, dans un Terminal :

   ```bash
   gh workflow run applications.yml -R alexdreano/la-recre --ref dev -f sec=false -f mac=mac-alexdreano
   ```

3. À la fin, Ctrl + C dans le Terminal du Mac.

Si le Mac choisi n'écoute pas, l'envoi l'attend jusqu'à 24 heures et **bloque les suivants** : l'annuler dans Actions.

Pour que tous les changements de `dev` aillent sur un Mac à soi, mettre son étiquette dans la variable `RECRE_MAC` ; la supprimer pour revenir à GitHub. Ajouter un troisième Mac : son étiquette, qui commence par `mac-`, dans la liste `mac` de `.github/workflows/applications.yml`.

Sans GitHub du tout : `npm run publie -- test --ios` depuis `natif/`, avec les clés dans `~/.config/recre/`.
