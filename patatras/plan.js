// Le skatepark, sans dessin : plan des modules, relief et obstacles lus par la physique (et par le décor, qui en suit les mesures).
import * as THREE from 'three';
export { THREE };
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ───────── Plan (mètres). La physique, les maillages et la peinture au sol partagent ces valeurs ───────── */
export const R = 3; const larg = h => Math.sqrt(R * R - (R - h) ** 2); // rayon des courbes, longueur au sol d'une courbe de hauteur h
// le parc est fermé par une clôture : c'est elle, et la fresque, qui arrêtent le skateur
export const LIM = { x: 52.3, z: 34.3 }, CLOTURE = { x: 52.78, z: 34.78, h: 4 };
// courbes : ax = axe de montée, s = sens, lip = position du bord (dans ce sens), c et w = centre et demi-largeur
export const QUARTERS = [
  { ax: 'x', s: -1, lip: 48.4, c: 0, w: 16, h: 2.2, deck: 4, col: '#ffc24d' }, { ax: 'x', s: 1, lip: 48.4, c: 0, w: 18, h: 2.2, deck: 4, col: '#ff7d68' }, { ax: 'z', s: 1, lip: 30.4, c: -20, w: 12, h: 1.9, deck: 4, col: '#9d8bf0' },
  { ax: 'x', s: -1, lip: 41, c: 17, w: 5, h: 1.5, deck: 2, col: '#2fb5ae' }, { ax: 'x', s: 1, lip: -28, c: 17, w: 5, h: 1.5, deck: 2, col: '#2fb5ae' }].map(q => ({ ...q, D: larg(q.h) }));
export const BOWLS = [{ ax: 27, bx: 34, z: 14, r: 6.6, h: 2.5, col: '#34bdc6', fond: '#1f93ad' }, { ax: 11, bx: 11, z: 18.5, r: 5.2, h: 1.9, col: '#ff9a86', fond: '#ee6f73' }].map(b => ({ ...b, D: larg(b.h) }));
export const BOXES = [
  { n: 'plaza', x0: 22, x1: 36, z0: -28, z1: -13, h: 1.05 }, { n: 'ledge', x0: 25, x1: 33, z0: -26, z1: -25.3, h: 1.47, y: 1.05 },
  { n: 'caisson', x0: -7.4, x1: -4.6, z0: 8.2, z1: 9.8, h: .76 }, { n: 'pad', x0: 11, x1: 17, z0: -10.6, z1: -7.6, h: .28 }, { n: 'ledge', x0: -20, x1: -12, z0: 15, z1: 15.7, h: .42 },
  { n: 'ledge', x0: 4, x1: 13, z0: -18, z1: -17.3, h: .45 }, { n: 'ledge', x0: -14, x1: 0, z0: -27.6, z1: -26.9, h: .5 }, { n: 'pad', x0: 20, x1: 27, z0: 25.6, z1: 28, h: .3 }];
export const KICKERS = [
  { x0: -10.6, x1: -8.5, z0: 7.4, z1: 10.6, h: .62, d: 1 }, { x0: -3.5, x1: -1.4, z0: 7.4, z1: 10.6, h: .62, d: -1 },
  { x0: 36, x1: 40, z0: -25, z1: -16, h: 1.05, d: -1, beton: 1 }, { ax: 'z', x0: 25, x1: 33, z0: -13, z1: -9.2, h: 1.05, d: -1, beton: 1 }];
export const PYRS = [{ cx: 0, cz: 0, x: 7, z: 4.8, tx: 3, tz: 1.8, h: 1.1 }];
export const VOLCANS = [{ x: -32, z: 0, r: 5.4, t: 1.5, h: 1.05 }];
export const BOSSES = [{ x0: -45, x1: -19, z0: -21.5, z1: -14.5, n: 5, h: .72 }];
// massifs plantés et bassin : des ronds pleins qu'on contourne (r : bord du muret)
export const ILOTS = [
  { x: 0, z: 18.6, r: 2.7, eau: 1 }, { x: -14, z: -12.6, r: 1.7 }, { x: 14.6, z: 6, r: 1.6 }, { x: -9.5, z: -22.4, r: 1.6 }, { x: 13.5, z: -27, r: 2.1 }, { x: 3, z: 28.8, r: 1.9 }, { x: -38.5, z: 28, r: 1.7 }, { x: 38.5, z: 26.5, r: 1.9 }, { x: 42, z: -30.5, r: 1.8 },
  { x: -51.5, z: -33.5, r: 5.4, coin: 1 }, { x: 51.5, z: -33.5, r: 5, coin: 1 }, { x: 51.5, z: 33.5, r: 6, coin: 1 }, { x: -51.5, z: 33.5, r: 6.4, coin: 1 }];
