// Les feuillages des jeux, pour le moteur Rust : au lieu de deux triangles par feuille, une place, une taille et une couleur ; la carte graphique tourne chacune vers l'œil et la prend dans la planche du moteur (modeles/decor/feuille.rs).
import * as THREE from 'three';
import { enRust } from './peintre.js';
const PAR = 28;
/** note une carte dans `F` (la classe Feuilles d'un jeu). O : sa place ; d : sa normale ; dessin : rang dans la planche ; t : demi-taille ; sorte : 0 face à l'œil, 1 plantée droite, 2 à plat */
export function noter(F, O, d, col, dessin, t, souple, sorte = 0) {
  let c = F.cartes; if (!c) { c = F.cartes = { n: 0, b: new ArrayBuffer(PAR * 512) }; c.F = new Float32Array(c.b); c.U = new Uint8Array(c.b); c.I = new Int8Array(c.b); }
  if ((c.n + 1) * PAR > c.b.byteLength) { const b = new ArrayBuffer(c.b.byteLength * 2); new Uint8Array(b).set(c.U); c.b = b; c.F = new Float32Array(b); c.U = new Uint8Array(b); c.I = new Int8Array(b); }
  const o = c.n++ * PAR, f = o / 4, r = v => Math.sqrt(Math.max(0, Math.min(2, v)) / 2) * 255 + .5; c.F[f] = O.position.x; c.F[f + 1] = O.position.y; c.F[f + 2] = O.position.z; c.F[f + 3] = t; c.I[o + 16] = d.x * 127; c.I[o + 17] = d.y * 127; c.I[o + 18] = d.z * 127; c.I[o + 19] = Math.min(1, (Array.isArray(souple) ? souple[1] : souple) * 2.8) * 127; c.U[o + 20] = r(col.r); c.U[o + 21] = r(col.g); c.U[o + 22] = r(col.b); c.U[o + 24] = dessin; c.U[o + 25] = Math.random() * 256; c.U[o + 26] = sorte;
}
/** l'objet qui dessine toutes les cartes de `F` */
export function cartesDe(F, r0 = [0, 1, 0, 0]) { const g = new THREE.BufferGeometry(), c = F.cartes; g.userData.cartes = new Uint8Array(c.b, 0, c.n * PAR); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); const B = g.boundingBox = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < c.n; i++) B.expandByPoint(v.fromArray(c.F, i * 7)); const m = new THREE.Mesh(g, enRust(new THREE.MeshStandardMaterial({ side: 2 }), 'plante', { r0 })); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; }
