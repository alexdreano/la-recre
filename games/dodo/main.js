import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
await choisirMoteur({ jeu: 'dodo' });
const { start } = await import('./jeu.js');

// Au doigt, on soigne et on caresse directement les bébés : aucune commande à ajouter à l'écran.
lancer(start, 'dodo', () => null);