export const MARCHES = [{ x0: 19.2, x1: 22, z0: -23, z1: -15, h: 1.05, n: 5 }];
// murets en pente de part et d'autre des marches
export const MURETS = MARCHES.flatMap(m => [m.z0 - .3, m.z1 + .3].map(z => ({ x0: m.x0 - .4, x1: m.x1, z0: z - .28, z1: z + .28, h0: .35, h1: m.h + .42 })));
export const RAILS = [
  { a: [-8, .52, -9], b: [8, .52, -9], c: 0xff7055 }, { a: [-2.9, 1.52, 0], b: [2.9, 1.52, 0], c: 0xffffff }, { a: [18.3, .6, -19], b: [23, 1.72, -19], c: 0xffc24d }, { a: [20, .5, -7], b: [20, .5, 5], c: 0x2fb5ae }, { a: [-42, .5, -27], b: [-24, .5, -27], c: 0x9d8bf0 }, { a: [40, .5, -8], b: [40, .5, 4], c: 0xffc24d },
  ...MURETS.map(m => ({ a: [m.x0, m.h0, (m.z0 + m.z1) / 2], b: [m.x1, m.h1, (m.z0 + m.z1) / 2], box: 1, larg: .7 })), ...BOXES.filter(b => b.n === 'ledge').map(b => ({ a: [b.x0, b.h, (b.z0 + b.z1) / 2], b: [b.x1, b.h, (b.z0 + b.z1) / 2], box: 1, larg: .72 })), ...BOXES.filter(b => b.n === 'pad').flatMap(b => [b.z0, b.z1].map(z => ({ a: [b.x0, b.h, z], b: [b.x1, b.h, z], box: 1 })))
].map(r => { const x = r.b[0] - r.a[0], z = r.b[2] - r.a[2], l = Math.hypot(x, z); return { ...r, l, ux: x / l, uz: z / l, p: (r.b[1] - r.a[1]) / l }; });

export const prof = d => R - Math.sqrt(Math.max(0, R * R - d * d)), dq = (q, x, z) => (q.ax === 'x' ? x : z) * q.s - (q.lip - q.D), dedans = (q, x, z) => Math.abs((q.ax === 'x' ? z : x) - q.c) <= q.w, creux = (b, x, z) => b.r - Math.hypot(x - clamp(x, b.ax, b.bx), z - b.z), pente = (k, x, z) => { const t = k.ax === 'z' ? (z - k.z0) / (k.z1 - k.z0) : (x - k.x0) / (k.x1 - k.x0); return k.h * (k.d > 0 ? t : 1 - t); }, dans = (b, x, z) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
export function H(x, z) {
  for (const q of QUARTERS) if (dedans(q, x, z)) { const d = dq(q, x, z); if (d > 0 && d <= q.D + q.deck) return d >= q.D ? q.h : prof(d); }
  for (const b of BOWLS) { const d = creux(b, x, z); if (d > 0) return d >= b.D ? -b.h : prof(b.D - d) - b.h; }
  let h = 0; for (const b of BOXES) if (b.h > h && dans(b, x, z)) h = b.h; for (const k of KICKERS) if (dans(k, x, z)) h = Math.max(h, pente(k, x, z));
  for (const m of MARCHES) if (dans(m, x, z)) h = Math.max(h, m.h * (1 + Math.min(m.n - 1, Math.floor((x - m.x0) / (m.x1 - m.x0) * m.n))) / (m.n + 1));
  for (const m of MURETS) if (dans(m, x, z)) h = Math.max(h, m.h0 + (m.h1 - m.h0) * (x - m.x0) / (m.x1 - m.x0));
  for (const p of PYRS) { const k = Math.min((p.x - Math.abs(x - p.cx)) / (p.x - p.tx), (p.z - Math.abs(z - p.cz)) / (p.z - p.tz)); if (k > 0) h = Math.max(h, Math.min(1, k) * p.h); }
  for (const v of VOLCANS) { const d = Math.hypot(x - v.x, z - v.z); if (d < v.r) h = Math.max(h, v.h * Math.min(1, (v.r - d) / (v.r - v.t))); }
  for (const b of BOSSES) if (dans(b, x, z)) { const c = Math.min(1, (z - b.z0) / 1.4, (b.z1 - z) / 1.4); h = Math.max(h, b.h * .5 * (1 - Math.cos((x - b.x0) / (b.x1 - b.x0) * b.n * 2 * PI)) * c * c * (3 - 2 * c)); }
  return h;
}
// courbe sous ce point : direction vers le bord, et test « a franchi le bord »
export function trans(x, z) {
  for (const q of QUARTERS) if (dedans(q, x, z)) { const d = dq(q, x, z); if (d > 0 && d < q.D) return { k: 'quarter', o: q.ax === 'x' ? new THREE.Vector3(q.s, 0, 0) : new THREE.Vector3(0, 0, q.s), hors: (X, Z) => dq(q, X, Z) >= q.D }; }
  for (const b of BOWLS) { const d = creux(b, x, z); if (d > 0 && d < b.D) return { k: 'bowl', o: new THREE.Vector3(x - clamp(x, b.ax, b.bx), 0, z - b.z).normalize(), hors: (X, Z) => creux(b, X, Z) <= 0 }; } return null;
}
export function normal(x, z, o = new THREE.Vector3()) { const e = .04, m = trans(x, z) ? 4.6 : 1.2, g = (a, b) => { const v = (a - b) / (2 * e); return Math.abs(v) > m ? 0 : v; }; return o.set(-g(H(x + e, z), H(x - e, z)), 1, -g(H(x, z + e), H(x, z - e))).normalize(); }

