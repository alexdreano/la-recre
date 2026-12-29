import { lancer } from './cadre.js';
import { start } from './jeu.js';

// Au doigt, tout se fait sur l'image : on tire en arrière et on lâche. Aucun bouton à ajouter.
lancer(start, 'boing', () => null);
