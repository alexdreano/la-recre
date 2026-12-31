// Ce qu'on croise en chemin : tables, tabourets et bacs fleuris (dessinés par séries), haies, flaques, chariot, lampions, comptoir. Mêmes mesures que dans salle.js.
import { THREE, PI, C, F, rnd, borne, tire, unir, boule, tour, tube, rouleau, pave, tore, nappe, maille, greffe, LISERE, BOIS, MAT, VERNIS, ACIER, Feuilles, eclat, lueur } from './formes.js';
import { TONS, matieres, buisson, sapin } from './flore.js';
import { GLACE, CREME } from './plats.js';

const vis = (g, m, G, ombre) => { const q = maille(g, m, ombre); G.add(q); return q; };
// nappe : le tissu tombe en plis, avec une bordure
const drap = (c, c2, damier) => { const p = 14, R = .64, H = .76; return [F(nappe((u, v) => { const a = u * 2 * PI, k = Math.max(0, (v - .5) * 2), r = v < .5 ? R * v * 2 : R + .055 * k + .05 * k * Math.sin(a * p) + .02 * k * Math.sin(a * 5 + 1); return [Math.cos(a) * r, v < .5 ? H : H - .36 * k ** .9 - .025 * k * Math.sin(a * 4), -Math.sin(a) * r]; }, 72, 8), c, [0, 0, 0], { fn: (q, x, y, z) => { const r = Math.hypot(x, z); if (y < H - .28 || (y > H - .01 && r > .5 && r < .55)) q.set(c2); else if (damier && y > H - .01 && (Math.floor(x * 7 + 50) + Math.floor(z * 7 + 50)) % 2) q.lerp(C(c2), .3); } })]; };
const DRAPS = [[['#fff6ea', '#ff7f8f'], ['#ffd9b8', '#ff7f5e'], ['#fff6ea', '#7fb8a0'], ['#ffc4cf', '#e8506e']], [['#f3f0ff', '#5a6fe0'], ['#ffd9a8', '#ff8a5c'], ['#e4ecff', '#e8557a'], ['#c9d4ff', '#4a55b8']], [['#ff6f6a', '#fff6ea'], ['#fff6ea', '#e2404f'], ['#d8ecff', '#4a8fd0'], ['#ffe0b0', '#e2574a']]];
const fleurette = (x, y, z, s, c) => [...Array.from({ length: 5 }, (_, i) => F(boule(.05 * s, 8), c, [x + Math.cos(i * 1.257) * .048 * s, y, z + Math.sin(i * 1.257) * .048 * s], { s: [1, .5, 1] })), F(boule(.028 * s, 8), '#ffd45e', [x, y + .018 * s, z])];
const assiette = (x, z, r = .16) => F(tour([[.01, 0], [r, 0], [r * 1.18, .02], [.01, .012]], 16), '#fffaf2', [x, .765, z]);
const METS = [ // ce que mangent les convives : tarte, spaghettis, glace, salade de fruits
  (x, z) => [F(rouleau(.1, .09, .05, 18), '#e2a250', [x, .8, z]), F(boule(.085, 10), '#ff7a5a', [x, .825, z], { s: [1, .35, 1] })],
  (x, z) => [F(boule(.1, 8), '#ffd98a', [x, .79, z], { s: [1, .55, 1] }), F(boule(.055, 7), '#e8483a', [x, .84, z], { s: [1, .7, 1] })],
  (x, z) => [F(tour([[.04, 0], [.02, .06], [.08, .13], [.07, .13]], 14), '#dff2ff', [x, .775, z]), F(boule(.06, 8), '#ffb3cc', [x - .03, .93, z]), F(boule(.06, 8), '#fff3dc', [x + .035, .93, z + .02]), F(boule(.05, 8), '#b98a5e', [x, .985, z])],
  (x, z) => [F(boule(.05, 7), '#ff8a3c', [x - .05, .81, z]), F(boule(.05, 7), '#7ccb52', [x + .05, .81, z + .03]), F(boule(.045, 7), '#ee2f46', [x + .01, .81, z - .06]), F(boule(.04, 7), '#a06be0', [x, .85, z])],
];
const CENTRE = [ // au milieu de la nappe : bouquet, bougie, carafe
  () => [F(tour([[.05, 0], [.075, .05], [.045, .13], [.055, .16]], 16), '#5fb0d8', [0, .765, 0]), ...[0, 1, 2, 3].flatMap(i => { const a = i * 1.6, x = Math.cos(a) * .07, z = Math.sin(a) * .07; return [F(tube([[0, .88, 0], [x, 1.04, z]], .007, 3, 4), '#4a9a4a'), ...fleurette(x, 1.05 + i * .015, z, 1.15, ['#ff8fb1', '#ffffff', '#b99cff', '#ff9a6a'][i])]; })],
  () => [F(tour([[.09, 0], [.1, .03], [.03, .04], [.03, .07]], 16), '#d9a04a', [0, .765, 0]), F(rouleau(.026, .03, .17, 12), '#fff4e0', [0, .915, 0])],
  () => [F(tour([[.07, 0], [.085, .06], [.04, .17], [.05, .22], [.04, .22]], 16), '#ff9f8a', [0, .765, 0]), F(rouleau(.035, .03, .09, 12), '#dff2ff', [.13, .81, .05]), F(rouleau(.035, .03, .09, 12), '#dff2ff', [-.1, .81, -.1])],
];
let flam; const flamme = () => flam ||= new THREE.MeshBasicMaterial({ color: C('#ffc46a').multiplyScalar(2.2) });

