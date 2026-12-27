// Le petit moteur physique de « Badaboum » : des formes convexes posées les unes sur les autres, dans le plan (x, y).
// Chaque pas cherche les contacts, puis les résout en plusieurs sous-pas, avec des appuis légèrement souples : la tour plie et oscille avant de céder.

/* ── Réglages faciles à retoucher ── */
export const REG = { g: 13, sous: 8, hz: 30, amorti: 2, frotte: .85, penche: 1.5, marge: .05, enfonce: .006, pousse: 3 };

const doux = (hz, z, h) => { const w = 2 * Math.PI * hz, a = 2 * z + h * w, b = h * w * a, c = 1 / (1 + b); return { taux: w / a, masse: b * c, garde: c }; };

// un corps : ses formes sont données depuis le milieu de son pied ; il tourne autour de son centre de gravité
export class Corps {
  constructor(formes, { x = 0, y = 0, a = 0, densite = 1, bas = 0, fixe = false, miroir = false } = {}) {
    if (miroir) formes = formes.map(f => f.map(([px, py]) => [-px, py]).reverse());
    let A = 0, cx = 0, cy = 0, I = 0; // aire, centre et inertie de l'ensemble
    for (const f of formes) for (let i = 0; i < f.length; i++) { const [x0, y0] = f[i], [x1, y1] = f[(i + 1) % f.length], c = x0 * y1 - x1 * y0; A += c / 2; cx += (x0 + x1) * c / 6; cy += (y0 + y1) * c / 6; I += c * (x0 * x0 + x0 * x1 + x1 * x1 + y0 * y0 + y0 * y1 + y1 * y1) / 12; }
    cx /= A; cy /= A; I -= A * (cx * cx + cy * cy); cy *= 1 - bas; // « bas » : un objet lesté est plus stable
    this.cx = cx; this.cy = cy; this.m = A * densite; this.I = I * densite; this.x = this.y = 0; this.a = a; this.vx = this.vy = this.w = 0; this.fixe = fixe; this.dort = 0; this.touche = false;
    this.formes = formes.map(f => ({ v: f.map(([px, py]) => [px - cx, py - cy]), n: f.map((p, i) => { const q = f[(i + 1) % f.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); return [dy / l, -dx / l]; }) })); this.monde = this.formes.map(f => ({ v: f.v.map(() => [0, 0]), n: f.n.map(() => [0, 0]), x0: 0, x1: 0, y0: 0, y1: 0 }));
    this.poser(x, y, a);
  }
  get im() { return this.fixe ? 0 : 1 / this.m; }
  get ii() { return this.fixe ? 0 : 1 / this.I; }
  // place le milieu du pied en (x, y)
  poser(x, y, a = this.a) { const c = Math.cos(a), s = Math.sin(a); this.a = a; this.x = x + c * this.cx - s * this.cy; this.y = y + s * this.cx + c * this.cy; this.maj(); return this; }
  pied() { const c = Math.cos(this.a), s = Math.sin(this.a); return [this.x - c * this.cx + s * this.cy, this.y - s * this.cx - c * this.cy]; }
  maj() {
    const c = Math.cos(this.a), s = Math.sin(this.a); this.x0 = this.y0 = 1e9; this.x1 = this.y1 = -1e9;
    this.formes.forEach((f, k) => { const m = this.monde[k]; m.x0 = m.y0 = 1e9; m.x1 = m.y1 = -1e9;
      for (let i = 0; i < f.v.length; i++) { const [px, py] = f.v[i], [nx, ny] = f.n[i], q = m.v[i], n = m.n[i]; q[0] = this.x + c * px - s * py; q[1] = this.y + s * px + c * py; n[0] = c * nx - s * ny; n[1] = s * nx + c * ny; if (q[0] < m.x0) m.x0 = q[0]; if (q[0] > m.x1) m.x1 = q[0]; if (q[1] < m.y0) m.y0 = q[1]; if (q[1] > m.y1) m.y1 = q[1]; }
      this.x0 = Math.min(this.x0, m.x0); this.x1 = Math.max(this.x1, m.x1); this.y0 = Math.min(this.y0, m.y0); this.y1 = Math.max(this.y1, m.y1); });
  }
}

