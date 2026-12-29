// « Boing » : la balle, sans aucun affichage. Pistes (forme, relief, bords), obstacles qui bougent, tuyaux, tremplins, planètes et trou. Même résultat à chaque lancer identique.
// Avancer, c'est aller vers les z négatifs. Une balle : p = [x, y, z] où y est le point qui touche le sol.
const { hypot, abs, min, max, sin, cos, sqrt, PI } = Math;
export const R = .3, PAS = 1 / 120, G = 15, TROU = .47, BORD = .36, VMAX = 15.5;
export const borne = (v, a = 0, b = 1) => max(a, min(b, v)), mel = (a, b, t) => a + (b - a) * t, doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); };

/* ── Formes à plat : distance au bord, négative dedans ──
   ['d', x, z, r] disque · ['r', x, z, largeur, longueur, arrondi, angle] rectangle · ['l', [[x, z], …], largeur] ruban */
export function dist(f, x, z) {
  if (f[0] === 'd') return hypot(x - f[1], z - f[2]) - f[3];
  if (f[0] === 'r') { let a = x - f[1], b = z - f[2]; if (f[6]) { const c = cos(f[6]), s = sin(f[6]), t = a * c - b * s; b = a * s + b * c; a = t; } const r = f[5] ?? .4, q = abs(a) - f[3] / 2 + r, w = abs(b) - f[4] / 2 + r; return hypot(max(q, 0), max(w, 0)) + min(max(q, w), 0) - r; }
  let m = 1e9; const P = f[1]; for (let i = 0; i < P.length - 1; i++) m = min(m, segment(x, z, P[i], P[i + 1])); return m - f[2] / 2;
}
let us = 0; // place du point le plus proche sur le dernier segment mesuré
const segment = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz; us = l ? borne(((x - a[0]) * dx + (z - a[1]) * dz) / l) : 0; return hypot(x - a[0] - dx * us, z - a[1] - dz * us); };
const union = (L, x, z) => { let m = 1e9; for (const f of L) m = min(m, dist(f, x, z)); return m; };
// le contour d'une piste : ce qui est dedans, moins les îlots ; et le sol, moins les mares
export const contour = (p, x, z) => { let d = union(p.forme, x, z); if (p.moins) d = max(d, -union(p.moins, x, z)); return d; };
export const solide = (p, x, z) => { const d = contour(p, x, z); return p.mares ? max(d, -union(p.mares, x, z)) : d; };
export const ouvert = (p, x, z) => p.ouvert ? union(p.ouvert, x, z) < 0 : false;

/* ── Relief : [genre, …]
   ['pente', x0, z0, x1, z1, h] monte de h entre deux points · ['bosse', x, z, r, h] · ['cuve', x, z, r, h] · ['tremplin', x0, z0, x1, z1, h] pente qui finit raide · ['talus', h, l] bords relevés · ['gateau', x, z, [[r, h], …]] étages */
export function haut(p, x, z) {
  let y = p.y || 0; if (p.relief) for (const r of p.relief) {
    if (r[0] === 'pente' || r[0] === 'tremplin') { const dx = r[3] - r[1], dz = r[4] - r[2], u = borne(((x - r[1]) * dx + (z - r[2]) * dz) / (dx * dx + dz * dz)); y += r[5] * (r[0] === 'pente' ? u * u * (3 - 2 * u) : u * u); }
    else if (r[0] === 'bosse') { const d = hypot(x - r[1], z - r[2]) / r[3]; if (d < 1) y += r[4] * (1 - d * d) ** 2; }
    else if (r[0] === 'dos') { const d = abs(z - r[1]) / r[2]; if (d < 1) y += r[3] * (1 - d * d) ** 2; }
    else if (r[0] === 'cuve') { const d = hypot(x - r[1], z - r[2]) / r[3]; if (d < 1) y -= r[4] * (1 - d * d); }
    else if (r[0] === 'talus') { const d = -contour(p, x, z); if (d < r[2]) y += r[1] * (1 - max(0, d) / r[2]) ** 2; }
    else if (r[0] === 'gateau') { const d = hypot(x - r[1], z - r[2]); for (const [a, b, h] of r[3]) y += h * (1 - doux(a, b, d)); }
  } return y;
}

