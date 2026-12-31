// Les quatre mondes de « Splatch » : le sol, puis la place de chaque objet (angle en degrés, distance au centre).
// Ajouter un monde : une entrée dans MONDES, et son air du même rang dans musique.js.
import { THREE, PI, V, alleger, Element, deforme, boule, plaque, formeEtoile, fut, lisse } from './formes.js';
import * as O from './objets.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const { sin, cos, hypot, exp, min, max, abs } = Math, RAD = PI / 180, R0 = 8.6;

// île ronde et épaisse : h(x, z) donne le relief
function ile(h, bord = (a) => 1 + .02 * sin(a * 3 + 1) + .008 * sin(a * 7)) {
  const NA = 144, L = []; for (let i = 0; i <= 44; i++) L.push([i / 44, 0]); for (let i = 1; i <= 7; i++) { const a = i / 7 * PI / 2; L.push([1 + sin(a) * .035, -(1 - cos(a)) * .3]); } L.push([1.035, -.7], [1.02, -1.0], [.97, -1.2]); for (const [r, y] of [[.86, -1.6], [.66, -2.15], [.46, -2.75], [.27, -3.2], [.12, -3.5], [.001, -3.6]]) L.push([r, y]);
  const p = [], ix = []; for (const [r, y] of L) for (let j = 0; j < NA; j++) { const a = j / NA * PI * 2, q = r * R0 * (1 + (bord(a) - 1) * r), x = sin(a) * q, z = cos(a) * q, d = y < -1.3 ? .22 * sin(a * 5 + y * 3) + .16 * sin(a * 11 - y * 4) : 0; p.push(x * (1 + d * .3), y + d + (y > -.5 ? h(x, z) * (r > .9 ? max(0, (1.035 - r) / .135) : 1) : 0), z * (1 + d * .3)); }
  for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < NA; j++) { const a = i * NA + j, b = i * NA + (j + 1) % NA; if (i) ix.push(a, a + NA, b); ix.push(b, a + NA, b + NA); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return lisse(g);
}
const bosse = (x, z, a, b, r, h) => h * exp(-((x - a) ** 2 + (z - b) ** 2) / r / r);
const uni = (...l) => mergeGeometries(l.map(g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; }));
// ce qui pousse là où la peinture tombe par terre
const petiteFleur = () => { const l = [fut(.03, .025, .3, .005, 6)]; for (let i = 0; i < 5; i++) { const b = boule(.1, 1, .45, 1, 8); b.translate(cos(i * 1.257) * .1, .32, sin(i * 1.257) * .1); l.push(b); } return uni(...l); };
const petiteEtoile = () => { const g = plaque(formeEtoile(5, .24, .11), .03, .04, 4); g.rotateX(-PI / 2); g.translate(0, .06, 0); return uni(g); };
const petitCoeur = () => { const l = [fut(.025, .02, .36, .005, 6)], b = plaque(formeEtoile(5, .17, .08), .03, .03, 4); b.translate(0, .48, 0); l.push(b); return uni(...l); };
const petitCristal = () => { const l = []; for (const [x, z, h, a] of [[0, 0, .4, 0], [.1, .03, .26, -.4], [-.09, .05, .3, .4]]) { const g = new THREE.ConeGeometry(.07, h, 5); g.translate(0, h / 2, 0); g.rotateZ(a); g.translate(x, 0, z); l.push(g); } return uni(...l); };

