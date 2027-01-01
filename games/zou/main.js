import { lancer } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./rust/jeu.js'));

// Commande tactile : le doigt se pose n'importe où, le manche apparaît dessous.
lancer(start, 'zou', ({ pad, jeu, stick }) => { const s = stick(pad), m = jeu.dbg.manche; return on => { m.x = on ? s.x : 0; m.y = on ? s.y : 0; }; });
