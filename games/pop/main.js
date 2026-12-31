import { lancer, tactile } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// Commande tactile : on glisse le doigt n'importe où pour viser, on lâche pour lancer.
lancer(start, 'pop', ({ pad, jeu, press, button }) => {
  const z = document.createElement('div'), D = jeu.dbg.doigt; z.className = 't-full'; pad.append(z); let id = null; if (!D) return;
  press(z, e => { if (id !== null) return; id = e.pointerId; D.debut(e); }, e => { if (e.pointerId !== id) return; id = null; D.fin(e); }, e => e.pointerId === id && D.bouge(e));
  button(pad, 'b1', 'Changer', 'ArrowDown');
});
