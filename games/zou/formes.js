// Outils communs au décor de « Zou » : lumière partagée, peinture des surfaces, assemblage des formes, contacts.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE };
export const PI = Math.PI, MER = -16; // hauteur de l'eau
export const rnd = (a, b) => a + Math.random() * (b - a), choix = l => l[Math.random() * l.length | 0], C = c => new THREE.Color(c), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); };
// hasard reproductible : le décor est le même à chaque visite, donc réglé une fois pour toutes
export function graine(s) { const r = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return { r, e: (a, b) => a + r() * (b - a), c: l => l[r() * l.length | 0] }; }

/* ── Lumière du moment, lue par tous les matériaux ── */
export const U = {
  uT: { value: 0 }, uHaut: { value: C('#3b9be8') }, uBas: { value: C('#d9f0f4') }, uSol: { value: C('#ffe2b8') }, uProf: { value: C('#0b5f93') }, uClair: { value: C('#3fd0c9') },
  uNuit: { value: 0 }, uAstre: { value: V(.7, .5, -.5).normalize() }, uBrume: { value: 1 }, uLampe: { value: C('#ffb063') }, uRayon: { value: 1 },
  uIles: { value: Array.from({ length: 10 }, () => V(0, 0, 0)) },
};
export const BRUIT = `float b1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*43.1);}
float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(b1(i),b1(i+vec2(1,0)),f.x),mix(b1(i+vec2(0,1)),b1(i+1.),f.x),f.y);}
float bf(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*bn(p);p=p*2.03+7.1;a*=.5;}return r;}\n`;
// couleur de l'air dans une direction : la même pour le ciel, la brume et l'eau, pour que tout se fonde
export const AIR = `uniform vec3 uHaut,uBas,uSol,uAstre,uProf,uClair,uLampe; uniform float uT,uNuit,uBrume;
vec3 air(vec3 v){ float m=max(dot(v,uAstre),0.); vec3 c=mix(uBas,mix(uBas,uHaut,.62),smoothstep(.0,.2,v.y)); c=mix(c,uHaut,smoothstep(.14,.6,v.y)); return c+uSol*(pow(m,5.)*.16+pow(m,40.)*.22)*(1.-uNuit*.6); }
vec3 voile(vec3 c,vec3 p){ vec3 d=p-cameraPosition; float l=length(d), f=1.-exp(-pow(l*.0044*uBrume,1.7)); return mix(c,air(normalize(vec3(d.x,max(d.y,0.)*.6,d.z))),f); }\n`;

