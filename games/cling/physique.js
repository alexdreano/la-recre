// « Cling » : la physique, sans affichage. Pas fixe de 1/960 s, billes pleines qui roulent vraiment, arcs parfaitement lisses,
// dominos rigides. Seules + − × ÷ et la racine carrée servent au calcul : même montage, même résultat sur tous les appareils.
export const DT = 1 / 960, G = 22, R = .28, LARG = 11, HAUT = 10;
const PI = 3.141592653589793, DEUXPI = 6.283185307179586;

// sinus et cosinus faits main : ceux des navigateurs diffèrent parfois au dernier chiffre
export function sin(x) { x -= DEUXPI * Math.floor((x + PI) / DEUXPI); if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x; const q = x * x; return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110 * (1 - q / 156 * (1 - q / 210))))))); }
export const cos = x => sin(x + PI / 2), rad = d => d * PI / 180;
const long = (x, y) => Math.sqrt(x * x + y * y), borne = (v, a, b) => v < a ? a : v > b ? b : v;

// matières : rebond, adhérence, résistance au roulement
export const MAT = {
  bois: { e: .34, mu: .5, rr: .004 }, peint: { e: .3, mu: .45, rr: .005 }, regle: { e: .5, mu: .035, rr: .001 }, livre: { e: .12, mu: .6, rr: .022 }, carton: { e: .22, mu: .45, rr: .008 },
  coussin: { e: 0, mu: .9, rr: .16 }, peau: { e: .97, mu: .3, rr: .01 }, metal: { e: .4, mu: .3, rr: .003 }, gomme: { e: .3, mu: 1.1, rr: .004 }, velours: { e: .1, mu: 1.3, rr: .75 }, feutre: { e: .06, mu: .9, rr: .11 }, verre: { e: .3, mu: .3, rr: .003 }, domino: { e: .15, mu: .42, rr: .01 },
};
export const BILLES = { verre: { m: 1, e: 1 }, acier: { m: 2.4, e: .8 }, bois: { m: .5, e: .72 }, gomme: { m: .7, e: 1, min: .8 } };

/* ── Formes et corps ── */
// polygone convexe à bords ronds : [x, y] dans le sens inverse des aiguilles ; r : arrondi
export const poly = (pts, mat, r = .02) => ({ t: 'p', l: pts, r, mat });
export const boite = (w, h, mat, x = 0, y = 0, a = 0, r = .02) => { const c = cos(a), s = sin(a), W = w / 2 - r, H = h / 2 - r; return poly([[-W, -H], [W, -H], [W, H], [-W, H]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]), mat, r); };
// arc : centre, rayon, de l'angle a à l'angle b (degrés), demi-épaisseur
export const arc = (x, y, ray, a, b, mat, r = .07) => { const m = rad((a + b) / 2), h = rad((b - a) / 2); return { t: 'a', x, y, R: ray, ux: cos(m), uy: sin(m), ch: cos(h), r, mat, bouts: [[x + ray * cos(rad(a)), y + ray * sin(rad(a))], [x + ray * cos(rad(b)), y + ray * sin(rad(b))]] }; };

