// Outils communs aux lieux, aux duels et aux animaux de « Ouste » : lumière partagée, formes peintes, feuillages, fourrure, tubes souples.
import { BN_289 } from '../../commun/rendu/bruit.js';
import { couches } from '../../commun/rendu/couches.js';
import { peintre, enRust } from '../../commun/rendu/peintre.js';
import { cartesDe, noter } from '../../commun/rendu/feuilles.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mergeVertices } from '../../commun/rendu/souder.js';
export { THREE, mergeGeometries, mergeVertices };
export const PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), tire = l => l[Math.random() * l.length | 0], C = c => new THREE.Color(c), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mel = (a, b, t) => a + (b - a) * t, doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); };

/* ── Lumière du moment, lue par toutes les matières : ciel, sol, soleil (ou lune) et sa direction ── */
export const U = { uT: { value: 0 }, uH: { value: 800 }, uHaut: { value: C('#fff') }, uBas: { value: C('#fff') }, uSol: { value: C('#fff') }, uAstre: { value: V(-.4, .4, -1).normalize() }, uTrans: { value: 1 } };
export const BRUIT = `float b1(vec2 p){p=mod(p,vec2(289.));return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} ${BN_289} float bf(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*bn(p);p=p*2.03+7.1;a*=.5;}return r;}\n`;
export const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n', MONDE = 'varying vec3 vM; void main(){ vec4 q=modelMatrix*vec4(position,1.); vM=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }';
// ajoute des lignes aux shaders d'un matériau : { sommet, couleur, rugueux, normale, sortie, entete, enteteV, uni }
export function greffe(m, { sommet = '', couleur = '', rugueux = '', normale = '', sortie = '', entete = '', enteteV = '', uni = {} }) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, uni); const tete = 'varying vec3 vM; uniform float uT,uTrans; uniform vec3 uHaut,uBas,uSol,uAstre;\n';
    s.vertexShader = tete + enteteV + '\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vec4 mo=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n mo=instanceMatrix*mo;\n#endif\n mo=modelMatrix*mo;\n${sommet}\n vM=mo.xyz;`);
    s.fragmentShader = tete + BRUIT + entete + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + couleur).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rugueux).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normale).replace('#include <opaque_fragment>', sortie + '\n#include <opaque_fragment>');
  }; const cle = sommet + couleur + rugueux + normale + sortie + entete + enteteV; m.customProgramCacheKey = () => cle; return m;
}
// liseré de lumière sur les contours, comme une feuille ou un pelage éclairé par derrière
export const LISERE = 'vec3 nw=inverseTransformDirection(normal,viewMatrix); float fz=1.-max(dot(normalize(cameraPosition-vM),nw),0.); outgoingLight+=mix(uSol,uHaut,.35)*(.35+.65*max(nw.y,0.))*fz*fz*fz*.55*(diffuseColor.rgb*.7+.3);';
export const matiere = (o = {}, g = {}) => greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, ...o }), { ...g, sortie: LISERE + (g.sortie || '') });

