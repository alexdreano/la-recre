// Coiffures : des mèches qui tombent en suivant la tête, les épaules et le dos.
import { clamp, lerp, sstep, hyp, curve, polygonize, Geo, grad, rng, TAU, ell } from './sdf.js';
import { bodyHair, headD, HC, MOD, duvetG } from './body.js';
const [X0, Y0, Z0] = HC, P2 = Math.PI / 2;
export const headN = (x, y, z) => headD(x, y, z, false, false);
let OV = 0; const coll = (x, y, z) => Math.min(headN(x, y, z), bodyHair(x, y, z) - OV * sstep(1.44, 1.37, y));
const zl = curve([-.16, -.13], [-.115, -.095], [-.085, -.05], [-.055, -.012], [-.02, .022], [.02, .046], [.05, .066], [.072, .083], [.088, .105], [.10, .16]);
const g5 = [0, 0, 0, 0, 0], norm = v => { const l = hyp(...v) || 1; return v.map(a => a / l); };
export function onHead(d, off = 0) { // projection depuis le centre dans une direction
  d = norm(d); let r = .2; for (let i = 0; i < 9; i++) r -= headN(X0 + d[0] * r, Y0 + .02 + d[1] * r, Z0 + d[2] * r) - off; return [X0 + d[0] * r, Y0 + .02 + d[1] * r, Z0 + d[2] * r];
}
function march({ p, d, len, off = .01, g = .25, comb, step = .011, behind = 0, cutY = -9, stop }) {
  p = [...p]; d = norm(d); const P = [[...p]], N = []; grad(headN, ...p, g5); let n = g5.slice(0, 3); N.push(n);
  for (let s = 0; s < len; s += step) {
    const c = comb ? comb(p) : [0, 0, 0];
    d = norm([d[0] * (1 - g) + c[0], d[1] * (1 - g) - g + c[1], d[2] * (1 - g) + c[2]]);
    for (let i = 0; i < 3; i++) p[i] += d[i] * step;
    if (behind !== null) { const m = Math.max(zl(p[1] - Y0), -.03) + behind, w = sstep(-.085, -.03, p[1] - Y0); if (p[2] > m && w > 0) p[2] = lerp(p[2], m, w * .8); }
    let q = coll(...p);
    if (q < off + .025) { grad(coll, ...p, g5); n = norm([lerp(n[0], g5[0], .6), lerp(n[1], g5[1], .6), lerp(n[2], g5[2], .6)]); if (q < off) { for (let i = 0; i < 3; i++) p[i] += g5[i] * (off - q); const k = d[0] * g5[0] + d[1] * g5[1] + d[2] * g5[2]; if (k < 0) d = d.map((v, i) => v - g5[i] * k); } }
    P.push([...p]); N.push([...n]); if (p[1] < cutY || stop?.(p)) break;
  }
  for (let q = 0; q < 5; q++) for (const A of [P, N]) { let a = A[0]; for (let i = 1; i < A.length - 1; i++) { const b = A[i], c = A[i + 1]; A[i] = b.map((v, j) => v * .5 + (a[j] + c[j]) * .25); a = b; } } // tombé souple
  return { P, N };
}
const frame = (P, N, i) => { const a = P[Math.max(i - 1, 0)], b = P[Math.min(i + 1, P.length - 1)], t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), n = N[i]; return [t, norm([t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]]), n]; };
function lock(G, { P, N }, w, { flat = .34, sh = 1, wave = 0, freq = 60, ph = 0, curl = 0, turns = 0, seg = 7, tipA = .55, point = 1, u = 0, wide = 1, start = .5 } = {}) {
  if (curl) { const Q = [], M = [], n = P.length * 2; for (let k = 0; k < n; k++) { const f = k / (n - 1) * (P.length - 1), i = Math.min(f | 0, P.length - 2), t = f - i, F = frame(P, N, i), r = curl * sstep(.12, .4, k / n), a = ph + k / n * turns * TAU; Q.push([0, 1, 2].map(j => lerp(P[i][j], P[i + 1][j], t) + (F[1][j] * Math.cos(a) + F[2][j] * (Math.sin(a) + .9)) * r)); M.push([0, 1, 2].map(j => F[1][j] * Math.cos(a) + F[2][j] * Math.sin(a))); } P = Q; N = M; }
  else if (wave) P = P.map((p, i) => { const F = frame(P, N, i), s = i * .011, r = wave * sstep(.06, .22, s); return p.map((v, j) => v + F[1][j] * Math.sin(s * freq + ph) * r + F[2][j] * (Math.cos(s * freq + ph) + 1) * r * .5); });
  G.tube(P, t => w * lerp(start, 1, clamp(t * 7)) * lerp(1, wide, t) * Math.sqrt(Math.max(.0004, 1 - Math.pow(t, point < 1 ? 9 : 4.5))), { flat, seg, normals: N, uu: .8, tip: tipA > 1 ? null : t => sstep(tipA, .98, t), sh: t => sh * lerp(.72, 1, sstep(0, .3, t)) });
  for (let i = G.n - P.length * (seg + 1); i < G.n; i++) G.uv[i * 2] += u;
}
function capGeo(G, T, off = .008, sh = .8, ridge = .0012, cut = 0) {
  const m = polygonize((x, y, z) => headN(x, y, z) - off, [-.13, 1.47, -.15, .13, 1.80, .14], .0055, [{ g: (x, y, z) => (z - Z0) - zl(y - Y0) + cut }]);
  m.uv = []; for (let i = 0; i < m.pos.length; i += 3) {
    const p = [m.pos[i], m.pos[i + 1], m.pos[i + 2]], t = T.length > 1 ? T[p[0] < 0 ? 1 : 0] : T[0], a = norm([t[0] - X0, t[1] - Y0 - .01, t[2] - Z0]), b = norm(Math.abs(a[1]) > .8 ? [0, -a[2], a[1]] : [a[2], 0, -a[0]]), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const q = [p[0] - X0, p[1] - Y0 - .01, p[2] - Z0], A = Math.atan2(q[0] * c[0] + q[1] * c[1] + q[2] * c[2], q[0] * b[0] + q[1] * b[1] + q[2] * b[2]);
    m.uv.push(Math.abs(A) / TAU * 8, Math.acos(clamp((q[0] * a[0] + q[1] * a[1] + q[2] * a[2]) / (hyp(...q) || 1), -1, 1)) * 1.5); const r = ridge * Math.sin(Math.abs(A) * 46); for (let k = 0; k < 3; k++) m.pos[i + k] += m.nor[i + k] * r;
  }
  G.add(m, sh);
}
// cheveux lâchés
function down(G, R, { len, cutY = -9, part = 0, wave = 0, curl = 0, w = .021, off = .012, back = .55, n = 12, behind = .004, flat = .34, only = 0, tipJ = .035, wide = 1.1, point = 1, g = .22, front = 6 }) {
  const opt = (sh, k) => ({ sh: sh * (.9 + R() * .2), wave: wave * (.8 + R() * .4), freq: 48 + R() * 10, ph: curl ? R() * TAU : k * .5 + R() * .7, curl, flat, turns: len * 14, u: R(), wide, point });
  for (const L of only ? [1] : [0, 1]) {
    const O = L ? off : off * .5;
    if (!only) for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const f = (i + (L ? 0 : .5)) / (n - 1), z = lerp(.104, -.055, Math.pow(f, 1.1)), p = onHead([part + s * .0012, lerp(.078, .118, clamp(f * 3)), z], O + .003);
      const m = march({ p, d: [s, .05, -back * (1 - f) * .9 - .05], len: len + .08 - R() * tipJ, off: O + R() * .004, g, behind: behind + (L ? .004 : 0) + (L && i < front ? .022 - i * .003 : 0), cutY: cutY + R() * tipJ, comb: q => q[1] > Y0 - (i < front ? .055 : .1) ? [0, 0, -.10 * (1 - f)] : q[1] < 1.2 ? [0, 0, 0] : i < front && L ? [s * -.02, 0, (q[1] > 1.36 ? .17 : .02) * sstep(.10, .06, q[2])] : [s * -.05, 0, -.30 * sstep(-.115, -.06, q[2])] });
      lock(G, m, w * (i ? 1 : .8), opt(L ? 1 : .74, f * 9 + s));
    }
    const nb = Math.round(n * 1.35);
    for (let i = 0; i < nb; i++) {
      const a = lerp(-1.75, 1.75, (i + (L ? .5 : 0)) / (nb - .5)), p = onHead([part * .5 + Math.sin(a) * .012, .12, -.055 - Math.cos(a) * .012], O);
      lock(G, march({ p, d: [Math.sin(a), 0, -Math.cos(a)], len: len + .03 - R() * tipJ, off: O + R() * .004, g, behind, cutY: cutY + R() * tipJ }), w * 1.08, opt(L ? 1 : .74, a * 4));
    }
  }
}
// cheveux tirés vers un point d'attache
function pull(G, R, Ts, { n = 44, w = .0112, off = .0085 } = {}) {
  n = Math.round(n * 1.7); w *= .74;
  Ts.forEach((T, ti) => {
    const s = Ts.length > 1 ? (ti ? -1 : 1) : 0, tn = onHead([T[0] - X0, T[1] - Y0 - .02, T[2] - Z0]);
    for (let i = 0; i < n; i++) {
      let y, x, z; const f = (i + .5) / n; // racines : ligne des cheveux
      if (s) { const a = lerp(.03, Math.PI - .03, f), yy = lerp(.084, -.105, a / Math.PI); y = yy; z = zl(yy) - .003; x = s * .09 * Math.sin(Math.min(a * 1.25, P2)) + s * .004; if (f > .8) { y = -.105; z = -.10; x = s * lerp(.06, .004, (f - .8) / .2); } }
      else { const a = f * TAU - Math.PI, b = Math.abs(a) / Math.PI; y = lerp(.084, -.108, Math.pow(b, 1.0)); z = zl(y) - .003; x = Math.sign(a) * .1 * Math.sin(Math.min(b * 3.4, P2)); if (b > .82) { y = -.108; z = -.1; x = Math.sign(a) * lerp(.07, 0, (b - .82) / .18); } }
      const p = onHead([x, y - .02 + (R() - .5) * .005, z + (R() - .5) * .004], off * .5), low = !s && T[1] < Y0 - .05 && Math.abs(T[0]) > .04, far = q => low ? sstep(.03, -.03, q[0] * Math.sign(T[0])) : 0; // tresse de côté : on passe par la nuque, jamais devant le visage
      const m = march({ p, d: far(p) > .3 ? [0, -.1, -1] : [tn[0] - p[0], tn[1] - p[1], tn[2] - p[2]], len: low ? .42 : .34, off: off + R() * .002, g: 0, behind: low ? .002 : null, comb: q => { const e = far(q) * sstep(-.13, -.05, q[2] - Z0), v = norm([tn[0] - q[0], tn[1] - q[1], tn[2] - q[2]]); return [v[0] * .8 * (1 - e), v[1] * .8 * (1 - e * .4), lerp(v[2] * .8, -1.1, e)]; }, stop: q => hyp(q[0] - tn[0], q[1] - tn[1], q[2] - tn[2]) < .013 });
      const k = m.P.length; G.tube(m.P, t => w * lerp(1.2, .55, t) * Math.min(1, .05 + Math.sqrt(t * 2.2)), { flat: .4, normals: m.N, uu: .5, sh: .9 + R() * .16 }); for (let j = G.n - k * 8; j < G.n; j++) G.uv[j * 2] += R() * 0 + i * .37;
    }
  });
}
function fringe(G, R, type, part = 0) {
  if (type === 'sans') return;
  const n = type === 'droite' ? 13 : 9;
  for (const L of [0, 1]) for (let i = 0; i < n; i++) {
    const f = (i + L * .5) / (n - .5), a = lerp(-1, 1, f); let p, d, len, comb;
    if (type === 'droite') { p = onHead([a * .040, .105, .050], .011 + L * .004); d = [a * .55, -.1, 1]; len = .098 + .030 * a * a - R() * .006; comb = q => [a * .05, 0, 0]; }
    else { p = onHead([-.034 + a * .008, .112, .052 - f * .05], .012 + L * .004); d = [.8 + f * .3, 0, .62 - f * .55]; len = .118 + .03 * f; comb = q => [.15, .03, q[0] > .045 ? -.2 : 0]; }
    lock(G, march({ p, d, len, off: .010 + L * .005, g: type === 'droite' ? .2 : .11, behind: null, comb, step: .007, stop: q => type !== 'droite' && q[1] < Y0 + .034 && Math.abs(q[0]) < .084 }), .0125, { sh: (L ? 1 : .8) * (.93 + R() * .14), tipA: 2, u: R(), point: type === 'droite' ? .5 : 1 });
  }
  if (type === 'cote') for (let i = 0; i < 5; i++) lock(G, march({ p: onHead([-.038, .112, .05 - i * .012], .012), d: [-1, -.1, .2 - i * .15], len: .12, off: .012, g: .24, behind: .016, step: .008 }), .0125, { sh: .95 + R() * .1, tipA: 2, u: R() });
}
function tail(G, R, T, dir, { len, n = 26, w = .017, wave = 0, curl = 0, spread = .02, g = .16, wide = 1.15 }) {
  const D = norm(dir), b = norm([D[1] + .01, -D[0], .3]), c = [D[1] * b[2] - D[2] * b[1], D[2] * b[0] - D[0] * b[2], D[0] * b[1] - D[1] * b[0]];
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, r = Math.sqrt((i + .5) / n), o = [0, 1, 2].map(k => b[k] * Math.cos(a) * r + c[k] * Math.sin(a) * r), p = T.map((v, k) => v + o[k] * .012);
    const m = march({ p, d: D.map((v, k) => v + o[k] * .75), len: len * (1 - .16 * R() - .1 * (1 - r)), off: .014 + r * spread, g, behind: null, step: .012 });
    if (r > .5) m.N = m.N.map((q, k) => norm([lerp(o[0], q[0], .35), lerp(o[1], q[1], .35) + .01, lerp(o[2], q[2], .35)])); lock(G, m, w, { flat: .42, sh: .82 + R() * .26, wave, freq: 42, ph: r + R() * .5, curl, turns: len * 11, u: R(), wide, start: .55 });
  }
}
const band = (B, T, dir, r = .017) => { const D = norm(dir), b = norm([D[1] + .01, -D[0], .3]), c = [D[1] * b[2] - D[2] * b[1], D[2] * b[0] - D[0] * b[2], D[0] * b[1] - D[1] * b[0]], L = []; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; L.push(T.map((v, k) => v + D[k] * .008 + (b[k] * Math.cos(a) + c[k] * Math.sin(a)) * r)); } B.tube(L, .0062, { closed: true, seg: 8 }); };
function bun(G, R, C, r, axis) {
  const D = norm(axis), b = norm([D[1] + .01, -D[0], .3]), c = [D[1] * b[2] - D[2] * b[1], D[2] * b[0] - D[0] * b[2], D[0] * b[1] - D[1] * b[0]];
  G.sphere(...C, r * .86, { nu: 24, nv: 16, sh: .6 });
  for (let k = 0; k < 9; k++) { // spirale enroulée
    const L = [], N = [], t0 = k / 9 * TAU; for (let i = 0; i <= 34; i++) { const t = i / 34, a = t0 + t * 3.6, e = lerp(-1.05, 1.32, t), q = [0, 1, 2].map(j => D[j] * Math.sin(e) + (b[j] * Math.cos(a) + c[j] * Math.sin(a)) * Math.cos(e)); L.push(C.map((v, j) => v + q[j] * r)); N.push(q); }
    G.tube(L, t => r * .36 * Math.sin(Math.PI * clamp(t * .9 + .08)), { flat: .5, normals: N, sh: .88 + R() * .22, tip: t => sstep(.5, 1, t) }); for (let j = G.n - 280; j < G.n; j++) G.uv[j * 2] += k * .3;
  }
}
function braid(G, B, R, T, dir, len, r = .0155, opt = {}) {
  const m = march({ p: T, d: dir, len, off: .021, g: .2, behind: null, step: .006, ...opt }), n = m.P.length, C = m.P.map((p, i) => { const q = [0, 0, 0]; let c = 0; for (let k = Math.max(0, i - 5); k <= Math.min(n - 1, i + 5); k++, c++) for (let j = 0; j < 3; j++) q[j] += m.P[k][j]; return q.map(v => v / c); });
  for (let k = 0; k < 3; k++) {
    const L = [], N = []; for (let i = 0; i < n; i++) { const F = frame(C, m.N, i), t = i / n, a = i * .006 * 88 + k * TAU / 3, s = r * lerp(1, .68, t) * (t < .06 ? t / .06 * .7 + .3 : 1); L.push(C[i].map((v, j) => v + F[1][j] * Math.sin(a) * s * .95 + F[2][j] * Math.sin(2 * a) * s * .5)); N.push(F[2]); }
    G.tube(L, t => r * .86 * lerp(1, .66, t) * (t < .05 ? .6 + t * 8 : 1), { seg: 9, flat: .85, normals: N, tip: t => sstep(.5, 1, t), sh: .9 + k * .07 });
  }
  const e = C[n - 1], f = frame(C, m.N, n - 1)[0]; band(B, e.map((v, j) => v - f[j] * .012), f, r * .82);
  tail(G, R, e, f, { len: .06, n: 9, w: .008, spread: .012, wide: .8 });
}
const S = (x, y, z) => { const p = onHead([x, y - .02, z], .012); return p; };

