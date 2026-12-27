// Outils de dessin de « Hop » : lumière partagée, formes peintes, feuillages, matériaux.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE, mergeGeometries };
export const PI = Math.PI;
let graine = 7; export const semer = n => { graine = n; }; // hasard répétable : un monde a toujours le même décor
export const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
export const rnd = (a, b) => a + alea() * (b - a), C = c => new THREE.Color(c), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const h1 = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
export const onde = (x, k = 0) => { x += k * 57.3; const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return h1(i) * (1 - u) + h1(i + 1) * u; }; // bruit à une dimension
// lumière du moment, lue par tous les matériaux
export const U = { uT: { value: 0 }, uH: { value: 800 }, uHaut: { value: C('#fff') }, uBas: { value: C('#fff') }, uSol: { value: C('#fff') }, uNuit: { value: 0 }, uAstre: { value: V(-.4, .5, -1).normalize() }, uSecousse: { value: new THREE.Vector4(0, -99, 0, 0) } };
export const BRUIT = `float b1(vec2 p){p=mod(p,vec2(289.));return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(b1(i),b1(i+vec2(1,0)),f.x),mix(b1(i+vec2(0,1)),b1(i+1.),f.x),f.y);} float bf(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*bn(p);p=p*2.03+7.1;a*=.5;}return r;}\n`;

