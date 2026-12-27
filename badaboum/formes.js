// Outils communs aux objets et au décor de « Badaboum » : formes arrondies, couleurs peintes sur les sommets, feuillages.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE, mergeGeometries };
export const PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), C = c => new THREE.Color(c), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// hasard répétable, pour que le décor soit toujours le même
export const graine = n => () => (n = (n * 16807) % 2147483647) / 2147483647;

// pavé aux bords ronds, assez découpé pour porter des dessins
export function pave(w, h, d, r = .08, m = 1, k = 4) {
  r = Math.min(r, w / 2, h / 2, d / 2); const n = 2 * k + m, g = new THREE.BoxGeometry(w, h, d, n, n, n), p = g.attributes.position, q = g.attributes.normal, a = V(), b = V(), T = [w, h, d].map(L => Array.from({ length: n + 1 }, (_, i) => i <= k ? -L / 2 + r * (1 - Math.tan((1 - i / k) * PI / 4)) : i >= n - k ? L / 2 - r * (1 - Math.tan((1 - (n - i) / k) * PI / 4)) : -L / 2 + r + (L - 2 * r) * (i - k) / m)), f = (v, L, t) => t[Math.round((v / L + .5) * n)];
  for (let i = 0; i < p.count; i++) { a.set(f(p.getX(i), w, T[0]), f(p.getY(i), h, T[1]), f(p.getZ(i), d, T[2])); b.set(borne(a.x, r - w / 2, w / 2 - r), borne(a.y, r - h / 2, h / 2 - r), borne(a.z, r - d / 2, d / 2 - r)); a.sub(b).normalize(); q.setXYZ(i, a.x, a.y, a.z); b.addScaledVector(a, r); p.setXYZ(i, b.x, b.y, b.z); }
  return g;
}
export const boule = (x, y = x, z = x, n = 24) => { const g = new THREE.SphereGeometry(1, n, Math.round(n * .7)); g.scale(x, y, z); return g; };
export const rouleau = (r, h, R = r, n = 32) => new THREE.CylinderGeometry(r, R, h, n);
export const tourne = (pts, n = 40, a = 0, l = 2 * PI) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n, a, l);
export const tuyau = (pts, r, n = 24, ferme = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), ferme), n, r, 10, ferme);
export const anneau = (R, r, n = 40, arc = 2 * PI) => new THREE.TorusGeometry(R, r, 10, n, arc);
export function decoupe(pts, e, bord = .05) { const s = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: e - 2 * bord, bevelEnabled: bord > 0, bevelSize: bord, bevelThickness: bord, bevelSegments: 4, curveSegments: 16, bevelOffset: -bord }); g.translate(0, 0, -e / 2 + bord); return g; }

export const peint = (g, c, fn) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); const p = g.attributes.position, a = new Float32Array(p.count * 3), q = C(0), b = C(c); for (let i = 0; i < p.count; i++) { q.copy(b); const o = fn?.(p.getX(i), p.getY(i), p.getZ(i), q); if (o) q.set(o); q.toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const EU = new THREE.Euler(), QU = new THREE.Quaternion(), MA = new THREE.Matrix4();
export const pose = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => g.applyMatrix4(MA.compose(V(x, y, z), QU.setFromEuler(EU.set(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : V(...s)));

// lumière rasante douce sur les contours, comme un jouet bien éclairé
export const LUEUR = { value: C('#ffffff') };
export const lisere = (m, f = .3) => { m.onBeforeCompile = s => { s.uniforms.uLueur = LUEUR; s.fragmentShader = 'uniform vec3 uLueur;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `float fz=1.-max(dot(normal,normalize(vViewPosition)),0.); outgoingLight+=uLueur*fz*fz*fz*${f.toFixed(2)}*(.35+.65*diffuseColor.rgb);\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'l' + f; return m; };
export const MAT = {
  mat: lisere(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, envMapIntensity: .8 }), .34),
  laque: lisere(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .36, clearcoat: .9, clearcoatRoughness: .12 }), .16),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: .92, envMapIntensity: 1.3 }),
  double: lisere(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .4, clearcoat: .7, clearcoatRoughness: .15, side: THREE.DoubleSide }), .16),
};
// dessins nets, calculés par pixel dans le repère de l'objet : taches de la vache, couette, tapis de l'éléphant
const dessin = (corps, f = .34) => { const m = lisere(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, envMapIntensity: .8 }), f), avant = m.onBeforeCompile; m.onBeforeCompile = s => { avant(s); s.vertexShader = 'varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;'); s.fragmentShader = 'varying vec3 vL; float bord(float d){float e=fwidth(d)+.002;return smoothstep(e,-e,d);}\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + corps); }; m.customProgramCacheKey = () => corps; return m; };
MAT.vache = dessin(`vec2 q=vL.xy; float d=9.; vec3 T[6]; T[0]=vec3(-.78,1.36,.36); T[1]=vec3(-.2,.9,.25); T[2]=vec3(.32,1.5,.36); T[3]=vec3(.78,.98,.2); T[4]=vec3(-1.08,.84,.22); T[5]=vec3(-.24,1.72,.16); if(vL.z<0.) q.x=-q.x-.1; for(int i=0;i<6;i++){ vec2 e=q-T[i].xy; float a=atan(e.y,e.x); d=min(d,length(e)-T[i].z*(1.+.16*sin(a*3.+float(i)*2.)+.08*sin(a*5.+float(i)))); } diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.034,.02),bord(d));`);
MAT.couette = dessin(`vec2 q=vec2(vL.x+.6,vL.z+(vL.y-.77)*sign(-vL.z)*-1.); vec2 c=floor(q*3.2), r=fract(q*3.2)-.5; float k=mod(c.x+c.y,2.); vec3 a=mix(vec3(.1,.14,.86),vec3(.28,.36,1.),k); float et=length(r)*(1.+.25*cos(atan(r.y,r.x)*5.))-.2; a=mix(a,mix(vec3(1.,.66,.16),vec3(1.,.93,.8),k),bord(et)*.95); diffuseColor.rgb=mix(a,vec3(1.,.9,.76),bord(vL.x+.34));`);
MAT.tapis = dessin(`vec2 q=vec2(vL.x+.22,abs(vL.z)>.72?vL.y-1.98:.0); vec2 r=vec2(abs(q.x)-.0,q.y+.42); float l=abs(abs(r.x)+abs(r.y)-.26)-.03; vec3 o=vec3(1.,.6,.08); vec3 a=diffuseColor.rgb; a=mix(a,o,bord(l)); a=mix(a,vec3(.03,.5,.5),bord(abs(r.x)+abs(r.y)-.16)); vec2 g=fract(q*vec2(6.,6.)+vec2(.5,.0))-.5; a=mix(a,o,bord(length(g)-.12)*step(.36,abs(r.x)+abs(r.y))); a=mix(a,o,bord(abs(vL.y-1.25)-.035)); diffuseColor.rgb=a;`);
// un établi : on y ajoute des morceaux colorés, il rend un maillage par matière
export class Etabli {
  l = {}; m = 'mat';
  avec(m) { this.m = m; return this; }
  mets(g, c, x, y, z, rx, ry, rz, s, fn) { (this.l[this.m] ||= []).push(pose(peint(g, c, fn), x, y, z, rx, ry, rz, s)); return this; }
  groupe(ombre = true) { const g = new THREE.Group(); for (const [k, l] of Object.entries(this.l)) { const m = new THREE.Mesh(mergeGeometries(l), MAT[k]); m.castShadow = m.receiveShadow = ombre; g.add(m); } return g; }
}

