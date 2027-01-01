// Outils de couture partagés par les vêtements et accessoires.
import { clamp, lerp, sstep, hyp, polygonize, Geo, grad, TAU, capT, cap } from './sdf.js';
import { makeBody, armSide, At, torsoA, torsoB, torsoZ, headD, HC, J, footLocal, Fx, Fz, footD } from './body.js';
export const TOP = [-.45, .80, -.22, .45, 1.50, .24], abs = Math.abs;
const g5 = [0, 0, 0, 0, 0];
export const project = (f, p, off = 0, onlyOut = false) => { p = p.slice(0, 3); for (let i = 0; i < 6; i++) { grad(f, ...p, g5); const s = (g5[4] - off) / Math.max(g5[3], .4); if (onlyOut && s >= 0) break; for (let k = 0; k < 3; k++) p[k] -= g5[k] * s; } grad(f, ...p, g5); return [...p, g5[0], g5[1], g5[2]]; };
export const zAt = (f, x, y, s = 1) => { let z = .34; for (let i = 0; i < 26; i++) { const d = f(x, y, z * s); if (d < .0002) break; z -= d * .9; if (z < -.1) break; } return z * s; };
export const wr = (a = .0016) => (x, y, z) => { const q = x > 0 ? 1.7 : 0; return a * (Math.sin(y * 64 + x * 38 + z * 30 + q) * .6 + Math.sin(y * 31 - x * 70 + 1.3 + q) * .7 + Math.sin(x * 90 + y * 18 - z * 50) * .3) * (.45 + .9 * sstep(.16, 0, abs(y - 1.05)) + .9 * sstep(.16, 0, abs(y - 1.13)) * sstep(.12, .2, abs(x))); };
// découpes
const crewG = (x, y, z, r, cy, cz, kx = 1) => r - hyp(x * kx, Math.min(0, y - cy), z - cz);
export const NECK = {
  rond: () => (x, y, z) => crewG(x, y, z, .066, 1.402, .008), large: () => (x, y, z) => crewG(x, y, z, .098, 1.405, .024, 1.22), bateau: () => (x, y, z) => crewG(x, y, z, .066, 1.392, 0, .62),
  v: (yv = 1.265) => (x, y, z) => Math.max(crewG(x, y, z, .064, 1.402, 0), Math.min((y - yv) * .5 - abs(x), z * 3 + .06, .07 - (y - 1.40))), haut: (h = 1.45) => (x, y) => y - h,
  bustier: (y0 = 1.275, h = .018) => (x, y, z) => y - y0 - (z > 0 ? h * Math.exp(-Math.pow((abs(x) - .045) / .028, 2)) * sstep(0, .05, z) : 0), epaules: (y0 = 1.315) => (x, y, z) => y - y0 + .02 * sstep(.13, 0, abs(x)),
};
export const sleeve = te => te === 0 ? (x, y, z) => armSide(x, y, z) - .006 : (x, y, z) => { const s = armSide(x, y, z); return Math.min(At - te, s) * .22; };
export const strap = c => (x, y, z) => armSide(x, y, z) + c;
export const hem = (yh, w = null) => (x, y, z) => { const s = armSide(x, y, z); return Math.min(yh + (w ? w(x, z) : 0) - y, -s); };
export const open = w => (x, y, z) => Math.min(w(y) - abs(x), z * 4 + .02);
export const cloth = (o, clips, h = .0082, b = TOP) => { const f = makeBody({ droit: o.arm != null, ...o }), m = polygonize(f, b, h, clips.map(c => typeof c === 'function' ? { g: c } : c)); m.f = f; return m; };
export const trim = (G, lines, r, o = {}) => { for (const l of lines || []) if (l.len > .03) G.tube(l.p, r, { closed: l.closed, normals: l.p.map(p => p.slice(3)), seg: 8, ...o }); return G; };
// morceau de tissu plaqué sur le devant
export const patch = (G, f, xy, off, nu = 8, nv = 8, s = 1) => { const z = (x, y) => zAt(f, x, y, s); return G.grid((u, v) => { const [x, y] = xy(u, v), e = Math.min(u, 1 - u, v, 1 - v) < .001 ? off * .2 : off; return [x, y, z(x, y) + s * e]; }, nu, nv, { flip: s > 0 }); };
export const button = (G, f, x, y, r = .0065, s = 1) => { const z = zAt(f, x, y, s); G.sphere(x, y, z + s * .001, r, { sz: .5, nu: 12, nv: 8 }); };
export const line = (G, f, pts, r, off = .001, o = {}) => { const P = pts.map(p => project(f, p, off)); return G.tube(P, r, { normals: P.map(p => p.slice(3)), seg: 7, ...o }); };
export const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1), i));

