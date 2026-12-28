import { lancer } from './cadre.js';
import { start } from './jeu.js';

// Tout se touche directement à l'écran : les gestes, les Ronchons, l'anneau. Aucun bouton à ajouter.
lancer(start, 'ouste', () => null);