/* ── Un trou prêt à jouer : courbes découpées, bornes ── */
const catmull = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export function courbe(P, n = 14) { const q = [], L = [0]; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) q.push([0, 1, 2].map(j => catmull(P[max(0, i - 1)][j], P[i][j], P[i + 1][j], P[min(P.length - 1, i + 2)][j], k / n))); q.push([...P.at(-1)]); for (let i = 1; i < q.length; i++) L.push(L[i - 1] + hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1], q[i][2] - q[i - 1][2])); return { q, L, l: L.at(-1) }; }
export function surCourbe(c, s) { s = borne(s, 0, c.l); let a = 0, b = c.L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; c.L[m] <= s ? a = m : b = m; } const d = c.L[b] - c.L[a] || 1, u = (s - c.L[a]) / d, A = c.q[a], B = c.q[b]; return { p: [0, 1, 2].map(i => mel(A[i], B[i], u)), t: [0, 1, 2].map(i => (B[i] - A[i]) / d) }; }
export function preparer(T) { T.rails?.forEach(r => { if (r.pts) r.c = courbe(r.pts); }); T.bas ??= min(...T.pistes.map(p => { let m = p.y || 0; for (const r of p.relief || []) if (r[0] === 'cuve') m -= r[4]; return m; })) - 1.3; const pose = (x, y, z) => solSous(T, x, y + 1, z, 0, 9)[1]; if (Array.isArray(T.trou)) T.trou[2] = pose(T.trou[0], T.trou[2] || 0, T.trou[1]); if (!T.vole) T.etoile[1] = pose(...T.etoile); return T; }

export const balle = (x, y, z) => ({ p: [x, y, z], v: [0, 0, 0], sol: true, piste: 0, rail: null, canon: null, attend: 0, calme: 0, finie: '', chute: 0, zone: '', dansTrou: null });
export const clone = b => ({ ...b, p: [...b.p], v: [...b.v], rail: b.rail && { ...b.rail }, dansTrou: b.dansTrou && [...b.dansTrou] });
export const placeTrou = (T, t) => typeof T.trou === 'function' ? T.trou(t) : T.trou;
const ZERO = [0, 0, 0], decal = (p, t) => p.bouge ? p.bouge(t) : ZERO;
// vitesse du sol à cet endroit : plateau tournant, bac, tapis roulant
function vitesseSol(T, p, x, z, t) {
  let vx = 0, vz = 0; if (p.bouge) { const a = p.bouge(t - .01), b = p.bouge(t + .01); vx = (b[0] - a[0]) * 50; vz = (b[2] - a[2]) * 50; }
  for (const m of T.maneges || []) if (T.pistes[m.piste || 0] === p && hypot(x - m.x, z - m.z) < m.r) { vx -= m.w * (z - m.z); vz += m.w * (x - m.x); }
  return [vx, vz];
}
// le sol sous un point : la plus haute piste qu'on peut toucher
export function solSous(T, x, y, z, t) { let k = -1, h = -1e9; for (let i = 0; i < T.pistes.length; i++) { const p = T.pistes[i], [a, b, c] = decal(p, t); if (solide(p, x - a, z - c) > 0) continue; const e = haut(p, x - a, z - c) + b; if (e < y + .3 && e > h) { h = e; k = i; } } return [k, h]; }

