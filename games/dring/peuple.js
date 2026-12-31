// L'épicier, ses aides et ses clients : des dizaines d'animaux dessinés d'un coup, un seul objet par espèce.
// Chaque sommet sait à quel membre il appartient (tête, patte, œil…) ; les gestes, calculés ici, sont appliqués par la carte graphique.
import { fouleSculptee } from '../../commun/rendu/tetes.js';
import { mergeVertices } from '../../commun/rendu/souder.js';
import { THREE, PI, C, F, unir, boule, tour, tube, rouleau, tore, nappe, borne, rnd, mergeGeometries } from './formes.js';
import { ESPECES, CLIENTS, POIL, IRIS, joufflue } from './betes.js';

const CORPS = 0, TETE = 1, BG = 2, BD = 3, PG = 4, PD = 5, BOUCHE = 6, OEIL = 7, JOIE = 8; // membres
const POILU = 0, LISSE = 1, TISSU = 2; // matières ; TISSU prend la couleur du convive
export const TAILLE = .36, CHAPEAUX = { canotier: 1, fleur: 2, bonnet: 3, marin: 4, noeud: 5, lunettes: 6, fete: 7, foulard: 8, vedette: 9 };
const MAIN = { panier: 1, sac: 2 }, TENUE = { rien: 0, bavoir: 1, pull: 2, echarpe: 3, tablier: 4 };

