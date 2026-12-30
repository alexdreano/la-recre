import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
await choisirMoteur({ jeu: 'scritch' });
const { start } = await import('./jeu.js');

// Au doigt, on touche directement la table : pas de boutons de commande.
lancer(start, 'scritch', ({ pad }) => { pad.style.display = 'none'; return () => { }; });
