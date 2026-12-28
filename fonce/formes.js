// Outils de dessin de « Fonce » : le monde courbé le long du chemin, une matière unique pour tout le décor, formes peintes, feuillages.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE, mergeGeometries };
export const PI = Math.PI, borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mou = (dt, k) => 1 - Math.exp(-dt * k), C = c => new THREE.Color(c), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let graine = 7; export const semer = n => { graine = n; }; export const alea = () => (graine = graine * 16807 % 2147483647) / 2147483647, rnd = (a, b) => a + alea() * (b - a), tire = l => l[Math.floor(alea() * l.length)];
export const leger = matchMedia('(hover: none) and (pointer: coarse)').matches || new URLSearchParams(location.search).has('tactile');

/* ── Lumière du moment et forme du chemin, lues par toutes les matières ── */
export const NC = 54; // nœuds du chemin envoyés à la carte graphique, un tous les 4 m
export const U = { uT: { value: 0 }, uS: { value: 0 }, uC: { value: Array.from({ length: NC }, (_, i) => new THREE.Vector4(0, 0, -(i * 4 - 20), 0)) }, uC0: { value: -20 }, uHaut: { value: C('#fff') }, uClair: { value: C('#fff') }, uBas: { value: C('#fff') }, uSol: { value: C('#fff') }, uMont: { value: C('#fff') }, uEau: { value: C('#fff') }, uNuit: { value: 0 }, uAstre: { value: V(-.4, .3, -1).normalize() }, uAstre0: { value: V(-.4, .3, -1).normalize() }, uNeige: { value: 0 }, uPic: { value: 0 }, uBrume: { value: new THREE.Vector2(50, 170) }, uH: { value: 800 } };
export const BRUIT = `float b1(vec2 p){p=mod(p,vec2(289.));return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(b1(i),b1(i+vec2(1,0)),f.x),mix(b1(i+vec2(0,1)),b1(i+1.),f.x),f.y);} float bf(vec2 p){float a=.5,r=0.;for(int i=0;i<${leger ? 3 : 4};i++){r+=a*bn(p);p=p*2.03+7.1;a*=.5;}return r*${leger ? '1.07' : '1.'};}\n`;
// le chemin : un point droit (x, y, -distance) devient un point du chemin qui tourne et qui descend
export const COURBE = `uniform vec4 uC[${NC}]; uniform float uC0; vec4 enCourbe(float z){ float k=clamp((-z-uC0)*.25,0.,${NC - 2}.); int i=int(k); return mix(uC[i],uC[i+1],(-z-uC0)*.25-float(i)); }
  vec3 courbe(vec3 p){ vec4 c=enCourbe(p.z); return vec3(c.x+p.x*cos(c.w),c.y+p.y,c.z+p.x*sin(c.w)); }\n`;
