import { lancer, tactile } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// Au doigt, on touche la case où aller ou on glisse dans une direction : aucun bouton de direction à ajouter.
lancer(start, 'pfiou', () => null);