export const peint = (g, c, fn) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); const p = g.attributes.position, a = new Float32Array(p.count * 3), q = new THREE.Color(), b = C(c); for (let i = 0; i < p.count; i++) { q.copy(b); fn?.(q, p.getX(i), p.getY(i), p.getZ(i)); q.toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
// une couleur par facette : des rayures nettes
export const raye = (g, f) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, a = new Float32Array(p.count * 3), q = new THREE.Color(); for (let i = 0; i < p.count; i += 3) { f(q, (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3); for (let k = 0; k < 3; k++) q.toArray(a, (i + k) * 3); } g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export const pose = (g, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : V(...s))); return g; };
export const lathe = (pts, n = 28) => new THREE.LatheGeometry((pts[0][1] > pts.at(-1)[1] ? [...pts].reverse() : pts).map(a => new THREE.Vector2(...a)), n).rotateY(PI); // la couture est derrière
export const boule = (r = 1, w = 24, h = 16) => new THREE.SphereGeometry(r, w, h);
export const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// ajoute des lignes aux shaders d'un matériau : { sommet, couleur, sortie, entete, uni }
export function greffe(m, { sommet = '', couleur = '', sortie = '', entete = '', enteteV = '', uni = {} }) { m.onBeforeCompile = s => { Object.assign(s.uniforms, U, uni); const tete = 'varying vec3 vM; uniform float uT,uNuit; uniform vec3 uHaut,uBas,uSol,uAstre; uniform vec4 uSecousse;\n'; s.vertexShader = tete + enteteV + '\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vec4 mo=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n mo=instanceMatrix*mo;\n#endif\n mo=modelMatrix*mo;\n${sommet}\n vM=mo.xyz;`); s.fragmentShader = tete + BRUIT + entete + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + couleur).replace('#include <opaque_fragment>', sortie + '\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => sommet + couleur + sortie + entete + enteteV; return m; }
// liseré de lumière sur les contours, comme une peau ou une feuille éclairée par derrière
export const LISERE = 'vec3 nw=inverseTransformDirection(normal,viewMatrix); float fz=1.-max(dot(normalize(cameraPosition-vM),nw),0.); outgoingLight+=mix(uSol,uHaut,.35)*(.3+.7*max(nw.y,0.))*fz*fz*fz*.6*(diffuseColor.rgb*.7+.3);';
export const matiere = (o = {}, g = {}) => greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, ...o }), { ...g, sortie: LISERE + (g.sortie || '') });
export const lumineux = (o = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, ...o });
export function maille(g, m, ombre = true) { const q = new THREE.Mesh(g, m); q.castShadow = ombre; q.receiveShadow = true; return q; }
let ha; export const halo = (c, s = 1, o = .6) => { ha ||= toile(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#ffffffff'); r.addColorStop(.25, '#ffffff88'); r.addColorStop(.6, '#ffffff20'); r.addColorStop(1, '#ffffff00'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }); const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: ha, color: c, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); p.scale.setScalar(s); return p; };

export const fusion = L => mergeGeometries(L.map(g => g.index ? g.toNonIndexed() : g));
// étoile arrondie à cinq branches, en volume
export function etoile(r = .3, e = .13) { const s = new THREE.Shape(), P = []; for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, k = i % 2 ? .56 : 1; P.push([Math.cos(a) * r * k, Math.sin(a) * r * k]); } const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; s.moveTo(...m(P[9], P[0])); for (let i = 0; i < 10; i++) s.quadraticCurveTo(...P[i], ...m(P[i], P[(i + 1) % 10])); const g = new THREE.ExtrudeGeometry(s, { depth: e * .5, bevelEnabled: true, bevelSize: e * .55, bevelThickness: e * .6, bevelSegments: 4, curveSegments: 5 }); g.translate(0, 0, -e * .25); return g; }
// les grands ensembles sont coupés en tronçons : ce qui est hors de l'écran n'est pas dessiné
const TR = 32, troncons = (L, x) => { const m = new Map(); for (const l of L) { const k = Math.floor(x(l) / TR); (m.get(k) || m.set(k, []).get(k)).push(l); } return [...m.values()]; };
export function morceaux(L, m, ombre) { const G = new THREE.Group(); for (const l of troncons(L, g => { g.computeBoundingBox(); return (g.boundingBox.min.x + g.boundingBox.max.x) / 2; })) G.add(maille(fusion(l), m, ombre)); return G; }
export function instances(g, m, L, ombre = false) { if (L.length > 90 && !L.entier) { const G = new THREE.Group(); for (const l of troncons(L, q => q.x)) { const q = instances(g, m, Object.assign(l, { entier: true }), ombre); q.computeBoundingSphere?.(); q.boundingSphere && (q.boundingSphere.radius += 1); q.frustumCulled = true; G.add(q); } return G; } const q = new THREE.InstancedMesh(g, m, L.length), O = new THREE.Object3D(), c = C(0); L.forEach((l, i) => { O.position.set(l.x, l.y, l.z); O.rotation.set(l.rx || 0, l.ry || 0, l.rz || 0); typeof l.s === 'object' ? O.scale.set(...l.s) : O.scale.setScalar(l.s ?? 1); O.updateMatrix(); q.setMatrixAt(i, O.matrix); if (l.c) q.setColorAt(i, c.set(l.c)); }); q.castShadow = ombre; q.receiveShadow = true; q.frustumCulled = false; return q; }

/* ── Feuillages : un cœur plein, bordé de touffes de feuilles éclairées comme un seul volume ── */
let pl; const planche = () => pl ||= toile(1024, 512, g => { // feuilles, fleurs de cerisier
  const q = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < 62; i++) { const a = q(0, 7), r = Math.sqrt(i / 62) * 190, x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r, l = q(38, 56), w = l * q(.42, .56), t = q(80, 100); g.save(); g.translate(x, y); g.rotate(a + q(-.7, .7)); const d = g.createLinearGradient(0, -w, 0, w); d.addColorStop(0, `hsl(0 0% ${t}%)`); d.addColorStop(.5, `hsl(0 0% ${t - 4}%)`); d.addColorStop(.52, `hsl(0 0% ${t - 12}%)`); d.addColorStop(1, `hsl(0 0% ${t - 16}%)`); g.fillStyle = d; g.beginPath(); g.moveTo(-l * .7, 0); g.quadraticCurveTo(-l * .1, -w, l, 0); g.quadraticCurveTo(-l * .1, w, -l * .7, 0); g.fill(); g.restore(); }
  for (let i = 0; i < 44; i++) { const a = q(0, 7), r = Math.sqrt(i / 44) * 185, x = 768 + Math.cos(a) * r, y = 256 + Math.sin(a) * r, s = q(24, 34), b = q(0, 7), t = q(86, 100); g.save(); g.translate(x, y); g.rotate(b); for (let k = 0; k < 5; k++) { g.rotate(1.2566); g.fillStyle = `hsl(0 0% ${t - (k % 2) * 5}%)`; g.beginPath(); g.ellipse(s * .62, 0, s * .62, s * .46, 0, 0, 7); g.fill(); } g.fillStyle = 'hsl(0 0% 70%)'; g.beginPath(); g.arc(0, 0, s * .2, 0, 7); g.fill(); g.restore(); }
});
const matFeuilles = () => greffe(new THREE.MeshStandardMaterial({ map: planche(), vertexColors: true, alphaTest: .4, roughness: .9 }), { sommet: 'float sq=sin(uT*1.5+mo.x*.6+mo.y*.4)*.05+sin(uT*3.1+mo.x*2.3+mo.y)*.018; transformed.x+=sq; mo.x+=sq;', sortie: 'outgoingLight+=diffuseColor.rgb*uSol*.1;' });
export class Feuilles {
  p = []; n = []; uv = []; c = []; ix = []; T = new Map();
  carte(...a) { const k = Math.floor(a[0] / TR); let f = this.T.get(k); if (!f) this.T.set(k, f = new Feuilles()); f.poser(...a); }
  poser(x, y, z, nx, ny, nz, s, a, col, cas = 0, et = 1) { const o = this.p.length / 3, k = Math.cos(a) * s * .5, l = Math.sin(a) * s * .5; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.p.push(x + (u * k - v * l) * et, y + u * l + v * k, z); this.n.push(nx, ny, nz); this.uv.push((cas + .5 + u * .495) / 2, .5 + v * .495); this.c.push(col.r, col.g, col.b); } this.ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  maillage() { const m = matFeuilles(), G = new THREE.Group(); for (const f of this.T.values()) G.add(f.corps(m)); return G; }
  corps(mat) { const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.uv, 2); f('color', this.c, 3); g.setIndex(this.ix);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m; }
}
