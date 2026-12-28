// Les fruits (géants, pour une chenille) et les obstacles du potager.
import { THREE, PI, C, U, rnd, pick, toile, piece, souder, galet, tour, boule, tube, feuille, mat, verni, maille, vent } from './formes.js';

const VERT = '#3f9a3c', TIGE = '#7a5a34';
const memo = {}; const une = (k, f) => memo[k] ||= f();
const vc = () => une('vc', () => verni({ vertexColors: true, side: 2 })), doux = () => une('doux', () => mat({ vertexColors: true, side: 2, roughness: .85 }));
const queue = (y, h = .22) => piece(tube([[0, y, 0], [.02, y + h * .6, 0], [.09, y + h, .02]], .028), TIGE);
const feuillage = (y, n = 1, L = .34, a0 = .4) => Array.from({ length: n }, (_, i) => piece(feuille(L, L * .55, .3), VERT, { p: [0, y, 0], r: [-.25, a0 + i * 2 * PI / n, 0] }));
export const COUL = { fraise: '#f4364c', cerises: '#d3123e', pomme: '#e8403a', poire: '#b9d23e', framboise: '#ec3f86', peche: '#ff9a5e', pasteque: '#ff4f64', citron: '#ffe22e', myrtille: '#4a63e0', etoile: '#ffb917' };

const MODELES = {
  fraise() {
    const g = tour([[0, -.46], [.16, -.38], [.36, -.06], [.43, .18], [.32, .36], [0, .38]], 32), l = [piece(g, '#ff4a55', { bas: '#d9142f' })];
    for (let k = 0; k < 6; k++) for (let i = 0; i < 11; i++) { const y = -.3 + k * .105, r = [.225, .29, .345, .395, .43, .43][k], a = (i + k * .5) / 11 * 2 * PI; if (k < 1 && i % 2) continue; l.push(piece(boule(.022, 6, 5), '#ffe08a', { p: [Math.sin(a) * r, y, Math.cos(a) * r], s: [1, 1.5, 1] })); }
    l.push(...feuillage(.36, 7, .36), queue(.36, .2)); return souder(l);
  },
  cerises() { const l = []; for (const [x, z, y] of [[-.24, .04, -.16], [.24, -.04, -.22]]) { l.push(piece(tour([[0, -.26], [.2, -.2], [.29, .02], [.2, .22], [.05, .2], [0, .17]]), '#e01a45', { p: [x, y, z], bas: '#a80a30' }), piece(tube([[x, y + .18, z], [x * .8, y + .5, z], [0, .56, 0]], .022), '#6f9a3a')); } l.push(...feuillage(.54, 2, .42, 1.2)); return souder(l); },
  pomme() { return souder([piece(tour([[0, -.32], [.14, -.4], [.36, -.26], [.45, .04], [.34, .32], [.13, .35], [0, .24]], 32), '#ff5a3c', { bas: '#d41f36' }), queue(.24, .28), ...feuillage(.4, 1, .36, .9)]); },
  poire() { return souder([piece(tour([[0, -.42], [.22, -.4], [.41, -.16], [.33, .12], [.19, .34], [.13, .5], [0, .54]], 32), '#d8e25a', { bas: '#93bd35' }), queue(.5, .2), ...feuillage(.55, 1, .32, .9)]); },
  framboise() { const l = []; for (let k = 0; k < 6; k++) { const y = -.36 + k * .13, r = [.08, .23, .32, .36, .34, .24][k], n = [1, 7, 10, 11, 10, 7][k]; for (let i = 0; i < n; i++) { const a = (i + k * .5) / n * 2 * PI; l.push(piece(boule(.108, 9, 7), k > 3 ? '#ff6aa4' : '#e8367c', { p: [Math.sin(a) * r, y, Math.cos(a) * r], bas: '#b81458' })); } } l.push(piece(boule(.3), '#b81458'), ...feuillage(.38, 6, .28), queue(.36, .16)); return souder(l); },
  peche() { const g = boule(.43, 36, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 - .13 * Math.exp(-((x / .07) ** 2)) * (z > 0 ? 1 : 0) - .22 * Math.exp(-((x * x + z * z) / .012)) * (y > 0 ? 1 : 0); p.setXYZ(i, x * f, y * f, z * f); } g.computeVertexNormals(); return souder([piece(g, '#ff7f6a', { bas: '#ffc069' }), queue(.3, .2), ...feuillage(.38, 2, .38, .9)]); },
  pasteque() { // une belle tranche, dressée
    const arc = (r, h) => { const s = new THREE.Shape(); s.absarc(0, 0, r, PI, 2 * PI); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 28 }); }, l = [piece(arc(.58, .2), '#2f8f45', { p: [0, .24, -.1] }), piece(arc(.52, .22), '#e9f7c4', { p: [0, .25, -.11] }), piece(arc(.47, .25), '#ff5468', { p: [0, .265, -.125] })];
    for (const s of [-1, 1]) for (const [x, y] of [[-.26, .1], [0, .06], [.26, .1], [-.13, -.05], [.13, -.05]]) l.push(piece(boule(.034, 7, 6), '#3a1a22', { p: [x, y, s * .15], s: [.8, 1.4, .4] })); return souder(l);
  },
  citron() { return souder([piece(tour([[0, -.5], [.07, -.45], [.22, -.34], [.36, 0], [.22, .34], [.07, .44], [0, .47]], 32).rotateZ(-.9), '#fff04a', { bas: '#ffd21c' }), ...feuillage(.24, 2, .36, .5).map(g => g.translate(.36, .04, 0))]); },
  myrtille() { const l = [piece(boule(.42, 32, 22), '#6d86ff', { s: [1, .92, 1], bas: '#2b3cae' })]; for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; l.push(piece(new THREE.ConeGeometry(.085, .2, 5), '#2a3692', { p: [Math.sin(a) * .15, .42, Math.cos(a) * .15], r: [Math.cos(a) * .5, 0, -Math.sin(a) * .5] })); } l.push(piece(new THREE.CylinderGeometry(.13, .13, .03, 16), '#1c2468', { p: [0, .37, 0] })); return souder(l); },
  etoile() { const s = new THREE.Shape(), N = 10; for (let i = 0; i < N; i++) { const a = i / N * 2 * PI + PI / 2, r = i % 2 ? .27 : .52; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .06, bevelThickness: .13, bevelSegments: 5 }).translate(0, 0, -.05); return souder([piece(g, '#ffd53d', { bas: '#ffa012' })]); },
};
const anneau = une.bind(null, 'anneau', () => new THREE.RingGeometry(.5, .6, 40, 1, PI / 2, 2 * PI).rotateX(-PI / 2));
export function creerFruit(k, special) {
  const g = new THREE.Group(), geo = une('f:' + k, () => MODELES[k]()), m = k === 'etoile' ? une('or', () => verni({ vertexColors: true, metalness: .35, roughness: .25, emissive: C('#ff9a00'), emissiveIntensity: .35 })) : vc(), f = maille(geo, m); f.position.y = .5; g.add(f); g.fruit = f;
  if (special) { const c = une('c:' + k, () => new THREE.MeshBasicMaterial({ color: { citron: '#fff7a8', myrtille: '#cfe0ff', etoile: '#ffffff' }[k], transparent: true, opacity: .95, side: 2, depthWrite: false })); const a = g.anneau = new THREE.Mesh(anneau().clone(), c); a.position.y = .07; g.add(a); }
  return g;
}
export const jeterFruit = g => g.anneau?.geometry.dispose();

