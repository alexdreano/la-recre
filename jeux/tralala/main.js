import { lancer, touche } from './cadre.js';
import { start } from './jeu.js';
import { PISTES, LARGE } from './scene.js';

// Commande tactile : quatre zones, une par piste, sur toute la hauteur de l'écran.
lancer(start, 'tralala', ({ pad, jeu, press }) => {
  const Z = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'].map((c, v) => { const z = document.createElement('div'); z.className = 'tr-zone'; z.style.setProperty('--c', PISTES[v]); press(z, () => touche(c), () => touche(c, 'keyup')); pad.append(z); return z; });
  let w = 0; return () => { const sc = jeu.dbg.sc; if (!sc) return; const b = [0, sc.ecranX(-LARGE) * 100, sc.ecranX(0) * 100, sc.ecranX(LARGE) * 100, 100]; if (Math.abs(b[1] - w) < .05) return; w = b[1]; Z.forEach((z, v) => { z.style.left = b[v] + '%'; z.style.width = b[v + 1] - b[v] + '%'; }); };
});
