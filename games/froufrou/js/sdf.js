// Petit moteur de modélisation : surfaces implicites -> maillages lisses.
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smin = (a, b, k) => { const h = k - Math.abs(a - b); return h > 0 ? Math.min(a, b) - h * h * .25 / k : Math.min(a, b); };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const hyp = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
export const TAU = Math.PI * 2;

export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// Courbe lisse passant par des points [x,y], pré-calculée.
export function curve(...pts) {
  const n = pts.length, N = 256, x0 = pts[0][0], x1 = pts[n - 1][0], lut = new Float32Array(N + 2);
  const m = pts.map((p, i) => {
    if (i === 0) return (pts[1][1] - p[1]) / (pts[1][0] - p[0]);
    if (i === n - 1) return (p[1] - pts[i - 1][1]) / (p[0] - pts[i - 1][0]);
    const a = (p[1] - pts[i - 1][1]) / (p[0] - pts[i - 1][0]), b = (pts[i + 1][1] - p[1]) / (pts[i + 1][0] - p[0]);
    return a * b <= 0 ? 0 : 2 * a * b / (a + b); // monotone : pas de rebond
  });
  let s = 0;
  for (let i = 0; i <= N; i++) {
    const x = x0 + (x1 - x0) * i / N;
    while (s < n - 2 && x > pts[s + 1][0]) s++;
    const h = pts[s + 1][0] - pts[s][0], t = (x - pts[s][0]) / h, t2 = t * t, t3 = t2 * t;
    lut[i] = (2 * t3 - 3 * t2 + 1) * pts[s][1] + (t3 - 2 * t2 + t) * h * m[s] + (3 * t2 - 2 * t3) * pts[s + 1][1] + (t3 - t2) * h * m[s + 1];
  }
  lut[N + 1] = lut[N];
  const k = N / (x1 - x0);
  return x => { let u = (x - x0) * k; if (u <= 0) return lut[0]; if (u >= N) return lut[N]; const i = u | 0; u -= i; return lut[i] + (lut[i + 1] - lut[i]) * u; };
}

// Distance à un ellipsoïde (approximation)
export const ell = (x, y, z, a, b, c) => {
  const X = x / a, Y = y / b, Z = z / c, k0 = Math.sqrt(X * X + Y * Y + Z * Z), k1 = Math.sqrt(X * X / a / a + Y * Y / b / b + Z * Z / c / c);
  return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1;
};
export let capT = 0;
export const cap = (x, y, z, ax, ay, az, bx, by, bz, r0, r1) => {
  const ux = bx - ax, uy = by - ay, uz = bz - az, px = x - ax, py = y - ay, pz = z - az;
  const t = capT = clamp((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz));
  return hyp(px - ux * t, py - uy * t, pz - uz * t) - (r0 + (r1 - r0) * t);
};

const E = .0008;
export function grad(f, x, y, z, o) { // tétraèdre : 4 évaluations
  const a = f(x + E, y - E, z - E), b = f(x - E, y - E, z + E), c = f(x - E, y + E, z - E), d = f(x + E, y + E, z + E);
  o[0] = a - b - c + d; o[1] = -a - b + c + d; o[2] = -a + b - c + d;
  const l = hyp(o[0], o[1], o[2]) || 1; o[3] = l / (4 * E); o[0] /= l; o[1] /= l; o[2] /= l;
  o[4] = (a + b + c + d) / 4; return o;
}

let GV = new Float32Array(1), GI = new Int32Array(1);
const g5 = [0, 0, 0, 0, 0];

