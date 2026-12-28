// « Fonce » : plumes et poils en couches, membres souples, yeux. Tout ce qui sert à fabriquer les coureurs.
import { THREE, mergeGeometries, PI, C, V, doux, borne, greffe, LISERE, boule, tour, tube, pave, cone, pose, peint, Tas, leger } from './formes.js';
import { couches as hauteurs } from '../../commun/rendu/couches.js';

export const PEAU = greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, envMapIntensity: .6, side: 2 }), { sortie: LISERE, droit: true });
export const LUIT = greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .1, envMapIntensity: 1.3 }), { sortie: 'outgoingLight+=diffuseColor.rgb*.12;', droit: true });
const ecrit = (g, m, ombre = true) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.castShadow = ombre; q.receiveShadow = true; return q; };
export const solide = (f, m = PEAU, ombre = true) => { const T = new Tas(); f(T); return ecrit(mergeGeometries(T.l), m, ombre); };

// une boule de poils : [centre], [rayons], couleur, retouche(q, x, y, z), longueur des poils (x, y, z) entre 0 et 1
export function pelote(p, r, c, fn, dru, rot = [0, 0, 0], n = 26) {
  const g = new THREE.SphereGeometry(1, n, Math.round(n * .7)); g.deleteAttribute('uv'); g.scale(...r); const a = g.attributes.position, N = a.count, k = new Float32Array(N * 3), q = C(c), b = C(c), gr = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i); q.copy(b); fn?.(q, x / r[0], y / r[1], z / r[2]); q.toArray(k, i * 3); gr.set([x + p[0] * 3, y + p[1] * 3, z + p[2] * 3, dru ? dru(x / r[0], y / r[1], z / r[2]) : 1], i * 4); }
  g.setAttribute('color', new THREE.BufferAttribute(k, 3)); g.setAttribute('grain', new THREE.BufferAttribute(gr, 4)); return pose(g, p, rot);
}
const ENT = 'varying float vC; varying vec4 vG; uniform vec2 uP; vec3 hp(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }';
export function poils(mesh, { long = .05, dens = 70, couches = leger ? 8 : 13, peigne = [0, -.5, .5] } = {}) {
  const src = mesh.geometry, g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const k of ['position', 'normal', 'color', 'grain']) g.setAttribute(k, src.attributes[k]);
  g.setAttribute('couche', new THREE.InstancedBufferAttribute(hauteurs(couches), 1)); g.instanceCount = couches;
  const m = greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, envMapIntensity: .6, alphaToCoverage: true }), { droit: true, sortie: LISERE, uni: { uP: { value: new THREE.Vector2(long, dens) }, uG: { value: V(...peigne) } }, enteteV: 'attribute float couche; attribute vec4 grain; varying float vC; varying vec4 vG; uniform vec2 uP; uniform vec3 uG;', sommet: 'vC=couche; vG=grain; mo.xyz+=mat3(modelMatrix)*((normalize(normal+1e-5)+uG*couche*couche)*couche*uP.x*grain.w);', entete: ENT,
    couleur: 'vec3 w=vG.xyz*uP.y; w+=.55*sin(w.yzx*.37+1.7)+.3*sin(w.zxy*.83); vec3 h=hp(floor(w)); float d=length(fract(w)-.5-(h-.5)*.55), t=.3+.7*h.x, br=.6*(1.-vC/t)-d; diffuseColor.a=clamp(br/max(fwidth(br),.02)+.5,0.,1.)*step(.05,vG.w); if(diffuseColor.a<.08) discard; diffuseColor.rgb*=(.66+.5*vC)*(.9+.2*h.y);' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; mesh.add(o); return o;
}
export function velu(L, o) { const m = ecrit(L.length > 1 ? mergeGeometries(L) : L[0], PEAU); if (o) poils(m, o); return m; }

