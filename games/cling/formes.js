// Outils communs au dessin de « Cling » : lumière du moment, matières, volumes regroupés, feuillages, fourrure.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { couches as hauteurs } from '../../commun/rendu/couches.js';
export { THREE, mergeGeometries, RoundedBoxGeometry };
export const PI = Math.PI, C = c => new THREE.Color(c), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), P3 = V;
export const borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mel = (a, b, t) => a + (b - a) * t, doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mou = (dt, k) => 1 - Math.exp(-dt * k);
let graine = 11; // hasard répétable : le décor est toujours rangé pareil
export const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; }, rnd = (a, b) => a + alea() * (b - a);

// la lumière du moment, lue par toutes les matières (voir lieux.js)
export const U = { uT: { value: 0 }, uH: { value: 800 }, uHaut: { value: C('#fff') }, uClair: { value: C('#fff') }, uBas: { value: C('#fff') }, uSol: { value: C('#fff') }, uBrume: { value: C('#fff') }, uNuit: { value: 0 }, uLampe: { value: 0 }, uAstre: { value: V(-.5, .3, -1).normalize() } };
export const BRUIT = `float b1(vec2 p){p=mod(p,vec2(289.));return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(b1(i),b1(i+vec2(1,0)),f.x),mix(b1(i+vec2(0,1)),b1(i+1.),f.x),f.y);} float bf(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*bn(p);p=p*2.03+7.1;a*=.5;}return r;}\n`;

