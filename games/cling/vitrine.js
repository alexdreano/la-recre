// « Cling » : le circuit qui tourne derrière l'accueil ; c'est aussi le point de départ du bac libre.
const L = (k, x, y, a = 0, m = 1) => ({ k, x, y, a, m });
export const VITRINE = { lieu: 'chambre', bille: 'verre', depart: [-4.5, 8.8], but: [3.9, .3], large: .95, cloche: null, poses: [
  L('rail', -3.6, 7.55, -14), L('entonnoir', -.7, 6.1), L('tapis', -.6, 4.3, 8), L('ressort', 2.3, 1.7, 3), L('moulin', -3.6, 3.2, 20),
] };