/* ── Obstacles : quatre silhouettes bien différentes des fruits ── */
const OBS = {
  champignon() {
    const l = [piece(tour([[0, 0], [.22, 0], [.17, .2], [.14, .5], [0, .52]], 20), '#fff4e2', { bas: '#e4c9a8' }), piece(tour([[0, .42], [.3, .42], [.5, .44], [.47, .62], [.26, .84], [0, .9]], 28), '#8f63d8', { bas: '#6b3fb8' }), piece(tour([[0, .43], [.28, .43], [.47, .435]], 24), '#ffe6d0')];
    for (const [a, r, y, s] of [[0, 0, .89, .1], [.5, .3, .78, .075], [1.9, .33, .75, .085], [3.2, .3, .78, .07], [4.5, .34, .74, .085], [5.5, .24, .83, .05], [1.2, .43, .62, .05], [2.6, .44, .6, .055], [5.1, .44, .6, .05]]) l.push(piece(boule(s, 10, 7), '#fff8ea', { p: [Math.sin(a) * r, y, Math.cos(a) * r], s: [1, .5, 1] })); return souder(l);
  },
  caillou() { const l = []; for (const [x, z, r, c, y] of [[-.1, 0, .4, '#8f9cc4', .85], [.24, .2, .22, '#b7c0de', .8], [.2, -.24, .2, '#7584b0', .95]]) { const g = galet(6, (a, b, d) => 1 + .09 * Math.sin(a * 3 + r * 9) + .08 * Math.sin(b * 4 + d * 3)); l.push(piece(g, c, { p: [x, r * y * .7, z], s: [r, r * y, r], bas: '#56628c' })); } for (let i = 0; i < 9; i++) l.push(piece(boule(rnd(.05, .1), 8, 6), pick(['#6fae4a', '#86c257']), { p: [rnd(-.3, .05), .5 + rnd(-.03, .04), rnd(-.16, .16)], s: [1, .45, 1] })); return souder(l); },
  pot() {
    const l = [piece(tour([[0, 0], [.25, 0], [.29, .06], [.37, .42], [.36, .44], [0, .4]], 28), '#e8764a', { bas: '#b84e30' }), piece(tour([[.34, .4], [.43, .41], [.44, .5], [.42, .54], [.34, .53], [.32, .46]], 28), '#f28a5c'), piece(new THREE.CylinderGeometry(.35, .35, .03, 20), '#5a3a30', { p: [0, .47, 0] })];
    for (let i = 0; i < 5; i++) { const a = i * 1.26, r = i ? .2 : 0, x = Math.sin(a) * r, z = Math.cos(a) * r, y = i ? .7 : .84, c = ['#ffffff', '#6fb4ff', '#ffffff', '#6fb4ff', '#6fb4ff'][i]; l.push(piece(tube([[x * .6, .46, z * .6], [x, y, z]], .02, 4, 5), '#3f8f3c')); for (let j = 0; j < 6; j++) { const b = j / 6 * 2 * PI; l.push(piece(boule(.065, 8, 6), c, { p: [x + Math.sin(b) * .085, y, z + Math.cos(b) * .085], s: [1, .45, 1] })); } l.push(piece(boule(.05, 8, 6), '#ffb52e', { p: [x, y + .025, z] }), piece(feuille(.26, .14, .3), '#56a83f', { p: [x * .6, .5, z * .6], r: [-.4, a + .7, 0] })); } return souder(l);
  },
  souche() { const l = [piece(tour([[.52, 0], [.42, .1], [.38, .3], [.39, .5], [.36, .53]], 18), '#a8714a', { bas: '#75492e' }), piece(new THREE.CylinderGeometry(.37, .37, .02, 24), '#f0c990', { p: [0, .52, 0] })]; for (const r of [.1, .19, .28]) l.push(piece(new THREE.TorusGeometry(r, .012, 5, 28), '#c08850', { p: [0, .532, 0], r: [PI / 2, 0, 0] })); for (let i = 0; i < 5; i++) { const a = i * 1.3 + .3; l.push(piece(boule(.13, 8, 6), '#8a5a3a', { p: [Math.sin(a) * .43, .05, Math.cos(a) * .43], s: [1, .8, 1] })); } l.push(piece(tour([[0, 0], [.03, 0], [.025, .12], [0, .13]], 8), '#fff4e2', { p: [.42, .2, .2] }), piece(boule(.08, 12, 8), '#ff7f7f', { p: [.42, .33, .2], s: [1, .6, 1] }), ...feuillage(.3, 1, .3, 1).map(g => g.translate(-.34, .05, .16))); return souder(l); },
};
export function creerObstacle(k) { const m = maille(une('o:' + k, () => OBS[k]()), doux()); const g = new THREE.Group(); g.add(m); const t = maille(une('motte', () => { const l = []; for (let i = 0; i < 14; i++) { const a = i * 2.4, r = .1 + .03 * i; l.push(piece(boule(rnd(.09, .15), 7, 5), pick(['#7a4d36', '#8f5e42', '#694029']), { p: [Math.sin(a) * r, .03, Math.cos(a) * r], s: [1, .7, 1] })); } return souder(l); }), doux()); g.add(t); g.obj = m; g.motte = t; m.rotation.y = rnd(-.5, .5); return g; }
export function creerNectar() { const g = new THREE.Group(), l = une('nectar', () => { const p = []; for (let i = 0; i < 6; i++) p.push(piece(feuille(.4, .3, .25), '#ffffff', { r: [-.35, i / 6 * 2 * PI, 0] })); return souder(p); }), m = new THREE.Mesh(l, mat({ side: 2, color: pick(['#ff7ab8', '#ff9a5c', '#9a7cff', '#5cc8ff', '#ffffff']), emissive: '#ffffff', emissiveIntensity: .12 })), c = new THREE.Mesh(une('coeur', () => boule(.13)), une('coeurM', () => new THREE.MeshStandardMaterial({ color: '#ffd23e', emissive: '#ffae00', emissiveIntensity: .7 }))); m.castShadow = true; c.position.y = .06; g.add(m, c); return g; }
