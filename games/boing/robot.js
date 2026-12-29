// « Boing » : un joueur automatique. Il essaie des coups « dans sa tête » avec la vraie physique, et garde celui qui finit le plus près du trou.
import { PAS, balle, clone, pas, frappe, feu, auRepos, haut, placeTrou } from './physique.js';
export const hasard = g => () => (g = g * 16807 % 2147483647) / 2147483647;
export const neuve = T => balle(T.depart[0], haut(T.pistes[0], ...T.depart), T.depart[1]);
// chemin qu'il reste à faire : on suit la route du trou
export function reste(T, b, t) {
  const R = T.route, [tx, tz] = placeTrou(T, t); let best = 1e9, x = b.p[0], z = b.p[2]; for (let i = 0; i < R.length - 1; i++) { const a = R[i], c = R[i + 1], dx = c[0] - a[0], dz = c[1] - a[1], l = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l)), e = Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u); let s = Math.sqrt(l) * (1 - u); for (let k = i + 1; k < R.length - 1; k++) s += Math.hypot(R[k + 1][0] - R[k][0], R[k + 1][1] - R[k][1]); best = Math.min(best, s + e * 1.3); }
  const d = Math.hypot(tx - x, tz - z); return d < 3 ? Math.min(d, best) : best;
}
// joue un coup jusqu'au bout : { a: angle, f: force, w: attente avant de frapper, tir: attente dans le canon }
export function joue(T, b0, t, c, h = Math.random) {
  const b = clone(b0); let etoile = 0, n = 0, k = 0; for (let i = 0; i < c.w / PAS; i++) { pas(T, b, t, null); t += PAS; if (b.finie) return { b, t, etoile, long: 0 }; } const tir = c.tir ??= h() * 5.5; frappe(b, c.a, c.f); const E = T.etoile;
  for (; n < 25 / PAS; n++) { pas(T, b, t, null); t += PAS; if (b.canon != null && (k += PAS) > tir) feu(T, b, t); if (Math.hypot(b.p[0] - E[0], b.p[1] - E[1], b.p[2] - E[2]) < .75) etoile = 1; if (b.finie || n > 20 && auRepos(b)) break; } return { b, t, etoile, long: n >= 25 / PAS ? 1 : 0 };
}
export function meilleur(T, b, t, h, essais = 200, vise = 0) {
  let best = null, m = 1e9; const [tx, tz] = placeTrou(T, t), d = Math.atan2(tx - b.p[0], -(tz - b.p[2])); for (let i = 0; i < essais; i++) { const c = { a: i % 3 ? d + (h() - .5) * 1.6 : (h() - .5) * 6.28, f: .04 + h() * .96, w: .15 + h() * 3 }, r = joue(T, b, t, c, h), s = r.b.finie === 'trou' ? -1 : r.b.finie || r.long ? 99 : reste(T, r.b, r.t); if (s < m) { m = s; best = c; if (s < 0) break; } } return best;
}
