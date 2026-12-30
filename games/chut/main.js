import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
await choisirMoteur({ jeu: 'chut' });
const { start } = await import('./jeu.js');

// Au doigt : le joystick dose la vitesse (à peine poussé, le chat marche à pas de loup), un bouton pour bondir.
lancer(start, 'chut', ({ pad, jeu, stick, button }) => {
  const s = stick(pad); button(pad, 'b1', 'Bondir', 'Space');
  return on => { const m = jeu.dbg.manette; m.x = on ? s.x : 0; m.y = on ? s.y : 0; };
});