/* ── Une espèce : pelage en couches, puis yeux, truffe, habits et objets ── */
function espece(nom, NC, q) {
  const e = ESPECES[nom], corps = e.corps || e.c, co = e.co || e.c, n = v => Math.max(5, Math.round(v * q)), P = [], S1 = [-1, 1];
  const met = (l, os, mat = LISSE, opt = 0) => { let g = Array.isArray(l) ? unir(l) : l; g = mergeVertices(g, 1e-3); const k = g.attributes.position.count, a = new Float32Array(k * 4); for (let i = 0; i < k * 4; i += 4) { a[i] = os; a[i + 1] = opt; a[i + 3] = mat; } g.setAttribute('aP', new THREE.BufferAttribute(a, 4)); P.push(g); };
  const rose = C('#ff7f9c'), tete = [F(joufflue(n(34)), e.c, [0, 0, 0], { s: [1.06, .94, .92], fn: (c, x, y, z) => { e.fn?.(c, x, y, z); if (z > 0) c.lerp(rose, .5 * Math.max(0, 1 - Math.hypot(Math.abs(x) - .64, y + .22) / .3)); } })];
  if (e.o === 'ronde' || e.o === 'grande') { const g = e.o === 'grande', r = g ? .5 : .32, d = g ? .98 : .74, h = g ? .42 : .74; for (const s of S1) tete.push(F(boule(r, n(16)), co, [s * d, h, -.08], { s: [1, 1, .5] }), F(boule(r * .66, n(14)), e.oi, [s * d, h - .01, .06], { s: [1, 1, .45] })); }
  if (e.o === 'pointe') for (const s of S1) tete.push(F(new THREE.ConeGeometry(.35, .68, n(14), 3), co, [s * .6, .92, -.05], { r: [0, 0, -s * .3], s: [1, 1, .55] }), F(new THREE.ConeGeometry(.22, .48, n(12), 2), e.oi, [s * .59, .87, .08], { r: [.05, 0, -s * .3], s: [1, 1, .5] }));
  if (e.o === 'longue') for (const s of S1) tete.push(F(boule(.24, n(16)), co, [s * .4, 1.36, -.1], { r: [0, 0, -s * .16], s: [1, 2.8, .55] }), F(boule(.14, n(12)), e.oi, [s * .4, 1.36, .02], { r: [0, 0, -s * .16], s: [1, 3.4, .4] }));
  if (e.o === 'pliee') for (const s of S1) tete.push(F(new THREE.ConeGeometry(.36, .66, n(14), 3), '#ff96a8', [s * .66, .84, .12], { r: [.5, 0, -s * .55], s: [1, 1, .4] }));
  if (e.crin) for (let i = 0; i < 13; i++) { const a = i / 13 * 2 * PI; tete.push(F(boule(.42, n(10)), e.crin, [Math.cos(a) * 1.02, Math.sin(a) * .97, -.26 + .08 * (i % 2)], { s: [1, 1, .8], fn: c => c.offsetHSL(0, 0, (i % 2) * .05) })); }
  if (e.n !== 'bec' && e.n !== 'groin') tete.push(F(boule(.4, n(18)), e.m, [0, -.24, .72], { s: [1.12, .74, .7] }));
  met(tete, TETE, POILU);
  met([F(tour([[0, -1.58], [.55, -1.54], [.9, -1.22], [1, -.65], [.88, .1], [.62, .5], [0, .7]], n(26)), corps, [0, 0, 0], { s: [1, 1, .82] }), F(boule(.72, n(18)), nom === 'panda' || nom === 'pingouin' ? '#ffffff' : e.m, [0, -.52, .3], { s: [.95, 1.1, .72] })], CORPS, POILU);
  for (const s of S1) { // pattes : repliées sur la table au repos, tendues vers l'avant dans leur repère
    met([F(tube([[0, .02, 0], [s * .1, .04, .5], [s * .05, 0, 1.12]], .2, n(9), n(9)), corps), F(boule(.25, n(13)), nom === 'renard' ? '#4a2430' : corps, [s * .04, 0, 1.18], { s: [1.05, .8, 1.1] })], s < 0 ? BG : BD, POILU);
    met(F(boule(.34, n(13)), nom === 'pingouin' ? '#ffb23d' : nom === 'renard' ? '#4a2430' : nom === 'panda' ? '#2d2838' : e.c, [s * .44, -1.6, .2], { s: [1, .55, 1.3] }), s < 0 ? PG : PD, POILU);
  }
  const Q = { renard: ['#f0602c', '#fff3e4', .3], raton: ['#8f96ad', '#3a3850', .26], chat: ['#ff9a45', '#d9661a', .15], lion: ['#ffc35a', '#c9562a', .12] }[nom];
  met(Q ? [F(tube([[0, -1.1, -.7], [.1, -1.15, -1.25], [.3, -.6, -1.6], [.25, .1, -1.6]], Q[2], n(12), n(9)), Q[0]), F(boule(Q[2] * 1.15, n(10)), Q[1], [.25, .15, -1.6])] : F(boule(.24, n(12)), nom === 'panda' || nom === 'lapin' ? '#ffffff' : e.c, [0, -1.05, -.9]), CORPS, POILU);
  // truffe, moustaches, yeux, bouche
  const l = []; if (e.n === 'groin') l.push(F(boule(.34, n(17)), '#ff8ba2', [0, -.17, .93], { s: [1.12, .84, .5] }), ...S1.map(s => F(boule(.075, n(8)), '#a8405c', [s * .125, -.15, 1.09], { s: [.75, 1.1, .4] })));
  else if (e.n === 'bec') l.push(F(new THREE.ConeGeometry(.26, .5, 16, 3), '#ffb23d', [0, -.12, 1.0], { r: [PI / 2, 0, 0], s: [1.15, 1, .55] })); else if (e.n === 'gros') l.push(F(boule(.2, n(14)), '#3a3648', [0, -.05, .97], { s: [.85, 1.25, .6] })); else l.push(F(boule(.12, n(12)), e.n, [0, -.07, 1.0], { s: [1.15, .75, .7] }));
  if (e.moust) for (const s of S1) for (const k of [-1, 1]) l.push(F(tube([[s * .36, -.22 + k * .05, .9], [s * .98, -.22 + k * .16, .8]], .013, 3, 4), '#fffaf0')); if (e.dents) l.push(...S1.map(s => F(boule(.07, n(8)), '#fff', [s * .06, -.4, .98], { s: [.8, 1.1, .4] }))); met(l, TETE);
  const X = nom === 'pingouin' ? .32 : .41, noir = '#1d1220', sombre = nom === 'panda' || nom === 'raton', iris = C(IRIS[nom] || '#8a4a2a');
  met(S1.flatMap(s => [F(boule(.18, n(15)), noir, [s * X, .06, .87], { s: [1, 1.16, .55], r: [0, s * .3, 0], fn: (c, x, y, z) => { if (z > .02) c.lerp(iris, borne((-.02 - y) * 9) * .8); } }), ...(sombre ? [F(boule(.205, n(14)), '#ffffff', [s * X, .06, .855], { s: [1, 1.15, .42], r: [0, s * .3, 0] })] : []), F(boule(.06, n(8)), '#ffffff', [s * X - .05 + s * .025, .14, .965], { s: [1, 1, .5] }), F(boule(.03, n(8)), '#ffffff', [s * X + .06 + s * .025, .0, .965], { s: [1, 1, .5] })]), OEIL);
  met(S1.map(s => F(new THREE.TorusGeometry(.145, .038, 6, 14, PI), sombre ? '#ffffff' : noir, [s * X, .03, .95], { r: [0, s * .3, 0] })), JOIE);
  met([F(boule(.2, n(12)), '#6e1526', [0, 0, 0], { s: [1.15, 1, .42] }), F(boule(.12, n(8)), '#ff6f86', [0, -.09, .05], { s: [1.1, .7, .4] })], BOUCHE);
  /* habits, chapeaux, objets */
  const O = (l, os, opt, mat = LISSE) => met(l, os, mat, opt), blanc = '#ffffff', ch = (id, l, mat) => O(l, TETE, id, mat);
  ch(1, [F(rouleau(.42, .46, .26, n(16)), '#ffe2a6', [0, 1.02, 0]), F(rouleau(.78, .78, .05, n(19)), '#ffd68a', [0, .9, 0])]); ch(1, F(rouleau(.455, .475, .1, n(16)), blanc, [0, .97, 0]), TISSU);
  ch(2, Array.from({ length: 6 }, (_, i) => F(boule(.13, n(8)), blanc, [.5 + Math.cos(i * 1.047) * .15, .8 + Math.sin(i * 1.047) * .15, .42], { s: [1, 1, .5] })), TISSU); ch(2, F(boule(.1, n(8)), '#ffd45e', [.5, .8, .48]));
  ch(3, [F(tour([[.9, 0], [.84, .2], [.6, .46], [.25, .62], [0, .66]], n(18)), blanc, [0, .52, -.06])], TISSU); ch(3, [F(tore(.88, .1, n(19), 6), '#fff6ea', [0, .54, -.06], { r: [PI / 2, 0, 0] }), F(boule(.17, n(10)), '#fff6ea', [0, 1.25, -.06])]);
  ch(4, [F(tour([[.5, 0], [.56, .16], [.52, .28], [0, .32]], n(18)), '#ffffff', [0, .84, 0], { r: [0, 0, -.14] })]); ch(4, F(rouleau(.52, .52, .1, n(18)), blanc, [0, .88, 0], { r: [0, 0, -.14] }), TISSU);
  ch(5, [...S1.map(s => F(boule(.2, n(10)), blanc, [s * .2, .95, .3], { s: [1.1, .8, .5], r: [0, 0, s * .4] })), F(boule(.1, n(8)), blanc, [0, .95, .36])], TISSU);
  ch(6, [...S1.map(s => F(tore(.25, .035, n(16), 5), '#5a3040', [s * .4, .06, 1.02], { r: [0, s * .25, 0] })), F(tube([[-.16, .1, 1.08], [0, .14, 1.12], [.16, .1, 1.08]], .03, 4, 5), '#5a3040')]);
  ch(7, F(new THREE.ConeGeometry(.34, .8, 16, 5), blanc, [0, 1.24, .02], { fn: (c, x, y) => { if (Math.floor((y + 1) * 7) % 2) c.set('#fff'); else c.setScalar(.72); } }), TISSU); ch(7, F(boule(.1, n(8)), '#fff6ea', [0, 1.66, .02]));
  ch(8, [F(tour([[1.0, 0], [1.0, .1], [.965, .22], [.88, .37], [.74, .5], [.52, .61], [.27, .665], [0, .68]], n(30)), blanc, [0, .36, -.1], { s: [1.08, .98, .98], fn: (c, x, y, z) => { if (Math.sin(x * 15) * Math.sin(z * 15) > .55) c.setScalar(1); else c.setScalar(.8); } }), ...S1.map(k => F(boule(.17, n(9)), blanc, [k * .18, .3, -1.0], { s: [1.1, .7, .6], r: [0, 0, k * .5] }))], TISSU);
  { const et = (r0, r1) => { const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, r = i % 2 ? r1 : r0; f[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(f, { depth: .04, bevelThickness: .03, bevelSize: .03, bevelSegments: 2 }); }; ch(9, [...S1.map(k => F(et(.34, .17), '#ff4fa0', [k * .42, .06, .98], { r: [0, k * .25, 0], fn: (c, x, y, z) => { if (z > .05 && Math.hypot(x, y) < .16) c.set('#3a1a5a'); } })), F(boule(.05, 6), '#ff4fa0', [0, .1, 1.08]), F(tour([[.3, 0], [.34, .04], [.36, .3], [.3, .16]], n(16)), '#ffc93d', [0, .92, 0], { fn: (c, x, y, z) => c.offsetHSL(0, 0, .1 * Math.sin(Math.atan2(z, x) * 10)) }), ...Array.from({ length: 6 }, (_, k) => F(boule(.065, 7), k % 2 ? '#ff4f7a' : '#5fc8ff', [Math.cos(k * 1.047) * .36, 1.23, Math.sin(k * 1.047) * .36]))]); }
  const bib = nappe((u, v) => { const a = (u - .5) * 2.64, l = 1 - .42 * Math.abs(u - .5) * 2, r = .66 + .40 * Math.sin(Math.min(1, v * l * 1.25) * PI / 2) + .02 * Math.sin(a * 7) * v; return [Math.sin(a) * r, .56 - v * .85 * l + .06 * Math.abs(a), Math.cos(a) * r * (.84 + .16 * v) + .1]; }, n(14), n(6)); O(F(bib, blanc, [0, 0, 0], { fn: (c, x, y) => c.setScalar((Math.sin(x * 14) > 0 ? .5 : 0) + (Math.sin(y * 14) > 0 ? .5 : 0) > .9 ? .72 : 1) }), CORPS, 11, TISSU);
  O([F(tore(.68, .17, n(18), 7), blanc, [0, .52, .03], { r: [PI / 2, 0, 0], s: [1.05, 1, .8] }), F(boule(.2, n(10)), blanc, [.38, .1, .82], { s: [.9, 2.1, .5], r: [-.2, 0, .2] })], CORPS, 13, TISSU);
  // tablier noué dans le dos, avec sa poche
  { const pan = (a0, a1, y0, y1, dr) => nappe((u, v) => { const a = a0 + (a1 - a0) * u, y = y0 + (y1 - y0) * v, r = (y > -.65 ? .88 + .16 * (.1 - y) : 1 - .24 * (-.65 - y)) + dr + .018 * Math.sin(a * 11) * v; return [Math.sin(a) * r, y, Math.cos(a) * r * .84]; }, n(22), n(6)); O([F(pan(-1.3, 1.3, -.3, -1.32, .12), blanc, [0, 0, 0], { fn: (c, x, y) => { if (y < -1.1) c.setScalar(.72); } }), F(pan(-.62, .62, .42, -.3, .12), blanc), F(pan(-PI, PI, -.26, -.42, .14), blanc, [0, 0, 0], { fn: c => c.setScalar(.72) }), ...S1.map(k => F(boule(.22, n(10)), blanc, [k * .24, -.3, -1.0], { s: [1.1, .7, .45], r: [0, 0, k * .3], fn: c => c.setScalar(.8) })), ...S1.map(k => F(boule(.13, n(8)), blanc, [k * .16, -.68, -1.02], { s: [.7, 2.2, .4], r: [.1, 0, k * .22], fn: c => c.setScalar(.8) }))], CORPS, 14, TISSU); O([F(pan(-.42, .42, -.55, -.95, .16), '#fff6ea'), F(boule(.055, n(7)), '#ffc93d', [0, -.62, .96])], CORPS, 14); }
  // panier au bras, puis sac bien rempli
  O([F(tour([[0, 0], [.42, 0], [.52, .42], [.56, .44], [.5, .44], [.38, .06], [0, .06]], n(16)), '#d9a05c', [.0, -.78, 1.25], { s: [1.15, 1, .85], fn: (c, x, y, z) => c.multiplyScalar(.82 + .26 * (Math.sin(Math.atan2(z, x) * 14) * Math.sin(y * 34) > 0)) }), F(tore(.5, .05, n(18), 6), '#c2843f', [0, -.36, 1.25], { s: [1.1, 1, 1] }), F(boule(.4, n(10)), '#fff3e0', [0, -.42, 1.25], { s: [1.1, .3, .85] })], BD, -1);
  O([F(rouleau(.42, .36, .85, 4), '#f0c890', [.0, -.42, 1.25], { r: [0, PI / 4, 0], s: [1.15, 1, .8], fn: (c, x, y, z) => { if (Math.abs(y) < .1) c.set('#ff8a7a'); } }), F(boule(.2, n(9)), '#ff4a3a', [-.16, .08, 1.3]), F(boule(.18, n(9)), '#ffc23a', [.16, .1, 1.2]), F(boule(.15, n(8)), '#7fc850', [.02, .16, 1.36]), F(boule(.14, n(8)), '#e8b060', [.0, .2, 1.1], { s: [.8, 2.4, .8] })], BD, -2);

  const base = mergeGeometries(P), ix = base.index.array, nv = base.attributes.position.count, a = base.attributes.aP.array, poil = [], autre = [];
  for (let i = 0; i < ix.length; i += 3) (a[ix[i] * 4 + 3] === POILU ? poil : autre).push(ix[i], ix[i + 1], ix[i + 2]);
  // les couches du pelage : les mêmes sommets poilus, recopiés avec leur hauteur
  const num = new Map(), garde = []; for (const i of poil) if (!num.has(i)) { num.set(i, garde.length); garde.push(i); } const tot = nv + garde.length * (NC - 1), g = new THREE.BufferGeometry();
  for (const [k, w] of [['position', 3], ['normal', 3], ['color', 3], ['aP', 4]]) { const s = base.attributes[k].array, d = new Float32Array(tot * w); d.set(s); for (let c = 1; c < NC; c++) garde.forEach((i, j) => { const o = (nv + (c - 1) * garde.length + j) * w; for (let u = 0; u < w; u++) d[o + u] = s[i * w + u]; if (k === 'aP') d[o + 2] = c / (NC - 1); }); g.setAttribute(k, new THREE.BufferAttribute(d, w)); }
  const tout = [...autre]; for (let c = NC - 1; c > 0; c--) for (const i of poil) tout.push(nv + (c - 1) * garde.length + num.get(i)); tout.push(...poil); // du dehors vers le dedans : ce qui est caché n'est pas calculé
  g.setIndex(new (tot > 65535 ? THREE.Uint32BufferAttribute : THREE.Uint16BufferAttribute)(tout, 1)); return g;
}

/* ── La matière : gestes dans le sommet, brins dans la couleur ── */
const ANIME = `attribute vec4 aP,iT,iG,iV,iO; attribute vec3 iC; uniform float uL,uLoin;
  mat3 rX(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);} mat3 rY(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);} mat3 rZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
  void gestes(inout vec3 p, inout vec3 n){ int o=int(aP.x+.5); float q=aP.y; bool vu=q==0.||(q>0.&&q<10.&&abs(q-iO.x)<.5)||(q>10.&&abs(q-10.-iO.z)<.5)||(q<0.&&abs(-q-iO.y)<.5);
    if(!vu||(iT.w>.5&&(o>5||(o==1&&q==0.)))){ p=vec3(0.,-.5,0.); return; } // iT.w : sa tête sculptée est posée à part (fouleSculptee)
    if(o==6){ p*=vec3(1.,max(.1,iV.x),1.); p+=vec3(0.,-.42,.92); }
    if(o==7){ p.y=.06+(p.y-.06)*(iV.z>.5?0.:iV.y); if(iV.z>.5) p.z-=.3; }
    if(o==8&&iV.z<.5) p.z-=.4;
    if(o==1||(o>5)){ mat3 m=rY(iT.y)*rX(iT.x)*rZ(iT.z); p=m*p; n=m*n; p+=vec3(0.,1.32,.04); }
    else if(o==2||o==3){ float s=o==2?-1.:1.; vec2 a=o==2?iG.xy:iG.zw; mat3 m=rY(s*a.y)*rX(a.x); p=m*p; n=m*n; p+=vec3(s*.74,.2,.1); }
    else if(o==4||o==5){ float s=o==4?0.:3.1416; p.y+=max(0.,sin(iV.w+s))*.5*iO.w; p.z+=cos(iV.w+s)*.5*iO.w; if(iO.w<0.) { p.y+=.35; p.z+=.55; } }
    if(o!=4&&o!=5&&iO.w>0.){ float b=sin(iV.w)*.09*iO.w; mat3 m=rZ(b); p=m*p; n=m*n; p.y+=abs(sin(iV.w))*.12*iO.w; } }
`, POSE = 'vec3 pA=position,nA=normal; gestes(pA,nA);\n';
function matiere(nom, loin) {
  const L = POIL[nom] || .115, m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .85, clearcoat: 0, envMapIntensity: .75, alphaToCoverage: !loin }); if (!loin) Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  m.onBeforeCompile = s => { s.uniforms.uL = { value: L }; s.uniforms.uLoin = { value: loin ? 1 : 0 };
    s.vertexShader = ANIME + 'varying vec3 vR,vC; varying vec4 vP;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', POSE + 'vec3 objectNormal=nA;').replace('#include <begin_vertex>', `vec3 transformed=pA; vR=position; vC=iC; vP=vec4(aP.z,1.,aP.w,(aP.x<.5||aP.x>1.5&&aP.x<3.5)&&abs(iO.z-2.)<.5?1.:0.);
      if(aP.w<.5){ float nu=aP.x>.5&&aP.x<1.5?smoothstep(.24,.72,length((position-vec3(0.,-.2,.98))*vec3(.72,1.,.72))):1.; if((abs(iO.x-8.)<.5||abs(iO.x-3.)<.5)&&aP.x>.5&&aP.x<1.5) nu*=1.-smoothstep(.28,.46,position.y)*(1.-smoothstep(1.08,1.22,length(position))); vP.y=nu; float h=mix(aP.z,.45,uLoin); vec3 pe=vec3(sin(position.y*7.+position.z*3.),-1.5+.5*sin(position.x*6.),.7*sin(position.x*5.+position.y*4.)); transformed+=normalize(nA+pe*.42*h)*uL*(.06+.94*nu)*h*(vP.w>.5?.45:1.); }`);
    s.fragmentShader = 'varying vec3 vR,vC; varying vec4 vP;\nfloat h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float pull=vP.w*step(-1.05,vR.y); if(vP.z>1.5) diffuseColor.rgb*=vC; else if(vP.z<.5){ if(pull>.5){ float ra=step(.0,sin(vR.y*15.)); diffuseColor.rgb=mix(vC,mix(vC,vec3(1.,.96,.9),.85),ra*step(abs(vR.x),2.))*(.86+.14*sin(vR.x*46.)*sin(vR.y*46.)); if(vP.x>.55) discard; }
      ${loin ? 'diffuseColor.rgb*=.98;' : `else { vec3 q=vR*34.,i=floor(q),f=fract(q)-.5; float a=h3(i); f-=vec3(a,h3(i+7.),h3(i+13.))*.5-.25; float t=1.-vP.x/(.45+.55*a),br=.56*sqrt(max(0.,t))-length(f); if(vP.x>.01){ diffuseColor.a=clamp(br/max(fwidth(br),.02)+.5,0.,1.); if(diffuseColor.a<.1)discard; } diffuseColor.rgb*=mix(1.06,mix(.60,1.12,vP.x)*(.9+.2*a),.25+.75*vP.y); }`} }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n if(vP.z>.5&&vP.z<1.5) roughnessFactor=.24;'); };
  m.customProgramCacheKey = () => 'peuple' + (loin ? 1 : 0); return m;
}
const OMBRE = () => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = s => { s.uniforms.uL = { value: 0 }; s.uniforms.uLoin = { value: 0 }; s.vertexShader = ANIME + s.vertexShader.replace('#include <begin_vertex>', POSE + 'vec3 transformed=aP.z>0.?vec3(0.):pA;'); }; return m; };

