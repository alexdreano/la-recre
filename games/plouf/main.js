import { lancer } from './cadre.js';
import { lire, ecrire } from './son.js';
import { avecSecours } from '../../commun/rendu/moteur.js';

// Le jeu tourne dans le moteur Rust (rust/jeu.js) ; sans WebGPU, ou à la moindre erreur, le jeu en JavaScript prend le relais. ?moteur=js le demande
const js = () => import('./jeu.js'), { start } = /[?&]moteur=js/.test(location.search) ? await js() : await avecSecours(() => import('./rust/jeu.js'), js);

// Commande tactile : la grenouille suit le doigt, où qu'il soit posé.
// le record d'avant le changement de nom est conservé
if (lire('grenouille:record') && !lire('plouf:record')) ecrire('plouf:record', lire('grenouille:record'));
lancer(start, 'plouf', ({ pad, jeu, press, button }) => {
  const z = document.createElement('div'), D = jeu.dbg; z.className = 't-full'; pad.append(z); let x0 = 0, g0 = 0;
  let doigt = null;
  press(z, e => { if (doigt !== null) return; doigt = e.pointerId; x0 = e.clientX; g0 = D.G.x; D.G.cible = g0; }, e => { if (e.pointerId !== doigt) return; doigt = null; D.G.cible = null; }, e => { if (e.pointerId !== doigt) return; let c = g0 + (e.clientX - x0) / innerWidth * 18; if (Math.abs(c) > 4.6) { c = Math.sign(c) * 4.6; g0 = c; x0 = e.clientX; } D.G.cible = c; });
  button(pad, 'b1', 'Langue', 'Space');
});
