// « Ouste » : l'image finale. Lointains adoucis, lumières qui rayonnent, couleurs étalonnées. Une ou deux vues : à deux sur un téléphone debout, celle du haut est retournée.
import { creerChaine } from '../../commun/rendu/image.js';

export function creerImage(R, leger) {
  if (R.rust) return R.rust.image(R);
  const I = creerChaine(R, leger, { uni: { duo: 1 }, cadrer: 'w*=duo;' }), { A } = I;
  return {
    taille: I.taille, destroy: I.destroy,
    // d : distance où commence le flou ; o : réglages du décor
    // vues : [{ cam, y, h }], y et h en part de la hauteur, depuis le bas ; toutes les caméras ont les mêmes plans proche et lointain
    rendre(S, vues, d, o = {}) {
      const { W, H } = I; for (const q of vues) { const y = Math.round(q.y * H), h = Math.round(q.h * H); A.viewport.set(0, y, W, h); A.scissor.set(0, y, W, h); A.scissorTest = true; q.avant?.(); R.setRenderTarget(A); R.render(S, q.cam); R.shadowMap.needsUpdate = false; } A.scissorTest = false; A.viewport.set(0, 0, W, H);
      I.finir(vues[0].cam, [d, d + (o.vite || 30), d + (o.fond || 170)], o, { duo: vues.length > 1 ? .7 : 1 });
    },
  };
}
