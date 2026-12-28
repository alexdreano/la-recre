import { lancer } from './cadre.js';
import { start } from './jeu.js';

// Au doigt, tout se fait sur l'image : on trace son tir, on glisse ses gants. Aucun bouton à ajouter.
lancer(start, 'but', () => null);
