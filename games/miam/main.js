import { lancer, tactile } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

// Tous les gestes se font directement sur le plat, à la souris comme au doigt (voir jeu.js) : aucun bouton à ajouter.
lancer(await ouvrirJeu(() => import('./jeu.js'), tactile), 'miam', () => { });
