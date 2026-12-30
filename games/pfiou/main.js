import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust (commun/rendu/theatre.js) ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js dessine
await choisirMoteur({ jeu: 'pfiou', tetes: ['souris', 'lapin', 'ecureuil', 'herisson', 'renard', 'chat', 'raton', 'hibou', 'ours', 'loutre', 'roux'], betes: {}, attente: 'Pfiou' });
const { start } = await import('./jeu.js');

// Au doigt, on touche la case où aller ou on glisse dans une direction : aucun bouton de direction à ajouter.
lancer(start, 'pfiou', () => null);
