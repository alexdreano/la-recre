// Outils communs au décor et aux karts de « Vroum » : formes peintes, semis, feuillages, textures.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE, mergeGeometries };
export const PI = Math.PI;
export const rnd = (a, b) => a + Math.random() * (b - a), C = c => new THREE.Color(c), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); };
// valeurs lues par tous les shaders
export const U = { uT: { value: 0 }, uAstre: { value: V(.3, .74, .5).normalize() } };
export const BRUIT = `float b1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(b1(i),b1(i+vec2(1,0)),f.x),mix(b1(i+vec2(0,1)),b1(i+1.),f.x),f.y);} float bf(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*bn(p);p=p*2.03+7.1;a*=.5;}return r;}\n`;

// peint une forme par sommets ; fn(couleur, x, y, z) la nuance
export const peint = (g, c, fn) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); const p = g.attributes.position, a = new Float32Array(p.count * 3), q = C(0), b = C(c); for (let i = 0; i < p.count; i++) { q.copy(b); fn?.(q, p.getX(i), p.getY(i), p.getZ(i)); q.toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export const pose = (g, x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? V(s, s, s) : V(...s))); return g; };
export const lathe = (pts, n = 32) => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), n);
export const boule = (r, a = 24, b = 16) => new THREE.SphereGeometry(r, a, b);
export const tube = (pts, r, nu = 20, nr = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), nu, r, nr);
// boîte aux arêtes rondes
export function pave(l, h, p, r = .08, n = 3) { const g = new THREE.BoxGeometry(l, h, p, n * 2, n * 2, n * 2), a = g.attributes.position, m = g.attributes.normal, v = V(), c = V(), B = [l / 2, h / 2, p / 2], cran = (x, b) => { const k = Math.round((x / b + 1) * n) / n - 1, u = Math.abs(k); return Math.sign(k) * (u >= 1 ? b : u < 1e-6 ? 0 : b - r * (1 - u) / (1 - 0) * 1.0); }; for (let i = 0; i < a.count; i++) { v.set(cran(a.getX(i), B[0]), cran(a.getY(i), B[1]), cran(a.getZ(i), B[2])); c.set(borne(v.x, -B[0] + r, B[0] - r), borne(v.y, -B[1] + r, B[1] - r), borne(v.z, -B[2] + r, B[2] - r)); v.sub(c); if (v.lengthSq() > 1e-9) v.normalize(); else v.set(m.getX(i), m.getY(i), m.getZ(i)); m.setXYZ(i, v.x, v.y, v.z); a.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r); } return g; }
// surface définie par une fonction (u, v entre 0 et 1) → [x, y, z]
export function nappe(f, nu = 12, nv = 4) { const p = [], uv = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }
export const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// ajoute des lignes aux shaders d'un matériau ; vM : position dans le monde
export function greffe(m, { varie = '', sommet = '', entete = '', couleur = '', sortie = '' }) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); const tete = `varying vec3 vM; uniform float uT; uniform vec3 uAstre;\n`, v = varie.replace(/attribute[^;]*;/g, '');
    s.vertexShader = tete + varie + BRUIT + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vec4 mo=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n mo=instanceMatrix*mo;\n#endif\n vM=(modelMatrix*mo).xyz;\n${sommet}`);
    s.fragmentShader = tete + v + BRUIT + entete + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + couleur).replace('#include <opaque_fragment>', sortie + '\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => varie + sommet + couleur + sortie + entete; return m;
}
export const mat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, ...o });
export function maille(L, m, ombre = true) { const g = Array.isArray(L) ? mergeGeometries(L.map(g => g.index ? g.toNonIndexed() : g)) : L, o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = ombre; return o; }

// sème des copies d'une forme, rangées par carrés pour n'afficher que ceux qu'on voit
// P : [{ x, y, z, a, s, c, rx, rz }] (angle, taille, teinte)
export function semer(S, g, m, P, { cote = 110, ombre = true, recoit = true } = {}) {
  const O = new THREE.Object3D(), cases = new Map(), q = C(0), l = []; O.rotation.order = 'YXZ';
  for (const p of P) { const k = Math.floor(p.x / cote) + ':' + Math.floor(p.z / cote); if (!cases.has(k)) cases.set(k, []); cases.get(k).push(p); }
  for (const L of cases.values()) { const o = new THREE.InstancedMesh(g, m, L.length); L.forEach((p, i) => { O.position.set(p.x, p.y, p.z); O.rotation.set(p.rx || 0, p.a || 0, p.rz || 0); Array.isArray(p.s) ? O.scale.set(...p.s) : O.scale.setScalar(p.s ?? 1); O.updateMatrix(); o.setMatrixAt(i, O.matrix); if (p.c !== undefined) o.setColorAt(i, q.set(p.c)); }); o.castShadow = ombre; o.receiveShadow = recoit; o.computeBoundingSphere(); S.add(o); l.push(o); }
  return l;
}

