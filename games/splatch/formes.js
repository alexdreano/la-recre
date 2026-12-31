// Formes de base de « Splatch » et classe Element : un objet du monde, blanc au départ, qui s'éveille quand il est assez peint.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { mergeVertices } from '../../commun/rendu/souder.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { deplier } from './peinture.js';
export { THREE };
export const PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mel = (a, b, k) => a + (b - a) * k, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const COUL = ['#ff2e5b', '#ff8a14', '#ffd21a', '#27c95e', '#12a8ff', '#7b4bff', '#ff6fcb'];

const propre = g => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g.index ? g : mergeVertices(g, 1e-3); };
// recolle les normales d'une forme déformée, pour qu'aucune couture ne se voie
export function lisse(g) { g.computeVertexNormals(); const P = g.attributes.position, N = g.attributes.normal, M = new Map(); for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 500)).join(); let s = M.get(k); if (!s) M.set(k, s = { v: V(), l: [] }); s.v.add(new THREE.Vector3().fromBufferAttribute(N, i)); s.l.push(i); } for (const { v, l } of M.values()) { v.normalize(); for (const i of l) N.setXYZ(i, v.x, v.y, v.z); } return g; }
export const deforme = (g, f) => { const P = g.attributes.position, v = V(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); f(v); P.setXYZ(i, v.x, v.y, v.z); } return lisse(g); };
// finesse des formes : réduite sur téléphone
let F = 1; export const alleger = k => { F = k; }; const seg = (n, m = 8) => Math.max(m, Math.round(n * F));
export const boule = (r, sx = 1, sy = 1, sz = 1, n = 28) => { n = seg(n); const g = new THREE.SphereGeometry(r, n, Math.round(n * .7)); if (sx !== 1 || sy !== 1 || sz !== 1) g.scale(sx, sy, sz); return g; };
export const boite = (w, h, d, r = .08) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const tour = (pts, n = 36) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
// cylindre ou cône aux bords ronds, posé sur y = 0
export const fut = (r1, r2, h, b = .06, n = 32) => { const p = [[0, 0]]; b = Math.min(b, h / 2, r1 * .9, Math.max(r2, .02) * .9); for (let i = 0; i <= 4; i++) { const a = i / 4 * PI / 2; p.push([r1 - b + Math.sin(a) * b, b - Math.cos(a) * b]); } for (let i = 0; i <= 4; i++) { const a = i / 4 * PI / 2; p.push([Math.max(0, r2 - b) + Math.cos(a) * b, h - b + Math.sin(a) * b]); } p.push([0, h]); return tour(p, n); };
export const tige = (pts, r, n = 24, m = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), seg(n, 4), r, seg(m, 5));
export const anneau = (R, r, n = 40) => new THREE.TorusGeometry(R, r, 9, seg(n, 12));
export const pilule = (r, l, n = 16) => new THREE.CapsuleGeometry(r, l, 8, n);
export const plaque = (s, d, b = .06, n = 10) => { const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: n }); g.translate(0, 0, -d / 2); return toCreasedNormals(g, .7); };
export const contour = (pts, ferme = true) => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); if (ferme) s.closePath(); return s; };
export const formeEtoile = (n, R, r) => { const s = new THREE.Shape(), P = Array.from({ length: n * 2 }, (_, i) => { const a = i / n * PI + PI / 2, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; }), m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; s.moveTo(...m(P.at(-1), P[0])); P.forEach((p, i) => s.quadraticCurveTo(...p, ...m(p, P[(i + 1) % P.length]))); return s; };
// boule moutonneuse : n bosses régulières
export const nuee = (r, n, h, sx = 1, sy = 1, sz = 1, m0 = 44) => { const m = seg(m0, 16); const D = Array.from({ length: n }, (_, i) => { const y = 1 - (i + .5) / n * 2, a = i * 2.39996, k = Math.sqrt(1 - y * y); return V(Math.cos(a) * k, y, Math.sin(a) * k); }), d = V(), l = 2.25 / Math.sqrt(n); return deforme(new THREE.SphereGeometry(r, m, Math.round(m * .7)), v => { d.copy(v).normalize(); let b = 0; for (const q of D) b = Math.max(b, 1 - (Math.acos(borne(d.dot(q), -1, 1)) / l) ** 2); v.multiplyScalar(1 + h * Math.sqrt(b)); v.x *= sx; v.y *= sy; v.z *= sz; }); };

// une forme dessinée à l'envers (volume négatif) est retournée
function alendroit(g) { const P = g.attributes.position, N = g.attributes.normal, I = g.index, o = V(), a = V(), b = V(), c = V(); let v = 0; for (let i = 0; i < P.count; i++) o.add(a.fromBufferAttribute(P, i)); o.divideScalar(P.count); for (let i = 0; i < I.count; i += 3) { a.fromBufferAttribute(P, I.getX(i)).sub(o); b.fromBufferAttribute(P, I.getX(i + 1)).sub(o); c.fromBufferAttribute(P, I.getX(i + 2)).sub(o); v += a.dot(b.cross(c)); } if (v >= 0) return; for (let i = 0; i < I.count; i += 3) { const q = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, q); } for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); }