function haie(G, L, o) { // bac de bois et feuillage taillé ; sur le bateau, une toile rayée ; en hiver, du givre
  const w = o.w;
  if (L === 1) {
    const n = Math.max(3, Math.round(w / .24)), l = []; for (let i = 0; i < n; i++) { const x0 = -w / 2 + i * w / n, d = w / n; l.push(F(nappe((u, v) => [x0 + u * d, .2 + v * 1.14, .05 * Math.sin((x0 + u * d + w / 2) / w * PI * Math.max(1, Math.round(w / 1.1))) * Math.sin(v * PI)], 5, 5), i % 2 ? '#fff4e4' : '#ff6f61')); } vis(unir(l), MAT, G); const b = [], np = Math.max(2, Math.round(w / 1.3) + 1);
    for (let i = 0; i < np; i++) { const x = -w / 2 + .06 + i * (w - .12) / (np - 1); b.push(F(rouleau(.045, .055, 1.44, 14), '#f7e3c4', [x, .72, 0]), F(boule(.075, 14), '#ffcf7a', [x, 1.47, 0]), F(rouleau(.13, .16, .06, 18), '#c9854a', [x, .03, 0])); } b.push(F(rouleau(.03, .03, w - .1, 10), '#c9854a', [0, 1.36, 0], { r: [0, 0, PI / 2] }), F(rouleau(.03, .03, w - .1, 10), '#c9854a', [0, .2, 0], { r: [0, 0, PI / 2] })); vis(unir(b), VERNIS, G); return;
  }
  const b = [F(pave(w, .4, .4, .05), L ? '#b5673e' : '#c98652', [0, .22, 0])]; for (let x = -w / 2 + .1; x < w / 2; x += .3) b.push(F(pave(.05, .42, .43, .015), L ? '#8a4a30' : '#a4663c', [x, .22, 0])); b.push(F(pave(w + .06, .07, .47, .03), L ? '#d08250' : '#e8ab70', [0, .43, 0])); vis(unir(b), BOIS, G);
  const f = new Feuilles(), V = [], n = Math.ceil(w / .3); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * w / n; for (const y of [.66, .98, 1.24]) V.push([x, y, 0, .235]); } f.boules(V, (L ? 330 : 230) * w, L ? .3 : .25, TONS[L ? 'sapin' : 'haie'], L ? 3 : 0, .015);
  if (L) f.boules(V.filter(v => v[1] > 1.2).map(v => [v[0], v[1] + .1, 0, .2]), 90 * w, .24, TONS.givre, 0, .01); else f.boules(V.map(v => [v[0] + .1, v[1] + .03, .06, .23]), 26 * w, .24, TONS[tire(['rose', 'blanc', 'corail'])], 1, .015);
  const m = maille(f.fini(), matieres().feuille); G.add(m); vis(F(pave(w - .08, .98, .26, .1), L ? '#27736a' : '#2b7d45', [0, .93, 0]), matieres().solide, G); if (L) vis(F(pave(w, .1, .36, .05), '#f6fbff', [0, 1.46, 0]), CREME, G);
}
let mFl; const eauSol = L => (mFl ||= [0, 1, 2].map(k => new THREE.MeshPhysicalMaterial({ color: ['#5cbcff', '#6f8cff', '#cdeeff'][k], roughness: k === 2 ? .12 : .03, metalness: 0, transparent: true, opacity: [.62, .58, .78][k], envMapIntensity: 1.7, clearcoat: 1, depthWrite: false })))[L];
function flaque(G, L, o) {
  const f = 5 + Math.random() * 6, bord = (k, a) => o.r * k * (1 + .06 * Math.sin(a * 3 + f) + .05 * Math.sin(a * 5 + f * 2)), s = new THREE.Shape(); for (let i = 0; i <= 64; i++) { const a = i / 64 * 2 * PI, r = bord(1, a); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const m = maille(new THREE.ShapeGeometry(s).rotateX(-PI / 2), eauSol(L), false); m.position.y = .014; m.renderOrder = 1; const g = nappe((u, v) => { const a = u * 2 * PI, r = bord(.965 + v * .05, a); return [Math.cos(a) * r, .018, -Math.sin(a) * r]; }, 64, 1), l = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .6, side: 2, depthWrite: false })); l.renderOrder = 2; G.add(m, l);
  for (const [x, z, w] of [[-.35, -.3, .5], [.3, .35, .3]]) { const q = new THREE.Mesh(nappe((u, v) => { const a = -.7 + u * 1.4, r = .42 + v * .05 * Math.sin(u * PI); return [Math.sin(a) * r * w * 1.6, .02, -Math.cos(a) * r * w]; }, 16, 1), l.material); q.position.set(x * o.r, 0, z * o.r); q.renderOrder = 2; G.add(q); }
}
function chariot(G, L, o) {
  G.rail = maille(unir([-1, 1].map(s => F(pave(o.l * 2 + 1.1, .02, .05, .01), '#ffcf86', [0, .012, s * .3]))), ACIER, false); const l = [], b = []; for (const y of [.3, .86]) b.push(F(pave(1, .07, .78, .05), '#c47a48', [0, y, 0])); vis(unir(b), BOIS, G);
  for (const x of [-.45, .45]) for (const z of [-.33, .33]) l.push(F(rouleau(.026, .026, .98, 12), '#ffd28a', [x, .58, z]), F(boule(.045, 12), '#ffe2ae', [x, 1.08, z])); for (const z of [-.33, .33]) l.push(F(rouleau(.018, .018, .9, 10), '#ffd28a', [0, 1.02, z], { r: [0, 0, PI / 2] })); vis(unir(l), ACIER, G);
  G.roues = [-.4, .4].flatMap(x => [-.32, .32].map(z => { const r = vis(unir([F(tore(.1, .028, 22, 8), '#4a3040'), ...[0, 1, 2].map(i => F(rouleau(.01, .01, .2, 6), '#ffd28a', [0, 0, 0], { r: [0, 0, i * PI / 3] }))]), VERNIS, G); r.position.set(x, .13, z); return r; }));
  const d = []; for (const [x, z, c, c2] of [[-.28, .1, '#ff9fc0', '#fff6ee'], [.02, -.12, '#8a5236', '#fff0dc'], [.3, .1, '#b99cf0', '#fff6ee']]) d.push(F(tour([[.01, 0], [.13, 0], [.15, .02], [.01, .015]], 24), '#fff7ea', [x, .9, z]), F(rouleau(.1, .085, .1, 24), c, [x, .965, z]), F(boule(.095, 18), c2, [x, 1.03, z], { s: [1, .7, 1] }), F(boule(.032, 12), '#ee2f46', [x, 1.11, z])); for (const x of [-.26, .06, .33]) d.push(F(boule(.11, 16), '#ffd9a0', [x, .4, 0], { s: [1, .6, 1] }), F(boule(.06, 12), '#ff8f6a', [x, .47, 0])); vis(unir(d), CREME, G);
}
const PAPIER = [['#ff8a5c', '#ff5a24'], ['#ffd27a', '#ff9d1f'], ['#ff9fc4', '#ff4f86'], ['#a8e0c0', '#38b48a']];
let mLa; function lampions(G, L, o) {
  mLa ||= PAPIER.map(([c, e]) => greffe(new THREE.MeshStandardMaterial({ color: c, roughness: .8, emissive: e, emissiveIntensity: 1 }), { sortie: 'outgoingLight*=.86+.22*smoothstep(-.2,.6,sin(vM.y*95.)); ' })); const W = o.w / 2, H = 3.15, creux = x => H - .35 * (1 - (x / W) ** 2);
  const m = [-1, 1].flatMap(s => [F(rouleau(.06, .09, 3.3, 14), L === 1 ? '#f7e3c4' : '#a4663c', [s * W, 1.65, 0]), F(boule(.11, 14), '#ffcf7a', [s * W, 3.34, 0])]); m.push(F(tube(Array.from({ length: 13 }, (_, i) => { const x = -W + i * W / 6; return [x, creux(x), 0]; }), .013, 40, 5), '#5a3a44')); vis(unir(m), VERNIS, G); G.l = [];
  for (let i = 0; i < 9; i++) { const x = (i / 8 - .5) * 2 * (W - .5), p = new THREE.Group(); p.position.set(x, creux(x), 0); const c = i % 4, l = new THREE.Mesh(tour([[.06, .2], [.17, .165], [.245, .06], [.245, -.05], [.17, -.155], [.06, -.19]].reverse(), 28), mLa[c]); l.position.y = -.3; const f = maille(unir([F(rouleau(.07, .07, .035, 16), '#6b3f34', [0, -.095, 0]), F(rouleau(.065, .065, .03, 16), '#6b3f34', [0, -.5, 0]), F(rouleau(.008, .008, .1, 5), '#5a3a44', [0, -.05, 0]), F(new THREE.ConeGeometry(.03, .13, 8), PAPIER[c][1], [0, -.58, 0])]), VERNIS, false); const h = eclat(PAPIER[c][1], 1.25, L === 1 ? .5 : .26); h.position.y = -.3; p.add(l, f, h); G.l.push(p); G.add(p); }
}
function comptoir(G, L, o) {
  const w = o.w, d = o.d, b = [F(pave(w, .98, d, .06), ['#c77f4c', '#8f5636', '#b5683f'][L], [0, .5, 0])]; for (let i = 0; i < 5; i++) b.push(F(pave(.36, .66, .04, .03), ['#e2a064', '#b5764a', '#d58a52'][L], [-w / 2 + .23 + i * .435, .52, d / 2 + .005])); for (let i = 0; i < 3; i++) b.push(F(pave(.04, .66, .38, .03), ['#e2a064', '#b5764a', '#d58a52'][L], [w / 2 + .005, .52, -d / 2 + .28 + i * .47])); vis(unir(b), BOIS, G);
  vis(unir([F(pave(w + .18, .1, d + .18, .05), ['#fff1e2', '#e8ecff', '#fff6ee'][L], [0, 1.03, 0], { fn: (q, x, y, z) => q.offsetHSL(0, 0, -.05 * Math.max(0, Math.sin(x * 5 + Math.sin(z * 6) * 1.6 + z * 3)) ** 6) }), ...[0, 1, 2, 3, 4].map(i => F(tour([[.01, 0], [.17, 0], [.2, .02], [.01, .014]], 28), i % 2 ? '#fffaf2' : '#ffd0d8', [-.72, 1.085 + i * .024, -.35])), F(boule(.12, 16), '#e2a250', [-.75, 1.17, .3], { s: [1.5, .8, .9] }), F(boule(.12, 16), '#eab766', [-.55, 1.16, .42], { s: [1.4, .75, .9], r: [0, .6, 0] })]), GLACE, G);
  const cl = [F(tour([[.26, 0], [.265, .03], [.25, .12], [.18, .22], [.07, .265], [0, .27]], 40), '#fff0dc', [.1, 1.09, -.1]), F(boule(.045, 14), '#ffd28a', [.1, 1.4, -.1]), F(tour([[.09, 0], [.085, .03], [.05, .07], [0, .08]], 24), '#ffd28a', [.72, 1.09, .42]), F(boule(.018, 10), '#fff0dc', [.72, 1.18, .42])]; vis(unir(cl), ACIER, G);
  const t = [], n = 9, c = [['#ff7a6a', '#fff6ea'], ['#4f6fe8', '#fff6ea'], ['#e2404f', '#fff6ea']][L]; for (let i = 0; i < n; i++) { const x0 = -w / 2 - .1 + i * (w + .2) / n, e = (w + .2) / n; t.push(F(nappe((u, v) => [x0 + u * e, 2.95 - .5 * v ** 1.5 + .02 * Math.sin(u * PI), -d / 2 - .1 + v * (d + .35)], 4, 6), c[i % 2]), F(nappe((u, v) => [x0 + u * e, 2.45 - v * (.1 + .1 * Math.sin(u * PI)), d / 2 + .25], 6, 1), c[i % 2])); } vis(unir(t), MAT, G);
  vis(unir([-1, 1].flatMap(s => [F(rouleau(.045, .045, 2.9, 12), '#ffd9a0', [s * (w / 2), 1.45, -d / 2]), F(rouleau(.035, .035, 1.4, 12), '#ffd9a0', [s * (w / 2), 1.75, d / 2 + .12])])), VERNIS, G); const h = eclat('#ffb45c', 2.6, L === 1 ? .5 : .22); h.position.set(0, 2.1, .1); G.add(h);
}
const FAIRE = { haie, flaque, chariot, lampions, comptoir, petit: (G, L, o) => { const c = [['#ff5a5a', '#fff6ea'], ['#4f8fe8', '#ffd45e'], ['#ff8fc0', '#fff6ea']][o.balle.c]; G.balle = vis(F(boule(.2, 22), c[0], [0, 0, 0], { fn: (q, x, y, z) => { if (Math.sin(Math.atan2(z, x) * 3) > 0) q.set(c[1]); } }), VERNIS, G); } };
// Les obstacles servent plusieurs fois : une fois dépassés, ils sont rangés, puis reposés plus loin. Rien n'est refait en cours de partie.
export function creerReserve(S) {
  const libres = new Map(), cle = o => [o.k, o.L ?? '', o.k === 'haie' ? o.w.toFixed(1) : '', o.k === 'flaque' ? o.v : '', o.balle?.c ?? ''].join();
  const D = { prendre(o) { if (!FAIRE[o.k]) return null; const c = cle(o); let g = libres.get(c)?.pop(); if (!g) { g = new THREE.Group(); FAIRE[o.k](g, o.L ?? 0, o.k === 'flaque' ? { ...o, r: 1 } : o); g.cle = c; S.add(g); if (g.rail) S.add(g.rail); } g.position.set(o.x, 0, o.z); g.rotation.set(0, 0, 0); g.scale.setScalar(1); if (o.k === 'flaque') g.scale.set(o.r, 1, o.r); g.bal = 0; g.visible = true; if (g.rail) { g.rail.visible = true; g.rail.position.z = o.z; } return g; },
    rendre(g) { g.visible = false; if (g.rail) g.rail.visible = false; if (!libres.has(g.cle)) libres.set(g.cle, []); libres.get(g.cle).push(g); } }; return D;
}

