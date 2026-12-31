// Outils communs de « Miam » : hasard, formes peintes, bruit pour les matières.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };
export const PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), tire = l => l[Math.random() * l.length | 0];
export const doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); }, vers = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c);
export const melange = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };

export const BRUIT = `
float b1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(b1(i),b1(i+vec2(1,0)),f.x),mix(b1(i+vec2(0,1)),b1(i+1.),f.x),f.y);}
float bf(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*bn(p);p=p*2.03+7.1;a*=.5;}return r;}
float cel(vec2 p){vec2 i=floor(p),f=fract(p);float d=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 g=vec2(x,y),o=vec2(b1(i+g),b1(i+g+31.7));d=min(d,length(g+o-f));}return d;}
`;

// géométrie peinte et placée : F(forme, couleur, [x,y,z], { r: rotation, s: échelle, fn: retouche de la couleur })
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler();
export function F(g, c, p = [0, 0, 0], { r = [0, 0, 0], s = 1, fn } = {}) {
  g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const a = g.attributes.position, t = new Float32Array(a.count * 3), b = C(c), q = C(c);
  for (let i = 0; i < a.count; i++) { q.copy(b); fn?.(q, a.getX(i), a.getY(i), a.getZ(i)); const o = i * 3; t[o] = q.r; t[o + 1] = q.g; t[o + 2] = q.b; }
  g.setAttribute('color', new THREE.BufferAttribute(t, 3));
  g.applyMatrix4(M.compose(V(...p), Q.setFromEuler(EU.set(...r)), typeof s === 'number' ? V(s, s, s) : V(...s))); return g;
}
export const unir = l => mergeGeometries(l.flat());
export const boule = (r = 1, n = 24) => new THREE.SphereGeometry(r, n, Math.round(n * .7));
export const tour = (pts, n = 32) => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), n);
export const tube = (pts, r, n = 20, m = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => V(...a))), n, r, m);
export const rouleau = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n);
// boîte aux bords ronds
export function pave(w, h, d, r = .06) { const s = new THREE.Shape(), x = w / 2 - r, y = d / 2 - r; s.absarc(x, y, r, 0, PI / 2); s.absarc(-x, y, r, PI / 2, PI); s.absarc(-x, -y, r, PI, PI * 1.5); s.absarc(x, -y, r, PI * 1.5, PI * 2); const b = Math.min(r, h / 2) * .8, g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 5 }); g.rotateX(-PI / 2); g.translate(0, -h / 2 + b, 0); return g; }
// silhouette épaisse, posée à plat
export function decoupe(pts, h, biseau = .025, courbe = true) { const s = new THREE.Shape(); if (courbe) s.setFromPoints(new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0)), true, 'catmullrom', .5).getPoints(60).map(p => new THREE.Vector2(p.x, p.y))); else s.setFromPoints(pts.map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelThickness: biseau, bevelSize: biseau, bevelSegments: 3, curveSegments: 8 }); g.rotateX(-PI / 2); return g; }
// disque épais dont le dessus est peint par une fonction (rayon 0..1, angle) → couleur
export function rondelle(r, h, peau, dessus, n = 40) { const pts = []; for (let i = 0; i <= 12; i++) pts.push([r * .93 * i / 12 + 1e-4, h]); pts.push([r * .985, h * .9], [r, h * .5], [r * .97, 0]); const p = C(peau); return F(tour(pts.reverse(), n), '#fff', [0, 0, 0], { fn: (q, x, y, z) => { const d = Math.hypot(x, z) / r; if (d > .94 || y < h * .95) q.copy(p); else q.set(dessus(d, Math.atan2(z, x))); } }); }
// surface définie par une fonction (u, v entre 0 et 1) → [x, y, z]
export function nappe(f, nu = 12, nv = 6) { const p = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(...f(i / nu, j / nv)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
export const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
