// Outils communs au décor et aux personnages de « Plouf » : lumière partagée, formes peintes, feuillages.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { couches as hauteurs } from '../../commun/rendu/couches.js';
export { THREE, mergeGeometries };
export const PI = Math.PI, LONG = 44, NB = 4, PAS = 4.3, FLEURS = [0xff8fb1, 0xffd45e, 0xffffff, 0xb79bff, 0xff8a66];
export const rnd = (a, b) => a + Math.random() * (b - a), C = c => new THREE.Color(c), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); };
// lumière du moment, lue par tous les matériaux
export const U = { uT: { value: 0 }, uHaut: { value: C('#fff') }, uBas: { value: C('#fff') }, uProf: { value: C('#fff') }, uClair: { value: C('#fff') }, uSol: { value: C('#fff') }, uNuit: { value: 0 }, uMil: { value: C('#fff') }, uMont: { value: C('#fff') }, uNua: { value: C('#fff') }, uNuo: { value: C('#fff') }, uCouv: { value: .5 }, uAur: { value: 0 }, uRayon: { value: 0 }, uAstre: { value: V(-.36, .115, -1).normalize() }, uRonds: { value: Array.from({ length: 10 }, () => V(0, 0, -99)) }, uCoul: { value: Array.from({ length: 10 }, () => new THREE.Vector4(1, 1, 1, 0)) } };
// l'horizon s'arrondit doucement (vue du jeu et reflet dans l'eau, pas les ombres)
export const COURBE = 'mvPosition.y-=.0022*mvPosition.z*mvPosition.z;';
THREE.ShaderChunk.project_vertex += '\nif (projectionMatrix[2][3] < -.5) { ' + COURBE + ' gl_Position = projectionMatrix * mvPosition; }\n';
export const BRUIT = `float b1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(b1(i),b1(i+vec2(1,0)),f.x),mix(b1(i+vec2(0,1)),b1(i+1.),f.x),f.y);} float bf(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*bn(p);p=p*2.03+7.1;a*=.5;}return r;}\n`;

