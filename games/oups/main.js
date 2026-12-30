import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
await choisirMoteur({ jeu: 'oups', tetes: ['pingouin', 'raton', 'renard', 'minou', 'panda', 'koala', 'ours', 'lapin', 'cochon', 'lion'] });
const { start } = await import('./jeu.js');

// Le pouce dose la marche : un petit geste, un petit pas. Le bouton lève le plateau tant qu'on le tient.
lancer(start, 'oups', ({ pad, jeu, button, stick }) => { const s = stick(pad), m = jeu.dbg.manche; button(pad, 'b1', 'Lever', 'Space'); return on => { m.x = on ? s.x : 0; m.y = on ? s.y : 0; }; });