// corps : im et ii sont les inverses de la masse et de l'inertie (0 : il ne bouge pas sous les chocs)
export function corps(x, y, a, formes, o = {}) { const b = { x, y, a, miroir: 1, vx: 0, vy: 0, w: 0, im: 0, ii: 0, formes, dort: false, ...o }; placer(b); return b; }
export function placer(b) { // coordonnées des formes dans le monde
  const c = cos(b.a), s = sin(b.a), k = b.miroir, X = (u, v) => b.x + u * k * c - v * s, Y = (u, v) => b.y + u * k * s + v * c; b.c = c; b.s = s; let ax = 1e9, ay = 1e9, bx = -1e9, by = -1e9;
  for (const f of b.formes) {
    if (f.t === 'p') { const n = f.l.length, p = f.p ||= new Float64Array(n * 2); for (let i = 0; i < n; i++) { const j = k < 0 ? n - 1 - i : i, u = f.l[j][0], v = f.l[j][1], x = X(u, v), y = Y(u, v); p[i * 2] = x; p[i * 2 + 1] = y; if (x - f.r < ax) ax = x - f.r; if (x + f.r > bx) bx = x + f.r; if (y - f.r < ay) ay = y - f.r; if (y + f.r > by) by = y + f.r; } }
    else { f.X = X(f.x, f.y); f.Y = Y(f.x, f.y); f.UX = f.ux * k * c - f.uy * s; f.UY = f.ux * k * s + f.uy * c; f.B = f.bouts.map(([u, v]) => [X(u, v), Y(u, v)]); const q = f.R + f.r; ax = Math.min(ax, f.X - q); bx = Math.max(bx, f.X + q); ay = Math.min(ay, f.Y - q); by = Math.max(by, f.Y + q); }
  }
  b.ax = ax; b.ay = ay; b.bx = bx; b.by = by;
}
export const bille = (x, y, genre, o = {}) => { const g = BILLES[genre]; return { x, y, z: 0, a: 0, vx: 0, vy: 0, w: 0, im: 1 / g.m, ii: 1 / (.4 * g.m * R * R), m: g.m, genre, e: g.e, emin: g.min || 0, bille: true, dort: false, calme: 0, sol: 0, sur: null, vit: 0, ...o }; };

/* ── Contacts ── */
const K = { nx: 0, ny: 0, d: 0, x: 0, y: 0 };
// distance signée d'un point à une forme : normale vers le point
function proche(f, x, y) {
  if (f.t === 'a') {
    let dx = x - f.X, dy = y - f.Y; const d = long(dx, dy) || 1e-9; dx /= d; dy /= d;
    if (dx * f.UX + dy * f.UY >= f.ch) { const e = d - f.R, s = e < 0 ? -1 : 1; K.nx = dx * s; K.ny = dy * s; K.d = e * s - f.r; K.x = f.X + dx * f.R + K.nx * f.r; K.y = f.Y + dy * f.R + K.ny * f.r; return; }
    const [p, q] = f.B, a = (x - p[0]) ** 2 + (y - p[1]) ** 2, b = (x - q[0]) ** 2 + (y - q[1]) ** 2, o = a < b ? p : q, l = Math.sqrt(a < b ? a : b) || 1e-9; K.nx = (x - o[0]) / l; K.ny = (y - o[1]) / l; K.d = l - f.r; K.x = o[0] + K.nx * f.r; K.y = o[1] + K.ny * f.r; return;
  }
  const p = f.p, n = p.length; let dedans = true, prof = -1e9, pi = 0, m = 1e18, bx = 0, by = 0;
  for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, ax = p[i], ay = p[i + 1], ex = p[j] - ax, ey = p[j + 1] - ay, qx = x - ax, qy = y - ay, l2 = ex * ex + ey * ey, s = (qx * ey - qy * ex); if (s > 0) dedans = false; const e = s / Math.sqrt(l2); if (e > prof) { prof = e; pi = i; } const t = borne((qx * ex + qy * ey) / l2, 0, 1), cx = ax + ex * t, cy = ay + ey * t, dd = (x - cx) * (x - cx) + (y - cy) * (y - cy); if (dd < m) { m = dd; bx = cx; by = cy; } }
  if (dedans) { const j = (pi + 2) % n, ex = p[j] - p[pi], ey = p[j + 1] - p[pi + 1], l = long(ex, ey); K.nx = ey / l; K.ny = -ex / l; K.d = prof - f.r; } else { const l = Math.sqrt(m) || 1e-9; K.nx = (x - bx) / l; K.ny = (y - by) / l; K.d = l - f.r; }
  K.x = x - K.nx * (K.d); K.y = y - K.ny * (K.d);
}
export const distance = (f, x, y) => { proche(f, x, y); return K.d; };