const TETE = 'uniform float uT,uNuit,uS; uniform vec3 uHaut,uClair,uBas,uSol,uAstre,uEau; uniform vec2 uBrume; varying vec3 vM,vP;\n';
// ajoute des lignes aux shaders d'un matériau et lui apprend à suivre le chemin ; droit : l'objet est déjà à sa place (le coureur)
export function greffe(m, { sommet = '', couleur = '', rug = '', relief = '', sortie = '', entete = '', enteteV = '', uni = {}, droit = false } = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, uni);
    s.vertexShader = COURBE + TETE + enteteV + '\n' + s.vertexShader
      .replace('#include <defaultnormal_vertex>', `vec3 transformedNormal=objectNormal; vec4 m0=vec4(position,1.);
        #ifdef USE_INSTANCING
          mat3 im=mat3(instanceMatrix); transformedNormal/=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])); transformedNormal=im*transformedNormal; m0=instanceMatrix*m0;
        #endif
        transformedNormal=mat3(modelMatrix)*transformedNormal; { float q=${droit ? '0.' : 'enCourbe((modelMatrix*m0).z).w'}; float co=cos(q),si=sin(q); transformedNormal=vec3(transformedNormal.x*co-transformedNormal.z*si,transformedNormal.y,transformedNormal.x*si+transformedNormal.z*co); } transformedNormal=mat3(viewMatrix)*transformedNormal;
        #ifdef FLIP_SIDED
          transformedNormal=-transformedNormal;
        #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 mo=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          mo=instanceMatrix*mo;
        #endif
        mo=modelMatrix*mo; vP=vec3(mo.x,mo.y,mo.z-uS);
        ${sommet}`)
      .replace('#include <project_vertex>', `vec4 mw=vec4(${droit ? 'mo.xyz' : 'courbe(mo.xyz)'},1.); vM=mw.xyz; vec4 mvPosition=viewMatrix*mw; gl_Position=projectionMatrix*mvPosition;`)
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition=mw;');
    s.fragmentShader = TETE + BRUIT + entete + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + couleur).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rug).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + relief).replace('#include <opaque_fragment>', sortie + '\n#include <opaque_fragment>')
      // la brume prend la couleur du ciel juste derrière, avec un halo du côté du soleil
      .replace('#include <fog_fragment>', BRUME);
  };
  m.customProgramCacheKey = () => sommet + couleur + rug + relief + sortie + entete + enteteV + droit; m.defines ||= {}; m.fog = false; return m;
}
// creuse la surface d'après une hauteur calculée
export const BOSSE = 'vec3 bosse(vec3 N,float h){ vec3 vu=(viewMatrix*vec4(vM,1.)).xyz,a=dFdx(vu),b=dFdy(vu),r1=cross(b,N),r2=cross(N,a); float t=dot(a,r1); return normalize(abs(t)*N-sign(t)*(dFdx(h)*r1+dFdy(h)*r2)); }\n';
export const BRUME = '{ float bd=length(vM-cameraPosition),bk=smoothstep(uBrume.x,uBrume.y,bd); bk*=bk*(.6+.4*bk); vec3 bv=(vM-cameraPosition)/bd; vec3 bc=mix(uBas,uClair,smoothstep(.0,.28,bv.y)); bc+=uSol*.42*pow(max(dot(bv,uAstre),0.),7.)*(1.-uNuit*.7); gl_FragColor.rgb=mix(gl_FragColor.rgb,bc,bk); }';
// liseré de lumière sur les contours, et soleil qui traverse
export const LISERE = 'vec3 nw=inverseTransformDirection(normal,viewMatrix),vv=normalize(cameraPosition-vM); float fz=1.-max(dot(vv,nw),0.); outgoingLight+=mix(uSol,uHaut,.3)*(.3+.7*max(nw.y,0.))*fz*fz*fz*.5*(diffuseColor.rgb*.75+.25);';

