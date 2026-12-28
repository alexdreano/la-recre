// Les règles de « Gloups », sans aucun affichage : la grille, la chenille, les fruits, les obstacles et le papillon.
// Le jeu écoute les évènements envoyés par `dire(nom, détails)`.

/* ── Réglages faciles à retoucher ── */
export const GRAND = 17, PETIT = 11, DEPART = 4;
export const REG = {
  pas: (long, tour) => Math.max(.112, .2 - Math.max(0, long - DEPART) * .0026 - tour * .008), // durée d'une case
  but: tour => 26 + tour * 4,                                     // longueur de la métamorphose
  obstacles: (long, tour) => Math.min(11, Math.max(0, Math.floor((long - 5) / 3)) + tour * 2),
  sursis: .13,      // petit délai pour se rattraper au bord d'un obstacle
  rattrape: .22,    // un virage demandé juste après une case compte encore pour cette case
  lent: 6, vol: 11, // durées, en secondes
  points: { fruit: 1, citron: 3, myrtille: 3, etoile: 10, papillon: 20, nectar: 2 },
};
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // droite, bas, gauche, haut
export const FRUITS = ['fraise', 'cerises', 'pomme', 'poire', 'framboise', 'peche', 'pasteque'], OBST = ['champignon', 'caillou', 'pot', 'souche'];

