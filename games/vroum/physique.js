// La conduite de « Vroum ». Tous les karts, joueur et adversaires, obéissent aux mêmes règles. Un circuit peut changer adherence, glisse et gravite.
// Un kart : position (x, y, z), vitesse (vx, vy, vz), cap, et sa place sur la piste (i, d).
import * as P from './piste.js';

/* ── Réglages faciles à retoucher ── */
export const REG = {
  vmax: 26, accel: 15.5, frein: 34, recul: 8, roue: 1.5,       // vitesses en m/s, virage en radians/s
  adherence: 9.5, glisse: 2.7,                                    // vitesse à laquelle la trajectoire rejoint le nez du kart : normale, en dérapage
  gravite: 30, bond: 5.4, herbe: .56, turbo: 1.36,
  etages: [.75, 1.6, 2.7], elan: [.7, 1.25, 2],                 // dérapage : secondes pour chaque couleur d'étincelles, durée de l'élan gagné
};
const borne = (v, a, b) => Math.max(a, Math.min(b, v)), mou = (dt, k) => 1 - Math.exp(-dt * k), PI2 = Math.PI * 2;
export const angle = a => { a = (a + Math.PI) % PI2; return a < 0 ? a + Math.PI : a - Math.PI; };

export function nouveau(k, x) { return { k, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, cap: 0, i: 0, d: 0, prog: 0, sol: true, air: 0, v: 0, lat: 0, wz: 0, braq: 0, derive: 0, charge: 0, etage: 0, turbo: 0, force: 1, toupie: 0, sens: 1, bulle: 0, herbe: false, vib: false, pont: false, nx: 0, nz: 0, figure: 0, bloque: 0, envers: 0, talent: 1, choc: 0, attente: false, pente: 0, devers: 0, r: 1.02, m: 1, ...x }; }
export function poser(k, i, d) { const q = P.place(i, d); Object.assign(k, { x: q.x, z: q.z, y: P.sol(i, d), i: P.tour(i), d, cap: P.cap(i), vx: 0, vy: 0, vz: 0, v: 0, wz: 0, lat: 0, sol: true, air: 0, derive: 0, charge: 0, etage: 0, toupie: 0, turbo: 0, attente: false, bloque: 0, envers: 0 }); }
export function elan(k, t, f = 1) { if (k.turbo < t || k.force < f) { k.turbo = Math.max(k.turbo, t); k.force = f; } }
// le kart part en tête-à-queue ; renvoie faux si la bulle l'a protégé
export function toupie(k, sens = 1) { if (k.bulle > 0) { k.bulle = 0; k.ev?.('bulle'); return false; } if (k.toupie > 0 || k.abri > 0) return true; k.toupie = 1.15; k.sens = sens; k.derive = 0; k.charge = 0; k.etage = 0; k.turbo = 0; k.ev?.('toupie'); return true; }

