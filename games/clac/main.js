import { lancer } from './cadre.js';
import { start } from './jeu.js';

// tout se joue du doigt sur les cartes et sur la table : pas de bouton de plus
lancer(start, 'clac', () => null);
