// Outils communs au dessin de « Ouf » : couleurs, matières, formes peintes, feuillages.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE, mergeGeometries };
export const PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mou = (dt, k) => 1 - Math.exp(-dt * k);
export const P3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c), doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); };
// lumière du moment, lue par toutes les matières
export const U = { uT: { value: 0 }, uHaut: { value: C('#fff') }, uBas: { value: C('#fff') }, uProf: { value: C('#fff') }, uClair: { value: C('#fff') }, uSol: { value: C('#fff') }, uNuit: { value: 0 }, uAstre: { value: P3(-.5, .2, -1).normalize() } };
export const BRUIT = `float b1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(b1(i),b1(i+vec2(1,0)),f.x),mix(b1(i+vec2(0,1)),b1(i+1.),f.x),f.y);} float bf(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*bn(p);p=p*2.03+7.1;a*=.5;}return r;}\n`;
export const peint = (g, c, fn) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); const p = g.attributes.position, a = new Float32Array(p.count * 3), q = new THREE.Color(), b = C(c); for (let i = 0; i < p.count; i++) { q.copy(b); fn?.(q, p.getX(i), p.getY(i), p.getZ(i)); q.toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export const pose = (g, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(P3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? P3(s, s, s) : P3(...s))); return g; };
// ajoute des lignes aux shaders d'un matériau : { sommet, couleur, sortie, entete }
export function greffe(m, { sommet = '', couleur = '', sortie = '', entete = '' }) { m.onBeforeCompile = s => { Object.assign(s.uniforms, U); const tete = 'varying vec3 vM; uniform float uT,uNuit; uniform vec3 uHaut,uBas,uProf,uClair,uSol,uAstre;\n'; s.vertexShader = tete + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vec4 mo=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n mo=instanceMatrix*mo;\n#endif\n vM=(modelMatrix*mo).xyz;\n${sommet}`); s.fragmentShader = tete + BRUIT + entete + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + couleur).replace('#include <opaque_fragment>', sortie + '\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => sommet + couleur + sortie + entete; return m; }
// liseré de lumière sur les contours, comme une peau ou une feuille éclairée par derrière
export const LISERE = 'float fz=1.-max(dot(normalize(cameraPosition-vM),inverseTransformDirection(normal,viewMatrix)),0.); outgoingLight+=mix(uSol,uHaut,.25)*(.35+.65*max(inverseTransformDirection(normal,viewMatrix).y,0.))*fz*fz*fz*.55*(diffuseColor.rgb*.7+.3);';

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
// quatre matières : laque satinée, toile ou bois peint, bois veiné ciré, laiton
export const VERNIS = greffe(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, clearcoat: .45, clearcoatRoughness: .28, envMapIntensity: .7 }), { sortie: LISERE });
export const MAT = greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, envMapIntensity: .5, side: 2 }), { couleur: 'diffuseColor.rgb*=.93+.1*bn(vM.xz*7.+vM.y*5.);', sortie: LISERE });
export const BOIS = greffe(new THREE.MeshPhysicalMaterial({ vertexColors: true, side: 2, roughness: .5, clearcoat: .55, clearcoatRoughness: .3, envMapIntensity: .65 }), { couleur: `vec3 gn=abs(normalize(cross(dFdx(vM),dFdy(vM)))); vec2 q=gn.z>.62?vec2(vM.x,vM.y+vM.z*.3):gn.x>.62?vec2(vM.z,vM.y+vM.x*.3):vec2(vM.z,vM.x); float ve=bf(q*vec2(.3,1.5)+4.), an=.5+.5*sin(ve*34.+q.y*5.), fi=bn(q*vec2(2.4,46.)); diffuseColor.rgb*=.74+.24*an*(.6+.4*ve)+.2*fi; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,.9,.72),ve*.6);`, sortie: LISERE });
export const ACIER = greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .26, metalness: .85, envMapIntensity: 1.25 }), {});

export const boule = (r = 1, n = 14) => new THREE.SphereGeometry(r, n, Math.ceil(n * .7)), fut = (r0, r1, h, n = 24) => new THREE.CylinderGeometry(r1, r0, h, n).translate(0, h / 2, 0), bloc = (l, h, p, r = .06) => new RoundedBoxGeometry(l, h, p, 3, r), tore = (R, r, n = 40, m = 8) => new THREE.TorusGeometry(R, r, m, n), couche = (R, r, n, m) => tore(R, r, n, m).rotateX(PI / 2);
export function nappe(f, nu, nv) { const p = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(...f(i / nu, j / nv)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }

export const lueur = () => lueur.t ||= toile(128, 128, (g, w) => { const d = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); d.addColorStop(0, '#fff'); d.addColorStop(.35, '#ffffff70'); d.addColorStop(.7, '#ffffff18'); d.addColorStop(1, '#ffffff00'); g.fillStyle = d; g.fillRect(0, 0, w, w); });