// commandes : gaz (0 à 1), frein (0 à 1), dir (-1 gauche à 1 droite), saut (touche enfoncée)
export function avancer(k, c, dt, M) {
  const V = REG.vmax * M * k.talent, ev = k.ev || (() => { });
  k.turbo = Math.max(0, k.turbo - dt); k.bulle = Math.max(0, k.bulle - dt); k.abri = Math.max(0, (k.abri || 0) - dt); k.choc = Math.max(0, k.choc - dt); if (!k.turbo) k.force = 1;
  let gaz = c.gaz, frein = c.frein, dir = c.dir; if (k.toupie > 0) { k.toupie -= dt; gaz = 0; frein = .25; dir = 0; if (k.toupie <= 0) { k.toupie = 0; k.abri = 1.6; } }
  // le volant tourne progressivement, et revient plus vite qu'il ne part
  k.braq += (dir - k.braq) * mou(dt, Math.abs(dir) < Math.abs(k.braq) || dir * k.braq < 0 ? 13 : 8);

  let fx = Math.sin(k.cap), fz = Math.cos(k.cap), vf = k.vx * fx + k.vz * fz; const vite = Math.hypot(k.vx, k.vz);
  /* saut et dérapage */
  const appui = c.saut && !k.sautAvant; k.sautAvant = c.saut;
  if (appui && k.sol && !k.toupie) { k.vy = REG.bond * (P.CIRCUIT.gravite || 1); k.sol = false; k.y += .02; k.attente = true; k.petit = true; ev('bond'); }
  else if (appui && !k.sol && !k.petit && !k.figure && k.air > .06) { k.figure = 1; k.sens = dir < -.2 ? 1 : -1; ev('figure'); } // figure en l'air après le tremplin
  if (!c.saut) k.attente = false;
  if (k.sol && k.attente && c.saut) { if (Math.abs(dir) > .3 && vf > V * .42) { k.derive = Math.sign(dir); k.charge = 0; k.etage = 0; k.attente = false; ev('derive'); } }
  if (k.derive) {
    if (!c.saut || vf < V * .33 || k.toupie) { const e = k.etage; k.derive = 0; k.charge = 0; k.etage = 0; if (e && !k.toupie && !c.saut) { elan(k, REG.elan[e - 1], 1); ev('elan', e); } }
    else if (k.sol) { k.charge += dt * (k.herbe ? .4 : 1) * (.8 + .45 * borne(dir * k.derive, 0, 1)); const e = REG.etages.filter(s => k.charge > s).length; if (e > k.etage) { k.etage = e; ev('etage', e); } }
  }
  /* direction */
  const s = Math.abs(vf), prise = Math.min(1, s / 5) * (1.18 - .34 * Math.min(1, s / 26)); // on ne tourne pas à l'arrêt ; un peu moins à pleine vitesse
  let w = k.derive ? k.derive * (1.02 + .62 * k.braq * k.derive) : k.braq * REG.roue * prise * (vf < -.5 ? -1 : 1); if (!k.sol) w *= .55;
  k.wz += (w - k.wz) * mou(dt, 11); k.cap -= k.wz * dt; fx = Math.sin(k.cap); fz = Math.cos(k.cap);

  if (k.sol) {
    /* la trajectoire rejoint le nez du kart : d'autant plus lentement qu'il dérape */
    const rx = -fz, rz = fx; vf = k.vx * fx + k.vz * fz; let vl = k.vx * rx + k.vz * rz; const g = k.toupie ? 1.2 : (k.derive ? REG.glisse * (P.CIRCUIT.glisse || 1) : REG.adherence * (P.CIRCUIT.adherence || 1)) * (k.herbe ? .72 : 1), avant = Math.hypot(vf, vl); vl *= Math.exp(-g * dt); const apres = Math.hypot(vf, vl), rend = apres > .01 && vf > 0 ? 1 + (avant / apres - 1) * (k.derive ? .93 : .86) : 1; vf *= rend; vl *= rend;
    /* moteur, frein, herbe, élan */
    const lent = k.herbe && !k.turbo ? REG.herbe : 1, vm = V * lent * (k.turbo ? REG.turbo * k.force : 1), pente = -k.pente * 5.5;
    if (k.turbo) vf += (vm - vf) * mou(dt, 5.5); else if (gaz > 0 && !frein) vf += vf < vm ? REG.accel * M * gaz * Math.min(1, 1.12 - (vf / vm) ** 2 * .98) * dt : (vm - vf) * mou(dt, k.herbe ? 2.6 : 1.3);
    else if (frein > 0) vf = vf > .3 ? Math.max(0, vf - REG.frein * frein * dt) : k.toupie ? 0 : vf + (-REG.recul - vf) * mou(dt, 2.2); else vf -= vf * mou(dt, .75);
    if (Math.abs(vf) > 1 || gaz) vf += pente * dt;
    k.vx = fx * vf + rx * vl; k.vz = fz * vf + rz * vl; k.lat = vl;
  } else { k.air += dt; k.vy -= REG.gravite * (P.CIRCUIT.gravite || 1) * dt; }
  k.v = vf;
  k.x += k.vx * dt; k.z += k.vz * dt;

  /* place sur la piste */
  const q = P.projeter(k.x, k.z, k.i, 6); let di = q.i - k.i; if (di > P.N / 2) di -= P.N; if (di < -P.N / 2) di += P.N; k.prog += di; k.i = q.i; k.d = q.d;
  /* barrières : on glisse le long, on rebondit un peu */
  const lim = P.lire(k.d > 0 ? P.DROITE : P.GAUCHE, k.i) - .95, a = Math.abs(k.d) - lim;
  if (a > 0) { const c0 = Math.sign(k.d), tx = P.lire(P.TX, k.i), tz = P.lire(P.TZ, k.i), nx = -tz * c0, nz = tx * c0, vn = k.vx * nx + k.vz * nz; k.x -= nx * a; k.z -= nz * a; k.d = c0 * lim;
    if (vn > 0) { k.vx -= nx * vn * 1.38; k.vz -= nz * vn * 1.38; const f = Math.max(.72, 1 - vn * .022); k.vx *= f; k.vz *= f; if (vn > 3 && !k.choc) { k.choc = .3; ev('mur', vn); if (k.derive && vn > 7) { k.derive = 0; k.charge = k.etage = 0; } } }
    const sens = Math.cos(angle(k.cap - P.cap(k.i))) > 0 ? 0 : Math.PI, e = angle(P.cap(k.i) + sens - k.cap); if (vn > 0 && !k.toupie) k.cap += e * mou(dt, 5); }

  /* sol et suspension */
  const h = P.sol(k.i, k.d), W = P.lire(P.LARG, k.i), D = Math.abs(k.d); k.pont = P.lire(P.PONT, k.i) > .5; k.herbe = k.sol && D > W + .75 && !k.pont; k.vib = k.sol && !k.pont && D > W - .5 && D <= W + .8 && Math.abs(P.lire(P.K, k.i)) > .011;
  const e = .9, hf = P.sol(k.i + e / P.PAS, k.d), hb = P.sol(k.i - e / P.PAS, k.d), hr = P.sol(k.i, k.d + .8), hl = P.sol(k.i, k.d - .8); let sf = (hf - hb) / (2 * e); const sr = (hr - hl) / 1.6;
  if (k.sol) { const vs = (h - k.y) / dt; if (h < k.y - .14 - Math.abs(k.v) * dt * .5) { k.sol = false; k.air = 0; k.petit = false; k.y += k.vy * dt; ev('envol', k.vy); } else { k.y = h; k.vy = borne(vs, -9, 9); if (sf < -.45) sf = k.sfp || 0; k.sfp = sf; } }
  else { k.y += k.vy * dt; if (k.y <= h && k.vy <= 0) { const imp = -k.vy; k.y = h; k.sol = true; k.vy = 0; ev('sol', imp); if (k.figure) { elan(k, .8); ev('elan', 1); k.figure = 0; } k.air = 0; } }
  if (k.sol) { const c1 = Math.cos(angle(k.cap - P.cap(k.i))), s1 = Math.sin(angle(k.cap - P.cap(k.i))); k.pente = sf * c1 - sr * s1; k.devers = sr * c1 + sf * s1; } else { k.pente = (k.pente || 0) + (borne(k.vy / Math.max(8, Math.abs(k.v)), -.4, .3) - k.pente) * mou(dt, 3); k.devers *= 1 - mou(dt, 3); }
  /* accélérateurs peints au sol */
  if (k.sol) for (const A of P.ACCELS) if (P.tour(k.i - A.i) < A.long && Math.abs(k.d - A.d) < A.demi + .5) { if (k.turbo < .8) ev('accel'); elan(k, 1.05); }
  /* contresens et blocage */
  k.envers = Math.cos(angle(k.cap - P.cap(k.i))) < -.35 && vf > 2 ? k.envers + dt : 0;
  k.bloque = gaz > .5 && !frein && Math.hypot(k.vx, k.vz) < 1.6 && !k.toupie ? k.bloque + dt : 0;
  if (k.bloque > 2) { const p = k.prog; poser(k, k.i, k.d * .4); k.prog = p; k.y += 1.6; k.sol = false; k.petit = true; k.abri = 1.5; ev('remis'); }
  k.derniere = vite;
}

