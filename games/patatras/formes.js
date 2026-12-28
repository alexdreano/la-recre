// Outils communs au dessin de « Patatras » : lumière partagée, matières, volumes regroupés, feuillages, fourrure.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { couches as hauteurs } from '../../commun/rendu/couches.js';
export { THREE, mergeGeometries };
export const PI = Math.PI, borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mel = (a, b, t) => a + (b - a) * t, doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); };
let graine = 11; export const semer = n => { graine = n; }, alea = () => { graine = graine * 16807 % 2147483647; return graine / 2147483647; }, rnd = (a, b) => a + alea() * (b - a), tire = l => l[alea() * l.length | 0]; // hasard répétable : le parc est toujours le même
export const hz = (a, b) => a + Math.random() * (b - a), hasard = l => l[Math.random() * l.length | 0]; // vrai hasard, pour ce qui bouge
export const P3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c);
export const TON = { creme: '#fff0da', corail: '#f0604f', peche: '#ffa877', petrole: '#1c7f8e', menthe: '#5cc7a9', lilas: '#a78ae6', prune: '#6a4a9e', miel: '#eaa652', rose: '#f78db0', nuit: '#2b2a72' };
// lumière du moment, lue par toutes les matières ; uLampes est une carte du parc vue de dessus : la clarté des lampions au sol
export const U = { uT: { value: 0 }, uH: { value: 800 }, uHaut: { value: C('#fff') }, uMil: { value: C('#fff') }, uBas: { value: C('#fff') }, uSol: { value: C('#fff') }, uNuit: { value: 0 }, uAstre: { value: P3(.6, .4, .6).normalize() }, uLampes: { value: null }, uPerso: { value: P3() } };
export const BRUIT = `float b1(vec2 p){p=mod(p,vec2(289.));return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(b1(i),b1(i+vec2(1,0)),f.x),mix(b1(i+vec2(0,1)),b1(i+1.),f.x),f.y);} float bf(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*bn(p);p=p*2.03+7.1;a*=.5;}return r;}\n`;
const TETE = 'varying vec3 vM; uniform float uT,uNuit; uniform vec3 uHaut,uMil,uBas,uSol,uAstre;\n';
export const LAMPES = 'outgoingLight+=diffuseColor.rgb*texture2D(uLampes,(vM.xz+vec2(64.,48.))/vec2(128.,96.)).rgb*uNuit*smoothstep(8.,.5,vM.y); if(uNuit>.01){ vec3 dp=vM-uPerso; outgoingLight+=diffuseColor.rgb*vec3(1.,.66,.40)*uNuit*.3/(1.+dot(dp,dp)*.5); }';
// ajoute des lignes aux shaders d'une matière : { sommet, couleur, sortie, entete, enteteV, uni }
export function greffe(m, { sommet = '', couleur = '', rugueux = '', sortie = '', entete = '', enteteV = '', uni = {} } = {}) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, uni);
    s.vertexShader = TETE + enteteV + '\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vec4 mo=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n mo=instanceMatrix*mo;\n#endif\n vM=(modelMatrix*mo).xyz;\n${sommet}`);
    s.fragmentShader = TETE + 'uniform sampler2D uLampes; uniform vec3 uPerso;\n' + BRUIT + entete + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + couleur).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rugueux).replace('#include <opaque_fragment>', sortie + LAMPES + '\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => sommet + couleur + rugueux + sortie + entete + enteteV; return m;
}
// liseré de lumière sur les contours, comme une peau ou une feuille éclairée par derrière
export const LISERE = 'vec3 nw=inverseTransformDirection(normal,viewMatrix); float fz=1.-max(dot(normalize(cameraPosition-vM),nw),0.); outgoingLight+=mix(uSol,uHaut,.3)*(.35+.65*max(nw.y,0.))*fz*fz*fz*.55*(diffuseColor.rgb*.7+.3)*(1.-uNuit*.45);';