/* ── Tables, tabourets, bacs : une seule fois en mémoire, posés par dizaines ── */
function bac(L, v, leger) { // entre les tables, contre le muret : massif fleuri, plantes de pont, petit sapin
  const G = [], b = [], f = [], Fe = new Feuilles(), q = leger ? .5 : 1, W = 1.05, D = 1.55, bois = ['#c98652', '#f4efff', '#b5673e'][L];
  b.push(F(pave(W, .42, D, .05), bois, [0, .23, 0]), F(pave(W + .08, .07, D + .08, .03), ['#e8ab70', '#c9854a', '#d08250'][L], [0, .45, 0])); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.push(F(pave(.04, .36, .3, .012), ['#b5744a', '#dcd6f4', '#9a5636'][L], [s * (W / 2 + .005), .23, -D / 2 + .23 + i * .365]));
  if (L === 2) { f.push(F(pave(W - .06, .12, D - .06, .05), '#f6fbff', [0, .5, 0])); const l = []; if (v < 2) sapin(l, Fe, 0, .42, v ? .2 : 0, v ? .36 : .42, .55 * q); else { buisson(l, Fe, .05, .5, .32, .36, 'sapin', 3, 120 * q); buisson(l, Fe, -.05, .5, -.36, .33, 'givre', 3, 110 * q); } b.push(...l); for (const [x, z, c] of [[.3, .55, '#e2404f'], [-.28, -.52, '#ffb84f']]) f.push(F(boule(.1, 14), c, [x, .6, z])); }
  else { const T = L ? [['nuit', 'rose'], ['frais', 'blanc'], ['nuit', 'corail']][v] : [['haie', 'rose'], ['frais', 'blanc'], ['haie', 'corail']][v], l = []; buisson(l, Fe, 0, .5, .35, .38, T[0], 0, 95 * q); buisson(l, Fe, .02, .52, -.34, .36, T[1], 1, 120 * q); buisson(l, Fe, .12, .5, .02, .3, L ? 'lilas' : ['or', 'lilas', 'rose'][v], 1, 80 * q); b.push(...l); }
  return { bois: unir(b), feuille: Fe.fini(), plus: f.length ? unir(f) : null };
}
export function creerMobilier(S, leger) {
  const MAX = 40, O = new THREE.Object3D(), M = new Map(), serie = (g, m, ombre = true) => { const q = new THREE.InstancedMesh(g, m, MAX); q.count = 0; q.frustumCulled = false; q.castShadow = ombre; q.receiveShadow = true; S.add(q); return q; }, deux = (g, m) => [serie(g, m, true), serie(g, m, false)]; // de près, avec son ombre ; de loin, sans
  const moitie = g => { const q = g.clone(), a = g.index.array, l = []; for (let i = 0; i < a.length; i += 12) l.push(...a.slice(i, i + 6)); q.setIndex(l); return q; };
  const flammes = serie(boule(.026, 8), flamme(), false), PT = 96, pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PT * 3), 3).setUsage(THREE.DynamicDrawUsage)); const pts = new THREE.Points(pg, new THREE.PointsMaterial({ map: lueur(), color: '#ff9a3c', size: 1.1, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending, fog: true })); pts.frustumCulled = false; S.add(pts);
  const pied = serie(new THREE.CircleGeometry(.95, 24).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: lueur(), color: '#2a0f2a', transparent: true, opacity: .42, depthWrite: false }), false); pied.receiveShadow = false; pied.renderOrder = 1; // ombre douce sous les tables, même au loin
  const D = {
    monter(L) { for (let v = 0; v < 4; v++) { const c = CENTRE[v % 3](), P = [[.36, 0], [0, .37], [0, -.37]].flatMap(([x, z], i) => [assiette(x, z), ...METS[(v + i) % 4](x, z)]); // le convive du fond est du côté des x positifs
        M.set('t' + L + v, [deux(unir([...drap(...DRAPS[L][v], L !== 1), F(rouleau(.06, .06, .6, 12), '#6b4038', [0, .3, 0]), F(tour([[.02, .12], [.1, .08], [.32, .03], [.34, 0]], 24), '#6b4038')]), MAT), deux(unir([...c, ...P]), GLACE)]); }
      M.set('s' + L, [deux(unir([F(rouleau(.3, .27, .6, 22), ['#ff8f7a', '#5a6fe0', '#d8504f'][L], [0, .3, 0]), F(tore(.295, .035, 24, 7), '#ffd9a0', [0, .59, 0], { r: [PI / 2, 0, 0] })]), MAT)]);
      for (let v = 0; v < 3; v++) { const b = bac(L, v, leger); M.set('b' + L + v, [deux(b.bois, L === 1 ? VERNIS : BOIS), [serie(b.feuille, matieres().feuille, false), serie(moitie(b.feuille), matieres().feuille, false)], ...(b.plus ? [deux(b.plus, CREME)] : [])]); } },
    poser(G) { // refait seulement quand la liste change
      const n = new Map(), met = (c, x, z, ry, s = 1) => { const l = M.get(c); if (!l) return; const e = z < G.z - 24 ? 1 : 0, w = c + '/' + e, i = n.get(w) || 0; if (i >= MAX) return; O.position.set(x, 0, z); O.rotation.set(0, ry, 0); O.scale.setScalar(s); O.updateMatrix(); for (const m of l) m[e].setMatrixAt(i, O.matrix); n.set(w, i + 1); }; let f = 0, p = 0; const a = pg.attributes.position;
      for (const t of G.tables) { met('t' + t.L + t.v, t.x, t.z, t.x < -2.5 ? PI : 0); if (p < MAX) { O.position.set(t.x, .012, t.z); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); O.updateMatrix(); pied.setMatrixAt(p++, O.matrix); } if (t.v === 1 && f < MAX) { O.position.set(t.x, 1.03, t.z); O.scale.set(1, 1.9, 1); O.updateMatrix(); flammes.setMatrixAt(f, O.matrix); a.setXYZ(f++, t.x, 1.05, t.z); } for (const g of t.gens) met('s' + t.L, g.leve ? t.x : g.x, g.leve ? t.z + Math.sign((g.z0 ??= g.z) - t.z) * .84 : g.z, 0); }
      for (const o of G.obst) if (o.k === 'bac') met('b' + o.L + o.v, o.x, o.z, o.x < 0 ? PI : 0);
      for (const [c, l] of M) for (const p of l) p.forEach((m, e) => { m.count = n.get(c + '/' + e) || 0; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }); flammes.count = f; flammes.instanceMatrix.needsUpdate = true; pied.count = p; pied.instanceMatrix.needsUpdate = true; pg.setDrawRange(0, f); a.needsUpdate = true;
    },
    nuit(k) { pts.material.opacity = .25 + .35 * k; pts.material.size = .8 + .6 * k; }, noms: () => ({ lots: Object.fromEntries(M), flammes, pts, pied }) }; return D;
}

