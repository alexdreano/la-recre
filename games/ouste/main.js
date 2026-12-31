import { lancer, tactile } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// Tout se touche directement à l'écran : les gestes, les Ronchons, l'anneau. Aucun bouton à ajouter.
lancer(start, 'ouste', () => null);
