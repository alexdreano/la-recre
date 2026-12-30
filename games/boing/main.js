import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
await choisirMoteur({ jeu: 'boing' });
const { start } = await import('./jeu.js');

// Au doigt, tout se fait sur l'image : on tire en arrière et on lâche. Aucun bouton à ajouter.
lancer(start, 'boing', () => null);
