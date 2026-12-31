// Range une forme de la garde-robe au plus serré : grilles, tubes et boules sont gardés comme tels (leurs normales, leurs triangles et leurs coordonnées se recalculent), le reste triangle par triangle.
// Le lecteur est ../src/patron.rs : mêmes opérations dans le même ordre, sans sin ni cos, pour tomber sur les mêmes nombres.
import { Geo } from './sdf.js';
const abs = Math.abs, rd = Math.round, hyp = Math.hypot, TAU = Math.PI * 2;

/* ── Le codeur : bits à probabilité apprise ── */
// un contexte neuf apprend vite, puis de moins en moins
const VITE = Array.from({ length: 249 }, (_, n) => [Math.floor(65536 / Math.min(n + 2, 30)), Math.floor(65536 / (n + 2))]);
export class Codeur {
  constructor() { this.a = 0; this.b = 0xffffffff; this.o = []; this.p = new Map(); this.gestes = new Map(); this.vieux = { cles: new Map(), aretes: new Map(), R: [], N: [], U: [] }; }
  bit(c, v) {
    let q = this.p.get(c); if (!q) this.p.set(c, q = [32768, 32768, 0]); const p = (q[0] + q[1]) >>> 1, r = this.b - this.a, m = this.a + Math.floor(r / 65536) * p + Math.floor((r % 65536) * p / 65536);
    const [e, l] = VITE[q[2]]; if (q[2] < VITE.length - 1) q[2]++; if (v) { this.b = m; q[0] += ((65535 - q[0]) * e) >>> 16; q[1] += ((65535 - q[1]) * l) >>> 16; } else { this.a = m + 1; q[0] -= (q[0] * e) >>> 16; q[1] -= (q[1] * l) >>> 16; }
    while (((this.a ^ this.b) & 0xff000000) === 0) { this.o.push(this.b >>> 24); this.a = (this.a << 8) >>> 0; this.b = ((this.b << 8) | 255) >>> 0; }
  }
  // entier signé : nul, signe, puis grandeur par classes ; c : le contexte
  ent(c, v) { c *= 64; this.bit(c, v !== 0 ? 1 : 0); if (!v) return; this.bit(c + 1, v < 0 ? 1 : 0); this.nat(c, abs(v) - 1); }
  nat(c, n) { n++; let k = 31 - Math.clz32(n); for (let i = 0; i < k; i++) this.bit(c + 2 + Math.min(i, 23), 1); this.bit(c + 2 + Math.min(k, 23), 0); for (let i = k - 1; i >= 0; i--) this.bit(i === k - 1 ? c + 28 + k : 60 + c, (n >>> i) & 1); }
  pos(c, n) { this.nat(c * 64, n); }
  reel(v) { const f = new Uint32Array(new Float32Array([v]).buffer)[0]; for (let i = 31; i >= 0; i--) this.bit(-1, (f >>> i) & 1); }
  fin() { for (let i = 0; i < 4; i++) { this.o.push(this.a >>> 24); this.a = (this.a << 8) >>> 0; } return Uint8Array.from(this.o); }
}
let premier = [0, 1, 0]; // le premier point du geste, tel que le lecteur le retrouve
const gr = v => Math.min(2, v === 0 ? 0 : abs(v) < 3 ? 1 : 2);

/* ── Noter les gestes pendant que l'article se construit ── */
let prof = 0;
for (const k of ['grid', 'tube', 'sphere', 'add', 'xf']) { const f = Geo.prototype[k]; Geo.prototype[k] = function (...a) { const n = this.n, i = this.idx.length; prof++; let r; try { r = f.apply(this, a); } finally { prof--; } if (!prof && k !== 'xf') { const g = { k, a, v0: n, v1: this.n, i0: i, i1: this.idx.length }; if (g.v1 > n) if (k === 'add' && a[0].gestes) for (const q of a[0].gestes) (this.gestes ||= []).push({ ...q, v0: q.v0 + n, v1: q.v1 + n, i0: q.i0 + i, i1: q.i1 + i }); else (this.gestes ||= []).push(g); } return r; }; }