// Surface nets par blocs : seules les zones proches de la surface sont évaluées.
// clips : [{g:(x,y,z)=>négatif si on garde}] — découpe nette avec bords récupérables.
export function polygonize(f, [x0, y0, z0, x1, y1, z1], h, clips = []) {
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, n = nx * ny * nz, B = 8;
  if (GV.length < n) { GV = new Float32Array(n); GI = new Int32Array(n); }
  GV.fill(NaN, 0, n); GI.fill(-1, 0, n);
  const R = .87 * B * h * 1.35 + .004, sx = 1, sy = nx, sz = nx * ny, blocks = [];
  for (let bz = 0; bz < nz - 1; bz += B) for (let by = 0; by < ny - 1; by += B) for (let bx = 0; bx < nx - 1; bx += B) {
    const cx = x0 + (bx + 4) * h, cy = y0 + (by + 4) * h, cz = z0 + (bz + 4) * h;
    if (Math.abs(f(cx, cy, cz)) > R) continue;
    let out = false; for (const c of clips) if (c.g(cx, cy, cz) > (c.pad || .12)) { out = true; break; }
    if (!out) blocks.push(bx, by, bz);
  }
  for (let b = 0; b < blocks.length; b += 3) {
    const X = Math.min(blocks[b] + B, nx - 1), Y = Math.min(blocks[b + 1] + B, ny - 1), Z = Math.min(blocks[b + 2] + B, nz - 1);
    for (let k = blocks[b + 2]; k <= Z; k++) for (let j = blocks[b + 1]; j <= Y; j++) for (let i = blocks[b], q = i + j * sy + k * sz; i <= X; i++, q++)
      if (GV[q] !== GV[q]) GV[q] = f(x0 + i * h, y0 + j * h, z0 + k * h);
  }
  let pos = [], cells = [];
  const off = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1];
  const ED = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];
  for (let b = 0; b < blocks.length; b += 3) {
    const X = Math.min(blocks[b] + B, nx - 1), Y = Math.min(blocks[b + 1] + B, ny - 1), Z = Math.min(blocks[b + 2] + B, nz - 1);
    for (let k = blocks[b + 2]; k < Z; k++) for (let j = blocks[b + 1]; j < Y; j++) for (let i = blocks[b]; i < X; i++) {
      const q = i + j * sy + k * sz; let m = 0;
      for (let c = 0; c < 8; c++) if (GV[q + off[c]] < 0) m |= 1 << c;
      if (m === 0 || m === 255) continue;
      let px = 0, py = 0, pz = 0, cnt = 0;
      for (let e = 0; e < 24; e += 2) {
        const a = ED[e], c = ED[e + 1]; if ((m >> a & 1) === (m >> c & 1)) continue;
        const va = GV[q + off[a]], t = va / (va - GV[q + off[c]]);
        px += lerp(a & 1, c & 1, t); py += lerp(a >> 1 & 1, c >> 1 & 1, t); pz += lerp(a >> 2, c >> 2, t); cnt++;
      }
      GI[q] = pos.length / 3; cells.push(q);
      pos.push(x0 + (i + px / cnt) * h, y0 + (j + py / cnt) * h, z0 + (k + pz / cnt) * h);
    }
  }
  let idx = [];
  const st = [sx, sy, sz];
  for (const q of cells) for (let a = 0; a < 3; a++) {
    const v0 = GV[q] < 0, v1 = GV[q + st[a]] < 0; if (v0 === v1) continue;
    const u = st[(a + 1) % 3], v = st[(a + 2) % 3], A = GI[q], Bq = GI[q - u], C = GI[q - u - v], D = GI[q - v];
    if (Bq < 0 || C < 0 || D < 0 || q - u - v < 0) continue;
    if (v0) idx.push(A, Bq, C, A, C, D); else idx.push(A, C, Bq, A, D, C);
  }
  const nor = new Array(pos.length);
  const snap = i => {
    let x = pos[i], y = pos[i + 1], z = pos[i + 2];
    for (let it = 0; it < 2; it++) { grad(f, x, y, z, g5); const s = clamp(g5[4] / Math.max(g5[3], .3), -h, h); x -= g5[0] * s; y -= g5[1] * s; z -= g5[2] * s; }
    pos[i] = x; pos[i + 1] = y; pos[i + 2] = z; nor[i] = g5[0]; nor[i + 1] = g5[1]; nor[i + 2] = g5[2];
  };
  for (let i = 0; i < pos.length; i += 3) snap(i);

  const tag = new Map();
  clips.forEach((c, ci) => {
    const gv = new Float32Array(pos.length / 3), out = [], em = new Map(), N = pos.length / 3;
    for (let i = 0; i < N; i++) gv[i] = c.g(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    const cut = (a, b) => {
      if (a > b) { const t = a; a = b; b = t; }
      const key = a * 1e7 + b; let v = em.get(key); if (v !== undefined) return v;
      let ta = 0, tb = 1, ga = gv[a], gb = gv[b], t = .5; const A = a * 3, B = b * 3;
      for (let it = 0; it < 4; it++) {
        t = ta + (tb - ta) * clamp(ga / (ga - gb), .02, .98);
        const g = c.g(lerp(pos[A], pos[B], t), lerp(pos[A + 1], pos[B + 1], t), lerp(pos[A + 2], pos[B + 2], t));
        if (g < 0 === ga < 0) { ta = t; ga = g; } else { tb = t; gb = g; }
      }
      v = pos.length / 3; const q = pos.length;
      for (let d = 0; d < 3; d++) { pos.push(lerp(pos[A + d], pos[B + d], t)); nor.push(lerp(nor[A + d], nor[B + d], t)); }
      const l = hyp(nor[q], nor[q + 1], nor[q + 2]) || 1; nor[q] /= l; nor[q + 1] /= l; nor[q + 2] /= l;
      tag.set(v, ci); em.set(key, v); return v;
    };
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i], b = idx[i + 1], d = idx[i + 2], ia = gv[a] < 0, ib = gv[b] < 0, id = gv[d] < 0, s = ia + ib + id;
      if (s === 3) out.push(a, b, d); else if (s) {
        let p = a, q = b, r = d; // rotation pour isoler le sommet seul
        if (s === 1 ? ib : !ib) { p = b; q = d; r = a; } else if (s === 1 ? id : !id) { p = d; q = a; r = b; }
        const u = cut(p, q), v = cut(p, r);
        if (s === 1) out.push(p, u, v); else out.push(u, q, r, u, r, v);
      }
    }
    idx = out;
  });
  // compactage
  const map = new Int32Array(pos.length / 3).fill(-1), P = [], N = [], tg = [];
  for (let i = 0; i < idx.length; i++) {
    const v = idx[i]; if (map[v] < 0) { map[v] = P.length / 3; P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); N.push(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]); tg.push(tag.has(v) ? tag.get(v) : -1); }
    idx[i] = map[v];
  }
  return { pos: P, nor: N, idx, edges: clips.length ? borders(P, N, idx, tg, clips.length) : [] };
}

