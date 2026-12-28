// « But » : le ballon. Vol, effet, vent, rebonds, poteaux et filet, sans affichage : le jeu, les gardiens et les robots de parcours.mjs partagent ce calcul.
// Repère : la ligne de but est en z = 0, le tireur est du côté de +z, y monte. Mètres et secondes.
export const L = 2.7, H = 2.2, RP = .07, FOND = 1.55, HAUT = .75, POINT = 10, G = 9.8, PAS = 1 / 240; // demi-largeur et hauteur du but, rayon des poteaux, profondeur du filet en bas et en haut, distance du tir
// r rayon, k frein de l'air, e rebond, mu accroche, mag effet, vent prise au vent, poids : ce qu'il bouscule
export const BALLES = {
  ballon: { r: .2, k: .013, e: .62, mu: .5, mag: 1, vent: 1, poids: 1 },
  plage: { r: .3, k: .062, e: .78, mu: .35, mag: 1.5, vent: 2.1, poids: .5 },
  pasteque: { r: .26, k: .007, e: .26, mu: .7, mag: .6, vent: .45, poids: 2.4 },
  neige: { r: .23, k: .02, e: .08, mu: .8, mag: .8, vent: .8, poids: 1.2 },
};
export const SOLS = { pre: { e: 1, f: .55 }, plage: { e: .55, f: 1.6 }, neige: { e: .5, f: 1.1 }, nuit: { e: 1, f: .55 } }; // rebond, freinage quand il roule
export const alea = o => { o.g = (o.g * 16807 + 11) % 2147483647; return o.g / 2147483647; }; // hasard rejouable : le ralenti refait exactement le même tir
export const borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mel = (a, b, t) => a + (b - a) * t;
const hyp = Math.hypot;

export function ballon(type = 'ballon', x = 0) { const t = BALLES[type]; return { type, r: t.r, p: [x, t.r, POINT], v: [0, 0, 0], w: [0, 0, 0], t: 0, but: false, dehors: false, touche: 0, sol: 0 }; }

/* ── Choc contre une surface : n normale vers le ballon, vs vitesse de la surface. Le frottement change la vitesse et la rotation. Rend la force du choc ── */
function choc(b, n, e, mu, vs = [0, 0, 0]) {
  const { v, w, r } = b, rx = v[0] - vs[0], ry = v[1] - vs[1], rz = v[2] - vs[2], vn = rx * n[0] + ry * n[1] + rz * n[2]; if (vn >= 0) return 0; const j = -(1 + e) * vn;
  const cx = rx - vn * n[0] - r * (w[1] * n[2] - w[2] * n[1]), cy = ry - vn * n[1] - r * (w[2] * n[0] - w[0] * n[2]), cz = rz - vn * n[2] - r * (w[0] * n[1] - w[1] * n[0]), c = hyp(cx, cy, cz), f = c > 1e-6 ? Math.min(.4, mu * j / c) : 0, tx = -cx * f, ty = -cy * f, tz = -cz * f;
  v[0] += n[0] * j + tx; v[1] += n[1] * j + ty; v[2] += n[2] * j + tz; const q = -1.5 / r; w[0] += q * (n[1] * tz - n[2] * ty); w[1] += q * (n[2] * tx - n[0] * tz); w[2] += q * (n[0] * ty - n[1] * tx); return -vn;
}
// distance du ballon à une capsule [a, b, rayon] : { d enfoncement, n normale, u position le long }
export function contact(p, r, a, b, R) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], l = ux * ux + uy * uy + uz * uz, u = l ? borne(((p[0] - a[0]) * ux + (p[1] - a[1]) * uy + (p[2] - a[2]) * uz) / l) : 0, x = p[0] - a[0] - ux * u, y = p[1] - a[1] - uy * u, z = p[2] - a[2] - uz * u, d = hyp(x, y, z) || 1e-6; return { d: r + R - d, n: [x / d, y / d, z / d], u }; }
const XP = L + RP, YP = H + RP, CADRE = [['poteau', [-XP, 0, 0], [-XP, YP, 0]], ['poteau', [XP, 0, 0], [XP, YP, 0]], ['barre', [-XP, YP, 0], [XP, YP, 0]]];
export const profondeur = y => mel(FOND, HAUT, borne(y / H)); // du filet, selon la hauteur