export const peint = (g, c, fn) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); const p = g.attributes.position, a = new Float32Array(p.count * 3), q = new THREE.Color(), b = C(c); for (let i = 0; i < p.count; i++) { q.copy(b); fn?.(q, p.getX(i), p.getY(i), p.getZ(i)); q.toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export const pose = (g, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(P3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? P3(s, s, s) : P3(...s))); return g; };
export const toile = (w, h, f, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const boule = (r = 1, n = 14) => new THREE.SphereGeometry(r, n, Math.ceil(n * .7)), bloc = (l, h, p, r = .06, n = 2) => new RoundedBoxGeometry(l, h, p, n, Math.min(r, l / 2.05, h / 2.05, p / 2.05)), tour = (pts, n = 40) => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), n), fut = (r0, r1, h, n = 16) => new THREE.CylinderGeometry(r1, r0, h, n).translate(0, h / 2, 0);
// surface (u, v de 0 à 1) → [x, y, z] ; double face, ou retournée vers le haut
export function nappe(f, nu, nv, uvs) { const p = [], t = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.push(...f(i / nu, j / nv)); t.push(...(uvs ? uvs(i / nu, j / nv) : [i / nu, j / nv])); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }
export const versHaut = g => { const n = g.attributes.normal; let s = 0; for (let i = 0; i < n.count; i++) s += n.getY(i); if (s < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; g.computeVertexNormals(); } return g; };

// Un « tas » : beaucoup de petits volumes colorés, un seul objet à dessiner
export class Tas {
  l = [];
  met(g, c, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, s = 1, fn } = {}) { this.l.push(pose(peint(g, c, fn), x, y, z, ry, s, rx, rz)); return this; }
  brut(g) { this.l.push(g); return this; }
  tige(a, b, r, c, n = 10, r2 = r) { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2, r, d.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(P3(0, 1, 0), d.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); this.l.push(peint(g, c)); return this; }
  fil(pts, r, c, ferme = false, n = pts.length * 3, m = 8) { this.l.push(peint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, ferme), n, r, m, ferme), c)); return this; }
  fini(m, ombre = true) { if (!this.l.length) return new THREE.Group(); const q = new THREE.Mesh(mergeGeometries(this.l), m); q.castShadow = ombre; q.receiveShadow = true; this.l = []; return q; }
}

/* ── Matières ── */
export const LAQUE = greffe(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .38, clearcoat: .5, clearcoatRoughness: .25, envMapIntensity: .8 }), { sortie: LISERE });
export const MAT = greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, envMapIntensity: .55, side: THREE.DoubleSide }), { couleur: 'diffuseColor.rgb*=.9+.18*bn(vM.xz*6.+vM.y*5.);', sortie: LISERE });
export const ACIER = greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .88, envMapIntensity: 1.4 }), { sortie: 'outgoingLight+=diffuseColor.rgb*.06;' });
// planches cirées : uv en mètres, x le long des planches, y en travers
const PLANCHES = 'vec2 pw=vUv; float pl=.285, np=floor(pw.y/pl), py=fract(pw.y/pl), dec=b1(vec2(np,3.))*2.4, nb=floor((pw.x+dec)/2.4), px=fract((pw.x+dec)/2.4), hp=b1(vec2(np,nb*7.+1.)); float ve=bf(vec2(pw.x*.55+hp*31.,pw.y*7.+hp*17.)), an=.5+.5*sin(ve*26.+pw.y*20.), fi=bn(vec2(pw.x*3.2+hp*9.,pw.y*120.)); float w1=fwidth(pw.y)/pl, w2=fwidth(pw.x)/2.4; float jo=max(smoothstep(.028+w1,.012,min(py,1.-py)),smoothstep(.0035+w2,.0012,min(px,1.-px))); float vis=smoothstep(.016,.009,length(vec2((min(px,1.-px)*2.4-.07),(abs(py-.5)-.28)*pl)));';
export const PLANCHER = (o = {}) => { const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, clearcoat: .55, clearcoatRoughness: .3, envMapIntensity: .75, side: THREE.DoubleSide, ...o }); m.defines = { ...m.defines, USE_UV: '' }; return greffe(m, { couleur: PLANCHES + 'diffuseColor.rgb*=(.80+.34*hp)*(.80+.20*an+.16*fi); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,.84,.66),ve*.55); diffuseColor.rgb*=1.-.62*jo*smoothstep(1.2,.2,w1*4.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.50,.42),vis*.7);', rugueux: 'roughnessFactor+=.3*jo-.08*an;', sortie: LISERE }); };
// mosaïque émaillée : uv en mètres
export const CARREAUX = (t = .2) => { const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .2, clearcoat: .7, clearcoatRoughness: .12, envMapIntensity: 1, side: THREE.DoubleSide }); m.defines = { ...m.defines, USE_UV: '' }; return greffe(m, { couleur: `vec2 cw=vUv/${t.toFixed(3)}, ci=floor(cw), cf=fract(cw); vec2 cd=min(cf,1.-cf); vec2 cz=fwidth(cw); float jo=max(smoothstep(.05+cz.x,.03,cd.x),smoothstep(.05+cz.y,.03,cd.y)), hc=b1(ci+3.), hd=b1(ci+19.); float nt=smoothstep(.9,.25,max(cz.x,cz.y)); diffuseColor.rgb*=mix(1.,.84+.34*hc+.1*(cf.y-.5),nt); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(1.,.94,.86),diffuseColor.rgb*1.5,.35),step(.93,hd)*.75*nt); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.90,.86),jo*.55*nt);`, rugueux: 'roughnessFactor+=.5*jo*nt+.1*hc;', sortie: LISERE }); };

