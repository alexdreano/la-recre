import { lancer, E } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
await choisirMoteur({ jeu: 'ouf', tetes: ['minou', 'chat', 'creme', 'dalmatien', 'ours', 'lapin', 'cochon', 'panda', 'renard', 'pingouin', 'raton', 'lion', 'souris', 'koala'] });
const { start } = await import('./jeu.js');

// Le doigt glisse n'importe où : l'échelle, le jet ou la toile suivent son mouvement, sans être cachés dessous.
lancer(start, 'ouf', ({ pad, jeu, press }) => { const z = E('t-full'), d = jeu.dbg.doigt; pad.append(z); let id = null; press(z, e => { id = e.pointerId; d.prend(e.clientX, e.clientY); }, e => { if (e.pointerId === id) id = null; }, e => { if (e.pointerId === id) d.glisse(e.clientX, e.clientY); }); });