// tube souple redessiné à chaque image : cou, pattes, queue. P : [[x, y, z, rayon], …]
const cat = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export class Tube {
  constructor(n, k, couleur, { ref = [1, 0, 0], gros = .12, long = 1, poil = null } = {}) {
    this.n = n; this.k = k; this.ref = ref; const N = (n + 1) * (k + 1), g = this.g = new THREE.BufferGeometry(), ix = []; for (const a of ['position', 'normal', 'color']) g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } g.setIndex(ix);
    const q = C(0), c = g.attributes.color, r = new Float32Array(N * 4); for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const f = j / k * 2 * PI, e = i * (k + 1) + j; couleur(q, i / n, Math.cos(f), Math.sin(f)); c.setXYZ(e, q.r, q.g, q.b); r.set([Math.cos(f) * gros, Math.sin(f) * gros, i / n * long, 1], e * 4); } g.setAttribute('grain', new THREE.BufferAttribute(r, 4));
    this.m = ecrit(g, PEAU); this.c = new Float32Array((n + 1) * 4); if (poil) poils(this.m, poil);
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
// milieu d'un membre plié, du côté de vz (devant : -1, derrière : 1)
export function pli(a, b, l, vz) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dy, dz) || 1, h = Math.sqrt(Math.max(0, l * l - d * d)) / 2, k = vz * dz / d / d; let x = -dx * k, y = -dy * k, z = vz - dz * k; const n = Math.hypot(x, y, z) || 1; return [(a[0] + b[0]) / 2 + x / n * h, (a[1] + b[1]) / 2 + y / n * h, (a[2] + b[2]) / 2 + z / n * h]; }

// un œil brillant qui regarde vers -z ; .clin(0 ouvert, 1 fermé)
export function oeil(r, iris, peau, cils = false) {
  const G = new THREE.Group(), cap = (k, a, s = 1) => new THREE.SphereGeometry(r * k, 20, 8, 0, PI * 2, 0, a).rotateX(-PI / 2);
  G.add(solide(T => { T.p(boule(r, 20), '#fffdf8', [0, 0, 0]); T.p(cap(1.012, .9), iris, [0, 0, 0], { fn: (q, x, y) => { q.offsetHSL(0, 0, y > 0 ? -.12 : .1); } }); T.p(cap(1.024, .6), '#1a0f1c', [0, 0, 0]); T.p(boule(r * .2, 8), '#ffffff', [-r * .3, r * .36, -r * .9]); T.p(boule(r * .1, 6), '#ffffff', [r * .26, -r * .24, -r * .95]); }, LUIT, false));
  const P = solide(T => { T.p(new THREE.SphereGeometry(r * 1.07, 20, 9, 0, PI * 2, 0, PI / 2), peau, [0, 0, 0]); if (cils) for (const a of [-.7, -.25, .2, .65]) T.p(tube([[Math.sin(a) * r * 1.04, 0, -Math.cos(a) * r * 1.04], [Math.sin(a) * r * 1.3, r * .08, -Math.cos(a) * r * 1.3], [Math.sin(a) * r * 1.5, r * .3, -Math.cos(a) * r * 1.42]], r * .055, 5, 5), '#2a1830', [0, 0, 0]); }, PEAU, false); G.add(P);
  G.clin = k => { P.rotation.x = .98 - 2.42 * k; }; G.clin(0); return G;
}
// une basket ; la semelle est à y = 0, la pointe vers -z
export const basket = (c, c2 = '#ffffff') => solide(T => {
  T.p(pave(.19, .05, .4, .024), '#fffaf0', [0, 0, -.06]); T.p(pave(.17, .012, .36, .005), c2, [0, -.006, -.06]); const b = boule(1, 18, 12); T.p(b.clone(), c, [0, .085, -.12], { s: [.088, .075, .155] }); T.p(b.clone(), c, [0, .12, .045], { s: [.083, .115, .1] }); T.p(b.clone(), '#fffaf0', [0, .075, -.215], { s: [.078, .055, .07] });
  for (const s of [-1, 1]) T.p(pave(.012, .035, .13, .005), c2, [s * .084, .085, -.02], { r: [.5, 0, 0] }); for (let i = 0; i < 3; i++) T.p(pave(.1, .012, .02, .005), '#ffffff', [0, .148 - i * .011, -.06 - i * .045], { r: [-.25, 0, 0] }); T.p(new THREE.TorusGeometry(.07, .018, 6, 16).rotateX(PI / 2), c2, [0, .205, .045]); T.p(pave(.05, .07, .02, .008), c2, [0, .14, .14]);
});
