// Outils communs aux modèles de « Gloups ».
import { enZones } from '../../commun/rendu/zones.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mergeVertices } from '../../commun/rendu/souder.js';
export { THREE };
export const PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), C = c => new THREE.Color(c), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = l => l[Math.random() * l.length | 0];
export const U = { t: { value: 0 }, nuit: { value: 0 } };
export function toile(w, h, dessin, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; dessin(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
// une géométrie placée et colorée, prête à être soudée à d'autres
export function piece(geo, coul, { p = [0, 0, 0], r = [0, 0, 0], s = 1, bas } = {}) {
  geo = geo.index ? geo.toNonIndexed() : geo; for (const n of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(n)) geo.deleteAttribute(n);
  geo.computeBoundingBox(); const { min, max } = geo.boundingBox, n = geo.attributes.position.count, a = new Float32Array(n * 3), c1 = C(coul), c0 = bas ? C(bas) : c1, c = new THREE.Color();
  for (let i = 0; i < n; i++) { c.lerpColors(c0, c1, (geo.attributes.position.getY(i) - min.y) / (max.y - min.y || 1)); c.toArray(a, i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)); return geo.applyMatrix4(m);
}
export const souder = l => mergeGeometries(l);
export const tour = (pts, n = 28) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(26).map(v => (v.x = Math.max(0, v.x), v)), n);
export const boule = (r = 1, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
export const tube = (pts, r, n = 14, m = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, m);
// feuille ou pétale plat, légèrement creusé, couché vers +z
export function feuille(L = 1, l = .4, creux = .2, N = 4) { const p = [], ix = [], uv = []; for (let i = 0; i <= N; i++) { const u = i / N, w = l * Math.sin(PI * Math.min(1, u ** .8)) ** .8; for (const s of [-1, 0, 1]) { p.push(s * w * .5, (s ? creux * w : 0) - u * u * creux * L * .6, u * L); uv.push(s * .5 + .5, u); } } for (let i = 0; i < N; i++) for (const j of [0, 1]) { const a = i * 3 + j; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }
// boule irrégulière et lisse : f(x, y, z) donne le rayon
export function galet(detail, f) { let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-3); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = f(x, y, z); p.setXYZ(i, x * k, y * k, z * k); } g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.count * 2), 2)); g.computeVertexNormals(); return g; }
export const mat = (o = {}) => new THREE.MeshStandardMaterial({ roughness: .7, ...o });
export const verni = (o = {}) => new THREE.MeshPhysicalMaterial({ roughness: .38, clearcoat: .7, clearcoatRoughness: .22, ...o });
export function maille(g, m, ombre = true) { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = ombre; return q; }
// beaucoup d'exemplaires d'un même modèle : liste de { p, r, s, c }
const O = new THREE.Object3D();
export function semis(geo, m, liste, { ombre = false, recoit = true } = {}) { const q = new THREE.InstancedMesh(geo, m, Math.max(1, liste.length)); q.count = liste.length; liste.forEach((e, i) => { O.position.set(...e.p); O.rotation.set(...(e.r || [0, 0, 0])); Array.isArray(e.s) ? O.scale.set(...e.s) : O.scale.setScalar(e.s ?? 1); O.updateMatrix(); q.setMatrixAt(i, O.matrix); if (e.c) q.setColorAt(i, C(e.c)); }); q.castShadow = ombre; q.receiveShadow = recoit; return enZones(q); }
// le vent : tout ce qui est haut se balance
export function vent(m, force = .1, herbe = false) { m.onBeforeCompile = s => { s.uniforms.uT = U.t; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  #ifdef USE_INSTANCING
  { vec2 q = vec2(instanceMatrix[3][0], instanceMatrix[3][2]); float w = sin(uT * 1.7 + q.x * .55 + q.y * .4) + .5 * sin(uT * 3.1 + q.x * 1.3); transformed.xz += w * ${force.toFixed(3)} * position.y * position.y; }
  #endif`); if (herbe) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); }; return m; }
export const jeter = o => o.traverse(n => { n.geometry?.dispose(); if (n.isInstancedMesh) n.dispose(); for (const m of [n.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } });
