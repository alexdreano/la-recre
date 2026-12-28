import { lancer } from './cadre.js';
import { start } from './jeu.js';

// Au doigt, on attrape directement les objets : aucune commande à ajouter à l'écran.
lancer(start, 'psst', () => null);
