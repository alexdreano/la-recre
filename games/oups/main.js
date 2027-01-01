import { lancer, tactile } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// Le pouce dose la marche : un petit geste, un petit pas. Le bouton lève le plateau tant qu'on le tient.
lancer(start, 'oups', ({ pad, jeu, button, stick }) => { const s = stick(pad), m = jeu.dbg.manche ?? {}; button(pad, 'b1', 'Lever', 'Space'); return on => { m.x = on ? s.x : 0; m.y = on ? s.y : 0; }; });
