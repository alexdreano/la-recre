// « Toc Toc » : les villages montrés à l'accueil, un par île. Chaque mot est une case : objet, taille, couleur (m31 : maison de 3 étages, couleur 1).
import { Ile, N, ELEMENTS } from './regles.js';
const MOTS = { m: 'maison', c: 'chemin', b: 'barriere', l: 'lanterne', a: 'arbre', s: 'sapin', o: 'fruitier', f: 'fleurs', p: 'potager', h: 'champignon', w: 'balancoire', t: 'toboggan', r: 'trampoline', q: 'banc', u: 'feu', k: 'kiosque', v: 'moulin', y: 'phare', z: 'puits', e: 'ruche', g: 'ballon', x: 'bateau' };
const V = {
  pre: { sol: ['............', '...222##....', '..23322##...', '..223321###.', '.1122211111.', '.11111111111', '.11111111111', '.1~~1111111.', '.1~~~111111.', '..11~1111...', '...11111....', '............'], h: `
. . . . . . . . . . . .
. . . s2 v10 s1 . a2 . . . .
. . s3 . . . f1 a1 q14 . . .
. . a1 f13 . c c c c f10 y10 .
. s2 e14 m13 m25 c l m22 m20 . f12 .
. a3 . . c c c m31 m30 c w13 .
. f15 l c c f12 c . c c a2 .
. . . . c p p b1 m14 r11 . .
x14 h10 . . . p p b1 m24 a1 f13 .
. . o2 a1 . c c c c o2 . .
. . . u . m21 m11 c c . x10 .
. . . . . . . x12 c . . .` },
  lagon: { sol: ['............', '....11.11...', '..11111111..', '..1222111...', '.1222211.11.', '.1111111111.', '..1111~~111.', '..111~~~111.', '.1111~~111..', '.111111111..', '...1111.....', '............'], h: `
. . . . . . . . . . . .
. . . . a2 y14 . a1 f10 . . .
. . a3 q11 f13 . c w10 a2 . . .
x11 . . m12 . a1 c m12 . . . .
. . g10 l c c c m32 m20 a1 h14 .
. a2 f14 m11 m24 c m21 m11 c c f13 .
. . t10 . c c . . . c c x13
. . f10 l c . . . f15 a3 . .
. o2 p p c . . r14 k13 . . .
. a1 p p c c c c c a2 . .
. . . a2 m23 m13 c . . . . .
. . . . . . c x15 . . . .` },
  automne: { sol: ['............', '..1133311...', '.112333211..', '.112222211..', '.1111111111.', '.11111111111', '..1111111~~1', '..11111~~~~1', '.111111~~~11', '.111111111..', '..1111111...', '............'], h: `
. . . . . . . . . . . .
. . a2 a1 g13 . s3 f13 a2 . . .
. a3 . . a2 q10 a1 s2 . . . .
. f15 s1 m13 m25 c l a2 . . . .
. a1 m12 c c c c m24 w13 a1 . .
. o2 m22 m30 l . c m13 m10 c c a3
. . h10 c c c c c c . . a1
. . f13 k15 c u f10 . . . . h13
. p p . c m21 m12 . . . a2 f15
. p p a2 c m42 b2 b2 . . . .
. . o2 b2 c c c a3 f10 . . .
. . . . . . x10 . . . . .` },
  neige: { sol: ['............', '...1223331..', '..11223332..', '.1111222221.', '.11111111111', '.11111111111', '..1~~~1111..', '.11~~~~111..', '.111~~1111..', '..11111111..', '...111111...', '............'], h: `
. . . . . . . . . . . .
. . . s2 . s3 . y11 s1 . . .
. . s1 a2 t13 . . . s2 . . .
. s3 . f1 m10 m25 c c a1 . . .
. s2 l c c c c m14 m21 s2 g10 .
. . m21 m12 l . c m40 m12 c c s1
. . s1 . . . c c c l . .
. h11 c . . . . m23 . s3 . .
. s2 c c . . q10 c a2 f15 . .
. . m24 m13 c u c c s1 . . .
. . . s2 c c c s3 . . . .
. . . . . x14 . . . . . .` },
};
export function vitrine(id) { const I = new Ile(id), v = V[id], L = v.h.trim().split('\n').map(l => l.trim().split(/\s+/)); v.sol.forEach((l, z) => [...l].forEach((q, x) => { const c = I.c[z * N + x]; if (q === '~') { c.h = 1; c.s = 1; } else c.h = +q || 0; const m = L[z][x]; if (m && m !== '.') { const k = MOTS[m[0]], E = ELEMENTS[k], a = +(m[1] ?? 1), b = +(m[2] ?? 0); c.k = k; c.n = E.max ? a : 1; c.c = E.teinte ? (E.max || m.length > 2 ? b : a) : 0; if (!E.eau) { c.s = 0; c.h ||= 1; } } })); return I; }