// séparation de deux polygones le long des normales du premier
function axe(p, q) { let m = -1e9, k = 0; const n = p.length, l = q.length; for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, ex = p[j] - p[i], ey = p[j + 1] - p[i + 1], L = long(ex, ey) || 1e-9, nx = ey / L, ny = -ex / L; let s = 1e9; for (let u = 0; u < l; u += 2) { const d = (q[u] - p[i]) * nx + (q[u + 1] - p[i + 1]) * ny; if (d < s) s = d; } if (s > m) { m = s; k = i; } } return [m, k]; }
// recouvrement de deux formes (pour la pose) : renvoie null, ou le plus petit déplacement qui sort b de a
export function recouvre(p, q) { const [s1, i] = axe(p, q), [s2, j] = axe(q, p); if (s1 >= 0 || s2 >= 0) return null; const a = s1 > s2, P = a ? p : q, k = a ? i : j, l = (k + 2) % P.length, ex = P[l] - P[k], ey = P[l + 1] - P[k + 1], L = long(ex, ey), s = a ? 1 : -1, d = -(a ? s1 : s2); return [ey / L * s * d, -ex / L * s * d, d]; }
function polypoly(A, B, fa, fb, C) {
  const p = fa.p, q = fb.p, [s1, i] = axe(p, q); if (s1 > 0) return; const [s2, j] = axe(q, p); if (s2 > 0) return;
  const inv = s2 > s1 + .001, P = inv ? q : p, Q = inv ? p : q, k = inv ? j : i, k2 = (k + 2) % P.length, L = long(P[k2] - P[k], P[k2 + 1] - P[k + 1]), tx = (P[k2] - P[k]) / L, ty = (P[k2 + 1] - P[k + 1]) / L, nx = ty, ny = -tx;
  let m = 1e9, e = 0; for (let u = 0; u < Q.length; u += 2) { const v = (u + 2) % Q.length, ex = Q[v] - Q[u], ey = Q[v + 1] - Q[u + 1], l = long(ex, ey), d = (ey * nx - ex * ny) / l; if (d < m) { m = d; e = u; } }
  const e2 = (e + 2) % Q.length; let a = [Q[e], Q[e + 1]], b = [Q[e2], Q[e2 + 1]];
  for (const [sx, sy, o] of [[tx, ty, P[k] * tx + P[k + 1] * ty], [-tx, -ty, -(P[k2] * tx + P[k2 + 1] * ty)]]) { const da = a[0] * sx + a[1] * sy - o, db = b[0] * sx + b[1] * sy - o; if (da < 0 && db < 0) return; if (da < 0 || db < 0) { const t = da / (da - db), c = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (da < 0) a = c; else b = c; } }
  for (const c of [a, b]) { const d = (c[0] - P[k]) * nx + (c[1] - P[k + 1]) * ny; if (d <= 0) C.push({ A, B, nx: inv ? -nx : nx, ny: inv ? -ny : ny, x: c[0], y: c[1], d, ma: fa.mat, mb: fb.mat, surf: 0, jn: 0, jt: 0 }); }
}