const NOIR = new THREE.MeshStandardMaterial({ color: 0x1c1930, roughness: .18 }), BLANC = new THREE.Color(.92, .92, .935), NUIT = new THREE.Color(0), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler();
const gOeil = new THREE.SphereGeometry(1, 16, 12);
export class Element {
  constructor(type) { this.type = type; this.g = new THREE.Group(); this.corps = new THREE.Group(); this.g.add(this.corps); this.tas = new Map(); this.yeux = []; this.details = []; this.meshes = []; this.seuil = .5; this.k = 0; this.v = 0; this.t = 0; this.eveille = false; this.choc = 0; this.vc = 0; this.a = Math.random() * 6; this.coups = new Map(); this.pivots = []; }
  // ajoute une forme peignable : f(géométrie, position, rotation, échelle, pivot)
  f(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, dans = this.corps) { g = propre(g); g.applyMatrix4(M4.compose(V(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s))); alendroit(g); let t = this.tas.get(dans); if (!t) this.tas.set(dans, t = { p: [], n: [], i: [] }); const b = t.p.length / 3, { position: P, normal: N } = g.attributes; for (let i = 0; i < P.count; i++) { t.p.push(P.getX(i), P.getY(i), P.getZ(i)); t.n.push(N.getX(i), N.getY(i), N.getZ(i)); } for (let i = 0; i < g.index.count; i++) t.i.push(g.index.getX(i) + b); g.dispose(); return this; }
  pivot(x = 0, y = 0, z = 0, dans = this.corps) { const p = new THREE.Group(); p.position.set(x, y, z); dans.add(p); this.pivots.push(p); return p; }
  // yeux : fermés (un trait) pendant le sommeil, ouverts à l'éveil
  oeil(x, y, z, r, dans = this.corps, rx = 0, ry = 0) { const o = new THREE.Mesh(gOeil, NOIR); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.r = r; dans.add(o); const b = new THREE.Mesh(gOeil, Element.reflet); b.position.set(.28, .38, .62); b.scale.set(.3, .3, .3); o.add(b); this.yeux.push(o); return this; }
  // petite pièce qui prend toute seule sa couleur à l'éveil (fenêtre, fruit, lampe) ; pousse : invisible avant
  detail(g, coul, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, lueur = 0, pousse = false, dans = this.corps } = {}) { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: BLANC, roughness: .4 })); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; dans.add(m); this.details.push({ m, c: new THREE.Color(coul), lueur, pousse }); return m; }
  finir(P, S) { this.mat = P.matiere(); for (const [g, t] of this.tas) { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(t.p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(t.n, 3)); o.setIndex(t.i); const m = new THREE.Mesh(deplier(o), this.mat); o.dispose(); m.castShadow = m.receiveShadow = true; m.el = this; m.userData = { mince: this.mince, finesse: this.finesse }; g.add(m); this.meshes.push(m); } this.tas = null; this.base = this.g.position.clone(); this.quat = this.g.quaternion.clone(); this.taille = this.g.scale.x; this.anim?.(0, 0, 0, null); this.habille(); S.add(this.g); return this; }
  get total() { return this.n ||= this.meshes.reduce((s, m) => s + m.pts.length, 0); }
  get part() { let n = 0; for (const m of this.meshes) for (const q of m.pts) if (q.ok) n++; return this.total ? n / this.total : 1; }
  // place dans le monde d'un point donné en coordonnées de la forme
  ou(x, y, z, dans = this.corps) { return dans.localToWorld(V(x, y, z)); }
  habille() { const k = borne(this.k); for (const o of this.yeux) o.scale.set(o.r, o.r * mel(.16, 1, k) * (this.cligne || 1), o.r * .6), o.children[0].visible = k > .5; for (const { m, c, lueur, pousse } of this.details) { m.material.color.copy(BLANC).lerp(c, k); if (lueur) m.material.emissive.copy(NUIT).lerp(c, k * lueur); if (pousse) { m.visible = this.k > .02; m.scale.setScalar(Math.max(.01, this.k)); } } }
  tick(dt, monde) {
    this.vc += (-this.choc * 210 - this.vc * 11) * dt; this.choc += this.vc * dt; // rebond d'un coup reçu
    if (this.eveille) { this.t += dt; this.v += ((1 - this.k) * 60 - this.v * 7) * dt; this.k += this.v * dt; const b = (this.t + this.a) % 4.1; this.cligne = b < .14 ? .15 : 1; if (this.t < 2.5 || this.yeux.length) this.habille(); }
    if (this.eveille || Math.abs(this.choc) > .001 || this.bouge) { this.anim?.(this.k, this.t, dt, monde); this.bouge = Math.abs(this.choc) > .001; }
    const c = this.choc + (this.appel || 0); this.corps.scale.set(1 + c * .5, 1 - c, 1 + c * .5);
  }
}
Element.reflet = new THREE.MeshBasicMaterial({ color: 0xffffff });
