// Ce que les cinq pays de « Ouste » ont en commun : le sentier et ses dix étapes, le sol, les tranches de décor, le temps qu'il fait dans l'air.
import { peintre, enRust } from '../../commun/rendu/peintre.js';
import { THREE, PI, C, V, U, borne, doux, mel, rnd, peint, fusion, matiere, air, mergeVertices } from './formes.js';
import { Jardin, halos, lumiere } from './flore.js';
export const PAS = 12, BOUT = PAS * 9, chemin = x => .9 * Math.sin(x * PI / PAS); // une étape tous les 12 m ; le sentier serpente et repasse par z = 0 à chacune
const CZ = `float cz=.9*sin(vM.x*${(PI / PAS).toFixed(6)});`;
// l'herbe, et les dalles rondes du sentier ; terre : deux couleurs, dalle : deux couleurs
const v3 = c => { const q = C(c); return `vec3(${q.r.toFixed(3)},${q.g.toFixed(3)},${q.b.toFixed(3)})`; };
export const HERBE = `float nt=smoothstep(.05,.008,fwidth(vM.x)); float h1=bn(vM.xz*vec2(38.,26.)+3.*bn(vM.xz*5.)),h2=bn(vM.xz*vec2(95.,60.)); float q0=bf(vM.xz*.55); diffuseColor.rgb*=.62+.62*q0+((h1-.5)*.34+(h2-.5)*.3)*nt; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.86,.30),smoothstep(.5,.75,bf(vM.xz*.17+9.))*.28);`;
export const DALLES = ({ terre = ['#a4663f', '#cf9560'], dalle = ['#ccb8b4', '#f2dbbc'], large = 2.35, vides = .1 } = {}) => `${CZ} float la=${large.toFixed(2)}+.35*bn(vec2(vM.x*.4,3.)); float bd=abs(vM.z-cz)+.5*(bn(vM.xz*1.7)-.5); float te=smoothstep(la+.25,la-.35,bd); vec3 terre=mix(${v3(terre[0])},${v3(terre[1])},bf(vM.xz*1.4))*(.82+.36*bn(vM.xz*11.)); diffuseColor.rgb=mix(diffuseColor.rgb,terre,te*.92);
 vec2 cp=vM.xz*vec2(1.12,1.25)+vec2(0.,-cz*1.25); cp.x+=.5*mod(floor(cp.y),2.); vec2 ci=floor(cp); float dm=9.; vec2 cs=vec2(0.); float ch=0.; for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){ vec2 o=ci+vec2(float(a),float(b)); vec2 w=o+.5+(vec2(b1(o),b1(o+7.))-.5)*.34; float l=length((cp-w)*vec2(1.,1.12))+.05*sin(atan(cp.y-w.y,cp.x-w.x)*3.+b1(o)*6.); if(l<dm){dm=l;cs=cp-w;ch=b1(o+3.);} } float rs=.43+.07*ch; float da=smoothstep(rs,rs-.05,dm)*step(${vides.toFixed(2)},ch)*smoothstep(la-.1,la-.45,bd); vec3 pi=mix(${v3(dalle[0])},${v3(dalle[1])},ch)*(.80+.2*bf(vM.xz*4.)+.12*bn(vM.xz*24.)); pi*=.78+.34*smoothstep(rs,rs-.2,dm)-.18*cs.y; diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.35*te*smoothstep(rs+.12,rs,dm)*step(${vides.toFixed(2)},ch)),pi,da);`;
// une trace douce, creusée dans le sable, la neige ou les nuages
export const TRACE = (sombre, clair, large = 1.9) => `${CZ} float bd=abs(vM.z-cz)+.6*(bn(vM.xz*1.3)-.5); float te=smoothstep(${large.toFixed(2)}+.4,${large.toFixed(2)}-.6,bd); diffuseColor.rgb=mix(diffuseColor.rgb,mix(${v3(sombre)},${v3(clair)},bf(vM.xz*2.2)),te*.75);`;

