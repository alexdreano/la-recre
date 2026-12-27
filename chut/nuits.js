// Le plan de chaque nuit : pièces, meubles, biscuits, pièges et gardiens. Aucun affichage ici : ce fichier se teste aussi avec node.
export const LP = 10, PP = 8, MUR = .3, RC = .42, MAILLE = .5, PI = Math.PI;
const borne = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const hasard = g => () => { g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ── Difficulté : une ligne par nuit, puis la dernière qui continue de se durcir ── */
//            plan    biscuits robots perroquets lattes jouets œil du chien
const NUITS = [
  { plan: [2, 1], biscuits: 3, robots: 0, perroquets: 0, lattes: 1, jouets: 1, oeil: 0 },
  { plan: [2, 1], biscuits: 4, robots: 1, perroquets: 0, lattes: 1, jouets: 2, oeil: 0 },
  { plan: [3, 1], biscuits: 5, robots: 1, perroquets: 0, lattes: 2, jouets: 3, oeil: 0 },
  { plan: [2, 2], biscuits: 5, robots: 1, perroquets: 1, lattes: 3, jouets: 4, oeil: 0 },
  { plan: [2, 2], biscuits: 6, robots: 2, perroquets: 1, lattes: 4, jouets: 5, oeil: 1 },
  { plan: [3, 2], biscuits: 7, robots: 2, perroquets: 1, lattes: 5, jouets: 6, oeil: 1 },
  { plan: [3, 2], biscuits: 8, robots: 2, perroquets: 2, lattes: 6, jouets: 7, oeil: 1 },
];
export const reglages = n => ({ ...NUITS[Math.min(n, NUITS.length) - 1], robots: n > 9 ? 3 : NUITS[Math.min(n, NUITS.length) - 1].robots, dur: borne((n - 1) / 11, 0, 1) });

/* ── Pièces : [meuble, largeur, profondeur, hauteur] ; nord = contre le grand mur, cote = murs de gauche et de droite ── */
export const PIECES = {
  cuisine: { son: 'carreau', nord: [['comptoir', 3.4, .95, .95], ['frigo', 1.15, .95, 1.75], ['four', 1.2, .95, 1]], cote: [['buffet', 2, .75, 1.05]], coin: [['plante', .85, .85, 1.3]], centre: [['tablee', 2.3, 1.5, .78]], jouets: ['assiettes', 'assiettes', 'balle'] },
  salon: { son: 'parquet', nord: [['biblio', 2.1, .6, 1.75], ['aquarium', 1.9, .8, 1.35]], cote: [['canape', 2.8, 1.15, .9], ['fauteuil', 1.25, 1.15, .9]], coin: [['lampadaire', .7, .7, 1.75], ['plante', .85, .85, 1.3]], centre: [['tablebasse', 1.7, 1, .45]], jouets: ['balle', 'souris', 'xylo'], tapis: 'rond' },
  chambre: { son: 'parquet', nord: [['lit', 1.9, 2.6, .95], ['commode', 1.6, .75, 1.05]], cote: [['coffre', 1.5, .85, .7], ['commode', 1.6, .75, 1.05]], coin: [['tipi', 1.7, 1.7, 1.9]], centre: [['cubes', 1, 1, .9]], jouets: ['canard', 'xylo', 'balle', 'souris'], tapis: 'etoile' },
  bain: { son: 'carreau', nord: [['baignoire', 2.7, 1.25, .8], ['lavabo', 1.3, .75, 1], ['machine', 1, .95, 1]], cote: [['serviettes', 1.4, .55, 1.15], ['machine', 1, .95, 1]], coin: [['linge', .85, .85, .85]], centre: [], jouets: ['canard', 'canard', 'canard'], tapis: 'ovale' },
  veranda: { son: 'carreau', nord: [['jardiniere', 2.6, .8, 1.15], ['palmier', 1.1, 1.1, 1.8]], cote: [['banc', 2, .8, .9], ['jardiniere', 2.6, .8, 1.15]], coin: [['palmier', 1.1, 1.1, 1.8]], centre: [['fontaine', 1.7, 1.7, .8]], jouets: ['assiettes', 'balle', 'souris'] },
  musique: { son: 'parquet', nord: [['piano', 2.5, .95, 1.3], ['biblio', 2.1, .6, 1.75]], cote: [['bureau', 2, 1, .85], ['fauteuil', 1.25, 1.15, .9]], coin: [['globe', .85, .85, 1.1], ['lampadaire', .7, .7, 1.75]], centre: [], jouets: ['xylo', 'xylo', 'souris'], tapis: 'raye' },
};

/* ── Géométrie ── */
export const dans = (r, x, z, m = 0) => Math.abs(x - r.x) < r.l / 2 + m && Math.abs(z - r.z) < r.p / 2 + m;
const croise = (a, b, m = 0) => Math.abs(a.x - b.x) < (a.l + b.l) / 2 + m && Math.abs(a.z - b.z) < (a.p + b.p) / 2 + m;
// distance jusqu'au premier obstacle sur un rayon
export function rayon(L, x, z, dx, dz, max) {
  for (const r of L) {
    const ax = (r.x - r.l / 2 - x) / dx, bx = (r.x + r.l / 2 - x) / dx, az = (r.z - r.p / 2 - z) / dz, bz = (r.z + r.p / 2 - z) / dz;
    const a = Math.max(Math.min(ax, bx), Math.min(az, bz)), b = Math.min(Math.max(ax, bx), Math.max(az, bz)); if (b > 0 && a < b && a < max) max = Math.max(0, a);
  } return max;
}
export const voit = (L, a, b) => { const d = dist(a, b); return d < .01 || rayon(L, a.x, a.z, (b.x - a.x) / d || 1e-9, (b.z - a.z) / d || 1e-9, d) >= d - .001; };
// repousse un cercle hors des obstacles : on glisse le long
export function pousser(L, q, r) { for (let k = 0; k < 2; k++) for (const o of L) { const px = borne(q.x, o.x - o.l / 2, o.x + o.l / 2), pz = borne(q.z, o.z - o.p / 2, o.z + o.p / 2); let dx = q.x - px, dz = q.z - pz; const d = Math.hypot(dx, dz); if (d >= r) continue; if (d > 1e-6) { q.x = px + dx / d * r; q.z = pz + dz / d * r; } else { const gx = o.l / 2 - Math.abs(q.x - o.x), gz = o.p / 2 - Math.abs(q.z - o.z); if (gx < gz) q.x += Math.sign(q.x - o.x || 1) * (gx + r); else q.z += Math.sign(q.z - o.z || 1) * (gz + r); } } }

/* ── Quadrillage des endroits où l'on tient, et chemins ── */
export class Grille {
  constructor(L, P, obstacles, r = RC + .02) { this.nx = Math.round(L / MAILLE); this.nz = Math.round(P / MAILLE); this.g = new Uint8Array(this.nx * this.nz); this.L = obstacles; for (let i = 0; i < this.g.length; i++) { const q = this.point(i); if (!obstacles.some(o => dans(o, q.x, q.z, r))) this.g[i] = 1; } }
  point(i) { return { x: (i % this.nx + .5) * MAILLE, z: ((i / this.nx | 0) + .5) * MAILLE }; }
  case(x, z) { return borne(Math.floor(x / MAILLE), 0, this.nx - 1) + this.nx * borne(Math.floor(z / MAILLE), 0, this.nz - 1); }
  proche(x, z) { const c = this.case(x, z); if (this.g[c]) return c; let m = -1, d = 1e9; for (let i = 0; i < this.g.length; i++) if (this.g[i]) { const q = this.point(i), e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < d) { d = e; m = i; } } return m; }
  // distances depuis une case ; cout(i) ajoute un malus, Infinity interdit
  depuis(c, cout) {
    const { nx, nz, g } = this, D = new Float32Array(g.length).fill(Infinity), de = new Int32Array(g.length).fill(-1), F = [[c]]; D[c] = 0;
    for (let k = 0; k < F.length; k++) for (const i of F[k] || []) { if (Math.floor(D[i] * 2) < k) continue; const x = i % nx, z = i / nx | 0;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + a, Z = z + b, j = X + Z * nx; if (X < 0 || Z < 0 || X >= nx || Z >= nz || !g[j] || (a && b && !(g[x + a + z * nx] && g[x + Z * nx]))) continue; const d = D[i] + (a && b ? 1.414 : 1) * (1 + (cout ? cout(j) : 0)); if (d < D[j]) { D[j] = d; de[j] = i; (F[Math.floor(d * 2)] ||= []).push(j); } } }
    return { D, de };
  }
  chemin(a, b, cout) { const i = this.proche(a.x, a.z), j = this.proche(b.x, b.z), { D, de } = this.depuis(i, cout); if (D[j] === Infinity) return []; const r = []; for (let k = j; k !== i && k >= 0; k = de[k]) r.push(this.point(k)); r.reverse(); if (this.g[this.case(b.x, b.z)]) { r.pop(); r.push({ x: b.x, z: b.z }); } return r; }
}
// le point le plus lointain du chemin qu'on peut viser tout droit
export function viser(gr, q, ch) { while (ch.length > 1) { const b = ch[1], d = Math.hypot(b.x - q.x, b.z - q.z), n = Math.ceil(d / .2); let ok = true; for (let i = 1; i < n && ok; i++) ok = !!gr.g[gr.case(q.x + (b.x - q.x) * i / n, q.z + (b.z - q.z) * i / n)]; if (!ok) break; ch.shift(); } return ch[0]; }

