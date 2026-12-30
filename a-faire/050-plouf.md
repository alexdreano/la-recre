# Plouf dans le moteur Rust

**But** : Plouf refait dans le moteur Rust en suivant `outils/scene-test/MIGRER.md` de bout en bout, écran d'accueil, vignette, scènes et image de cube comprises. Il garde son nom, son adresse et ses records.

**Ce qui fait le jeu, à garder** : le bond en musique, les neuf heures du jour, un rang toujours franchissable, le frelon, la plante carnivore et le brochet.

**Ce qui demandera le plus de soin** : l’eau miroir, les nénuphars qui plient sous le poids, et l’accord exact entre bond et note : le moteur donne la durée du bond, la page joue la note.

**Permis** : `games/plouf/`, le moteur, le fonds commun, ses images dans `portail/img/`, sa fiche dans `projets.json` et `chiffres/noms.js`, la documentation. Les autres jeux ne changent pas. Le jeu JavaScript reste, comme secours.

**Fini quand** les sept étapes de `MIGRER.md` sont passées et que le jeu est sur `dev`. Trop long pour un passage : avancer étape par étape, une note à chaque fois. Ce qui demande un vrai téléphone ou une oreille va dans `A_FAIRE.md`, « À mesurer ».

**Note du 2026-12-30T05:25Z.** Étape 2 (règles) faite : `outils/scene-test/plouf/` (`regles.rs`, `robot.rs`). `cargo run --profile rapide -- robots 400` : 0 faute, aucun rang hors d'atteinte. `PW=… node plouf-js.mjs 20 1` fait jouer les mêmes robots dans le JavaScript : rangs médians 53, 171 et 395 en Rust contre 49, 177 et 414 ; couronnes 1, 5 et 11 contre 1, 6 et 11.
Défaut du JavaScript corrigé et publié sur dev : une fleur cueillie pendant la fête d'une couronne (1,5 s) mettait le compte à 6, et plus aucune couronne ne venait.
Étape 1 (photos) : `etude/plouf.webp` suffit pour commencer.

Prochaine étape précise, l'image (étape 3), sur le modèle de `patatras/` (à lire en premier : `parc.rs`, `corps.rs`, `vue.rs`, `main.rs`, `rust/jeu.js`) :
1. Les neuf heures (`games/plouf/ambiances.js`) : `heures.rs` n'accepte que trois moments par lieu, car le soleil y est préparé d'avance. La rivière défile : prendre l'ombre vivante et seulement la part de ciel préparée (voir CATALOGUE.md, « Deux façons de tenir l'ombre »).
2. L'eau miroir : le moteur a un reflet vrai (`Description::miroir`, `Etat::reflet`, matière « mer » de Paf) ; reprendre les rides et les ronds de `eau.js`.
3. La grenouille : peau lisse et vernie, à ajouter au fonds commun (`modeles/`), avec ses poses (`perso.js` : e, m, n) et ses cinq fleurs sur la tête.
4. Nénuphars (ils plient : `Appui::dip`), barque, champignon, plante carnivore, frelon, brochet, lucioles, libellule ; rives par tronçons réutilisés.
5. `Fait::Bond` donne la durée du bond ; la page joue la note (`musique.bond` rend sa hauteur) et la renvoie pour la couleur du rond.

Pour cette machine : `apt-get update && apt-get install -y mesa-vulkan-drivers libvulkan1 webp`, `rustup target add wasm32-unknown-unknown`, `cargo install wasm-bindgen-cli --version 0.2.131 --locked` (deux minutes). Un essai de page en Chromium prend une minute ; un seul à la fois.

**Note du 2026-12-30T06:21Z.** Étapes 3 à 6 faites : image, page, comparaison, habillage. 256 appels par image, 28 programmes, 4,1 Mo. Secours JavaScript, partie entière, doigt, rotation et paquet des applications vérifiés dans Chromium. Reste : essai-jeux sur tous les jeux, puis envoyer sur dev et finir.
