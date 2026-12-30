import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
await choisirMoteur({ jeu: 'vroum', tetes: ['renard', 'panda', 'lapin', 'grenouille', 'chat', 'ours', 'pingouin', 'koala'], lointains: { net: 34, vite: 60, fond: 420, flou: 2 } });
const { start } = await import('./jeu.js');

// Commandes tactiles : le pouce gauche tourne le volant (le kart accélère tout seul), le droit dérape et lance l'objet.
lancer(start, 'vroum', ({ pad, jeu, button, stick }) => {
  const s = stick(pad), D = jeu.dbg; button(pad, 'b1', 'Déraper', 'Space'); D.poche(button(pad, 'b3 vr-poche', '', 'KeyE'));
  return on => { D.tact.x = on ? s.x : 0; D.tact.frein = on && s.y > .75 && Math.abs(s.x) < .6; };
});
