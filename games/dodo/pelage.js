// « Dodo » : la fourrure et la mousse. Chaque sommet se souvient de ce qui lui arrive : boue, mousse, eau, poil gonflé, purée, sens du poil.
import { THREE, C, V, PI, borne, LUNE } from './formes.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { couches as hauteurs } from '../../commun/rendu/couches.js';

/* ── Modelage : une surface sans couture autour d'ellipsoïdes fondus ensemble ── */
export const ell = (x, y, z, e) => { const a = (x - e[0]) / e[3], b = (y - e[1]) / e[4], c = (z - e[2]) / e[5], k = Math.hypot(a, b, c); return (k - 1) * k / (Math.hypot(a / e[3], b / e[4], c / e[5]) || 1); };
export const fondre = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const volume = (L, k = .22) => (x, y, z) => { let d = ell(x, y, z, L[0]); for (let i = 1; i < L.length; i++) d = fondre(d, ell(x, y, z, L[i]), L[i][6] || k); return d; };
const icos = {}; const ico = n => { if (!icos[n]) { const g = new THREE.IcosahedronGeometry(1, n); g.deleteAttribute('uv'); g.deleteAttribute('normal'); icos[n] = mergeVertices(g, 1e-4); } return icos[n]; };
export const pente = (f, x, y, z, o = V()) => { const e = .004; return o.set(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(); };
// le premier point de la surface en venant de loin
export function toucher(f, o, d, max = 2.4) { let a = max; const g = t => f(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t); for (let i = 0; i < 48; i++) { const b = a - max / 48; if (g(b) <= 0) { let p = b, q = a; for (let k = 0; k < 14; k++) { const m = (p + q) / 2; g(m) > 0 ? q = m : p = m; } return (p + q) / 2; } a = b; } return 0; }
// les couches de poils se contentent d'un triangle sur quatre : mêmes sommets, un index plus large
const LARGES = new Map(), large = (n, ix) => { if (LARGES.has(n)) return LARGES.get(n); const N = n + 1, par = N * N * 3, R = []; for (let f = 0; f < 20; f++) { const v = [], a = i => ix.array[f * par + i]; let q = 0; for (let i = 0; i < N; i++) { v[i] ||= []; v[i + 1] ||= []; for (let j = 0; j < 2 * (N - i) - 1; j++, q += 3) { const k = j >> 1; if (j % 2 === 0) { v[i][k + 1] = a(q); v[i + 1][k] = a(q + 1); v[i][k] = a(q + 2); } else { v[i][k + 1] = a(q); v[i + 1][k + 1] = a(q + 1); v[i + 1][k] = a(q + 2); } } } for (let i = 0; i < N; i += 2) for (let k = 0; k < N - i; k += 2) { R.push(v[i][k + 2], v[i + 2][k], v[i][k]); if (k + 2 < N - i) R.push(v[i][k + 2], v[i + 2][k + 2], v[i + 2][k]); } } const o = new THREE.BufferAttribute(new Uint16Array(R), 1); LARGES.set(n, o); return o; };
export function modeler(f, n, c = [0, 0, 0], enfle = 0) {
  if (n > 20 && n % 2 === 0) n++; const src = ico(n), p = src.attributes.position, g = new THREE.BufferGeometry(), N = p.count, P = new Float32Array(N * 3), Q = new Float32Array(N * 3), q = V();
  for (let i = 0; i < N; i++) { const d = [p.getX(i), p.getY(i), p.getZ(i)], t = toucher(f, c, d), x = c[0] + d[0] * t, y = c[1] + d[1] * t, z = c[2] + d[2] * t; pente(f, x, y, z, q); P.set([x + q.x * enfle, y + q.y * enfle, z + q.z * enfle], i * 3); Q.set([q.x, q.y, q.z], i * 3); }
  g.setIndex(src.index); if (n > 20) g.userData.large = large(n, src.index); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); return g;
}