// obstacles fins (barres et garde-corps) : segment au sol, avec le bas et le haut de la partie pleine à chaque bout
export const BARRES = [...RAILS.filter(r => !r.box).map(r => ({ a: [r.a[0], r.a[2]], b: [r.b[0], r.b[2]], bas: [r.a[1] - .1, r.b[1] - .1], haut: [r.a[1], r.b[1]] })),
  ...QUARTERS.map(q => { const g = q.s * (q.lip + q.deck - (q.deck > 3 ? 1.5 : .1)), P = c => q.ax === 'x' ? [g, c] : [c, g]; return { a: P(q.c - q.w), b: P(q.c + q.w), bas: [q.h, q.h], haut: [q.h + 1.05, q.h + 1.05], plein: 1 }; })];
const DIRS = Array.from({ length: 12 }, (_, i) => [Math.cos(i * PI / 6), Math.sin(i * PI / 6)]);
// Que touche un corps de rayon r placé en (x, y, z) ? Remplit o avec la direction de l'obstacle (à plat), ou renvoie false.
export function obstacle(x, y, z, v, o, r = .3) {
  let ox = 0, oz = 0, n = 0; if (!trans(x, z)) for (const [a, b] of DIRS) if (a * v.x + b * v.z > 0) { let h = H(x, z); for (let i = 1; i < 5; i++) { const k = H(x + a * r * i / 4, z + b * r * i / 4); if (k - h > .12 && k > y + .16) { ox += a; oz += b; n++; break; } h = k; } }
  for (const s of BARRES) { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], t = clamp(((x - s.a[0]) * dx + (z - s.a[1]) * dz) / (dx * dx + dz * dz), 0, 1), a = s.a[0] + dx * t - x, b = s.a[1] + dz * t - z, d = Math.hypot(a, b), bas = s.bas[0] + (s.bas[1] - s.bas[0]) * t, haut = s.haut[0] + (s.haut[1] - s.haut[0]) * t; if (d < (s.plein ? .3 : .2) && d > 1e-4 && y < haut - .1 && y + 1.45 > bas && a * v.x + b * v.z > 0) { ox += a / d; oz += b / d; n++; } }
  for (const c of ILOTS) { const a = c.x - x, b = c.z - z, d = Math.hypot(a, b); if (d < c.r + r - .05 && d > 1e-4 && a * v.x + b * v.z > 0) { ox += a / d; oz += b / d; n++; } }
  for (const [k, l] of [['x', LIM.x], ['z', LIM.z]]) { const p = k === 'x' ? x : z; if (Math.abs(p) >= l && p * v[k] > 0) { if (k === 'x') ox += Math.sign(p) * 3; else oz += Math.sign(p) * 3; n++; } }
  const l = Math.hypot(ox, oz); if (!n || l < 1e-3) return false; o.set(ox / l, 0, oz / l); return true;
}

