// La bille : petits pas de temps, contacts francs, batteurs qui poussent vraiment. Aucun dessin ici.
import { RB, G, VMAX, DEPART, ARCHE, GAUCHE, DROITE, BUMPERS, BATTEUR as B, ENTREES, TRAMPO, PAROIS, CIBLES, LETTRES, RAIL, surRail } from './plateau.js';
const PAS = 1 / 960, serre = (v, a, b) => Math.max(a, Math.min(b, v)), hasard = (a, b) => a + Math.random() * (b - a);

export function creerPhysique(ev = () => { }) {
  const P = {
    billes: [], bat: [-1, 1].map(s => ({ s, a: B.bas, w: 0, on: false })), cibles: CIBLES.map(c => ({ ...c, bas: false })), trampo: [true, true], t: 0, reste: 0,
    bille(x = DEPART.x, y = DEPART.y) { while (P.billes.some(b => Math.hypot(b.x - x, b.y - y) < 2 * RB)) y += .6; const b = { x, y, h: RB, couloir: x > 5.2, vx: 0, vy: 0, mode: 'libre', ax: x, ay: y, fige: 0, coups: 0, lancee: false, lettre: -1 }; P.billes.push(b); return b; },
    oter(b) { P.billes = P.billes.filter(q => q !== b); },
    attend: () => P.billes.find(b => b.mode === 'libre' && b.x > 5.2 && b.y < DEPART.y + .1 && Math.abs(b.vy) < 1),
    lancer(b, force) { b.vy = 20.5 + 10.5 * force; b.vx = 0; b.lancee = true; ev('lance', { b, force }); },
    // un bond dans les airs, sans contact, jusqu'à un point du plateau
    vol(b, x, y, duree, haut, vx = 0, vy = -2) { Object.assign(b, { mode: 'vol', v: { x0: b.x, y0: b.y, h0: b.h, x, y, d: duree, haut, t: 0, vx, vy }, vx: 0, vy: 0 }); },
    pas(dt) { P.reste = Math.min(P.reste + dt, .1); while (P.reste >= PAS) { P.reste -= PAS; un(PAS); } },
  };

  // choc contre une surface de normale (nx, ny), qui avance à (sx, sy)
  function choc(b, nx, ny, pen, e, sx = 0, sy = 0) {
    b.x += nx * pen; b.y += ny * pen; const rx = b.vx - sx, ry = b.vy - sy, vn = rx * nx + ry * ny; if (vn >= 0) return 0;
    const k = vn > -1.2 ? 0 : e, f = .012; b.vx -= (1 + k) * vn * nx; b.vy -= (1 + k) * vn * ny; const tx = -ny, ty = nx, vt = rx * tx + ry * ty; b.vx -= vt * f * tx; b.vy -= vt * f * ty; return -vn;
  }
  function trait(b, s, e = s.e) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1, u = serre(((b.x - s.x1) * dx + (b.y - s.y1) * dy) / (dx * dx + dy * dy), 0, 1), nx = b.x - s.x1 - dx * u, ny = b.y - s.y1 - dy * u, d2 = nx * nx + ny * ny, r = s.r + RB; if (d2 >= r * r) return 0;
    const d = Math.sqrt(d2) || 1e-6; if (s.sens) { const c = (b.x - s.x1) * s.sens[0] + (b.y - s.y1) * s.sens[1]; if (c < 0 || b.vx * s.sens[0] + b.vy * s.sens[1] > 0) return 0; return choc(b, s.sens[0], s.sens[1], r - c, e); }
    return choc(b, nx / d, ny / d, r - d, e) || 1e-3;
  }
  function batteur(b, f) {
    const px = f.s * B.x, a = f.a, cx = -f.s * Math.cos(a), cy = Math.sin(a), qx = b.x - px, qy = b.y - B.y, u = serre((qx * cx + qy * cy) / B.l, 0, 1), nx = qx - cx * u * B.l, ny = qy - cy * u * B.l, d = Math.hypot(nx, ny) || 1e-6, r = RB + B.r0 + (B.r1 - B.r0) * u; if (d >= r) return;
    const w = -f.s * f.w, X = cx * u * B.l, Y = cy * u * B.l, v = choc(b, nx / d, ny / d, r - d, f.w > 0 ? .28 : .34, -w * Y, w * X); if (v > 3) ev('batteur', { b, v, f });
  }
  const perdu = b => { P.oter(b); ev('perdue', { b }); };

  function libre(b, dt) {
    b.vy -= G * dt; const v = Math.hypot(b.vx, b.vy), k = Math.min(1 - .06 * dt, VMAX / (v || 1)); b.vx *= k; b.vy *= k; const y0 = b.y; b.x += b.vx * dt; b.y += b.vy * dt; b.h = RB;
    if (b.x < GAUCHE + RB) mur(choc(b, 1, 0, GAUCHE + RB - b.x, .42)); if (b.x > DROITE - RB) mur(choc(b, -1, 0, b.x - DROITE + RB, .3));
    if (b.y > 12.2) b.couloir = false; else if (b.y < 12) { if (b.couloir) { if (b.x < 5.2 + RB) mur(choc(b, 1, 0, 5.2 + RB - b.x, .3)); } else if (b.x > 5 - RB) mur(choc(b, -1, 0, b.x - 5 + RB, .42)); }
    if (b.y > ARCHE.y) { const dx = b.x - ARCHE.x, dy = b.y - ARCHE.y, d = Math.hypot(dx, dy), m = ARCHE.r - RB; if (d > m) mur(choc(b, -dx / d, -dy / d, d - m, .25)); }
    for (const s of PAROIS) { const v = trait(b, s); if (!v) continue; if (s.actif && v > 2.2) { const l = Math.hypot(1.9, .95); b.vx += -s.cote * 1.9 / l * 9; b.vy += .95 / l * 9 + hasard(-1, 1); ev('fronde', { b, cote: s.cote }); } else if (s.nom === 'borne' && v > 1) ev('borne', { b, v }); else mur(v); }
    for (const c of P.cibles) if (c.bas && c.leve) { if (!P.billes.some(q => Math.hypot(q.x - c.x, q.y - c.y) < 1)) { c.bas = c.leve = false; ev('leve', { c }); } } else if (!c.bas) { const v = trait(b, c); if (v > .8) { c.bas = true; ev('cible', { b, c }); } }
    BUMPERS.forEach((q, i) => { const dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy) || 1e-6, m = q.r + RB; if (d >= m) return; choc(b, dx / d, dy / d, m - d, .5); const a = Math.atan2(dy, dx) + hasard(-.12, .12), k = i ? 12.5 : 14; b.vx = b.vx * .45 + Math.cos(a) * k; b.vy = b.vy * .45 + Math.sin(a) * k; ev('bumper', { b, i, a }); });
    for (const f of P.bat) batteur(b, f);
    LETTRES.forEach((l, i) => { if (y0 >= l.y !== b.y >= l.y && Math.abs(b.x - l.x) < .55) ev('lettre', { b, i }); });
    const e = ENTREES.rampe, r = ENTREES.roue;
    if (b.y > e.y + .4 && b.y < e.y + 2 && Math.abs(b.x - e.x) < .5 && b.vy > 0) { Object.assign(b, { mode: 'rail', s: 0, vs: serre(v * .7, 8, 13), dx: b.x - RAIL.pts[0][0], dy: b.y - RAIL.pts[0][1] }); return ev('rampe', { b }); }
    if (b.y > r.y + .8 && b.y < r.y + 2 && Math.abs(b.x - r.x) < .5) { Object.assign(b, { mode: 'tenu', vx: 0, vy: 0 }); return ev('roue', { b }); }
    TRAMPO.forEach((t, i) => { if (P.trampo[i] && b.vy < 0 && Math.abs(b.x - t.x) < .5 && b.y < t.y + RB && b.y > t.y - .3) { P.trampo[i] = false; P.vol(b, -Math.sign(t.x) * hasard(.6, 1.6) + Math.sign(t.x) * 1.2, 8.6, .85, 2.6, 0, -1); ev('trampo', { b, i }); } });
    if (b.y < .35 && b.x < 5) return perdu(b);
    if (!(Math.abs(b.x) < 7 && b.y > -1 && b.y < 19)) { ev('sortie', { b }); return replacer(b); } // ne doit jamais arriver
    // bille immobile : une petite secousse, puis retour au lanceur
    if (Math.abs(b.x - b.ax) + Math.abs(b.y - b.ay) > .6) { b.ax = b.x; b.ay = b.y; b.fige = 0; b.coups = Math.max(0, b.coups - dt); }
    else if (!(b.x > 5.2 && b.y < 2) && !P.bat.some(f => f.on)) { b.fige += dt; if (b.fige > 2.5) { b.fige = 0; b.coups++; if (b.coups > 3) { ev('coincee', { b }); replacer(b); } else { b.vx += hasard(-6, 6); b.vy += hasard(5, 10); ev('secousse', { b }); } } }
  }
  const mur = v => { if (v > 4) ev('mur', { v }); };
  const replacer = b => { Object.assign(b, { x: DEPART.x, y: DEPART.y, couloir: true, vx: 0, vy: 0, fige: 0, coups: 0, mode: 'libre', lancee: false }); ev('relance', { b }); };

  function un(dt) {
    P.t += dt;
    for (const f of P.bat) { const but = f.on ? B.haut : B.bas, w = f.on ? B.monte : -B.descend; if (f.a === but) f.w = 0; else { f.w = w; f.a += w * dt; if (f.on ? f.a >= but : f.a <= but) { f.a = but; } } }
    for (const b of [...P.billes]) {
      if (b.mode === 'libre') libre(b, dt);
      else if (b.mode === 'rail') { b.couloir = false; const h0 = b.h; b.s += b.vs * dt; const [x, y, h] = surRail(b.s), q = Math.max(0, 1 - b.s / 1.2); b.x = x + b.dx * q; b.y = y + b.dy * q; b.h = h + (RB + .05) * Math.min(1, b.s); b.vs = serre(b.vs + (h0 - b.h) * 1.7 + (11 - b.vs) * .5 * dt, 8.5, 17); if (b.s >= RAIL.long) { b.mode = 'libre'; b.vx = 0; b.vy = -5; ev('arrivee', { b }); } }
      else if (b.mode === 'vol') { b.couloir = false; const v = b.v, u = Math.min(1, (v.t += dt) / v.d); b.x = v.x0 + (v.x - v.x0) * u; b.y = v.y0 + (v.y - v.y0) * u; b.h = v.h0 + (RB - v.h0) * u + 4 * v.haut * u * (1 - u); if (u >= 1) { b.mode = 'libre'; b.vx = v.vx; b.vy = v.vy; ev('pose', { b }); } }
    }
    const M = P.billes; for (let i = 0; i < M.length; i++) for (let j = i + 1; j < M.length; j++) { const a = M[i], b = M[j]; if (a.mode !== 'libre' || b.mode !== 'libre') continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= 2 * RB) continue; const nx = d ? dx / d : 1, ny = d ? dy / d : 0, p = (2 * RB - d) / 2; a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p; const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { const k = v * .92; a.vx += k * nx; a.vy += k * ny; b.vx -= k * nx; b.vy -= k * ny; if (v < -3) ev('billes', { v: -v }); } }
  }
  return P;
}

// joueur automatique pour les essais : lève le batteur quand la bille arrive dessus
export function robot(P, adresse = 1) {
  for (const f of P.bat) { const b = P.billes.find(b => b.mode === 'libre' && b.x * f.s > -.25 && Math.abs(b.x) < 2.3 && b.y < 3.5 && b.y > 1.4 && b.vy < 4); if (f.t > 0) { f.t--; f.on = f.t > 6; } else if (b && Math.abs(b.x) < 1.5 + .3 * Math.sin(P.t * 7) && Math.random() < .55 * adresse) { f.on = true; f.t = 16; } else f.on = false; }
}
