import { lancer, tactile } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// Au doigt, tout se fait sur l'image : on trace son tir, on glisse ses gants. Aucun bouton à ajouter.
lancer(start, 'but', () => null);
