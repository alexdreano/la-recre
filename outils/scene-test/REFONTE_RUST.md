# Paf, la refonte : la meilleure expérience possible, en Rust

Demande de l'utilisateur, 29 décembre 2026 : **Rust est le moteur choisi.** Partir du moteur existant et tout améliorer : image, modèles, personnages, physique, animations, effets, couleurs, lumières, balle. Carte blanche sur les moyens. Ce que le moteur sait faire et comment il est rangé : [FEUILLE_DE_ROUTE.md](FEUILLE_DE_ROUTE.md).

## Règles

- Branche `claude/paf-rust-refonte`, créée depuis `dev` à jour. Ne pousser que sur elle. Jamais `main` ni `dev`, ni pull request, ni envoi d'application, sans accord exprès. Le dépôt est public : aucun nom, aucune clé, aucun chemin personnel.
- Suivre `CLAUDE.md`, surtout « Le standard » : matin, couchant ou nuit précis, vraies matières, trois plans, animaux ronds et attachants, rien de générique. Textes et commits en français.
- **On n'imite plus le JavaScript** : `games/paf/jeu.js` reste la version de secours, sans changement. Les essais qui comparent Rust au JavaScript (`suivre`, `rejouer`, `gestes`) ne sont plus la référence dès qu'une règle ou un geste change : les remplacer par les contrôles ci-dessous, ne pas les faire taire.
- **Toujours une version jouable.** Une amélioration à la fois : photo avant, photo après, essais, commit. Pousser au moins toutes les 45 minutes.
- Regarder l'écran lui-même (`versions.mjs`), en plein échange, ordinateur et téléphone, debout et couché. Un défaut est déjà passé parce que les essais relisaient l'image par un autre chemin.
- **La galerie du site montre ces personnages** (`moteur/src/paf/vitrine.rs`) : elle doit suivre chaque changement. La contrôler et regarder ses photos avec `node galerie/essai.mjs dossier`.
- Ne jamais inventer une mesure ni dire qu'un essai a été fait s'il ne l'a pas été.

## Tenir la vitesse

But : 60 images par seconde après 10 minutes sur iPhone. **La première version était trop lente sur un vrai iPhone** ; le moteur a été allégé depuis : partir de `dev` à jour, et ne pas rendre ce qui a été gagné (`node outils/scene-test/appels.mjs` compte les appels par image : 343, dont 10 envois). Pelage éclairé par sommet, ombre à 4 lectures, profondeur jamais gardée, objets dans un seul tableau (455 au plus), formes immobiles et indices dans des tampons partagés : à conserver. Noter avant de commencer, puis à chaque étape : millisecondes par image sur la vraie carte graphique de cet ordinateur, dessins, triangles, poids à télécharger (`web/peser.mjs`). Une amélioration qui coûte plus de 10 % se paie ailleurs, ou se réserve à l'ordinateur. Poids total visé : moins de 6 Mo hors musique.

## Ordre de travail

1. **État des lieux.** Construire, jouer, filmer dix échanges au ralenti. Dresser la liste illustrée de tout ce qui cloche : traversées, pieds qui glissent, gestes raides, ombres absentes, matières plates. Cette liste guide la suite.
2. **Rien ne se traverse.** Des volumes simples (capsules, sphères, boîtes) pour tête, oreilles, ventre, bras, queue, raquette, balle, filet, vitres, poteaux. La raquette contourne le corps ; queue et oreilles ne rentrent ni dans le dos ni dans la vitre ; les joueurs ne traversent ni filet ni murs. **Contrôle automatique** : 20 matchs sans image, neuf espèces, profondeur de chaque traversée mesurée ; échec au-delà de 1 cm.
3. **Balle et physique.** Poids, rotation, effet Magnus, frottement et perte d'énergie au rebond, vitre, grillage et bande du filet qui répondent chacun à leur façon, impact à l'endroit réel du tamis. Pas de temps fixe et résultat identique partout. Rester juste et lisible : un enfant doit pouvoir gagner en facile. **Contrôle** : des robots de trois adresses gardent des taux de victoire proches de ceux d'aujourd'hui, aucune balle coincée ni sortie du décor.
4. **Personnages.** Refaire les neuf espèces avec plus de caractère : silhouettes distinctes, vraies mains qui tiennent le manche, visages expressifs, fourrure qui suit le mouvement et la lumière. Une seule espèce d'abord, jusqu'à la perfection, puis les autres.
5. **Animations.** Appuis au sol sans glissade, transfert de poids, préparation, frappe qui touche la balle au bon instant, accompagnement, regard qui suit la balle, déséquilibre et rattrapage, oreilles, queue et ventre souples. Des gestes différents pour coup droit, revers, volée, lob, smash, service, joie et dépit.
6. **Image et lumière.** Revoir les couleurs du bord de mer ; soleil bas, lumière qui rebondit, ombres douces et colorées, contacts au sol, mer et vitres qui reflètent, profondeur, lueurs mesurées. Végétation et court plus détaillés, aucun élément répété à l'identique.
7. **Effets et sensations.** Balle qui s'écrase et laisse une traînée selon sa force, poussière et sable aux appuis, marque au rebond, vitre qui vibre, filet qui ondule, court ralenti sur un beau smash, légère secousse, caméra qui respire sans donner mal au cœur. Sons accordés à la force du coup.
8. **Finitions.** Écrans, premiers instants, chargement, téléphone debout et couché, doigt et clavier, pause, reprise, sans réseau. Puis les trois autres lieux, s'il reste du temps.

## Les modèles

Aujourd'hui ils sont fabriqués par le JavaScript de `games/paf`, puis exportés (`exporter.mjs`). Pour la refonte, leur donner une source à eux, dans `outils/scene-test/modeles/`, que Rust lit après préparation. Outil libre : modélisation par le code, ou Blender s'il est déjà installé (sinon demander avant d'installer). Tout doit être original : aucun modèle ni texture pris ailleurs, sauf licence libre de tout usage, notée à côté du fichier. Les volumes de choc sont décrits à part du dessin.

## Fini quand

- les contrôles des points 2 et 3 passent, et une planche avant / après montre chaque point ;
- posées à côté de `games/chut/`, `games/miam/` et `games/hop/`, les captures tiennent la comparaison ;
- la vitesse est mesurée, et ce qui n'a pas pu l'être est dit ;
- ce fichier dit, en tête, ce qui est fait, ce qui reste et la prochaine étape, pour une session qui repart de zéro.