/* ── Formes ── */
export const peint = (g, c, fn) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); const p = g.attributes.position, a = new Float32Array(p.count * 3), q = new THREE.Color(), b = C(c); for (let i = 0; i < p.count; i++) { q.copy(b); fn?.(q, p.getX(i), p.getY(i), p.getZ(i)); q.toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler();
export const pose = (g, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { g.applyMatrix4(M4.compose(V(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz, 'YXZ')), typeof s === 'number' ? V(s, s, s) : V(...s))); return g; };
export const fusion = L => mergeGeometries(L.map(g => g.index ? g.toNonIndexed() : g));
export const boule = (r = 1, n = 24) => new THREE.SphereGeometry(r, n, Math.round(n * .7)), tour = (pts, n = 32) => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), n), tuyau = (pts, r, n = 16, m = 8, ferme = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), ferme), n, r, m, ferme);
// tige dont l'épaisseur change d'un bout à l'autre
export function tige(pts, r0, r1, n = 12, m = 8, pied = 1.5) { const k = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), g = new THREE.TubeGeometry(k, n, 1, m), p = g.attributes.position, c = V(); for (let i = 0; i < p.count; i++) { const u = Math.floor(i / (m + 1)) / n; k.getPointAt(u, c); const r = mel(r0, r1, u) * (u < .14 ? mel(pied, 1, u / .14) : 1); p.setXYZ(i, c.x + (p.getX(i) - c.x) * r, c.y + (p.getY(i) - c.y) * r, c.z + (p.getZ(i) - c.z) * r); } g.computeVertexNormals(); return g; }
export function pave(w, h, d, r = .06) { const s = new THREE.Shape(), x = w / 2 - r, y = d / 2 - r, b = Math.min(r, h / 2) * .8; s.absarc(x, y, r, 0, PI / 2); s.absarc(-x, y, r, PI / 2, PI); s.absarc(-x, -y, r, PI, PI * 1.5); s.absarc(x, -y, r, PI * 1.5, PI * 2); const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 6 }); g.rotateX(-PI / 2); g.translate(0, b, 0); return g; } // posé sur y = 0
export function forme(w, h, r) { const s = new THREE.Shape(); s.absarc(w - r, h - r, r, 0, PI / 2); s.absarc(-w + r, h - r, r, PI / 2, PI); s.absarc(-w + r, -h + r, r, PI, PI * 1.5); s.absarc(w - r, -h + r, r, PI * 1.5, PI * 2); return s; }
// plaque aux coins ronds, posée à plat ; le dessus est à y = 0
export const plaque = (w, l, r, e, b = .05) => { const g = new THREE.ExtrudeGeometry(forme(w, l, r), { depth: e, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 18 }); g.rotateX(-PI / 2); g.translate(0, -e - b, 0); return g; };
// surface définie par une fonction (u, v entre 0 et 1) → [x, y, z]
export function nappe(f, nu = 12, nv = 4) { const p = [], uv = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }
// plusieurs exemplaires d'une forme : { p: [x, y, z], r: [x, y, z], s: nombre ou [x, y, z], c: couleur }
export function serie(g, m, L, ombre = false) { const o = new THREE.Object3D(), q = new THREE.InstancedMesh(g, m, L.length), c = C(0); o.rotation.order = 'YXZ'; L.forEach((e, i) => { o.position.set(...e.p); o.rotation.set(...(e.r || [0, 0, 0])); Array.isArray(e.s) ? o.scale.set(...e.s) : o.scale.setScalar(e.s ?? 1); o.updateMatrix(); q.setMatrixAt(i, o.matrix); if (e.c != null) q.setColorAt(i, c.set(e.c)); }); q.castShadow = ombre; q.receiveShadow = true; q.frustumCulled = false; return q; }
export const toile = (w, h, f, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const rond = () => toile(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.22, '#ffffff90'); r.addColorStop(.55, '#ffffff24'); r.addColorStop(1, '#ffffff00'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
export const halo = (map, c, s, o = .6) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: c, opacity: o, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); p.scale.setScalar(s); return p; };

