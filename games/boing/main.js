import { lancer, tactile } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// Au doigt, tout se fait sur l'image : on tire en arrière et on lâche. Aucun bouton à ajouter.
lancer(start, 'boing', () => null);