/* ── LA matière du décor : chaque sommet dit de quoi il est fait ── */
export const M = { ENDUIT: 0, BOIS: 1, VERNI: 2, TISSU: 3, PIERRE: 4, TUILE: 5, FEU: 6, NEIGE: 7, PAILLE: 8, METAL: 9 };
export const DECOR = greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: 2, envMapIntensity: .55 }), {
  enteteV: 'attribute float mt; varying float vT;', entete: 'varying float vT;',
  sommet: 'vT=mt; if(mt>=3.&&mt<4.){ float so=fract(mt),ph=vP.x*.9+vP.z*1.1; mo.z+=(sin(uT*2.1+ph)+.5*sin(uT*3.7+ph*1.8+vP.y*2.))*so*.34; mo.x+=sin(uT*1.6+ph*.7)*so*.12; mo.y+=sin(uT*2.6+ph*1.4)*so*.06; } if(mt>=6.&&mt<7.){ float so=fract(mt); mo.x+=sin(uT*1.3+vP.z)*so*.2; mo.z+=cos(uT*1.1+vP.z)*so*.12; }',
  couleur: `int ty=int(floor(vT+.001)); vec3 gn=abs(normalize(cross(dFdx(vP),dFdy(vP)))); vec2 q=gn.y>.6?vP.xz:gn.x>gn.z?vP.zy:vP.xy; float pd=smoothstep(75.,24.,length(vM-cameraPosition)); vec3 k0=diffuseColor.rgb; float br=1.,feu=0.;
    if(ty==0){ float a=bf(q*.9),b=bf(q*4.+3.); br=.86+.2*a+.1*b; k0=mix(k0,k0*vec3(1.05,.93,.84),smoothstep(.5,.7,a)*.5); }
    else if(ty==1){ vec2 w=gn.y>.6?vP.xz:gn.x>gn.z?vP.yz*vec2(1.,1.):vP.yx; float ve=bf(w*vec2(2.6,.55)+4.); br=.8+.3*sin(ve*26.+w.x*4.)*.5+.22*bn(w*vec2(34.,2.2)); k0=mix(k0,k0*vec3(1.1,.9,.74),ve*.5); }
    else if(ty==3){ br=.93+.07*sin(q.x*46.)*sin(q.y*46.)*pd+.1*bn(q*2.4); }
    else if(ty==4){ float a=bf(q*1.7+5.),b=bn(q*11.); br=.74+.34*a+.16*b; }
    else if(ty==5){ br=.86+.24*bn(q*3.1); }
    else if(ty==6){ feu=1.; }
    else if(ty==7){ k0*=mix(vec3(.86,.9,1.),vec3(1.02),bf(q*.8)+.25); k0+=.6*step(.986,b1(floor(vP.xz*26.)))*step(.4,sin(uT*2.+vP.x*9.))*pd; }
    else if(ty==8){ br=.72+.5*bn(q*vec2(26.,5.))+.14*bn(q*vec2(5.,30.)); }
    diffuseColor.rgb=k0*mix(1.,br,.35+.65*pd);`,
  rug: 'if(ty==2)roughnessFactor=.26; else if(ty==1)roughnessFactor=.58; else if(ty==5)roughnessFactor=.6; else if(ty==9)roughnessFactor=.3; else if(ty==3)roughnessFactor=.9;',
  sortie: LISERE + ' if(ty==3){ float tr=pow(max(dot(-vv,uAstre),0.),3.); outgoingLight+=k0*uSol*(.1+tr*.75)*(1.-uNuit*.75); } if(feu>.5) outgoingLight=k0*(1.15+1.1*uNuit);',
});
// ombres portées : la même courbure
export const OMBRE = greffe(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: 2 }), {}), OMBRE_F = greffe(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: 2, alphaTest: .42 }), {});
OMBRE.fog = OMBRE_F.fog = false;
export function maille(g, m, ombre = true) { const q = new THREE.Mesh(g, m); q.castShadow = ombre; q.receiveShadow = true; q.frustumCulled = false; q.customDepthMaterial = m.alphaTest ? OMBRE_F : OMBRE; return q; }
export function instances(g, m, n, ombre = true) { const q = new THREE.InstancedMesh(g, m, n); q.castShadow = ombre; q.receiveShadow = true; q.frustumCulled = false; q.customDepthMaterial = m.alphaTest ? OMBRE_F : OMBRE; q.count = 0; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return q; }

