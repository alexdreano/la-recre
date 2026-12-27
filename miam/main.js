import { lancer } from './cadre.js';
import { start } from './jeu.js';

// Tous les gestes se font directement sur le plat, à la souris comme au doigt (voir jeu.js) : aucun bouton à ajouter.
lancer(start, 'miam', () => { });
