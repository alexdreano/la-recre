import { lancer, tactile } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// Rien à poser sur l'écran : le doigt et la souris visent directement le monde (voir « Viser » dans jeu.js).
lancer(start, 'splatch', () => { });