export const HAIRS = {
  lisse: ['Longs lisses', (G, B, R) => { capGeo(G, [S(0, .14, -.02)]); down(G, R, { len: .56, cutY: 1.13, point: .5 }); }],
  ondule: ['Longs ondulés', (G, B, R) => { capGeo(G, [S(0, .14, -.02)]); down(G, R, { len: .60, cutY: 1.10, wave: .0085, w: .023, part: .028, off: .014, wide: 1.25 }); }],
  boucle: ['Longs bouclés', (G, B, R) => { capGeo(G, [S(0, .14, -.02)], .011); down(G, R, { len: .46, cutY: 1.2, curl: .0145, w: .0105, off: .012, n: 17, part: .02, flat: .62, front: 6, g: .2 }); }],
  carre: ['Carré', (G, B, R) => { capGeo(G, [S(0, .14, -.02)]); down(G, R, { len: .30, cutY: 1.475, w: .021, part: .02, behind: .018, off: .014, back: .3, tipJ: .012, point: .5 }); }],
  court: ['Court', (G, B, R) => { capGeo(G, [S(0, .14, -.02)], .010); for (const L of [0, 1]) for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, fr = Math.cos(a) > .5, p = onHead([.02 + Math.sin(a) * .008, .12, -.03 + Math.cos(a) * .008], .012 + L * .004); lock(G, march({ p, d: [Math.sin(a) + .25 * fr, 0, Math.cos(a)], len: fr ? .06 : (L ? .19 : .235) * (.82 + R() * .22), off: .011 + L * .007, g: .2, behind: fr ? null : .014, comb: q => [fr ? .12 : 0, 0, 0], step: .009 }), .0165, { sh: (L ? 1 : .8) * (.9 + R() * .2), u: R(), tipA: fr ? 2 : .6 }); } }],
  queue: ['Queue haute', (G, B, R) => { const T = S(0, .135, -.075), d = [0, .75, -1]; capGeo(G, [T]); pull(G, R, [T], { n: 64 }); const t = T.map((v, i) => v + norm(d)[i] * .012); band(B, t, d); tail(G, R, t, d, { len: .50, n: 30, wave: .006 }); }],
  couettes: ['Couettes', (G, B, R) => { const T = [1, -1].map(s => S(s * .10, .055, -.035)); capGeo(G, T); pull(G, R, T); T.forEach((p, i) => { const s = i ? -1 : 1, d = [s, .32, -.12], t = p.map((v, k) => v + norm(d)[k] * .008); band(B, t, d, .015); tail(G, R, t, d, { len: .37, n: 20, w: .0165, wave: .008, g: .17 }); }); }],
  nattes: ['Deux nattes', (G, B, R) => { const T = [1, -1].map(s => S(s * .088, -.07, -.055)); capGeo(G, T); pull(G, R, T); T.forEach((p, i) => { const s = i ? -1 : 1; braid(G, B, R, p.map((v, k) => v + [s * .012, -.004, .0][k]), [s * .5, -.6, .35], .36, .0165, { comb: q => q[1] > 1.36 ? [s * .05, 0, .10] : [0, 0, .02] }); }); }],
  tresse: ['Tresse de côté', (G, B, R) => { const T = S(.075, -.085, -.07); capGeo(G, [T]); pull(G, R, [T], { n: 64 }); braid(G, B, R, T.map((v, k) => v + [.012, -.006, .004][k]), [.4, -.5, .4], .44, .0205, { comb: q => q[1] > 1.36 ? [.04, 0, .13] : [-.02, 0, .02] }); }],
  chignon: ['Chignon', (G, B, R) => { const T = S(0, .15, -.05), d = [0, 1, -.42]; capGeo(G, [T]); pull(G, R, [T], { n: 64 }); band(B, T.map((v, i) => v + norm(d)[i] * .003), d, .028); bun(G, R, T.map((v, i) => v + norm(d)[i] * .038), .046, d); }],
  macarons: ['Macarons', (G, B, R) => { const T = [1, -1].map(s => S(s * .078, .115, -.02)); capGeo(G, T); pull(G, R, T); T.forEach((p, i) => { const d = [i ? -.7 : .7, .9, -.1]; band(B, p, d, .022); bun(G, R, p.map((v, k) => v + norm(d)[k] * .028), .036, d); }); }],
  demi: ['Mi-attachés', (G, B, R) => { const T = S(0, .11, -.10), d = [0, .3, -1]; capGeo(G, [T]); down(G, R, { len: .54, cutY: 1.13, wave: .006, w: .022, behind: -.012, back: .8, wide: 1.2 }); for (const s of [-1, 1]) for (let i = 0; i < 14; i++) { const y = lerp(.086, .0, i / 13), p = onHead([s * lerp(.006, .1, Math.pow(i / 13, .8)), y - .02, zl(y) - .002], .015); const m = march({ p, d: [T[0] - p[0], T[1] - p[1], T[2] - p[2]], len: .3, off: .024, g: 0, behind: null, comb: q => norm([T[0] - q[0], T[1] - q[1], T[2] - q[2]]).map(v => v * .7), stop: q => hyp(q[0] - T[0], q[1] - T[1], q[2] - T[2]) < .02 }); lock(G, m, .0125, { flat: .45, tipA: 2, sh: .92 + R() * .16, u: R(), point: .5 }); } const t = T.map((v, i) => v + norm(d)[i] * .018); band(B, t, d, .014); tail(G, R, t, d, { len: .24, n: 14, w: .013, wave: .005 }); }],
  afro: ['Afro', (G, B, R) => {
    const C = [0, Y0 + .052, Z0 - .034]; capGeo(G, [S(0, .14, -.02)], .014, .7); const f = (x, y, z) => ell(x - C[0], y - C[1], z - C[2], .158, .145, .142); G.add(polygonize((x, y, z) => f(x, y, z), [-.2, 1.45, -.22, .2, 1.86, .15], .012, [{ g: (x, y, z) => (z - Z0) - zl(y - Y0) - .01 }]), .55);
    for (let i = 0; i < 560; i++) { const y = 1 - 2 * (i + .5) / 560, a = i * 2.39996, r = Math.sqrt(1 - y * y), n = [Math.cos(a) * r, y, Math.sin(a) * r], p = [C[0] + n[0] * .150, C[1] + n[1] * .137, C[2] + n[2] * .134]; if (p[2] - Z0 > zl(p[1] - Y0) + .018 || p[1] < Y0 - .098) continue; const u = norm([n[1] + .1, -n[0], .2]), v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], L = [], ph = R() * TAU, q = .8 + R() * .5; for (let k = 0; k <= 15; k++) { const t = k / 15, b = ph + t * 2.1 * TAU, e = .0135 * q * lerp(1, .55, t); L.push(p.map((w, j) => w + n[j] * t * .026 * q + (u[j] * Math.cos(b) + v[j] * Math.sin(b)) * e)); } G.tube(L, t => .0058 * (1 - t * .45), { seg: 5, sh: .8 + R() * .35, tip: t => sstep(.25, -.7, n[1]) * (.55 + t * .45) }); }
  }],
  // ---- coiffures du personnage homme
  ras: ['Très court', (G, B, R) => { capGeo(G, [S(0, .14, -.02)], .0042, .8, .0003); }, 'h'],
  brosse: ['En brosse', (G, B, R) => { capGeo(G, [S(0, .14, -.02)], .0060, .72, .0004); semer(420, R, (d, p, i) => { if (d[1] < .28) return; const h = lerp(.016, .036, sstep(.3, .75, d[1])) * (.85 + R() * .3) * (d[2] > .2 ? 1.15 : 1), v = norm([d[0] * .5 + (R() - .5) * .2, 1, d[2] * .5 + .1 + (R() - .5) * .2]); G.tube([0, .5, 1].map(t => p.map((q, k) => q + v[k] * h * t)), t => .0052 * (1 - t * .8), { seg: 5, sh: .85 + R() * .3, tip: t => t }); }); }, 'h'],
  cote: ['Raie de côté', (G, B, R) => { capGeo(G, [S(.05, .12, -.02)], .0075, .75, .0006);
    for (const L of [0, 1]) { for (let i = 0; i < 17; i++) { const f = i / 16, p = onHead([.047, .100, lerp(.074, -.085, f)], .010 + L * .005); lock(G, march({ p, d: [-1, .55, .30 * (1 - f)], len: lerp(.215, .23, f) - L * .03 + R() * .014, off: .010 + L * .005 + .006 * (1 - f), g: .20, behind: .010, step: .008, comb: q => [0, 0, q[0] < -.02 ? -.22 * (1 - f) : 0] }), .0160, { sh: (L ? 1 : .8) * (.9 + R() * .2), u: R(), tipA: .75 }); }
      for (let i = 0; i < 12; i++) { const f = i / 11, p = onHead([.052, .098, lerp(.066, -.085, f)], .008); lock(G, march({ p, d: [1, 0, -.35], len: .115 - L * .02, off: .008 + L * .003, g: .22, behind: -.004, step: .008, comb: () => [0, 0, -.18] }), .0140, { sh: (L ? .98 : .8) * (.92 + R() * .16), u: R() }); }
      } nuque(G, R, .085);
    { } }, 'h'],
  banane: ['Banane', (G, B, R) => { const T = S(0, -.035, -.11); capGeo(G, [T], .0075, .75, .0008); pull(G, R, [S(.012, .035, -.11), S(-.012, .035, -.11)], { n: 40, off: .0075 });
    nuque(G, R, .10);
    for (const L of [0, 1, 2]) for (let i = 0; i < 13; i++) { const a = lerp(-1, 1, (i + L * .3) / 12.6), p = onHead([a * .062, .088 - .020 * a * a, .074 - L * .024], .006), h = (.050 - L * .008) * (1 - .32 * a * a) * (.94 + R() * .12), Q = [], N = []; for (let k = 0; k <= 18; k++) { const t = k / 18, b = t * 2.7; Q.push([p[0] * (1 - t * .25), p[1] + h * Math.sin(Math.min(b, 1.75)) * (1 - .30 * sstep(.6, 1, t)) + .012 * t, p[2] + .014 * Math.sin(t * 5) * (1 - t) - .118 * Math.pow(t, 1.35)]); N.push(norm([a * .4, Math.sin(b * .7) + .1, Math.cos(b)])); } lock(G, { P: Q, N }, .0150, { flat: .55, sh: (1 - L * .06) * (.92 + R() * .16), u: R(), start: .8, tipA: .7 }); } }, 'h'],
  petard: ['En pétard', (G, B, R) => { capGeo(G, [S(0, .14, -.02)], .010, .62); semer(92, R, (d, p, i) => { const f = d[2] > .25, h = sstep(-.35, .55, d[1]), l = lerp(.055, .098, h) * (.8 + R() * .4), v = norm([d[0] * 1.15 + (f ? .30 : 0), lerp(-.85, .62, h), d[2] * .8 + (f ? .05 : -.12)]), Q = [], N = [], w = .0285 + R() * .007; for (let k = 0; k <= 10; k++) { const t = k / 10; Q.push(p.map((q, j) => q + v[j] * l * t + d[j] * .012 * Math.sin(t * 2.4) + (j === 1 ? .012 * t * t * (h > .5 ? 1 : 1.6) : 0))); N.push(d); } G.tube(Q, t => w * Math.pow(1 - t, .75) + .0004, { seg: 6, flat: .5, normals: N, sh: .82 + R() * .32, tip: t => sstep(.55, 1, t) }); }); }, 'h'],
  bouclettes: ['Boucles courtes', (G, B, R) => { capGeo(G, [S(0, .14, -.02)], .012, .6); friser(G, R, 330, .0125, .030, .0052, 1.7); }, 'h'],
  afroc: ['Crépus courts', (G, B, R) => { capGeo(G, [S(0, .14, -.02)], .011, .62); friser(G, R, 760, .0060, .017, .0034, 1.6); }, 'h'],
  milong: ['Mi-longs', (G, B, R) => { capGeo(G, [S(0, .14, -.02)]); down(G, R, { len: .27, cutY: 1.465, w: .019, part: .012, wave: .0065, behind: -.004, off: .012, back: .8, tipJ: .03, front: 4 }); }, 'h'],
  locks: ['Locks', (G, B, R) => { capGeo(G, [S(0, .14, -.02)], .010, .6); down(G, R, { len: .30, cutY: 1.43, w: .0066, part: 0, curl: .0040, behind: -.006, off: .013, back: .8, tipJ: .045, n: 19, flat: .95, wide: 1, point: .5, front: 3 }); }, 'h'],
  catogan: ['Catogan', (G, B, R) => { const T = S(0, .020, -.11), d = [0, -.15, -1], t = T.map((v, i) => v + norm(d)[i] * .010); capGeo(G, [T]); pull(G, R, [T], { n: 64 }); band(B, t, d, .014); tail(G, R, t, d, { len: .20, n: 18, w: .013, wave: .004, spread: .010 }); }, 'h'],
  chignonh: ['Petit chignon', (G, B, R) => { const T = S(0, .112, -.085), d = [0, .8, -1]; capGeo(G, [T]); pull(G, R, [T], { n: 64 }); band(B, T.map((v, i) => v + norm(d)[i] * .003), d, .019); bun(G, R, T.map((v, i) => v + norm(d)[i] * .026), .030, d); }, 'h'],
};
// coiffures proposées à chaque personnage ; les autres (longs lisses, afro...) vont aux deux
const COMMUNES = ['court', 'lisse', 'ondule', 'demi', 'afro'];
export const coiffures = m => Object.keys(HAIRS).filter(k => m === 'h' ? HAIRS[k][2] === 'h' || COMMUNES.includes(k) : HAIRS[k][2] !== 'h').sort((a, b) => m === 'h' ? (HAIRS[b][2] === 'h') - (HAIRS[a][2] === 'h') : 0);
// arrière de la tête, court et plaqué, du sommet à la nuque
function nuque(G, R, y0) { for (const L of [0, 1, 2]) for (let i = 0; i < 17; i++) { const a = lerp(-1.42, 1.42, (i + L * .33) / 16.7), y = y0 - L * .040, p = onHead([Math.sin(a) * .1, y - .02, -Math.cos(a) * .1 + .01 * (2 - L)], .006); lock(G, march({ p, d: [Math.sin(a) * .2, -1, -Math.cos(a) * .2], len: .096 - L * .016 + R() * .012, off: .0085 - L * .001, g: .1, behind: null, step: .008 }), .0150, { sh: .86 + R() * .24, u: R(), start: .8 }); } }
// points répartis sur le cuir chevelu
function semer(n, R, f) { for (let i = 0; i < n; i++) { const y = 1 - 1.62 * (i + .5) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y), d = [Math.cos(a) * r, y, Math.sin(a) * r], p = onHead(d, .003); if (p[2] - Z0 > zl(p[1] - Y0) - .004 || p[1] < Y0 - .104) continue; f(d, p, i); } }
function friser(G, R, n, r, h, w, tours) { semer(n, R, (d, p) => { const u = norm([d[1] + .1, -d[0], .2]), v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], ph = R() * TAU, q = .8 + R() * .5, k0 = lerp(.45, 1, sstep(-.5, .35, d[1])), L = []; for (let k = 0; k <= 12; k++) { const t = k / 12, b = ph + t * tours * TAU, e = r * q * k0 * lerp(1, .5, t); L.push(p.map((c, j) => c + d[j] * (.004 + t * h * q * k0) + (u[j] * Math.cos(b) + v[j] * Math.sin(b)) * e)); } G.tube(L, t => w * k0 ** .4 * (1 - t * .45), { seg: 5, sh: .78 + R() * .36, tip: t => t * .5 }); }); }