export const MONDES = [
  { nom: 'village', ciel: ['#38b6ff', '#c4f3ff', '#fff4c9'], pousse: petiteFleur,
    sol: (x, z) => bosse(x, z, -5.5, -4.5, 3.4, .9) + bosse(x, z, 5.4, -4.2, 3, .6) + bosse(x, z, 5.2, 4.4, 2.6, .35) + bosse(x, z, -5, 4, 2.4, .3) - bosse(x, z, 0, 0, 3, .05), monter(m) {
      m.ile();
      m.p(O.fontaine, 0, 0, 1);
      m.p(O.moulin, -138, 5.6, 1.08); m.p(O.maison, -42, 4.7, 1.1, 0, 0); m.p(O.maison, -88, 5.5, 1, .1, 1); m.p(O.maison, 62, 5.0, 1.05, 0, 2); m.p(O.clocher, 172, 4.9, .95);
      m.p(O.arbre, 22, 4.2, .95, 0, 0); m.p(O.arbre, 112, 6.0, 1.1, 0, 0); m.p(O.arbre, 138, 5.4, 1.05, 0, 1); m.p(O.arbre, -112, 6.6, .9, 0, 1); m.p(O.arbre, 88, 6.7, .9, 0, 2); m.p(O.arbre, -168, 7.1, .8, 0, 2); m.p(O.arbre, -65, 7.1, .8, 0, 0);
      m.p(O.fleur, -14, 6.6, 1, 0, 0); m.p(O.fleur, 8, 7.4, 1, 0, 1); m.p(O.fleur, 48, 7.3, .95, 0, 2); m.p(O.fleur, 152, 7.3, 1.05, 0, 0); m.p(O.fleur, -98, 7.6, 1, 0, 1); m.p(O.fleur, 122, 7.7, .9, 0, 2);
      m.p(O.mouton, 26, 6.4, .95, -.5); m.p(O.mouton, 100, 7.5, .8, .6); m.p(O.escargot, -32, 7.3, 1, -1.1); m.p(O.champignon, 70, 7.4, .95); m.p(O.champignon, -150, 7.5, 1.1); m.p(O.champignon, -4, 4.6, .8);
      m.p(O.oiseau, -42, 4.55, .95, .4, 0, 2.95); m.p(O.oiseau, 62, 4.9, .95, -.5, 0, 2.6); m.p(O.nuage, -20, 3.2, .95, 0, 0, 6.6); m.p(O.nuage, 118, 3.6, .9, 0, 0, 6.8); } },
  { nom: 'mer', ciel: ['#0f8fe8', '#7fe6f2', '#ffe3c2'], pousse: petiteEtoile,
    eau: (x, z) => .13 * sin(x * 1.5 + z * .6) + .1 * sin(z * 1.8 - x * .7) + .05 * sin(x * 3.1 - z * 2.2), sable: (x, z) => 1.0 * (1 - hypot(x / 4.7, z / 4.2) ** 2.4) + .05 * sin(x * 3 + sin(z * 2)),
    sol(x, z) { return max(this.eau(x, z), this.sable(x, z)); }, monter(m) {
      m.ile(m.d.eau, () => 1); m.sable();
      m.p(O.palmier, -20, 1.5, 1.1, 1.8, 1); m.p(O.palmier, 160, 2.4, 1, 0, 0); m.p(O.palmier, 100, 2.6, .95, .5, 2); m.p(O.parasol, 48, 2.5, 1); m.p(O.chateau, -78, 2.3, .85); m.p(O.crabe, 12, 3.0, .85); m.p(O.ballon, -42, 3.1, .85); m.p(O.tortue, -145, 2.9, .85); m.p(O.coquillage, 78, 3.7, .85); m.p(O.etoile, -14, 4.3, .75); m.p(O.etoile, 135, 3.8, .75);
      m.p(O.phare, 152, 6.7, 1); m.p(O.baleine, 38, 6.4, 1, .9); m.p(O.baleine, -122, 6.9, .7, -1.2); m.p(O.voilier, -28, 6.8, 1.05, 1.3); m.p(O.voilier, 96, 7.0, .95, -1.2); m.p(O.voilier, -165, 6.6, .85, 1); m.p(O.poisson, 4, 7.0, .9, 1.4); m.p(O.poisson, 68, 7.5, .8, -1.5); m.p(O.poisson, -62, 6.9, .95, -1.3); m.p(O.poisson, 124, 7.0, .85, 1.5); m.p(O.poisson, -96, 6.4, .8, 1.6);
      m.p(O.nuage, 25, 3.4, .9, 0, 0, 6.6); m.p(O.nuage, -130, 3.6, .95, 0, 0, 6.2); m.p(O.oiseau, 152, 6.7, .9, 0, 0, 5.75); } },
  { nom: 'fete', ciel: ['#ff5fa8', '#ffb98a', '#fff0b8'], pousse: petitCoeur,
    sol: (x, z) => bosse(x, z, 0, 0, 3.2, .7) + bosse(x, z, -5.6, -4, 2.8, .4) + bosse(x, z, 6, 1, 2.4, .25), monter(m) {
      m.ile();
      m.p(O.manege, 0, 0, 1.05); m.p(O.roue, 180, 5.4, 1.1); m.p(O.chapiteau, -78, 5.5, 1.05); m.p(O.chapiteau, 128, 6.2, .8); m.p(O.montgolfiere, 66, 5.3, 1.05); m.p(O.elephant, -28, 5.4, 1, .3); m.p(O.train, 24, 6.0, .95, 1.2); m.p(O.tambour, 48, 7.1, .8); m.p(O.cadeau, 2, 7.2, .85); m.p(O.cadeau, 104, 6.6, .85); m.p(O.cadeau, -142, 7.2, .7);
      m.p(O.glace, -52, 6.9, .8); m.p(O.glace, 152, 7.3, .7); m.p(O.grappe, 88, 7.4, .85); m.p(O.grappe, -120, 6.2, .95); m.p(O.grappe, -8, 4.4, .75); m.p(O.sucette, -14, 7.3, .9); m.p(O.sucette, -40, 7.7, .75); m.p(O.sucette, 36, 7.8, .8); m.p(O.sucette, -98, 7.6, 1); m.p(O.sucette, 168, 7.7, .9); m.p(O.sucette, 72, 7.7, .8);
      m.p(O.elephant, -160, 7.0, .6, .5); m.p(O.nuage, -50, 3.2, .85, 0, 0, 7.0); } },
  { nom: 'planete', ciel: ['#2a1d8f', '#7c4df0', '#ff9ad0'], pousse: petitCristal, rond: 4.5, vise: 1.5, loin: 1.1, plonge: .2,
    monter(m) {
      m.boule(4.5);
      m.q(O.fusee, 0, 88, .95); m.q(O.volcan, 32, 38, .85); m.q(O.antenne, -52, 42, .9); m.q(O.bulles, 100, 44, .95); m.q(O.bulles, -150, 34, .9); m.q(O.volcan, 178, 42, .8); m.q(O.antenne, 140, 14, .75);
      m.q(O.martien, -10, 46, .95, 0); m.q(O.martien, 68, 34, .85, 1); m.q(O.martien, -102, 42, .95, 1); m.q(O.martien, 138, 46, .85, 0); m.q(O.champignon, -34, 10, .95); m.q(O.champignon, 8, 2, .9); m.q(O.champignon, 94, 6, .95); m.q(O.champignon, -170, 4, .95); m.q(O.cristal, 36, 2, .85); m.q(O.cristal, -72, 4, .9); m.q(O.cristal, -126, 0, .9); m.q(O.cristal, 0, -28, .8);
      m.p(O.soucoupe, 48, 6.6, .9, 0, 0, 3.6); m.p(O.saturne, -58, 6.6, .95, 0, 0, 3.7); m.p(O.lune, 170, 6.4, .95, 0, 0, 3.4); m.p(O.astre, -20, 7.0, .8, 0, 0, 2.2); m.p(O.astre, 18, 6.4, .7, 0, 0, 4.9); m.p(O.astre, 92, 7.1, .8, 0, 0, 1.6); m.p(O.astre, -112, 6.9, .8, 0, 0, 2.6); m.p(O.astre, 134, 6.8, .75, 0, 0, 4.2); m.p(O.astre, -160, 7.2, .7, 0, 0, -.6); } },
];

