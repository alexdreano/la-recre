// « Psst » : l'image finale. Lointains adoucis, lumières qui rayonnent, couleurs étalonnées.
import { imageSimple } from '../../commun/rendu/image.js';

export const creerImage = (R, leger) => imageSimple(R, leger, {
  // le grenier est petit : tout se joue entre le premier et le deuxième palier
  loin: 'float loin(vec2 u){ float d=dist(u); return .6*smoothstep(net.x,net.y,d)+.4*smoothstep(net.y,net.z,d); }',
  paliers: (d, o) => [d + (o.net || 9), d + (o.moyen || 34), d + (o.loin || 190)],
});
