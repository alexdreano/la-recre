// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
import { choisirMoteur } from '../../../commun/rendu/version.js';
await choisirMoteur({ jeu: 'froufrou' });
await import('./game.js');
