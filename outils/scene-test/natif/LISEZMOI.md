# Le moteur Rust de Paf dans une application

Ce dossier construit deux applications **d'essai**, sans signature ni envoi. L'application iPhone de La Récré reprend ce moteur ; celle d'Android, pas encore.

| Fichier | Rôle |
|---|---|
| `paf.h` | les fonctions C du moteur (`moteur/src/natif.rs`) |
| `ios/PafMoteur.swift`, `android/PafMoteur.java` et `paf_jni.c` | à reprendre tels quels dans La Récré |
| `ios/Essai.swift`, `android/Essai.java`, `AndroidManifest.xml`, `robot.js`, `www.mjs` | l'application d'essai et son robot : ne pas reprendre |
| `ios/construire.sh`, `android/construire.sh` | les commandes exactes de compilation et de liaison |

La page garde fiches, tableau, touches et sons ; le moteur dessine sous elle. Le protocole est dans `games/paf/rust/natif.js`. Si quoi que ce soit manque ou échoue, la page repasse au JavaScript.

Le moteur retrouve chaque objet par le rang de l'exemplaire et chaque forme par son premier sommet (`baseInstance` et `baseVertex` de Metal, puce A9 ou plus récente).

## Dans La Récré

**iOS : fait.** Xcode construit le moteur avant de compiler (`natif/ios/App/moteur.sh`, étape « Moteur Rust »), et `Records.swift` crée `PafMoteur` dès que la page existe. `PafMoteur.swift` et `paf.h` sont lus ici même : une seule copie. `natif/application/ios.sh` construit aussi la version d'un vrai iPhone, sans signature, puis fait visiter l'application au simulateur, sur la même machine que la publication.

**Android : pas encore fait, donc pas vérifié.** Dans `natif/android/app/` :
1. Copier `libpaf.so` dans `src/main/jniLibs/arm64-v8a/`. Sur un autre processeur, la bibliothèque manque et le jeu reste en JavaScript.
2. `PafMoteur.java` va à côté de `MainActivity.java` : même paquet, attendu par `paf_jni.c`.
3. Dans `MainActivity`, après `super.onCreate` : `new PafMoteur(getBridge().getWebView(), chemin -> getAssets().open("public/" + chemin))`. À vérifier : l'interface doit être en place avant l'ouverture de Paf ; l'accueil s'ouvre en premier, donc ce devrait être le cas.

**Dans la page** : `games/paf/rust/natif.js` se présente comme le moteur quand l'application répond ; rien d'autre à changer.