/* ── Fabrication d'une nuit : on recommence tant qu'elle n'est pas faisable ── */
export function nuit(n, graine = Math.random() * 1e9 | 0) { for (let k = 0; k < 400; k++) { const m = essai(n, hasard(graine + k * 7919), k); if (m) return Object.assign(m, { n, graine, essais: k + 1 }); } throw new Error('nuit impossible'); }

function essai(n, h, tentative) {
  const R = reglages(n), [C, Q] = R.plan, L = C * LP, P = Q * PP, rnd = (a, b) => a + h() * (b - a), pris = l => l[h() * l.length | 0], melange = l => { l = [...l]; for (let i = l.length; i > 1;) { const j = h() * i-- | 0;[l[i], l[j]] = [l[j], l[i]]; } return l; };
  const m = { L, P, C, Q, R, pieces: [], murs: [], portes: [], meubles: [], tapis: [], lattes: [], jouets: [], cartons: [], biscuits: [], robots: [], perroquets: [] };
  // des pièces toutes différentes ; au moins un parquet pour que ça grince
  let types = melange(Object.keys(PIECES)).slice(0, C * Q); if (!types.some(t => PIECES[t].son === 'parquet')) types[0] = pris(['salon', 'chambre', 'musique']);
  for (let r = 0; r < Q; r++) for (let c = 0; c < C; c++) m.pieces.push({ c, r, type: types[c + r * C], x: (c + .5) * LP, z: (r + .5) * PP, l: LP, p: PP, ...PIECES[types[c + r * C]], ton: h() * 3 | 0 });
  const piece = (c, r) => m.pieces[c + r * C];
  // portes : toutes les pièces communiquent, et souvent en boucle pour pouvoir s'échapper
  const paires = []; for (const a of m.pieces) { if (a.c < C - 1) paires.push([a, piece(a.c + 1, a.r)]); if (a.r < Q - 1) paires.push([a, piece(a.c, a.r + 1)]); }
  const groupe = new Map(m.pieces.map((p, i) => [p, i])); for (const [a, b] of melange(paires)) { const ga = groupe.get(a), gb = groupe.get(b); if (ga === gb && h() > .75) continue; for (const [p, g] of groupe) if (g === gb) groupe.set(p, ga); const v = a.r === b.r; m.portes.push(v ? { x: b.c * LP, z: a.z + rnd(-1.4, 1.6), v, l: MUR, p: 2.3, a, b } : { x: a.x + rnd(-2.4, 2.4), z: b.r * PP, v, l: 2.3, p: MUR, a, b }); }
  // murs, coupés par les portes
  const mur = (v, k, a, b, ext) => { const D = m.portes.filter(d => d.v === v && Math.abs((v ? d.x : d.z) - k) < .1 && (v ? d.z : d.x) > a && (v ? d.z : d.x) < b).map(d => v ? d.z : d.x).sort((x, y) => x - y); let s = a; for (const e of [...D.map(d => [d - 1.15, d + 1.15]), [b, b]]) { if (e[0] - s > .05) m.murs.push(v ? { x: k, z: (s + e[0]) / 2, l: MUR, p: e[0] - s, v, ext } : { x: (s + e[0]) / 2, z: k, l: e[0] - s, p: MUR, v, ext }); s = e[1]; } };
  for (let c = 0; c <= C; c++) mur(true, c * LP, 0, P, c === 0 || c === C); for (let r = 0; r <= Q; r++) mur(false, r * PP, 0, L, r === 0 ? 'nord' : r === Q ? 'sud' : false);
  const seuils = m.portes.map(d => d.v ? { x: d.x, z: d.z, l: 3.4, p: 2.3 } : { x: d.x, z: d.z, l: 2.3, p: 3.4 }), reserve = [...seuils];
  // le panier du chat, dans un coin du bas
  const dep = piece(h() < .5 ? 0 : C - 1, Q - 1), cote = dep.c === 0 && C > 1 ? -1 : 1; m.panier = { x: dep.x + cote * 3.5, z: dep.z + 2.4, l: 1.4, p: 1.4 }; reserve.push({ ...m.panier, l: 2.4, p: 2.4 });
  // le chien, loin du panier et des portes
  const autres = m.pieces.filter(p => p !== dep), pc = pris(autres); for (let k = 0; k < 40; k++) { const q = { x: pc.x + rnd(-2.6, 2.6), z: pc.z + rnd(-1, 2), l: 2, p: 1.7 }; if (m.portes.every(d => dist(d, q) > 3.1)) { m.chien = { ...q, piece: pc, a: (q.x > pc.x ? -1 : 1) * rnd(.3, 1) }; break; } } if (!m.chien) return; reserve.push({ ...m.chien, l: 2.8, p: 2.5 });
  // meubles
  const placer = (p, [type, l, pr, haut], mur) => {
    for (let k = 0; k < 14; k++) {
      const v = mur === 'O' || mur === 'E', q = { type, l: v ? pr : l, p: v ? l : pr, rot: mur === 'O' ? PI / 2 : mur === 'E' ? -PI / 2 : 0, h: p.r > 0 && mur !== 'c' ? Math.min(haut, 1.2) : haut, piece: p, w: l, d: pr }, bx = LP / 2 - MUR / 2, bz = PP / 2 - MUR / 2;
      if (mur === 'N') { q.x = p.x + rnd(-1, 1) * (bx - l / 2 - .05); q.z = p.z - bz + pr / 2 + .02; } else if (v) { q.x = p.x + (mur === 'O' ? -1 : 1) * (bx - pr / 2 - .02); q.z = p.z + rnd(-.8, .9) * (bz - l / 2); } else if (mur === 'coin') { q.x = p.x + (h() < .5 ? -1 : 1) * (bx - l / 2 - .08); q.z = p.z + (haut > 1.4 || h() < .6 ? -1 : 1) * (bz - pr / 2 - .08); } else { q.x = p.x + rnd(-1.6, 1.6); q.z = p.z + rnd(-1, 1); }
      if (reserve.some(o => croise(o, q)) || m.meubles.some(o => croise(o, q, 1.05) && !(mur === 'N' && o.rot === 0 && Math.abs(o.z - o.p / 2 - q.z + q.p / 2) < .1 && !croise(o, q, .02) && !(Math.abs(o.x - q.x) - (o.l + q.l) / 2 > .12)))) continue;
      m.meubles.push(q); return q;
    }
  };
  for (const p of m.pieces) { for (const f of melange(p.nord)) placer(p, f, 'N'); const c = melange(['O', 'E']); melange(p.cote).forEach((f, i) => placer(p, f, c[i])); for (const f of p.coin) placer(p, f, 'coin'); if (p !== dep) for (const f of p.centre) if (h() < .8) placer(p, f, 'c'); }
  // perroquets : dans un angle du haut, ils surveillent toute la pièce
  for (const p of melange(autres.filter(p => p !== pc).length ? autres.filter(p => p !== pc) : autres).slice(0, R.perroquets)) for (let k = 0; k < 40; k++) { const s = h() < .5 ? -1 : 1, q = { x: p.x + s * rnd(1.5, 3.9), z: p.z - rnd(1, 2.4), l: .7, p: .7 }; if (reserve.some(o => croise(o, q)) || m.meubles.some(o => croise(o, q, .95))) continue; const a = Math.atan2(p.x - q.x, p.z + 1.6 - q.z); m.perroquets.push({ ...q, a, bal: rnd(.75, 1), piece: p, phase: rnd(0, 6) }); break; }
  m.solides = [...m.murs, ...m.meubles, ...m.perroquets]; m.opaques = [...m.murs, ...m.meubles.filter(f => f.h > .6)];
  // tapis : le chat y marche sans bruit
  for (const p of m.pieces) if (p.tapis) { const f = m.meubles.find(q => q.piece === p && ['tablebasse', 'cubes'].includes(q.type)), t = p.tapis; const q = { forme: t, x: f?.x ?? p.x + rnd(-1.2, 1.2), z: (f?.z ?? p.z) + (f ? 0 : rnd(-.3, .9)), l: t === 'raye' ? 4.6 : t === 'ovale' ? 3 : 4.4, p: t === 'raye' ? 2.8 : t === 'ovale' ? 1.9 : 4.4, piece: p }; q.x = borne(q.x, p.x - 4.7 + q.l / 2, p.x + 4.7 - q.l / 2); q.z = borne(q.z, p.z - 3.7 + q.p / 2, p.z + 3.7 - q.p / 2); m.tapis.push(q); }
  // un carton pour se cacher dans chaque pièce, sauf celle du départ
  const libre = (q, marge) => !m.solides.some(o => croise(o, q, marge)) && !reserve.some(o => croise(o, q)) && !m.cartons.some(o => croise(o, q, 1.2));
  for (const p of m.pieces) if (p !== dep || C * Q < 3) for (let k = 0; k < 40; k++) { const q = { x: p.x + rnd(-3.8, 3.8), z: p.z + rnd(-2.4, 3), l: 1, p: 1, a: rnd(-.4, .4) }; if (libre(q, .95)) { m.cartons.push(q); reserve.push({ ...q, l: 1.5, p: 1.5 }); break; } }
  if (m.cartons.length < autres.length) return;
  /* ── Faisable : en évitant largement le chien, on atteint tout sans toucher un carton ── */
  m.grille = new Grille(L, P, m.solides); m.ronde = new Grille(L, P, [...m.solides, ...m.cartons]);
  const sur = i => { const q = m.ronde.point(i); return dist(q, m.chien) < 2.1 ? Infinity : 0; }, { D } = m.ronde.depuis(m.ronde.proche(m.panier.x, m.panier.z), sur), acces = i => D[i] < Infinity;
  if (m.portes.some(d => !acces(m.ronde.proche(d.x, d.z)))) return;
  let tot = 0, ok = 0; for (let i = 0; i < D.length; i++) if (m.ronde.g[i] && dist(m.ronde.point(i), m.chien) >= 2.1) { tot++; if (acces(i)) ok++; } if (ok / tot < .96) return;
  const bon = []; for (let i = 0; i < D.length; i++) if (acces(i)) { const q = m.ronde.point(i); if (!reserve.some(o => dans(o, q.x, q.z)) && dist(q, m.chien) > 2.9 && dist(q, m.panier) > 3) bon.push({ ...q, d: D[i] }); }
  // biscuits : bien répartis, plutôt loin du panier
  const ordre = [...melange(autres), ...(C * Q < 3 ? [dep] : []), ...melange(autres), ...melange(m.pieces), ...melange(m.pieces)]; for (let k = 0; k < R.biscuits; k++) { const p = ordre[k % ordre.length], L2 = bon.filter(q => dans(p, q.x, q.z, -.7) && m.biscuits.every(b => dist(b, q) > 2.2)); if (!L2.length) return; let best, s = -1; for (let i = 0; i < 7; i++) { const q = pris(L2), v = Math.min(5, ...m.biscuits.map(b => dist(b, q))) + q.d * .04 + rnd(0, 1.5); if (v > s) { s = v; best = q; } } m.biscuits.push({ x: best.x, z: best.z }); }
  // lattes qui grincent : en travers des portes et près des biscuits, sur le parquet seulement
  const latte = q => { if (m.solides.some(o => croise(o, q, -.02)) || m.lattes.some(o => croise(o, q, .5)) || croise(q, m.panier, .3) || m.cartons.some(o => croise(o, q, .1)) || m.biscuits.some(b => dans(q, b.x, b.z, .35)) || croise(q, m.chien, .2)) return; m.lattes.push(q); return q; };
  const bois = m.pieces.filter(p => p.son === 'parquet'), seuilsBois = melange(m.portes.flatMap(d => [d.a, d.b].filter(p => p.son === 'parquet').map(p => ({ d, p }))));
  for (let k = 0, i = 0; k < 60 && i < R.lattes; k++) { if (k < seuilsBois.length && h() < .75) { const { d, p } = seuilsBois[k], s = d.v ? Math.sign(p.x - d.x) : Math.sign(p.z - d.z); if (latte(d.v ? { x: d.x + s * .85, z: d.z, l: 1, p: 2.24, v: true } : { x: d.x, z: d.z + s * .85, l: 2.24, p: 1, v: false })) i++; } else { const p = pris(bois), b = pris(m.biscuits), pres = dans(p, b.x, b.z) && h() < .7, v = h() < .5, q = { x: pres ? b.x + rnd(-1.8, 1.8) : p.x + rnd(-3.6, 3.6), z: pres ? b.z + rnd(-1.8, 1.8) : p.z + rnd(-2.8, 2.8), l: v ? 1 : 2.24, p: v ? 2.24 : 1, v }; if (dans(p, q.x, q.z, -1.2) && !m.tapis.some(t => croise(t, q)) && latte(q)) i++; } }
  // jouets et vaisselle : près des biscuits et des passages, jamais dans un goulet
  for (let k = 0, i = 0; k < 120 && i < R.jouets; k++) { const b = pris(m.biscuits), a = rnd(0, 6.28), r = rnd(1, 1.7), q = h() < .6 ? { x: b.x + Math.cos(a) * r, z: b.z + Math.sin(a) * r } : { ...pris(bon) }, p = m.pieces.find(o => dans(o, q.x, q.z)); if (!p) continue; const c = { ...q, l: .5, p: .5 }; if (!m.grille.g[m.grille.case(q.x, q.z)] || m.solides.some(o => croise(o, c, .45)) || m.lattes.some(o => croise(o, c, .15)) || m.jouets.some(o => dist(o, q) < 1.4) || m.biscuits.some(o => dist(o, q) < .8) || seuils.some(o => croise(o, c)) || m.cartons.some(o => croise(o, c, .4)) || dist(q, m.chien) < 2.2 || dist(q, m.panier) < 2) continue; m.jouets.push({ x: q.x, z: q.z, type: pris(p.jouets), a: rnd(0, 6) }); i++; }
  // rondes des robots : un tour de pièce, puis de deux pièces à la fois quand la nuit avance
  const pr = melange(autres), tours = R.robots; for (let k = 0; k < tours; k++) { const p = pr[k % pr.length], v = n > 4 && k === 0 ? m.portes.map(d => d.a === p ? d.b : d.b === p ? d.a : null).find(q => q && q !== dep) : null, pts = []; for (const [u, sens] of [[p, 1], ...(v ? [[v, 1]] : [])]) for (const [sx, sz] of k % 2 ? [[1, 1], [1, -1], [-1, -1], [-1, 1]] : [[-1, 1], [-1, -1], [1, -1], [1, 1]]) { const L3 = []; for (let i = 0; i < D.length; i++) if (acces(i)) { const q = m.ronde.point(i); if (dans(u, q.x, q.z, -.8) && (q.x - u.x) * sx > .8 && (q.z - u.z) * sz > .5 && dist(q, m.chien) > 1.7 && dist(q, m.panier) > 2.6) L3.push(q); } if (L3.length) pts.push(pris(L3)); } if (pts.length < 3) return; m.robots.push({ pts, x: pts[0].x, z: pts[0].z }); }
  // une veilleuse par pièce, contre un mur
  m.veilleuses = m.pieces.map(p => { for (let k = 0; k < 60; k++) { const s = h() < .5 ? -1 : 1, q = { x: p.x + s * rnd(1, 4.55), z: p.z - 3.6, l: .4, p: .4, piece: p }; if (k > 20) { q.x = p.x + s * 4.6; q.z = p.z + rnd(-3, 3.4); } if (!m.meubles.some(o => croise(o, q, .1)) && !seuils.some(o => croise(o, q)) && !m.cartons.some(o => croise(o, q))) return q; } return { x: p.x, z: p.z - 3.6, l: .4, p: .4, piece: p }; });
  return m;
}
export const solSous = (m, x, z) => { for (const t of m.tapis) { const a = (x - t.x) / (t.l / 2), b = (z - t.z) / (t.p / 2); if (t.forme === 'raye' ? Math.abs(a) < 1 && Math.abs(b) < 1 : a * a + b * b < 1) return 'tapis'; } return m.pieces[borne(Math.floor(x / LP), 0, m.C - 1) + m.C * borne(Math.floor(z / PP), 0, m.Q - 1)].son; };