/* ── Feuillages : petites cartes découpées, éclairées comme des volumes ── */
// planche de 4 dessins : feuilles rondes, fleurs, brins d'herbe, aiguilles
export const planche = () => toile(1024, 256, g => {
  const f = (x, y, a, l, w, t) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `hsl(0 0% ${t}%)`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -w, l, 0); g.quadraticCurveTo(0, w, -l, 0); g.fill(); g.restore(); };
  for (let i = 0; i < 40; i++) { const a = rnd(0, 7), r = Math.sqrt(Math.random()) * 86; f(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, rnd(0, 7), rnd(24, 34), rnd(20, 28), rnd(80, 100)); }
  for (let i = 0; i < 17; i++) { const a = i * 2.4, r = Math.sqrt(i / 17) * 92, x = 384 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; for (let k = 0; k < 5; k++) { g.save(); g.translate(x, y); g.rotate(a + k * 1.257); g.fillStyle = `hsl(0 0% ${rnd(90, 100)}%)`; g.beginPath(); g.ellipse(14, 0, 14, 10, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#ffd9a0'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  for (let i = 0; i < 26; i++) { const x = 540 + i / 25 * 200, h = rnd(120, 235), p = rnd(-34, 34); g.fillStyle = `hsl(0 0% ${rnd(78, 100)}%)`; g.beginPath(); g.moveTo(x - 9, 256); g.quadraticCurveTo(x - 6 + p * .3, 256 - h * .6, x + p, 256 - h); g.quadraticCurveTo(x + 8 + p * .3, 256 - h * .6, x + 9, 256); g.fill(); }
  for (let i = 0; i < 60; i++) { const a = rnd(0, 7), r = Math.sqrt(Math.random()) * 80; f(896 + Math.cos(a) * r, 128 + Math.sin(a) * r, rnd(0, 7), rnd(26, 36), rnd(8, 12), rnd(78, 100)); }
});
export class Feuilles {
  p = []; n = []; uv = []; c = []; s = []; ix = []; O = new THREE.Object3D(); v = V();
  carte(d, col, cas, l, h, souple) { const { O, v } = this, q = this.p.length / 3; O.updateMatrix(); for (const [a, b] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { v.set(a * l, b * h, 0).applyMatrix4(O.matrix); this.p.push(v.x, v.y, v.z); this.n.push(d.x, d.y, d.z); this.uv.push((cas + .02 + (a + .5) * .96) / 4, .01 + (b + .5) * .98); this.c.push(col.r, col.g, col.b); this.s.push(souple); } this.ix.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  // L : boules [x, y, z, rayon] ; n cartes en tout ; [couleur du bas, couleur du haut]
  boules(L, n, taille, [bas, haut], cas = 0, souple = .06) { const a = C(bas), b = C(haut), c = C(0), tot = L.reduce((s, q) => s + q[3] ** 2, 0), d = V(), { O } = this, y0 = Math.min(...L.map(q => q[1] - q[3])), y1 = Math.max(...L.map(q => q[1] + q[3])); for (const [x, y, z, r] of L) for (let i = 0, N = Math.max(3, Math.round(n * r * r / tot)); i < N; i++) { const h = rnd(-.85, 1), t = rnd(0, 2 * PI), l = Math.sqrt(1 - h * h), k = r * rnd(.8, 1.04); d.set(Math.cos(t) * l, h, Math.sin(t) * l); O.position.set(x + d.x * k, y + d.y * k * .9, z + d.z * k); O.lookAt(O.position.x + d.x + rnd(-.7, .7), O.position.y + d.y + rnd(-.7, .7), O.position.z + d.z + rnd(-.7, .7)); O.rotateZ(rnd(0, 6)); c.copy(a).lerp(b, borne(.2 + d.y * .3 + (O.position.y - y0) / (y1 - y0) * .5 + rnd(-.14, .14))); const e = taille * rnd(.8, 1.2); d.y = d.y * .8 + .3; d.normalize(); this.carte(d, c, cas, e, e, souple); } }
  fini() { const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.uv, 2); f('color', this.c, 3); f('souple', this.s, 1); g.setIndex(this.ix); return g; }
}
