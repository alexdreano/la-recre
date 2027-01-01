import { lancer, tactile } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// tout se joue du doigt sur les cartes et sur la table : pas de bouton de plus
lancer(start, 'clac', () => null);
