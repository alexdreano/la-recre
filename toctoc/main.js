import { lancer } from './cadre.js';
import { start } from './jeu.js';

// Tout se fait directement sur l'île, au doigt comme à la souris : aucun bouton de direction à ajouter.
lancer(start, 'toctoc', () => null);
