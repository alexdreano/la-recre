import { lancer } from './cadre.js';
import { start } from './jeu.js';

// Au doigt, on touche la case où aller ou on glisse dans une direction : aucun bouton de direction à ajouter.
lancer(start, 'pfiou', () => null);
