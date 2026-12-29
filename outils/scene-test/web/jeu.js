// Ajouté à la page de Paf par assembler.mjs : un robot joue le vrai jeu allégé, au bord de mer, et chrono.js mesure.
import { mesurer, lancer, dire, duree } from './chrono.js';
if (new URLSearchParams(location.search).has('duree')) {
addEventListener('error', e => dire({ etat: 'erreur', texte: String(e.message) }));
lancer(async () => {
  dire({ etat: 'chargement' }); for (let i = 0; !window.jeu || jeu.dbg.st === 'load' || !jeu.dbg.sc; i++) { if (i > 900) throw new Error('le jeu ne se charge pas'); await new Promise(r => setTimeout(r, 100)); }
  const ouverture = Math.round(performance.now()), d = jeu.dbg, { sc } = d, gl = sc.R.getContext(), un = new Uint8Array(4); if (!sc.cuit) throw new Error('le décor cuit n\'a pas servi'); d.vis.off = true; d.pick(1); d.sim(0); let avant = performance.now(); // sim(0) arrête la boucle du jeu : c'est la mesure qui la conduit
  const dessiner = () => { const t = performance.now(), dt = Math.min(.04, (t - avant) / 1000); avant = t; if (d.st !== 'play') d.pick(1); else if (d.B?.hold === d.me || d.B?.last === 1) d.swing('drive'); d.frame(dt); sc.rendre(); };
  const r = await mesurer({ duree, dessiner, finir: async () => { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, un); } }); const x = gl.getExtension('WEBGL_debug_renderer_info'); return { ...r, ouverture, toile: [gl.canvas.width, gl.canvas.height], carte: String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) };
});
}
