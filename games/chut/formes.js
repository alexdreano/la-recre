// Outils communs au décor et aux animaux de « Chut » : matières, maquettes fusionnées, tubes souples.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { couches as hauteurs } from '../../commun/rendu/couches.js';
export { THREE };
export const PI = Math.PI, C = c => new THREE.Color(c), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mel = (a, b, t) => a + (b - a) * t, doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/* ── Matières : un liseré de lune souligne tous les contours ── */
export const LUNE = { value: C('#8fb4ff') };
export function matiere(o = {}) {
  const { lisere = .5, base = 'MeshStandardMaterial', ...r } = o, m = new THREE[base]({ roughness: .72, ...r });
  m.onBeforeCompile = s => { s.uniforms.uLune = LUNE; s.fragmentShader = 'uniform vec3 uLune;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `float fz=1.-max(dot(normalize(vViewPosition),normal),0.); vec3 nM=inverseTransformDirection(normal,viewMatrix); outgoingLight+=uLune*(.3+.7*max(nM.y,0.))*fz*fz*fz*${lisere.toFixed(2)}*(diffuseColor.rgb*.7+.3);\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'chut' + base + lisere; return m;
}

/* ── Fourrure : la forme est redessinée en couches de plus en plus larges, trouées comme des poils (un seul dessin par morceau) ── */
export const POIL = { couches: 16 };
export function fourrure(mesh, { long = .045, dens = 60, clair = '#8f96d8', grain = null, peigne = [0, -.4, 0] } = {}) {
  const src = mesh.geometry, n = POIL.couches, g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const k of ['position', 'normal', 'color', 'grain']) if (src.attributes[k]) g.setAttribute(k, src.attributes[k]);
  if (!g.attributes.grain) { const p = src.attributes.position, a = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); a.set([x, y, z, grain ? grain(x, y, z) : 1], i * 4); } g.setAttribute('grain', new THREE.BufferAttribute(a, 4)); }
  g.setAttribute('couche', new THREE.InstancedBufferAttribute(hauteurs(n), 1)); g.instanceCount = n;
  const m = matiere({ vertexColors: true, roughness: .9, lisere: 1.6 }), base = m.onBeforeCompile; m.onBeforeCompile = s => { base(s); s.uniforms.uP = { value: new THREE.Vector4(long, dens, 0, 0) }; s.uniforms.uK = { value: C(clair) }; s.uniforms.uG = { value: V(...peigne) };
    s.vertexShader = 'attribute float couche; attribute vec4 grain; varying float vC; varying vec4 vG; uniform vec4 uP; uniform vec3 uG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vC=couche; vG=grain; transformed+=(normalize(normal+1e-5)+uG*couche*couche)*couche*uP.x*grain.w;');
    s.fragmentShader = `varying float vC; varying vec4 vG; uniform vec4 uP; uniform vec3 uK;
vec3 hp(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 vec3 w=vG.xyz*uP.y; w+=.55*sin(w.yzx*.37+1.7)+.3*sin(w.zxy*.83); vec3 q=w, c=floor(q), h=hp(c); float d=length(fract(q)-.5-(h-.5)*.55), t=.3+.7*h.x; if(vG.w<.05||d>.62*(1.-vC/t)) discard;
 diffuseColor.rgb=diffuseColor.rgb*(.6+.75*vC)*(.8+.4*h.y)+uK*vC*vC*.09;`); };
  m.customProgramCacheKey = () => 'poil'; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 2; o.userData.poil = true; mesh.add(o); return o;
}

/* ── Maquette : on empile des formes colorées, tout est fusionné en deux objets (mat et lumineux) ── */
const O = new THREE.Object3D(), M4 = new THREE.Matrix4();
export class Maquette {
  s = []; l = []; base = new THREE.Matrix4();
  poser(x = 0, y = 0, z = 0, ry = 0, e = 1) { O.position.set(x, y, z); O.rotation.set(0, ry, 0); O.scale.setScalar(e); O.updateMatrix(); this.base.copy(O.matrix); return this; }
  geo(g, x, y, z, c, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, lum = 0, deg = null, fn = null, face = null } = {}) {
    g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const p = g.attributes.position, a = new Float32Array(p.count * 3), q = C(c), d = deg && C(deg), t = C(0); if (d) g.computeBoundingBox();
    for (let i = 0; i < p.count; i++) { t.copy(q); if (d) t.lerp(d, (p.getY(i) - g.boundingBox.min.y) / (g.boundingBox.max.y - g.boundingBox.min.y)); fn?.(t, p.getX(i), p.getY(i), p.getZ(i)); if (face) { const j = i - i % 3, m = k => (p.array[j * 3 + k] + p.array[j * 3 + 3 + k] + p.array[j * 3 + 6 + k]) / 3; face(t, m(0), m(1), m(2)); } if (lum) t.multiplyScalar(lum); t.toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.scale.set(sx, sy, sz); O.updateMatrix(); g.applyMatrix4(M4.multiplyMatrices(this.base, O.matrix)); (lum ? this.l : this.s).push(g); return this;
  }
  // y est toujours le dessous de la forme (sauf boule et tore : leur centre)
  boite(l, h, p, x, y, z, c, o = {}) { const r = Math.min(o.r ?? .06, l / 2.05, h / 2.05, p / 2.05); return this.geo(new RoundedBoxGeometry(l, h, p, o.n ?? 1, r), x, y + h / 2, z, c, o); }
  cyl(r1, r2, h, x, y, z, c, o = {}) { return this.geo(new THREE.CylinderGeometry(r2, r1, h, o.n ?? 20, 1, !!o.ouvert), x, y + h / 2, z, c, o); }
  boule(r, x, y, z, c, o = {}) { return this.geo(new THREE.SphereGeometry(r, o.n ?? 16, (o.n ?? 16) * .7 | 0), x, y, z, c, o); }
  tour(pts, x, y, z, c, o = {}) { return this.geo(new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), o.n ?? 24), x, y, z, c, o); }
  tore(r, e, x, y, z, c, o = {}) { return this.geo(new THREE.TorusGeometry(r, e, 8, o.n ?? 24), x, y, z, c, o); }
  fil(pts, e, c, o = {}) { return this.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), o.n ?? 12, e, 6), 0, 0, 0, c, o); }
  fini({ mat, lum, ombre = true, pied = false }) {
    const g = new THREE.Group();
    for (const [L, m, om] of [[this.s, mat, ombre], [this.l, lum, false]]) { if (!L.length) continue; const q = mergeGeometries(L); L.forEach(x => x.dispose()); // le bas des objets est un peu plus sombre
      if (pied && m === mat) { const p = q.attributes.position, c = q.attributes.color; for (let i = 0; i < p.count; i++) { const k = .62 + .38 * doux(0, .75, p.getY(i)); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * (k * .85 + .15)); } }
      const o = new THREE.Mesh(q, m); o.castShadow = om; o.receiveShadow = om; g.add(o); }
    this.s = []; this.l = []; return g;
  }
}

