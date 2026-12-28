// Les outils dessinent tout seuls, un trait après l'autre : à l'accueil, et pour les œuvres de la galerie.
import { COULEURS } from './outils.js';
const COUL = COULEURS.map(c => c[1]);
// etat.sec : chaque couche a eu le temps de sécher, les couleurs restent franches
export function creerDemo({ traits, encre, main, prendre, teinter, tampon }, oeuvre, duree = 0) {
  let l = [], i = 0, j = 0, a = 0, t = 0, attente = .9, actif = true, dernier = '', vite = 1.7;
  const long = q => q.p.reduce((s, p, k) => k ? s + Math.hypot(p[0] - q.p[k - 1][0], p[1] - q.p[k - 1][1]) : 0, 0);
  const d = {
    geste: null, get fini() { return i >= l.length; }, get part() { return l.length ? i / l.length : 0; },
    relancer() { l = oeuvre(encre.L, encre.h); if (duree) vite = Math.max(1.7, l.reduce((s, q) => s + long(q) / q.v, 0) / Math.max(3, duree - l.length * .026 - l.filter((q, k) => k && q.o + q.c !== l[k - 1].o + l[k - 1].c).length * .1)); i = j = 0; a = 0; attente = .5; actif = true; traits.etat.sec = true; d.geste = null; dernier = ''; }, // vite : pour tenir dans la durée voulue
    vivre(dt) {
      if (!actif || i >= l.length) { d.geste = null; return; } if ((attente -= dt) > 0) return; const q = l[i]; let g = traits.gestes.get('demo');
      if (!g) {
        if (dernier !== q.o + q.c) { dernier = q.o + q.c; main.coul = q.c; if (main.outil !== q.o) prendre(q.o, true); traits.etat.propre.pinceau = traits.etat.propre.aquarelle = false; teinter(); attente = duree ? .07 : .16; d.geste = { x: q.p[0][0], y: q.p[0][1] }; return; }
        main.taille = q.t; if (q.m !== undefined) traits.etat.motif = q.m; g = traits.debut('demo', q.o, COUL[q.c], q.t, ...q.p[0]); if (!g) return; d.geste = g; j = 0; a = 0; t = performance.now(); if (q.p.length === 1) { attente = .14; traits.fin('demo'); i++; tampon?.(); return; }
      }
      let r = q.v * vite * dt; const pas = .09;
      while (r > 0 && j < q.p.length - 1) { const A = q.p[j], B = q.p[j + 1], D = Math.hypot(B[0] - A[0], B[1] - A[1]), s = Math.min(pas, r, D - a); a += s; r -= Math.max(s, 1e-4); t += s / q.v * 1000; if (D > 1e-6) traits.bouge(g, A[0] + (B[0] - A[0]) * a / D, A[1] + (B[1] - A[1]) * a / D, t); if (a >= D - 1e-5) { a = 0; j++; } }
      if (j >= q.p.length - 1) { traits.fin('demo'); i++; attente = duree ? 0 : .05; const n = l[i]; d.geste = n ? { x: n.p[0][0], y: n.p[0][1] } : null; }
    },
    arreter() { actif = false; traits.etat.sec = false; traits.fin('demo'); d.geste = null; }, tout() { for (let k = 0; k < 9000 && i < l.length; k++) { d.vivre(1 / 60); traits.vivre(1 / 60); encre.vivre(1 / 60); } },
  };
  d.relancer(); return d;
}
