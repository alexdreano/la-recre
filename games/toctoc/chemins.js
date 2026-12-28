// « Toc Toc » : où l'on peut marcher. Chaque case est découpée en neuf ; on cherche le plus court chemin, en préférant les allées. Sans affichage.
import { N, COTES, niv } from './regles.js';
export const G = N * 3, PAS = 2 / 3, haut = h => h ? .55 + (h - 1) * .95 : 0, BASE = c => c.h ? haut(c.h) + (c.s ? .02 : 0) : haut(1);
export const lieu = n => [(n % G + .5) * PAS - N, ((n / G | 0) + .5) * PAS - N], noeud = (x, z) => { const a = Math.floor((x + N) / PAS), b = Math.floor((z + N) / PAS); return a < 0 || b < 0 || a >= G || b >= G ? -1 : b * G + a; }, caseN = n => ((n / G | 0) / 3 | 0) * N + (n % G / 3 | 0);
const PLEIN = ['maison', 'moulin', 'phare', 'kiosque', 'puits', 'trampoline', 'ballon', 'banc', 'bateau', 'toboggan'], COEUR = ['arbre', 'sapin', 'fruitier', 'champignon', 'feu', 'ruche', 'lanterne'], COUT = { chemin: .55, fleurs: 1.5, potager: 2.2, barriere: 3 };

export function creerChemins() {
  const y = new Float32Array(G * G), ok = new Uint8Array(G * G), cout = new Float32Array(G * G), g = new Float32Array(G * G), de = new Int32Array(G * G), vu = new Uint32Array(G * G), clos = new Uint32Array(G * G); let I = null, tour = 0; const tas = [], cle = [];
  const pousse = (n, f) => { let i = tas.length; tas.push(n); cle.push(f); while (i) { const p = (i - 1) >> 1; if (cle[p] <= f) break; tas[i] = tas[p]; cle[i] = cle[p]; i = p; } tas[i] = n; cle[i] = f; };
  const tire = () => { const r = tas[0], n = tas.pop(), f = cle.pop(), L = tas.length; if (L) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= L) break; if (c + 1 < L && cle[c + 1] < cle[c]) c++; if (cle[c] >= f) break; tas[i] = tas[c]; cle[i] = cle[c]; i = c; } tas[i] = n; cle[i] = f; } return r; };
  const api = {
    lire(ile) { // relit toute l'île
      I = ile; for (let i = 0; i < N * N; i++) { const c = I.c[i], cx = i % N, cz = i / N | 0, mer = (a, b) => { const v = I.ou(cx + a, cz + b); return !v || !v.h; }; for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) { const n = (cz * 3 + b) * G + cx * 3 + a, coin = a !== 1 && b !== 1, mil = a === 1 && b === 1; y[n] = BASE(c); let o = c.h && !c.s && !PLEIN.includes(c.k) || c.k === 'chemin'; if (COEUR.includes(c.k) && mil) o = false; if (c.k === 'balancoire' && b === 1) o = false; if (o && coin && c.h && !c.s && mer(a - 1, 0) && mer(0, b - 1)) o = false; if (o && I.mouille(i) && coin) { const d1 = COTES.findIndex(d => d[0] === a - 1), d2 = COTES.findIndex(d => d[1] === b - 1); if (!I.relie(i, d1) && !I.relie(i, d2)) o = false; } ok[n] = o ? 1 : 0; cout[n] = COUT[c.k] || 1; } }
    },
    libre: n => n >= 0 && !!ok[n], y: n => y[n], lieu, noeud,
    // le nœud libre le plus proche d'un point ; filtre : choix des nœuds permis
    pres(x, z, rayon = 3, filtre) { let m = -1, best = rayon * rayon; const a = Math.floor((x + N) / PAS), b = Math.floor((z + N) / PAS), r = Math.ceil(rayon / PAS); for (let j = Math.max(0, b - r); j <= Math.min(G - 1, b + r); j++) for (let i = Math.max(0, a - r); i <= Math.min(G - 1, a + r); i++) { const n = j * G + i; if (!ok[n] || filtre && !filtre(n)) continue; const p = lieu(n), d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < best) { best = d; m = n; } } return m; },
    // chemin de a vers b, ou null
    trouver(a, b) {
      if (a < 0 || b < 0 || !ok[a] || !ok[b]) return null; if (a === b) return [b]; tour++; tas.length = cle.length = 0; const bx = b % G, bz = b / G | 0, h = n => (Math.abs(n % G - bx) + Math.abs((n / G | 0) - bz)) * .4; g[a] = 0; de[a] = -1; vu[a] = tour; pousse(a, h(a));
      while (tas.length) { const n = tire(); if (clos[n] === tour) continue; clos[n] = tour; if (n === b) { const L = []; for (let k = b; k >= 0; k = de[k]) L.push(k); return L.reverse(); } const nx = n % G, nz = n / G | 0;
        for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dz) continue; const x = nx + dx, z = nz + dz; if (x < 0 || z < 0 || x >= G || z >= G) continue; const m = z * G + x; if (!ok[m] || clos[m] === tour) continue; const dh = Math.abs(y[m] - y[n]); if (dh > 1.05) continue; if (dx && dz && (!ok[nz * G + x] || !ok[z * G + nx] || dh > .05)) continue; const c = g[n] + (dx && dz ? 1.414 : 1) * (cout[m] + cout[n]) / 2 + (dh > .1 ? cout[m] < .6 && cout[n] < .6 ? .3 : 2.5 : 0); if (vu[m] !== tour || c < g[m] - 1e-6) { vu[m] = tour; g[m] = c; de[m] = n; pousse(m, c + h(m)); } } }
      return null;
    },
  }; return api;
}
export { niv };
