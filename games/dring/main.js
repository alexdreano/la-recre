import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
await choisirMoteur({ jeu: 'dring', tetes: ['minou', 'ours', 'lapin', 'cochon', 'panda', 'renard', 'pingouin', 'raton', 'lion', 'koala', 'souris', 'loutre'] });
const { start } = await import('./jeu.js');

// Un seul geste : le doigt se pose n'importe où, l'épicier part de ce côté.
lancer(start, 'dring', ({ pad, jeu, stick }) => { const s = stick(pad), m = jeu.dbg.manche; return on => { m.x = on ? s.x : 0; m.y = on ? s.y : 0; }; });
