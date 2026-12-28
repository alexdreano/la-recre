// « Ding » : l'image finale. La table reste nette, le jardin autour s'adoucit, les lumières rayonnent.
import { imageSimple, BAS } from '../../commun/rendu/image.js';

export const creerImage = (R, leger) => imageSimple(R, leger, { ...BAS, vider: true, lisse: leger ? 2 : 4, paliers: (d, o) => [d + (o.net || 9), d + 40, d + 150] });
