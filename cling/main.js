import { lancer } from './cadre.js';
import { start } from './jeu.js';

// Tout se fait directement sur le panneau, au doigt comme à la souris : aucun bouton de direction à ajouter.
lancer(start, 'cling', () => null);