// deux karts se touchent : ils s'écartent et échangent leur élan, le plus lourd bouge moins
export function heurts(L) {
  for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const A = L[a], B = L[b], dx = B.x - A.x, dz = B.z - A.z, r = A.r + B.r, l2 = dx * dx + dz * dz; if (l2 > r * r || Math.abs(A.y - B.y) > 1.3 || l2 < 1e-6) continue; const l = Math.sqrt(l2), nx = dx / l, nz = dz / l, p = r - l, t = A.m + B.m; A.x -= nx * p * B.m / t; A.z -= nz * p * B.m / t; B.x += nx * p * A.m / t; B.z += nz * p * A.m / t; const v = (A.vx - B.vx) * nx + (A.vz - B.vz) * nz; if (v > 0) { const j = 1.45 * v / (1 / A.m + 1 / B.m); A.vx -= nx * j / A.m; A.vz -= nz * j / A.m; B.vx += nx * j / B.m; B.vz += nz * j / B.m; if (v > 2.2) { A.ev?.('choc', v); B.ev?.('choc', v); } } }
}

/* ── Pilotes automatiques : ils visent un point devant eux, coupent les virages, évitent leurs voisins ── */
export function piloter(k, L, dt, M) {
  const b = k.ia; b.t -= dt; if (b.t <= 0) { b.t = 1.5 + Math.random() * 2.5; b.ecart = (Math.random() * 2 - 1) * 2.6; }
  const v = Math.max(6, Math.abs(k.v)), av = P.en(5 + v * .42), K = P.lire(P.K, k.i + av * 1.1), W = P.lire(P.LARG, k.i) - 1.7; let but = borne(K * 105, -W, W) * .75 + b.ecart; for (const A of P.ACCELS) { const e = P.tour(A.i - k.i); if (e < P.en(32) && b.malin > .35) but = A.d; } if (P.tour(P.TREMPLIN.a - k.i) < P.en(22)) but = borne(but, -3, 3);
  for (const o of L) if (o !== k) { let e = o.i - k.i; if (e < -P.N / 2) e += P.N; if (e > 0 && e < P.en(9) && Math.abs(o.d - k.d) < 1.9 && o.v < k.v + 1) but += (k.d >= o.d ? 1 : -1) * 2.4; }
  for (const o of b.gene || []) { const e = P.tour(o.i - k.i); if (e < P.en(16) && Math.abs(o.d - but) < 1.8 && b.malin > .3) but += (k.d >= o.d ? 1 : -1) * 2.6; }
  b.d = (b.d ?? k.d) + (borne(but, -W, W) - (b.d ?? k.d)) * mou(dt, 2.2); const q = P.place(k.i + av, b.d), e = angle(Math.atan2(q.x - k.x, q.z - k.z) - k.cap), c = b.c ||= { gaz: 1, frein: 0, dir: 0, saut: false };
  c.dir = borne(-e * 2.6, -1, 1); c.gaz = 1; c.frein = 0; const serre = Math.abs(P.lire(P.K, k.i + P.en(6))) > .03, sensK = Math.sign(P.lire(P.K, k.i + P.en(6)));
  if (k.derive) { c.saut = Math.abs(P.lire(P.K, k.i + P.en(4))) > .02 && k.charge < b.tient && sensK === k.derive; if (-e * k.derive < -.38) c.saut = false; } else if (serre && k.sol && k.v > REG.vmax * M * .7 && b.malin > .3 && b.repos <= 0 && Math.sign(c.dir) === sensK && Math.abs(c.dir) > .3) { c.saut = true; b.repos = 2.5; b.tient = .9 + Math.random() * 1.1; } else if (k.sol && !k.attente) c.saut = false; b.repos = Math.max(0, (b.repos || 0) - dt);
  if (Math.abs(e) > .9 && k.v > 14) c.gaz = .35; return c;
}