const P3 = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uni = a => { const l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const STAT = { grille: [0, 0], tube: [0, 0], boule: [0, 0], maille: [0, 0] };

// ce qu'un geste contient, à un dixième de micron près
const empreinte = (G, g) => { let h = 2166136261, k = 0x9dc5; const m = v => { v = rd(v * 1e7) | 0; h = Math.imul(h ^ v, 16777619); k = Math.imul(k ^ (v >>> 5) ^ (v << 11), 0x5bd1e995); }; for (let i = g.v0; i < g.v1; i++) { for (let j = 0; j < 3; j++) { m(G.pos[i * 3 + j]); m(G.nor[i * 3 + j] * .01); } m(G.uv[i * 2] * .01); m(G.uv[i * 2 + 1] * .01); m(G.sh[i] * .01); m(G.tip[i] * .01); } for (let i = g.i0; i < g.i1; i++) m((G.idx[i] - g.v0) * 1e-7); return `${g.v1 - g.v0},${g.i1 - g.i0},${h},${k}`; };
/* ── Écrire une forme ── */
export function ecrire(C, G, { teinte = true } = {}) {
  const L = [], fin = [...(G.gestes || [])].sort((a, b) => a.v0 - b.v0); let v = 0, i = 0; for (const g of [...fin, { v0: G.n, i0: G.idx.length, v1: G.n, i1: G.idx.length, k: 'bout' }]) { if (g.v0 > v || g.i0 > i) L.push({ k: 'reste', v0: v, v1: g.v0, i0: i, i1: g.i0 }); if (g.k !== 'bout') L.push(g); v = g.v1; i = g.i1; }
  C.pos(1, L.length); let der = [0, 1, 0]; const ordre = [];
  for (const g of L) { const t0 = C.o.length; let q = null; const cle = empreinte(G, g), deja = C.gestes.get(cle); C.bit(-22, deja ? 1 : 0); if (deja) { C.pos(45, C.gestes.size - 1 - deja.rang); for (const v of deja.ordre) ordre.push(g.v0 + v); STAT[deja.q][0] += g.v1 - g.v0; STAT[deja.q][1] += C.o.length - t0; der = premier = deja.premier; continue; } const ici = ordre.length;
    if (g.k === 'sphere') q = boule(C, G, g, der) && 'boule'; if (!q && (g.k === 'grid' || g.k === 'sphere')) { grille(C, G, g, der); q = 'grille'; } if (!q && g.k === 'tube') q = tube(C, G, g, der) && 'tube'; if (!q && g.k === 'tube') { grilleTube(C, G, g, der); q = 'grille'; } if (!q) { for (const v of maille(C, G, g, der)) ordre.push(g.v0 + v); q = 'maille'; } else for (let i = g.v0; i < g.v1; i++) ordre.push(i);
    STAT[q][0] += g.v1 - g.v0; STAT[q][1] += C.o.length - t0; der = premier; C.gestes.set(cle, { rang: C.gestes.size, q, premier, ordre: ordre.slice(ici).map(v => v - g.v0) }); }
  return ordre;
}
// ombre, pointe : souvent la même partout
function plus(C, G, g, nu, nv) { // une valeur par sommet, ou par rangée
  for (const [k, pas, c0] of [['sh', 100, 60], ['tip', 60, 64]]) { const A = G[k], a = A[g.v0]; let un = true, rang = true; for (let i = g.v0; i < g.v1; i++) { if (abs(A[i] - a) > .004) un = false; if (abs(A[i] - A[i - (i - g.v0) % nu]) > .004) rang = false; } const m = un ? 0 : rang ? 1 : 2; C.pos(c0, m); if (!m) { C.ent(c0 + 1, rd(a * pas)); continue; } let p = rd(1 * pas), h = []; if (m === 1) { let d = 0; for (let j = 0; j < nv; j++) { const q = rd(A[g.v0 + j * nu] * pas); C.ent(c0 + 2, q - p - d); d = 0; p = q; } } else for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = rd(A[g.v0 + j * nu + i] * pas), w = j && i ? h[(j - 1) * nu + i] + h[j * nu + i - 1] - h[(j - 1) * nu + i - 1] : j ? h[(j - 1) * nu + i] : i ? h[i - 1] : p; C.ent(c0 + 3, q - w); h.push(q); } }
}
function uvs(C, G, g, nu, nv) { const u = i => G.uv[(g.v0 + i) * 2], w = i => G.uv[(g.v0 + i) * 2 + 1]; for (const x of [u(0), u(nu - 1) - u(0), w(0), w(nu * (nv - 1)) - w(0)]) { const q = rd(x * 1000); C.ent(68, q); } }

