// Outils de dessin de « Toc Toc » : lumière du moment, matière unique de l'île, volumes regroupés, feuillages.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { N } from './regles.js';
export { THREE };
export const PI = Math.PI, C = c => new THREE.Color(c), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mel = (a, b, t) => a + (b - a) * t, doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mou = (dt, k) => 1 - Math.exp(-dt * k);
let graine = 1; // hasard répétable : une case se redessine toujours pareille
export const semer = n => { graine = (n * 7919 + 17) % 2147483646 + 1; for (let i = 0; i < 3; i++) alea(); }, alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; }, rnd = (a, b) => a + alea() * (b - a), choix = L => L[alea() * L.length | 0];

/* ── Le plan de l'île : cases de 2 unités, doucement déformées pour que rien ne soit tiré au cordeau ── */
export const COTE = 2, MARGE = 4, LARG = N + 2 * MARGE; // la carte du sol déborde de quatre cases sur la mer
export const onde = (x, z) => [x + .40 * Math.sin(z * .43 + 1.1) + .24 * Math.sin(x * .52 + z * .31), z + .40 * Math.sin(x * .39 + 2.2) + .22 * Math.sin(z * .55 - x * .27 + .5)];
export const droit = (x, z) => { let a = x, b = z; for (let i = 0; i < 6; i++) { const [p, q] = onde(a, b); a += x - p; b += z - q; } return [a, b]; }; // l'inverse
export const centre = i => [(i % N - N / 2 + .5) * COTE, ((i / N | 0) - N / 2 + .5) * COTE]; // sur le plan droit
export const caseDe = (x, z) => { const [a, b] = droit(x, z), i = Math.floor(a / COTE + N / 2), j = Math.floor(b / COTE + N / 2); return i >= 0 && j >= 0 && i < N && j < N ? j * N + i : -1; };
export const HT = h => h ? .55 + (h - 1) * .95 : 0; // hauteur du sol selon le niveau
export const HETAGE = 1.42;

/* ── Lumière du moment, lue par toutes les matières ── */
export const U = { uT: { value: 0 }, uH: { value: 800 }, uHaut: { value: C('#fff') }, uBas: { value: C('#fff') }, uSol: { value: C('#fff') }, uTerre: { value: C('#fff') }, uSoir: { value: 0 }, uNeige: { value: 0 }, uAstre: { value: V(-.5, .5, .4).normalize() }, uBond: { value: null }, uCarte: { value: null }, uCarte0: { value: null }, uPasse: { value: 1 }, uLum: { value: null },
  uH1: { value: C('#86e048') }, uH2: { value: C('#2fae4e') }, uH3: { value: C('#c8ee72') }, uSable: { value: C('#ffe2b0') }, uRoc1: { value: C('#d98f63') }, uRoc2: { value: C('#8d4a4a') }, uBrumeC: { value: C('#bfe4ff') }, uPave: { value: C('#e8cfae') } };