// ---------------------------------------------------------------- barbes et moustaches
export const BARBES = { sans: 'Sans barbe', naissante: 'Barbe naissante', moustache: 'Moustache', guidon: 'Moustache recourbée', bouc: 'Bouc', courte: 'Barbe courte', longue: 'Grande barbe' };
const visage = (x, y, z) => headD(x, y, z, false, true), bCache = new Map();
export function buildBarbe(id) {
  if (id === 'sans' || id === 'naissante' || !BARBES[id]) return null; if (bCache.has(id)) return bCache.get(id);
  const G = new Geo(), R = rng(31), long = id === 'longue', plein = long || id === 'courte', mous = (x, y) => Math.max(duvetG(x, y), -.0660 - y, x - .036 - (y + .066) * -.3), menton = (x, y) => Math.max(duvetG(x, y), y + .060, x - .033 + Math.max(0, -.085 - y) * .25);
  const zone = plein ? duvetG : id === 'bouc' ? (x, y) => Math.min(mous(x, y), menton(x, y)) : mous, off = plein ? .0075 : .0060;
  const pose = (x, y) => { let z = .16; for (let i = 0; i < 30; i++) { const d = visage(x, Y0 + y, Z0 + z); if (d < .0003) break; z -= d * .9; if (z < -.05) return null; } grad(visage, x, Y0 + y, Z0 + z, g5); return [[x, Y0 + y, Z0 + z], g5.slice(0, 3)]; };
  if (id !== 'guidon') { const e = (x, y) => off * sstep(.001, -.012, zone(Math.abs(x), y - Y0)) + .0005, m = polygonize((x, y, z) => visage(x, y, z) - e(x, y), [-.115, Y0 - .16, Z0 - .02, .115, Y0 + .02, Z0 + .15], .0042, [{ g: (x, y) => zone(Math.abs(x), y - Y0) }, { g: (x, y, z) => .012 - (z - Z0) }]); m.uv = []; for (let i = 0; i < m.pos.length; i += 3) m.uv.push(m.pos[i] * 30, (Y0 - m.pos[i + 1]) * 1.5); G.add(m, .72); }
  const poil = (x, y, l, w, v, courbe = 0) => { const q = pose(x, y); if (!q) return; const [p, n] = q; if (p[2] - Z0 < .022) return; const k = v[0] * n[0] + v[1] * n[1] + v[2] * n[2], d = norm(v.map((a, i) => a - n[i] * k * .8)), Q = [], N = []; for (let i = 0; i <= 7; i++) { const t = i / 7; Q.push(p.map((a, j) => a + n[j] * (off * .5 + .0030 * Math.sin(t * 2.6)) + d[j] * l * t + (j === 2 ? -courbe * t * t : 0))); N.push(n); } G.tube(Q, t => w * Math.sqrt(Math.max(.02, 1 - t ** 3)) * lerp(.7, 1, Math.min(1, t * 4)), { seg: 5, flat: .6, normals: N, sh: .84 + R() * .32, tip: t => t * .8 }); };
  if (id === 'guidon') for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const c = (i - 4) / 4, q = pose(s * .002, -.0535 + c * .005), Q = [], N = []; for (let k = 0; k <= 22; k++) { const t = k / 22, x = .001 + t * .050, y = -.0535 + c * .0055 * (1 - t * .8) - .014 * Math.sin(Math.min(1, t * 1.35) * Math.PI) * .75 + .024 * Math.pow(Math.max(0, t - .55) / .45, 1.6), g = pose(s * Math.min(x, .046), y); Q.push([s * x, Y0 + y, (g ? g[0][2] : q[0][2]) + .006 + .003 * (1 - Math.abs(c)) + .004 * t]); N.push([0, 0, 1]); } G.tube(Q, t => .0042 * (1 - t * .72), { seg: 6, normals: N, sh: .84 + R() * .3 }); }
  else for (let i = 0; i < (plein ? 1700 : 1100); i++) {
    const x = (R() * 2 - 1) * (plein ? .096 : .042), y = -.012 - R() * .118, a = Math.abs(x); if (zone(a, y) > -.0012) continue; const s = Math.sign(x), haut = y > -.0665 && a < .036, bas = sstep(-.070, -.115, y) * sstep(.085, .02, a);
    if (haut) poil(x, y, .013, .0021, [s * 1.1, -.8, .1]); else if (long) poil(x, y, lerp(.016, .092, bas) * (.8 + R() * .35), lerp(.0024, .0046, bas), [x * -2.2 * bas, -1, .22 * bas], -.004 * bas); else poil(x, y, plein ? lerp(.010, .017, bas) : .017, .0022, [s * .1 - x * 3 * bas, -1, .1]);
  }
  const r = { g: G, geo: null }; bCache.set(id, r); return r;
}
export const FRINGES = { sans: 'Sans frange', droite: 'Frange droite', cote: 'Mèche de côté' };
const cache = new Map();
export function buildHair(id, fr, over = 0) {
  OV = over > .04 ? .046 : over > .015 ? .024 : over > .005 ? .009 : 0; const k = MOD + id + fr + OV; if (cache.has(k)) return cache.get(k);
  const G = new Geo(), B = new Geo(), R = rng(77); HAIRS[id][1](G, B, R); fringe(G, R, id === 'court' && fr === 'sans' ? 'cote' : fr);
  const r = { hair: G, bands: B }; if (cache.size > 12) cache.delete(cache.keys().next().value); cache.set(k, r); return r;
}
// Aplatit les cheveux sous un chapeau. lim(x,y,z) = épaisseur maxi autorisée
export function squash(G, lim, ear) {
  const o = Object.assign(new Geo(), G, { pos: G.pos.slice() }), p = o.pos;
  for (let i = 0; i < p.length; i += 3) { if (ear) { const Y = p[i + 1] - Y0, z = Math.abs(p[i + 2] - Z0 + .004), a = Math.abs(p[i]), w = sstep(.05, .02, z) * sstep(-.17, -.11, Y) * sstep(.03, -.012, Y); if (w > 0 && a > .07) p[i] = Math.sign(p[i]) * lerp(a, Math.min(a, .0985 + (a - .0985) * .12), w); } if (!lim) continue; let m = lim(p[i], p[i + 1], p[i + 2]); if (m === Infinity) continue; let d = headN(p[i], p[i + 1], p[i + 2]); if (d <= m) continue; m = m * (.72 + .28 * m / d);
    for (let k = 0; k < 5 && d > m; k++) { const x = p[i] - X0, y = p[i + 1] - Y0 - .02, z = p[i + 2] - Z0, l = hyp(x, y, z), s = Math.max(.3, 1 - (d - m) / l); p[i] = X0 + x * s; p[i + 1] = Y0 + .02 + y * s; p[i + 2] = Z0 + z * s; d = headN(p[i], p[i + 1], p[i + 2]); } }
  return o;
}
// la chevelure, ses élastiques et la frange, à part ; niveau : l'épaisseur du haut sur lequel elle tombe (0 à 3)
export function coiffe(id, fr, niveau) { OV = [0, .009, .024, .046][niveau]; const G = new Geo(), B = new Geo(), F = new Geo(), R = rng(77); HAIRS[id][1](G, B, R); fringe(F, R, id === 'court' && fr === 'sans' ? 'cote' : fr); return [G, B, F]; }
