// « But » : les huit gardiens, sans affichage. Chacun a son état `s` (simple, copiable), avance avec `tick` et donne ses « corps », les volumes que le ballon touche.
// betes.js dessine exactement ces volumes : ce qui paraît passer passe, ce qui paraît touché l'est.
import { L, H, borne, mel, alea, prevoir, copie } from './physique.js';
const PI = Math.PI, hyp = Math.hypot, hasard = (s, a, b) => a + (b - a) * alea(s), vers = (a, b, m) => a + borne(b - a, -m, m), cap = (id, a, b, r, o) => ({ id, a, b, r, e: .42, v: [0, 0, 0], ...o });
// regle(s) : ce que le niveau change. v : vitesse, reac : temps de réaction (s), lit : part de l'effet devinée
const regle = s => ({ v: 1 + .085 * s.n / (1 + s.n * .055), reac: mel(.36, .17, 1 - Math.exp(-s.n * .1)), lit: 1 - Math.exp(-s.n * .08), flou: mel(1, .45, 1 - Math.exp(-s.n * .1)) });
// ce que le gardien croit voir : rien avant sa réaction, puis une prévision un peu fausse, qui s'affine quand le ballon approche
function voit(s, b, z = .35) { if (!b) { s.er = null; return null; } if (b.but || b.t < s.R.reac * (s.presse ?? 1)) return null; const v = prevoir(b, z, s.R.lit); if (!v) return null; s.er ||= [hasard(s, -1.5, 1.5) * s.R.flou, hasard(s, -.9, .9) * s.R.flou]; const k = Math.min(.8, v.t); v.x += s.er[0] * k; v.y = Math.max(.15, v.y + s.er[1] * k); return v; }

