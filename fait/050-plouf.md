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

## Bilan, 2026-12-30T06:23Z

**Fait.** Plouf tourne dans le moteur Rust, à la même adresse, avec le même nom et le même record ; le JavaScript prend le relais sans WebGPU ou à la moindre erreur. Neuf heures du jour, eau miroir, quatre tronçons de rives préparés, pont, tortues, lotus, lanternes, carpes, papillons, frelon, plante carnivore, brochet, grenouille vernie et ses fleurs. Vignette, trois scènes, image de cube et miniature refaites. Documentation à jour.

**Vérifié.** Robots de trois adresses : aucune faute, aucun rang hors d'atteinte. Dans Chromium : trois formats, partie entière jusqu'à la fin avec de vraies touches, pause, reprise, record, revanche, doigt, rotation, secours JavaScript. 150 images sans noir. 256 appels par image en moyenne en pleine partie, 270 au plus (JavaScript : 1 695) ; 28 programmes ; 4,1 Mo, dont 0,71 de moteur. Tous les jeux démarrent ; Patatras ne change pas d'un pixel (trois moments). Paquet des applications assemblé.

**Pas vérifié.** Vitesse, démarrage et son sur un vrai appareil : noté dans `A_FAIRE.md`. Paf n'a pas été recompilé : ses fichiers ne changent pas, mais comparer ses photos avant de le refaire, car `rendu.rs` range autrement les formes posées en beaucoup d'exemplaires.

**Choix pris.** L'horizon ne se courbe plus. Le pont est plus haut, la caméra passe dessous sans le traverser. L'heure ne change que les couleurs ; la portée de la vue suit les couronnes, comme avant. Pas repris de l'ancien : la cascade du troisième tronçon et les rayons entre les arbres.
