// Le circuit de « Vroum » : une ligne centrale, sa largeur, son relief, ses barrières. Aucune 3D ici, seulement des nombres.
// Partout, i est la position le long du tour (en échantillons, à virgule) et d l'écart au centre (positif à droite, en mètres).
const borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); };

/* ── Le tracé : x, z des points de passage, dans le sens de la course ── */
const TRACE = [[-95, -112], [-40, -112], [20, -112], [76, -110], [124, -90], [146, -46], [136, 2], [98, 26], [70, 52], [82, 90], [122, 112], [134, 148], [104, 174], [60, 162], [22, 130], [-22, 116], [-70, 126], [-116, 118], [-142, 80], [-128, 36], [-86, 14], [-52, -12], [-66, -44], [-112, -50], [-150, -70], [-142, -104]];
export const N = 1400;

const n = TRACE.length, X = new Float32Array(N), Z = new Float32Array(N), Y = new Float32Array(N), TX = new Float32Array(N), TZ = new Float32Array(N), K = new Float32Array(N), BANC = new Float32Array(N), GAUCHE = new Float32Array(N), DROITE = new Float32Array(N), PONT = new Float32Array(N), LARG = new Float32Array(N);
export { X, Z, Y, TX, TZ, K, BANC, GAUCHE, DROITE, PONT, LARG };
{ // courbe lisse passant près des points (spline cubique), puis pas constant
  const fin = [], M = 120, b = (t, a, c, d, e) => { const u = 1 - t; return (u * u * u * a + (3 * t * t * t - 6 * t * t + 4) * c + (-3 * t * t * t + 3 * t * t + 3 * t + 1) * d + t * t * t * e) / 6; };
  for (let i = 0; i < n; i++) for (let j = 0; j < M; j++) { const q = k => TRACE[(i + k + n) % n], t = j / M; fin.push([b(t, q(-1)[0], q(0)[0], q(1)[0], q(2)[0]), b(t, q(-1)[1], q(0)[1], q(1)[1], q(2)[1])]); }
  const cum = [0]; for (let i = 0; i < fin.length; i++) { const p = fin[i], q = fin[(i + 1) % fin.length]; cum.push(cum[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  var LONG = cum.at(-1); let k = 0;
  for (let i = 0; i < N; i++) { const s = i / N * LONG; while (cum[k + 1] < s) k++; const f = (s - cum[k]) / (cum[k + 1] - cum[k]), p = fin[k], q = fin[(k + 1) % fin.length]; X[i] = p[0] + (q[0] - p[0]) * f; Z[i] = p[1] + (q[1] - p[1]) * f; }
}
export { LONG };
export const PAS = LONG / N, tour = i => ((i % N) + N) % N, en = m => m / PAS; // en(mètres) → échantillons
const lisse = (T, r, fois = 2) => { for (let f = 0; f < fois; f++) { const A = Float32Array.from(T); let s = 0; for (let j = -r; j <= r; j++) s += A[tour(j)]; for (let i = 0; i < N; i++) { T[i] = s / (2 * r + 1); s += A[tour(i + r + 1)] - A[tour(i - r)]; } } };
for (let i = 0; i < N; i++) { const a = tour(i - 1), b = tour(i + 1), dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz); TX[i] = dx / l; TZ[i] = dz / l; }
for (let i = 0; i < N; i++) { const a = tour(i - 2), b = tour(i + 2); K[i] = -Math.asin(borne(TZ[a] * TX[b] - TX[a] * TZ[b], -1, 1)) / (4 * PAS); } // positif : virage à droite
lisse(K, 6);

/* ── Les lieux, repérés par le point de passage le plus proche ── */
export const pres = (x, z) => { let m = 1e9, r = 0; for (let i = 0; i < N; i++) { const e = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (e < m) { m = e; r = i; } } return r; };
export const DEPART = pres(-8, -112), LAC = { x: 2, z: 128, rx: 47, rz: 40, eau: .1 };
const zone = (T, a, b, v, bord) => { const L = tour(b - a); for (let j = -bord; j <= L + bord; j++) { const i = tour(a + j), k = Math.min(doux(-bord, 0, j), doux(L + bord, L, j)); T[i] += (v - T[i]) * k; } };
export const LIEUX = { pont: [pres(38, 146), pres(-32, 118)], tronc: [pres(-141, 84), pres(-128, 40)], tremplin: pres(-102, -48) - 8 | 0 };

/* ── Relief : hauteur du centre de la route à quelques endroits du tour ── */
{ const H = [[-8, -112, 0], [70, -110, .6], [146, -46, 5.5], [136, 2, 8.5], [84, 36, 8], [70, 60, 9], [100, 101, 8], [134, 146, 5.5], [90, 172, 4], [44, 150, 3], [0, 122, 4.1], [-38, 118, 3], [-90, 124, 3.4], [-141, 84, 4], [-128, 36, 4.2], [-70, 4, 6.5], [-54, -20, 6], [-90, -47, 3.6], [-125, -54, 2.6], [-148, -84, .8], [-90, -112, 0]].map(([x, z, y]) => [pres(x, z), y]).sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < N; i++) { let k = H.findIndex(h => h[0] > i); if (k < 0) k = 0; const b = H[k], a = H[(k + H.length - 1) % H.length], L = tour(b[0] - a[0]), f = tour(i - a[0]) / L; Y[i] = a[1] + (b[1] - a[1]) * doux(0, 1, f); } lisse(Y, 14, 3); }
for (let i = 0; i < N; i++) { BANC[i] = -borne(K[i] * 4.2, -.13, .13); LARG[i] = 6.8; GAUCHE[i] = DROITE[i] = 13; }
lisse(BANC, 14);
// la largeur s'ouvre dans l'épingle ; le pont et le tronc resserrent les barrières
zone(LARG, pres(82, 90), pres(104, 174), 7.6, 30);
for (const T of [GAUCHE, DROITE]) { zone(T, LIEUX.pont[0] - 3, LIEUX.pont[1] + 3, 7, 16); zone(T, LIEUX.tronc[0] - 2, LIEUX.tronc[1] + 2, 7.5, 18); zone(T, pres(-60, -112), pres(50, -112), 9.6, 24); }
zone(PONT, LIEUX.pont[0], LIEUX.pont[1], 1, 5); zone(BANC, LIEUX.pont[0] - 4, LIEUX.pont[1] + 4, 0, 14); zone(BANC, LIEUX.tronc[0], LIEUX.tronc[1], 0, 14); zone(BANC, LIEUX.tremplin - 12, LIEUX.tremplin + 40, 0, 14);
lisse(GAUCHE, 5); lisse(DROITE, 5);

/* ── Lecture ── */
export const lire = (T, i) => { const a = Math.floor(i), f = i - a; return T[tour(a)] * (1 - f) + T[tour(a + 1)] * f; };
export const TREMPLIN = { a: LIEUX.tremplin, long: en(9), haut: 1.75, demi: 5 };
export const ACCELS = [[pres(-122, 98), 0], [LIEUX.tremplin - en(16), 0], [pres(18, -112), -3.6], [pres(140, -20), 3.4], [pres(80, 170), -3]].map(([i, d]) => ({ i, d, demi: 2, long: en(5.5) }));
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
export const lac = (x, z) => { const a = Math.atan2(z - LAC.z, x - LAC.x); return Math.hypot((x - LAC.x) / LAC.rx, (z - LAC.z) / LAC.rz) / (1 + .1 * Math.sin(a * 3 + 1) + .06 * Math.sin(a * 5)); }; // moins de 1 : dans l'eau
export function loin(x, z) { let m = 1e9, r = 0; for (let i = 0; i < N; i += 5) { const e = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (e < m) { m = e; r = i; } } return projeter(x, z, r, 6); }
export function relief(x, z) {
  const { i, d } = loin(x, z), D = Math.abs(d), lim = lire(d > 0 ? DROITE : GAUCHE, i), R = Math.hypot(x, z - 20), dist = Math.min(D, Math.hypot(lire(X, i) - x, lire(Z, i) - z));
  let base = 2 + bruit(x * .018 + 5, z * .018) * 9 + bruit(x * .05, z * .05 + 9) * 2.2 + doux(170, 330, R) * (16 + 26 * bruit(x * .012 + 40, z * .012));
  const L = lac(x, z); base += (.9 - base) * doux(1.45, 1.02, L); const pres = (1 - doux(lim + 5, lim + 42, dist)) * (1 - lire(PONT, i));
  let h = base + (sol(i, d, false) - .4 - base) * pres; const creux = doux(1.06, .8, L) * (1 - pres * doux(.55, 1, L)); return h + (-3.2 - h) * creux;
}
