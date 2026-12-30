import { lancer } from './cadre.js';
import { avecSecours } from '../../commun/rendu/moteur.js';
import { voulu } from '../../commun/rendu/choix.js';

// Le jeu tourne dans le moteur Rust (rust/jeu.js) ; sans WebGPU, ou à la moindre erreur, le jeu en JavaScript prend le relais. ?moteur=js, ou le choix fait dans la liste des jeux, le demande
const js = () => import('./jeu.js'), { start } = voulu('rust') === 'js' ? await js() : await avecSecours(() => import('./rust/jeu.js'), js);

// Commande tactile : le doigt se pose n'importe où, le manche apparaît dessous.
lancer(start, 'zou', ({ pad, jeu, stick }) => { const s = stick(pad), m = jeu.dbg.manche; return on => { m.x = on ? s.x : 0; m.y = on ? s.y : 0; }; });
