import { lancer } from './cadre.js';
import { commandes } from './commandes.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
await choisirMoteur({ jeu: 'bim', tetes: ['renard', 'lapin', 'tamia', 'panda', 'raton', 'neige', 'koala', 'ours', 'roux', 'minou', 'souris', 'cochon'] });
const { start } = await import('./jeu.js');

lancer(start, 'bim', commandes);
