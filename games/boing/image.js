// « Boing » : l'image finale. Lointains adoucis, lumières qui rayonnent, couleurs étalonnées.
import { imageSimple } from '../../commun/rendu/image.js';

export const creerImage = (R, leger) => imageSimple(R, leger, { paliers: (d, o) => [d + (o.net || 7), d + 24, d + 90] });
