// Entre deux plans, la caméra glisse. Mais quand elle doit se retourner, glisser la ferait passer à travers le sol, le héros ou le décor : là, on coupe.
//   if (volte(position, visée, nouvellePosition, nouvelleVisée)) couper      des vecteurs { x, y, z } ou des tableaux
const n = (v, i) => Array.isArray(v) ? v[i] : [v.x, v.y, v.z][i];
export function volte(p, l, q, m) { let s = 0, a = 0, b = 0; for (const i of [0, 2]) { const u = n(l, i) - n(p, i), v = n(m, i) - n(q, i); s += u * v; a += u * u; b += v * v; } return s < -.2 * Math.sqrt(a * b); }
