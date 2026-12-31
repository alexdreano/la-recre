// « Toc Toc » : ce que la page affiche. Les règles sont dans le moteur (outils/scene-test/toctoc/src/regles.rs).
// chaque élément : son nom, et s'il se colorie
export const ELEMENTS = {
  terre: ['Terre', 0], eau: ['Bassin', 0], chemin: ['Chemin', 0], maison: ['Maison', 1], barriere: ['Barrière', 1], lanterne: ['Lanterne', 0],
  arbre: ['Arbre', 0], sapin: ['Sapin', 0], fruitier: ['Arbre fruitier', 0], fleurs: ['Fleurs', 1], potager: ['Potager', 0], champignon: ['Champignons', 1],
  balancoire: ['Balançoire', 1], toboggan: ['Toboggan', 1], trampoline: ['Trampoline', 1], banc: ['Pique-nique', 1], feu: ['Feu de camp', 0], kiosque: ['Kiosque à musique', 1],
  moulin: ['Moulin', 1], phare: ['Phare', 1], puits: ['Fontaine', 0], ruche: ['Ruches', 1], ballon: ['Montgolfière', 1], bateau: ['Bateau', 1],
};
export const FAMILLES = [['Bâtir', ['terre', 'eau', 'chemin', 'maison', 'barriere', 'lanterne']],
  ['Planter', ['arbre', 'sapin', 'fruitier', 'fleurs', 'potager', 'champignon']],
  ['Jouer', ['balancoire', 'toboggan', 'trampoline', 'banc', 'feu', 'kiosque']],
  ['Rêver', ['moulin', 'phare', 'puits', 'ruche', 'ballon', 'bateau']]];
export const HABITANTS = { souris: 'La souris', lapin: 'Le lapin', canard: 'Le canard', ecureuil: "L'écureuil", herisson: 'Le hérisson', renard: 'Le renard', grenouille: 'La grenouille', ours: "L'ours", chat: 'Le chat', tortue: 'La tortue', cochon: 'Le cochon', mouton: 'Le mouton', raton: 'Le raton laveur', singe: 'Le singe', castor: 'Le castor', hibou: 'Le hibou', taupe: 'La taupe', loutre: 'La loutre', kangourou: 'Le kangourou', macareux: 'Le macareux', vache: 'La vache', elephant: "L'éléphant", flamant: 'Le flamant rose', girafe: 'La girafe', cerf: 'Le cerf', panda: 'Le panda roux', pingouin: 'Le pingouin', ourson: "L'ours blanc" };
export const ILES = { pre: 'Les Prés', lagon: 'Le Lagon', automne: "L'Automne", neige: 'La Neige' };
export const HEURES = ['matin', 'jour', 'couchant', 'nuit'];
// les couleurs à choisir : murs et toits, fleurs, le reste
export const MAISONS = [['#ffb097', '#dc5238'], ['#94d6ee', '#4169c0'], ['#fff0dc', '#e8743c'], ['#aee3ae', '#2f9470'], ['#fbb0d0', '#9050b0'], ['#c6b6f4', '#4d4aa4']], FLEURS = ['#ff86b0', '#6f9dff', '#ffffff', '#ff9a4a', '#ff4f5e', '#a97df5'], VIVES = ['#f0604c', '#3f94e0', '#fff4e4', '#35b48a', '#ff82b4', '#8a6fe0'];
// l'image de chaque besoin, et ce qu'on pose pour y répondre
export const OBJET = { terrier: 'terre', haut: 'maison', grand: 'arbre', pont: 'chemin', colline: 'terre' };
// img/<île>.webp et img/betes.webp : 7 × 4 photos, dans cet ordre
export const PLANCHE = [...FAMILLES.flatMap(f => f[1]), 'grand', 'haut', 'colline', 'pont'];
