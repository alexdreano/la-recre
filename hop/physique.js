// « Hop » : les règles du mouvement. Aucun affichage ici : parcours.mjs rejoue exactement ces calculs pour vérifier les mondes.
// Repère : 1 unité = 1 case ; (x, y) est le milieu des pieds du personnage.
export const PAS = 1 / 120, DEMI = .31, HAUT = 1.08;
/* ── Réglages de la sensation ── */
// plateformes à éclipse : là trois temps sur quatre ; friables : le temps avant de tomber, puis avant de revenir (secondes)
export const PLEIN = .75, TIENT = .95, REVIENT = 3;
export const REG = {
  vmax: 7.3, acc: 52, frein: 62, demiTour: 95, accAir: 42, freinAir: 20,   // course
  glace: { acc: 15, frein: 4.5, demiTour: 17, vmax: 8.2, pente: 17 },      // course sur la glace
  saut: 17, g: 42.5, chute: 1.22, coupe: 2.7, sommet: .62, vchute: 18.5,   // saut : 3,4 cases, moins si on relâche
  coyote: .1, memoire: .14, marche: .34, coin: .3,                         // tolérances
  champi: 21, champiHaut: 24.6, ennemi: 12.5, ennemiHaut: 17.4,            // rebonds, plus hauts si on garde l'appui
  intouchable: 1.7, coeurs: 3,
};
// hauteurs gauche et droite des cases en pente
export const PENTES = { 2: [0, .5], 3: [.5, 1], 4: [1, .5], 5: [.5, 0], 6: [0, 1], 7: [1, 0] };
const TAU = Math.PI * 2, { floor, abs, min, max, sign, sin, cos, exp } = Math;
export const caseEn = (M, x, y) => x < 0 || x >= M.L ? 1 : y < 0 || y >= M.H ? 0 : M.g[y * M.L + x];
const glaceEn = (M, x, y) => x >= 0 && x < M.L && y >= 0 && y < M.H && M.gl[y * M.L + x] === 1;

/* ── Tout ce qui bouge suit le temps : même instant, même position ── */
export function posPlate(p, t, J, o) {
  o.x = p.x; o.y = p.y; o.ok = true;
  if (p.k === 'va') { const s = .5 - .5 * cos(TAU * (t / p.per + p.ph)); o.x += p.ax * s; o.y += p.ay * s; }
  else if (p.k === 'roue') { const a = TAU * (t / p.per + p.ph); o.x += cos(a) * p.r; o.y += sin(a) * p.r; }
  else if (p.k === 'chute') { const t0 = J.chutes[p.id]; if (t0 !== undefined && t > t0) { const d = t - t0; if (d > TIENT) { const q = d - TIENT; if (d < REVIENT) { o.ok = false; o.y -= min(30, 16 * q * q); } } } }
  else if (p.k === 'rythme') { const q = (t / p.per + p.ph) % 1; o.ok = q < PLEIN; o.q = q; }
  else if (p.k === 'lum') o.ok = J.lum[p.id2] !== undefined && t > J.lum[p.id2] + .12 * p.rang;
  return o;
}
export function posBete(e, t, o) {
  const l = e.x1 - e.x0; o.y = e.y; o.s = 1;
  if (e.k === 'bourdon') { const a = TAU * (t / e.per + e.ph); o.x = e.x0 + sin(a) * e.ax; o.y = e.y + sin(a * (e.ax && e.ay ? 2 : 1)) * e.ay; o.s = cos(a) * e.ax < 0 ? -1 : 1; return o; }
  if (l < .01) o.x = e.x0; else { const d = (t * e.v + e.ph * 2 * l) % (2 * l); o.x = d < l ? e.x0 + d : e.x1 - (d - l); o.s = d < l ? 1 : -1; }
  if (e.k === 'sauteur') { const q = (t / 1.25 + e.ph) % 1; o.q = q; if (q > .3) { const u = (q - .3) / .7; o.y += 4 * 2.1 * u * (1 - u); } }
  return o;
}
export const souffle = (z, t) => { if (!z.per) return 1; const q = (t / z.per) % 1; return min(1, max(0, min(q / .08, (.6 - q) / .08))); };

