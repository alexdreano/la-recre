import { lancer } from './cadre.js';
import { start } from './jeu.js';

// Rien à poser sur l'écran : le doigt et la souris visent directement le monde (voir « Viser » dans jeu.js).
lancer(start, 'splatch', () => { });
