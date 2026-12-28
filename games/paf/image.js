// « Paf » : l'image finale. Lointains adoucis, lumières qui rayonnent, couleurs étalonnées.
import { imageSimple } from '../../commun/rendu/image.js';

export const creerImage = (R, leger) => imageSimple(R, leger, { paliers: (d, o) => [d, d + (o.vite || 30), d + (o.fond || 170)] });