export function nouveau(M) {
  const J = { t: 0, x: M.dep.x, y: M.dep.y, vx: 0, vy: 0, sol: false, pf: -1, pente: 0, surGlace: false, coy: 0, buf: 0, saut: false, tenu: false, avantSaut: false, dir: 1, inv: 0, gel: 0, coeurs: REG.coeurs, passe: 0, vent: 0, porte: 0, chutes: {}, lum: {}, morts: [], rep: -1, fin: '', pris: new Uint8Array(M.etoiles.length), ev: [] };
  return J;
}
// retour au dernier point de reprise : on ne perd aucune étoile
export function reprise(M, J) { const r = J.rep < 0 ? M.dep : M.reps[J.rep]; Object.assign(J, { x: r.x, y: r.y, vx: 0, vy: 0, sol: true, pf: -1, pente: 0, coy: 0, buf: 0, saut: false, inv: 1, gel: 0, coeurs: REG.coeurs, passe: 0, fin: '', dir: 1, chutes: {} }); }

const o1 = {}, o2 = {};
function avanceX(M, J, dx) { // les côtés : cases pleines et champignons
  if (!dx) return true; const s = sign(dx), a0 = J.x + s * DEMI, a1 = a0 + dx, c = floor(a1), c0 = floor(a0 - s * 1e-6);
  if (c !== c0) for (let r = floor(J.y + .02), r1 = floor(J.y + HAUT - .02); r <= r1; r++) {
    const k = caseEn(M, c, r); if (!k) continue; const top = r + (k === 1 ? 1 : PENTES[k][s > 0 ? 0 : 1]), d = top - J.y; if (d <= .001) continue;
    if (d <= REG.marche + (J.pente ? .1 : 0) && !caseEn(M, c, r + 1) && !caseEn(M, c, r + 2) && J.vy < 6) { if (J.pente && J.sol) continue; if (k === 1) { J.y = top; if (J.vy < 0) J.vy = 0; } continue; } // le rebord s'attrape de justesse
    J.x = s > 0 ? c - DEMI - 1e-4 : c + 1 + DEMI + 1e-4; return false;
  }
  for (const b of M.champis) { const bord = b.x - s * b.r, y = J.y; if (y < b.y + b.h - .2 && y + HAUT > b.y && (a0 - bord) * s <= 1e-3 && (a1 - bord) * s > 0) { J.x = bord - s * (DEMI + 1e-3); return false; } }
  J.x += dx; return true;
}
function sousPieds(M, J, ny) { // rend la hauteur du sol touché, ou -99
  let best = -99, pf = -1, pente = 0, gl = false; const c = floor(J.x), y = J.y;
  for (let r = floor(ny - .3); r <= floor(y + .4); r++) { const k = caseEn(M, c, r); if (k < 2) continue; const [a, b] = PENTES[k], h = r + a + (b - a) * (J.x - c); if (y >= h - .4 && ny <= h + (J.sol ? .28 : 0)) { best = h; pente = b - a; gl = glaceEn(M, c, r); } }
  if (best < -98 || !J.sol) { // les cases pleines, sur toute la largeur
    for (let q = floor(J.x - DEMI + .02), q1 = floor(J.x + DEMI - .02); q <= q1; q++) for (let r = floor(ny); r <= floor(y); r++) { if (caseEn(M, q, r) !== 1) continue; const h = r + 1; if (y >= h - .002 && ny <= h + 1e-6 && h > best) { best = h; pente = 0; gl = glaceEn(M, q, r); } else if (h === best && !pente && q === c) gl = glaceEn(M, q, r); }
  }
  if (!J.passe) for (const p of M.plates) {
    if (abs(J.x - p.mx) > p.ex) continue; posPlate(p, J.t, J, o1); if (!o1.ok || abs(J.x - o1.x) > p.w / 2 + DEMI * .7) continue; const h = o1.y; posPlate(p, J.t - PAS, J, o2);
    if ((J.pf === p.id || y >= o2.y - .03) && ny <= h + (J.pf === p.id ? .06 : 0) && h > best) { best = h; pf = p.id; pente = 0; gl = !!p.gl; }
  }
  J._pf = pf; J._pente = pente; J._gl = gl; return best;
}
const dire = (J, n, a, b) => { if (J.ev) J.ev.push([n, a, b]); };
function blesse(M, J, x) {
  if (J.inv > 0) return; J.coeurs--; J.inv = REG.intouchable; J.gel = .28; J.vx = (J.x < x ? -1 : 1) * 6; J.vy = 10.5; J.sol = false; J.pf = -1; J.saut = false; J.coy = 0; dire(J, 'aie', J.x, J.y); if (J.coeurs <= 0) J.fin = 'aie';
}