/* Un pas de temps. M : { vent [x, z], sol, corps : capsules { a, b, r, v, e, id, prend, fixe } }. Ajoute à M.ev ce qui s'est passé. */
export function pas(b, M, dt = PAS) {
  const B = BALLES[b.type], { p, v, w, r } = b, ev = M.ev; b.t += dt; if (b.pris) return;
  const s = hyp(...v), k = B.k * s, m = .021 * B.mag, vx = v[0], vy = v[1], vz = v[2];
  v[0] += (-k * vx + m * (w[1] * vz - w[2] * vy) + (M.vent && !b.but ? M.vent[0] * B.vent : 0)) * dt; v[1] += (-k * vy + m * (w[2] * vx - w[0] * vz) - G) * dt; v[2] += (-k * vz + m * (w[0] * vy - w[1] * vx) + (M.vent && !b.but ? (M.vent[1] || 0) * B.vent : 0)) * dt; const q = 1 - .25 * dt; w[0] *= q; w[1] *= q; w[2] *= q;
  const z0 = p[2]; p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt;
  // sol
  if (p[1] < r) { p[1] = r; const S = M.sol || SOLS.pre; if (v[1] < -.55) { const f = choc(b, [0, 1, 0], B.e * S.e, B.mu); b.sol++; ev?.push({ t: 'sol', f }); } else { v[1] = Math.max(0, v[1]); choc(b, [0, 1, 0], 0, B.mu); const h = hyp(v[0], v[2]), a = Math.max(0, 1 - S.f * (.6 + h * .25) * dt / Math.max(.05, h)); v[0] *= a; v[2] *= a; w[0] = v[2] / r; w[2] = -v[0] / r; } }
  // montants
  if (Math.abs(p[2]) < .5) for (const [t, a, c] of CADRE) { const q = contact(p, r, a, c, RP); if (q.d > 0) { p[0] += q.n[0] * q.d; p[1] += q.n[1] * q.d; p[2] += q.n[2] * q.d; const f = choc(b, q.n, B.e * .95 + .08, .3); if (f > .3) { b.cadre = t; ev?.push({ t, f, x: p[0], y: p[1] }); } } }
  // gardien, mur, seaux : une surface qui avance pousse le ballon
  if (M.corps) for (const c of M.corps) { const q = contact(p, r, c.a, c.b || c.a, c.r); if (q.d <= 0) continue; if (c.prend && !b.but && v[2] < 0) { b.pris = c.id; b.touche++; ev?.push({ t: 'pris', id: c.id, f: s }); return; } p[0] += q.n[0] * q.d; p[1] += q.n[1] * q.d; p[2] += q.n[2] * q.d; if (p[1] < r) p[1] = r; const f = choc(b, q.n, c.e ?? .42, .4, c.v); if (f > .25) { if (!c.fixe) b.touche++; b.dernier = c.id; ev?.push({ t: c.fixe ? 'mur' : 'arret', id: c.id, f, c }); } }
  // la ligne : le ballon doit la passer tout entier
  if (!b.but && !b.dehors && p[2] < -r && z0 >= -r) { const dans = Math.abs(p[0]) < L && p[1] < H; b[dans ? 'but' : 'dehors'] = true; b.passe = [p[0], p[1]]; ev?.push({ t: dans ? 'but' : 'dehors', x: p[0], y: p[1], f: s }); }
  // filet : souple, il se gonfle, freine et rend un peu
  if (p[2] < 0 && (b.but || b.dehors)) { const tire = (n, d) => { if (d <= 0) return; const vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2], a = 150 * d * (vn > 0 ? .3 : 1) - (vn > 0 ? 5 : 10) * vn; if (a > 0) { v[0] += n[0] * a * dt; v[1] += n[1] * a * dt; v[2] += n[2] * a * dt; } const h = 1 - 3.2 * dt; v[0] *= h; v[1] *= h; v[2] *= h; if (!b.filet) { b.filet = b.t; ev?.push({ t: 'filet', f: s }); } b.creux = Math.max(b.creux || 0, d); }, y = borne(p[1], 0, H), P = profondeur(y);
    if (b.but) { const i = hyp(1, (FOND - HAUT) / H), nz = 1 / i, ny = -(FOND - HAUT) / H / i; tire([0, ny, nz], (-p[2] - P + r * .6) / i); tire([1, 0, 0], -p[0] - L + r * .6); tire([-1, 0, 0], p[0] - L + r * .6); tire([0, -1, 0], p[1] - H + r * .6); }
    else if (p[2] > -P - r) { const ax = Math.abs(p[0]); if (p[1] < H - .1 && ax > L - .3 && ax < L + r) tire([Math.sign(p[0]), 0, 0], L + r * .8 - ax); else if (ax < L + r && p[1] > H - .5 && p[1] < H + r) tire([0, 1, 0], H + r - p[1]); } }
}

/* ── Le tir : de la cible voulue à la vitesse de départ. Le vent n'est jamais compris dans le calcul : à toi de le deviner ──
   cible [x, y] dans le plan du but, force 0 à 1, courbe -1 à 1 (positive : le ballon part à droite puis revient à gauche) */
