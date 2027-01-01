import { lancer, touche, tactile } from './cadre.js';
import { PISTES, TOUCHES } from './pistes.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// Commande tactile : quatre zones, une par piste, sur toute la hauteur de l'écran.
lancer(start, 'tralala', ({ pad, jeu, press }) => {
  const Z = TOUCHES.map(([c], v) => { const z = document.createElement('div'); z.className = 'tr-zone'; z.style.setProperty('--c', PISTES[v]); press(z, () => touche(c), () => touche(c, 'keyup')); pad.append(z); return z; });
  let w = 0; return () => { const l = jeu.dbg.bords?.(); if (!l) return; const b = [0, ...l.map(x => x * 100), 100]; if (Math.abs(b[1] - w) < .05) return; w = b[1]; Z.forEach((z, v) => { z.style.left = b[v] + '%'; z.style.width = b[v + 1] - b[v] + '%'; }); };
});