const CAL = [.02e-3, .04e-3, .08e-3, .15e-3];
function pasGrille(P, nu, nv) { let m = 0, n = 0; const pas = Math.max(1, (nu * nv / 400) | 0); const D = []; for (let k = 0; k < nu * nv; k += pas) { const i = k % nu, j = (k / nu) | 0; if (i + 1 < nu) D.push(hyp(...sub(P[k], P[k + 1]))); if (j + 1 < nv) D.push(hyp(...sub(P[k], P[k + nu]))); } D.sort((a, b) => a - b); const e = D[(D.length * .3) | 0] || .001; return CAL.findLastIndex((c, i) => !i || c <= e * .03); }
function coderGrille(C, P, nu, nv, wrap, der) { // nu : points par rangée, dont le double de la couture
  const ip = pasGrille(P, nu, nv), pas = CAL[ip], Q = P.map(p => p.map(v => rd(v / pas))), W = wrap ? nu - 1 : nu, d0 = der.map(v => rd(v / pas));
  const pr = [(i, j, k) => i && j ? Q[(j - 1) * nu + i][k] + Q[j * nu + i - 1][k] - Q[(j - 1) * nu + i - 1][k] : i ? Q[i - 1][k] : j ? Q[(j - 1) * nu][k] : d0[k],
    (i, j, k) => i > 1 ? 2 * Q[j * nu + i - 1][k] - Q[j * nu + i - 2][k] : pr[0](i, j, k), (i, j, k) => j > 1 ? 2 * Q[(j - 1) * nu + i][k] - Q[(j - 2) * nu + i][k] : pr[0](i, j, k),
    (i, j, k) => i > 1 && j ? Q[(j - 1) * nu + i][k] + 2 * (Q[j * nu + i - 1][k] - Q[(j - 1) * nu + i - 1][k]) - (Q[j * nu + i - 2][k] - Q[(j - 1) * nu + i - 2][k]) : pr[0](i, j, k),
    (i, j, k) => j > 1 && i ? Q[j * nu + i - 1][k] + 2 * (Q[(j - 1) * nu + i][k] - Q[(j - 1) * nu + i - 1][k]) - (Q[(j - 2) * nu + i][k] - Q[(j - 2) * nu + i - 1][k]) : pr[0](i, j, k),
    (i, j, k) => i > 1 && j > 1 ? pr[4](i, j, k) + (Q[j * nu + i - 1][k] - pr[4](i - 1, j, k)) : pr[0](i, j, k)];
  let m = 0, best = 1e99; pr.forEach((f, n) => { let s = 0; for (let j = 0; j < nv; j++) for (let i = 0; i < W; i++) for (let k = 0; k < 3; k++) s += Math.log2(1 + abs(Q[j * nu + i][k] - f(i, j, k))); if (s < best) { best = s; m = n; } });
  C.pos(2, ip); C.pos(3, m); const av = [0, 0, 0]; for (let j = 0; j < nv; j++) for (let i = 0; i < W; i++) for (let k = 0; k < 3; k++) { const e = Q[j * nu + i][k] - pr[m](i, j, k); C.ent(80 + k * 6 + gr(av[k]) * 2 + (ip > 1 ? 1 : 0), e); av[k] = e; }
  premier = Q[0].map(v => v * pas); return Q.map(q => q.map(v => v * pas));
}
export function normales(P, nu, nv, wrap, flip) { // comme Geo.grid ; aux pôles, la moyenne de la rangée voisine
  const n = nu - 1, V = nv - 1, at = (i, j) => P[(j < 0 ? 0 : j > V ? V : j) * nu + (wrap ? (i + n) % n : i < 0 ? 0 : i > n ? n : i)], N = []; const plat = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = at(i - 1, j), b = at(i + 1, j), c = at(i, j - 1), d = at(i, j + 1), q = croix(sub(b, a), sub(d, c)); let l = Math.sqrt(dot(q, q)); if (l < 1e-9) { plat.push(j * nu + i); N.push([0, 0, 0]); } else { if (flip) l = -l; N.push([q[0] / l, q[1] / l, q[2] / l]); } }
  for (const k of plat) { const j = (k / nu) | 0, r = j < V / 2 ? j + 1 : j - 1; let s = [0, 0, 0]; for (let i = 0; i < nu; i++) { const q = N[Math.max(0, Math.min(V, r)) * nu + i]; s = [s[0] + q[0], s[1] + q[1], s[2] + q[2]]; } const l = Math.sqrt(dot(s, s)); N[k] = l > 1e-6 ? [s[0] / l, s[1] / l, s[2] / l] : [0, 1, 0]; } return N;
}
const signe = (G, g, N) => { let s = 0; for (let i = 0; i < N.length; i++) s += dot(N[i], P3(G.nor, g.v0 + i)); return s; };
function grille(C, G, g, der) {
  let nu, nv, o; if (g.k === 'sphere') { const r = g.a[3], b = g.a[4] || {}; nu = b.nu ?? (r > .006 && r < .06 ? 22 : 16); nv = b.nv ?? (r > .006 && r < .06 ? 14 : 10); o = { wrapU: true, flip: true }; } else { [, nu, nv, o = {}] = g.a; } nu++; nv++;
  const P = Array.from({ length: nu * nv }, (_, i) => P3(G.pos, g.v0 + i)), wrap = !!o.wrapU; C.pos(4, 0); C.pos(5, nu); C.pos(6, nv); C.bit(-10, wrap ? 1 : 0); C.bit(-11, o.flip ? 1 : 0); const R = coderGrille(C, P, nu, nv, wrap, der); if (wrap) for (let j = 0; j < nv; j++) R[j * nu + nu - 1] = R[j * nu]; const N = normales(R, nu, nv, wrap, !!o.flip); C.bit(-12, signe(G, g, N) < 0 ? 1 : 0); uvs(C, G, g, nu, nv); plus(C, G, g, nu, nv);
}
function grilleTube(C, G, g, der) { const [line, , o = {}] = g.a, seg = (o.seg ?? 7) + 1, m = o.closed ? line.length + 1 : line.length, P = Array.from({ length: seg * m }, (_, i) => P3(G.pos, g.v0 + i)); C.pos(4, 1); C.pos(5, seg); C.pos(6, m); C.bit(-13, o.closed ? 1 : 0); const R = coderGrille(C, P, seg, m, true, der); for (let j = 0; j < m; j++) R[j * seg + seg - 1] = R[j * seg]; const N = normales(R, seg, m, true, true); C.bit(-12, signe(G, g, N) < 0 ? 1 : 0); uvs(C, G, g, seg, m); plus(C, G, g, seg, m); }
function boule(C, G, g, der) {
  const r = g.a[3], b = g.a[4] || {}; if (b.bump) return false; const nu = b.nu ?? (r > .006 && r < .06 ? 22 : 16), nv = b.nv ?? (r > .006 && r < .06 ? 14 : 10); if (nv % 2 || nu % 4 && nu % 2) return false; const W = nu + 1, at = (i, j) => P3(G.pos, g.v0 + j * W + i), h = at(0, 0), s = at(0, nv), c = h.map((v, k) => (v + s[k]) / 2), Y = h.map((v, k) => (v - s[k]) / 2), e = nv / 2, Z = sub(at(0, e), c); const i1 = 1, a1 = TAU / nu, v1 = sub(at(i1, e), c), X = v1.map((v, k) => (v - Z[k] * Math.cos(a1)) / Math.sin(a1));
  let err = 0; for (let j = 0; j <= nv; j += 2) for (let i = 0; i <= nu; i += 3) { const a = i / nu * TAU, d = j / nv * Math.PI, p = at(i, j); for (let k = 0; k < 3; k++) err = Math.max(err, abs(c[k] + X[k] * Math.sin(d) * Math.sin(a) + Y[k] * Math.cos(d) + Z[k] * Math.sin(d) * Math.cos(a) - p[k])); } if (err > 2e-5) return false;
  C.pos(4, 2); C.pos(7, nu); C.pos(8, nv); for (let k = 0; k < 3; k++) C.ent(10 + k, rd(c[k] / 5e-5) - rd(der[k] / 5e-5)); const M = [...X, ...Y, ...Z].map(v => rd(v / 2e-5)); const av = boule.av ||= new WeakMap(), A = av.get(C) || Array(9).fill(0); const mem = M.every((v, i) => v === A[i]); C.bit(-14, mem ? 1 : 0); if (!mem) M.forEach((v, i) => C.ent(13 + i % 4 % 3, v)); av.set(C, M); premier = c.map(v => rd(v / 5e-5) * 5e-5);
  const n = croix(X, Y); C.bit(-15, dot(n, Z) < 0 ? 1 : 0); C.ent(61, rd(G.sh[g.v0] * 100)); return true;
}
// une ligne, un rayon et une orientation par anneau
function tube(C, G, g, der) {
  const [line, , o = {}] = g.a, seg = o.seg ?? 7, W = seg + 1, n = line.length, m = o.closed ? n + 1 : n, flat = o.flat ?? 1; if (o.bump || seg < 4) return false; const at = (k, s) => P3(G.pos, g.v0 + k * W + s), ca = Array.from({ length: seg }, (_, s) => [Math.cos(s / seg * TAU), Math.sin(s / seg * TAU)]);
  const cen = [], B = [], Rr = [], Nn = []; for (let k = 0; k < n; k++) { let c = [0, 0, 0]; for (let s = 0; s < seg; s++) { const p = at(k, s); for (let j = 0; j < 3; j++) c[j] += p[j] / seg; } cen.push(c); const b = sub(at(k, 0), c), r = Math.sqrt(dot(b, b)); Rr.push(r); B.push(r > 1e-9 ? uni(b) : [1, 0, 0]); let q = [0, 0, 0]; for (let s = 0; s < seg; s++) { const p = sub(at(k, s), c); for (let j = 0; j < 3; j++) q[j] += p[j] * ca[s][1]; } Nn.push(q); }
  const rmax = Math.max(...Rr); const ip = CAL.findLastIndex((c, i) => !i || c <= rmax * .02), pas = CAL[ip], Q = cen.map(c => c.map(v => rd(v / pas))), K = Q.map(q => q.map(v => v * pas)); const tan = tangentes(K, o.closed);
  // sens du repère
  let sg = 0; for (let k = 0; k < n; k++) sg += dot(croix(B[k], tan[k]), Nn[k]) / (Rr[k] + 1e-9) ** 1 * Rr[k]; const sens = sg < 0 ? -1 : 1; const X = []; let pb = null; const ang = [], rq = Rr.map(r => rd(r / 2e-5)); const E = []; 
  for (let k = 0; k < n; k++) { const [u, w] = repere(tan[k], pb); const a = rd(Math.atan2(dot(B[k], w), dot(B[k], u)) / TAU * 256); ang.push(((a + 128) & 255) - 128); const th = ang[k] / 256 * TAU, c = Math.cos(th), s = Math.sin(th); pb = uni([u[0] * c + w[0] * s, u[1] * c + w[1] * s, u[2] * c + w[2] * s]); E.push(pb); }
  let err = 0; for (let k = 0; k < n; k++) { const N = croix(E[k], tan[k]).map(v => v * sens), r = rq[k] * 2e-5; for (let s = 0; s < seg; s++) { const p = at(k, s); for (let j = 0; j < 3; j++) err = Math.max(err, abs(K[k][j] + (N[j] * ca[s][1] * flat + E[k][j] * ca[s][0]) * r - p[j])); } } if (err > Math.max(2.5e-4, rmax * .10)) return false;
  premier = K[0]; C.pos(4, 3); C.pos(20, n); C.pos(21, seg); C.bit(-16, o.closed ? 1 : 0); C.bit(-17, sens < 0 ? 1 : 0); C.pos(22, rd(flat * 100)); C.pos(23, ip); const d0 = der.map(v => rd(v / pas)); let av = [0, 0, 0], aa = 0, ar = 0;
  for (let k = 0; k < n; k++) { for (let j = 0; j < 3; j++) { const p = k > 2 ? 3 * Q[k - 1][j] - 3 * Q[k - 2][j] + Q[k - 3][j] : k > 1 ? 2 * Q[1][j] - Q[0][j] : k ? Q[0][j] : d0[j], p2 = k > 1 ? 2 * Q[k - 1][j] - Q[k - 2][j] : p, e = Q[k][j] - (k > 2 ? Math.floor((p + p2) / 2) : p2); C.ent(24 + (k > 2 ? 1 + gr(av[j]) + (ip > 1 ? 3 : 0) : 0), e); av[j] = e; } C.ent(k ? 32 + gr(aa) : 31, ang[k]); aa = ang[k]; const pr = k > 1 ? 2 * rq[k - 1] - rq[k - 2] : k ? rq[0] : 0, e = rq[k] - pr; C.ent(k > 1 ? 36 + gr(ar) : 35, e); ar = e; }
  uvs(C, G, g, W, m); plus(C, G, g, W, m); return true;
}
export function tangentes(K, ferme) { const n = K.length; return K.map((_, i) => { const a = K[ferme ? (i + n - 1) % n : Math.max(i - 1, 0)], b = K[ferme ? (i + 1) % n : Math.min(i + 1, n - 1)], d = sub(b, a), l = Math.sqrt(dot(d, d)); return l > 0 ? [d[0] / l, d[1] / l, d[2] / l] : [0, 0, 1]; }); }
export function repere(t, b) { let u = b || (abs(t[1]) < .9 ? [0, 1, 0] : [1, 0, 0]), d = dot(u, t); u = [u[0] - d * t[0], u[1] - d * t[1], u[2] - d * t[2]]; if (dot(u, u) < 1e-6) { u = abs(t[0]) < .7 ? [1, 0, 0] : [0, 1, 0]; d = dot(u, t); u = [u[0] - d * t[0], u[1] - d * t[1], u[2] - d * t[2]]; } u = uni(u); return [u, croix(t, u)]; }

