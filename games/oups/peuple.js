// Les convives : des dizaines d'animaux dessinés d'un coup, un seul objet par espèce.
// Chaque sommet sait à quel membre il appartient (tête, patte, œil…) ; les gestes, calculés ici, sont appliqués par la carte graphique.
import { fouleSculptee, teteSculptee } from '../../commun/rendu/tetes.js';
import { mergeVertices } from '../../commun/rendu/souder.js';
import { THREE, PI, C, F, unir, boule, tour, tube, rouleau, tore, nappe, borne, rnd, mergeGeometries } from './formes.js';
import { ESPECES, CLIENTS, POIL, IRIS, joufflue } from './betes.js';

const CORPS = 0, TETE = 1, BG = 2, BD = 3, PG = 4, PD = 5, BOUCHE = 6, OEIL = 7, JOIE = 8; // membres
const POILU = 0, LISSE = 1, TISSU = 2; // matières ; TISSU prend la couleur du convive
export const TAILLE = .36, CHAPEAUX = { canotier: 1, fleur: 2, bonnet: 3, marin: 4, noeud: 5, lunettes: 6, fete: 7, toque: 8 };
const MAIN = { verre: 1, fourchette: 2, ballons: 3, louche: 4 }, TENUE = { serviette: 1, pull: 2, echarpe: 3 };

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
  ch(8, [F(rouleau(.5, .48, .36, n(16)), '#ffffff', [0, 1.0, -.04]), ...Array.from({ length: 6 }, (_, i) => F(boule(.3, n(10)), '#ffffff', [Math.cos(i * 1.047) * .3, 1.28, -.04 + Math.sin(i * 1.047) * .3])), F(boule(.3, n(10)), '#ffffff', [0, 1.36, -.04])]);
  const bib = nappe((u, v) => { const a = (u - .5) * 2.64, l = 1 - .42 * Math.abs(u - .5) * 2, r = .66 + .40 * Math.sin(Math.min(1, v * l * 1.25) * PI / 2) + .02 * Math.sin(a * 7) * v; return [Math.sin(a) * r, .56 - v * .85 * l + .06 * Math.abs(a), Math.cos(a) * r * (.84 + .16 * v) + .1]; }, n(14), n(6)); O(F(bib, blanc, [0, 0, 0], { fn: (c, x, y) => c.setScalar((Math.sin(x * 14) > 0 ? .5 : 0) + (Math.sin(y * 14) > 0 ? .5 : 0) > .9 ? .72 : 1) }), CORPS, 11, TISSU);
  O([F(tore(.68, .17, n(18), 7), blanc, [0, .52, .03], { r: [PI / 2, 0, 0], s: [1.05, 1, .8] }), F(boule(.2, n(10)), blanc, [.38, .1, .82], { s: [.9, 2.1, .5], r: [-.2, 0, .2] })], CORPS, 13, TISSU);
  O([F(tour([[.13, 0], [.13, .02], [.03, .04], [.03, .2], [.14, .34], [.17, .56], [.16, .58], [.12, .36], [0, .3]], n(13)), '#dff2ff', [.05, .1, 1.25], { r: [.5, 0, 0] }), F(rouleau(.15, .11, .18, n(11)), '#ff8f6a', [.05, .48, 1.43], { r: [.5, 0, 0] })], BD, -1);
  O([F(rouleau(.025, .03, .62, 7), '#e8e4f0', [.05, .1, 1.45], { r: [PI / 2 - .5, 0, 0] }), F(boule(.1, n(8)), '#ff7a4a', [.05, .26, 1.74])], BD, -2);
  O([['#ff6f7f', 1.0, 4.3, .1], ['#ffc65a', 1.75, 4.75, -.3], ['#6fb8ff', .55, 5.1, -.4], ['#a98cff', 1.35, 5.5, .1]].flatMap(([c, x, y, z]) => [F(boule(.42, n(15)), c, [x, y, z], { s: [1, 1.18, 1], fn: (k, a, b, d) => { if (b > .15 && a < -.05 && d > .12) k.lerp(C('#fff'), .5); } }), F(new THREE.ConeGeometry(.07, .1, 7), c, [x, y - .52, z]), F(tube([[x, y - .5, z], [(x + 1.05) / 2, y * .6, z * .5 + .2], [1.05, 1.62, .55]], .014, 6, 3), '#fff0e0')]), CORPS, -3);
  O([F(rouleau(.035, .035, .8, 8), '#c98652', [.05, .2, 1.5], { r: [PI / 2 - .7, 0, 0] }), F(boule(.14, n(10)), '#ffd28a', [.05, .46, 1.8], { s: [1, .7, 1] })], BD, -4);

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
      if(aP.w<.5){ float nu=aP.x>.5&&aP.x<1.5?smoothstep(.24,.72,length((position-vec3(0.,-.2,.98))*vec3(.72,1.,.72))):1.; vP.y=nu; float h=mix(aP.z,.45,uLoin); vec3 pe=vec3(sin(position.y*7.+position.z*3.),-1.5+.5*sin(position.x*6.),.7*sin(position.x*5.+position.y*4.)); transformed+=normalize(nA+pe*.42*h)*uL*(.06+.94*nu)*h*(vP.w>.5?.45:1.); }`);
    s.fragmentShader = 'varying vec3 vR,vC; varying vec4 vP;\nfloat h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float pull=vP.w*step(-1.05,vR.y); if(vP.z>1.5) diffuseColor.rgb*=vC; else if(vP.z<.5){ if(pull>.5){ float ra=step(.0,sin(vR.y*15.)); diffuseColor.rgb=mix(vC,mix(vC,vec3(1.,.96,.9),.85),ra*step(abs(vR.x),2.))*(.86+.14*sin(vR.x*46.)*sin(vR.y*46.)); if(vP.x>.55) discard; }
      ${loin ? 'diffuseColor.rgb*=.98;' : `else { vec3 q=vR*34.,i=floor(q),f=fract(q)-.5; float a=h3(i); f-=vec3(a,h3(i+7.),h3(i+13.))*.5-.25; float t=1.-vP.x/(.45+.55*a),br=.56*sqrt(max(0.,t))-length(f); if(vP.x>.01){ diffuseColor.a=clamp(br/max(fwidth(br),.02)+.5,0.,1.); if(diffuseColor.a<.1)discard; } diffuseColor.rgb*=mix(1.06,mix(.60,1.12,vP.x)*(.9+.2*a),.25+.75*vP.y); }`} }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n if(vP.z>.5&&vP.z<1.5) roughnessFactor=.24;'); };
  m.customProgramCacheKey = () => 'peuple' + (loin ? 1 : 0); return m;
}
const OMBRE = () => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = s => { s.uniforms.uL = { value: 0 }; s.uniforms.uLoin = { value: 0 }; s.vertexShader = ANIME + s.vertexShader.replace('#include <begin_vertex>', POSE + 'vec3 transformed=aP.z>0.?vec3(0.):pA;'); }; return m; };

/* ── Le peuple ── */
const COUL = ['#ff6f6a', '#ffb53d', '#4fb0e0', '#4fbf8f', '#a98cf0', '#ff8fb8', '#ff8a4a', '#5a7fe8', '#e8506e', '#38b0a0'].map(C), PAR_LIEU = [[1, 1, 2, 5, 6, 7, 0, 0], [4, 4, 5, 6, 7, 2, 0, 0], [3, 3, 3, 6, 5, 0, 0, 3]];
export function creerPeuple(S, leger) {
  const rien = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }), NC = leger ? 4 : 6, MAX = 40, ombre = OMBRE(), I = ['iT', 'iG', 'iV', 'iO'], pres = leger ? 14 : 19, O = new THREE.Object3D(), E = [];
  function monter(i) { // une espèce à la fois, pour ne pas figer le chargement
    const nom = CLIENTS[i];
    E[i] = [false, true].map(l => { const q = espece(nom, l ? 1 : NC, l ? .55 : leger ? .7 : .95); for (const k of I) q.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage)); q.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3).setUsage(THREE.DynamicDrawUsage)); const m = new THREE.InstancedMesh(q, matiere(nom, l), MAX); m.count = 0; m.frustumCulled = false; m.receiveShadow = !l; S.add(m); return m; });
    // l'ombre vient de la version légère, invisible à l'écran : inutile de projeter chaque brin
    const [p, o] = E[i], q = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'aP']) q.setAttribute(k, o.geometry.attributes[k]); q.setIndex(o.geometry.index); for (const k of I) q.setAttribute(k, p.geometry.attributes[k]); const m = new THREE.InstancedMesh(q, rien, 0); m.instanceMatrix = p.instanceMatrix; m.frustumCulled = false; m.castShadow = true; m.customDepthMaterial = ombre; S.add(m); p.ombre = m;
  }
  const v = (a, b, k) => a + (b - a) * k, foule = fouleSculptee(S, { especes: { chat: 'minou' }, max: leger ? 5 : 10, leger: true }); // les plus proches ont la tête de Paf, avec le moteur Rust
  function pose(g, dt, T, ctx) { // ce que fait chacun ; tout glisse d'une pose à l'autre
    const d = g.d ||= naitre(g), t = T + g.ph, k = 1 - Math.exp(-dt * 9), k2 = 1 - Math.exp(-dt * 16), pr = Math.hypot(ctx.x - g.x, ctx.z - g.z), em = g.emoi, a = d.a;
    let rx = Math.sin(t * .9) * .05, ry = Math.sin(t * .47) * .2, rz = Math.sin(t * 1.3) * .04, lx = .28, lz = -.12, dx = .28, dz = -.12, bo = .28, joie = 0, oeil = 1, saut = 0, main = 0;
    if (!g.assis) { lx = dx = 1.15; lz = dz = .25; }
    const vers = (x, z) => { const b = Math.atan2(x - g.x, z - g.z) - g.cap; return borne(Math.atan2(Math.sin(b), Math.cos(b)), -1.05, 1.05); }, bat = f => Math.max(0, Math.sin(t * f));
    if (g.geste === 'mange') { const u = (t * .42) % 1; main = 2; if (u < .35) { const p = Math.sin(u / .35 * PI); dx = .28 - p * 1.0; dz = -.12 - p * .5; bo = .3 + p * .6; rx = .12 * p; } else { bo = .3 + .25 * Math.abs(Math.sin(t * 11)); joie = u < .75 ? 1 : 0; } }
    else if (g.geste === 'trinque') { const u = (T * .22 + (g.table?.id % 7) / 7) % 1, p = borne(Math.sin(u * PI * 2) * 2.2); main = 1; dx = .1 - p * .75; dz = -.1 + p * .1; joie = p > .5 ? 1 : 0; bo = .4 + p * .5; if (g.table) ry = vers(g.table.x, g.table.z) * .5; }
    else if (g.geste === 'bavarde') { const mien = Math.sin(T * .9 + (g.table?.id || 0) * 2 + (g.rang || 0) * PI) > 0; if (mien) { bo = .35 + .5 * Math.abs(Math.sin(t * 9)); lx = -.35 + Math.sin(t * 5) * .3; dx = -.3 + Math.cos(t * 4.3) * .35; lz = dz = .35; rx = Math.sin(t * 4) * .08; } else { rx = .06 + .1 * Math.sin(t * 5) * bat(.8); joie = Math.sin(t * .8) > .4 ? 1 : 0; } const o = g.table?.gens.find(o => o !== g); if (o) ry = vers(o.x, o.z) * .75; }
    else if (g.geste === 'rit') { joie = 1; bo = .75 + .3 * Math.sin(t * 16); rx = -.18 + .12 * Math.sin(t * 8); saut = Math.abs(Math.sin(t * 8)) * .06; lx = .28 - bat(6) * .5; dx = .28 - bat(6) * .5; }
    else if (g.geste === 'dort') { rx = .42 + Math.sin(t * 1.4) * .06; rz = .22; oeil = .08; bo = .25 + .15 * Math.sin(t * 1.4); saut = Math.sin(t * 1.4) * .02 - .08; }
    else if (g.geste === 'reve') { rx = -.12; ry = .5 * Math.sin(t * .3); lx = -.55; lz = -.62; joie = Math.sin(t * .5) > .3 ? 1 : 0; }
    else if (g.geste === 'leve-patte') { if (g.etat === 'attend') { const w = .5 + .5 * Math.sin(t * 6); dx = -1.55 - .15 * w; dz = .15 + w * .5; bo = .6; rz = .1 * Math.sin(t * 3); saut = Math.abs(Math.sin(t * 3)) * .07; ry = vers(ctx.x, ctx.z) * .8; } }
    else if (g.geste === 'etire') { lx = dx = -1.75 + .1 * Math.sin(t * 5); lz = dz = .55; rx = -.25; bo = .9; oeil = .15; }
    else if (g.geste === 'ballons') { main = 3; dx = -1.3; dz = .2; lx = g.annonce || g.marche ? .7 : -1.4 + .4 * Math.sin(t * 7); lz = .4; joie = g.annonce ? 0 : 1; bo = .7; }
    else if (g.geste === 'balle') { lx = dx = g.marche ? -.7 : .1 - bat(6.5) * .5; bo = .9; saut = g.annonce ? bat(6.5) * .3 : 0; }
    else if (g.geste === 'saute') { lx = dx = -1.5; lz = dz = .4; joie = 1; bo = .9; saut = Math.abs(Math.sin(t * 6)) * .45; }
    else if (g.geste === 'danse') { lx = dx = -.35 + .2 * Math.sin(t * 5); lz = dz = -.1; joie = 1; bo = .7; rz = .16 * Math.sin(t * 5); }
    else if (g.geste === 'pousse') { lx = dx = .15; lz = dz = -.1; bo = .5; }
    else if (g.geste === 'chef') { main = 4; dx = -.6 + .3 * Math.sin(t * 4); dz = .1; lx = .4; bo = .5; joie = Math.sin(t * .7) > .5 ? 1 : 0; ry = vers(ctx.x, ctx.z); if (pr < 7) { lx = -1.4 + .3 * Math.sin(t * 8); lz = .4; bo = .8; } }
    // tout le monde suit le plateau des yeux quand il passe
    if (pr < 5.5 && g.geste !== 'dort') { ry = v(ry, vers(ctx.x, ctx.z), .75); rx = v(rx, -.14, .5); if (ctx.danger > .35 && !em) { oeil = 1.25; joie = 0; bo = .9; } else if (g.look > .6 && !g.etat && g.assis && pr < 4) { lx = -1.35 + .25 * Math.sin(t * 9); lz = .45; joie = 1; } }
    if (g.annonce && g.geste !== 'ballons' && g.geste !== 'balle') { lx = dx = -1.45 + .25 * Math.sin(t * 15); lz = dz = .4; bo = .9; saut = Math.abs(Math.sin(t * 9)) * .16; joie = 0; }
    if (em === 'surpris') { oeil = 1.3; joie = 0; bo = 1.15; rx = -.12; lx = dx = -1.0; lz = dz = -.45; saut = .1; main = 0; } else if (em === 'bravo') { joie = 1; bo = .85; const c = Math.sin(t * 17) * .5 + .5; lx = dx = -.55; lz = dz = -.62 + c * .45; saut = Math.abs(Math.sin(t * 8)) * .12; main = 0; }
    if (g.etat === 'triste' || g.etat === 'rate') { joie = 0; oeil = .62; bo = .15; rx = .2; } if (g.etat === 'servi' && !em) joie = 1;
    d.clin -= dt; if (d.clin < -.12) d.clin = rnd(1.8, 5); if (d.clin < 0) oeil = Math.min(oeil, .1);
    if (g.marche && !g.assis) { d.pas += dt * (4 + g.marche * 5) / g.t; } d.am = v(d.am, g.marche && !g.assis ? Math.min(1, .4 + g.marche * .5) : 0, k); d.y = v(d.y, g.assis ? .92 + (g.t - 1) * .3 : .655 * g.t, k);
    [rx, ry, rz, saut, lx, lz, dx, dz].forEach((c, i) => { a[i] = v(a[i], c, i > 2 ? k2 : k); }); a[8] = v(a[8], bo, k2); a[9] = v(a[9], oeil, 1 - Math.exp(-dt * 26)); a[10] = joie; d.main = main; return d;
  }
  const naitre = g => { const l = g.table?.L ?? 0; return { a: [0, 0, 0, 0, .3, 0, .3, 0, .3, 1, 0], clin: rnd(0, 4), pas: rnd(0, 6), am: 0, y: g.assis ? .92 : .655 * g.t, main: 0, ch: g.chef ? 8 : PAR_LIEU[l][Math.random() * 8 | 0], te: g.chef ? 0 : g.assis ? [1, 1, 2, 2, l === 2 ? 3 : 0, 0][Math.random() * 6 | 0] : [2, 3, 2][Math.random() * 3 | 0], c: COUL[Math.random() * COUL.length | 0], tour: rnd(-.12, .12) }; };
  return { monter, n: CLIENTS.length, naitre,
    releve() { // une série par espèce, de près et de loin, et une tête sculptée de chacune ; l'ombre se refait en Rust
      const tetes = CLIENTS.map(nom => { const g = new THREE.Group(), marche = new THREE.Group(), tete = new THREE.Group(); g.matrixAutoUpdate = false; g.visible = false; tete.rotation.order = 'YXZ'; marche.add(tete); g.add(marche); teteSculptee(tete, nom === 'chat' ? 'minou' : nom, { leger: true }); S.add(g); return { g, marche, tete }; });
      for (const p of E) p[0].ombre.removeFromParent(); return { noms: { especes: E.map(([pres, loin]) => ({ pres, loin })), tetes }, plus: { poils: CLIENTS.map(n => POIL[n] || .115), couches: NC } }; },
    vivre(G, dt, T, danger, cam) {
      const N = E.map(() => [0, 0]), ctx = { x: G.x, z: G.z, danger };
      for (const g of G.gens) { const D = cam.position.z - g.z; if (D < -3) continue; const d = pose(g, D < 45 || !g.d ? dt : 0, T, ctx), l = D > pres ? 1 : 0, m = E[g.e][l], i = N[g.e][l]; if (i >= MAX) continue; N[g.e][l]++; const s = TAILLE * g.t, q = m.geometry.attributes, a = d.a, w = i * 4;
        O.position.set(g.x, d.y + a[3] * s, g.z); O.rotation.set(0, g.cap + (g.assis ? d.tour : 0), 0); O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); { const am = g.assis ? 0 : d.am, sc = !l && D < 13 && foule?.poser(g, CLIENTS[g.e], O.matrix, { rx: a[0], ry: a[1], rz: a[2], haut: am > 0 ? Math.abs(Math.sin(d.pas)) * .12 * am : 0, balance: am > 0 ? Math.sin(d.pas) * .09 * am : 0, humeur: a[9] > 1.1 ? 'peur' : a[10] > .5 ? 'joie' : a[9] < .7 && a[9] > .3 ? 'triste' : '' }, dt); q.iT.array.set([a[0], a[1], a[2], sc ? 1 : 0], w); } q.iG.array.set([a[4], a[5], a[6], a[7]], w); q.iV.array.set([a[8], a[9], a[10], d.pas], w); q.iO.array.set([d.ch, d.main, d.te, g.assis ? -1 : d.am], w); d.c.toArray(q.iC.array, i * 3); }
      foule?.finir(); E.forEach((p, e) => p.forEach((m, l) => { m.count = N[e][l]; m.visible = m.count > 0; if (m.ombre) { m.ombre.count = m.count; m.ombre.visible = m.visible; } if (!m.count) return; m.instanceMatrix.needsUpdate = true; for (const k of [...I, 'iC']) m.geometry.attributes[k].needsUpdate = true; }));
    } };
}
