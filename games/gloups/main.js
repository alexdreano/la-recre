import { lancer, touche, tactile } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// Commande tactile : on glisse le doigt n'importe où. Un même glissement peut enchaîner plusieurs virages.
const SEUIL = 20;
lancer(start, 'gloups', ({ pad, press }) => {
  const z = document.createElement('div'); z.className = 't-full'; pad.append(z); let id = null, x = 0, y = 0;
  const va = c => { touche(c); touche(c, 'keyup'); };
  press(z, e => { id = e.pointerId; x = e.clientX; y = e.clientY; }, e => { if (e.pointerId === id) id = null; }, e => {
    if (e.pointerId !== id) return; const dx = e.clientX - x, dy = e.clientY - y, a = Math.abs(dx), b = Math.abs(dy);
    if (Math.max(a, b) < SEUIL || Math.max(a, b) < 1.25 * Math.min(a, b)) return; // trop court ou trop en biais : on attend la suite du geste
    va(a > b ? dx > 0 ? 'ArrowRight' : 'ArrowLeft' : dy > 0 ? 'ArrowDown' : 'ArrowUp'); x = e.clientX; y = e.clientY;
  });
});