// Lignes de bord après découpe, rangées par numéro de découpe : [[{p,n,closed}],...]
function borders(P, N, idx, tg, nc) {
  const E = new Map(), M = 1e7;
  for (let i = 0; i < idx.length; i += 3) for (let e = 0; e < 3; e++) {
    const a = idx[i + e], b = idx[i + (e + 1) % 3], r = b * M + a;
    if (E.has(r)) E.delete(r); else E.set(a * M + b, 1);
  }
  const res = [];
  for (let c = 0; c < nc; c++) {
    const next = new Map(), prev = new Set();
    for (const k of E.keys()) { const a = Math.floor(k / M), b = k % M; if (tg[a] === c && tg[b] === c) { next.set(a, b); prev.add(b); } }
    const lines = [], seen = new Set();
    const walk = s => {
      const ids = [s]; seen.add(s); let v = next.get(s), closed = false;
      while (v !== undefined) { if (v === s) { closed = true; break; } if (seen.has(v)) break; seen.add(v); ids.push(v); v = next.get(v); }
      if (ids.length > 5) lines.push(resample(ids.map(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]), closed));
    };
    for (const a of next.keys()) if (!prev.has(a)) walk(a);
    for (const a of next.keys()) if (!seen.has(a)) walk(a);
    res.push(lines);
  }
  return res;
}
export function resample(p, closed, step = .007) {
  const q = closed ? [...p, p[0]] : p, L = [0];
  for (let i = 1; i < q.length; i++) L.push(L[i - 1] + hyp(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1], q[i][2] - q[i - 1][2]));
  const T = L[L.length - 1], n = Math.max(6, Math.round(T / step)); let out = [], s = 0;
  for (let i = 0; i < (closed ? n : n + 1); i++) {
    const d = T * i / n; while (s < L.length - 2 && L[s + 1] < d) s++;
    const t = (d - L[s]) / (L[s + 1] - L[s] || 1); out.push(q[s].map((v, k) => lerp(v, q[s + 1][k], t)));
  }
  for (let it = 0; it < 2; it++) out = out.map((v, i) => { const a = out[closed ? (i + n - 1) % n : i - 1], b = out[closed ? (i + 1) % n : i + 1]; return a && b ? v.map((w, k) => w * .5 + (a[k] + b[k]) * .25) : v; });
  return { p: out, closed, len: T };
}

