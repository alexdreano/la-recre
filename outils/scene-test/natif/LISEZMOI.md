# Le moteur Rust de Paf dans une application

Ce dossier construit deux applications **d'essai**, sans signature ni envoi. La Récré elle-même (`natif/` à la racine) n'a pas été touchée : ce qui suit dit quoi y brancher, le jour où l'utilisateur le demande.

| Fichier | Rôle |
|---|---|
| `paf.h` | les fonctions C du moteur (`moteur/src/natif.rs`) |
| `ios/PafMoteur.swift`, `android/PafMoteur.java` et `paf_jni.c` | à reprendre tels quels dans La Récré |
| `ios/Essai.swift`, `android/Essai.java`, `AndroidManifest.xml`, `robot.js`, `www.mjs` | l'application d'essai et son robot : ne pas reprendre |
| `ios/construire.sh`, `android/construire.sh` | les commandes exactes de compilation et de liaison |

La page garde fiches, tableau, touches et sons ; le moteur dessine sous elle. Le protocole est dans `games/paf/rust/natif.js`. Si quoi que ce soit manque ou échoue, la page repasse au JavaScript.

## Brancher dans La Récré (pas encore fait, donc pas vérifié)

**iOS**, dans `natif/ios/App/` :
1. Compiler `libscene_paf.a` pour `aarch64-apple-ios`, l'ajouter au projet avec `paf.h` (en-tête de liaison) et `PafMoteur.swift` ; lier Metal, QuartzCore, `-lc++`, et MetalFX en liaison faible.
2. Dans `RecreViewController`, une fois la page créée : garder `PafMoteur(page: webView!, racine: Bundle.main.url(forResource: "public", withExtension: nil)!)` dans une propriété.
3. À vérifier : Capacitor fait de la page la vue principale du contrôleur, alors que `PafMoteur` glisse sa couche dans la vue parente. Si SwiftUI ne le permet pas, donner au contrôleur une vue qui contient les deux.
4. La Récré accepte iOS 16, l'essai est compilé pour iOS 17 : recompiler avec `IPHONEOS_DEPLOYMENT_TARGET=16.0` et essayer.

**Android**, dans `natif/android/app/` :
1. Copier `libpaf.so` dans `src/main/jniLibs/arm64-v8a/`. Sur un autre processeur, la bibliothèque manque et le jeu reste en JavaScript.
2. `PafMoteur.java` va à côté de `MainActivity.java` : même paquet, attendu par `paf_jni.c`.
3. Dans `MainActivity`, après `super.onCreate` : `new PafMoteur(getBridge().getWebView(), chemin -> getAssets().open("public/" + chemin))`. À vérifier : l'interface doit être en place avant l'ouverture de Paf ; l'accueil s'ouvre en premier, donc ce devrait être le cas.

**Dans la page** : `games/paf/main.js` ne prend Rust qu'avec `?moteur=rust`. Dans l'application, le demander aussi quand `present` de `rust/natif.js` est vrai.