export function creerPartie(W, H, dire = () => { }, alea = Math.random) {
  const G = { W, H, mode: 'chenille', t: 0, corps: [], queue: null, dir: 0, file: [], u: 0, grandit: 0, aGrandi: false, vire: false, mange: false, sursis: 0, fruits: [], obst: [], nectars: [], score: 0, tour: 0, lent: 0, special: 7, pap: null, tm: 0, mort: null, fruitsManges: 0, metas: 0, max: DEPART };
  const choix = l => l[alea() * l.length | 0], est = (c, x, y) => c[0] === x && c[1] === y, dedans = (x, y) => x >= 0 && y >= 0 && x < G.W && y < G.H;
  const pas = () => REG.pas(G.corps.length, G.tour) * (G.lent > 0 ? 1.65 : 1);
  const obstacle = (x, y) => G.obst.find(o => o.x === x && o.y === y), surCorps = (x, y) => G.corps.some(c => est(c, x, y)) || !!G.queue && est(G.queue, x, y);
  // ce qui arrête la chenille ; le bout de la queue s'en va en même temps qu'elle avance
  function bloque(x, y) {
    if (!dedans(x, y)) return 'bord'; const o = obstacle(x, y); if (o?.dur) return 'obstacle';
    const n = G.corps.length - (G.grandit ? 0 : 1); for (let i = 0; i < n; i++) if (est(G.corps[i], x, y)) return 'queue'; return null;
  }
  // distances depuis la tête, corps et obstacles compris
  function distances(x0, y0, libre = (x, y) => !obstacle(x, y) && !surCorps(x, y)) {
    const d = new Map([[y0 * G.W + x0, 0]]), f = [[x0, y0]]; for (const [x, y] of f) for (const [a, b] of DIRS) { const X = x + a, Y = y + b, k = Y * G.W + X; if (dedans(X, Y) && !d.has(k) && libre(X, Y)) { d.set(k, d.get(y * G.W + x) + 1); f.push([X, Y]); } } return d;
  }
  // une case de fruit : libre, et que la tête peut rejoindre tout de suite
  function placeFruit() {
    const [hx, hy] = G.corps[0], d = distances(hx, hy), l = [], v = [];
    for (let y = 0; y < G.H; y++) for (let x = 0; x < G.W; x++) { if (surCorps(x, y) || obstacle(x, y) || G.fruits.some(f => f.x === x && f.y === y)) continue; const k = d.get(y * G.W + x); v.push([x, y, k ?? 30]); if (k > 2 && !obstacle(x, y + 1)) l.push([x, y, k]); /* pas caché derrière un obstacle */ }
    return choix(l.length ? l : v);
  }
  function semer() {
    const veut = G.corps.length > 14 ? 2 : 1; while (G.fruits.filter(f => !f.special).length < veut) { const p = placeFruit(); if (!p) return; let k; do k = choix(FRUITS); while (k === G.dernier); G.dernier = k; const f = { x: p[0], y: p[1], k, t: 0 }; G.fruits.push(f); dire('fruit', f); }
  }
  function semerSpecial() {
    const n = G.corps.length, l = ['etoile', 'etoile']; if (n > 7) l.push('myrtille'); if (n > 10) l.push('citron', 'citron'); const p = placeFruit(); if (!p) return; const k = choix(l);
    const f = { x: p[0], y: p[1], k, t: 0, special: true, vie: Math.max(k === 'etoile' ? 5.5 : 8, p[2] * pas() * 1.5 + 1.5) }; G.fruits.push(f); dire('fruit', f);
  }
  // Un obstacle reste à deux cases des bords et des autres obstacles : il ne crée jamais d'impasse.
  function semerObstacle() {
    const tete = G.corps[0], [a, b] = DIRS[G.dir], l = [];
    for (const e of [3, 2]) { for (let y = 2; y < G.H - 2; y++) for (let x = 2; x < G.W - 2; x++) {
      if (surCorps(x, y) || G.fruits.some(f => Math.abs(f.x - x) + Math.abs(f.y - y) < 2) || G.obst.some(o => Math.max(Math.abs(o.x - x), Math.abs(o.y - y)) < e)) continue;
      if (tete) { const dx = x - tete[0], dy = y - tete[1]; if (Math.abs(dx) + Math.abs(dy) < 5 || (a ? dy === 0 && dx * a > 0 : dx === 0 && dy * b > 0)) continue; } l.push([x, y]); } if (l.length) break; }
    const p = choix(l); if (!p) return false; const vus = k => G.obst.filter(o => o.k === k).length, peu = Math.min(...OBST.map(vus)), o = { x: p[0], y: p[1], k: choix(OBST.filter(k => vus(k) === peu)), t: 0, dur: false }; G.obst.push(o); dire('obstacle', o); return true;
  }
  function manger(f) {
    G.fruits.splice(G.fruits.indexOf(f), 1); G.fruitsManges++; let pts = REG.points[f.k] ?? REG.points.fruit;
    if (f.k === 'citron') { const n = Math.min(4, G.corps.length - DEPART); if (n > 0) { G.corps.length -= n; G.queue = null; G.grandit = 0; } f.perdu = n; }
    else if (f.k === 'myrtille') G.lent = REG.lent; else if (f.k !== 'etoile') G.grandit++;
    G.score += pts; dire('mange', { f, pts });
    if (G.corps.length + G.grandit >= REG.but(G.tour)) return tisser();
    semer(); if (G.obst.length < REG.obstacles(G.corps.length + G.grandit, G.tour)) semerObstacle();
  }
  function tisser() { G.mode = 'cocon'; G.tm = 0; G.file = []; G.lent = 0; G.metas++; G.score += REG.points.papillon; for (const f of G.fruits) dire('retire', f); for (const o of G.obst) dire('rentre', o); G.fruits = []; G.obst = []; dire('cocon', { x: G.corps[0][0], y: G.corps[0][1] }); }
  function semerNectar() { const p = G.pap; let x, y, n = 0; do { x = alea() * G.W | 0; y = alea() * G.H | 0; } while (n++ < 60 && (Math.hypot(x - p.x, y - p.y) < 3 || G.nectars.some(q => Math.hypot(q.x - x, q.y - y) < 3))); const q = { x, y, t: 0 }; G.nectars.push(q); dire('nectar', q); }
  // la jeune chenille éclot près du papillon, avec de la place devant elle
  function eclore() {
    const p = G.pap; let mieux = null; for (let y = 0; y < G.H; y++) for (let x = 0; x < G.W; x++) for (let d = 0; d < 4; d++) { const [a, b] = DIRS[d]; let ok = true; for (let i = 1 - DEPART; i <= 5 && ok; i++) ok = dedans(x + a * i, y + b * i) && !obstacle(x + a * i, y + b * i); if (!ok) continue; const e = Math.hypot(x - p.x, y - p.y) + (d === p.d ? 0 : .5); if (!mieux || e < mieux.e) mieux = { x, y, d, e }; }
    return mieux;
  }
  function naitre(x, y, d) { const [a, b] = DIRS[d]; Object.assign(G, { mode: 'chenille', corps: Array.from({ length: DEPART }, (_, i) => [x - a * i, y - b * i]), queue: null, dir: d, file: [], u: 0, grandit: 0, aGrandi: false, vire: true, mange: true, sursis: 0, lent: 0, special: 6 + alea() * 4 }); semer(); }

  function avancerCase() {
    const d = G.file[0] ?? G.dir, [hx, hy] = G.corps[0], x = hx + DIRS[d][0], y = hy + DIRS[d][1], c = bloque(x, y);
    if (c) return c; G.file.shift(); G.dir = d; G.u -= 1; G.sursis = 0; G.vire = false; G.mange = false; G.corps.unshift([x, y]);
    G.aGrandi = G.grandit > 0; if (G.aGrandi) { G.grandit--; G.queue = null; G.max = Math.max(G.max, G.corps.length); } else G.queue = G.corps.pop(); dire('pas'); return null;
  }
  // Un virage demandé. Ils s'enchaînent dans l'ordre (trois au plus) ; revenir sur soi est impossible.
  function tourne(d) {
    if (G.mode === 'papillon') { G.pap.d = d; return true; } if (G.mode !== 'chenille') return false;
    if (G.sursis > 0) { if ((d - G.dir) % 2 === 0) return false; G.file = [d]; return true; }
    const der = G.file.at(-1) ?? G.dir; if ((d - der) % 2 === 0 || G.file.length > 2) return false;
    if (!G.file.length && !G.vire && G.u < REG.rattrape && G.corps.length > 1 && !G.fruits.some(f => est(G.corps[0], f.x, f.y))) { const [x, y] = G.corps[1], X = x + DIRS[d][0], Y = y + DIRS[d][1]; if (!bloque(X, Y) && !surCorps(X, Y)) { G.corps[0] = [X, Y]; G.dir = d; G.vire = true; dire('virage'); return true; } }
    G.file.push(d); dire('virage'); return true;
  }
  function avance(dt) {
    if (G.mort) return; G.t += dt; for (const o of G.obst) { o.t += dt; if (!o.dur && o.t > 1.3 && !surCorps(o.x, o.y)) { o.dur = true; dire('dur', o); } }
    if (G.mode === 'chenille') {
      G.lent = Math.max(0, G.lent - dt); for (const f of [...G.fruits]) { f.t += dt; if (f.vie && f.t > f.vie) { G.fruits.splice(G.fruits.indexOf(f), 1); dire('retire', f); } }
      if ((G.special -= dt) < 0) { if (!G.fruits.some(f => f.special)) semerSpecial(); G.special = 9 + alea() * 6; }
      G.u += dt / pas(); const gober = () => { if (G.mange || G.u < .5) return; G.mange = true; const f = G.fruits.find(f => est(G.corps[0], f.x, f.y)); if (f) manger(f); }; gober(); if (G.mode !== 'chenille') return;
      while (G.u >= 1) { const c = avancerCase(); if (c) { G.u = 1; G.sursis += dt; if (G.sursis > REG.sursis) { const d = G.file[0] ?? G.dir, [x, y] = G.corps[0]; G.dir = d; G.mort = { c, d, x: x + DIRS[d][0], y: y + DIRS[d][1] }; dire('mort', G.mort); } return; } gober(); if (G.mode !== 'chenille') return; }
    } else if (G.mode === 'cocon') {
      G.tm += dt; if (G.tm > 2.6) { const [x, y] = G.corps[0]; G.mode = 'papillon'; G.tm = 0; G.tour++; G.pap = { x, y, vx: 0, vy: 0, d: G.dir }; G.corps = []; G.queue = null; dire('papillon', G.pap); for (let i = 0; i < 4; i++) semerNectar(); }
    } else if (G.mode === 'papillon') {
      G.tm += dt; const p = G.pap; let [a, b] = DIRS[p.d]; const nx = p.x + a * .6, ny = p.y + b * .6;
      if (nx < 0 || ny < 0 || nx > G.W - 1 || ny > G.H - 1) { p.d = a ? p.y < G.H / 2 ? 1 : 3 : p.x < G.W / 2 ? 0 : 2; [a, b] = DIRS[p.d]; } // il tourne tout seul devant la haie
      const k = 1 - Math.exp(-dt * 11); p.vx += (a * 8.2 - p.vx) * k; p.vy += (b * 8.2 - p.vy) * k; p.x = Math.min(G.W - 1, Math.max(0, p.x + p.vx * dt)); p.y = Math.min(G.H - 1, Math.max(0, p.y + p.vy * dt));
      for (const q of [...G.nectars]) { q.t += dt; if (Math.hypot(q.x - p.x, q.y - p.y) < 1.05) { G.nectars.splice(G.nectars.indexOf(q), 1); G.score += REG.points.nectar; dire('nectarPris', q); if (G.tm < REG.vol - 1.2) semerNectar(); } }
      if (G.tm > 1 && G.tm < REG.vol - 3 && G.obst.length < REG.obstacles(DEPART, G.tour) && alea() < dt * 2) semerObstacle();
      if (G.tm > REG.vol) { for (const q of G.nectars) dire('retire', q); G.nectars = []; const e = eclore(); G.mode = 'ponte'; G.tm = 0; G.nid = e; dire('ponte', e); }
    } else if (G.mode === 'ponte') { G.tm += dt; const p = G.pap, k = 1 - Math.exp(-dt * 6); p.x += (G.nid.x - p.x) * k; p.y += (G.nid.y - p.y) * k; if (G.tm > 1.3) { const n = G.nid; naitre(n.x, n.y, n.d); G.pap = null; dire('naissance', n); } }
  }
  // l'écran a tourné : on échange lignes et colonnes, la partie reste exactement la même
  function transpose() {
    const D = [1, 0, 3, 2], ech = o => { if (o) [o.x, o.y] = [o.y, o.x]; }; [G.W, G.H] = [G.H, G.W]; G.corps = G.corps.map(([x, y]) => [y, x]); if (G.queue) G.queue = [G.queue[1], G.queue[0]]; G.dir = D[G.dir]; G.file = G.file.map(d => D[d]);
    for (const l of [G.fruits, G.obst, G.nectars]) l.forEach(ech); ech(G.nid); ech(G.pap); ech(G.mort); if (G.nid) G.nid.d = D[G.nid.d]; if (G.mort) G.mort.d = D[G.mort.d]; if (G.pap) { G.pap.d = D[G.pap.d]; [G.pap.vx, G.pap.vy] = [G.pap.vy, G.pap.vx]; }
  }
  // Pilote automatique, pour les essais : le fruit le plus proche, sans s'enfermer.
  function auto() {
    if (G.mode === 'papillon') { const p = G.pap, q = [...G.nectars].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (q) { const dx = q.x - p.x, dy = q.y - p.y; tourne(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 0 : 2 : dy > 0 ? 1 : 3); } return; }
    if (G.mode !== 'chenille' || G.file.length || G.u < .5) return; const [hx, hy] = G.corps[0]; let best = null;
    for (let d = 0; d < 4; d++) { if ((d - G.dir + 4) % 4 === 2) continue; const x = hx + DIRS[d][0], y = hy + DIRS[d][1]; if (bloque(x, y) || obstacle(x, y)) continue; const m = distances(x, y), place = m.size, but = Math.min(999, ...G.fruits.map(f => m.get(f.y * G.W + f.x) ?? 999)), n = (place > G.corps.length * 1.2 ? 0 : 5000 - place * 10) + but + (d === G.dir ? -.1 : 0); if (!best || n < best.n) best = { d, n }; }
    if (best && best.d !== G.dir) G.file = [best.d];
  }
  naitre(Math.floor(W / 2) - (W > H ? 3 : 0), W > H ? H >> 1 : (H >> 1) + 3, W > H ? 0 : 3);
  return { G, avance, tourne, transpose, auto, pas, bloque, surCorps, distances, obstacle };
}
