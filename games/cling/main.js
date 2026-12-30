import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
await choisirMoteur({ jeu: 'cling', tetes: ['tamia', 'souris', 'ecureuil', 'lapin', 'raton'], poussieres: { loin: 27 } });
const { start } = await import('./jeu.js');

// Tout se fait directement sur le panneau, au doigt comme à la souris : aucun bouton de direction à ajouter.
lancer(start, 'cling', () => null);