/* ── Formes ── */
const nue = g => g.index ? g.toNonIndexed() : g;
export const boule = (r = 1, n = 14, m) => new THREE.SphereGeometry(r, n, m || Math.ceil(n * .7)), cyl = (r0, r1, h, n = 14, ouvert = false) => new THREE.CylinderGeometry(r1, r0, h, n, 1, ouvert).translate(0, h / 2, 0), boite = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), tour = (pts, n = 20) => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), n), tore = (R, r, n = 24, m = 7, a = PI * 2) => new THREE.TorusGeometry(R, r, m, n, a);
export const tube = (pts, r, n = 16, m = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => V(...a))), n, r, m), cone = (r, h, n = 14) => new THREE.ConeGeometry(r, h, n).translate(0, h / 2, 0);
// pavé aux arêtes rondes, posé sur sa base ; 108 triangles
export function pave(w, h, d, r = .05) { r = Math.min(r, w / 2.01, h / 2.01, d / 2.01); const g = nue(new THREE.BoxGeometry(1, 1, 1, 3, 3, 3)), p = g.attributes.position, n = g.attributes.normal, v = V(), c = V(), H = [w / 2, h / 2, d / 2]; for (let i = 0; i < p.count; i++) { const a = [p.getX(i), p.getY(i), p.getZ(i)], e = a.map((k, j) => Math.abs(k) > .4 ? Math.sign(k) * H[j] : Math.sign(k) * (H[j] - r)); c.set(...e.map((k, j) => borne(k, -(H[j] - r), H[j] - r))); v.set(...e).sub(c); if (v.lengthSq() > 1e-9) v.setLength(r); p.setXYZ(i, c.x + v.x, c.y + v.y + h / 2, c.z + v.z); if (v.lengthSq() > 1e-9) { v.normalize(); n.setXYZ(i, v.x, v.y, v.z); } } return g; }
export function nappe(f, nu, nv) { const p = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(...f(i / nu, j / nv)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
// arc de porte ou de fenêtre, en volume : largeur, hauteur, épaisseur
export function arc(w, h, d, trou) { const s = new THREE.Shape(), r = w / 2, y = Math.max(0, h - r); s.moveTo(-r, 0); s.lineTo(-r, y); s.absarc(0, y, r, PI, 0, true); s.lineTo(r, 0); s.closePath(); if (trou) { const t = new THREE.Path(), q = r - trou, z = Math.max(0, h - r); t.moveTo(-q, -.01); t.lineTo(-q, z); t.absarc(0, z, q, PI, 0, true); t.lineTo(q, -.01); t.closePath(); s.holes.push(t); } return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -d / 2); }

const MM = new THREE.Matrix4(), QQ = new THREE.Quaternion(), EE = new THREE.Euler();
export const pose = (g, p = [0, 0, 0], r = [0, 0, 0], s = 1) => g.applyMatrix4(MM.compose(V(...p), QQ.setFromEuler(EE.set(...r)), typeof s === 'number' ? V(s, s, s) : V(...s)));
export function peint(g, c, fn, mt = 0) { g = nue(g); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); const a = g.attributes.position, t = new Float32Array(a.count * 3), b = C(c), q = C(c), m = new Float32Array(a.count).fill(mt); for (let i = 0; i < a.count; i++) { q.copy(b); const w = fn?.(q, a.getX(i), a.getY(i), a.getZ(i)); if (typeof w === 'number') m[i] = mt + borne(w, 0, .99); q.toArray(t, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(t, 3)); g.setAttribute('mt', new THREE.BufferAttribute(m, 1)); return g; }
// un tas de volumes peints, réunis en un seul objet : t.p(forme, couleur, [x, y, z], { r: rotation, s: échelle, m: matière, fn: retouche })
export class Tas {
  l = []; base = null;
  p(g, c, p, { r, s, m = 0, fn } = {}) { g = pose(peint(g, c, fn, m), p, r, s); if (this.base) g.applyMatrix4(this.base); this.l.push(g); return this; }
  // tout ce que f ajoute est placé et tourné ensemble
  dans(p, ry, s, f) { const av = this.base, m = new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), typeof s === 'number' ? V(s, s, s) : V(...s)); this.base = av ? av.clone().multiply(m) : m; f(this); this.base = av; return this; }
  tige(a, b, r, c, m = 1, n = 6) { const A = V(...a), B = V(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); return this.p(g, c, A.add(B).multiplyScalar(.5).toArray(), { m }); }
  geo() { return serre(mergeGeometries(this.l)); }
  fini(ombre = true) { return maille(this.geo(), DECOR, ombre); }
}
// normales et couleurs sur moins d'octets : le décor entier tient en mémoire sur un téléphone
export function serre(g) { const n = g.attributes.normal, c = g.attributes.color, a = new Int8Array(n.count * 4), b = new Uint16Array(c.count * 4), k = c.itemSize; for (let i = 0; i < n.count; i++) { a[i * 4] = n.getX(i) * 127; a[i * 4 + 1] = n.getY(i) * 127; a[i * 4 + 2] = n.getZ(i) * 127; for (let j = 0; j < 3; j++) b[i * 4 + j] = borne(c.array[i * k + j]) * 65535; } const N = new THREE.InterleavedBuffer(a, 4), K = new THREE.InterleavedBuffer(b, 4); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(N, 3, 0, true)); g.setAttribute('color', new THREE.InterleavedBufferAttribute(K, 3, 0, true)); return g; }

