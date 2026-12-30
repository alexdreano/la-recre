import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
await choisirMoteur({ jeu: 'splatch' });
const { start } = await import('./jeu.js');

// Rien à poser sur l'écran : le doigt et la souris visent directement le monde (voir « Viser » dans jeu.js).
lancer(start, 'splatch', () => { });