/* ── Le peuple ── */
const COUL = ['#ff6f6a', '#ffb53d', '#4fb0e0', '#4fbf8f', '#a98cf0', '#ff8fb8', '#ff8a4a', '#5a7fe8', '#e8506e', '#38b0a0'].map(C), CHAP = [[1, 1, 2, 5, 6, 0, 0], [4, 4, 1, 6, 2, 0, 0], [3, 3, 3, 3, 6, 0], [2, 5, 6, 7, 0, 0]];
export function creerPeuple(S, leger, lieu = 0) {
  const rien = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }); rien.onBeforeCompile = s => { s.uniforms.uL = { value: 0 }; s.uniforms.uLoin = { value: 0 }; s.vertexShader = ANIME + s.vertexShader.replace('#include <begin_vertex>', POSE + 'vec3 transformed=aP.z>0.?vec3(0.):pA;'); }; rien.customProgramCacheKey = () => 'peuple-ombre'; // le moteur projette une matière avec son propre programme : ses gestes doivent y être
  const NC = leger ? 4 : 7, MAX = 26, ombre = OMBRE(), I = ['iT', 'iG', 'iV', 'iO'], pres = leger ? 13 : 24, O = new THREE.Object3D(), E = [], rang = Object.fromEntries(CLIENTS.map((n, i) => [n, i]));
  function monter(i) { // une espèce à la fois, pour ne pas figer le chargement
    const nom = CLIENTS[i];
    E[i] = [false, true].map(l => { const q = espece(nom, l ? 1 : NC, l ? .6 : leger ? .75 : 1); for (const k of I) q.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage)); q.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3).setUsage(THREE.DynamicDrawUsage)); const m = new THREE.InstancedMesh(q, matiere(nom, l), MAX); m.count = 0; m.frustumCulled = false; m.receiveShadow = !l; S.add(m); return m; });
    // l'ombre vient de la version légère, invisible à l'écran : inutile de projeter chaque brin
    const [p, o] = E[i], q = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'aP']) q.setAttribute(k, o.geometry.attributes[k]); q.setIndex(o.geometry.index); for (const k of I) q.setAttribute(k, p.geometry.attributes[k]); const m = new THREE.InstancedMesh(q, rien, 0); m.instanceMatrix = p.instanceMatrix; m.frustumCulled = false; m.castShadow = true; m.customDepthMaterial = ombre; S.add(m); p.ombre = m;
  }
  const v = (a, b, k) => a + (b - a) * k;
  // g : { x, z, cap (vers où il regarde), va (vitesse), t (taille), geste, tient (0 rien, 1 panier, 2 sac), vise [x, z] }
  const foule = fouleSculptee(S, { especes: { chat: 'minou' }, max: leger ? 6 : 18, leger: true }); // les plus proches ont la tête de Paf, avec le moteur Rust
  function pose(g, d, dt, T) { // ce que fait chacun ; tout glisse d'une pose à l'autre
    const t = T + d.ph, k = 1 - Math.exp(-dt * 10), k2 = 1 - Math.exp(-dt * 17), a = d.a, marche = g.va > .25, G = g.geste;
    let rx = Math.sin(t * .9) * .05, ry = Math.sin(t * .47) * .22, rz = Math.sin(t * 1.3) * .04, lx = 1.1, lz = .2, dx = 1.1, dz = .2, bo = .28, joie = 0, oeil = 1, saut = 0, main = g.tient || 0, tour = 0;
    if (g.vise) { const b = Math.atan2(g.vise[0] - g.x, g.vise[1] - g.z) - d.cap; ry = borne(Math.atan2(Math.sin(b), Math.cos(b)), -1, 1) * .8; }
    if (marche) { const s = Math.sin(d.pas); lx = 1.0 + s * .55; dx = 1.0 - s * .55; }
    if (main === 1) { dx = .12; dz = .1; } if (main === 2) { dx = -.12; dz = -.12; lx = .2; lz = -.1; }
    if (G === 'porte') { lx = dx = -.02 + (marche ? Math.sin(d.pas * 2) * .04 : 0); lz = dz = -.2; bo = .3; rx = -.05; main = 0; }
    else if (G === 'encaisse') { const s = Math.sin(t * 13); lx = -.1 + s * .3; dx = -.1 - s * .3; lz = dz = -.05; bo = .45; joie = 1; }
    else if (G === 'content') { joie = 1; bo = .9; saut = Math.abs(Math.sin(t * 7)) * .5; lx = -1.5; lz = .45; if (!main) { dx = -1.5; dz = .45; } }
    else if (G === 'boude') { rx = .3; bo = .12; oeil = .6; lx = .1; lz = -.75; if (!main) { dx = .1; dz = -.75; } rz = Math.sin(t * 5) * .05; }
    else if (G === 'rale') { bo = .5 + .35 * Math.sin(t * 9); oeil = .75; lx = .3 + Math.sin(t * 8) * .5; saut = Math.max(0, Math.sin(t * 8)) * .09; rx = -.06; }
    else if (G === 'danse') { joie = 1; bo = .7; rz = .2 * Math.sin(t * 5); lx = -.5 + .4 * Math.sin(t * 5); if (!main) dx = -.5 - .4 * Math.sin(t * 5); saut = Math.abs(Math.sin(t * 5)) * .16; tour = Math.sin(t * 2.5) * .5; }
    else if (G === 'dort') { rx = .42 + Math.sin(t * 1.4) * .06; rz = .2; oeil = .08; bo = .3 + .2 * Math.sin(t * 1.4); }
    else if (G === 'chante') { bo = .5 + .5 * Math.abs(Math.sin(t * 3)); rx = -.25; joie = 1; lx = -.6 + .3 * Math.sin(t * 3); lz = .6; rz = .12 * Math.sin(t * 3); }
    else if (G === 'tourne') { tour = (t * 1.6 % (2 * PI)); joie = 1; lx = -.2; lz = .9; }
    else if (G === 'saute') { saut = Math.abs(Math.sin(t * 6)) * .5; joie = 1; bo = .7; lx = -.8; lz = .4; }
    else if (G === 'grignote') { lx = dx = -.35; lz = dz = -.5; bo = .3 + .4 * Math.abs(Math.sin(t * 17)); joie = 1; rx = .1; }
    else if (G === 'surpris') { oeil = 1.35; bo = 1.1; lx = dx = -1.2; lz = dz = .5; saut = .3 * Math.abs(Math.sin(t * 14)); }
    else if (G === 'salue') { dx = -1.6 - .2 * Math.sin(t * 8); dz = .2 + .35 * Math.sin(t * 8); joie = 1; bo = .75; lx = .7; }
    else if (G === 'pose') { joie = 1; bo = .5; lx = -.9; lz = -.3; rz = .16; tour = Math.sin(t * 1.2) * .5; }
    if (g.joie) { joie = 1; bo = Math.max(bo, .75); }
    d.clin -= dt; if (d.clin < -.12) d.clin = rnd(1.8, 5); if (d.clin < 0) oeil = Math.min(oeil, .1);
    if (marche) d.pas += dt * (3.6 + g.va * 3.3) / g.t; d.am = v(d.am, marche ? Math.min(1, .35 + g.va * .28) : 0, k);
    [rx, ry, rz, saut, lx, lz, dx, dz].forEach((c, i) => { a[i] = v(a[i], c, i > 2 ? k2 : k); }); a[8] = v(a[8], bo, k2); a[9] = v(a[9], oeil, 1 - Math.exp(-dt * 26)); a[10] = joie; d.main = main; d.tour = G === 'tourne' ? tour : v(Math.abs(d.tour) > 3.5 ? d.tour - 2 * PI : d.tour, tour, k); const e = Math.atan2(Math.sin(g.cap - d.cap), Math.cos(g.cap - d.cap)); d.cap += e * (1 - Math.exp(-dt * 11)); return d;
  }
  const naitre = g => ({ a: [0, 0, 0, 0, .8, 0, .8, 0, .3, 1, 0], clin: rnd(0, 4), pas: rnd(0, 6), am: 0, main: 0, tour: 0, cap: g.cap || 0, ph: rnd(0, 9), ch: g.chapeau ?? CHAP[lieu][Math.random() * CHAP[lieu].length | 0], te: g.tenue ?? [2, 2, 3, 0, lieu === 2 ? 3 : 0][Math.random() * 5 | 0], c: g.teinte ? C(g.teinte) : COUL[Math.random() * COUL.length | 0] });
  return { monter, n: CLIENTS.length, naitre, E, tetes: T => { /* pour le relevé : une tête de chaque espèce */ const F = fouleSculptee(T, { especes: { chat: 'minou' }, max: 99, leger: true }), L = {}; for (const e of CLIENTS) { if (!F?.poser(e, e, new THREE.Matrix4(), {}, 0)) throw new Error('tête absente : ' + e); const g = T.children.at(-1); g.visible = false; L[e] = { g, marche: g.children[0], tete: g.children[0].children[0] }; } return L; },
    vivre(L, dt, T, cam) { const N = E.map(() => [0, 0]);
      for (const g of L) { const D = Math.hypot(cam.position.x - g.x, cam.position.z - g.z, cam.position.y); const d = pose(g, g.d ||= naitre(g), dt, T), l = D > pres ? 1 : 0, e = rang[g.espece], m = E[e]?.[l]; if (!m) continue; const i = N[e][l]; if (i >= MAX) continue; N[e][l]++; const s = TAILLE * g.t * (g.e ?? 1), q = m.geometry.attributes, a = d.a, w = i * 4;
        O.position.set(g.x, .655 * g.t * (g.e ?? 1) + a[3] * s + (g.y || 0), g.z); O.rotation.set(0, d.cap + d.tour, 0); O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); { const sc = !l && foule?.poser(g, g.espece, O.matrix, { rx: a[0], ry: a[1], rz: a[2], haut: d.am > 0 ? Math.abs(Math.sin(d.pas)) * .12 * d.am : 0, balance: d.am > 0 ? Math.sin(d.pas) * .09 * d.am : 0, humeur: a[9] > 1.1 ? 'peur' : a[10] > .5 ? 'joie' : a[9] < .7 && a[9] > .3 ? 'triste' : '' }, dt); q.iT.array.set([a[0], a[1], a[2], sc ? 1 : 0], w); } q.iG.array.set([a[4], a[5], a[6], a[7]], w); q.iV.array.set([a[8], a[9], a[10], d.pas], w); q.iO.array.set([d.ch, d.main, d.te, d.am], w); d.c.toArray(q.iC.array, i * 3); }
      foule?.finir(); E.forEach((p, e) => p.forEach((m, l) => { m.count = N[e][l]; m.visible = m.count > 0; if (m.ombre) { m.ombre.count = m.count; m.ombre.visible = m.visible; } if (!m.count) return; m.instanceMatrix.needsUpdate = true; for (const k of [...I, 'iC']) m.geometry.attributes[k].needsUpdate = true; }));
    },
    jeter() { foule?.jeter(); for (const p of E) for (const m of p || []) { m.removeFromParent(); if (m.ombre) { m.ombre.removeFromParent(); m.ombre.geometry.dispose(); m.ombre.dispose(); } m.geometry.dispose(); m.dispose(); } } };
}
