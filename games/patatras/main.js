import { lancer } from './cadre.js';
import { avecSecours } from '../../commun/rendu/moteur.js';
import { voulu } from '../../commun/rendu/choix.js';

// Le jeu tourne dans le moteur Rust (rust/jeu.js) ; sans WebGPU, ou à la moindre erreur, le jeu en JavaScript prend le relais. ?moteur=js, ou le choix fait dans la liste des jeux, le demande
const js = () => import('./jeu.js'), { start } = voulu('rust') === 'js' ? await js() : await avecSecours(() => import('./rust/jeu.js'), js);

// Commandes tactiles : renvoie une fonction appelée à chaque image (true : partie en cours).
lancer(start, 'skate', ({ pad, jeu, button, stick, dirs, follow }) => {
  const s = stick(pad), etat = {}; let acc = 0;
  button(pad, 'b1', 'Sauter', 'Space'); button(pad, 'b2', 'Flip', 'KeyF'); button(pad, 'b3', 'Grab', 'KeyG');
  return on => {
    if (!on || !s.on) return follow(etat, ''); if (jeu.dbg.P.m === 'air') return follow(etat, dirs(s, .4));
    // au sol, on dose le virage : la touche est tenue une partie du temps, selon l'inclinaison du pouce
    acc += Math.min(1, Math.max(0, (Math.abs(s.x) - .16) / .7)); const vire = acc >= 1; if (vire) acc -= 1;
    follow(etat, (s.y > .72 ? 'D' : 'U') + (vire ? s.x < 0 ? 'L' : 'R' : ''));
  };
});
