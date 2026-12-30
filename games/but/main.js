import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
await choisirMoteur({ jeu: 'but' });
const { start } = await import('./jeu.js');

// Au doigt, tout se fait sur l'image : on trace son tir, on glisse ses gants. Aucun bouton à ajouter.
lancer(start, 'but', () => null);