// un pas de temps ; cmd = { dir: -1, 0 ou 1, saut: appui en cours, bas }
export function pas(M, J, cmd) {
  const dt = PAS, R = REG; J.t += dt; if (J.fin) return; const appui = cmd.saut && !J.avantSaut; J.avantSaut = cmd.saut;
  J.buf = appui ? R.memoire : max(0, J.buf - dt); J.coy = J.sol ? R.coyote : max(0, J.coy - dt); J.inv = max(0, J.inv - dt); J.gel = max(0, J.gel - dt); J.passe = max(0, J.passe - dt);
  const d = J.gel ? 0 : cmd.dir; if (d) J.dir = d;
  /* portée par une plateforme */
  let pvx = 0, pvy = 0; if (J.pf >= 0) { const p = M.plates[J.pf]; posPlate(p, J.t, J, o1); posPlate(p, J.t - dt, J, o2); if (!o1.ok) { J.pf = -1; J.sol = false; } else { pvx = (o1.x - o2.x) / dt; pvy = (o1.y - o2.y) / dt; avanceX(M, J, o1.x - o2.x); J.y = o1.y; } }
  /* vent */
  let vent = 0, porte = 0; for (const z of M.vents) if (J.x > z.x && J.x < z.x + z.w && J.y + .5 > z.y && J.y < z.y + z.h) { const f = souffle(z, J.t); vent += z.fx * f; if (z.fy) porte = max(porte, z.fy * f * min(1, max(0, (z.y + z.h - J.y) / 1.6)) || .001); } J.vent = vent; J.porte = porte;
  /* course */
  const g = J.sol && J.surGlace ? R.glace : null, but = d * (g ? g.vmax : R.vmax) + vent * (J.sol ? .55 : 1);
  if (!J.gel && g && J.pente) J.vx -= J.pente * g.pente * dt; const v = J.vx; // la pente glacée entraîne
  if (!J.gel) {
    let a = g ? (!d ? g.frein : v * d < 0 ? g.demiTour : g.acc) : J.sol ? (!d ? R.frein : v * d < 0 ? R.demiTour : R.acc) : !d ? R.freinAir + (vent ? 20 : 0) : R.accAir * (v * d < 0 ? 1.35 : 1);
    if (d && v * d > abs(but) && (g || !J.sol)) a = g ? 1.5 : 2; // l'élan de la glace se garde
    J.vx += max(-a * dt, min(a * dt, but - J.vx)); J.vx = max(-12.5, min(12.5, J.vx));
  }
  /* saut */
  if (cmd.bas && J.pf >= 0 && J.sol && !J.passe) { J.passe = .22; J.sol = false; J.pf = -1; J.coy = 0; J.vy = -2; }
  if (J.buf && J.coy && !J.gel) { J.vy = R.saut + max(0, pvy * .5); J.vx += pvx; J.sol = false; J.pf = -1; J.pente = 0; J.coy = J.buf = 0; J.saut = true; dire(J, 'saut', J.x, J.y); }
  else if (J.sol && J.pf < 0) J.vy = 0;
  /* pesanteur */
  if (!J.sol) {
    if (porte) { J.vy += (porte - J.vy) * (1 - exp(-dt * 5.5)); J.saut = false; }
    else { let q = R.g; if (J.vy > 0 && J.saut && !cmd.saut) q *= R.coupe; else if (abs(J.vy) < 2.4 && cmd.saut) q *= R.sommet; else if (J.vy < 0) q *= R.chute; J.vy = max(-R.vchute, J.vy - q * dt); }
  }
  /* déplacement : les côtés, puis le haut et le bas */
  if (!avanceX(M, J, J.vx * dt)) { if (abs(J.vx) > 5 && J.sol) dire(J, 'mur'); J.vx = 0; }
  const y0 = J.y; let ny = J.y + (J.sol ? -.004 : J.vy * dt);
  if (J.vy > 0 && !J.sol) {
    const r = floor(ny + HAUT), qa = floor(J.x - DEMI + .02), qb = floor(J.x + DEMI - .02); let ba = caseEn(M, qa, r), bb = caseEn(M, qb, r);
    if (ba || bb) { // le coin d'un plafond se contourne
      if (!(ba && bb) && qa !== qb) { const e = ba ? qa + 1 - (J.x - DEMI) : J.x + DEMI - qb; if (e < R.coin) { J.x += ba ? e + .001 : -e - .001; ba = bb = 0; } }
      if (ba || bb) { ny = r - HAUT - .001; J.vy = 0; dire(J, 'tete', J.x, r); }
    } J.y = ny; J.sol = false;
  } else {
    const h = sousPieds(M, J, ny);
    if (h > -98) { const v = J.vy; J.y = h; if (!J.sol) dire(J, 'pose', J.x, -v); J.sol = true; J.vy = 0; J.pf = J._pf; J.pente = J._pente; J.surGlace = J._gl; J.saut = false; if (J.pf >= 0 && M.plates[J.pf].k === 'chute' && (J.chutes[J.pf] === undefined || J.t - J.chutes[J.pf] > REVIENT)) { J.chutes = { ...J.chutes, [J.pf]: J.t }; dire(J, 'craque', J.pf); } }
    else { if (J.sol && J.pf < 0) J.vy = 0; J.y = ny; J.sol = false; J.pf = -1; J.pente = 0; }
  }
  /* champignons */
  if (J.vy <= 0) for (const b of M.champis) { const h = b.y + b.h; if (abs(J.x - b.x) < b.r + DEMI * .8 && J.y <= h && y0 >= h - .22) { const fort = cmd.saut || J.buf > 0; J.y = h; J.vy = fort ? R.champiHaut : R.champi; J.sol = false; J.pf = -1; J.coy = J.buf = 0; J.saut = false; dire(J, 'boing', b.id, fort); break; } }
  /* adversaires */
  for (const e of M.betes) {
    if (abs(J.x - e.mx) > e.ex || J.morts.includes(e.id)) continue; posBete(e, J.t, o1); const dx = abs(J.x - o1.x), b = o1.y; if (dx > e.r + DEMI || J.y > b + e.h || J.y + HAUT < b) continue;
    if (e.k !== 'bogue' && (J.vy < 0 || J.sol && e.k === 'sauteur') && y0 > b + e.h * .42) { const fort = cmd.saut || J.buf > 0; J.morts = [...J.morts, e.id]; J.vy = fort ? R.ennemiHaut : R.ennemi; J.y = max(J.y, b + e.h * .7); J.sol = false; J.pf = -1; J.saut = false; J.coy = J.buf = 0; dire(J, 'pouic', e.id, o1.x); }
    else if (dx < e.r * .8 + DEMI * .7 && J.y < b + e.h * .8 && J.y + HAUT * .85 > b) blesse(M, J, o1.x);
  }
  for (const z of M.ronces) if (J.x + DEMI * .6 > z.x + .15 && J.x - DEMI * .6 < z.x + z.w - .15 && J.y < z.y + .55 && J.y + HAUT > z.y) blesse(M, J, z.x + z.w / 2);
  /* étoiles, fleurs-lanternes, reprises, cloche */
  for (let i = 0; i < M.etoiles.length; i++) { const e = M.etoiles[i]; if (J.pris[i] || abs(e.x - J.x) > 1.2) continue; const r = e.g ? .85 : .62, dy = max(0, abs(e.y - J.y - HAUT / 2) - .35); if ((e.x - J.x) ** 2 + dy * dy < r * r) { J.pris[i] = 1; dire(J, e.g ? 'grande' : 'etoile', i); } }
  for (const f of M.fleurs) if (J.lum[f.n] === undefined && abs(f.x - J.x) < .8 && abs(f.y - J.y - .5) < 1.2) { J.lum = { ...J.lum, [f.n]: J.t }; dire(J, 'lampe', f.n); }
  for (let i = J.rep + 1; i < M.reps.length; i++) { const r = M.reps[i]; if (abs(r.x - J.x) < .7 && J.y > r.y - 1 && J.y < r.y + 5) { J.rep = i; J.coeurs = R.coeurs; dire(J, 'reprise', i); } }
  if (abs(J.x - M.cloche.x) < .9 && J.y < M.cloche.y + 6) { J.fin = 'cloche'; dire(J, 'cloche'); }
  if (J.y < M.bas[max(0, min(M.L - 1, floor(J.x)))]) { J.fin = 'chute'; dire(J, 'plouf', J.x); }
}
