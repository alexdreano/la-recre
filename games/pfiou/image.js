// « Pfiou » : l'image finale. Net au milieu et doux devant comme derrière (la clairière ressemble à une miniature), lumières qui rayonnent, couleurs étalonnées.
import { imageSimple, LOIN_ET_PRES } from '../../commun/rendu/image.js';

export const creerImage = (R, leger) => R.rust ? R.rust.image(R) : imageSimple(R, leger, { loin: LOIN_ET_PRES, paliers: (d, o) => [d + (o.net ?? 9), d + (o.net ?? 9) + 16, d + 70, d - (o.pres ?? 10)] });