/* ── Le matériau du décor : couleurs peintes au sommet, motifs dessinés par le calcul ── */
// aA = motif, lueur (négative : la nuit seulement), souplesse au vent, lumière des lampes reçue
export const MOTIF = { uni: 0, tuile: 1, parquet: 2, damier: 3, papier: 4, faience: 5, crepi: 6, nuage: 7, terre: 8, tissu: 9, pave: 10, roche: 11, feuille: 12, rayure: 13, fleurs: 14 };
const VENT = `float so=aA.z; if(so>0.){ vec3 w=(modelMatrix*vec4(transformed,1.)).xyz; transformed+=so*vec3(sin(uT*1.7+w.y*.5+w.z*.35)*.5+sin(uT*3.1+w.x*.7+w.y*.9)*.2,sin(uT*2.3+w.x*.6)*.12,cos(uT*1.9+w.x*.5+w.y*.6)*.45); }`;
export function peinture(o = {}, sortie = '') {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, envMapIntensity: .55, side: THREE.DoubleSide, ...o });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute vec4 aA; attribute vec2 aQ; varying vec4 vA; varying vec2 vQ; varying vec3 vM; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vA=aA; vQ=aQ; ${VENT}\n vM=(modelMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader = 'varying vec4 vA; varying vec2 vQ; varying vec3 vM;\n' + BRUIT + AIR + `float hM,lisse,trans; vec2 dq;
      float net(float e){ return smoothstep(.75,.2,max(dq.x,dq.y)/e); }\n` + s.fragmentShader
      .replace('#include <common>', `#include <common>
      vec3 bosse(vec3 n,float h){ vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition),r1=cross(sy,n),r2=cross(n,sx); float d=dot(sx,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*n+g); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      hM=0.; lisse=roughness; trans=0.; dq=fwidth(vQ); int mo=int(vA.x+.5); vec3 k=diffuseColor.rgb; float gr=bn(vQ*1.3)*.6+bn(vQ*5.1+3.)*.4;
      if(mo==0) k*=.96+.08*gr;
      else if(mo==1){ vec2 t=vQ*vec2(1.35,1.); float n=net(.8), ci=abs(fract(t.x)-.5)*2., bo=sqrt(max(0.,1.-ci*ci*.96)), ba=fract(t.y); hM=(bo*.16+ba*.07)*n; k*=mix(.92,(.5+.55*bo)*(.72+.36*smoothstep(.0,.25,ba))*(.78+.44*b1(floor(t))),n); k*=.86+.28*bn(vQ*.35); }
      else if(mo==2){ vec2 t=vQ*vec2(.62,.16); float co=floor(t.x); t.y+=b1(vec2(co,3.))*7.; float r=b1(vec2(co,floor(t.y))), n=net(1.); float j=min(smoothstep(.0,.035,min(fract(t.x),1.-fract(t.x))),smoothstep(.0,.01,min(fract(t.y),1.-fract(t.y)))); k*=.78+.36*r+.12*(bn(vec2(vQ.x*7.,vQ.y*.7)+r*40.)-.5); k*=mix(1.,.5+.5*j,n); hM=j*.02*n; lisse=.3+.25*r; }
      else if(mo==3){ vec2 t=vQ*.36; vec2 f=fract(t); float n=net(1.6), c=mod(floor(t.x)+floor(t.y),2.), j=smoothstep(.0,.025,min(min(f.x,1.-f.x),min(f.y,1.-f.y))); k=mix(k,vec3(.95,.93,.87)*(k.r+k.g+k.b)/1.5,c*.9); k*=.93+.12*bn(vQ*2.+c*9.); k*=mix(1.,.72+.28*j,n); lisse=.22; hM=j*.02*n; }
      else if(mo==4){ vec2 t=vQ*vec2(.5,.42); t.x+=mod(floor(t.y),2.)*.5; vec2 f=fract(t)-.5; float n=net(1.2), a=atan(f.y,f.x), d=length(f)*(1.+.3*cos(a*5.+b1(floor(t))*6.)); k*=1.+n*(.24*smoothstep(.19,.15,d)-.22*smoothstep(.06,.04,length(f)))+.05*smoothstep(.02,.0,abs(fract(vQ.x*.5)-.5)-.44); }
      else if(mo==5){ vec2 t=vQ*vec2(.62,.62); vec2 f=fract(t); float n=net(1.), j=smoothstep(.0,.05,min(min(f.x,1.-f.x),min(f.y,1.-f.y))); k*=.9+.2*b1(floor(t)); k=mix(k,mix(vec3(.93,.96,.95),k,j),n*.85); lisse=mix(.7,.14,j); hM=j*.03*n; }
      else if(mo==6){ k*=.86+.2*bf(vQ*.45)+.1*bn(vQ*3.); k*=1.-.16*smoothstep(.55,.8,bn(vec2(vQ.x*1.4,vQ.y*.12)))*smoothstep(.3,.7,bn(vQ*.4)); hM=bn(vQ*4.)*.02*net(.5); }
      else if(mo==8){ float t=bf(vM.xz*.09); k*=.72+.56*t; k*=.88+.24*bn(vM.xz*1.7); }
      else if(mo==9){ float n=net(.11); k*=1.+n*.06*sin(vQ.x*18.)*sin(vQ.y*18.); k*=.93+.14*gr; lisse=.95; }
      else if(mo==10){ vec2 t=vQ*.7; t.x+=mod(floor(t.y),2.)*.5; vec2 f=fract(t); float n=net(1.), j=smoothstep(.0,.14,min(min(f.x,1.-f.x),min(f.y,1.-f.y))); k*=.8+.35*b1(floor(t)); k*=mix(1.,.68+.32*j,n); hM=j*.04*n; }
      else if(mo==11){ float t=bf(vec2(vM.x+vM.z,vM.y*2.6)*.13); k*=.55+.85*t; k*=.85+.3*bn(vec2(vM.x-vM.z,vM.y*3.)*.7); hM=(t+bn(vM.xz*.9+vM.y)*.25)*.5; }
      else if(mo==12) k*=.86+.24*gr;
      else if(mo==13){ float n=net(1.); k=mix(k,vec3(.98,.95,.9),smoothstep(-.04,.04,sin(vQ.x*2.6))*n*.9); k*=.95+.1*gr; lisse=.9; }
      else if(mo==14){ vec2 t=vQ*.8,f=fract(t)-.5; float h=b1(floor(t)),a=atan(f.y,f.x); k=mix(k,vec3(.98,.95,.9),smoothstep(.3,.25,length(f)*(1.+.35*cos(a*5.+h*6.)))*net(1.)*step(.25,h)); lisse=.9; }
      diffuseColor.rgb=k;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=lisse;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if(hM!=0.) normal=bosse(normal,hM);')
      .replace('#include <opaque_fragment>', `vec3 nW=inverseTransformDirection(normal,viewMatrix), vW=normalize(cameraPosition-vM); float fz=pow(1.-abs(dot(nW,vW)),3.);
      if(mo==7){ float l=dot(nW,uAstre)*.5+.5, h=nW.y*.5+.5; outgoingLight=mix(mix(uHaut,uBas,.62)*.86,mix(uBas,vec3(1.),.5),h); outgoingLight=mix(outgoingLight,mix(uSol,vec3(1.),.5)*mix(1.12,.62,uNuit),smoothstep(.42,.9,l)*.85); outgoingLight+=uSol*fz*pow(max(dot(-vW,uAstre),0.),3.)*.6; }
      else { outgoingLight+=diffuseColor.rgb*uLampe*vA.w*(.1+1.5*uNuit); outgoingLight+=mix(uBas,uSol,.4)*diffuseColor.rgb*fz*.22*(1.-uNuit*.6); float lu=vA.y<0.?-vA.y*uNuit:vA.y; outgoingLight=mix(outgoingLight,vA.y<0.?vec3(1.12,.8,.4)*(.75+.5*b1(floor(vM.xz*.6))):diffuseColor.rgb*1.35,min(lu,1.)); if(mo==12||mo==9||mo==13) outgoingLight+=diffuseColor.rgb*uSol*max(-dot(nW,uAstre),0.)*.55*(1.-uNuit*.7)*(mo==12?1.:.6); }
      ${sortie}
      outgoingLight=voile(outgoingLight,vM);\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'zou' + sortie; return m;
}
// l'ombre suit aussi le vent
export function ombreSouple(o = {}) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, ...o }); m.onBeforeCompile = s => { s.uniforms.uT = U.uT; s.vertexShader = 'attribute vec4 aA; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VENT); }; return m; }

/* ── Formes ── */
export const pose = (g, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) => g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? V(s, s, s) : V(...s)));
export const lathe = (pts, n = 24) => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), n);
export const pave = (w, h, d, r = .15) => r ? new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d);
export const tube = (pts, r = .1, n = 24, k = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, k);
export const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
export const lueur = () => toile(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#ffffff'); q.addColorStop(.15, '#ffffff90'); q.addColorStop(.45, '#ffffff28'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });

const col = C(0), vp = V(), vn = V();
// un tronçon de décor : tout ce qui est posé dedans finit en un seul maillage, avec ses contacts et ses courants
export class Troncon {
  p = []; n = []; c = []; q = []; a = []; ix = []; corps = []; courants = []; rayons = []; verres = []; animes = []; iles = []; lampes = []; fen = []; routes = []; feuilles = null;
  constructor(nom, L) { this.nom = nom; this.L = L; }
  // couleur : '#hex', Color, ou fonction (couleur, x, y, z, normale) ; o : { m motif, l lueur, s souplesse, k couleur de base }
  add(g, coul, { m = 0, l = 0, s = 0, k = '#fff', uv = null, tour = 0 } = {}) {
    if (this.mat) g.applyMatrix4(this.mat); const P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, b = this.p.length / 3, f = typeof coul === 'function' ? coul : null, base = C(f ? k : coul);
    // le motif se projette selon la face : par triangle quand les sommets ne sont pas partagés, pour ne pas s'étirer dans les arrondis
    const axes = !g.index && !uv ? i => { const t = i - i % 3; let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { x += N.getX(t + k); y += N.getY(t + k); z += N.getZ(t + k); } return [Math.abs(x), Math.abs(y), Math.abs(z)]; } : () => [Math.abs(vn.x), Math.abs(vn.y), Math.abs(vn.z)];
    for (let i = 0; i < P.count; i++) {
      vp.fromBufferAttribute(P, i); vn.fromBufferAttribute(N, i); this.p.push(vp.x, vp.y, vp.z); this.n.push(vn.x, vn.y, vn.z); col.copy(base); f?.(col, vp.x, vp.y, vp.z, vn); this.c.push(col.r, col.g, col.b);
      const [ax, ay, az] = axes(i); if (uv) this.q.push(UV.getX(i) * uv[0], UV.getY(i) * uv[1]); else if (ay > ax && ay > az) tour ? this.q.push(vp.z, vp.x) : this.q.push(vp.x, vp.z); else if (ax > az) this.q.push(vp.z, vp.y); else this.q.push(vp.x, vp.y);
      this.a.push(m, l, typeof s === 'function' ? s(vp.x, vp.y, vp.z) : s, 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.ix.push(b + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.ix.push(b + i); return this;
  }
  // tout ce que pose fn est déplacé et tourné d'un bloc
  dans(x, y, z, ry, fn) { const a = this.mat, r = this.ry || 0, m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); this.mat = a ? a.clone().multiply(m) : m; this.ry = r + ry; fn(this); this.mat = a; this.ry = r; return this; }
  lieu(x, y, z) { return this.mat ? vp.set(x, y, z).applyMatrix4(this.mat) : vp.set(x, y, z); }
  // pavé posé sur y, avec son contact
  bloc(x, y, z, w, h, d, coul, o = {}) { this.add(pose(pave(w, h, d, o.r ?? .15), x, y + h / 2, z, o.ry || 0), coul, o); if (o.dur !== 0) this.boite(x, y + h / 2, z, w, h, d, o.ry || 0); return this; }
  fut(x, y, z, r0, r1, h, coul, o = {}) { this.add(pose(new THREE.CylinderGeometry(r1, r0, h, o.n || 20, o.nh || 1), x, y + h / 2, z), coul, o); if (o.dur !== 0) this.cyl(x, y, z, Math.max(r0, r1), h); return this; }
  boule(x, y, z, r, coul, o = {}) { this.add(pose(new THREE.SphereGeometry(r, o.n || 20, (o.n || 20) * .7 | 0), x, y, z, 0, 0, 0, o.e || 1), coul, o); if (o.dur !== 0) { ({ x, y, z } = this.lieu(x, y, z)); this.corps.push({ k: 1, x, y, z, r, a: [x - r, y - r, z - r, x + r, y + r, z + r] }); } return this; }
  /* contacts */
  boite(x, y, z, w, h, d, ry = 0) { ({ x, y, z } = this.lieu(x, y, z)); ry += this.ry || 0; const c = Math.cos(ry), s = Math.sin(ry), pl = [[c, 0, -s, w / 2], [-c, 0, s, w / 2], [0, 1, 0, h / 2], [0, -1, 0, h / 2], [s, 0, c, d / 2], [-s, 0, -c, d / 2]].map(([a, b, e, f]) => [a, b, e, a * x + b * y + e * z + f]), ex = (Math.abs(c) * w + Math.abs(s) * d) / 2, ez = (Math.abs(s) * w + Math.abs(c) * d) / 2; const q = { k: 0, pl, a: [x - ex, y - h / 2, z - ez, x + ex, y + h / 2, z + ez] }; this.corps.push(q); return q; }
  cyl(x, y, z, r, h) { ({ x, y, z } = this.lieu(x, y, z)); this.corps.push({ k: 2, x, y0: y, y1: y + h, z, r, a: [x - r, y, z - r, x + r, y + h, z + r] }); return this; }
  // toit à deux pentes : le faîte suit x (axe 0) ou z (axe 1)
  prisme(x, y, z, w, h, d, axe) { const demi = (axe ? w : d) / 2, n = Math.hypot(h, demi), a = h / n, b = demi / n, q = (axe ? [[a, b, 0], [-a, b, 0], [0, 0, 1], [0, 0, -1]] : [[0, b, a], [0, b, -a], [1, 0, 0], [-1, 0, 0]]).map((v, i) => { const pt = i < 2 ? [x, y + h, z] : axe ? [x, y, z + v[2] * d / 2] : [x + v[0] * w / 2, y, z]; return [...v, v[0] * pt[0] + v[1] * pt[1] + v[2] * pt[2]]; }); q.push([0, -1, 0, -y]); this.corps.push({ k: 0, pl: q, a: [x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2] }); return this; }

  // lumière cuite : creux assombris, clarté des fenêtres, halo des lampes
  cuire({ dedans = 0 } = {}) {
    const { p, n, c, a, corps, fen, lampes } = this, o = { x: 0, y: 0, z: 0 };
    for (let i = 0, N = p.length / 3; i < N; i++) {
      const j = i * 3, x = p[j], y = p[j + 1], z = p[j + 2], nx = n[j], ny = n[j + 1], nz = n[j + 2]; if (a[i * 4] === 7) continue; let ao = 1;
      for (const [d, f] of dedans ? [[1.1, .42], [3.4, .34]] : [[1.6, .5]]) { const X = x + nx * d, Y = y + ny * d, Z = z + nz * d; for (const q of corps) { const e = ecart(q, X, Y, Z, d, o); if (e < d) ao *= 1 - f * (1 - Math.max(0, e) / d); } }
      let k = ao; if (dedans && (x < 16.2)) { let E = 0; for (const f of fen) { const dx = f[0] - x, dy = f[1] - y, dz = f[2] - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) + .01; E += f[6] * Math.max(0, (dx * nx + dy * ny + dz * nz) / d + .12) * Math.max(0, -(dx * f[3] + dy * f[4] + dz * f[5]) / d) / (d2 + f[6] * .35); } k *= dedans + Math.min(.75, E * .62); }
      c[j] *= k; c[j + 1] *= k * (dedans ? .985 : 1); c[j + 2] *= k * (dedans ? .97 + .03 * k : 1);
      let w = 0; for (const [lx, ly, lz, f] of lampes) { const dx = lx - x, dy = ly - y, dz = lz - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < f * 60) w += f / (d2 + 6) * (.35 + .65 * Math.max(0, (dx * nx + dy * ny + dz * nz) / Math.sqrt(d2 + .01))) * (1 - d2 / (f * 60)); } a[i * 4 + 3] = Math.min(1.1, w * ao);
    } return this;
  }
  maille(mat, ombre) {
    const g = new THREE.BufferGeometry(), f = (k, v, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('aQ', this.q, 2); f('aA', this.a, 4); g.setIndex(this.ix); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = ombre; this.p = this.n = this.c = this.q = this.a = this.ix = null; return m;
  }
}
// distance d'un point à un corps ; o reçoit la direction qui en éloigne. Au-delà de « max », on ne calcule pas.
export function ecart(q, x, y, z, max, o) {
  const b = q.a; if (x < b[0] - max || x > b[3] + max || y < b[1] - max || y > b[4] + max || z < b[2] - max || z > b[5] + max) return 1e3;
  if (!q.k) { let m = -1e3; for (const e of q.pl) { const d = e[0] * x + e[1] * y + e[2] * z - e[3]; if (d > m) { m = d; o.x = e[0]; o.y = e[1]; o.z = e[2]; } } return m; }
  const dx = x - q.x, dz = z - q.z; if (q.k === 1) { const dy = y - q.y, l = Math.hypot(dx, dy, dz) || .001; o.x = dx / l; o.y = dy / l; o.z = dz / l; return l - q.r; }
  const l = Math.hypot(dx, dz) || .001, r = l - q.r, h = y > (q.y0 + q.y1) / 2 ? y - q.y1 : q.y0 - y; if (r > h) { o.x = dx / l; o.y = 0; o.z = dz / l; return r; } o.x = o.z = 0; o.y = y > (q.y0 + q.y1) / 2 ? 1 : -1; return h;
}

/* ── Feuillages : petites cartes découpées, éclairées comme des volumes ── */
export const planche = () => toile(1024, 256, g => {
  const f = (x, y, a, l, w, t) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `hsl(0 0% ${t}%)`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -w, l, 0); g.quadraticCurveTo(0, w, -l, 0); g.fill(); g.strokeStyle = '#ffffff70'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore(); };
  for (let i = 0; i < 40; i++) { const a = rnd(0, 7), r = Math.sqrt(Math.random()) * 88; f(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, rnd(0, 7), rnd(22, 32), rnd(13, 19), rnd(72, 100)); }
  for (let i = 0; i < 17; i++) { const a = i * 2.4, r = Math.sqrt(i / 17) * 92, x = 384 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; for (let k = 0; k < 5; k++) { g.save(); g.translate(x, y); g.rotate(a + k * 1.257); g.fillStyle = `hsl(0 0% ${rnd(88, 100)}%)`; g.beginPath(); g.ellipse(14, 0, 15, 10, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#ffe2a8'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  // une grande feuille de palmier
  g.strokeStyle = '#d8d8d8'; g.lineWidth = 5; g.beginPath(); g.moveTo(640, 250); g.lineTo(640, 8); g.stroke(); for (let y = 12; y < 226; y += 9) for (const s of [-1, 1]) { const l = 52 * Math.sin(Math.min(1, (y + 14) / 150) * 1.75); f(640 + s * l * .8, y + 12, PI / 2 - s * 1.0, l, 9, rnd(74, 100)); }
  for (let i = 0; i < 50; i++) { const a = rnd(0, 7), r = Math.sqrt(Math.random()) * 82; f(896 + Math.cos(a) * r, 128 + Math.sin(a) * r, rnd(0, 7), rnd(24, 36), rnd(5, 8), rnd(70, 100)); }
});
export class Feuilles {
  p = []; n = []; uv = []; c = []; a = []; q = []; ix = []; O = new THREE.Object3D(); v = V();
  constructor(h) { this.h = h; }
  carte(d, k, cas, l, h, souple) { const { O, v } = this, b = this.p.length / 3; O.updateMatrix(); for (const [s, t] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { v.set(s * l, t * h, 0).applyMatrix4(O.matrix); this.p.push(v.x, v.y, v.z); this.n.push(d.x, d.y, d.z); this.uv.push((cas + .02 + (s + .5) * .96) / 4, .01 + (t + .5) * .98); this.c.push(k.r, k.g, k.b); this.a.push(12, 0, souple, 0); this.q.push(v.x, v.y); } this.ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  boules(L, n, taille, [bas, haut], cas = 0, souple = .12) { const a = C(bas), b = C(haut), c = C(0), tot = L.reduce((s, q) => s + q[3] ** 2, 0), d = V(), { O, h: { e } } = this; for (const [x, y, z, r, ap = .86] of L) for (let i = 0, N = Math.max(3, Math.round(n * r * r / tot)); i < N; i++) { const h = e(-.85, 1), t = e(0, 2 * PI), l = Math.sqrt(1 - h * h), k = r * e(.72, 1.06); d.set(Math.cos(t) * l, h, Math.sin(t) * l); O.position.set(x + d.x * k, y + d.y * k * ap, z + d.z * k); O.lookAt(O.position.x + d.x + e(-.8, .8), O.position.y + d.y + e(-.8, .8), O.position.z + d.z + e(-.8, .8)); O.rotateZ(e(0, 6)); c.copy(a).lerp(b, borne(.46 + d.y * .42 + e(-.24, .24))); const s = taille * e(.75, 1.25); d.y = d.y * .8 + .3; d.normalize(); this.carte(d, c, cas, s, s, souple); } return this; }
  // une palme arquée, de la base vers la pointe
  palme(x, y, z, az, L, l, tombe, coul, souple = .25) { const { O } = this, n = 5, c = C(coul), d = V(), b = this.p.length / 3, ca = Math.cos(az), sa = Math.sin(az); for (let i = 0; i <= n; i++) { const t = i / n, r = L * Math.sin(t * 1.5) * .95, h = L * (.45 * t - tombe * t * t); for (const s of [-.5, .5]) { this.p.push(x + ca * r - sa * s * l, y + h - Math.abs(s) * .3 * l * t, z + sa * r + ca * s * l); d.set(ca * .4, .85, sa * .4).normalize(); this.n.push(d.x, d.y, d.z); this.uv.push((2 + .5 + s * .92) / 4, .01 + t * .97); const e = .62 + t * .5; this.c.push(c.r * e, c.g * e, c.b * e); this.a.push(12, 0, souple * t * t, 0); this.q.push(r, s); } if (i) this.ix.push(b + i * 2 - 2, b + i * 2 - 1, b + i * 2, b + i * 2, b + i * 2 - 1, b + i * 2 + 1); } }
  maille(mat, ombre) { if (!this.p.length) return null; const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.uv, 2); f('color', this.c, 3); f('aA', this.a, 4); f('aQ', this.q, 2); g.setIndex(this.ix); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = ombre; return m; }
}