/* ── Tube souple : une suite de points et de rayons, redessinée à chaque image (corps, pattes, queues) ── */
const cat = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export class Tube {
  constructor(mat, n, k, couleur, ref = [0, 1, 0]) {
    this.n = n; this.k = k; this.ref = ref; const N = (n + 1) * (k + 1), g = this.g = new THREE.BufferGeometry(), ix = []; for (const a of ['position', 'normal', 'color']) g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } g.setIndex(ix); this.teindre(couleur);
    { const a = new Float32Array(N * 4); for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const f = j / k * 2 * PI; a.set([Math.cos(f) * .14, Math.sin(f) * .14, i / n * .85, doux(0, .06, i / n) * doux(1, .9, i / n)], (i * (k + 1) + j) * 4); } g.setAttribute('grain', new THREE.BufferAttribute(a, 4)); } // place des poils
    this.m = new THREE.Mesh(g, mat); this.m.castShadow = true; this.m.frustumCulled = false; this.c = new Float32Array((n + 1) * 4);
  }
  // couleur(q, u, v, haut) : u le long du tube, v autour ; haut vaut 1 sur le dessus, -1 dessous
  teindre(f) { const q = C(0), a = this.g.attributes.color; for (let i = 0; i <= this.n; i++) for (let j = 0; j <= this.k; j++) { f(q, i / this.n, j / this.k, Math.cos(j / this.k * 2 * PI)); a.setXYZ(i * (this.k + 1) + j, q.r, q.g, q.b); } a.needsUpdate = true; }
  // P : [x, y, z, rayon, aplatissement] ; les bouts sont arrondis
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
// genou : point milieu d'une patte pliée, vers l'avant (sens 1) ou l'arrière (-1)
export function genou(a, b, l, sens) { const dy = b[1] - a[1], dz = b[2] - a[2], dx = b[0] - a[0], d = Math.hypot(dx, dy, dz), h = Math.sqrt(Math.max(0, l * l - d * d / 4)), n = Math.hypot(dy, dz) || 1; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sens * h * dz / n, (a[2] + b[2]) / 2 - sens * h * dy / n]; }

/* ── Signes qui montent au-dessus des têtes : Z, !, ?, cœurs, étoiles ── */
const signes = {}; export function signe(t, c) { return signes[t + c] ||= new THREE.SpriteMaterial({ depthWrite: false, depthTest: false, transparent: true, map: toile(128, 128, g => { g.font = `900 ${t.length > 1 ? 60 : 104}px Grandstander, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 18; g.strokeStyle = '#1b1a52'; g.strokeText(t, 64, 70); g.fillStyle = c; g.fillText(t, 64, 70); }) }); }
export class Signes {
  L = []; constructor(S) { this.S = S; }
  lancer(t, c, x, y, z, { taille = .55, vx = 0, vy = .8, duree = 1.4, zig = 0 } = {}) { const s = new THREE.Sprite(signe(t, c).clone()); s.renderOrder = 30; s.position.set(x, y, z); s.scale.setScalar(.001); this.S.add(s); this.L.push({ s, t: 0, taille, vx, vy, duree, zig, x }); }
  tick(dt) { for (const p of [...this.L]) { p.t += dt; const u = p.t / p.duree; if (u >= 1) { this.S.remove(p.s); p.s.material.dispose(); this.L.splice(this.L.indexOf(p), 1); continue; } p.x += p.vx * dt; p.s.position.x = p.x + Math.sin(p.t * 4) * p.zig; p.s.position.y += p.vy * dt * (1 - u * .5); p.s.scale.setScalar(p.taille * Math.min(1, u * 7) * (1 + .25 * Math.max(0, 1 - Math.abs(u * 7 - 1)))); p.s.material.opacity = Math.min(1, (1 - u) * 3); } }
  vider() { for (const p of this.L) { this.S.remove(p.s); p.s.material.dispose(); } this.L = []; }
}
