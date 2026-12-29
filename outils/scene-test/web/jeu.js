// Ajouté à la page de Paf par assembler.mjs. Avec ?duree=, un robot joue le vrai jeu au bord de mer, dans l'image d'origine (&leger=0), en JavaScript allégé ou en Rust (&moteur=rust), et chrono.js mesure : règles, gestes et image comptent des deux côtés. Sinon, dit seulement à la page quel moteur s'est ouvert.
import { mesurer, lancer, dire, duree } from './chrono.js';
const D = document.documentElement.dataset, Q = new URLSearchParams(location.search), RUST = Q.get('moteur') === 'rust', pret = async () => { for (let i = 0; !window.jeu || jeu.dbg.st === 'load' || !(jeu.dbg.sc || jeu.dbg.moteur); i++) { if (i > 900) throw new Error('le jeu ne se charge pas'); await new Promise(r => setTimeout(r, 100)); } };
if (Q.has('duree')) {
addEventListener('error', e => dire({ etat: 'erreur', texte: String(e.message) }));
lancer(async () => {
  dire({ etat: 'chargement' }); await pret(); const ouverture = Math.round(performance.now()), d = jeu.dbg; if (RUST && !d.moteur) throw new Error('Rust indisponible : ' + D.panne); d.vis.off = true; let avant = performance.now(); const temps = () => { const t = performance.now(), dt = Math.min(.04, (t - avant) / 1000); avant = t; return dt; };
  if (RUST) {
    const m = d.moteur; d.pick(1); d.arret(); const r = await mesurer({ duree, dessiner: () => { if (m.perdue) throw new Error('carte graphique perdue : ' + m.perdue); const dt = temps(); if (d.st !== 'play') d.pick(1); d.robot(); d.image(dt); m.dessiner(); }, finir: () => m.attendre() });
    return { ...r, ouverture, toile: [d.toile.width, d.toile.height], carte: await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }).then(a => [a.info.vendor, a.info.architecture, a.info.description].filter(Boolean).join(' '), () => '') }; // même demande que le moteur
  }
  const { sc } = d, gl = sc.R.getContext(), un = new Uint8Array(4); if (!sc.cuit && Q.get('leger') !== '0') throw new Error('le décor cuit n\'a pas servi'); d.pick(1); d.sim(0); // sim(0) arrête la boucle du jeu : c'est la mesure qui la conduit
  const r = await mesurer({ duree, dessiner: () => { const dt = temps(); if (d.st !== 'play') d.pick(1); else if (d.B?.hold === d.me || d.B?.last === 1) d.swing('drive'); d.frame(dt); sc.rendre(); }, finir: async () => { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, un); } }), x = gl.getExtension('WEBGL_debug_renderer_info'); return { ...r, ouverture, toile: [gl.canvas.width, gl.canvas.height], carte: String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) };
});
} else if (RUST) pret().then(() => parent.postMessage({ paf: 'moteur', rust: !!jeu.dbg.moteur, panne: D.panne || '' }, '*'), () => { });