// jupes
export function skirt(G, { y0 = 1.03, y1 = .5, add = .012, flare = v => .1 * v, n = 0, amp = () => 0, sharp = 0, wave = () => 0, nu = 144, nv = 26, back = 0, ph = 0, y = null }) {
  let circ = (torsoA(.9) + .06) * TAU;
  return G.grid((u, v) => {
    const a = u * TAU, h = lerp(y0, y1, v) + wave(a) * v, Y = Math.max(h, .905), k = sstep(.99, .90, h);
    let s = Math.sin(a * n + ph); if (sharp) s = Math.asin(s * .97) / 1.35; const e = add + flare(v) + s * amp(v), A = torsoA(Y) + e + k * .016, B = torsoB(Y) + e + k * .016;
    return [Math.sin(a) * A, h + (y ? y(a, v) : 0), torsoZ(Y) + Math.cos(a) * B - back * v * v * (1 - Math.cos(a)) * .5];
  }, nu, nv, { wrapU: true, flip: true, uu: circ, vv: y0 - y1, sh: n ? (u, v) => 1 - .3 * clamp(amp(v) / .012) * (.5 - .5 * Math.sin(u * TAU * n + ph)) : undefined });
}
export const ring = (G, y, r, add = .012, o = {}) => { const L = seq(65, t => { const a = t * TAU, A = torsoA(y) + add, B = torsoB(y) + add; return [Math.sin(a) * A, y, torsoZ(y) + Math.cos(a) * B]; }).slice(0, 64); return G.tube(L, r, { closed: true, flat: .32, normals: L.map(p => [p[0], 0, p[2]]), seg: 8, ...o }); };
export const waist = ring;

// noeud papillon (repère local face à +z)
export function bow(G, p, s, m = [1, 0, 0, 0, 1, 0, 0, 0, 1], tails = true) {
  const o = G.n;
  for (const q of [-1, 1]) {
    G.grid((u, v) => { const a = u * TAU, t = v, w = .30 + .62 * Math.sin(Math.min(1, t * 1.25) * 1.75), th = .30 * Math.sin(Math.PI * Math.min(1, t * .92 + .06)); return [q * (t * 1.1 + .08), Math.sin(a) * w * .62 * (1 + .12 * Math.sin(a * 3)) + t * .12, Math.cos(a) * th + .1 * Math.sin(t * 3)]; }, 20, 12, { wrapU: true, flip: q > 0 });
    if (tails) G.grid((u, v) => [q * (.08 + v * .55 + (u - .5) * (.22 + v * .28)), -.1 - v * 1.15 + abs(u - .5) * (v > .99 ? .3 : 0), .06 * Math.sin(v * 5 + u * 2) + (u - .5) * .04], 6, 12, { flip: true });
  }
  G.sphere(0, 0, .06, .21, { sy: 1.15, sz: .95 }); return G.xf(o, m, p, s);
}
export const headF = (x, y, z) => headD(x, y, z, false, false);
export const onH = (x, y, z, off = 0) => { let d = hyp(x, y - .02, z), r = .2; const c = [HC[0], HC[1] + .02, HC[2]], D = [x / d, (y - .02) / d, z / d]; for (let i = 0; i < 9; i++) r -= headF(c[0] + D[0] * r, c[1] + D[1] * r, c[2] + D[2] * r) - off; return [...c.map((v, k) => v + D[k] * r), ...D]; };
// repère à partir d'une normale
export const basis = (n, up = [0, 1, 0]) => { const l = hyp(...n); n = n.map(v => v / l); let x = [up[1] * n[2] - up[2] * n[1], up[2] * n[0] - up[0] * n[2], up[0] * n[1] - up[1] * n[0]]; const k = hyp(...x) || 1; x = x.map(v => v / k); const y = [n[1] * x[2] - n[2] * x[1], n[2] * x[0] - n[0] * x[2], n[0] * x[1] - n[1] * x[0]]; return [x[0], y[0], n[0], x[1], y[1], n[1], x[2], y[2], n[2]]; };
export const starPts = (n, r, k = .45) => seq(n * 2 + 1, (t, i) => { const a = i * Math.PI / n + Math.PI / 2, q = i % 2 ? r * k : r; return [Math.cos(a) * q, Math.sin(a) * q]; }).slice(0, n * 2);
export const heartPts = r => seq(29, t => { const a = -t * TAU + Math.PI; const s = Math.sin(a), c = Math.cos(a); return [r * 1.02 * s * s * s, r * (.83 * c - .32 * Math.cos(2 * a) - .13 * Math.cos(3 * a) - .06 * Math.cos(4 * a))]; }).slice(0, 28).reverse();
export { polygonize, Geo, clamp, lerp, sstep, hyp, TAU, makeBody, armSide, J, HC, torsoA, torsoB, torsoZ };