export const BRUIT = `float b1(vec2 p){p=mod(p,vec2(289.));return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} vec2 b2(vec2 p){return vec2(b1(p),b1(p+37.3));} float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(b1(i),b1(i+vec2(1,0)),f.x),mix(b1(i+vec2(0,1)),b1(i+1.),f.x),f.y);} float bf(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*bn(p);p=p*2.03+7.1;a*=.5;}return r;}
float pierres(vec2 p,out float id){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; id=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=b2(i+g)*.7+.15; float d=length(g+o-f); if(d<a){b=a;a=d;id=b1(i+g+5.);} else if(d<b)b=d; } return b-a; }\n`;
// ce qui rebondit : une petite carte dit, pour chaque case, de combien l'étirer et la soulever
export const BOND = 'vec4 bo=texelFetch(uBond,ivec2(int(mod(pied.w+.5,48.)),int((pied.w+.5)/48.)),0); transformed.y=pied.y+(transformed.y-pied.y)*(1.+bo.y)+bo.x; transformed.xz=pied.xz+(transformed.xz-pied.xz)*(1.+bo.z);';
export function greffe(m, { sommet = '', couleur = '', relief = '', rugueux = '', sortie = '', entete = '', enteteV = '', uni = {} }) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, uni); const tete = 'varying vec3 vM,vO,vN0; uniform sampler2D uLum; uniform float uT,uSoir,uNeige,uPasse; uniform vec3 uHaut,uBas,uSol,uTerre,uAstre,uBrumeC;\n';
    s.vertexShader = tete + 'uniform sampler2D uBond;\n' + enteteV + '\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${sommet}\n vec4 mo=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n mo=instanceMatrix*mo;\n#endif\n vM=(modelMatrix*mo).xyz; vO=position; vN0=normal;`);
    s.fragmentShader = tete + BRUIT + entete + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + couleur).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rugueux).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + relief).replace('#include <opaque_fragment>', sortie + '\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => sommet + couleur + relief + rugueux + sortie + entete + enteteV; return m;
}
export const LISERE = 'vec3 nM=inverseTransformDirection(normal,viewMatrix); float fz=1.-max(dot(normalize(cameraPosition-vM),nM),0.); outgoingLight+=mix(uSol,uHaut,.3)*(.3+.7*max(nM.y,0.))*fz*fz*fz*.32*(diffuseColor.rgb*.75+.25); outgoingLight+=diffuseColor.rgb*vec3(1.,.60,.26)*texture2D(uLum,vM.xz/40.+.5).r*uSoir*1.9*smoothstep(3.6,.4,vM.y);';
export const LAMPE = 'outgoingLight+=diffuseColor.rgb*vec3(1.,.60,.26)*texture2D(uLum,vM.xz/40.+.5).r*uSoir*1.7*smoothstep(3.6,.4,vM.y);';

/* ── La matière de l'île : un seul programme, le numéro de matière est porté par les points ──
   0 peinture, 1 crépi, 2 tuiles, 3 bois, 4 pierre, 5 roche, 6 céramique, 7 vitre, 8 tissu, 9 sol, 10 pavés, 11 lumière, 12 terre du potager */