/* ── Une maille quelconque : on avance d'arête en arête, chaque sommet neuf est deviné par ses voisins ── */
const OC = 80;
export const octa = n => { const s = abs(n[0]) + abs(n[1]) + abs(n[2]); let x = n[0] / s, y = n[1] / s; if (n[2] < 0) { const a = (1 - abs(y)) * (x < 0 ? -1 : 1), b = (1 - abs(x)) * (y < 0 ? -1 : 1); x = a; y = b; } return [rd(x * OC), rd(y * OC)]; }, deocta = (a, b) => { let x = a / OC, y = b / OC; const z = 1 - abs(x) - abs(y); if (z < 0) { const p = (1 - abs(y)) * (x < 0 ? -1 : 1), q = (1 - abs(x)) * (y < 0 ? -1 : 1); x = p; y = q; } return uni([x, y, z]); };
const HAUT = 1.2e-4, GLISSE = .25, PN = .8;
function maille(C, G, g, der) {
  const T = [], n = g.v1 - g.v0, id = G.idx; for (let i = g.i0; i < g.i1; i += 3) if (id[i] !== id[i + 1] && id[i + 1] !== id[i + 2] && id[i] !== id[i + 2]) T.push([id[i] - g.v0, id[i + 1] - g.v0, id[i + 2] - g.v0]); let em = 0; T.forEach(t => { em += hyp(...sub(P3(G.pos, g.v0 + t[0]), P3(G.pos, g.v0 + t[1]))); }); em /= T.length || 1; const lon = Math.max(1, Math.min(1000, rd(em * GLISSE / 2e-5))), pt = lon * 2e-5, avecUv = (() => { for (let i = g.v0; i < g.v1; i++) if (G.uv[i * 2] || G.uv[i * 2 + 1]) return true; return false; })();
  C.pos(4, 4); C.pos(40, T.length); C.pos(41, lon); C.bit(-18, avecUv ? 1 : 0); C.ent(61, rd(G.sh[g.v0] * 100)); const E = new Map(), M = 1e7; T.forEach((t, i) => { for (let k = 0; k < 3; k++) { const c = t[k] * M + t[(k + 1) % 3]; if (!E.has(c)) E.set(c, i); } });
  const fait = new Uint8Array(T.length), num = new Int32Array(n).fill(-1), D = [], TR = [], R = [], N = [], U = [], suiv = new Map(), prec = new Map(), file = []; let reste = 0, ctx = 0, av = [0, 0, 0, 0, 0], seul = 0; const pris = new Set();
  // le sommet peut glisser un peu sur la surface : sa normale et sa hauteur suivent, la forme ne change pas
  const vois = Array.from({ length: n }, () => []); T.forEach(t => { for (let k = 0; k < 3; k++) { vois[t[k]].push(t[(k + 1) % 3]); } });
  const glisse = (v, d) => { const n0 = P3(G.nor, g.v0 + v), p0 = P3(G.pos, g.v0 + v), [u, w] = repere(n0, null); let a = 1e-12, b = 0, c = 1e-12; const s = [[0, 0, 0], [0, 0, 0]]; for (const o of vois[v]) { const e = sub(P3(G.pos, g.v0 + o), p0), m = sub(P3(G.nor, g.v0 + o), n0), x = dot(e, u), y = dot(e, w); a += x * x; b += x * y; c += y * y; for (let k = 0; k < 3; k++) { s[0][k] += x * m[k]; s[1][k] += y * m[k]; } } const D = a * c - b * b, x = dot(d, u), y = dot(d, w); if (D < 1e-3 * a * c) return n0; let r = [0, 1, 2].map(k => ((s[0][k] * c - s[1][k] * b) * x + (s[1][k] * a - s[0][k] * b) * y) / D); const l = Math.sqrt(dot(r, r)); if (l > .25) r = r.map(q => q * .25 / l); return uni([n0[0] + r[0], n0[1] + r[1], n0[2] + r[2]]); };
  // un haut rentré, une coiffure sur un pull plus épais : tout ce qui n'a pas bougé se reprend, d'arête en arête
  const V = C.vieux, cl = v => { const i = g.v0 + v; return [...P3(G.pos, i), ...P3(G.nor, i).map(v => v * .1), G.uv[i * 2] * .1, G.uv[i * 2 + 1] * .1].map(v => rd(v * 1e6)).join(); }, cles = Array.from({ length: n }, (_, v) => cl(v)), memo = cles.map(k => V.cles.get(k) ?? -1), VI = [], neuf = new Map(), depart = V.R.length;
  const reprendre = (v, o) => { num[v] = R.length; neuf.set(o, R.length); VI.push(o); R.push(V.R[o]); N.push(V.N[o]); if (avecUv) U.push(V.U[o]); D.push(0); };
  const inv = []; const sommet = (v, p, np, up, bases, ty = 3) => { num[v] = R.length; const p0 = P3(G.pos, g.v0 + v), [u, w] = repere(np, bases.length ? sub(R[bases[0]], R[bases[1]]) : null), d = sub(p0, p), a = rd(dot(d, u) / pt), b = rd(dot(d, w) / pt), q = [p[0] + (u[0] * a + w[0] * b) * pt, p[1] + (u[1] * a + w[1] * b) * pt, p[2] + (u[2] * a + w[2] * b) * pt];
    const n0 = P3(G.nor, g.v0 + v), t = sub(q, p0), dn = dot(t, n0), n1 = glisse(v, sub(t, [n0[0] * dn, n0[1] * dn, n0[2] * dn])), nm = uni([n0[0] + n1[0], n0[1] + n1[1], n0[2] + n1[2]]);
    const o = octa(n1), oq = octa(np), e0 = o[0] - oq[0], e1 = o[1] - oq[1], nr = deocta(o[0], o[1]); C.ent(740 + gr(av[3]), e0); C.ent(748 + gr(av[4]), e1); C.ent(700 + ty * 3 + gr(av[0]), a); C.ent(720 + ty * 3 + gr(av[1]), b);
    const hp = hauteur(q, np, nr, bases), k = dot(nm, np); let h = abs(k) > .5 ? dot(nm, sub(p0, q)) / k : dot(np, sub(p0, q)); h = rd((h - hp) / HAUT); C.ent(756 + gr(av[2]), h); const H = hp + h * HAUT; R.push([q[0] + np[0] * H, q[1] + np[1] * H, q[2] + np[2] * H]); N.push(nr); VI.push(-1); D.push(0); av = [a, b, h, e0, e1];
    if (avecUv) { const x = [rd(G.uv[(g.v0 + v) * 2] * 200), rd(G.uv[(g.v0 + v) * 2 + 1] * 200)]; C.ent(58, x[0] - up[0]); C.ent(59, x[1] - up[1]); U.push(x); } };
  // une surface ronde : la corde entre deux points est d'équerre avec la somme de leurs normales
  const hauteur = (q, np, nr, bases) => { let s = 0, c = 0; for (const b of bases) { const m = [N[b][0] + nr[0], N[b][1] + nr[1], N[b][2] + nr[2]], k = dot(m, np); if (k > .8) { s -= dot(sub(q, R[b]), m) / k; c++; } } return c ? s / c : 0; };
  const ouvre = (a, b, c) => { const k = a * M + b, r = b * M + a; pris.add(k); if (!pris.has(r)) { file.push([b, a, c]); suiv.set(b, a); prec.set(a, b); } else { if (suiv.get(a) === b) suiv.delete(a); if (prec.get(b) === a) prec.delete(b); } };
  const long2 = (a, b) => { const d = sub(R[a], R[b]); return dot(d, d); }, triangle = (a, b, c) => { TR.push([a, b, c]); D[a]++; D[b]++; D[c]++; ouvre(a, b, c); ouvre(b, c, a); ouvre(c, a, b); }; let tete = 0, vp = 1, avant = V.R.length > 0; const apres = []; let repris = 0, dern = [der, [0, 1, 0], [0, 0]];
  for (;;) {
    while (tete < file.length) { const [a, b, c] = file[tete++]; if (pris.has(a * M + b)) continue; const A = inv[a], B2 = inv[b]; const t = E.get(A * M + B2), ov = VI[a] >= 0 && VI[b] >= 0 ? V.aretes.get(VI[a] * M + VI[b]) : undefined; if (ov !== undefined) { const v = t === undefined || fait[t] ? -1 : T[t][(T[t].indexOf(A) + 2) % 3], oui = v >= 0 && memo[v] === ov && (num[v] < 0 ? !neuf.has(ov) : neuf.get(ov) === num[v]); C.bit(-26 + vp, oui ? 1 : 0); vp = oui ? 1 : 0; if (oui) { fait[t] = 1; if (num[v] < 0) { reprendre(v, ov); inv.push(v); } triangle(a, b, num[v]); continue; } } if (avant) { apres.push([a, b, c]); continue; } const cx = 400 + ctx % 5 * 49 + Math.min(6, D[a]) * 7 + Math.min(6, D[b]); if (t === undefined || fait[t]) { C.pos(cx, 0); ctx = (ctx * 5) % 25; continue; }
      const T0 = T[t], k = T0.indexOf(A), v = T0[(k + 2) % 3]; fait[t] = 1; let s, w = num[v]; if (w < 0) { s = 1; } else if (suiv.get(b) === w && w !== a) s = 2; else if (prec.get(a) === w && w !== b) s = 3; else s = 4; C.pos(cx, s); ctx = (ctx * 5 + s) % 25; if (s === 1) { const p = [0, 1, 2].map(k => R[a][k] + R[b][k] - R[c][k]), q = uni([0, 1, 2].map(k => (N[a][k] + N[b][k]) - PN * N[c][k])); sommet(v, p, q, avecUv ? [0, 1].map(k => U[a][k] + U[b][k] - U[c][k]) : 0, [a, b], (() => { const x = long2(a, b), y = long2(b, c), z = long2(c, a); return x >= y && x >= z ? 0 : y > z ? 1 : 2; })()); w = num[v]; inv.push(v); } else if (s === 4) C.pos(42, R.length - 1 - w); triangle(a, b, w); }
    // d'abord un triangle d'avant, s'il en reste un que rien n'a encore touché
    while (repris < T.length && (fait[repris] || T[repris].some(v => memo[v] < 0 || num[v] >= 0 || neuf.has(memo[v])) || V.aretes.get(memo[T[repris][0]] * M + memo[T[repris][1]]) !== memo[T[repris][2]])) repris++; if (avant) { C.bit(-23, repris < T.length ? 1 : 0); if (repris < T.length) { const t = T[repris]; fait[repris] = 1; C.pos(46, memo[t[0]]); for (const v of t.slice(1)) C.ent(47, memo[v] - memo[t[0]]); for (const v of t) { reprendre(v, memo[v]); inv.push(v); } triangle(...t.map(v => num[v])); continue; } avant = false; for (const x of apres) file.push(x); continue; }
    while (reste < T.length && fait[reste]) reste++; if (reste >= T.length) { C.bit(-19, 0); break; } C.bit(-19, 1); fait[reste] = 1; const t = T[reste], W = []; for (const v of t) { if (num[v] < 0) { C.bit(-20, 1); const d = W.length ? [R[W.at(-1)], N[W.at(-1)], U[W.at(-1)]] : R.length ? [R.at(-1), N.at(-1), U.at(-1)] : dern; sommet(v, d[0], d[1], d[2] || [0, 0], []); inv.push(v); } else { C.bit(-20, 0); C.pos(42, R.length - 1 - num[v]); } W.push(num[v]); } triangle(...W); }
  inv.forEach((v, i) => { V.cles.set(cles[v], depart + i); V.R.push(R[i]); V.N.push(N[i]); V.U.push(U[i] || [0, 0]); }); TR.forEach(([a, b, c]) => { for (const [x, y, z] of [[a, b, c], [b, c, a], [c, a, b]]) V.aretes.set((depart + x) * M + depart + y, depart + z); });
  premier = R[0] || der; return inv;
}

/* ── Les mêmes sommets ailleurs : un collier posé sur un pull plus épais, une cape sur une jupe plus large ── */
export const PAS_ECART = 2e-4;
export function ecarts(C, ordre, base, G, avant, k) { // k : ce que vaut l'écart précédent, prolongé ; avant : [écart d'avant, celui d'avant encore]
  const D = new Int32Array(ordre.length * 3); let av = [0, 0, 0]; ordre.forEach((o, i) => { for (let j = 0; j < 3; j++) { const v = rd((G.pos[o * 3 + j] - base.pos[o * 3 + j]) / PAS_ECART), p = avant[0] ? avant[0][i * 3 + j] + (avant[1] ? Math.floor((avant[0][i * 3 + j] - avant[1][i * 3 + j]) * k + .5) : 0) : 0, e = v - p, q = e - av[j]; C.ent(300 + j * 3 + gr(av[j]), q); av[j] = e; D[i * 3 + j] = v; } }); return D;
}
