import { lancer } from './cadre.js';
import { start } from './jeu.js';

// Le pouce dose la marche : un petit geste, un petit pas. Le bouton lève le plateau tant qu'on le tient.
lancer(start, 'oups', ({ pad, jeu, button, stick }) => { const s = stick(pad), m = jeu.dbg.manche; button(pad, 'b1', 'Lever', 'Space'); return on => { m.x = on ? s.x : 0; m.y = on ? s.y : 0; }; });
