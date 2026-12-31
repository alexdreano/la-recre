import { lancer, tactile } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// Au doigt, on attrape directement les objets : aucune commande à ajouter à l'écran.
lancer(start, 'psst', () => null);
