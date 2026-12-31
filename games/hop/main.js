import { lancer, tactile } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// Commandes tactiles : le pouce gauche court, tout le côté droit de l'écran saute.
lancer(start, 'hop', ({ pad, press, button, stick, follow }) => {
  const s = stick(pad), etat = {}, z = document.createElement('div'); z.className = 'h-saut'; pad.append(z);
  const env = t => dispatchEvent(new KeyboardEvent(t, { code: 'Space', key: '', cancelable: true })), b = button(pad, 'b1', 'Saut', 'Space'); b.style.pointerEvents = 'none';
  press(z, () => { b.classList.add('in'); env('keydown'); }, () => { b.classList.remove('in'); env('keyup'); });
  return on => { if (!on) { for (const k in etat) etat[k] = false; return; } follow(etat, (s.x < -.2 ? 'L' : s.x > .2 ? 'R' : '') + (s.y > .82 && Math.abs(s.x) < .5 ? 'D' : '')); };
});
