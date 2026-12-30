import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// La page games/ouste-rust/, ou ?moteur=rust : les mêmes règles, dessinées par le moteur Rust (commun/rendu/theatre.js). Sans WebGPU, ou à la moindre erreur, Three.js dessine
await choisirMoteur({ jeu: 'ouste', betes: { renard: 'pirouette', ours: 'tarte', raton: 'mousse', lapin: 'tempo', chat: 'comete' }, attente: 'Un instant' });
const { start } = await import('./jeu.js');

// Tout se touche directement à l'écran : les gestes, les Ronchons, l'anneau. Aucun bouton à ajouter.
lancer(start, 'ouste', () => null);