// Accumulateur de géométrie
export class Geo {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.idx = []; this.tip = []; this.sh = []; }
  get n() { return this.pos.length / 3; }
  v(x, y, z, nx, ny, nz, u = 0, v = 0, tip = 0, sh = 1) { this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.uv.push(u, v); this.tip.push(tip); this.sh.push(sh); return this.n - 1; }
  add(m, sh = 1) {
    const o = this.n, c = m.pos.length / 3;
    for (let i = 0; i < m.pos.length; i++) { this.pos.push(m.pos[i]); this.nor.push(m.nor[i]); }
    for (let i = 0; i < c; i++) { this.uv.push(m.uv ? m.uv[i * 2] : 0, m.uv ? m.uv[i * 2 + 1] : 0); this.tip.push(m.tip ? m.tip[i] : 0); this.sh.push((m.sh ? m.sh[i] : 1) * sh); }
    for (const i of m.idx) this.idx.push(i + o); return this;
  }
  // Grille paramétrique f(u,v)->[x,y,z], normales recalculées et cousues
  grid(f, nu, nv, { wrapU = false, flip = false, uu = 1, vv = 1, sh } = {}) {
    const o = this.n, P = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv));
    const W = nu + 1, at = (i, j) => P[clamp(j, 0, nv) * W + (wrapU ? (i + nu) % nu : clamp(i, 0, nu))];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = at(i - 1, j), b = at(i + 1, j), c = at(i, j - 1), d = at(i, j + 1);
      let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = hyp(nx, ny, nz);
      if (l < 1e-12) { ny = j < nv / 2 ? 1 : -1; nx = nz = 0; l = 1; if (flip) ny = -ny; } if (flip) l = -l;
      const p = P[j * W + i]; this.v(p[0], p[1], p[2], nx / l, ny / l, nz / l, i / nu * uu, j / nv * vv, 0, sh ? sh(i / nu, j / nv) : 1);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = o + j * W + i, b = a + 1, c = a + W, d = c + 1;
      if (flip) this.idx.push(a, c, b, b, c, d); else this.idx.push(a, b, c, b, d, c);
    }
    return this;
  }
  // Tube le long d'une ligne ; r : nombre ou fonction(t) ; flat : aplatissement selon la normale donnée
  tube(line, r, { closed = false, seg = 7, flat = 1, normals = null, uu = 1, vv = null, tip = null, sh = 1, bump = null } = {}) {
    const n = line.length; if (n < 2) return this; const o = this.n; let rn = [0, 0, 1], len = 0;
    const m = closed ? n + 1 : n;
    for (let k = 0; k < m; k++) {
      const i = k % n, a = line[closed ? (i + n - 1) % n : Math.max(i - 1, 0)], b = line[closed ? (i + 1) % n : Math.min(i + 1, n - 1)], p = line[i];
      let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], l = hyp(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      if (k) { const q = line[(k - 1) % n]; len += hyp(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }
      const w = normals ? normals[i] : k ? rn : Math.abs(tz) > .9 ? [0, 1, 0] : rn;
      let d = w[0] * tx + w[1] * ty + w[2] * tz, nx = w[0] - d * tx, ny = w[1] - d * ty, nz = w[2] - d * tz; l = hyp(nx, ny, nz);
      if (l < 1e-5) { nx = 1; ny = 0; nz = 0; l = 1; } nx /= l; ny /= l; nz /= l; rn = [nx, ny, nz];
      const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx, t = k / (m - 1), R = typeof r === 'function' ? r(t, k) : r;
      for (let s = 0; s <= seg; s++) {
        const A = s / seg * TAU, c = Math.cos(A), q = Math.sin(A), rr = bump ? R * bump(t, s / seg) : R;
        let ex = nx * q / flat + bx * c, ey = ny * q / flat + by * c, ez = nz * q / flat + bz * c; const el = hyp(ex, ey, ez);
        this.v(p[0] + (nx * q * flat + bx * c) * rr, p[1] + (ny * q * flat + by * c) * rr, p[2] + (nz * q * flat + bz * c) * rr, ex / el, ey / el, ez / el, s / seg * uu, vv ? t * vv : len * 10, tip ? tip(t) : 0, typeof sh === 'function' ? sh(t) : sh);
      }
    }
    const W = seg + 1;
    for (let k = 0; k < m - 1; k++) for (let s = 0; s < seg; s++) { const a = o + k * W + s; this.idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
    if (!closed) for (const [k, sg] of [[0, 1], [m - 1, -1]]) for (let s = 1; s < seg - 1; s++) { const a = o + k * W; sg > 0 ? this.idx.push(a, a + s, a + s + 1) : this.idx.push(a, a + s + 1, a + s); }
    return this;
  }
  sphere(x, y, z, r, { sx = 1, sy = 1, sz = 1, nu = r > .006 && r < .06 ? 22 : 16, nv = r > .006 && r < .06 ? 14 : 10, bump = null, sh = 1 } = {}) {
    return this.grid((u, v) => { const a = u * TAU, b = v * Math.PI, q = bump ? r * bump(a, b) : r; return [x + Math.sin(b) * Math.sin(a) * q * sx, y + Math.cos(b) * q * sy, z + Math.sin(b) * Math.cos(a) * q * sz]; }, nu, nv, { wrapU: true, flip: true, sh: () => sh });
  }
  // Forme plate extrudée et bombée. pts 2D sens trigo, repère o + x*X + y*Y, épaisseur le long de Z
  plate(pts, o, X, Y, th) {
    const Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]; let cx = 0, cy = 0;
    for (const p of pts) { cx += p[0] / pts.length; cy += p[1] / pts.length; }
    const n = pts.length, rings = [[0, 1], [.75, .95], [1, .35], [1, -.35], [.75, -.95], [0, -1]];
    return this.grid((u, v) => { const [s, d] = rings[Math.round(v * 5)], p = pts[Math.round(u * n) % n], a = cx + (p[0] - cx) * s, b = cy + (p[1] - cy) * s; return [0, 1, 2].map(k => o[k] + X[k] * a + Y[k] * b + Z[k] * d * th); }, n, 5, { wrapU: true, flip: true });
  }
  // transforme les sommets ajoutés depuis l'index "from" (matrice 3x3 orthogonale m, translation t, échelle s)
  xf(from, m, t, s = 1) {
    for (let i = from; i < this.n; i++) for (const [A, k, tr] of [[this.pos, s, t], [this.nor, 1, [0, 0, 0]]]) {
      const x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2];
      for (let r = 0; r < 3; r++) A[i * 3 + r] = (m[r * 3] * x + m[r * 3 + 1] * y + m[r * 3 + 2] * z) * k + tr[r];
    }
    return this;
  }
}
export const rotM = (ax, ay, az) => { // XYZ
  const a = Math.cos(ax), b = Math.sin(ax), c = Math.cos(ay), d = Math.sin(ay), e = Math.cos(az), f = Math.sin(az);
  return [c * e, -c * f, d, a * f + b * e * d, a * e - b * f * d, -b * c, b * f - a * e * d, b * e + a * f * d, a * c];
};

// appareils tactiles : décors allégés
export const LOW = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
