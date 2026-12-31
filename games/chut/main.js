import { lancer, tactile } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// Au doigt : le joystick dose la vitesse (à peine poussé, le chat marche à pas de loup), un bouton pour bondir.
lancer(start, 'chut', ({ pad, jeu, stick, button }) => {
  const s = stick(pad); button(pad, 'b1', 'Bondir', 'Space');
  return on => { const m = jeu.dbg.manette; m.x = on ? s.x : 0; m.y = on ? s.y : 0; };
});
