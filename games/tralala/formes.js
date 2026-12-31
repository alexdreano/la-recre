// Outils communs de « Tralala » : hasard, formes peintes, bois verni, lueurs.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };
export const PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.random() * l.length | 0], borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); }, vers = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), mel = (a, b, t) => a + (b - a) * t;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c);
// hasard toujours identique : un décor ne change pas d'une partie à l'autre
export const graine = s => () => (s = s * 16807 % 2147483647) / 2147483647;
export const BRUIT = `
float b1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(b1(i),b1(i+vec2(1,0)),f.x),mix(b1(i+vec2(0,1)),b1(i+1.),f.x),f.y);}
float bf(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*bn(p);p=p*2.03+7.1;a*=.5;}return r;}
`;
// les quatre pistes : une couleur et une forme chacune
export const PISTES = ['#ff4f64', '#ffb92b', '#1fcfa8', '#4f86ff'];

// géométrie peinte et placée : F(forme, couleur, [x,y,z], { r: rotation, s: échelle, fn: retouche de la couleur })
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler();
export function F(g, c, p = [0, 0, 0], { r = [0, 0, 0], s = 1, fn } = {}) {
  g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const a = g.attributes.position, t = new Float32Array(a.count * 3), b = C(c), q = C(c);
  for (let i = 0; i < a.count; i++) { q.copy(b); fn?.(q, a.getX(i), a.getY(i), a.getZ(i)); const o = i * 3; t[o] = q.r; t[o + 1] = q.g; t[o + 2] = q.b; }
  g.setAttribute('color', new THREE.BufferAttribute(t, 3));
  g.applyMatrix4(M.compose(V(...p), Q.setFromEuler(EU.set(...r)), typeof s === 'number' ? V(s, s, s) : V(...s))); return g;
}
export const unir = l => mergeGeometries(l.flat(3));
export const boule = (r = 1, n = 24) => new THREE.SphereGeometry(r, n, Math.round(n * .7));
export const tour = (pts, n = 32) => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), n);
export const tube = (pts, r, n = 20, m = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => V(...a))), n, r, m);
export const rouleau = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n);
export const cone = (r, h, n = 20) => new THREE.ConeGeometry(r, h, n, 4);
// planche aux bords ronds, posée à plat (largeur x, hauteur y, longueur z)
export function pave(w, h, d, r = .06) { const s = new THREE.Shape(), x = w / 2 - r, y = d / 2 - r; s.absarc(x, y, r, 0, PI / 2); s.absarc(-x, y, r, PI / 2, PI); s.absarc(-x, -y, r, PI, PI * 1.5); s.absarc(x, -y, r, PI * 1.5, PI * 2); const b = Math.min(r, h / 2) * .8, g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 4, curveSegments: 6 }); g.rotateX(-PI / 2); g.translate(0, -h / 2 + b, 0); return g; }
// surface définie par une fonction (u, v entre 0 et 1) → [x, y, z]
export function nappe(f, n, m) { const p = [], ix = [], uv = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { p.push(...f(i / n, j / m)); uv.push(i / n, j / m); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }

/* ── Les quatre formes : rond, étoile, trèfle, losange ── */
export function silhouette(v, r = 1) {
  const s = new THREE.Shape(), N = 96; for (let i = 0; i < N; i++) {
    const a = i / N * 2 * PI + PI / 2, k = v === 0 ? .92 : v === 1 ? .84 + .2 * Math.cos(5 * (a - PI / 2)) + .035 * Math.cos(10 * (a - PI / 2)) : v === 2 ? .86 + .17 * Math.cos(4 * (a - PI / 4)) : 1.02 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 1.25) + Math.pow(Math.abs(Math.sin(a)), 1.25), 1 / 1.25);
    const x = Math.cos(a) * k * r, y = Math.sin(a) * k * r; i ? s.lineTo(x, y) : s.moveTo(x, y);
  } s.closePath(); return s;
}
// la forme en relief, à plat ; h : épaisseur, b : arrondi
export const jeton = (v, r, h, b) => { const g = new THREE.ExtrudeGeometry(silhouette(v, r - b), { depth: Math.max(.001, h - 2 * b), bevelThickness: b, bevelSize: b, bevelSegments: 5, curveSegments: 1 }); g.rotateX(-PI / 2); g.translate(0, b, 0); return lisser(g); };
// normales adoucies sur le pourtour (l'extrusion les donne à facettes)
function lisser(g) { const p = g.attributes.position, n = g.attributes.normal, m = new Map(), k = i => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; for (let i = 0; i < p.count; i++) { if (Math.abs(n.getY(i)) > .98) continue; const c = k(i), a = m.get(c) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); m.set(c, a); } for (let i = 0; i < p.count; i++) { if (Math.abs(n.getY(i)) > .98) continue; const a = m.get(k(i)), l = Math.hypot(...a) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); } return g; }

/* ── Matières ── */
export const laque = (o = {}) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .3, clearcoat: .7, clearcoatRoughness: .18, ...o });
export const mat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, ...o });
export const vif = (o = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, ...o });
// bois verni : les veines suivent l'axe donné ('x' ou 'z') ; la couleur du matériau teinte le bois
export function bois(clair, fonce, axe = 'x', ech = 1, o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: .34, clearcoat: .8, clearcoatRoughness: .16, ...o });
  m.onBeforeCompile = s => { s.uniforms.a = { value: C(clair) }; s.uniforms.b = { value: C(fonce) }; s.vertexShader = 'varying vec3 vB;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vB=position;');
    s.fragmentShader = 'varying vec3 vB; uniform vec3 a,b;\n' + BRUIT + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n vec2 w=vB.${axe === 'x' ? 'xz' : 'zx'}*vec2(${(1.1 * ech).toFixed(2)},${(7 * ech).toFixed(2)})+vB.y*3.; float n=bf(w+bf(w*.5)*2.); float ve=.5+.5*sin(n*11.+w.y*.6); float fi=bn(vec2(w.x*3.,w.y*14.)); diffuseColor.rgb*=mix(b,a,.18+.72*smoothstep(.1,.9,ve*.5+n*.45)+.16*fi);`); };
  m.customProgramCacheKey = () => 'tr-bois' + axe + ech; m.userData.teintes = [clair, fonce]; return m;
}
let _h; export const halo = () => _h ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d'), g = k.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(255,255,255,${(1 - i / 10) ** 2.4})`); k.fillStyle = g; k.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
export const lueur = (c, t, o, p = [0, 0, 0]) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color: c, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(t); s.position.set(...p); return s; };
export const maille = (geo, m, ombre = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = ombre; return o; };