/* ── Feuillages : petites cartes découpées, éclairées comme des volumes ── */
// quatre dessins : feuilles, fleurs, aiguilles, longues feuilles
const planche = () => toile(2048, 512, g => {
  const f = (x, y, a, l, w, t) => { g.save(); g.translate(x, y); g.rotate(a); const d = g.createLinearGradient(0, -w, 0, w); d.addColorStop(0, `hsl(0 0% ${t}%)`); d.addColorStop(.49, `hsl(0 0% ${t - 5}%)`); d.addColorStop(.51, `hsl(0 0% ${t - 14}%)`); d.addColorStop(1, `hsl(0 0% ${t - 18}%)`); g.fillStyle = d; g.beginPath(); g.moveTo(-l * .8, 0); g.quadraticCurveTo(-l * .1, -w, l, 0); g.quadraticCurveTo(-l * .1, w, -l * .8, 0); g.fill(); g.restore(); };
  for (let i = 0; i < 60; i++) { const a = rnd(0, 7), r = Math.sqrt(i / 60) * 188; f(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, a + rnd(-.8, .8), rnd(38, 56), rnd(18, 28), rnd(84, 100)); }
  for (let i = 0; i < 40; i++) { const a = i * 2.4, r = Math.sqrt(i / 40) * 190, x = 768 + Math.cos(a) * r, y = 256 + Math.sin(a) * r, s = rnd(25, 36), t = rnd(88, 100); g.save(); g.translate(x, y); g.rotate(rnd(0, 7)); for (let k = 0; k < 5; k++) { g.rotate(1.2566); g.fillStyle = `hsl(0 0% ${t - (k % 2) * 6}%)`; g.beginPath(); g.ellipse(s * .6, 0, s * .62, s * .44, 0, 0, 7); g.fill(); } g.fillStyle = 'hsl(0 0% 74%)'; g.beginPath(); g.arc(0, 0, s * .2, 0, 7); g.fill(); g.restore(); }
  for (let i = 0; i < 15; i++) { const a = i / 15 * 2 * PI + rnd(-.1, .1), L = rnd(170, 232); g.save(); g.translate(1280, 256); g.rotate(a); g.strokeStyle = '#b0b0b0'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(L, 0); g.stroke(); g.lineCap = 'round'; for (let x = 12; x < L; x += 7) for (const s of [-1, 1]) { g.strokeStyle = `hsl(0 0% ${rnd(72, 100)}%)`; g.lineWidth = 4.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 26, s * 34 * (1 - x / L * .55)); g.stroke(); } g.restore(); }
  for (let i = 0; i < 26; i++) { const a = rnd(0, 7); f(1792 + Math.cos(a) * 95, 256 + Math.sin(a) * 95, a + rnd(-.3, .3), rnd(100, 130), rnd(20, 32), rnd(82, 100)); }
});
export class Feuilles {
  p = []; n = []; uv = []; c = []; s = []; ix = []; O = new THREE.Object3D(); v = V();
  carte(d, col, cas, l, h, souple) { const { O, v } = this, q = this.p.length / 3; if (peintre.rust) return noter(this, O, d, col, [1, 0, 6, 7][cas], Math.max(l, h) * .58, souple); O.updateMatrix(); for (const [a, b] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { v.set(a * l, b * h, 0).applyMatrix4(O.matrix); this.p.push(v.x, v.y, v.z); this.n.push(d.x, d.y, d.z); this.uv.push((cas + .01 + (a + .5) * .98) / 4, .01 + (b + .5) * .98); this.c.push(col.r, col.g, col.b); this.s.push(souple); } this.ix.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  // L : boules [x, y, z, rayon] ; n cartes en tout ; plat : aplatissement
  boules(L, n, taille, [bas, haut], cas = 0, souple = .05, plat = .86) { const a = C(bas), b = C(haut), c = C(0), tot = L.reduce((s, q) => s + q[3] ** 2, 0), d = V(), { O } = this; for (const [x, y, z, r] of L) for (let i = 0, N = Math.max(3, Math.round(n * r * r / tot)); i < N; i++) { const h = rnd(-.8, 1), t = rnd(0, 2 * PI), l = Math.sqrt(1 - h * h), k = r * rnd(.7, 1.05); d.set(Math.cos(t) * l, h, Math.sin(t) * l); O.position.set(x + d.x * k, y + d.y * k * plat, z + d.z * k); O.lookAt(O.position.x + d.x + rnd(-.8, .8), O.position.y + d.y + rnd(-.8, .8), O.position.z + d.z + rnd(-.8, .8)); O.rotateZ(rnd(0, 6)); c.copy(a).lerp(b, borne(.44 + d.y * .44 + rnd(-.24, .24))); const e = taille * rnd(.75, 1.25); d.y = d.y * .85 + .25; d.normalize(); this.carte(d, c, cas, e, e, souple); } return this; }
  maille() { if (peintre.rust) return cartesDe(this); const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.uv, 2); f('color', this.c, 3); f('souple', this.s, 1); g.setIndex(this.ix); const m = new THREE.Mesh(g, matFeuille()); m.receiveShadow = true; m.frustumCulled = false; return m; }
}
export const VENT = 'float ve=uT*1.25+mo.x*.42+mo.z*.31;';
// la lumière traverse les feuilles quand on regarde vers le soleil
export const TRANSLU = 'vec3 vf=normalize(vM-cameraPosition); outgoingLight+=diffuseColor.rgb*uSol*(.07+pow(max(dot(vf,uAstre),0.),4.)*.5)*uTrans;';
let mf; const matFeuille = () => mf ||= greffe(new THREE.MeshStandardMaterial({ map: planche(), vertexColors: true, alphaTest: .42, side: THREE.DoubleSide, roughness: .8, envMapIntensity: .55 }), { enteteV: 'attribute float souple;', sommet: VENT + 'vec3 bo=vec3(sin(ve)+.4*sin(ve*2.7+mo.y),0.,cos(ve*.8+mo.y)*.7)*souple; transformed+=bo; mo.xyz+=bo;', sortie: TRANSLU });
export const oublier = () => { mf?.map.dispose(); mf?.dispose(); mf = null; };

/* ── Particules qui flottent (pétales, pollen, neige, bulles, lucioles) : tout se passe sur la carte graphique ── */
export function air(n, [x0, x1, y0, y1, z0, z1], cols, { taille = .1, v = [.3, -.3, .1], ond = .5, forme = 0, lueur = 0, alpha = 1 } = {}) {
  const p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n), q = C(0); for (let i = 0; i < n; i++) { p.set([rnd(0, x1 - x0), rnd(0, y1 - y0), rnd(0, z1 - z0)], i * 3); q.set(cols[i % cols.length]).toArray(c, i * 3); s[i] = Math.random(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: lueur ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { ...U, o: { value: V(x0, y0, z0) }, d: { value: V(x1 - x0, y1 - y0, z1 - z0) }, v: { value: V(...v) }, k: { value: new THREE.Vector4(taille, ond, lueur, alpha) } },
    vertexShader: 'attribute vec3 color; attribute float s; varying vec4 c; varying float r; uniform float uT,uH; uniform vec3 o,d,v; uniform vec4 k; void main(){ vec3 q=o+mod(position+v*uT*(.6+s*.8),d); q.x+=sin(uT*(.5+s)+s*40.)*k.y; q.z+=cos(uT*(.4+s*.7)+s*70.)*k.y; vec4 e=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*e; gl_PointSize=k.x*(.55+s*.9)*projectionMatrix[1][1]*uH*.5/-e.z; r=uT*(1.+s*2.)+s*50.; vec3 b=(q-o)/d; float f=smoothstep(0.,.08,b.y)*smoothstep(1.,.9,b.y); c=vec4(color,f*k.w*smoothstep(1.5,4.,-e.z)*(k.z>0.?(.35+.65*pow(.5+.5*sin(uT*(1.+s*2.)+s*90.),2.))*(1.+k.z):1.)); }',
    fragmentShader: `varying vec4 c; varying float r; void main(){ vec2 p=gl_PointCoord-.5; ${forme === 1 ? 'float a=r,q=.35+.65*abs(sin(r*.7)); p=mat2(cos(a),-sin(a),sin(a),cos(a))*p; p.y/=q; float e=length(vec2(p.x,p.y*1.7))+.08*p.x; float al=smoothstep(.46,.40,e); vec3 k=c.rgb*(.8+.4*q);' : forme === 2 ? 'float l=length(p); float al=smoothstep(.5,.46,l)*(.16+.84*smoothstep(.3,.47,l))+smoothstep(.12,.05,length(p-vec2(-.15,-.17)))*.9; vec3 k=c.rgb;' : 'float al=smoothstep(.5,.08,length(p)); vec3 k=c.rgb;'} gl_FragColor=vec4(k*max(1.,c.a),min(1.,c.a)*al); ${FIN} }` }));
  enRust(m.material, 'point-air', { r0: [taille, ond, lueur, alpha], r1: [x0, y0, z0], r2: [x1 - x0, y1 - y0, z1 - z0, forme], r3: v }); m.frustumCulled = false; m.renderOrder = 6; return m;
}

