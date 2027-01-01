import { lancer, tactile } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// Commandes tactiles : le pouce gauche tourne le volant (le kart accélère tout seul), le droit dérape et lance l'objet.
lancer(start, 'vroum', ({ pad, jeu, button, stick }) => {
  const s = stick(pad), D = jeu.dbg; button(pad, 'b1', 'Déraper', 'Space'); D.poche(button(pad, 'b3 vr-poche', '', 'KeyE'));
  return on => { D.tact.x = on ? s.x : 0; D.tact.frein = on && s.y > .75 && Math.abs(s.x) < .6; };
});
