import { lancer, touche } from './cadre.js';
import { start } from './jeu.js';

// Commande tactile : toucher l'écran, n'importe où, lâche l'objet.
lancer(start, 'badaboum', ({ pad, press }) => { const z = document.createElement('div'); z.className = 't-full'; pad.append(z); press(z, () => touche('Space'), () => touche('Space', 'keyup')); });
