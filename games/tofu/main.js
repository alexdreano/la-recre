import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
await choisirMoteur({ jeu: 'tofu' });
const { start } = await import('./jeu.js');

// Commandes tactiles : renvoie une fonction appelée à chaque image (true : partie en cours).
// Le doigt déplace le tofu, à la même vitesse maximale que le clavier.
lancer(start, 'tofu', ({ pad, jeu, press, follow }) => {
  const z = document.createElement('div'), D = jeu.dbg, etat = {}; z.className = 't-full'; pad.append(z); let cible = null, x0 = 0, g0 = 0;
  press(z, e => { x0 = e.clientX; g0 = D.G.x; cible = g0; }, () => { cible = null; }, e => { cible = g0 + (e.clientX - x0) / innerWidth * 17; if (Math.abs(cible) > 5.5) { cible = Math.sign(cible) * 5.5; g0 = cible; x0 = e.clientX; } });
  return on => { const G = D.G, d = on && cible !== null ? cible - (G.x + G.v / 11) : 0; follow(etat, Math.abs(d) < .12 ? '' : d < 0 ? 'L' : 'R'); };
});