/* ── Ce que chaque sommet retient ── */
// peau(q, x, y, z) donne la couleur, long(x, y, z) la longueur du poil (0 à 1,3)
export function habiller(g, peau, long, grain) {
  const p = g.attributes.position, N = p.count, c = new Float32Array(N * 3), G = new Float32Array(N * 4), q = C(0);
  for (let i = 0; i < N; i++) { const x = grain ? grain[i * 3] : p.getX(i), y = grain ? grain[i * 3 + 1] : p.getY(i), z = grain ? grain[i * 3 + 2] : p.getZ(i); peau(q, x, y, z, i); q.toArray(c, i * 3); G.set([x, y, z, long(x, y, z, i)], i * 4); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('grain', new THREE.BufferAttribute(G, 4));
  for (const k of ['etat', 'etat2']) { const a = new THREE.BufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } return g;
}

const GLSL = /* glsl */`
vec3 h33(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }
float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec4 cel(vec3 p){ vec3 i=floor(p),f=fract(p); vec4 r=vec4(0.,0.,0.,9.); for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){ vec3 g=vec3(x,y,z),o=g+.5+(h33(i+g)-.5)*.75-f; float d=dot(o,o); if(d<r.w) r=vec4(o,d); } return r; }
`;
const COMMUN = /* glsl */`attribute vec4 grain,etat,etat2; varying vec4 vG,vE; varying float vP; uniform vec4 uDoigt,uSouffle; uniform vec3 uVit; uniform float uT;\n`;

export function reglerPelage(o = {}) { // ce que partagent toutes les parties d'un même bébé
  const v = (x) => ({ value: x }); return { uL: v(o.long ?? .13), uD: v(o.dens ?? 46), uDoigt: v(new THREE.Vector4(0, -99, 0, 0)), uSouffle: v(new THREE.Vector4(0, -99, 0, 0)), uVit: v(V()), uT: v(0), uBoue: v(C('#5b3a22')), uPuree: v(C('#ff9a2e')), uPointe: v(C(o.pointe || '#fff4e0')), uBoucle: v(o.boucle || 0), uGonf: v(o.gonf ?? .75), uBril: v(0), uRose: v(0), uTon: v(C('#fff')) };
}
const brancher = (m, U, vert, frag, cle, fin = '') => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uLune: LUNE }); s.vertexShader = COMMUN + vert[0] + s.vertexShader.replace('#include <begin_vertex>', vert[1]).replace('#include <beginnormal_vertex>', vert[2] || '#include <beginnormal_vertex>'); s.fragmentShader = GLSL + 'varying vec4 vG,vE; varying float vP; uniform vec3 uLune;\n' + frag[0] + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + frag[1]).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (frag[2] || '')).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (frag[3] || '')).replace('#include <opaque_fragment>', fin + '\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'dodo-' + cle; return m; };

// un bébé propre et sec se passe du calcul des taches : elles vaudraient zéro
const SALIR = /* glsl */`float bo=0.,pu=0.; if(vE.x>0.) bo=smoothstep(.32,.5,vE.x+(n3(vG.xyz*9.)-.5)*.5+(n3(vG.xyz*26.)-.5)*.16); if(vP>.09) pu=smoothstep(.34,.46,vP+(n3(vG.xyz*11.+5.)-.5)*.5);`;
const UF = 'uniform vec3 uBoue,uPuree,uPointe,uTon; uniform float uD,uBoucle,uBril,uRose,uT;\n';

export function matieresPelage(U, { lisse = false, rugueux = .8 } = {}) {
  // la peau, sous les poils : c'est elle qu'on voit chez le poulpe et l'éléphanteau
  const peau = brancher(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: lisse ? .42 : .95, clearcoat: lisse ? .35 : 0, clearcoatRoughness: .3, sheen: lisse ? .5 : 0, sheenColor: C('#ffd8e8'), sheenRoughness: .4 }), U,
    ['', '#include <begin_vertex>\n vG=grain; vE=etat; vP=etat2.x;'],
    [UF, SALIR + (lisse ? 'float mo=vE.z; diffuseColor.rgb*=uTon*(.95+.1*n3(vG.xyz*7.)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,.82,.86),uRose*.6);' : 'float mo=0.; diffuseColor.rgb*=mix(1.,.5,smoothstep(.02,.16,vG.w));') + ' diffuseColor.rgb=mix(diffuseColor.rgb,uBoue*(.75+.5*n3(vG.xyz*22.)),bo); diffuseColor.rgb=mix(diffuseColor.rgb,uPuree,pu);', 'roughnessFactor=mix(roughnessFactor,.16,max(max(bo*.7,pu*.8),mo));'], 'peau' + lisse,
    lisse ? 'float fz=1.-max(dot(normalize(vViewPosition),normal),0.); outgoingLight+=(uLune*.5+diffuseColor.rgb*.5)*fz*fz*fz*.55;' : '');
  // les poils : la forme redessinée en couches, où il ne reste que des brins
  const poil = brancher(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rugueux, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), U,
    ['attribute float couche; varying float vH; uniform float uL,uGonf;\n', /* glsl */`#include <begin_vertex>
      vH=couche; vG=grain; vE=etat; vP=etat2.x; float mou=etat.z*(1.-etat.w), sale=clamp(etat.x*1.2,0.,1.);
      mat3 mw=mat3(modelMatrix); float ec=length(mw[0]); vec3 wp=(modelMatrix*vec4(position,1.)).xyz, nw=normalize(mw*normal);
      vec3 pli=vec3(0.,-.85-.6*mou,.12)+normalize(mw*(etat2.yzw+1e-5))*min(1.4,length(etat2.yzw))*1.1+uVit;
      pli+=vec3(sin(uT*1.3+wp.y*3.+wp.x*2.),0.,cos(uT*1.1+wp.x*3.))*.05*(1.-mou);
      vec3 dd=wp-uDoigt.xyz; float ap=exp(-dot(dd,dd)*22.)*uDoigt.w; vec3 ta=dd-nw*dot(dd,nw); pli+=ta/(length(ta)+.04)*ap*2.6;
      vec3 ds=wp-uSouffle.xyz; float so=exp(-dot(ds,ds)*2.6)*uSouffle.w; vec3 ts=ds-nw*dot(ds,nw); pli+=(ts/(length(ts)+.1)*1.5+vec3(sin(uT*31.+wp.x*14.),sin(uT*37.+wp.y*15.),0.)*.5)*so;
      float lg=uL*grain.w*(1.+uGonf*etat.w)*mix(1.,.62,mou)*mix(1.,.6,sale)*(1.-.62*ap)*(1.-.35*so);
      vec3 di=normalize(nw+pli*couche*.95); di+=nw*max(0.,.12-dot(di,nw)); transformed+=(transpose(mw)*di)/ec*lg*couche;`],
    [UF + 'varying float vH;\n', SALIR + /* glsl */`
      float mou=vE.z*(1.-vE.w), hu=0.; if(vG.w<.02) discard; if(mou>.27) hu=step(.42,mou+(n3(vG.xyz*7.)-.5)*.3);
      vec3 q=vG.xyz*uD*mix(1.,.5,max(hu,bo)); if(uBoucle>0.){ float an=vH*(5.+3.*n3(vG.xyz*6.))*uBoucle; q+=vec3(cos(an),sin(an),sin(an*1.3))*.34*vH*uBoucle; }
      vec3 i=floor(q),f=fract(q)-.5,h=h33(i); f-=(h-.5)*.5; float t=.42+.58*h.x, br=.57*sqrt(max(0.,1.-vH/t))-length(f);
      if(vH>.001){ diffuseColor.a=clamp(br/max(fwidth(br),.02)+.5,0.,1.); if(diffuseColor.a<.1) discard; }
      diffuseColor.rgb*=uTon; vec3 cb=diffuseColor.rgb; diffuseColor.rgb=cb*mix(.5,1.08,smoothstep(0.,.8,vH))*(.88+.24*h.y); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45+uPointe*.55,vH*vH*vH*.32*(1.-hu)); diffuseColor.rgb*=mix(1.,.6,hu*.9);
      diffuseColor.rgb=mix(diffuseColor.rgb,uBoue*(.6+.7*h.y)*(.55+.6*vH),bo); diffuseColor.rgb=mix(diffuseColor.rgb,uPuree*(.75+.35*vH),pu);`,
      'roughnessFactor=mix(roughnessFactor,.28,max(hu,max(bo*.6,pu)));'], 'poil',
    'float fz=1.-max(dot(normalize(vViewPosition),normal),0.); outgoingLight+=(uLune*.35+diffuseColor.rgb*.8)*fz*fz*fz*vH*.55*(1.-hu*.6); outgoingLight+=diffuseColor.rgb*uBril*vH;');
  return { peau, poil };
}