export const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
/* ── Halos : des lueurs toujours tournées vers nous, dessinées d'un coup. Liste de [x, y, z, taille, couleur, force] ── */
const GH = new THREE.PlaneGeometry(1, 1);
const MH = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: COURBE + 'attribute vec4 ou; attribute vec4 co; varying vec2 v; varying vec4 k; uniform float uT; void main(){ v=uv-.5; k=co; vec3 p=(modelMatrix*vec4(ou.xyz,1.)).xyz; vec4 m=viewMatrix*vec4(courbe(p),1.); float d=-m.z; k.a*=smoothstep(170.,90.,d)*(.92+.08*sin(uT*3.+ou.z*7.+ou.x)); m.xy+=position.xy*ou.w; m.z+=.4; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec2 v; varying vec4 k; void main(){ float r=length(v)*2.; float a=max(0.,1.-r); gl_FragColor=vec4(k.rgb*(a*a*.55+pow(a,7.)*.9)*k.a,1.); }' });
export function halos(L) { const g = new THREE.InstancedBufferGeometry(); g.index = GH.index; g.attributes.position = GH.attributes.position; g.attributes.uv = GH.attributes.uv; const a = [], b = []; for (const [x, y, z, t, c, f = 1] of L) { a.push(x, y, z, t); const q = C(c); b.push(q.r, q.g, q.b, f); } g.setAttribute('ou', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('co', new THREE.InstancedBufferAttribute(new Float32Array(b), 4)); g.instanceCount = L.length; const m = new THREE.Mesh(g, MH); m.frustumCulled = false; m.renderOrder = 6; return m; }
// flaques de lumière au sol : [x, z, taille, couleur, force]
const MF = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, uniforms: U, vertexShader: COURBE + 'attribute vec3 kc; varying vec2 v; varying vec3 k; void main(){ v=uv-.5; k=kc; gl_Position=projectionMatrix*viewMatrix*vec4(courbe((modelMatrix*vec4(position,1.)).xyz),1.); }', fragmentShader: 'varying vec2 v; varying vec3 k; uniform float uNuit; void main(){ float a=max(0.,1.-length(v)*2.); gl_FragColor=vec4(k*a*a*uNuit,1.); }' });
export function flaques(L) { const G = L.map(([x, z, t, c, f = 1]) => { const g = nue(new THREE.PlaneGeometry(t, t * 1.3, 1, 3).rotateX(-PI / 2).translate(x, .03, z)), k = C(c), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = k.r * f; a[i + 1] = k.g * f; a[i + 2] = k.b * f; } g.setAttribute('kc', new THREE.BufferAttribute(a, 3)); return g; }), m = new THREE.Mesh(mergeGeometries(G), MF); m.frustumCulled = false; m.renderOrder = 2; return m; }

