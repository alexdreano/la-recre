// Même cadre, mêmes boutons et même record que games/paf : seuls le dessin et les règles viennent d'Unity.
import { lancer } from '../paf/cadre.js';
import { annoncer } from '../paf/version.js';
import { start } from './jeu.js';

annoncer();

lancer(start, 'padel', ({ pad, button, stick, dirs, follow }) => {
  const s = stick(pad), etat = {}; button(pad, 'b1', 'Frapper', 'Space'); button(pad, 'b2', 'Lob', 'KeyF');
  return on => follow(etat, on ? dirs(s, .25) : '');
});