const T0 = -16, LT = 20, NT = 7;
export const tranche = x => borne(Math.floor((x - T0) / LT), 0, NT - 1);
// l'atelier d'un pays : on y range des formes, puis « finir » les réunit par tranches de 20 m ; seules celles qu'on voit sont dessinées
export class Atelier {
  constructor(o) { Object.assign(this, o); this.L = []; this.CH = []; this.D = []; this.H = []; this.fumees = []; this.JJ = Array.from({ length: NT }, () => new Jardin(this.leger)); const J = this.J = { k: this.JJ[0].k }; for (const n of ['arbre', 'sapin', 'massif', 'herbe', 'fleur', 'epi', 'palmier', 'palmes']) J[n] = (x, ...a) => this.JJ[tranche(x)][n](x, ...a); J.F = x => this.JJ[tranche(x)].F; }
  par(l, f) { const T = Array.from({ length: NT }, () => []); for (const q of l) T[tranche(q.attributes.position.getX(0))].push(q); for (const t of T) if (t.length) f(fusion(t)); }
  // le sol : une nappe qui suit « sol », peinte par le shader « aspect »
  sol(sol, couleur, aspect, { rough = .95, z0 = -74, z1 = 22, plus = {}, motif = 0 } = {}) { const n = this.leger ? .75 : 1, G = new THREE.PlaneGeometry(230, z1 - z0, 250 * n | 0, 110 * n | 0).rotateX(-PI / 2).translate(54, 0, (z0 + z1) / 2), p = G.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, sol(p.getX(i), p.getZ(i))); G.computeVertexNormals(); return this.mk(G, enRust(matiere({ vertexColors: false, color: couleur, roughness: rough, envMapIntensity: .4 }, { couleur: aspect, ...plus }), 'ordinaire', { motif, lisere: .1 }), 0, 0, 0, false); }
  loin(E, K = [], rough = .9) { const o = this.mk(fusion(E), matiere({ roughness: rough }), 0, 0, 0, false); o.receiveShadow = false; if (K.length) this.D.push(fusion(K)); return o; }
  finir({ mat = { roughness: .72, side: THREE.DoubleSide }, chapeau, halo = '#ffb866', th = 1.3 } = {}) {
    const { g, mk } = this; for (const j of this.JJ) g.add(j.planter({ mk })); const m = matiere(mat); this.par(this.L, q => mk(q, m)); if (this.CH.length) { const n = chapeau(); this.par(this.CH, q => mk(q, n)); }
    const feux = this.feux = lumiere(1.3); if (this.D.length) mk(fusion(this.D), feux, 0, 0, 0, false); this.lampes = this.H.length ? halos(this.H, this.lueur, halo, th, .4) : null; if (this.lampes) g.add(this.lampes);
  }
  // les lampes brillent plus fort quand le ciel est triste
  eclairer(gai) { if (this.lampes) this.lampes.material.opacity = mel(.62, .3, gai); this.feux.color.setScalar(mel(1.6, 1.15, gai)); }
}
// bruine : elle tombe quand ça râle, et s'en va quand ça va mieux
export function bruine(leger, teinte = '.82,.88,1.') {
  const N = leger ? 260 : 620, q = new Float32Array(N * 6), bout = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const a = [rnd(0, 24), rnd(0, 9), rnd(0, 16)]; q.set([...a, ...a], i * 6); bout[i * 2 + 1] = rnd(.22, .4); } const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(q, 3)); gp.setAttribute('bout', new THREE.BufferAttribute(bout, 1)); const u = { uT: U.uT, x: { value: 0 }, a: { value: 1 } };
  if (peintre.rust) { // deux triangles par goutte : le moteur Rust ne trace pas de lignes
    const p = new Float32Array(N * 18), x = new Float32Array(N * 24); for (let i = 0; i < N; i++) [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]].forEach(([a, b], k) => { p.set(q.subarray(i * 6, i * 6 + 3), i * 18 + k * 3); x.set([a, b * bout[i * 2 + 1], 0, 0], (i * 6 + k) * 4); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('goutte', new THREE.BufferAttribute(x, 4)); g.boundingSphere = new THREE.Sphere(V(), 1e6); const s = { x: 0, a: 1 }, t = teinte.split(',').map(Number), m = enRust(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: 2 }), 'pluie', { x: 'goutte', r1: t, maj: (v, k) => { v[k] = s.x; v[k + 1] = s.a; } }), o = new THREE.Mesh(g, m); o.renderOrder = 6; o.suivre = (X, gai) => { s.x = X; s.a = doux(.7, .15, gai); o.visible = s.a > .01; }; return o;
  }
  const o = new THREE.LineSegments(gp, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: 'attribute float bout; varying float o; uniform float uT,x; void main(){ vec3 p=vec3(mod(position.x-uT*1.6-x,24.)+x-11.,mod(position.y-uT*11.,9.)+bout,position.z-9.); p.x+=bout*.15; o=step(.001,bout); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: `varying float o; uniform float a; void main(){ gl_FragColor=vec4(${teinte},a*(.12+.34*o)); }` })); o.frustumCulled = false; o.renderOrder = 6;
  o.suivre = (x, gai) => { u.x.value = x; u.a.value = doux(.7, .15, gai); o.visible = u.a.value > .01; }; return o;
}
// ce qui flotte (pollen, pétales, flocons, étincelles) et suit les amis ; de, a : présence quand c'est triste, quand c'est gai
export function flotte(leger, n, cols, o, de = .1, a = 1) { const m = air(leger ? n * .45 | 0 : n, [-11, 13, .1, 7, -9, 6], cols, o), u = m.material.uniforms, x0 = u.o.value.x, k0 = u.k.value.w; m.suivre = (x, gai) => { u.o.value.x = x0 + x; const q = mel(de, a, doux(.3, .95, gai)); u.k.value.w = k0 * q; m.visible = q > .01; }; return m; }
// une pierre ronde, avec ce qui a poussé (ou neigé) dessus
export const pierre = (r, c, sy = .8, m = '#7fae3e') => { let g = new THREE.IcosahedronGeometry(r, 4); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, r * 1e-3); const p = g.attributes.position, a = rnd(0, 9); for (let i = 0; i < p.count; i++) { const X = p.getX(i) / r, Y = p.getY(i) / r, Z = p.getZ(i) / r, f = 1 + .16 * Math.sin(X * 3.1 + a) * Math.cos(Z * 2.7 + a) + .08 * Math.sin(Y * 7 + X * 3 + a); p.setXYZ(i, X * r * f, Y * r * f * sy, Z * r * f); } g.computeVertexNormals(); g = g.toNonIndexed(); const n = g.attributes.normal; let i = 0; return peint(g, c, (q, X, Y) => { const ny = n.getY(i++); q.multiplyScalar(.82 + .16 * Math.sin(Y * 6 / r + X * 2)).lerp(C(m), borne((ny - .4) * 1.8)); }); };
export const planche = (w, h, d, c, r = .03, pave) => peint(pave(w, h, d, r), c, (q, x, y, z) => q.multiplyScalar(.84 + .1 * Math.sin((w > d ? z : x) * 60 + Math.sin((w > d ? x : z) * 4) * 2) + .05 * Math.sin((w > d ? x : z) * 11)));
// collines du sentier : presque plat près des amis, plus vallonné au fond, et une pente devant
export const relief = (x, z, k = 1) => { const d = Math.abs(z - chemin(x)); return (doux(4.5, 13, -z) * .45 + doux(13, 46, -z) * 1.6 + Math.sin(x * .21 + 1) * Math.cos(z * .19) * .55 * doux(5, 12, d)) * k + doux(9, 26, z) * -1.2; };
// les bruits du ciel : trois rangs de collines dans la brume. a, b : couleurs loin et près
export const CRETES = (o1, o2, s1, s2, h = .17) => `float az=atan(v.x,-v.z); for(int i=0;i<3;i++){ float q=float(i),t=(${h.toFixed(3)}-q*.045)*(.35+1.1*bf(vec2(az*(2.6+q*2.2)+q*7.,q*4.+2.))); vec3 m=mix(mix(${v3(o1)},${v3(o2)},q*.5),mix(${v3(s1)},${v3(s2)},q*.5)+vec3(.2,.1,0.)*pow(a,4.),uGai); c=mix(c,m,smoothstep(t+.003,t-.003,v.y)); }`;
