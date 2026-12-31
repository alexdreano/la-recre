import { lancer, touche, tactile } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// Commande tactile : toucher l'écran, n'importe où, lâche l'objet.
lancer(start, 'badaboum', ({ pad, press }) => { const z = document.createElement('div'); z.className = 't-full'; pad.append(z); press(z, () => touche('Space'), () => touche('Space', 'keyup')); });