export const M = { peint: 0, crepi: 1, tuile: 2, bois: 3, pierre: 4, roche: 5, email: 6, vitre: 7, tissu: 8, sol: 9, pave: 10, lueur: 11, sillon: 12 };
const MATIERE = { enteteV: 'attribute vec4 pied; attribute vec4 mt; varying vec4 vT;', entete: 'varying vec4 vT; uniform sampler2D uCarte,uCarte0; uniform vec3 uH1,uH2,uH3,uSable,uRoc1,uRoc2,uPave; float haut0,brille;',
  sommet: 'vT=mt; vec3 repos=transformed; ' + BOND,
  couleur: `float id=floor(vT.z+.5); haut0=0.; brille=.82; vec3 cb=diffuseColor.rgb; float gr=bn(vO.xz*3.1+vO.y*2.7);
if(id<.5){ cb*=.94+.1*gr; brille=.62; }
else if(id<1.5){ float t=bf(vT.xy*2.3+3.),q=smoothstep(.62,.72,bn(vT.xy*.9+11.)); vec2 br=vT.xy*vec2(3.4,6.8); br.x+=.5*mod(floor(br.y),2.); vec2 fb=fract(br)-.5; float jo=max(smoothstep(.38,.47,abs(fb.x)),smoothstep(.30,.44,abs(fb.y))); vec3 bri=mix(cb*vec3(.86,.66,.56)*(.85+.3*b1(floor(br))),cb*1.03,jo); cb*=.9+.17*t; cb=mix(cb,bri,q*.75); haut0=t*.5-q*(1.-jo)*.0+q*(1.-jo)*.35; brille=.9; }
else if(id<2.5){ vec2 q=vT.xy*vec2(4.2,4.4); float r=floor(q.y); q.x+=.5*mod(r,2.); vec2 f=fract(q); float c=floor(q.x),bo=f.y-.24*(1.-pow(abs(f.x*2.-1.),2.2))*1.; float ha=b1(vec2(c,r)+floor(vT.w*9.)); float bas=smoothstep(-.22,.08,bo+.0); cb*=.84+.3*ha; cb=mix(cb,cb*vec3(1.13,.98,.86),step(.8,b1(vec2(r,c)))); cb*=mix(.56,1.,smoothstep(0.,.16,f.y+.22-.24*(1.-pow(abs(f.x*2.-1.),2.))))*(.9+.16*smoothstep(1.,.2,f.y))*mix(.74,1.,smoothstep(0.,.08,min(f.x,1.-f.x)+.02)); haut0=(1.-f.y)*.9+(1.-pow(abs(f.x*2.-1.),3.))*.55; brille=.55; }
else if(id<3.5){ float l=floor(vT.y*4.5),v=bf(vec2(vT.x*1.6+l*7.,vT.y*16.)); float jo=smoothstep(.0,.06,abs(fract(vT.y*4.5)-.5)*-1.+.5); cb*=(.80+.36*v)*(.93+.12*b1(vec2(l,3.)))*mix(.62,1.,jo); haut0=v*.4+jo*.5; brille=.6; }
else if(id<4.5){ float k; float d=pierres(vT.xy*2.6,k); float jo=smoothstep(.03,.17,d); cb*=mix(.55,1.,jo)*(.82+.3*k)*(.9+.2*bn(vT.xy*14.)); haut0=jo*1.1+bn(vT.xy*9.)*.2; }
else if(id<5.5){ float y=vO.y+bn(vO.xz*.8)*.35, k; float d=pierres(vec2(vT.x*.95,vO.y*1.5)+2.,k); float jo=smoothstep(.0,.22,d), str=bn(vec2(y*5.,vT.x*.35)); cb=mix(uRoc2,uRoc1,clamp(.18+.62*str+.4*(k-.5)+.2*jo,0.,1.)); cb*=mix(.68,1.,jo)*(.9+.2*bn(vT.xy*8.)); float mou=smoothstep(.40,.0,-vT.w)*smoothstep(.35,.62,bn(vT.xx*2.3)+.35+vT.w*.8); cb=mix(cb,mix(uH2,uH1,bn(vT.xy*7.))*.92,mou); cb=mix(uSable*(.86+.16*gr),cb,smoothstep(-.02,.26,vO.y+bn(vO.xz*2.)*.16-.08)); haut0=jo*1.3+str*.5; }
else if(id<6.5){ cb*=.96+.07*gr; brille=.2; }
else if(id<7.5){ vec3 vi=normalize(cameraPosition-vM); float r=.5+.5*reflect(-vi,normalize(vN0)).y; cb=mix(cb,mix(uBas,uHaut,r)*.8,.45+.2*step(.5,fract((vT.x+vT.y)*1.1))); brille=.12; }
else if(id<8.5){ cb*=.93+.1*sin(vT.x*70.)*sin(vT.y*70.)*smoothstep(.9,.2,fwidth(vT.x)*70.)+.06*gr; brille=.95; }
else if(id<9.5){ vec2 uv=(vT.xy+4.)/20.; vec4 ca=mix(texture2D(uCarte0,uv),texture2D(uCarte,uv),uPasse); float n=bf(vO.xz*1.3),n2=bn(vO.xz*6.),n3=bn(vO.xz*.42+9.); cb=mix(uH2,uH1,smoothstep(.2,.72,n+.18*n2)); cb=mix(cb,uH3,smoothstep(.55,.95,n3)*.55); float ch=smoothstep(.36,.62,ca.g+(n2-.5)*.24+(n-.5)*.3); cb=mix(cb,uPave*(.72+.2*n2),ch*.92); float pl=smoothstep(.62,.86,ca.a+(n2-.5)*.3+(n-.5)*.3); cb=mix(cb,uSable*(.9+.14*n2),pl); cb*=1.-.50*ca.b; haut0=n2*.35+n*.4; brille=.92; }
else if(id<10.5){ cb*=.86+.24*bn(vT.xy*9.); haut0=bn(vO.xz*11.)*.3; brille=.8; }
else if(id<11.5){ brille=.4; }
else { float s=bn(vO.xz*9.); cb*=.72+.4*s; haut0=s*.8; brille=.95; }
{ float ne=uNeige*smoothstep(.50,.62,vN0.y+(bn(vO.xz*3.)-.5)*.16); if(id>.5&&id<11.5&&id!=7.&&id!=11.) cb=mix(cb,vec3(.93,.965,1.),ne*(id>8.5&&id<9.5?0.:id>5.5?.0:.96)); }
diffuseColor.rgb=cb;`,
  rugueux: 'roughnessFactor=brille;',
  relief: 'if(haut0!=0.){ float am=.030/(1.+length(fwidth(vM))*22.); vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition); float hx=dFdx(haut0)*am,hy=dFdy(haut0)*am; vec3 r1=cross(py,normal),r2=cross(normal,px); float de=dot(px,r1); normal=normalize(abs(de)*normal-sign(de)*(hx*r1+hy*r2)); }',
  sortie: LISERE + `float idS=floor(vT.z+.5); if(idS==7.){ float al=step(.32,b1(floor(vT.w*97.)+vec2(3.,7.))); outgoingLight=mix(outgoingLight,vec3(1.,.62,.26)*(1.15+.35*sin(vT.x*9.)*.3)*1.6,uSoir*al); } else if(idS==11.) outgoingLight=diffuseColor.rgb*(.85+1.5*uSoir); outgoingLight+=diffuseColor.rgb*uTerre*.10;` };
