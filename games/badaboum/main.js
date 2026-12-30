import { lancer, touche } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
await choisirMoteur({ jeu: 'badaboum', poussieres: { loin: 26 }, lointains: { net: 46, vite: 24, fond: 300, flou: 2.6 } });
const { start } = await import('./jeu.js');

// Commande tactile : toucher l'écran, n'importe où, lâche l'objet.
lancer(start, 'badaboum', ({ pad, press }) => { const z = document.createElement('div'); z.className = 't-full'; pad.append(z); press(z, () => touche('Space'), () => touche('Space', 'keyup')); });
