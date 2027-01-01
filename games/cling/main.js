import { lancer, tactile } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// Tout se fait directement sur le panneau, au doigt comme à la souris : aucun bouton de direction à ajouter.
lancer(start, 'cling', () => null);
