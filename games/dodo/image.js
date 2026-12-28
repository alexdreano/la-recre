// « Dodo » : l'image finale. Lointains adoucis, lumières qui rayonnent, couleurs étalonnées.
import { imageSimple } from '../../commun/rendu/image.js';

export const creerImage = (R, leger) => imageSimple(R, leger, {
  // la chambre est petite : tout se joue entre le premier et le deuxième palier
  loin: 'float loin(vec2 u){ float d=dist(u); return .6*smoothstep(net.x,net.y,d)+.4*smoothstep(net.y,net.z,d); }',
  paliers: (d, o) => [d + (o.net || 9), d + (o.moyen || 34), d + (o.loin || 190)],
  // la nuit : tout bleuit, les lumières restent
  uni: { nuit: 0 }, plus: o => ({ nuit: o.nuit || 0 }), teinter: '{ float l=dot(c,vec3(.25,.6,.15)); vec3 n=mix(c*vec3(.5,.56,.82),l*vec3(.42,.56,1.05),.42); c=mix(c,mix(n,c,smoothstep(.75,1.3,l)),nuit); }',
});
