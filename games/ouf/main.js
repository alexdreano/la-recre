import { lancer, E } from './cadre.js';
import { start } from './jeu.js';

// Le doigt glisse n'importe où : l'échelle, le jet ou la toile suivent son mouvement, sans être cachés dessous.
lancer(start, 'ouf', ({ pad, jeu, press }) => { const z = E('t-full'), d = jeu.dbg.doigt; pad.append(z); let id = null; press(z, e => { id = e.pointerId; d.prend(e.clientX, e.clientY); }, e => { if (e.pointerId === id) id = null; }, e => { if (e.pointerId === id) d.glisse(e.clientX, e.clientY); }); });
