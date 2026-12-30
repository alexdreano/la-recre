import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
await choisirMoteur({ jeu: 'miam', tetes: ['minou', 'ours', 'lapin', 'cochon', 'panda', 'renard', 'pingouin', 'raton', 'lion', 'koala'], lointains: { net: 15, vite: 14, fond: 60, flou: 2.6 } });
const { start } = await import('./jeu.js');

// Tous les gestes se font directement sur le plat, à la souris comme au doigt (voir jeu.js) : aucun bouton à ajouter.
lancer(start, 'miam', () => { });