const TYPES = {
  /* ── La famille canard : elle se promène en file, ou s'empile en tour ── */
  canards: {
    init(s) { s.forme = 'file'; s.k = 0; s.L = Array.from({ length: 5 }, (_, i) => ({ x: 0, y: 0, vy: 0, h: i ? .38 : .78, r: i ? .2 : .32, saut: 0, dir: 1 })); s.ph = hasard(s, 0, 6); s.chute = 0; },
    neuf(s) { s.forme = s.k++ % 2 ? 'tour' : 'file'; s.chute = 0; for (const c of s.L) { c.y = c.vy = 0; c.saut = 0; c.dx = 0; } s.cx = s.pen = 0; },
    tick(s, dt, b) {
      const v = voit(s, b), w = .95 * s.R.v; s.ph += dt * w * (v ? .5 : 1);
      s.L.forEach((c, i) => {
        if (s.forme === 'file') { const u = s.ph - i * .34, x = 2.15 * Math.sin(u); c.dir = Math.sign(Math.cos(u)) || 1; c.dx = c.dx || 0; if (v && c.saut < 2) { const d = v.x - (x + c.dx); if (Math.abs(d) < 1.15) c.dx += borne(d, -1, 1) * Math.min(1, dt * 60 * .02 * 1.9 * s.R.v); if (!c.saut && Math.abs(d) < .75 && v.t < .34 && v.y > c.h * .8) { c.saut = 1; c.vy = Math.min(i ? 3.7 : 5.1, Math.sqrt(2 * 9.8 * Math.max(.05, v.y - c.h * .55))); } } c.x = borne(x + c.dx, -L + c.r, L - c.r); c.vy -= 9.8 * dt; c.y = Math.max(0, c.y + c.vy * dt); if (!c.y) c.vy = Math.max(0, c.vy); }
        else { if (!i) { const but = v ? v.x : 1.5 * Math.sin(s.ph * .8); s.cx = vers(s.cx, but, dt * (v ? 1.9 : 1.5) * s.R.v); s.pen += ((.42 * Math.sin(s.ph * 1.9) + (v ? borne(v.x - s.cx, -.5, .5) * .7 : 0)) - s.pen) * Math.min(1, dt * 5); c.x = s.cx; c.y = 0; } else { const h = .66 + (i - 1) * .37, u = h / 2; c.x = s.cx + s.pen * u * u * 1.15; c.y = h; } c.dir = Math.cos(s.ph * .8) > 0 ? 1 : -1; if (s.chute) { c.y = Math.max(0, c.y - s.chute * s.chute * 5 * (i ? 1 : 0)); c.x += (i % 2 ? 1 : -1) * s.chute * .5 * (i ? 1 : 0); } }
      }); if (s.chute) s.chute = Math.min(1, s.chute + dt);
    },
    choque(s) { if (s.forme === 'tour') s.chute ||= .01; },
    corps: s => s.L.map((c, i) => cap(i, [c.x, c.y + c.r * .9, .3], [c.x, c.y + c.h - c.r * .62, .3], c.r * .95)),
  },

  /* ── Le paresseux : immense, suspendu à la barre. Il glisse et se balance, mais sans jamais se presser ── */
  paresseux: {
    init(s) { s.x = 0; s.a = 0; s.but = 1; s.dodo = 0; s.bras = [-.78, .3]; s.att = 1; s.va = 0; },
    neuf(s) { s.but = hasard(s, -1.55, 1.55); s.att = hasard(s, .6, 1.8); s.dodo = 0; s.presse = hasard(s, 0, 1.5); },
    tick(s, dt, b) {
      const v = voit(s, b), V = s.R.v; if (v) { s.dodo = 0; s.reveil = 1; } else if (!b) { if ((s.att -= dt) < 0) { if (s.dodo) { s.dodo = 0; s.but = hasard(s, -1.6, 1.6); s.att = hasard(s, 1.6, 3); } else { s.dodo = 1; s.att = hasard(s, 1, 1.8) / V; } } }
      const but = v ? borne(v.x, -1.7, 1.7) : s.but; if (!s.dodo) s.x = vers(s.x, but, dt * (v ? 1.05 : .62) * V); const av = v ? borne((v.x - s.x) * .5, -.55, .55) : .1 * Math.sin(b ? 0 : s.T * .9); s.a = vers(s.a, av, dt * .8 * V);
      const cx = s.x + Math.sin(s.a) * 1.1, cy = H + .02 - Math.cos(s.a) * 1.1, d = v ? [v.x - cx, v.y - cy] : [(s.x > .15 ? -.78 : s.x < -.15 ? .78 : Math.sign(s.bras[0]) * .78) + .1 * Math.sin(s.T * .5), .3 + .22 * Math.sin(s.T * 1.1)], l = hyp(...d) || 1, k = Math.min(1.26, l) / l, vb = v && v.y < .7 ? 3.1 : 2.6; s.bras[0] = vers(s.bras[0], d[0] * k, dt * vb * V); s.bras[1] = vers(s.bras[1], d[1] * k, dt * vb * V); // au ras du sol, il laisse tomber son bras d'un coup
    },
    corps(s) { const S = Math.sin(s.a), C = Math.cos(s.a), p = l => [s.x + S * l, H + .02 - C * l, .42], c = p(1.1); return [cap('corps', p(.72), p(1.3), .44, { e: .3 }), cap('tete', p(.42), p(.42), .3, { e: .3 }), cap('pince', p(.05), p(.4), .12), cap('bras', c, [c[0] + s.bras[0], c[1] + s.bras[1], .5], .13, { e: .3 })]; },
  },

  /* ── La taupe : cinq trous. La terre tremble là où elle va sortir ── */
  taupe: {
    trous: [-2.12, -1.06, 0, 1.06, 2.12],
    init(s) { s.i = 2; s.vers = 2; s.x = 0; s.h = 1; s.et = 'haut'; s.att = 1; s.saut = 0; s.vy = 0; s.main = [0, 0]; },
    neuf(s) { s.saut = s.vy = 0; s.att = hasard(s, .5, 1); if (s.et !== 'haut') s.att = .3; },
    tick(s, dt, b) {
      const X = TYPES.taupe.trous, v = voit(s, b), V = s.R.v; s.att -= dt;
      if (v && !s.vol) { let m = 0; X.forEach((x, i) => { if (Math.abs(x - v.x) < Math.abs(X[m] - v.x)) m = i; }); if (m !== s.vers && Math.abs(v.x - X[s.vers]) > .78 && v.t > .12) { s.vers = m; if (s.et === 'haut') s.et = 'rentre'; } }
      if (s.et === 'haut') { s.h = Math.min(1, s.h + dt * 6.5 * V); if (!b && s.att < 0) { let k; do k = alea(s) * 5 | 0; while (k === s.i); s.vers = k; s.et = 'rentre'; } }
      else if (s.et === 'rentre') { s.h -= dt * 6 * V; if (s.h <= 0) { s.h = 0; s.et = 'sous'; } }
      else if (s.et === 'sous') { s.x = vers(s.x, X[s.vers], dt * (b ? 5.6 : 3) * V); if (s.x === X[s.vers]) { s.et = 'tremble'; s.att = b ? .02 : .42 / V; } }
      else if (s.et === 'tremble' && s.att < 0) { s.i = s.vers; s.et = 'haut'; s.att = hasard(s, .9, 1.7) / V; }
      if (s.et === 'haut' && v && s.h > .7) { if (!s.saut && v.y > 1.05 && Math.abs(v.x - s.x) < .75 && v.t < .3) { s.saut = 1; s.vy = Math.min(4.5, Math.sqrt(19.6 * Math.max(.05, v.y - .85))); } s.main[0] = vers(s.main[0], borne(v.x - s.x, -.85, .85), dt * 4 * V); s.main[1] = vers(s.main[1], borne(v.y - .6 - (s.y || 0), -.35, .6), dt * 4 * V); } else { s.main[0] = vers(s.main[0], 0, dt * 2); s.main[1] = vers(s.main[1], .1 * Math.sin(s.T * 6), dt * 2); }
      s.vy -= 9.8 * dt; s.y = Math.max(0, (s.y || 0) + s.vy * dt); if (!s.y) { s.vy = 0; }
    },
    corps(s) { if (s.h < .15) return []; const y = s.y - .95 * (1 - s.h), [mx, my] = s.main, R = [cap('corps', [s.x, y + .2, .42], [s.x, y + .66, .42], .34)]; for (const k of [-1, 1]) { const g = Math.sign(mx || 1) === k ? 1 : .35; R.push(cap('main' + k, [s.x + k * .3, y + .55, .5], [s.x + k * .5 + mx * g, y + .72 + Math.max(-.4, my) * (g > .5 ? 1 : .5), .55], .15)); } return R; },
  },

  /* ── Le hérisson : il roule, il bondit d'un coup, et ne peut plus changer d'avis ── */
  herisson: {
    init(s) { s.x = 0; s.y = 0; s.vx = s.vy = 0; s.ph = hasard(s, 0, 6); s.rot = 0; s.boule = 0; s.vol = 0; },
    neuf(s) { s.y = s.vx = s.vy = 0; s.vol = 0; s.att = hasard(s, .4, 1.2); s.dir = alea(s) < .5 ? -1 : 1; },
    tick(s, dt, b) {
      const v = voit(s, b), V = s.R.v, x0 = s.x;
      if (!b) { s.ph += dt * 1.25 * V * s.boule; const c = Math.sin(s.T * .55 * V + 2) > -.35 ? 1 : 0; s.boule = vers(s.boule, c, dt * 5); s.x = vers(s.x, 1.95 * Math.sin(s.ph), dt * 4); }
      else { s.boule = vers(s.boule, 1, dt * 9); if (v && !s.vol) { const t = Math.max(.12, v.t - .02), m = 4.1 * V; s.vx = borne((v.x - s.x) / t, -m, m); s.vy = borne((Math.max(.42, v.y) - .42 - s.y) / t + 4.9 * t, 0, 6.2); s.vol = 1; } if (s.vol) { s.x += s.vx * dt; s.vy -= 9.8 * dt; s.y += s.vy * dt; if (s.y < 0) { s.y = 0; s.vy *= -.35; s.vx *= .8; } s.x = borne(s.x, -L + .4, L - .4); } }
      s.rot -= (s.x - x0) / .42;
    },
    corps: s => [cap('piquants', [s.x, s.y + .45, .35], [s.x, s.y + .45, .35], .45, { e: 1.02, v: [s.vx * .4, 0, 1.5] })],
  },

  /* ── La girafe : un très long cou qui balaie l'air, et des jambes bien écartées ── */
  girafe: {
    init(s) { s.x = 0; s.a = .5; s.ph = hasard(s, 0, 6); s.va = 0; s.but = 0; s.att = 1; s.pied = [-.44, .44]; },
    neuf(s) { s.att = hasard(s, .4, 1.4); },
    tick(s, dt, b) {
      const v = voit(s, b), V = s.R.v; if (!b) { s.ph += dt * 1.35 * V; if ((s.att -= dt) < 0) { s.but = hasard(s, -.75, .75); s.att = hasard(s, 1.2, 2.4); } }
      let but = 1.25 * Math.sin(s.ph); if (v) but = borne(Math.atan2(v.x - s.x, Math.max(-.6, v.y - .98)), -1.95, 1.95); s.x = vers(s.x, v ? borne(v.x, -1.3, 1.3) : s.but, dt * (v ? 1.35 : .7) * V);
      const m = (v ? 3.6 : 2.4) * V; s.va = vers(s.va, borne((but - s.a) * 9, -m, m), dt * 34 * V); s.a += s.va * dt;
      s.pied.forEach((q, i) => { const k = i ? 1 : -1; let w = k * .44; if (v && v.y < .85 && (Math.sign(v.x - s.x || 1) === k || Math.abs(v.x - s.x) < .4)) w = borne(v.x - s.x, -1.15, 1.15); s.pied[i] = vers(q, w, dt * (!v ? 2.6 : Math.abs(v.x - s.x) > .5 ? 2.1 : .5) * V); });
    },
    cou(s) { const S = Math.sin(s.a), C = Math.cos(s.a), b = [s.x, 1.02, .4]; return [b, [s.x + S * .5, 1.02 + Math.max(C, .1) * .62, .46], [s.x + S * 1.02, 1.02 + C * .9 - (1 - Math.abs(S)) * .06, .52], [s.x + S * 1.36, 1.0 + C * 1.0 - .02, .62]]; },
    corps(s) { const c = TYPES.girafe.cou(s), R = [cap('corps', [s.x - .2, .95, .3], [s.x + .2, .95, .3], .28), cap('cou', c[0], c[1], .14), cap('cou', c[1], c[2], .12), cap('tete', c[2], c[3], .21, { v: [s.va * .5, 0, 1] })]; for (const k of [-1, 1]) R.push(cap('jambe', [s.x + k * .2, .85, .3], [s.x + s.pied[k > 0 ? 1 : 0], .08, .34], .085)); return R; },
  },

  /* ── Le crabe : le plus rapide sur le côté, mais il ne sait pas sauter ── */
  crabe: {
    init(s) { s.x = 0; s.vx = 0; s.dir = 1; s.p = [[-.75, .85], [.75, .85]]; s.att = 0; s.y = s.vy = 0; },
    neuf(s) { s.dir = alea(s) < .5 ? -1 : 1; s.att = hasard(s, .5, 1.4); s.y = s.vy = 0; },
    tick(s, dt, b) {
      const v = voit(s, b), V = s.R.v; let w; if (v) { const d = v.x - s.x, m = 3.5 * V; w = Math.abs(d) < .12 ? 0 : borne(d * 9, -m, m); } else { if (Math.abs(s.x) > 1.75) s.dir = -Math.sign(s.x); if (!b && (s.att -= dt) < 0) { s.dir *= -1; s.att = hasard(s, .6, 1.6); } w = s.dir * 1.9 * V; } s.vx = vers(s.vx, w, dt * 13 * V); s.x = borne(s.x + s.vx * dt, -L + .5, L - .5); if (Math.abs(s.x) >= L - .5) s.vx = 0;
      if (v && !s.y && v.y > 1.4 && Math.abs(v.x - s.x) < .7 && v.t < .24) s.vy = 2.9; s.vy -= 9.8 * dt; s.y = Math.max(0, s.y + s.vy * dt); if (!s.y) s.vy = 0;
      for (const i of [0, 1]) { const k = i ? 1 : -1, r = s.p[i]; let bx = k * (.72 + .06 * Math.sin(s.T * 5)), by = .92 + .16 * Math.sin(s.T * 5 + i * PI); if (v && Math.sign(v.x - s.x || 1) === k || v && Math.abs(v.x - s.x) < .35) { bx = borne(v.x - s.x, -1.15, 1.15); by = borne(v.y, .2, 1.22); if (Math.sign(bx) !== k) bx = k * .12; } r[0] = vers(r[0], bx, dt * 3.4 * V); r[1] = vers(r[1], by, dt * 3.4 * V); }
    },
    corps: s => [cap('carapace', [s.x - .36, s.y + .5, .32], [s.x + .36, s.y + .5, .32], .31), ...s.p.map((p, i) => cap('pince' + i, [s.x + p[0], s.y + p[1], .5], [s.x + p[0] * 1.08, s.y + p[1] + .14, .5], .23)), ...s.p.map((p, i) => cap('bras', [s.x + (i ? .5 : -.5), s.y + .55, .4], [s.x + p[0] * .92, s.y + p[1] - .08, .48], .08))],
  },

  /* ── Le pélican : il vole et gobe tout ce qui passe devant son bec, mais descend mal ── */
  pelican: {
    init(s) { s.x = 0; s.y = 1.2; s.vx = s.vy = 0; s.ph = hasard(s, 0, 6); s.aile = 0; s.bec = 0; },
    neuf(s) { s.gobe = 0; s.att = 0; },
    tick(s, dt, b) {
      const v = voit(s, b), V = s.R.v, bx = v ? v.x : 1.35 * Math.sin(s.ph), by = v ? borne(v.y + .05, .52, 1.95) : 1.25 + .38 * Math.sin(s.ph * 1.7 + 1); if (!b) s.ph += dt * .95 * V; s.aile += dt * (v ? 17 : 9); const m = (v ? 3.5 : 1.8) * V, md = (v ? 1.9 : 1.2) * V; s.vx = vers(s.vx, borne((bx - s.x) * 7, -m, m), dt * 15 * V); s.vy = vers(s.vy, borne((by - s.y) * 7, -md, m * .8), dt * 13 * V); s.x = borne(s.x + s.vx * dt, -L + .5, L - .5); s.y += s.vy * dt; s.bec = vers(s.bec, v ? 1 : .12 + .1 * Math.sin(s.T * 2), dt * 7); if (s.gobe) s.gobe += dt;
    },
    choque(s, id) { if (id === 'bec') s.gobe ||= .001; },
    corps(s) { const f = Math.sin(s.aile) * .32, R = [cap('bec', [s.x, s.y + .06, .82], [s.x, s.y - .06, .62], .3 + .05 * s.bec, { prend: s.bec > .3 }), cap('corps', [s.x, s.y - .05, .3], [s.x, s.y + .3, .25], .3)]; for (const k of [-1, 1]) R.push(cap('aile', [s.x + k * .25, s.y + .12, .22], [s.x + k * 1.02, s.y + .2 + f, .22], .1, { e: .2 })); return R; },
  },

  /* ── La pieuvre : huit bras, mais elle n'en pense que deux à la fois ── */
  pieuvre: {
    init(s) { s.x = 0; s.B = Array.from({ length: 8 }, (_, i) => ({ a: mel(-1.95, 1.95, i / 7), x: 0, y: 0 })); s.pris = [-1, -1]; for (const q of s.B) { q.x = Math.sin(q.a) * 1.3; q.y = .7 + Math.cos(q.a) * 1.1; } },
    neuf(s) { s.pris = [-1, -1]; s.fig = alea(s) * 3 | 0; },
    tick(s, dt, b) {
      const v = voit(s, b), V = s.R.v, y0 = .72; s.x = vers(s.x, v ? borne(v.x * .5, -.7, .7) : .55 * Math.sin(s.T * .6), dt * .5 * V); if (v && s.pris[0] < 0) { const o = s.B.map((q, i) => [hyp(s.x + q.x - v.x, q.y - v.y), i]).sort((a, c) => a[0] - c[0]); s.pris = [o[0][1], o[1][1]]; }
      s.B.forEach((q, i) => { const w = q.a * 1.04 + .2 * Math.sin(s.T * .8) * (i % 2 ? -1 : 1) + .26 * Math.sin(s.T * 1.15 + (s.fig ? i * (s.fig === 1 ? .9 : PI) : 0)), l = 1.42 + .2 * Math.sin(s.T * 1.7 + i * 2.1); let bx = Math.sin(w) * l * 1.12, by = y0 + Math.cos(w) * l * .92, m = 1.5; const k = s.pris.indexOf(i); if (v && k >= 0) { bx = v.x - s.x + (k ? .22 * Math.sign(q.x || 1) : 0); by = v.y - (k ? .12 : 0); const d = hyp(bx, by - y0), n = Math.min(1, 1.95 / d); bx *= n; by = y0 + (by - y0) * n; m = k ? 1.7 : 2.5; } by = borne(by, .14, 2.15); const d = hyp(bx - q.x, by - q.y) || 1, g = Math.min(1, m * V * dt / d); q.x += (bx - q.x) * g; q.y += (by - q.y) * g; });
    },
    // un bras : de l'épaule au bout, en passant par un coude souple
    bras(s, q) { const sx = s.x + borne(q.x, -.5, .5) * .55, sy = .55 + borne(q.y - .7, -.4, .6) * .25, ex = s.x + q.x, ey = q.y, d = hyp(ex - sx, ey - sy) || 1, h = Math.max(0, 1.75 - d) * .28, nx = -(ey - sy) / d * Math.sign(q.x || 1), ny = Math.abs(ex - sx) / d; return [[sx, sy, .42], [(sx + ex) / 2 + nx * h * .4, Math.max(.12, (sy + ey) / 2 + ny * h * .7), .5], [ex, ey, .58]]; },
    corps(s) { const R = [cap('corps', [s.x, .62, .3], [s.x, .98, .25], .42, { e: .3 })]; s.B.forEach((q, i) => { const [a, m, e] = TYPES.pieuvre.bras(s, q); R.push(cap('bras' + i, a, m, .09, { e: .25 }), cap('bras' + i, m, e, .07, { e: .25 }), cap('bout' + i, e, e, .13, { e: .3 })); }); return R; },
  },
};
export const GARDIENS = { canards: 'Les Coin-Coin', paresseux: 'Monsieur Mollo', taupe: 'Taupinette', herisson: 'Roule-Boule', girafe: 'Grand-Cou', crabe: 'Pince-Mi', pelican: 'Gobe-Tout', pieuvre: 'Huit-Bras' };
export const NOMS = Object.keys(GARDIENS), bras = TYPES.pieuvre.bras, cou = TYPES.girafe.cou, TROUS = TYPES.taupe.trous;