// Construit un monde dans la scène : liste d'éléments prêts à peindre.
export function construire(i, P, S, leger) {
  alleger(leger ? .78 : 1); const d = MONDES[i], G = new THREE.Group(), els = []; S.add(G);
  const fini = e => { e.finir(P, G); els.push(e); return e; };
  const m = { d,
    ile(h = d.sol, bord) { const e = new Element('sol'); e.sol = true; e.seuil = .34; e.finesse = .82; e.f(ile(h, bord)); return fini(e); },
    sable() { const e = new Element('sable'); e.sol = true; e.seuil = .4; const p = [], ix = [], N = 90, K = 30; for (let r = 0; r <= K; r++) for (let j = 0; j < N; j++) { const a = j / N * PI * 2, x = sin(a) * 4.85 * r / K, z = cos(a) * 4.35 * r / K; p.push(x, r === K ? -.35 : d.sable(x, z), z); } for (let r = 0; r < K; r++) for (let j = 0; j < N; j++) { const a = r * N + j, b = r * N + (j + 1) % N; if (r) ix.push(a, a + N, b); ix.push(b, a + N, b + N); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); e.f(lisse(g)); return fini(e); },
    boule(r) { const e = new Element('sol'); e.sol = true; e.seuil = .34; e.finesse = .85; const t = [V(.3, .5, .9), V(-.8, .1, .5), V(.9, -.2, .2), V(-.3, .75, -.6), V(.5, .3, -.8), V(-.6, -.4, .7), V(.1, -.3, 1), V(-.9, .2, -.4), V(.85, .3, -.5)].map((v, k) => [v.normalize(), .16 + (k % 3) * .05]); const q = V(); e.f(deforme(boule(r, 1, 1, 1, 128), v => { q.copy(v).normalize(); let h = 0; for (const [c, w] of t) { const a = Math.acos(min(1, max(-1, q.dot(c)))) / w; if (a < 1.5) h += a < 1 ? -.16 * (1 - a * a) + .07 * a ** 6 : .07 * max(0, 1 - (a - 1) * 2) ** 2; } v.multiplyScalar(1 + (h + .02 * sin(q.x * 6) * sin(q.y * 7 + 1) * sin(q.z * 5)) / r * 1.6); })); return fini(e); },
    // sur le sol : angle, distance, échelle, rotation, variante, hauteur (pour ce qui vole)
    p(f, a, r, s = 1, ry = 0, v = 0, y = null) { const e = new Element(f.name); e.variante = v; f(e, v); const x = sin(a * RAD) * r, z = cos(a * RAD) * r; e.g.position.set(x, y ?? d.sol(x, z) - .05, z); e.g.rotation.y = a * RAD + ry; e.g.scale.setScalar(s); return fini(e); },
    // sur la planète : longitude, latitude
    q(f, lon, lat, s = 1, v = 0) { const e = new Element(f.name); e.variante = v; f(e, v); const b = lat * RAD, n = V(sin(lon * RAD) * cos(b), sin(b), cos(lon * RAD) * cos(b)), av = V(0, 1, 0).addScaledVector(n, -n.y); e.g.position.copy(n).multiplyScalar(d.rond - .1); if (av.lengthSq() < .01) av.set(0, 0, 1); av.normalize().negate(); const x = new THREE.Vector3().crossVectors(n, av).normalize(); av.crossVectors(x, n); e.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, n, av)); e.g.scale.setScalar(s); return fini(e); },
  };
  d.monter(m); S.updateMatrixWorld(true);
  const meshes = els.flatMap(e => e.meshes); P.preparer(S, meshes, 11.5, V(0, .8, 0)); const b = new THREE.Box3(), sp = new THREE.Sphere();
  for (const e of els) { b.makeEmpty(); for (const q of e.meshes) b.expandByObject(q); b.getBoundingSphere(sp); e.centre = sp.center.clone(); e.rayon = sp.radius; e.angle = Math.atan2(e.centre.x, e.centre.z); }
  return { d, G, els, meshes, sol: els[0], detruire() { S.remove(G); for (const e of els) { e.mat.dispose(); for (const q of e.meshes) q.geometry.dispose(); for (const { m } of e.details) { m.geometry.dispose(); m.material.dispose(); } } } };
}
