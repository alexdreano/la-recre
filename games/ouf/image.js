// « Ouf » : l'image finale. Le secours reste net, les lointains s'adoucissent, les lumières rayonnent.
import { imageSimple, BAS } from '../../commun/rendu/image.js';

export const creerImage = (R, leger) => imageSimple(R, leger, { ...BAS, vider: true, lisse: leger ? 2 : 4, paliers: (d, o) => [d + (o.net || 9), d + (o.loin || 40), d + (o.fond || 150)] });
