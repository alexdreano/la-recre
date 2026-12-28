// « Fonce » : l'image finale. Lointains adoucis, lumières qui rayonnent, couleurs étalonnées, bords qui filent à grande vitesse.
import { imageSimple } from '../../commun/rendu/image.js';

export const creerImage = (R, leger) => imageSimple(R, leger, {
  lisse: leger ? 2 : 4, paliers: (d, o) => [d + (o.net || 9), d + (o.loin || 60), d + 3.5 * (o.loin || 60)],
  // quand on va vite, les bords filent
  uni: { file: 0 }, plus: o => ({ file: o.file || 0 }), filer: 'if(file>.01){ vec2 e=(v-vec2(.5,.46))*vec2(min(rap,1.5),1.); float k=smoothstep(.36,.95,length(e))*file; if(k>.01){ vec3 z=c; for(int i=1;i<6;i++) z+=texture2D(tC,v-(v-vec2(.5,.46))*k*.022*float(i)).rgb; c=z/6.; } }',
});