/* ── Feuillages : petites cartes découpées, éclairées comme des volumes ── */
// planche de 4 dessins : feuilles, fleurs, rameau de saule, aiguilles longues
export const planche = () => toile(1024, 256, g => {
  const f = (x, y, a, l, w, t) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `hsl(0 0% ${t}%)`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -w, l, 0); g.quadraticCurveTo(0, w, -l, 0); g.fill(); g.strokeStyle = '#ffffff66'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore(); };
  for (let i = 0; i < 38; i++) { const a = rnd(0, 7), r = Math.sqrt(Math.random()) * 88; f(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, rnd(0, 7), rnd(22, 32), rnd(13, 19), rnd(74, 100)); }
  for (let i = 0; i < 17; i++) { const a = i * 2.4, r = Math.sqrt(i / 17) * 92, x = 384 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; for (let k = 0; k < 5; k++) { g.save(); g.translate(x, y); g.rotate(a + k * 1.257); g.fillStyle = `hsl(0 0% ${rnd(90, 100)}%)`; g.beginPath(); g.ellipse(14, 0, 14, 9.5, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#ffd9a0'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  for (const x of [592, 640, 688]) { g.strokeStyle = '#c8c8c8'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 4); g.lineTo(x, 236); g.stroke(); for (let y = 8; y < 244; y += 9) for (const s of [-1, 1]) f(x + s * 11, y + 6, PI / 2 - s * .55, 17, 8, rnd(76, 100)); }
  for (let i = 0; i < 46; i++) { const a = rnd(0, 7), r = Math.sqrt(Math.random()) * 80; f(896 + Math.cos(a) * r, 128 + Math.sin(a) * r, rnd(0, 7), rnd(26, 36), rnd(6, 9), rnd(72, 100)); }
});
export class Feuilles {
  p = []; n = []; uv = []; c = []; s = []; ix = []; O = new THREE.Object3D(); v = P3();
  carte(d, col, cas, l, h, souple) { const { O, v } = this, q = this.p.length / 3; O.updateMatrix(); for (const [a, b] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { v.set(a * l, b * h, 0).applyMatrix4(O.matrix); this.p.push(v.x, v.y, v.z); this.n.push(d.x, d.y, d.z); this.uv.push((cas + .02 + (a + .5) * .96) / 4, .01 + (b + .5) * .98); this.c.push(col.r, col.g, col.b); this.s.push(souple * (cas === 2 ? .5 - b : 1)); } this.ix.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  boules(L, n, taille, [bas, haut], cas = 0, souple = .05) { const a = C(bas), b = C(haut), c = C(0), tot = L.reduce((s, q) => s + q[3] ** 2, 0), d = P3(), { O } = this; for (const [x, y, z, r] of L) for (let i = 0, N = Math.max(3, Math.round(n * r * r / tot)); i < N; i++) { const h = rnd(-.85, 1), t = rnd(0, 2 * PI), l = Math.sqrt(1 - h * h), k = r * rnd(.74, 1.06); d.set(Math.cos(t) * l, h, Math.sin(t) * l); O.position.set(x + d.x * k, y + d.y * k * .86, z + d.z * k); O.lookAt(O.position.x + d.x + rnd(-.8, .8), O.position.y + d.y + rnd(-.8, .8), O.position.z + d.z + rnd(-.8, .8)); O.rotateZ(rnd(0, 6)); c.copy(a).lerp(b, borne(.46 + d.y * .42 + rnd(-.24, .24))); const e = taille * rnd(.75, 1.25); d.y = d.y * .8 + .3; d.normalize(); this.carte(d, c, cas, e, e, souple); } }
  fini() { const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.uv, 2); f('color', this.c, 3); f('souple', this.s, 1); g.setIndex(this.ix); return g; }
}

/* ── Formes peintes et réunies en un seul objet ── */
// géométrie peinte et placée : F(forme, couleur, [x,y,z], { r: rotation, s: échelle, fn: retouche de la couleur })
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler();
export function F(g, c, p = [0, 0, 0], { r = [0, 0, 0], s = 1, fn } = {}) {
  g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const a = g.attributes.position, t = new Float32Array(a.count * 3), b = C(c), q = C(c);
  for (let i = 0; i < a.count; i++) { q.copy(b); fn?.(q, a.getX(i), a.getY(i), a.getZ(i)); q.toArray(t, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(t, 3));
  g.applyMatrix4(M.compose(P3(...p), Q.setFromEuler(EU.set(...r)), typeof s === 'number' ? P3(s, s, s) : P3(...s))); return g;
}
// une normale nulle donnerait un point invalide, que le halo étalerait en carré noir : on la redresse
export const sain = g => { const n = g.attributes.normal; if (n) for (let i = 0; i < n.count; i++) if (!(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 1e-3)) n.setXYZ(i, 0, 1, 0); return g; };
export const unir = l => sain(mergeGeometries(l.flat()));
export const tour = (pts, n = 32) => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), n);
export const tube = (pts, r, n = 20, m = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => P3(...a))), n, r, m);
export const rouleau = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n);
// boîte aux bords ronds
export function pave(w, h, d, r = .06, n = 3, e = 2) { const s = new THREE.Shape(), x = w / 2 - r, y = d / 2 - r; s.absarc(x, y, r, 0, PI / 2); s.absarc(-x, y, r, PI / 2, PI); s.absarc(-x, -y, r, PI, PI * 1.5); s.absarc(x, -y, r, PI * 1.5, PI * 2); const b = Math.min(r, h / 2) * .8, g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: e, curveSegments: n }); g.rotateX(-PI / 2); g.translate(0, -h / 2 + b, 0); return g; }
export const tire = l => l[Math.random() * l.length | 0], vers = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const maille = (g, m, ombre = true) => { const q = new THREE.Mesh(g, m); q.castShadow = ombre; q.receiveShadow = true; return q; };
export const eclat = (c, t, o = .6) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lueur(), color: c, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(t); return s; };