/* ── Feuillages : petites cartes découpées, éclairées comme des volumes ── */
// planche de 4 dessins : feuilles, fleurs, rameau de saule, aiguilles longues
let _pl; export const planche = () => _pl ||= toile(1024, 256, g => {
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

const SOUPLE = 'attribute float souple;', VENT = 'float ve=uT*1.3+vM.x*.35+vM.z*.28;';
export const FEUILLAGE = () => FEUILLAGE.m ||= greffe(new THREE.MeshStandardMaterial({ map: planche(), vertexColors: true, alphaTest: .42, side: THREE.DoubleSide, roughness: .85, envMapIntensity: .5 }), { enteteV: SOUPLE, sommet: VENT + 'transformed.x+=(sin(ve)+.4*sin(ve*2.7+vM.y))*souple; transformed.z+=cos(ve*.8+vM.y)*souple*.7;', sortie: 'vec3 vf=normalize(vM-cameraPosition); float tr=pow(max(dot(vf,uAstre),0.),3.); outgoingLight+=diffuseColor.rgb*(uSol*tr*.75+.1)*(1.-uNuit*.72);' });

/* ── Fourrure : la forme est redessinée en couches de plus en plus larges, trouées comme des poils (un seul dessin par morceau) ── */
export const POIL = { couches: 12 };
export function fourrure(mesh, { long = .045, dens = 60, clair = '#fff2b0', teinte = '#ffd23f', grain = null, peigne = [0, -.4, 0] } = {}) {
  const src = mesh.geometry, n = POIL.couches, g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const k of ['position', 'normal', 'color', 'grain']) if (src.attributes[k]) g.setAttribute(k, src.attributes[k]);
  if (!g.attributes.grain) { const p = src.attributes.position, a = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); a.set([x, y, z, grain ? grain(x, y, z) : 1], i * 4); } g.setAttribute('grain', new THREE.BufferAttribute(a, 4)); }
  g.setAttribute('couche', new THREE.InstancedBufferAttribute(hauteurs(n), 1)); g.instanceCount = n;
  const m = greffe(new THREE.MeshStandardMaterial({ color: src.attributes.color ? '#fff' : teinte, vertexColors: !!src.attributes.color, roughness: .9, envMapIntensity: .6 }), { sortie: LISERE }), base = m.onBeforeCompile; m.onBeforeCompile = s => { base(s); s.uniforms.uP = { value: new THREE.Vector4(long, dens, 0, 0) }; s.uniforms.uK = { value: C(clair) }; s.uniforms.uG = { value: P3(...peigne) };
    s.vertexShader = 'attribute float couche; attribute vec4 grain; varying float vC; varying vec4 vG; uniform vec4 uP; uniform vec3 uG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vC=couche; vG=grain; transformed+=(normalize(normal+1e-5)+uG*couche*couche)*couche*uP.x*grain.w;');
    s.fragmentShader = `varying float vC; varying vec4 vG; uniform vec4 uP; uniform vec3 uK;
vec3 hp(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 vec3 w=vG.xyz*uP.y; w+=.55*sin(w.yzx*.37+1.7)+.3*sin(w.zxy*.83); vec3 q=w, c=floor(q), h=hp(c); float d=length(fract(q)-.5-(h-.5)*.55), t=.3+.7*h.x; if(vG.w<.05||d>.62*(1.-vC/t)) discard;
 diffuseColor.rgb=diffuseColor.rgb*(.6+.75*vC)*(.8+.4*h.y)+uK*vC*vC*.09;`); };
  m.customProgramCacheKey = () => 'poil'; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 2; o.userData.poil = true; mesh.add(o); return o;
}
