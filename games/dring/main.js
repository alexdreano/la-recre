import { lancer } from './cadre.js';
import { start } from './jeu.js';

// Un seul geste : le doigt se pose n'importe où, l'épicier part de ce côté.
lancer(start, 'dring', ({ pad, jeu, stick }) => { const s = stick(pad), m = jeu.dbg.manche; return on => { m.x = on ? s.x : 0; m.y = on ? s.y : 0; }; });