/* ── Le monde ── */
export class Monde {
  constructor() { this.t = 0; this.n = 0; this.billes = []; this.fixes = []; this.mobiles = []; this.crochets = []; this.evts = []; this.C = []; }
  dire(k, o) { this.evts.push({ k, t: this.t, ...o }); }
  eveiller(b) { if (b.dort) { b.dort = false; this.dire('eveil', { b }); } }
  // la vue est-elle libre entre deux points ? (souffle du ventilateur)
  libre(x, y, u, v, sauf) { const n = Math.ceil(long(u - x, v - y) / .16); for (const b of this.fixes) { if (b === sauf || b.air) continue; if (Math.max(x, u) < b.ax || Math.min(x, u) > b.bx || Math.max(y, v) < b.ay || Math.min(y, v) > b.by) continue; for (let i = 1; i < n; i++) { const X = x + (u - x) * i / n, Y = y + (v - y) * i / n; if (X < b.ax || X > b.bx || Y < b.ay || Y > b.by) continue; for (const f of b.formes) { proche(f, X, Y); if (K.d < 0) return false; } } } return true; }
  pas() {
    const { C, billes, mobiles, fixes } = this, h = DT; C.length = 0; this.t = ++this.n * h;
    for (const f of this.crochets) f(this, h);
    // forces
    for (const b of billes) if (!b.dort && !b.mode && !b.tenue) { b.vy -= G * h; const q = 1 - .02 * h; b.vx *= q; b.vy *= q; b.w *= 1 - .05 * h; const v = long(b.vx, b.vy); if (v > 26) { b.vx *= 26 / v; b.vy *= 26 / v; } }
    for (const b of mobiles) if (!b.dort) { if (b.im) { b.vy -= G * h; b.w *= 1 - .3 * h; } }
    // contacts des billes
    for (const b of billes) {
      if (b.dort || b.mode || b.tenue) continue; b.sur = null; const x = b.x, y = b.y, lire = B => { if (B === b.ignore || x + R < B.ax || x - R > B.bx || y + R < B.ay || y - R > B.by) return; for (const f of B.formes) { proche(f, x, y); const d = K.d - R; if (d < 0) { if (B.dort) this.eveiller(B); C.push({ A: B, B: b, nx: K.nx, ny: K.ny, x: K.x, y: K.y, d, ma: f.mat, mb: null, surf: (f.surf || 0) * B.miroir, jn: 0, jt: 0 }); } } };
      for (const B of fixes) lire(B); for (const B of mobiles) lire(B);
    }
    for (let i = 0; i < billes.length; i++) for (let j = i + 1; j < billes.length; j++) { const a = billes[i], b = billes[j]; if (a.mode || b.mode || a.tenue || b.tenue || a.dort && b.dort) continue; const dx = b.x - a.x, dy = b.y - a.y, q = dx * dx + dy * dy; if (q < 4 * R * R) { const l = Math.sqrt(q) || 1e-9; this.eveiller(a); this.eveiller(b); C.push({ A: a, B: b, nx: dx / l, ny: dy / l, x: a.x + dx / 2, y: a.y + dy / 2, d: l - 2 * R, ma: 'verre', mb: null, surf: 0, jn: 0, jt: 0, bb: 1 }); } }
    // dominos : contre le décor et entre eux
    for (let i = 0; i < mobiles.length; i++) { const a = mobiles[i]; if (!a.im) continue; for (let j = i + 1; j < mobiles.length; j++) { const b = mobiles[j]; if (!b.im || a.dort && b.dort || a.bx < b.ax || b.bx < a.ax || a.by < b.ay || b.by < a.ay) continue; const n = C.length; polypoly(a, b, a.formes[0], b.formes[0], C); if (C.length > n) { this.eveiller(a); this.eveiller(b); } }
      if (a.dort) continue; for (const B of fixes) { if (a.bx < B.ax || B.bx < a.ax || a.by < B.ay || B.by < a.ay) continue; for (const f of B.formes) if (f.t === 'p') polypoly(B, a, f, a.formes[0], C); } }
    // préparation : rebond voulu, masses apparentes
    for (const c of C) {
      const { A, B, nx, ny } = c, M = MAT[c.ma]; c.ax = c.x - A.x; c.ay = c.y - A.y; c.bx = c.x - B.x; c.by = c.y - B.y; c.tx = -ny; c.ty = nx;
      const an = c.ax * ny - c.ay * nx, bn = c.bx * ny - c.by * nx, at = c.ax * c.ty - c.ay * c.tx, bt = c.bx * c.ty - c.by * c.tx; c.an = an; c.bn = bn; c.at = at; c.bt = bt;
      c.kn = 1 / (A.im + B.im + A.ii * an * an + B.ii * bn * bn); c.kt = 1 / (A.im + B.im + A.ii * at * at + B.ii * bt * bt);
      const vn = (B.vx - B.w * c.by - A.vx + A.w * c.ay) * nx + (B.vy + B.w * c.bx - A.vy - A.w * c.ax) * ny; c.v0 = vn; let e = c.bb ? .86 * Math.min(A.e, B.e) : M.e; if (B.bille && !c.bb) e = Math.max(e * B.e, M.e > .1 ? B.emin * (.6 + .4 * Math.min(1, M.e * 3)) : 0);
      c.vise = vn < -.45 ? -e * vn : 0; c.mu = c.bb ? .12 : c.mb ? Math.sqrt(M.mu * MAT[c.mb].mu) : M.mu;
      if (B.bille && vn < -.5) this.dire('choc', { b: B, avec: A, v: -vn, mat: c.bb ? 'bille' : c.ma, x: c.x, y: c.y }); else if (!B.bille && vn < -.6) this.dire('clac', { b: B, avec: A, v: -vn, x: c.x, y: c.y });
      if (A.toucher) A.toucher(this, B, c);
    }
    for (let k = 0, n = C.length > 3 ? 8 : 4; k < n; k++) for (const c of C) {
      const { A, B, nx, ny, tx, ty } = c; let rx = B.vx - B.w * c.by - A.vx + A.w * c.ay, ry = B.vy + B.w * c.bx - A.vy - A.w * c.ax, j = (c.vise - rx * nx - ry * ny) * c.kn; if (c.jn + j < 0) j = -c.jn; c.jn += j;
      A.vx -= nx * j * A.im; A.vy -= ny * j * A.im; A.w -= c.an * j * A.ii; B.vx += nx * j * B.im; B.vy += ny * j * B.im; B.w += c.bn * j * B.ii;
      rx = B.vx - B.w * c.by - A.vx + A.w * c.ay; ry = B.vy + B.w * c.bx - A.vy - A.w * c.ax; j = (-c.surf - rx * tx - ry * ty) * c.kt; const m = c.mu * c.jn, t = borne(c.jt + j, -m, m); j = t - c.jt; c.jt = t;
      A.vx -= tx * j * A.im; A.vy -= ty * j * A.im; A.w -= c.at * j * A.ii; B.vx += tx * j * B.im; B.vy += ty * j * B.im; B.w += c.bt * j * B.ii;
    }
    // résistance au roulement, puis sortie douce des recouvrements
    for (const c of C) { const { A, B } = c; if (B.bille && !c.bb) { const r = MAT[c.ma].rr * c.jn * B.ii * R, rel = B.w - A.w; B.w -= borne(rel, -r, r); B.sur = c.ma; B.support = A; B.nx = c.nx; B.ny = c.ny; if (c.ma === 'feutre' || c.ma === 'coussin') { const q = 1 - 2.2 * h; B.vx *= q; } }
      const p = -c.d - .001; if (p > 0) { const k = p * .22 / ((A.im + B.im) || 1); if (A.im) { A.x -= c.nx * k * A.im; A.y -= c.ny * k * A.im; } if (B.im) { B.x += c.nx * k * B.im; B.y += c.ny * k * B.im; } } }
    // avance
    for (const b of billes) if (!b.dort && !b.mode && !b.tenue) { b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h; const v = b.vit = long(b.vx, b.vy); b.calme = v < .07 && Math.abs(b.w) < .5 ? b.calme + h : 0; b.sol = b.support?.sol && b.sur ? b.sol + h : 0; if (!b.sur) b.support = null; }
    for (const b of mobiles) if (!b.dort && (b.im || b.w || b.vx || b.vy)) { b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h; placer(b); }
  }
}