export const brut = g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; };
// géométrie peinte ; fn(couleur, x, y, z) retouche chaque point
export const peint = (g, c, fn) => { g = brut(g); const p = g.attributes.position, a = new Float32Array(p.count * 3), q = C(0), b = C(c); for (let i = 0; i < p.count; i++) { q.copy(b); fn?.(q, p.getX(i), p.getY(i), p.getZ(i)); q.toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export const pose = (g, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : V(...s))); return g; };
export const fusion = L => mergeGeometries(L.map(brut));
export const boule = (r = 1, n = 20) => new THREE.SphereGeometry(r, n, Math.ceil(n * .7)), tour = (pts, n = 32) => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), n), fut = (r0, r1, h, n = 24) => new THREE.CylinderGeometry(r1, r0, h, n).translate(0, h / 2, 0), bloc = (l, h, p, r = .06, n = 3) => new RoundedBoxGeometry(l, h, p, n, Math.min(r, l / 2.05, h / 2.05, p / 2.05)), tore = (R, r, n = 32, m = 8) => new THREE.TorusGeometry(R, r, m, n).rotateX(PI / 2);
export const fil = (P, r, n = 16, m = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => V(...p))), n, r, m);
// surface définie par une fonction (u, v entre 0 et 1) → [x, y, z]
export function nappe(f, nu, nv) { const p = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(...f(i / nu, j / nv)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
export const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const maille = (g, m, ombre = true, recoit = true) => { const q = new THREE.Mesh(g, m); q.castShadow = ombre; q.receiveShadow = recoit; return q; };
let _h; export const rond = () => _h ||= toile(128, 128, g => { const d = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) d.addColorStop(i / 10, `rgba(255,255,255,${(1 - i / 10) ** 2.3})`); g.fillStyle = d; g.fillRect(0, 0, 128, 128); });

// ajoute des lignes aux shaders d'un matériau : { sommet, couleur, relief, sortie, entete, uni }
export function greffe(m, { sommet = '', couleur = '', relief = '', sortie = '', entete = '', enteteV = '', uni = {} }) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, uni); const tete = 'varying vec3 vM,vO,vN0; uniform float uT,uNuit,uLampe; uniform vec3 uHaut,uClair,uBas,uSol,uBrume,uAstre;\n';
    s.vertexShader = tete + enteteV + '\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vec4 mo=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n mo=instanceMatrix*mo;\n#endif\n vM=(modelMatrix*mo).xyz; vO=position; vN0=normal;\n${sommet}`);
    s.fragmentShader = tete + BRUIT + entete + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + couleur).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + relief).replace('#include <opaque_fragment>', sortie + '\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => sommet + couleur + relief + sortie + entete + enteteV; return m;
}
// liseré de lumière sur les contours, comme une peau ou un tissu éclairé par derrière
export const LISERE = 'float fz=1.-max(dot(normalize(cameraPosition-vM),inverseTransformDirection(normal,viewMatrix)),0.); outgoingLight+=mix(uSol,uHaut,.25)*(.35+.65*max(inverseTransformDirection(normal,viewMatrix).y,0.))*fz*fz*fz*.5*(diffuseColor.rgb*.7+.3);';
// le bois : une planche calculée (bois.js), plaquée dans le repère de la pièce pour la suivre quand elle bouge
export const TB = { uBois: { value: null }, uRel: { value: null } };
const VEINES = 'vec3 an=abs(vN0); vec2 qb=an.z>max(an.x,an.y)?vO.xy:an.y>an.x?vO.xz:vO.zy; qb=qb*.21+vec2(.13,.37); vec3 vb=texture2D(uBois,qb).rgb; diffuseColor.rgb*=vb*1.28;', EB = 'uniform sampler2D uBois,uRel;';
export const EMAIL = greffe(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .3, clearcoat: .8, clearcoatRoughness: .12, side: 2 }), { couleur: 'diffuseColor.rgb*=.95+.08*bn(vO.xy*3.+vO.z*4.);', sortie: LISERE });
export const LAQUE = greffe(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, clearcoat: .55, clearcoatRoughness: .22 }), { entete: EB, uni: TB, couleur: 'vec3 an=abs(vN0); vec2 qb=(an.z>max(an.x,an.y)?vO.xy:an.y>an.x?vO.xz:vO.zy)*.21; float gr=texture2D(uRel,qb).r; diffuseColor.rgb*=.86+.2*gr;', sortie: LISERE });
export const MAT = greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .84, side: 2 }), { couleur: 'diffuseColor.rgb*=.92+.12*bn(vO.xz*7.+vO.y*5.);', sortie: LISERE });
export const TISSU = greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: 2 }), { couleur: 'float tf=1.-smoothstep(.25,1.1,max(fwidth(vO.x),fwidth(vO.y))*90.); diffuseColor.rgb*=.95+.09*tf*sin(vO.x*90.)*sin((vO.y+vO.z)*90.);', sortie: LISERE + 'outgoingLight+=diffuseColor.rgb*uSol*.05;' });
export const BOIS = greffe(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .46, clearcoat: .4, clearcoatRoughness: .3 }), { entete: EB, uni: TB, couleur: VEINES, sortie: LISERE });
export const METAL = greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .92, envMapIntensity: 1.5, side: 2 }), { sortie: 'outgoingLight+=diffuseColor.rgb*.06;' });
export const CARTON = greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, side: 2 }), { couleur: 'float sp=fract(vO.x*.62+atan(vO.z,vO.y)*.159); diffuseColor.rgb*=mix(.8,1.,smoothstep(0.,.03,sp)*smoothstep(1.,.97,sp))*(.93+.12*bn(vO.xy*vec2(60.,9.)+vO.z*20.))*(.96+.05*step(.5,sp));', sortie: LISERE });
export const TRANSLU = greffe(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .12, clearcoat: 1, transparent: true, opacity: .42, side: 2, depthWrite: false }), { sortie: LISERE.replace('*.5*', '*1.6*') + 'diffuseColor.a=clamp(.34+fz*fz*.6,0.,.92);' });
// papier des lampions et flammes : plus forts la nuit
export const LUEUR = greffe(new THREE.MeshBasicMaterial({ vertexColors: true }), { couleur: 'diffuseColor.rgb*=.62+1.35*uLampe;' });

