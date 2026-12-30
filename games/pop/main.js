import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
await choisirMoteur({ jeu: 'pop' });
const { start } = await import('./jeu.js');

// Commande tactile : on glisse le doigt n'importe où pour viser, on lâche pour lancer.
lancer(start, 'pop', ({ pad, jeu, press, button }) => {
  const z = document.createElement('div'), D = jeu.dbg.doigt; z.className = 't-full'; pad.append(z); let id = null;
  press(z, e => { if (id !== null) return; id = e.pointerId; D.debut(e); }, e => { if (e.pointerId !== id) return; id = null; D.fin(e); }, e => e.pointerId === id && D.bouge(e));
  button(pad, 'b1', 'Changer', 'ArrowDown');
});