// la bulle où le client rêve de son plat
let mB; export function bulle() { mB ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,v; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; v=-m.xyz; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec3 n,v; void main(){ float f=1.-max(dot(normalize(n),normalize(v)),0.); gl_FragColor=vec4(vec3(1.05),.1+.8*pow(f,2.4)); }' }); const g = new THREE.Group(), s = new THREE.Mesh(boule(.46, 32), mB), a = new THREE.Mesh(boule(.09, 14), mB), b = new THREE.Mesh(boule(.05, 12), mB); a.position.set(-.1, -.56, 0); b.position.set(-.04, -.72, 0); g.add(s, a, b); return g; }

// « Attention, je me lève ! » : le point d'exclamation au-dessus de celui qui va bouger
export function creerAlertes(S) {
  const g = unir([F(tour([[0, 0], [.05, .02], [.1, .3], [.085, .36], [0, .38]], 18), '#ff5a4a', [0, .16, 0]), F(boule(.065, 14), '#ff5a4a', [0, .06, 0])]), c = unir([F(tour([[0, -.03], [.08, -.02], [.14, .3], [.12, .41], [0, .44]], 18), '#fff6ea', [0, .15, 0]), F(boule(.1, 14), '#fff6ea', [0, .06, 0])]), mc = new THREE.MeshBasicMaterial({ color: '#fff6ea', side: 1 }), mg = new THREE.MeshBasicMaterial({ color: C('#ff5a4a').multiplyScalar(1.25) });
  const L = Array.from({ length: 4 }, () => { const q = new THREE.Group(); q.add(new THREE.Mesh(c, mc), new THREE.Mesh(g, mg)); q.visible = false; S.add(q); return q; });
  return { L, vivre(G, T) { let i = 0; for (const g of G.gens) if (g.annonce && i < 4) { const q = L[i++]; q.visible = true; q.position.set(g.x, 2.2 * Math.max(.75, g.t) + Math.abs(Math.sin(T * 8)) * .16, g.z); q.scale.setScalar(1.25 + .12 * Math.sin(T * 16)); q.rotation.z = Math.sin(T * 14) * .14; } for (; i < 4; i++) L[i].visible = false; } };
}