export const matiere = (o = {}) => greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: 2, ...o }), MATIERE);

/* ── Regrouper : beaucoup de petits volumes, un seul objet à dessiner ── */
const gardees = new Map(), garde = (k, f) => { let g = gardees.get(k); if (!g) { g = f(); if (!g.index) { g = g.clone(); g.setIndex([...Array(g.attributes.position.count).keys()]); } gardees.set(k, g); } return g; };
export const boule = (n = 14) => garde('b' + n, () => new THREE.SphereGeometry(1, n, Math.ceil(n * .7))), bloc = (l, h, p, r = .05, n = 2) => garde(`c${l.toFixed(3)},${h.toFixed(3)},${p.toFixed(3)},${r},${n}`, () => new RoundedBoxGeometry(l, h, p, n, Math.min(r, l / 2.05, h / 2.05, p / 2.05))), fut = (r0, r1, h, n = 14) => garde(`f${r0},${r1},${h},${n}`, () => new THREE.CylinderGeometry(r1, r0, h, n).translate(0, h / 2, 0)), tore = (R, r, n = 24, m = 8, arc = 2 * PI) => garde(`t${R},${r},${n},${m},${arc}`, () => new THREE.TorusGeometry(R, r, m, n, arc)), disque = (r, n = 20) => garde(`d${r},${n}`, () => new THREE.CircleGeometry(r, n).rotateX(-PI / 2)), cone = (r, h, n = 14) => fut(r, .001, h, n);
export const anneaux = (r, n = 30, k = 12) => garde(`a${r},${n},${k}`, () => new THREE.RingGeometry(.001, r, n, k).rotateX(-PI / 2)), tour = (cle, pts, n = 24) => garde('l' + cle + n, () => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), n)), fil = (P, r, n = 12, m = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => V(...p))), n, r, m), capsule = (r, h, n = 12) => garde(`k${r},${h},${n}`, () => new THREE.CapsuleGeometry(r, h, 5, n)), plaque = (cle, forme, h, bi = .02, seg = 8) => garde('p' + cle, () => { const f = new THREE.Shape(); forme(f); return new THREE.ExtrudeGeometry(f, { depth: Math.max(.001, h - bi * 2), bevelEnabled: bi > 0, bevelSize: bi, bevelThickness: bi, bevelOffset: -bi, bevelSegments: 2, curveSegments: seg }).translate(0, 0, -h / 2 + bi); });

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = V(), _s = V(), _n = V(), _v = V(), _c = C(0), _b = C(0), _nm = new THREE.Matrix3();
export class Tas {
  p = []; n = []; c = []; t = []; ix = []; d = null; ph = 0; // d : repère courant (matrice), ph : numéro propre à l'objet
  // géométrie g, matière m, couleur c ; fn(couleur, x, y, z) retouche chaque point ; uv : échelle du dessin
  met(g, m, c, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, s = 1, fn, uv = 1, tw = this.ph, long } = {}) {
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), typeof s === 'number' ? _s.set(s, s, s) : _s.set(...s)); if (this.d) _m.premultiply(this.d); _nm.getNormalMatrix(_m); _b.set(c);
    const P = g.attributes.position, Q = g.attributes.normal, o = this.p.length / 3, sx = _s.x * uv, sy = _s.y * uv, sz = _s.z * uv; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox, L = [(bb.max.x - bb.min.x) * sx, (bb.max.y - bb.min.y) * sy, (bb.max.z - bb.min.z) * sz];
    for (let i = 0; i < P.count; i++) {
      const a = P.getX(i), b = P.getY(i), e = P.getZ(i); _v.set(a, b, e).applyMatrix4(_m); _n.set(Q.getX(i), Q.getY(i), Q.getZ(i)); const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z); let u, v, lu, lv; if (az >= ax && az >= ay) { u = a * sx; v = b * sy; lu = L[0]; lv = L[1]; } else if (ay >= ax) { u = a * sx; v = e * sz; lu = L[0]; lv = L[2]; } else { u = e * sz; v = b * sy; lu = L[2]; lv = L[1]; } if (m === 3 && (long ? long === 'y' && lu < lv : lv > lu)) { const w = u; u = v; v = w; }
      _n.applyMatrix3(_nm).normalize(); this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z); _c.copy(_b); fn?.(_c, a, b, e, _v); this.c.push(_c.r, _c.g, _c.b); this.t.push(u + tw * 3.7, v + tw * 1.3, m, tw);
    } const I = g.index, inv = _m.determinant() < 0; if (I) for (let i = 0; i < I.count; i += 3) { const a = I.getX(i) + o, b = I.getX(i + 1) + o, e = I.getX(i + 2) + o; inv ? this.ix.push(a, e, b) : this.ix.push(a, b, e); } else for (let i = 0; i < P.count; i += 3) this.ix.push(o + i, o + i + 1, o + i + 2); return this;
  }
  point(x, y, z, nx, ny, nz, c, u, v, m, w = 0) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c.r, c.g, c.b); this.t.push(u, v, m, w); return this.p.length / 3 - 1; }
  get vide() { return !this.ix.length; }
}
// un groupe de points seul, hors de l'île (moulin qui tourne, bateau qui flotte…) ; « pied » neutre
export function seul(tas, mat, ombre = true) { const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', tas.p, 3); f('normal', tas.n, 3); f('color', tas.c, 3); if (tas.s) { f('uv', tas.u, 2); f('souple', tas.s, 1); } else f('mt', tas.t, 4); const pi = new Float32Array(tas.p.length / 3 * 4); for (let i = 3; i < pi.length; i += 4) pi[i] = 479; g.setAttribute('pied', new THREE.BufferAttribute(pi, 4)); g.setIndex(tas.ix); const m = new THREE.Mesh(g, mat); m.castShadow = ombre; m.receiveShadow = true; return m; }

/* ── Feuillages, herbes et fleurs : petites cartes découpées, éclairées comme des volumes ── */
export const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// planche de 8 dessins : feuilles, fleurs, palme, aiguilles, plein, marguerite, herbes, érable
let _pl; const planche = () => { if (_pl) return _pl; const src = toile(2048, 256, dessinPlanche).image, d = src.getContext('2d').getImageData(0, 0, 2048, 256), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3] < 8) { a[i] = a[i + 1] = a[i + 2] = 205; } // le vide prend la couleur des feuilles : pas de liseré sombre
  _pl = new THREE.DataTexture(new Uint8Array(a.buffer), 2048, 256, THREE.RGBAFormat); _pl.flipY = true; _pl.colorSpace = THREE.SRGBColorSpace; _pl.anisotropy = 8; _pl.generateMipmaps = true; _pl.minFilter = THREE.LinearMipmapLinearFilter; _pl.magFilter = THREE.LinearFilter; _pl.needsUpdate = true; return _pl; };
