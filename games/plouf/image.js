// « Plouf » : l'image finale. Lointains adoucis, lumières qui rayonnent, couleurs étalonnées.
import { imageSimple } from '../../commun/rendu/image.js';

export const creerImage = (R, leger) => imageSimple(R, leger, { vider: true, paliers: (d, o) => [d + (o.net || 9), d + (o.mi || 34), d + 190] });