export function creerGardien(nom, n = 0, graine = 1) {
  const K = TYPES[nom], G = { nom, s: { nom, n, g: graine % 2147483646 + 1, T: 0, touche: 0 },
    neuf() { K.neuf(G.s); G.s.touche = 0; }, niveau(k) { G.s.n = k; G.s.R = regle(G.s); },
    tick(dt, b) { G.s.T += dt; if (G.s.touche) G.s.touche += dt; K.tick(G.s, dt, b); }, corps: () => K.corps(G.s), choque(id) { G.s.touche ||= .001; K.choque?.(G.s, id); }, photo: () => copie(G.s), remettre(s) { G.s = copie(s); } };
  for (let i = 0; i < 5; i++) alea(G.s); G.s.R = regle(G.s); G.s.T = alea(G.s) * 40; K.init(G.s); K.neuf(G.s); return G;
}

/* ── Quand ils tirent à leur tour : chacun son style. n : niveau. Rend { cible, force, courbe, elan (s), feinte } ── */
export function leurTir(nom, n, o) {
  const h = (a, b) => a + (b - a) * alea(o), d = 1 - Math.exp(-n * .2), cote = alea(o) < .5 ? -1 : 1, large = mel(1.35, 2.35, d), F = f => f + .15 + d * .28 + n * .006; const T = {
    canards: () => ({ cible: [cote * h(.3, large), h(.2, 1.1)], force: F(h(.1, .25)), courbe: 0, elan: 1.7, passes: 2 + (alea(o) * 3 | 0) }), // le ballon passe de l'un à l'autre
    paresseux: () => ({ cible: [cote * h(.4, large), h(.5, 1.8)], force: F(h(0, .1)), courbe: h(-.3, .3), elan: h(1.6, 3) }), // l'élan le plus long du monde
    taupe: () => ({ cible: [cote * h(.5, large), h(.2, .5)], force: F(h(.2, .35)), courbe: 0, elan: 1.4, depart: h(-1.6, 1.6) }), // on ne sait pas d'où il part
    herisson: () => ({ cible: [cote * h(.4, large), .2], force: F(h(.3, .45)), courbe: 0, elan: 1.3 }), // au ras du sol
    girafe: () => ({ cible: [cote * h(.3, large), h(1.3, 1.9)], force: F(h(.15, .3)), courbe: h(-.3, .3), elan: 1.4 }), // des têtes, toujours en hauteur
    crabe: () => ({ cible: [cote * h(.6, large), h(.3, 1.3)], force: F(h(.25, .4)), courbe: cote * h(-.2, .2), elan: 1.2, feinte: cote * -1 }), // il fait mine d'aller de l'autre côté
    pelican: () => ({ cible: [cote * h(.2, large), h(.6, 1.8)], force: F(h(.2, .4)), courbe: 0, elan: 1.5 }), // il crache
    pieuvre: () => ({ cible: [cote * h(.5, large), h(.3, 1.8)], force: F(h(.25, .4)), courbe: (alea(o) < .5 ? -1 : 1) * h(.45, .9), elan: 1.6, feinte: alea(o) < .5 ? 1 : -1 }), // tout en effet
  }; return T[nom]();
}