const dessinPlanche = g => {
  const f = (x, y, a, l, w, t) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `hsl(0 0% ${t}%)`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -w, l, 0); g.quadraticCurveTo(0, w, -l, 0); g.fill(); g.strokeStyle = '#ffffff66'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore(); }, R = Math.random;
  for (let i = 0; i < 40; i++) { const a = R() * 7, r = Math.sqrt(R()) * 90; f(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, R() * 7, 22 + R() * 10, 13 + R() * 6, 74 + R() * 26); }
  for (let i = 0; i < 17; i++) { const a = i * 2.4, r = Math.sqrt(i / 17) * 92, x = 384 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; for (let k = 0; k < 5; k++) { g.save(); g.translate(x, y); g.rotate(a + k * 1.257); g.fillStyle = `hsl(0 0% ${88 + R() * 12}%)`; g.beginPath(); g.ellipse(15, 0, 15, 10.5, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#ffd9a0'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  g.strokeStyle = '#d8d8d8'; g.lineWidth = 7; g.beginPath(); g.moveTo(640, 254); g.lineTo(640, 6); g.stroke(); for (let y = 12; y < 250; y += 8) for (const s of [-1, 1]) { const l = 16 + 88 * Math.sin(PI * Math.min(1, (y + 12) / 262)) ** .7; g.strokeStyle = `hsl(0 0% ${72 + R() * 28}%)`; g.lineWidth = 8; g.beginPath(); g.moveTo(640, y + 6); g.quadraticCurveTo(640 + s * l * .6, y + 2, 640 + s * l, y + 34); g.stroke(); }
  for (let i = 0; i < 60; i++) { const a = R() * 7, r = Math.sqrt(R()) * 84; f(896 + Math.cos(a) * r, 128 + Math.sin(a) * r, R() * 7, 26 + R() * 12, 6 + R() * 3, 70 + R() * 30); }
  g.fillStyle = '#fff'; g.fillRect(1024, 0, 256, 256);
  for (let k = 0; k < 11; k++) { g.save(); g.translate(1408, 128); g.rotate(k * 2 * PI / 11); g.fillStyle = `hsl(0 0% ${88 + (k % 3) * 6}%)`; g.beginPath(); g.ellipse(70, 0, 50, 26, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#ffc24a'; g.beginPath(); g.arc(1408, 128, 34, 0, 7); g.fill();
  for (let i = 0; i < 15; i++) { const x = 1664 + (i - 7) * 15, h = 130 + R() * 118, d = (i - 7) * 5 + (R() - .5) * 30, w = 9; g.fillStyle = `hsl(0 0% ${70 + R() * 30}%)`; g.beginPath(); g.moveTo(x - w, 256); g.quadraticCurveTo(x - w * .6, 256 - h * .6, x + d, 256 - h); g.quadraticCurveTo(x + w * .8, 256 - h * .6, x + w, 256); g.fill(); }
  for (let i = 0; i < 30; i++) { const a = R() * 7, r = Math.sqrt(R()) * 92, x = 1920 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, b = R() * 7, t = 74 + R() * 26; for (let k = -2; k < 3; k++) f(x + Math.cos(b + k * .72) * 13, y + Math.sin(b + k * .72) * 13, b + k * .72, 17 - Math.abs(k) * 3, 8, t); }
};
export const CAS = { feuille: 0, fleur: 1, palme: 2, aiguille: 3, plein: 4, marguerite: 5, herbe: 6, erable: 7 };
export class Feuilles {
  p = []; n = []; c = []; u = []; s = []; ix = []; O = new THREE.Object3D();
  carte(d, col, cas, l, h, souple, pli = 0) { const { O } = this, q = this.p.length / 3; O.updateMatrix(); for (const [a, b] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { _v.set(a * l, b * h, pli * (b > 0 ? 1 : 0)).applyMatrix4(O.matrix); this.p.push(_v.x, _v.y, _v.z); this.n.push(d.x, d.y, d.z); this.u.push((cas + .02 + (a + .5) * .96) / 8, .01 + (b + .5) * .98); this.c.push(col.r, col.g, col.b); this.s.push(typeof souple === 'number' ? souple : souple[b > 0 ? 1 : 0]); } this.ix.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  // masses de feuillage : boules [x, y, z, rayon], n cartes en tout, du foncé en bas au clair en haut
  boules(L, n, taille, [bas, haut], cas = 0, souple = .05) { const a = C(bas), b = C(haut), c = C(0), tot = L.reduce((s, q) => s + q[3] ** 2, 0), d = V(), { O } = this; for (const [x, y, z, r] of L) for (let i = 0, k0 = Math.max(3, Math.round(n * r * r / tot)); i < k0; i++) { const h = rnd(-.85, 1), t = rnd(0, 2 * PI), l = Math.sqrt(1 - h * h), k = r * rnd(.72, 1.05); d.set(Math.cos(t) * l, h, Math.sin(t) * l); O.position.set(x + d.x * k, y + d.y * k * .88, z + d.z * k); O.lookAt(O.position.x + d.x + rnd(-.8, .8), O.position.y + d.y + rnd(-.8, .8), O.position.z + d.z + rnd(-.8, .8)); O.rotateZ(rnd(0, 6)); c.copy(a).lerp(b, borne(.44 + d.y * .44 + rnd(-.24, .24))); const e = taille * rnd(.75, 1.25); d.y = d.y * .8 + .3; d.normalize(); this.carte(d, c, cas, e, e, souple); } }
  // un brin planté au sol, tourné au hasard
  brin(x, y, z, col, cas, l, h, souple = .1, inc = 0) { const { O } = this, r = rnd(0, 6.3); O.position.set(x, y + h * .5 * Math.cos(inc) - .01, z); O.rotation.set(-inc, r, 0, 'YXZ'); this.carte(_n.set(0, 1, 0), col, cas, l, h, [0, souple]); O.rotation.set(0, 0, 0); }
  plat(x, y, z, col, cas, l, souple = .1, inc = .35) { const { O } = this; O.position.set(x, y, z); O.rotation.set(-PI / 2 + rnd(-inc, inc), 0, rnd(0, 6), 'YXZ'); this.carte(_n.set(0, 1, 0), col, cas, l, l, souple); O.rotation.set(0, 0, 0); }
  // un volume quelconque ajouté au feuillage (tiges, fruits) : il bougera avec le vent
  met(g, col, x, y, z, { s = 1, rx = 0, ry = 0, rz = 0, souple = .05, fn } = {}) { _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), typeof s === 'number' ? _s.set(s, s, s) : _s.set(...s)); _nm.getNormalMatrix(_m); const P = g.attributes.position, Q = g.attributes.normal, o = this.p.length / 3; _b.set(col); for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i); _c.copy(_b); fn?.(_c, _v.x, _v.y, _v.z); _v.applyMatrix4(_m); _n.fromBufferAttribute(Q, i).applyMatrix3(_nm).normalize(); this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z); this.c.push(_c.r, _c.g, _c.b); this.u.push(4.5 / 8, .5); this.s.push(souple); } const I = g.index; if (I) for (let i = 0; i < I.count; i++) this.ix.push(I.getX(i) + o); else for (let i = 0; i < P.count; i++) this.ix.push(o + i); }
}
export const matFeuilles = (o = {}) => greffe(new THREE.MeshStandardMaterial({ map: planche(), vertexColors: true, alphaTest: .42, side: 2, roughness: .82, ...o }), { enteteV: 'attribute float souple; attribute vec4 pied;', sommet: 'float ve=uT*1.35+transformed.x*.35+transformed.z*.28; transformed.x+=(sin(ve)+.4*sin(ve*2.7+transformed.y))*souple; transformed.z+=cos(ve*.8+transformed.y)*souple*.7; ' + BOND,
  relief: 'normal=normalize(vNormal);', sortie: 'outgoingLight+=diffuseColor.rgb*uSol*(.10+.16*pow(max(dot(normalize(vM-cameraPosition),uAstre),0.),2.)); outgoingLight+=diffuseColor.rgb*uTerre*.12;' + LAMPE });

let _r; export const rond = () => _r ||= toile(128, 128, g => { const d = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) d.addColorStop(i / 10, `rgba(255,255,255,${(1 - i / 10) ** 2.3})`); g.fillStyle = d; g.fillRect(0, 0, 128, 128); });