/* ── Tube souple : une suite de points et de rayons, redessinée à chaque image (corps, pattes, queues) ── */
const cat = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export class Tube {
  // couleur(q, u, haut, v) : u le long du tube ; haut vaut 1 du côté de ref, -1 à l'opposé
  constructor(mat, n, k, couleur, ref = [0, 1, 0], long = 1, gros = .14) {
    this.n = n; this.k = k; this.ref = ref; const N = (n + 1) * (k + 1), g = this.g = new THREE.BufferGeometry(), ix = []; for (const a of ['position', 'normal', 'color']) g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } g.setIndex(ix);
    const q = C(0), c = g.attributes.color, r = new Float32Array(N * 4); for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const f = j / k * 2 * PI, e = i * (k + 1) + j; couleur(q, i / n, Math.cos(f), Math.sin(f)); c.setXYZ(e, q.r, q.g, q.b); r.set([Math.cos(f) * gros, Math.sin(f) * gros, i / n * long, doux(0, .05, i / n)], e * 4); } g.setAttribute('grain', new THREE.BufferAttribute(r, 4)); // place des poils
    this.m = new THREE.Mesh(g, mat); this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; this.c = new Float32Array((n + 1) * 4);
  }
  forme(P) {
    const { n, k, c } = this, p = this.g.attributes.position.array, no = this.g.attributes.normal.array, m = P.length - 1, [rx, ry, rz] = this.ref;
    for (let i = 0; i <= n; i++) { const s = i / n * m, a = Math.min(m - 1, s | 0), t = s - a, A = P[Math.max(0, a - 1)], B = P[a], D = P[a + 1], E = P[Math.min(m, a + 2)]; for (let j = 0; j < 4; j++) c[i * 4 + j] = cat(A[j], B[j], D[j], E[j], t); }
    for (let i = 0; i <= n; i++) {
      const a = Math.max(0, i - 1) * 4, b = Math.min(n, i + 1) * 4, o = i * 4; let tx = c[b] - c[a], ty = c[b + 1] - c[a + 1], tz = c[b + 2] - c[a + 2]; const l = Math.hypot(tx, ty, tz) || 1, dr = (c[b + 3] - c[a + 3]) / l; tx /= l; ty /= l; tz /= l;
      let sx = ry * tz - rz * ty, sy = rz * tx - rx * tz, sz = rx * ty - ry * tx; const q = Math.hypot(sx, sy, sz) || 1; sx /= q; sy /= q; sz /= q; const ux = ty * sz - tz * sy, uy = tz * sx - tx * sz, uz = tx * sy - ty * sx, r = Math.max(0, c[o + 3]), w = 1 / Math.hypot(1, dr);
      for (let j = 0; j <= k; j++) { const f = j / k * 2 * PI, cs = Math.cos(f), sn = Math.sin(f), dx = ux * cs + sx * sn, dy = uy * cs + sy * sn, dz = uz * cs + sz * sn, e = (i * (k + 1) + j) * 3; p[e] = c[o] + dx * r; p[e + 1] = c[o + 1] + dy * r; p[e + 2] = c[o + 2] + dz * r; no[e] = (dx - tx * dr) * w; no[e + 1] = (dy - ty * dr) * w; no[e + 2] = (dz - tz * dr) * w; }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}

/* ── Fourrure : la forme est redessinée en couches de plus en plus larges, trouées comme des poils (un seul dessin par morceau) ── */
export function fourrure(mesh, { long = .045, dens = 90, couches: nc = 14, peigne = [0, -.4, 0] } = {}) {
  const src = mesh.geometry, g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const k of ['position', 'normal', 'color', 'grain']) g.setAttribute(k, src.attributes[k]);
  g.setAttribute('couche', new THREE.InstancedBufferAttribute(couches(nc), 1)); g.instanceCount = nc;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, envMapIntensity: .7, alphaToCoverage: true });
  greffe(m, { sortie: LISERE, uni: { uP: { value: new THREE.Vector2(long, dens) }, uG: { value: V(...peigne) } }, enteteV: 'attribute float couche; attribute vec4 grain; varying float vC; varying vec4 vG; uniform vec2 uP; uniform vec3 uG;', sommet: 'vC=couche; vG=grain; vec3 po=(normalize(normal+1e-5)+uG*couche*couche)*couche*uP.x*grain.w; transformed+=po; mo.xyz+=po;',
    entete: 'varying float vC; varying vec4 vG; uniform vec2 uP; vec3 hp(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }',
    couleur: 'vec3 w=vG.xyz*uP.y; w+=.55*sin(w.yzx*.37+1.7)+.3*sin(w.zxy*.83); vec3 h=hp(floor(w)); float d=length(fract(w)-.5-(h-.5)*.55), t=.3+.7*h.x, br=.6*(1.-vC/t)-d; diffuseColor.a=clamp(br/max(fwidth(br),.02)+.5,0.,1.)*step(.05,vG.w); if(diffuseColor.a<.08) discard; diffuseColor.rgb*=(.7+.5*vC)*(.9+.2*h.y);' });
  enRust(m, 'fourrure', { x: 'grain', fondu: 3, r2: peigne, maj: (v, s, o) => { v[s + 4] = long; v[s + 5] = dens; v[s + 6] = Math.max(2, o.geometry.instanceCount); } }); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.userData.poil = nc; mesh.add(o); return o;
}
// coordonnées des poils d'une forme fixe ; dru(x, y, z) règle leur longueur
export const semer = (g, dru, e = 1) => { g = mergeVertices(g, 1e-4); const p = g.attributes.position, a = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); a.set([x * e, y * e, z * e, dru ? dru(x, y, z) : 1], i * 4); } g.setAttribute('grain', new THREE.BufferAttribute(a, 4)); return g; };
// articulation : point milieu d'un membre plié, du côté de « vers »
export function pli(a, b, l, vers) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dy, dz) || 1, h = Math.sqrt(Math.max(0, l * l - d * d / 4)), k = (vers[0] * dx + vers[1] * dy + vers[2] * dz) / d / d; let x = vers[0] - dx * k, y = vers[1] - dy * k, z = vers[2] - dz * k; const n = Math.hypot(x, y, z) || 1; return [(a[0] + b[0]) / 2 + x / n * h, (a[1] + b[1]) / 2 + y / n * h, (a[2] + b[2]) / 2 + z / n * h]; }