export const vitesse = force => mel(11.5, 23, borne(force, 0, 1.4));
export function tir(type, cible, force, courbe = 0, x0 = 0) {
  const b = ballon(type, x0), B = BALLES[type], vt = vitesse(force) * (type === 'plage' ? .92 : type === 'pasteque' ? .9 : 1), T = (POINT) / vt, tx = cible[0], rase = cible[1] < .42, ty = Math.max(b.r, cible[1]);
  const wy = courbe * 64 * mel(1.25, .85, borne(force)), wx = rase ? -14 : mel(5, 14, borne(force)) * (B.mag > .5 ? 1 : .5); let v = [(tx - x0) / T, rase ? .35 : (ty - b.r) / T + G * T / 2, -vt];
  for (let i = 0; i < 9; i++) { const c = ballon(type, x0); c.v = [...v]; c.w = [wx, wy, 0]; let n = 0; while (c.p[2] > 0 && c.t < 3 && n++ < 900) { if (!rase) c.p[1] += 50; pas(c, { sol: SOLS.pre }); if (!rase) c.p[1] -= 50; } if (c.t >= 3) break; v[0] -= (c.p[0] - tx) / c.t; if (!rase) v[1] -= (c.p[1] - ty) / c.t; }
  b.v = v; b.w = [wx, wy, 0]; return b;
}
// où le ballon passera à la distance z, si rien ne le touche ; lecture : part de l'effet que l'on devine
export function prevoir(b, z = 0, lecture = 1) { const vz = b.v[2]; if (vz > -.5) return null; const t = (b.p[2] - z) / -vz, m = .021 * BALLES[b.type].mag; if (t < 0) return null; const ax = m * (b.w[1] * vz) * lecture, ay = m * (-b.w[0] * vz) * lecture - G; let y = b.p[1] + b.v[1] * t + ay * t * t / 2; if (y < b.r) y = b.r + Math.min(.3, (b.r - y) * .25); return { x: b.p[0] + b.v[0] * t + ax * t * t / 2, y, t }; }
export const copie = o => structuredClone(o);

/* ── Les seaux : posés, empilés, ils basculent quand on les touche ou quand leur appui s'en va ── */
export const SEAU = { r: .24, h: .44 };
export function seau(x, y, z = -.35) { return { x, y, z, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, wx: 0, wz: 0, tombe: false }; }
export function passeSeaux(S, b, dt, ev) {
  const R = SEAU.r, D = SEAU.h; for (const s of S) {
    if (b && !b.pris) { const cy = s.y + D / 2, q = contact(b.p, b.r, [s.x, cy - .08, s.z], [s.x, cy + .08, s.z], R * .98); if (q.d > 0) { const m = BALLES[b.type].poids, f = b.v[0] * q.n[0] + b.v[1] * q.n[1] + b.v[2] * q.n[2]; if (f < 0) { const i = -f * m / (m + .7) * 1.3; s.vx -= q.n[0] * i; s.vy -= q.n[1] * i * .5 - 1.2; s.vz -= q.n[2] * i; b.v[0] += q.n[0] * i * .7 / m; b.v[1] += q.n[1] * i * .4 / m; b.v[2] += q.n[2] * i * .7 / m; ev?.push({ t: 'seau', f: i }); } s.tombe = true; } }
    if (s.tombe) { s.vy -= G * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (!s.w) { s.w = 1; s.wx = s.vz * 2.4 || 1; s.wz = -s.vx * 2.4; } s.rx += s.wx * dt; s.rz += s.wz * dt; if (s.y < 0) { s.y = 0; if (s.vy < -1) ev?.push({ t: 'seau', f: -s.vy * .5 }); s.vy *= -.35; s.vx *= .6; s.vz *= .6; s.wx *= .5; s.wz *= .5; const c = a => Math.round(a / (Math.PI / 2)) * Math.PI / 2; if (Math.abs(s.vy) < .6) { const k = Math.abs(s.rx) + Math.abs(s.rz) < .5 ? 0 : 1; s.rx += ((k && Math.abs(s.rx) > Math.abs(s.rz) ? Math.sign(s.rx) * Math.max(1, Math.abs(c(s.rx) / 1.5708)) * 1.5708 : 0) - s.rx) * .3; s.wx *= .5; s.wz *= .5; } } if (s.z < -1.1) { s.z = -1.1; s.vz *= -.2; } }
    else { const appui = s.y < .02 || S.some(o => o !== s && !o.tombe && Math.abs(o.y + D - s.y) < .05 && Math.abs(o.x - s.x) < R * 1.6); if (!appui) { s.tombe = true; ev?.push({ t: 'seau', f: 1 }); } for (const o of S) if (o !== s && o.tombe && hyp(o.vx, o.vy, o.vz) > 1.4 && hyp(o.x - s.x, o.y - s.y, o.z - s.z) < R * 2) { s.tombe = true; s.vx += o.vx * .45; s.vz += o.vz * .45; s.vy += .6; o.vx *= .6; o.vz *= .6; ev?.push({ t: 'seau', f: 1.4 }); } }
  }
}
