// « Cling » : l'image finale. Lointains adoucis, lumières qui rayonnent, couleurs étalonnées.
import { imageSimple } from '../../commun/rendu/image.js';

export const creerImage = (R, leger) => imageSimple(R, leger, { lisse: leger ? 2 : 4, paliers: (d, o) => [d + (o.net || 9), d + (o.fin || 34), d + 190] });
