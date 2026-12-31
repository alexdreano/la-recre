import { lancer, tactile } from './cadre.js';
import { commandes } from './commandes.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);
lancer(start, 'bim', commandes);