/* ── Chapeaux de champignon : les pois sont calculés par la carte graphique, nets de près comme de loin ── */
const POIS = Array.from({ length: 30 }, (_, i) => { const y = 1 - (i + .5) / 30 * .92, a = i * 2.4 + .3 * Math.sin(i * 7.3), k = Math.sqrt(1 - y * y); return new THREE.Vector4(Math.cos(a) * k, y, Math.sin(a) * k, .1 + .085 * (.5 + .5 * Math.sin(i * 12.9))); });
export const chapeau = (R, H, c, c2, n = 56) => { const g = boule(1, n), p = g.attributes.position, d = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); d.set([x, y, z], i * 3); p.setXYZ(i, x * R, (y > 0 ? y * H : -y * H * .22 * (1 - r) + y * H * .1) - H * .16 * doux(.6, 1, r), z * R); } g.computeVertexNormals(); const A = C(c), B = C(c2), q = C(0), t = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) q.copy(A).lerp(B, doux(0, 1, d[i * 3 + 1]) * .75).toArray(t, i * 3); g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(t, 3)); g.setAttribute('sens', new THREE.BufferAttribute(d, 3)); return g; };
export const matChapeau = () => enRust(greffe(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, clearcoat: .5, clearcoatRoughness: .3, envMapIntensity: .75 }), { enteteV: 'attribute vec3 sens; varying vec3 vS;', sommet: 'vS=sens;', entete: 'varying vec3 vS; uniform vec4 pois[30];', uni: { pois: { value: POIS } },
  couleur: 'vec3 se=normalize(vS); float po=0.,bo=0.; for(int i=0;i<30;i++){ float l=distance(se,pois[i].xyz)+.018*sin(se.x*31.+float(i))*sin(se.z*27.); float w=max(fwidth(l),.004); po=max(po,smoothstep(pois[i].w+w,pois[i].w-w,l)); bo=max(bo,smoothstep(pois[i].w+.05,pois[i].w,l)); } float de=step(se.y,.0); diffuseColor.rgb*=1.-.18*bo*(1.-po); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.93,.82)*(.93+.07*bn(se.xz*30.)),po*(1.-de)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.78,.56)*(.62+.34*abs(sin(atan(se.x,se.z)*34.))),de);', sortie: LISERE }), 'ordinaire', { motif: 8, x: 'sens' });