// l'arête de A la plus éloignée de B
function ecart(A, B) { let e = -1e9, k = 0; for (let i = 0; i < A.v.length; i++) { const [nx, ny] = A.n[i], [vx, vy] = A.v[i]; let d = 1e9; for (const p of B.v) d = Math.min(d, (p[0] - vx) * nx + (p[1] - vy) * ny); if (d > e) { e = d; k = i; } } return [e, k]; }
// jusqu'à deux points de contact entre deux formes ; la normale va de A vers B
function croiser(A, B, marge) {
  const [ea, ia] = ecart(A, B); if (ea > marge) return null; const [eb, ib] = ecart(B, A); if (eb > marge) return null;
  const inv = eb > ea + .002, P = inv ? B : A, Q = inv ? A : B, i = inv ? ib : ia, [nx, ny] = P.n[i], a = P.v[i], b = P.v[(i + 1) % P.v.length];
  let j = 0, m = 1e9; for (let k = 0; k < Q.n.length; k++) { const d = Q.n[k][0] * nx + Q.n[k][1] * ny; if (d < m) { m = d; j = k; } }
  const tx = -ny, ty = nx, L = (b[0] - a[0]) * tx + (b[1] - a[1]) * ty; let p = Q.v[j], q = Q.v[(j + 1) % Q.v.length], u = (p[0] - a[0]) * tx + (p[1] - a[1]) * ty, v = (q[0] - a[0]) * tx + (q[1] - a[1]) * ty;
  const en = t => { const k = Math.abs(v - u) < 1e-9 ? 0 : (t - u) / (v - u); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }, lo = Math.max(0, Math.min(u, v)), hi = Math.min(L, Math.max(u, v)); if (lo > hi) return null;
  const pts = []; for (const t of hi - lo < .01 ? [(lo + hi) / 2] : [lo, hi]) { const w = en(t), s = (w[0] - a[0]) * nx + (w[1] - a[1]) * ny; if (s <= marge) pts.push([w[0] - nx * s / 2, w[1] - ny * s / 2, s]); }
  return pts.length ? { nx: inv ? -nx : nx, ny: inv ? -ny : ny, pts } : null;
}

