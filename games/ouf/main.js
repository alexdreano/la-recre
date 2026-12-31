import { lancer, tactile, E } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// Le doigt glisse n'importe où : l'échelle, le jet ou la toile suivent son mouvement, sans être cachés dessous.
lancer(start, 'ouf', ({ pad, jeu, press }) => { const z = E('t-full'), d = jeu.dbg.doigt; if (!d) return; pad.append(z); let id = null; press(z, e => { id = e.pointerId; d.prend(e.clientX, e.clientY); }, e => { if (e.pointerId === id) id = null; }, e => { if (e.pointerId === id) d.glisse(e.clientX, e.clientY); }); });