// Un « tas » : beaucoup de petits volumes colorés, un seul objet à dessiner
export class Tas {
  l = [];
  met(g, c, x = 0, y = 0, z = 0, { ry = 0, rx = 0, rz = 0, s = 1, fn } = {}) { this.l.push(pose(c ? peint(g, c, fn) : brut(g.clone()), x, y, z, ry, s, rx, rz)); return this; }
  fini(m, ombre = true) { return maille(mergeGeometries(this.l), m, ombre); }
}
// goutte, feuille et autres silhouettes épaisses
export const monte = (forme, h, biseau = .05) => new THREE.ExtrudeGeometry(forme, { depth: h - biseau * 2, bevelEnabled: true, bevelSize: biseau, bevelThickness: biseau, bevelOffset: -biseau, bevelSegments: 3, curveSegments: 14 }).translate(0, 0, biseau - h / 2);

/* ── Feuillages : petites cartes découpées, éclairées comme des volumes ── */
// planche de 4 dessins : feuilles, fleurs, rameau de saule, aiguilles longues
let _p; export const planche = () => _p ||= toile(1024, 256, g => {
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

export const matFeuilles = () => { const m = greffe(new THREE.MeshStandardMaterial({ map: planche(), vertexColors: true, alphaTest: .42, side: 2, roughness: .8 }), { enteteV: 'attribute float souple;', sommet: 'float ve=uT*1.3+vM.x*.35+vM.z*.28; transformed.x+=(sin(ve)+.4*sin(ve*2.7+vM.y))*souple; transformed.z+=cos(ve*.8+vM.y)*souple*.7;', sortie: 'outgoingLight+=diffuseColor.rgb*uSol*.12; float lo=smoothstep(26.,150.,-vM.z-12.); outgoingLight=mix(outgoingLight,uBrume,lo*.55);' }); return m; };

/* ── Fourrure : la forme est redessinée en couches de plus en plus larges, trouées comme des poils (un seul dessin par morceau) ── */
export const POIL = { couches: 13 };
export const PELAGE = greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88 }), { sortie: LISERE + 'outgoingLight+=diffuseColor.rgb*.05;' });
// long : longueur des poils ; dens : finesse ; grain(x, y, z) : longueur relative, 0 pour une zone rase
export function fourrure(mesh, { long = .2, dens = 24, clair = '#ffc890', grain = null, peigne = [0, -.45, 0] } = {}) {
  const src = mesh.geometry, n = POIL.couches, g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const k of ['position', 'normal', 'color', 'grain']) if (src.attributes[k]) g.setAttribute(k, src.attributes[k]);
  if (!g.attributes.grain) { const p = src.attributes.position, a = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); a.set([x, y, z, grain ? grain(x, y, z) : 1], i * 4); } g.setAttribute('grain', new THREE.BufferAttribute(a, 4)); }
  g.setAttribute('couche', new THREE.InstancedBufferAttribute(hauteurs(n), 1)); g.instanceCount = n;
  const m = greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), { sortie: LISERE.replace('*.5*', '*1.1*') + 'outgoingLight+=diffuseColor.rgb*.05;' }), base = m.onBeforeCompile; m.onBeforeCompile = s => { base(s); s.uniforms.uP = { value: new THREE.Vector4(long, dens * 1.4, 0, 0) }; s.uniforms.uK = { value: C(clair) }; s.uniforms.uG = { value: V(...peigne) };
    s.vertexShader = 'attribute float couche; attribute vec4 grain; varying float vC; varying vec4 vG; uniform vec4 uP; uniform vec3 uG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vC=couche; vG=grain; transformed+=(normalize(normal+1e-5)+uG*couche*couche)*couche*uP.x*grain.w;');
    s.fragmentShader = `varying float vC; varying vec4 vG; uniform vec4 uP; uniform vec3 uK;
vec3 hp(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 vec3 w=vG.xyz*uP.y; w+=.55*sin(w.yzx*.37+1.7)+.3*sin(w.zxy*.83); vec3 c=floor(w), h=hp(c); float d=length(fract(w)-.5-(h-.5)*.55), t=.3+.7*h.x; if(vG.w<.05||d>.62*(1.-vC/t)) discard;
 diffuseColor.rgb=diffuseColor.rgb*(.58+.72*vC)*(.8+.4*h.y)+uK*vC*vC*.07;`); };
  m.customProgramCacheKey = () => 'poil'; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.renderOrder = 2; mesh.add(o); return o;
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