/* ── Un pas de temps ── ev reçoit ce qui arrive : { t: genre, f: force, … } */
export function pas(T, b, t, ev) {
  if (b.finie) return; const { p, v } = b, dt = PAS;
  if (b.attend > 0) { b.attend -= dt; if (b.attend <= 0 && b.saut) { const s = b.saut; b.saut = null; p[0] = s.de[0]; p[1] = s.de[1]; p[2] = s.de[2]; const e = s.t; v[0] = (s.vers[0] - p[0]) / e; v[2] = (s.vers[2] - p[2]) / e; v[1] = (s.vers[1] - p[1]) / e + G * e / 2; b.sol = false; b.libre = .3; ev?.push({ t: 'lance', id: s.id }); } return; }
  if (b.canon != null) { const c = T.rails[b.canon].canon, a = c.angle(t); p[0] = c.x + sin(a) * .2; p[1] = c.y + .3; p[2] = c.z - cos(a) * .2; return; }
  if (b.dansTrou) { const [x, z] = placeTrou(T, t); b.chute += dt; p[0] += (x - p[0]) * .16; p[2] += (z - p[2]) * .16; v[1] -= G * dt; p[1] += v[1] * dt; if (b.chute > .22) b.finie = 'trou'; return; }
  if (b.rail) { const r = T.rails[b.rail.i], c = b.rail.c || r.c; let e = b.rail, q = surCourbe(c, e.s); if (r.libre) { e.v -= G * .8 * q.t[1] * dt; e.v -= .25 * e.v * dt; if (e.v > 0 && e.v < .4) e.v = -1.5; } else e.v += ((r.v || 7) - e.v) * min(1, dt * 5); e.s += e.v * dt; q = surCourbe(c, e.s); p[0] = q.p[0]; p[1] = q.p[1]; p[2] = q.p[2]; v[0] = q.t[0] * e.v; v[1] = q.t[1] * e.v; v[2] = q.t[2] * e.v;
    if (e.s <= 0 || e.s >= c.l) { b.rail = null; b.libre = .35; if (e.s >= c.l) { if (r.canon) { b.canon = e.i; v[0] = v[1] = v[2] = 0; ev?.push({ t: 'canon' }); return; } const k = r.sort ? (r.sort + (r.garde || 0) * e.v0) / (hypot(...v) || 1) : 1; for (let i = 0; i < 3; i++) v[i] *= k; if (r.sortie) { const l = r.sort + (r.garde || 0) * e.v0; v[0] = r.sortie[0] * l; v[1] = r.sortie[1] * l; v[2] = r.sortie[2] * l; } ev?.push({ t: 'sort', id: r.id }); } else ev?.push({ t: 'recule', id: r.id }); } return; }
  b.libre = max(0, (b.libre || 0) - dt);

  /* forces */
  const vitesse = hypot(v[0], v[2]); if (T.astres) for (const a of T.astres) { const dx = a.x - p[0], dz = a.z - p[2], d = hypot(dx, dz) || 1; if (d < a.r && vitesse > .35) { const f = a.f * (1 - d / a.r); v[0] += dx / d * f * dt; v[2] += dz / d * f * dt; } }
  for (const s of T.souffles || []) if (dist(s.forme, p[0], p[2]) < 0 && s.actif(t)) { v[0] += s.v[0] * dt; v[2] += s.v[1] * dt; }
  const g = G * (T.pesanteur || 1);
  v[1] -= g * dt; p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt;

  /* bords des pistes */
  for (let i = 0; i < T.pistes.length; i++) {
    const q = T.pistes[i], [ox, oy, oz] = decal(q, t), x = p[0] - ox, z = p[2] - oz, d = contour(q, x, z); if (d < -R || d > R) continue; const e = .01, nx = contour(q, x + e, z) - contour(q, x - e, z), nz = contour(q, x, z + e) - contour(q, x, z - e), l = hypot(nx, nz) || 1, X = nx / l, Z = nz / l, bx = x - X * (d + .02), bz = z - Z * (d + .02), h = haut(q, bx, bz) + oy;
    if (d > 0 ? p[1] > h - .12 || p[1] < h - 1.4 || q.pont : ouvert(q, bx, bz) || p[1] > h + BORD || p[1] < h - .35) continue;
    const s = d > 0 ? -1 : 1, [wx, wz] = q.bouge ? vitesseSol({ pistes: [] }, q, x, z, t) : ZERO, pe = d > 0 ? R - d : d + R, vn = ((v[0] - wx) * X + (v[2] - wz) * Z) * s; p[0] -= X * pe * s; p[2] -= Z * pe * s; if (vn > 0) { const k = (1 + (T.rebond || .74)) * vn; v[0] -= X * k * s; v[2] -= Z * k * s; if (vn > .5) ev?.push({ t: 'bord', f: vn }); }
  }
  /* obstacles : des capsules, qui bougent ou non */
  if (T.corps) for (const c of T.corps(t)) {
    if (p[1] > c.y1 || p[1] + 2 * R < c.y0) continue; const l = segment(p[0], p[2], c.a, c.b), u = us, d = l - c.r - R; if (d > 0) continue; const qx = mel(c.a[0], c.b[0], u), qz = mel(c.a[1], c.b[1], u); let X = p[0] - qx, Z = p[2] - qz; const k = hypot(X, Z) || 1; X /= k; Z /= k; if (l < 1e-6) { X = 0; Z = 1; }
    const wx = c.va ? mel(c.va[0], c.vb[0], u) : 0, wz = c.va ? mel(c.va[1], c.vb[1], u) : 0, vn = (v[0] - wx) * X + (v[2] - wz) * Z; p[0] -= X * d; p[2] -= Z * d; if (vn < 0) { const j = c.boing ? max(-vn * 1.05, c.boing) - vn : -(1 + (c.e ?? .6)) * vn; v[0] += X * j; v[2] += Z * j; if (c.boing) v[1] = max(v[1], 1.4); if (vn < -.3 || c.boing) ev?.push({ t: c.boing ? 'boing' : 'choc', f: -vn, id: c.id, genre: c.genre }); }
  }
  /* sol */
  const [k, h] = solSous(T, p[0], p[1], p[2], t), avant = b.sol; b.sol = false; b.zone = '';
  if (k >= 0 && p[1] <= h + .004) {
    const q = T.pistes[k], [ox, oy, oz] = decal(q, t), x = p[0] - ox, z = p[2] - oz, e = .02, gx = (haut(q, x + e, z) - haut(q, x - e, z)) / (2 * e), gz = (haut(q, x, z + e) - haut(q, x, z - e)) / (2 * e), vy = v[0] * gx + v[2] * gz, vn = v[1] - vy; p[1] = h; b.sol = true; b.piste = k;
    if (vn < -1.6) { ev?.push({ t: 'sol', f: -vn }); v[1] = vy - vn * .36; if (!avant) { v[0] *= .93; v[2] *= .93; } } else v[1] = vy;
    let frein = 1.15, visc = .3; for (const s of T.sols || []) if (dist(s.forme, p[0], p[2]) < 0 && abs(p[1] - (s.y ?? p[1])) < .6) { b.zone = s.genre; if (s.genre === 'mou') { frein = 5; visc = 1.2; } else if (s.genre === 'glace') { frein = .25; visc = .05; } else if (s.genre === 'elan') { const vl = hypot(...s.v), a = v[0] * s.v[0] / vl + v[2] * s.v[1] / vl; if (a < vl) { v[0] += s.v[0] / vl * 34 * dt; v[2] += s.v[1] / vl * 34 * dt; } const c = (v[0] * s.v[1] - v[2] * s.v[0]) / vl; v[0] -= s.v[1] / vl * c * 5 * dt; v[2] += s.v[0] / vl * c * 5 * dt; frein = 0; visc = 0; if (!b.elan) ev?.push({ t: 'elan' }); } } b.elan = b.zone === 'elan';
    const [wx, wz] = vitesseSol(T, q, p[0], p[2], t), pente = hypot(gx, gz); let rx = v[0] - wx, rz = v[2] - wz; const s = hypot(rx, rz);
    if (s < .16 && pente * G < 1.7) { rx *= .8; rz *= .8; if (s < .05) rx = rz = 0; b.calme += dt; } else { if (s > .3 || pente > .12) b.calme = 0; rx -= g * .72 * gx * dt; rz -= g * .72 * gz * dt; const n = hypot(rx, rz), f = max(0, n - (frein + visc * n) * dt) / (n || 1); rx *= f; rz *= f; }
    v[0] = rx + wx; v[2] = rz + wz; b.rel = hypot(rx, rz);
  } else b.calme = 0;

  /* entrées : tuyaux, tremplins à ressort, portes, soucoupe */
  if (!b.libre) for (let i = 0; i < (T.rails?.length || 0); i++) { const r = T.rails[i], E = typeof r.entre === 'function' ? r.entre(t) : r.entre; if (!E || hypot(p[0] - E.x, p[2] - E.z) > E.r || abs(p[1] - (E.y || 0)) > (E.h || .5)) continue; const vit = hypot(v[0], v[2]); if (r.sens && (v[0] * r.sens[0] + v[2] * r.sens[1]) < .25 * vit) continue;
    if (r.vers) { const f = q => typeof q === 'function' ? q(t) : q, de = f(r.de) || [...p]; b.attend = r.attend || .02; b.saut = { de, vers: f(r.vers), t: r.t, id: r.id }; b.p = [de[0], p[1], de[2]]; v[0] = v[1] = v[2] = 0; } else if (r.porte) { const [X, Z, a] = r.porte, c = cos(a), s = sin(a); p[0] = X; p[2] = Z; p[1] = r.y || 0; const vx = v[0], vz = v[2]; v[0] = vx * c - vz * s; v[2] = vx * s + vz * c; b.libre = .4; } else if (r.vole) { b.rail = { i, s: .001, v: 1, v0: vit, c: courbe(r.vole([...p], t)) }; } else b.rail = { i, s: .001, v: max(vit, r.min || 0), v0: vit };
    ev?.push({ t: 'entre', id: r.id, genre: r.genre }); return; }
  /* le trou */
  const tr = placeTrou(T, t), dx = tr[0] - p[0], dz = tr[1] - p[2], d = hypot(dx, dz), yT = tr[2] ?? 0; if (abs(p[1] - yT) < .3) { const tv = typeof T.trou === 'function' ? T.trou(t + .01).map((a, i) => (a - tr[i]) * 100) : ZERO, rv = hypot(v[0] - tv[0], v[2] - tv[1]);
    if (d < TROU && p[1] < yT + .16) { if (rv < 7.2) { b.dansTrou = tr; v[1] = -.6; ev?.push({ t: 'trou', f: rv }); return; } if (!b.leche) { b.leche = true; v[1] = max(v[1], 1.6); v[0] *= .7; v[2] *= .7; ev?.push({ t: 'leche' }); } }
    else { if (d > 1) b.leche = false; if (d < 1.05 && rv < 3.4 && b.sol) { const f = 6.5 * (1 - d / 1.2) * dt; v[0] += dx / d * f + tv[0] * dt * 2; v[2] += dz / d * f + tv[1] * dt * 2; b.calme = d < .8 ? 0 : b.calme; } } }
  /* tombée : dans une mare, ou hors de la piste */
  let dessous = 1e9; for (const q of T.pistes) { const [ox, oy, oz] = decal(q, t), x = p[0] - ox, z = p[2] - oz; if (q.mares && union(q.mares, x, z) < 0 && contour(q, x, z) < 0) dessous = min(dessous, p[1] - (q.y || 0) - oy); } if (dessous < -.42 && dessous > -1.2 || p[1] < T.bas || T.eau != null && p[1] < T.eau) { b.finie = dessous < 0 || T.eau != null ? 'eau' : 'dehors'; ev?.push({ t: b.finie, f: hypot(...v) }); }
}
export const auRepos = b => !b.finie && !b.rail && !b.dansTrou && b.canon == null && !(b.attend > 0) && b.sol && b.calme > .12;
// frapper : direction (angle, 0 = tout droit vers -z, positif vers la droite) et force de 0 à 1
export const elan = f => 1.3 + (VMAX - 1.3) * f ** 1.25;
export function frappe(b, angle, f) { const s = elan(f); b.v[0] += sin(angle) * s; b.v[2] += -cos(angle) * s; b.calme = 0; b.leche = false; b.elan = false; }
export function feu(T, b, t) { const c = T.rails[b.canon].canon, a = c.angle(t); b.p[0] = c.x + sin(a) * .9; b.p[1] = c.y + 1.1; b.p[2] = c.z - cos(a) * .9; b.v[0] = sin(a) * c.v; b.v[1] = c.vy; b.v[2] = -cos(a) * c.v; b.canon = null; b.sol = false; b.libre = .5; }