// La mousse de bain : des bosses rondes, faites de milliers de petites bulles. Sert aussi à la surface de l'eau.
export function matiereMousse(U, { ep = .17, freq = 5.2, cle = 'mousse', zone = '' } = {}) {
  return brancher(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .5, sheen: .6, sheenColor: C('#cfe4ff'), sheenRoughness: .5 }), U,
    ['varying float vM; varying vec3 vB;\n' + GLSL, `#include <begin_vertex>\n vG=grain; vE=etat; vP=0.; vB=bz; vM=mm; transformed+=normalize(normal)*(mm*${ep.toFixed(3)}*(.35+.85*bo)-.02*(1.-mm));`,
      /* glsl */`float mm=smoothstep(.04,.62,etat.y); ${zone} vec4 ce=cel(grain.xyz*${freq.toFixed(2)}+vec3(0.,uT*.03,0.)); float bo=sqrt(max(0.,1.-ce.w*1.5)); vec3 bz=ce.xyz; vec3 objectNormal=normalize(normal-ce.xyz*1.15*(1.-bo*.4));`],
    ['varying float vM; varying vec3 vB; uniform float uT;\n', /* glsl */`if(vM+(n3(vG.xyz*16.)-.5)*.22<.17) discard; vec4 c1=cel(vG.xyz*34.),c2=cel(vG.xyz*15.+7.); float g1=sqrt(max(0.,1.-c1.w*1.7)),g2=sqrt(max(0.,1.-c2.w*2.4)); float choix=step(.55,h31(floor(vG.xyz*15.+7.)));
      vec3 iri=.5+.5*cos(6.28*(vec3(.0,.33,.67)+c2.w*1.5+vG.y*2.)); diffuseColor.rgb=mix(vec3(.50,.60,.80),vec3(.84,.85,.87),g1*.55+.45*smoothstep(.62,.2,length(vB))); diffuseColor.rgb=mix(diffuseColor.rgb,iri*.4+.5,.4*g2*choix);`,
      'roughnessFactor=mix(.62,.18,g2*choix);', 'normal=normalize(normal-(viewMatrix*vec4(c1.xyz*.42*g1+c2.xyz*.5*g2*choix,0.)).xyz);'], cle,
    'float fz=1.-max(dot(normalize(vViewPosition),normal),0.); outgoingLight+=vec3(.75,.85,1.)*fz*fz*.12;');
}

