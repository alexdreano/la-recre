// La piste de « Vroum » : une ligne centrale, sa largeur, son relief, ses barrières. Aucune 3D ici, seulement des nombres.
// charger(circuit) recalcule tout ; les autres fichiers lisent toujours la piste en cours.
// Partout, i est la position le long du tour (en échantillons, à virgule) et d l'écart au centre (positif à droite, en mètres).
const borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); };

export const N = 1400, tour = i => ((i % N) + N) % N;
const T = () => new Float32Array(N);
export const X = T(), Z = T(), Y = T(), TX = T(), TZ = T(), K = T(), BANC = T(), GAUCHE = T(), DROITE = T(), PONT = T(), LARG = T();
export let LONG = 0, PAS = 1, DEPART = 0, LIEUX = {}, TREMPLIN = {}, ACCELS = [], CIRCUIT = {};
export const en = m => m / PAS; // en(mètres) → échantillons
const lisse = (T, r, fois = 2) => { for (let f = 0; f < fois; f++) { const A = Float32Array.from(T); let s = 0; for (let j = -r; j <= r; j++) s += A[tour(j)]; for (let i = 0; i < N; i++) { T[i] = s / (2 * r + 1); s += A[tour(i + r + 1)] - A[tour(i - r)]; } } };
export const pres = (x, z) => { let m = 1e9, r = 0; for (let i = 0; i < N; i++) { const e = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (e < m) { m = e; r = i; } } return r; };
const zone = (T, a, b, v, bord) => { const L = tour(b - a); for (let j = -bord; j <= L + bord; j++) { const i = tour(a + j), k = Math.min(doux(-bord, 0, j), doux(L + bord, L, j)); T[i] += (v - T[i]) * k; } };
// vrai si i est dans le tunnel, élargi de m échantillons de chaque côté
export const dansTunnel = (i, m = 0) => !!LIEUX.tunnel && tour(i - LIEUX.tunnel[0] + m) < tour(LIEUX.tunnel[1] - LIEUX.tunnel[0]) + 2 * m;
export const dansDroite = i => tour(i - LIEUX.droite[0] + 15) < tour(LIEUX.droite[1] - LIEUX.droite[0]) + 30;