/* ── Feuillages : des cartes découpées, éclairées comme des volumes ── */
// planche : feuilles rondes, fleurs, palme, aiguilles
let pl; const planche = () => pl ||= toile(1024, 256, g => {
  const r = (a, b) => a + Math.random() * (b - a), f = (x, y, a, l, w, t) => { g.save(); g.translate(x, y); g.rotate(a); const d = g.createLinearGradient(0, -w, 0, w); d.addColorStop(0, `hsl(0 0% ${t}%)`); d.addColorStop(.5, `hsl(0 0% ${t - 3}%)`); d.addColorStop(.53, `hsl(0 0% ${t - 13}%)`); d.addColorStop(1, `hsl(0 0% ${t - 17}%)`); g.fillStyle = d; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -w, l, 0); g.quadraticCurveTo(0, w, -l, 0); g.fill(); g.restore(); };
  for (let i = 0; i < 40; i++) { const a = r(0, 7), q = Math.sqrt(i / 40) * 92; f(128 + Math.cos(a) * q, 128 + Math.sin(a) * q, a + r(-.8, .8), r(20, 30), r(13, 20), r(80, 100)); }
  for (let i = 0; i < 19; i++) { const a = i * 2.4, q = Math.sqrt(i / 19) * 96, x = 384 + Math.cos(a) * q, y = 128 + Math.sin(a) * q; for (let k = 0; k < 5; k++) { g.save(); g.translate(x, y); g.rotate(a + k * 1.257); g.fillStyle = `hsl(0 0% ${r(88, 100)}%)`; g.beginPath(); g.ellipse(13, 0, 13, 9.5, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#ffd38a'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  g.fillStyle = '#a8a8a8'; g.fillRect(636, 0, 8, 256); for (let y = 4; y < 252; y += 8) for (const s of [-1, 1]) f(640 + s * 44 * Math.sin((y + 14) / 270 * 3.14) * .9, y + 14, s > 0 ? .55 : PI - .55, 48 * Math.sin((y + 14) / 270 * 3.14) + 8, 7, r(78, 100));
  for (let i = 0; i < 54; i++) { const a = r(0, 7), q = Math.sqrt(Math.random()) * 82; f(896 + Math.cos(a) * q, 128 + Math.sin(a) * q, r(0, 7), r(24, 36), r(6, 9), r(74, 100)); }
});
let mf; export const FEUILLE = () => { if (mf) return mf; const o = { sommet: 'float ve=uT*1.4+vP.x*.35+vP.z*.3; mo.x+=(sin(ve)+.4*sin(ve*2.7+vP.y))*souple; mo.z+=cos(ve*.8+vP.y)*souple*.7;', enteteV: 'attribute float souple;', sortie: 'vec3 vf=normalize(vM-cameraPosition); float tr=pow(max(dot(vf,uAstre),0.),3.); outgoingLight+=diffuseColor.rgb*(uSol*tr*.8+.1)*(1.-uNuit*.72);' }; mf = greffe(new THREE.MeshStandardMaterial({ map: planche(), vertexColors: true, alphaTest: .42, side: 2, roughness: .8, envMapIntensity: .45 }), o); OMBRE_F.map = planche(); greffe(OMBRE_F, { sommet: o.sommet, enteteV: o.enteteV }); OMBRE_F.fog = false; return mf; };
const dn = V();
export class Feuilles { // T : le tas dont on suit la place et l'orientation
  p = []; n = []; uv = []; c = []; s = []; ix = []; O = new THREE.Object3D(); v = V(); q = leger ? .55 : 1;
  carte(d, col, cas, l, h, souple) { const { O, v } = this, q = this.p.length / 3; O.updateMatrix(); for (const [a, b] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { v.set(a * l, b * h, 0).applyMatrix4(O.matrix); const M = this.T?.base; if (M) v.applyMatrix4(M); this.p.push(v.x, v.y, v.z); if (M) dn.copy(d).transformDirection(M); else dn.copy(d); this.n.push(dn.x, dn.y, dn.z); this.uv.push((cas + .02 + (a + .5) * .96) / 4, .01 + (b + .5) * .98); this.c.push(col.r, col.g, col.b); this.s.push(souple * (cas === 2 ? 1.4 * (.5 - b) : 1)); } this.ix.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  boules(L, n, taille, [bas, haut], cas = 0, souple = .05) { const a = C(bas), b = C(haut), c = C(0), tot = L.reduce((s, q) => s + q[3] ** 2, 0), d = V(), { O } = this; n *= this.q; taille *= this.q < 1 ? 1.25 : 1; for (const [x, y, z, r] of L) for (let i = 0, N = Math.max(3, Math.round(n * r * r / tot)); i < N; i++) { const h = rnd(-.8, 1), t = rnd(0, 2 * PI), l = Math.sqrt(1 - h * h), k = r * rnd(.76, 1.05); d.set(Math.cos(t) * l, h, Math.sin(t) * l); O.position.set(x + d.x * k, y + d.y * k * .86, z + d.z * k); O.lookAt(O.position.x + d.x + rnd(-.8, .8), O.position.y + d.y + rnd(-.8, .8), O.position.z + d.z + rnd(-.8, .8)); O.rotateZ(rnd(0, 6)); c.copy(a).lerp(b, borne(.44 + d.y * .44 + rnd(-.24, .24))); const e = taille * rnd(.75, 1.25); d.y = d.y * .8 + .3; d.normalize(); this.carte(d, c, cas, e, e, souple); } }
  // une palme ou une branche qui part d'un point, dans une direction, et retombe
  palme(x, y, z, a, l, w, col, tombe = .5, n = 1) { const { O } = this, d = V(Math.cos(a), .4, Math.sin(a)), c = C(col); O.position.set(x + Math.cos(a) * l * .42, y + l * (.12 - tombe * .3), z + Math.sin(a) * l * .42); O.rotation.set(0, 0, 0); O.rotation.order = 'YXZ'; O.rotation.y = -a - PI / 2; O.rotation.x = -PI / 2 + tombe + PI; O.rotation.z = rnd(-.2, .2); this.carte(d.normalize(), c, 2, w, l, .08); O.rotation.order = 'XYZ'; }
  fini(ombre = true) { if (!this.ix.length) return null; const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.uv, 2); f('color', this.c, 3); f('souple', this.s, 1); g.setIndex(this.ix); return maille(serre(g), FEUILLE(), ombre); }
}
