import { lancer } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./rust/jeu.js'));

// Commandes tactiles : renvoie une fonction appelée à chaque image (true : partie en cours).
lancer(start, 'padel', ({ pad, button, stick, dirs, follow }) => {
  const s = stick(pad), etat = {}; button(pad, 'b1', 'Frapper', 'Space'); button(pad, 'b2', 'Lob', 'KeyF');
  return on => follow(etat, on ? dirs(s, .25) : '');
});