/* ── Feuillages : petites cartes découpées, éclairées comme des volumes ── */
export const planche = () => toile(512, 256, g => {
  const f = (x, y, a, l, w, t) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `hsl(0 0% ${t}%)`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -w, l, 0); g.quadraticCurveTo(0, w, -l, 0); g.fill(); g.restore(); };
  for (let i = 0; i < 38; i++) { const a = rnd(0, 7), r = Math.sqrt(Math.random()) * 88; f(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, rnd(0, 7), rnd(22, 32), rnd(13, 19), rnd(76, 100)); }
  for (let i = 0; i < 17; i++) { const a = i * 2.4, r = Math.sqrt(i / 17) * 92, x = 384 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; for (let k = 0; k < 5; k++) { g.save(); g.translate(x, y); g.rotate(a + k * 1.257); g.fillStyle = `hsl(0 0% ${rnd(90, 100)}%)`; g.beginPath(); g.ellipse(14, 0, 14, 9.5, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#ffd9a0'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
});
export class Feuilles {
  p = []; n = []; uv = []; c = []; ix = []; O = new THREE.Object3D(); v = V();
  boules(L, n, taille, [bas, haut], cas = 0) {
    const a = C(bas), b = C(haut), c = C(0), tot = L.reduce((s, q) => s + q[3] ** 2, 0), d = V(), { O, v } = this;
    for (const [x, y, z, r] of L) for (let i = 0, N = Math.max(3, Math.round(n * r * r / tot)); i < N; i++) {
      const h = rnd(-.85, 1), t = rnd(0, 2 * PI), l = Math.sqrt(1 - h * h), k = r * rnd(.74, 1.06), e = taille * rnd(.75, 1.25), q = this.p.length / 3; d.set(Math.cos(t) * l, h, Math.sin(t) * l); O.position.set(x + d.x * k, y + d.y * k * .86, z + d.z * k); O.lookAt(O.position.x + d.x + rnd(-.8, .8), O.position.y + d.y + rnd(-.8, .8), O.position.z + d.z + rnd(-.8, .8)); O.rotateZ(rnd(0, 6)); c.copy(a).lerp(b, borne(.46 + d.y * .42 + rnd(-.24, .24))); d.y = d.y * .8 + .3; d.normalize(); O.updateMatrix();
      for (const [m, w] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { v.set(m * e, w * e, 0).applyMatrix4(O.matrix); this.p.push(v.x, v.y, v.z); this.n.push(d.x, d.y, d.z); this.uv.push((cas + .02 + (m + .5) * .96) / 2, .01 + (w + .5) * .98); this.c.push(c.r, c.g, c.b); } this.ix.push(q, q + 1, q + 2, q, q + 2, q + 3);
    }
  }
  fini() { const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.uv, 2); f('color', this.c, 3); g.setIndex(this.ix); return g; }
}