export class Monde {
  corps = []; contacts = new Map(); chocs = [];
  ajouter(c) { c.id = this.suite = (this.suite || 0) + 1; this.corps.push(c); return c; }
  oter(c) { const i = this.corps.indexOf(c); if (i >= 0) this.corps.splice(i, 1); for (const [k, v] of this.contacts) if (v.a === c || v.b === c) this.contacts.delete(k); }
  // avance de dt secondes (un soixantième, en général) ; remplit « chocs » avec les nouveaux contacts
  pas(dt) {
    const { corps } = this, neufs = new Map(); this.chocs = []; for (const c of corps) c.touche = false;
    for (let i = 0; i < corps.length; i++) for (let j = i + 1; j < corps.length; j++) {
      const a = corps[i], b = corps[j], e = REG.marge; if ((a.fixe && b.fixe) || a.x0 > b.x1 + e || b.x0 > a.x1 + e || a.y0 > b.y1 + e || b.y0 > a.y1 + e) continue;
      for (let k = 0; k < a.monde.length; k++) for (let l = 0; l < b.monde.length; l++) {
        const A = a.monde[k], B = b.monde[l]; if (A.x0 > B.x1 + e || B.x0 > A.x1 + e || A.y0 > B.y1 + e || B.y0 > A.y1 + e) continue; const r = croiser(A, B, e); if (!r) continue;
        const cle = a.id * 65536 + b.id + ':' + k + ':' + l, vieux = this.contacts.get(cle), im = a.im + b.im, tx = -r.ny, ty = r.nx; let v = 0;
        const pts = r.pts.map(([x, y, s]) => { const ax = x - a.x, ay = y - a.y, bx = x - b.x, by = y - b.y, na = ax * r.ny - ay * r.nx, nb = bx * r.ny - by * r.nx, ta = ax * ty - ay * tx, tb = bx * ty - by * tx, vn = (b.vx - b.w * by - a.vx + a.w * ay) * r.nx + (b.vy + b.w * bx - a.vy - a.w * ax) * r.ny; v = Math.min(v, vn);
          const o = vieux?.pts.find(o => Math.abs(o.x - x) + Math.abs(o.y - y) < .12); return { x, y, ax, ay, bx, by, s0: s - ((bx - ax) * r.nx + (by - ay) * r.ny), na, nb, ta, tb, mn: 1 / (im + na * na * a.ii + nb * nb * b.ii), mt: 1 / (im + ta * ta * a.ii + tb * tb * b.ii), jn: o?.jn || 0, jt: o?.jt || 0 }; });
        neufs.set(cle, { a, b, nx: r.nx, ny: r.ny, pts }); a.touche = b.touche = true; if (!vieux && v < -.8) this.chocs.push({ a, b, v: -v, x: r.pts[0][0], y: r.pts[0][1] });
      }
    }
    this.contacts = neufs; const C = [...neufs.values()], h = dt / REG.sous, mou = doux(REG.hz, REG.amorti, h), dur = doux(REG.hz * 1.6, REG.amorti, h), fw = 1 / (1 + h * REG.penche), fv = 1 / (1 + h * .02);
    for (const c of corps) { c.px = c.x; c.py = c.y; c.pa = c.a; }
    for (let n = 0; n < REG.sous; n++) {
      for (const c of corps) if (!c.fixe) { c.vy -= REG.g * h; c.vx *= fv; c.w *= fw; }
      for (const c of C) for (const p of c.pts) this.elan(c, p, p.jn, p.jt);
      if (n & 1) for (let i = C.length; i--;) this.resoudre(C[i], h, C[i].a.fixe || C[i].b.fixe ? dur : mou); else for (const c of C) this.resoudre(c, h, c.a.fixe || c.b.fixe ? dur : mou);
      for (const c of corps) if (!c.fixe) { c.x += c.vx * h; c.y += c.vy * h; c.a += c.w * h; }
      for (const c of C) this.resoudre(c, h, null);
    }
    for (const c of corps) if (!c.fixe) { c.maj(); c.dort = Math.abs(c.vx) + Math.abs(c.vy) + Math.abs(c.w) < .12 ? c.dort + dt : 0; }
  }
  elan({ a, b, nx, ny }, p, jn, jt) { const x = nx * jn - ny * jt, y = ny * jn + nx * jt; if (!a.fixe) { a.vx -= x / a.m; a.vy -= y / a.m; a.w -= (p.na * jn + p.ta * jt) / a.I; } if (!b.fixe) { b.vx += x / b.m; b.vy += y / b.m; b.w += (p.nb * jn + p.tb * jt) / b.I; } }
  resoudre(c, h, mou) {
    const { a, b, nx, ny } = c, da = a.a - a.pa, db = b.a - b.pa;
    for (const p of c.pts) { // les corps ne se traversent pas
      const dx = b.x - b.px - a.x + a.px + p.bx - db * p.by - p.ax + da * p.ay, dy = b.y - b.py - a.y + a.py + p.by + db * p.bx - p.ay - da * p.ax, s = p.s0 + dx * nx + dy * ny; let biais = 0, masse = 1, garde = 0;
      if (s > 0) biais = s / h; else if (mou) { biais = Math.max(mou.taux * Math.min(0, s + REG.enfonce), -REG.pousse); masse = mou.masse; garde = mou.garde; }
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + p.nb * b.w - p.na * a.w, j = Math.max(-p.jn, -p.mn * masse * (vn + biais) - garde * p.jn); p.jn += j; this.elan(c, p, j, 0);
    }
    for (const p of c.pts) { const vt = -(b.vx - a.vx) * ny + (b.vy - a.vy) * nx + p.tb * b.w - p.ta * a.w, max = REG.frotte * p.jn, j = Math.max(-max, Math.min(max, p.jt - p.mt * vt)) - p.jt; p.jt += j; this.elan(c, p, 0, j); }
  }
}