export function charger(c) {
  CIRCUIT = c; const TRACE = c.trace, n = TRACE.length;
  { // courbe lisse passant près des points (spline cubique), puis pas constant
    const fin = [], M = 120, b = (t, a, c, d, e) => { const u = 1 - t; return (u * u * u * a + (3 * t * t * t - 6 * t * t + 4) * c + (-3 * t * t * t + 3 * t * t + 3 * t + 1) * d + t * t * t * e) / 6; };
    for (let i = 0; i < n; i++) for (let j = 0; j < M; j++) { const q = k => TRACE[(i + k + n) % n], t = j / M; fin.push([b(t, q(-1)[0], q(0)[0], q(1)[0], q(2)[0]), b(t, q(-1)[1], q(0)[1], q(1)[1], q(2)[1])]); }
    const cum = [0]; for (let i = 0; i < fin.length; i++) { const p = fin[i], q = fin[(i + 1) % fin.length]; cum.push(cum[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
    LONG = cum.at(-1); PAS = LONG / N; let k = 0;
    for (let i = 0; i < N; i++) { const s = i / N * LONG; while (cum[k + 1] < s) k++; const f = (s - cum[k]) / (cum[k + 1] - cum[k]), p = fin[k], q = fin[(k + 1) % fin.length]; X[i] = p[0] + (q[0] - p[0]) * f; Z[i] = p[1] + (q[1] - p[1]) * f; }
  }
  for (let i = 0; i < N; i++) { const a = tour(i - 1), b = tour(i + 1), dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz); TX[i] = dx / l; TZ[i] = dz / l; }
  for (let i = 0; i < N; i++) { const a = tour(i - 2), b = tour(i + 2); K[i] = -Math.asin(borne(TZ[a] * TX[b] - TX[a] * TZ[b], -1, 1)) / (4 * PAS); } // positif : virage à droite
  lisse(K, 6);
  /* lieux */
  const entre = l => l && l.map(p => pres(...p)); DEPART = pres(...c.depart); LIEUX = { droite: entre(c.droite), pont: entre(c.pont), tunnel: entre(c.tunnel), tremplin: pres(...c.tremplin) - 8 };
  /* relief : hauteur du centre de la route à quelques endroits du tour */
  { const H = c.relief.map(([x, z, y]) => [pres(x, z), y]).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < N; i++) { let k = H.findIndex(h => h[0] > i); if (k < 0) k = 0; const b = H[k], a = H[(k + H.length - 1) % H.length], L = tour(b[0] - a[0]), f = tour(i - a[0]) / L; Y[i] = a[1] + (b[1] - a[1]) * doux(0, 1, f); } lisse(Y, 14, 3); }
  for (let i = 0; i < N; i++) { BANC[i] = -borne(K[i] * 4.2, -.13, .13); LARG[i] = 6.8; GAUCHE[i] = DROITE[i] = c.bord || 13; PONT[i] = 0; }
  lisse(BANC, 14);
  /* la largeur s'ouvre dans un virage ; le pont, le tunnel et la ligne droite resserrent les barrières */
  const { pont, tunnel, droite, tremplin } = LIEUX; if (c.large) zone(LARG, ...entre(c.large), 7.6, 30);
  for (const T of [GAUCHE, DROITE]) { if (pont) zone(T, pont[0] - 3, pont[1] + 3, 7, 16); if (tunnel) zone(T, tunnel[0] - 2, tunnel[1] + 2, 7.5, 18); zone(T, ...droite, 9.6, 24); }
  if (pont) { zone(PONT, ...pont, 1, 5); zone(BANC, pont[0] - 4, pont[1] + 4, 0, 14); } if (tunnel) zone(BANC, ...tunnel, 0, 14); zone(BANC, tremplin - 12, tremplin + 40, 0, 14);
  lisse(GAUCHE, 5); lisse(DROITE, 5);
  TREMPLIN = { a: tour(tremplin), long: en(9), haut: c.saut || 1.75, demi: 5 };
  ACCELS = [...c.accels.map(([x, z, d]) => [pres(x, z), d]), [tour(tremplin - en(16)), 0]].map(([i, d]) => ({ i, d, demi: 2, long: en(5.5) }));
}

/* ── Lecture ── */
export const lire = (T, i) => { const a = Math.floor(i), f = i - a; return T[tour(a)] * (1 - f) + T[tour(a + 1)] * f; };
// hauteur du tremplin seul (0 ailleurs)
export function saut(i, d) { const u = tour(i - TREMPLIN.a) / TREMPLIN.long; return u >= 0 && u <= 1 ? TREMPLIN.haut * u * u * (1.6 - .6 * u) * doux(TREMPLIN.demi + 1.1, TREMPLIN.demi, Math.abs(d)) : 0; }
export function sol(i, d, avecSaut = true) { const l = lire(LARG, i) + 3; return lire(Y, i) + lire(BANC, i) * borne(d, -l, l) + (avecSaut ? saut(i, d) : 0); }
export function place(i, d) { const x = -lire(TZ, i), z = lire(TX, i), l = Math.hypot(x, z); return { x: lire(X, i) + x / l * d, z: lire(Z, i) + z / l * d }; }
export const cap = i => Math.atan2(lire(TX, i), lire(TZ, i));
// projette un point sur la ligne centrale, en cherchant autour de la dernière position connue
export function projeter(x, z, i0, portee = 14) {
  let m = 1e9, r = Math.round(i0); const c = r; for (let j = -portee; j <= portee; j++) { const i = tour(c + j), e = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (e < m) { m = e; r = c + j; } }
  const i = tour(r), u = (x - X[i]) * TX[i] + (z - Z[i]) * TZ[i], d = (x - X[i]) * -TZ[i] + (z - Z[i]) * TX[i]; return { i: tour(r + borne(u / PAS, -.75, .75)), d };
}
/* ── Paysage ── */
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const bruit = (x, y) => { const a = Math.floor(x), b = Math.floor(y); let f = x - a, g = y - b; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (h2(a, b) * (1 - f) + h2(a + 1, b) * f) * (1 - g) + (h2(a, b + 1) * (1 - f) + h2(a + 1, b + 1) * f) * g; };
export const eau = (x, z) => CIRCUIT.eau(x, z); // moins de 1 : dans l'eau
export function loin(x, z) { let m = 1e9, r = 0; for (let i = 0; i < N; i += 5) { const e = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (e < m) { m = e; r = i; } } return projeter(x, z, r, 6); }
// comme loin, sans tenir compte du viaduc : on passe dessous
function auSol(x, z) { let m = 1e9, r = 0; for (let i = 0; i < N; i += 3) { if (PONT[i] > .02) continue; const e = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (e < m) { m = e; r = i; } } const p = place(r, 1); return { i: r, d: Math.sqrt(m) * ((p.x - X[r]) * (x - X[r]) + (p.z - Z[r]) * (z - Z[r]) < 0 ? -1 : 1) }; } // le signe compte : la route penche dans les virages
export function relief(x, z) {
  const { i, d } = CIRCUIT.viaduc ? auSol(x, z) : loin(x, z), D = Math.abs(d), lim = lire(d > 0 ? DROITE : GAUCHE, i), dist = Math.min(D, Math.hypot(lire(X, i) - x, lire(Z, i) - z));
  let base = CIRCUIT.sol(x, z, bruit);
  const L = eau(x, z); base += (.9 - base) * doux(1.45, 1.02, L); const pres = (1 - doux(lim + 5, lim + 42, dist)) * (1 - lire(PONT, i));
  let h = base + (sol(i, d, false) - .4 - base) * pres; const creux = doux(1.06, .8, L) * (1 - pres * doux(.55, 1, L)); return h + (-3.2 - h) * creux;
}
// place de départ numéro k (0 : la meilleure)
export function grille(k) { return { i: tour(DEPART - en(5 + k * 3.1)), d: k % 2 ? 2.6 : -2.6 }; }