export const peint = (g, c, fn) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); const p = g.attributes.position, a = new Float32Array(p.count * 3), q = new THREE.Color(), b = C(c); for (let i = 0; i < p.count; i++) { q.copy(b); fn?.(q, p.getX(i), p.getY(i), p.getZ(i)); q.toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export const pose = (g, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : V(...s))); return g; };
export const lathe = (pts, n = 40) => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), n);
// surface définie par une fonction (u, v entre 0 et 1) → [x, y, z]
export function nappe(f, nu = 12, nv = 4) { const p = [], uv = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }
export const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// ajoute des lignes aux shaders d'un matériau : { sommet, couleur, sortie, entete }
export function greffe(m, { sommet = '', couleur = '', sortie = '', entete = '' }) { m.onBeforeCompile = s => { Object.assign(s.uniforms, U); const tete = 'varying vec3 vM; uniform float uT,uNuit; uniform vec3 uHaut,uBas,uProf,uClair,uSol,uAstre;\n'; s.vertexShader = tete + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vec4 mo=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n mo=instanceMatrix*mo;\n#endif\n vM=(modelMatrix*mo).xyz;\n${sommet}`); s.fragmentShader = tete + BRUIT + entete + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + couleur).replace('#include <opaque_fragment>', sortie + '\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => sommet + couleur + sortie + entete; return m; }
// liseré de lumière sur les contours, comme une peau ou une feuille éclairée par derrière
export const LISERE = 'float fz=1.-max(dot(normalize(cameraPosition-vM),inverseTransformDirection(normal,viewMatrix)),0.); outgoingLight+=mix(uSol,uHaut,.25)*(.35+.65*max(inverseTransformDirection(normal,viewMatrix).y,0.))*fz*fz*fz*.55*(diffuseColor.rgb*.7+.3);';

/* ── Feuillages : petites cartes découpées, éclairées comme des volumes ── */
// planche de 4 dessins : feuilles, fleurs, rameau de saule, aiguilles longues
export const planche = () => toile(2048, 512, g => {
  g.scale(2, 2); const f = (x, y, a, l, w, t) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `hsl(0 0% ${t}%)`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -w, l, 0); g.quadraticCurveTo(0, w, -l, 0); g.fill(); g.strokeStyle = '#ffffff55'; g.lineWidth = 1; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore(); };
  for (let i = 0; i < 74; i++) { const a = rnd(0, 7), r = Math.sqrt(Math.random()) * 98, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; f(x, y, a + rnd(-.9, .9), rnd(14, 21), rnd(9, 14), rnd(76, 100)); }
  for (let i = 0; i < 40; i++) { const a = i * 2.4, r = Math.sqrt(i / 40) * 102, x = 384 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, s = rnd(.62, .86); for (let k = 0; k < 5; k++) { g.save(); g.translate(x, y); g.rotate(a + k * 1.257); g.fillStyle = `hsl(0 0% ${rnd(84, 100)}%)`; g.beginPath(); g.ellipse(13 * s, 0, 13 * s, 9.5 * s, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#f7a7a0'; g.beginPath(); g.arc(x, y, 3.4 * s, 0, 7); g.fill(); }
  for (const x of [592, 640, 688]) { g.strokeStyle = '#c8c8c8'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 4); g.lineTo(x, 236); g.stroke(); for (let y = 8; y < 244; y += 9) for (const s of [-1, 1]) f(x + s * 10, y + 6, PI / 2 - s * .55, 16, 7, rnd(76, 100)); }
  for (let i = 0; i < 80; i++) { const a = rnd(0, 7), r = Math.sqrt(Math.random()) * 86; f(896 + Math.cos(a) * r, 128 + Math.sin(a) * r, a + rnd(-.5, .5), rnd(22, 34), rnd(5, 8), rnd(72, 100)); }
});
const JOUR = V(-.62, .72, .3).normalize();
export class Feuilles {
  p = []; n = []; uv = []; c = []; s = []; ix = []; O = new THREE.Object3D(); v = V();
  carte(d, col, cas, l, h, souple) { const { O, v } = this, q = this.p.length / 3; O.updateMatrix(); for (const [a, b] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { v.set(a * l, b * h, 0).applyMatrix4(O.matrix); this.p.push(v.x, v.y, v.z); this.n.push(d.x, d.y, d.z); this.uv.push((cas + .01 + (a + .5) * .98) / 4, .01 + (b + .5) * .98); this.c.push(col.r, col.g, col.b); this.s.push(souple); } this.ix.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  // une couronne : boules [x, y, z, r] éclairées comme une seule masse, ombre froide dessous, lumière dessus ; N reçoit les cœurs pleins
  massif(L, n, taille, [bas, haut], cas = 0, souple = .05, N = null, fin = 2) {
    const a = C(bas), b = C(haut), q = C(0), m = V(), d = V(), { O } = this; let R = 0, w = 0; for (const [x, y, z, r] of L) { m.x += x * r; m.y += y * r; m.z += z * r; w += r; } m.divideScalar(w); for (const [x, y, z, r] of L) R = Math.max(R, Math.hypot(x - m.x, y - m.y, z - m.z) + r);
    const nor = (dx, dy, dz, x, y, z) => { const nx = dx * .6 + (x - m.x) / R * .7, ny = dy * .6 + (y - m.y) / R * .7 + .1, nz = dz * .6 + (z - m.z) / R * .6 + .1, k = Math.hypot(nx, ny, nz) || 1; return d.set(nx / k, ny / k, nz / k); };
    const ton = v => { const l = borne((v.x * JOUR.x + v.y * JOUR.y + v.z * JOUR.z) * .56 + .46); return q.copy(a).lerp(b, l * l * (3 - 2 * l)); }, tot = L.reduce((s, o) => s + o[3] ** 2, 0);
    for (const [x, y, z, r] of L) {
      if (N) { const g = new THREE.IcosahedronGeometry(r * .84, fin), p = g.attributes.position, e = g.attributes.normal, t = new Float32Array(p.count * 3); g.deleteAttribute('uv'); for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), v = nor(X / r, Y / r, Z / r, x + X, y + Y, z + Z); e.setXYZ(i, v.x, v.y, v.z); ton(v).multiplyScalar(.72).toArray(t, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(t, 3)); N.push(g.translate(x, y, z)); }
      for (let i = 0, k = Math.max(6, Math.round(n * r * r / tot)); i < k; i++) {
        const u = 1 - 1.78 * (i + .5) / k, h = i * 2.39996 + x, s = Math.sqrt(Math.max(0, 1 - u * u)), dx = Math.cos(h) * s, dz = Math.sin(h) * s, e = r * rnd(.84, 1.03); if (dz < -.55) continue; const X = x + dx * e, Y = y + u * e, Z = z + dz * e; if (L.some(o => o[3] !== r && Math.hypot(X - o[0], Y - o[1], Z - o[2]) < o[3] * .72)) continue;
        O.position.set(X, Y, Z); O.lookAt(X + dx * .7 + rnd(-.5, .5), Y + u * .7 + rnd(-.5, .5), Z + dz * .7 + .85); O.rotateZ(rnd(0, 6.3)); const v = nor(dx, u, dz, X, Y, Z), l = taille * rnd(.75, 1.2); ton(v).multiplyScalar(rnd(.88, 1.14)); this.carte(v, q, cas, l, l, souple); }
    }
  }
  // un rameau souple qui retombe : trois morceaux de plus en plus droits
  rameau(x, y, z, a, long, larg, col, cas = 2) {
    const S = 4, c = Math.cos(a), s = Math.sin(a), q = this.p.length / 3; for (let i = 0; i <= S; i++) { const u = i / S, r = (1 - (1 - u) ** 2.4) * long * .2, h = -long * u ** 1.25, w = larg * (1 - u * .35) / 2; for (const k of [-1, 1]) { this.p.push(x + c * r - s * k * w, y + h, z + s * r + c * k * w); this.n.push(c * .8, .45, s * .8); this.uv.push((cas + .06 + (k + 1) * .44) / 4, .985 - u * .97); const t = .72 + .42 * u; this.c.push(col.r * t, col.g * t, col.b * t); this.s.push(.26 * u * u); } if (i) { const b = q + i * 2; this.ix.push(b - 2, b - 1, b, b, b - 1, b + 1); } }
  }
  fini() { const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.uv, 2); f('color', this.c, 3); f('souple', this.s, 1); g.setIndex(this.ix); return g; }
}

/* ── Fourrure : la forme est redessinée en couches de plus en plus larges, trouées comme des poils (un seul dessin par morceau) ── */
export const POIL = { couches: 16 };
export function fourrure(mesh, { long = .045, dens = 60, clair = '#fff2b0', teinte = '#ffd23f', grain = null, peigne = [0, -.4, 0] } = {}) {
  const src = mesh.geometry, n = POIL.couches, g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const k of ['position', 'normal', 'color', 'grain']) if (src.attributes[k]) g.setAttribute(k, src.attributes[k]);
  if (!g.attributes.grain) { const p = src.attributes.position, a = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); a.set([x, y, z, grain ? grain(x, y, z) : 1], i * 4); } g.setAttribute('grain', new THREE.BufferAttribute(a, 4)); }
  g.setAttribute('couche', new THREE.InstancedBufferAttribute(hauteurs(n), 1)); g.instanceCount = n;
  const m = greffe(new THREE.MeshStandardMaterial({ color: teinte, roughness: .9, envMapIntensity: .6 }), { sortie: LISERE }), base = m.onBeforeCompile; m.onBeforeCompile = s => { base(s); s.uniforms.uP = { value: new THREE.Vector4(long, dens, 0, 0) }; s.uniforms.uK = { value: C(clair) }; s.uniforms.uG = { value: V(...peigne) };
    s.vertexShader = 'attribute float couche; attribute vec4 grain; varying float vC; varying vec4 vG; uniform vec4 uP; uniform vec3 uG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vC=couche; vG=grain; transformed+=(normalize(normal+1e-5)+uG*couche*couche)*couche*uP.x*grain.w;');
    s.fragmentShader = `varying float vC; varying vec4 vG; uniform vec4 uP; uniform vec3 uK;
vec3 hp(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 vec3 w=vG.xyz*uP.y; w+=.55*sin(w.yzx*.37+1.7)+.3*sin(w.zxy*.83); vec3 q=w, c=floor(q), h=hp(c); float d=length(fract(q)-.5-(h-.5)*.55), t=.3+.7*h.x; if(vG.w<.05||d>.62*(1.-vC/t)) discard;
 diffuseColor.rgb=diffuseColor.rgb*(.6+.75*vC)*(.8+.4*h.y)+uK*vC*vC*.09;`); };
  m.customProgramCacheKey = () => 'poil'; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 2; o.layers.set(1); mesh.add(o); return o;
}