/* ── Une partie du corps : peau, poils et mousse qui partagent les mêmes sommets ── */
export class Morceau {
  constructor(g, mats, U, { couches = 18, mousse = null, parent, prise = null, mobile = false } = {}) {
    this.g = g; this.mobile = mobile; this.peau = new THREE.Mesh(g, mats.peau); this.peau.castShadow = this.peau.receiveShadow = true; this.o = this.peau; parent.add(this.peau);
    const lie = n => { const x = n ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(); x.index = (n && g.userData.large) || g.index; for (const k of ['position', 'normal', 'color', 'grain', 'etat', 'etat2']) x.setAttribute(k, g.attributes[k]); if (n) { x.setAttribute('couche', new THREE.InstancedBufferAttribute(hauteurs(n), 1)); x.instanceCount = n; } return x; };
    if (mats.poil) { this.poil = new THREE.Mesh(lie(couches), mats.poil); this.poil.receiveShadow = true; this.poil.renderOrder = 2; this.poil.frustumCulled = false; this.peau.add(this.poil); }
    if (mousse) { this.mousse = new THREE.Mesh(lie(0), mousse); this.mousse.receiveShadow = true; this.mousse.visible = false; this.mousse.frustumCulled = false; this.peau.add(this.mousse); }
    if (mobile) this.peau.frustumCulled = false; this.prise = prise || g; this.sale = false; this.E = g.attributes.etat; this.F = g.attributes.etat2; this.n = g.attributes.position.count; this.somme = { boue: 0, mousse: 0, mouille: 0, gonfle: 0, puree: 0 }; this.visible = null;
  }
  couches(n) { if (this.poil) { const a = this.poil.geometry.attributes.couche; for (let i = 0; i < a.count; i++) a.array[i] = Math.max(1, n - i) / n; a.needsUpdate = true; this.poil.geometry.instanceCount = Math.min(n, a.count); } }
  // f(i, k, E, F) modifie les sommets proches du point w (monde) ; k vaut 1 au centre, 0 au bord
  peindre(w, r, f) {
    const p = this.g.attributes.position.array, q = this.peau.worldToLocal(TMP.copy(w)), e = this.peau.matrixWorld.getMaxScaleOnAxis(), R = r / e, R2 = R * R, E = this.E.array, F = this.F.array; let n = 0;
    for (let i = 0, j = 0; i < this.n; i++, j += 3) { const x = p[j] - q.x, y = p[j + 1] - q.y, z = p[j + 2] - q.z, d = x * x + y * y + z * z; if (d < R2) { const k = 1 - d / R2; f(i * 4, k * k * (3 - 2 * k), E, F); n++; } } if (n) { this.touche = true; this.E.needsUpdate = this.F.needsUpdate = true; } return n;
  }
  partout(f) { const E = this.E.array, F = this.F.array; for (let i = 0; i < this.n * 4; i += 4) f(i, 1, E, F); this.E.needsUpdate = this.F.needsUpdate = true; this.touche = true; }
  compter() { const E = this.E.array, F = this.F.array, G = this.g.attributes.grain.array, s = [0, 0, 0, 0, 0]; for (let i = 0; i < this.n * 4; i += 4) { if (E[i] > .3) s[0]++; if (E[i + 1] > .15) s[1]++; s[2] += E[i + 2]; s[3] += E[i + 3]; if (F[i] > .3) s[4]++; } this.somme = { boue: s[0], mousse: s[1], mouille: s[2], gonfle: s[3], puree: s[4] }; if (this.mousse) this.mousse.visible = s[1] > 0; return this.somme; }
  jeter() { this.g.dispose(); this.poil?.geometry.dispose(); this.mousse?.geometry.dispose(); }
}
const TMP = V();
