import { lancer, tactile } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// Commandes tactiles : renvoie une fonction appelée à chaque image (true : partie en cours).
// Le doigt déplace le tofu, à la même vitesse maximale que le clavier.
lancer(start, 'tofu', ({ pad, jeu, press, follow }) => {
  const z = document.createElement('div'), D = jeu.dbg, etat = {}; z.className = 't-full'; pad.append(z); let cible = null, x0 = 0, g0 = 0;
  press(z, e => { x0 = e.clientX; g0 = D.G.x; cible = g0; }, () => { cible = null; }, e => { cible = g0 + (e.clientX - x0) / innerWidth * 17; if (Math.abs(cible) > 5.5) { cible = Math.sign(cible) * 5.5; g0 = cible; x0 = e.clientX; } });
  return on => { const G = D.G, d = on && cible !== null ? cible - (G.x + G.v / 11) : 0; follow(etat, Math.abs(d) < .12 ? '' : d < 0 ? 'L' : 'R'); };
});
