import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust (commun/rendu/theatre.js) ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js dessine
await choisirMoteur({ jeu: 'ouste', betes: { renard: 'pirouette', ours: 'tarte', raton: 'mousse', lapin: 'tempo', chat: 'comete' }, attente: 'Un instant' });
const { start } = await import('./jeu.js');

// Tout se touche directement à l'écran : les gestes, les Ronchons, l'anneau. Aucun bouton à ajouter.
lancer(start, 'ouste', () => null);
