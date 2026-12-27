// Outils communs au dessin de « Ding » : couleurs, volumes regroupés, chapiteaux, ampoules.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE, mergeGeometries };
export const PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mou = (dt, k) => 1 - Math.exp(-dt * k);
export const TON = { creme: '#fff1e2', corail: '#ff5d6c', rose: '#ff86c8', menthe: '#3fe0bd', ciel: '#4db4ff', orange: '#ff9540', violet: '#8a5bff', nuit: '#2a2280', or: '#ffd257' };
export const ARC = [TON.corail, TON.orange, TON.menthe, TON.ciel, TON.violet, TON.rose];
export const V = (x, y, h = 0) => new THREE.Vector3(x, h, -y); // du plan du flipper vers la scène
export const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// Un « tas » : beaucoup de petits volumes colorés, un seul objet à dessiner
const O = new THREE.Object3D();
export const brut = g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; };
export const teinte = (g, c, haut) => { g = brut(g); const p = g.attributes.position, a = new Float32Array(p.count * 3), q = new THREE.Color(c), r = haut && new THREE.Color(haut), s = new THREE.Color(); g.computeBoundingBox(); const b = g.boundingBox, H = b.max.y - b.min.y || 1; for (let i = 0; i < p.count; i++) { s.copy(q); if (r) s.lerp(r, (p.getY(i) - b.min.y) / H); s.toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export class Tas {
  l = [];
  // position dans la scène : x, h (hauteur), y (vers le fond)
  met(g, c, x = 0, y = 0, h = 0, { rx = 0, ry = 0, rz = 0, s = 1, haut } = {}) { g = c ? teinte(g, c, haut) : brut(g.clone()); O.position.set(x, h, -y); O.rotation.set(rx, ry, rz); typeof s === 'number' ? O.scale.setScalar(s) : O.scale.set(...s); O.updateMatrix(); g.applyMatrix4(O.matrix); this.l.push(g); return this; }
  tige(a, b, r, c, n = 7) { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); this.l.push(teinte(g, c)); return this; }
  geo() { return mergeGeometries(this.l); }
  fini(m = VERNIS, ombre = true) { const q = new THREE.Mesh(this.geo(), m); q.castShadow = ombre; q.receiveShadow = true; return q; }
}
export const VERNIS = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .02, envMapIntensity: .75 });
export const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, envMapIntensity: .4, side: 2 });
export const ACIER = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .2, metalness: .9, envMapIntensity: 1.2 });

export const boule = (r = 1, n = 14) => new THREE.SphereGeometry(r, n, Math.ceil(n * .7)), fut = (r0, r1, h, n = 24) => new THREE.CylinderGeometry(r1, r0, h, n).translate(0, h / 2, 0), bloc = (l, h, p, r = .06) => new RoundedBoxGeometry(l, h, p, 3, r), tore = (R, r, n = 40, m = 8) => new THREE.TorusGeometry(R, r, m, n), couche = (R, r, n, m) => tore(R, r, n, m).rotateX(PI / 2);
// contour dessiné sur le plan puis monté en volume, bords adoucis
export const monte = (forme, h, biseau = .05) => new THREE.ExtrudeGeometry(forme, { depth: h - biseau * 2, bevelEnabled: true, bevelSize: biseau, bevelThickness: biseau, bevelOffset: -biseau, bevelSegments: 3, curveSegments: 14 }).translate(0, 0, biseau).rotateX(-PI / 2);
export function gelule(x1, y1, x2, y2, r0, r1 = r0) { const a = Math.atan2(y2 - y1, x2 - x1), d = Math.hypot(x2 - x1, y2 - y1), k = Math.acos((r0 - r1) / d), s = new THREE.Shape(); s.absarc(x1, y1, r0, a + k, a - k + 2 * PI, false); s.absarc(x2, y2, r1, a - k, a + k, false); s.closePath(); return s; }
export const etoile = (r, n = 5, k = .5) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = PI / 2 + i * PI / n, q = i % 2 ? r * k : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return s; };
export function nappe(f, nu, nv) { const p = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(...f(i / nu, j / nv)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }

// Toit de chapiteau : pans de deux couleurs qui s'incurvent, bordure festonnée
export function toit(r, h, n, c1, c2, creux = 1.5, feston = .16) {
  const l = []; for (let i = 0; i < n; i++) { const a0 = i / n * 2 * PI, da = 2 * PI / n, c = i % 2 ? c2 : c1;
    l.push(teinte(nappe((u, v) => { const a = a0 + (1 - u) * da, q = r * (.02 + .98 * v) * (1 + .03 * Math.sin(u * PI) * v); return [Math.cos(a) * q, h * (1 - v) ** creux, Math.sin(a) * q]; }, 5, 7), c));
    l.push(teinte(nappe((u, v) => { const a = a0 + (1 - u) * da, q = r * (1 + .03 * Math.sin(u * PI)); return [Math.cos(a) * q, -v * feston * (.35 + .65 * Math.sin(u * PI)), Math.sin(a) * q]; }, 6, 1), c)); }
  return mergeGeometries(l);
}

/* ── Ampoules : tous les points lumineux, allumés par groupe ── */
export const GR = { bord: 0, manege: 1, canards: 2, boites: 3, rampe: 4, roue: 5, gauche: 6, droite: 7, parc: 8, lettres: 9 };
export const UA = { uG: { value: new Float32Array(12).fill(.5) }, uT: { value: 0 }, uEch: { value: 900 }, uFete: { value: 0 } };
const matAmp = new THREE.ShaderMaterial({
  uniforms: UA, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute vec4 info; attribute vec3 color; uniform float uG[12],uT,uEch,uFete; varying vec3 vC; varying float vI;
    void main(){ float g=uG[int(info.x)]; float court=.5+.5*sin(uT*(5.+uFete*7.)-info.y*6.2832); float I=g*(.55+.6*court*court); vI=I; vC=color; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=info.z*(.8+.4*min(I,1.6))*uEch/-m.z; }`,
  fragmentShader: `varying vec3 vC; varying float vI; void main(){ float d=length(gl_PointCoord-.5)*2.; float coeur=smoothstep(.3,.18,d), halo=pow(max(0.,1.-d),2.6); float w=min(vI,1.5); vec3 c=mix(vC,vec3(1.),.38)*coeur*(.3+.6*w)+vC*halo*.42*w; gl_FragColor=vec4(c,1.); #include <colorspace_fragment>
  }` });
matAmp.fragmentShader = matAmp.fragmentShader.replace('; #include', ';\n#include');
// liste de { x, y, h, c, g, t } ; phase tirée de l'ordre si elle manque
export function ampoules(l) { const n = l.length, p = new Float32Array(n * 3), c = new Float32Array(n * 3), k = new Float32Array(n * 4), q = new THREE.Color(); l.forEach((a, i) => { p.set([a.x, a.h, -a.y], i * 3); q.set(a.c || '#ffe2b8').toArray(c, i * 3); k.set([a.g || 0, a.p ?? i / 6, a.t || .42, 0], i * 4); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('info', new THREE.BufferAttribute(k, 4)); const m = new THREE.Points(g, matAmp); m.renderOrder = 5; return m; }
export const lueur = () => lueur.t ||= toile(128, 128, (g, w) => { const d = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); d.addColorStop(0, '#fff'); d.addColorStop(.35, '#ffffff70'); d.addColorStop(.7, '#ffffff18'); d.addColorStop(1, '#ffffff00'); g.fillStyle = d; g.fillRect(0, 0, w, w); });