/* ── Tes gants : deux paumes côte à côte, qui suivent le doigt sans jamais se téléporter ── */
export const GANTS = { v: 6.4, z: .35, r: .27, demi: .2 };
export function creerGants() { return { x: 0, y: 1, vx: 0, vy: 0, bx: 0, by: 1, plonge: 0 }; }
export function bougeGants(g, dt) { const m = GANTS.v * (g.plonge > 0 ? 1.7 : 1), dx = g.bx - g.x, dy = g.by - g.y, d = hyp(dx, dy), v = Math.min(m, d * 22), wx = d ? dx / d * v : 0, wy = d ? dy / d * v : 0, k = 1 - Math.exp(-dt * 40); g.plonge = Math.max(0, g.plonge - dt); g.vx += (wx - g.vx) * k; g.vy += (wy - g.vy) * k; g.x = borne(g.x + g.vx * dt, -L - .1, L + .1); g.y = borne(g.y + g.vy * dt, .22, H + .1); }
// bien au milieu, on attrape ; sinon on repousse
export const corpsGants = (g, b) => { const d = b ? hyp(b.p[0] - g.x, b.p[1] - g.y) : 9; return [cap('gants', [g.x - GANTS.demi, g.y, GANTS.z], [g.x + GANTS.demi, g.y, GANTS.z], GANTS.r, { prend: d < .27, e: .5, v: [g.vx * .5, g.vy * .5, 3] })]; };
