// Les animaux de « Ouf » : espèces, fourrure, visage qui vit, et leurs tenues (le pompier, les dames, le cuisinier, la danseuse…).
import { mergeVertices } from '../../commun/rendu/souder.js';
import { THREE, PI, P3 as V, C, F, unir, boule, tour, tube, tore, pave, rouleau, rnd, vers, nappe, borne, greffe, LISERE, sain } from './formes.js';
import { teteSculptee, HUMEURS } from '../../commun/rendu/tetes.js';

const bande = (v, f) => Math.sin(v * f) > .35;
// c : pelage, m : museau, o : oreilles, n : truffe, fn : dessin du pelage sur la tête
export const ESPECES = {
  chat: { c: '#ff9a45', m: '#fff1dc', o: 'pointe', oi: '#ffb7b0', n: '#ff7f8f', moust: 1, voix: 620, fn: (q, x, y, z) => { if (y > .35 && Math.abs(x) < .5 && bande(x, 17)) q.set('#d9661a'); if (Math.abs(x) > .72 && bande(y, 14)) q.set('#d9661a'); } },
  ours: { c: '#a9683c', m: '#f0cfa0', o: 'ronde', oi: '#f0b78a', n: '#3a2020', voix: 190 },
  lapin: { c: '#fbf3f4', m: '#ffffff', o: 'longue', oi: '#ffb3c6', n: '#ff8fab', dents: 1, voix: 760 },
  cochon: { c: '#ffa9b8', m: '#ff8fa3', o: 'pliee', oi: '#ff8fa3', n: 'groin', voix: 330 },
  panda: { c: '#ffffff', m: '#ffffff', o: 'ronde', co: '#2d2838', oi: '#2d2838', n: '#2d2838', corps: '#2d2838', voix: 260, fn: (q, x, y, z) => { if (((Math.abs(x) - .4) / .25) ** 2 + ((y - .08) / .3) ** 2 < 1 && z > 0) q.set('#2d2838'); } },
  renard: { c: '#f0602c', m: '#fff3e4', o: 'pointe', co: '#e2521f', oi: '#4a2430', n: '#2d1a24', voix: 540, fn: (q, x, y, z) => { if (z > .1 && y < -.02 + Math.abs(x) * .55) q.set('#fff3e4'); } },
  pingouin: { c: '#2e3a66', m: '#ffb23d', o: '', n: 'bec', corps: '#2e3a66', voix: 480, fn: (q, x, y, z) => { if (z > .2 && ((Math.abs(x) - .3) / .42) ** 2 + ((y + .05) / .6) ** 2 < 1) q.set('#ffffff'); } },
  raton: { c: '#8f96ad', m: '#ffffff', o: 'pointe', oi: '#e8e8f4', n: '#2b2836', voix: 430, fn: (q, x, y, z) => { if (z > .1 && y > -.14 && y < .28 - Math.abs(x) * .12 && Math.abs(x) > .1) q.set('#3a3850'); else if (z > .1 && y >= .28 - Math.abs(x) * .12 && y < .44) q.set('#f4f5ff'); } },
  lion: { c: '#ffc35a', m: '#fff0cf', o: 'ronde', oi: '#ff9d5a', n: '#7a3320', crin: '#c9562a', voix: 220 },
  souris: { c: '#c9b8c4', m: '#fff3ee', o: 'grande', oi: '#ffb3c2', n: '#ff7f96', moust: 1, voix: 820 },
  hippo: { c: '#c7a0d8', m: '#e3c1ea', o: 'mini', oi: '#ffb3c6', n: 'hippo', voix: 210 },
  dalmatien: { c: '#fffaf4', m: '#ffffff', o: 'tombe', co: '#2f2a35', oi: '#2f2a35', n: '#2b2430', voix: 340, fn: (q, x, y, z) => { for (const [a, b, r] of [[.62, .42, .2], [-.5, .62, .16], [-.86, .05, .17], [.2, .84, .14], [.9, -.15, .14], [-.2, .5, .09], [.42, .75, .08]]) if ((x - a) ** 2 + (y - b) ** 2 < r * r) q.set('#2f2a35'); if (z < 0 && Math.sin(x * 7 + 1) * Math.sin(y * 7) > .45) q.set('#2f2a35'); } },
  dragon: { c: '#7cf2c2', m: '#f4ffd6', o: 'corne', oi: '#ffd48a', n: 'naseaux', voix: 240, fn: (q, x, y, z) => { if (z > .1 && y < -.3) q.set('#f4ffd6'); } },
  koala: { c: '#a9b4cb', m: '#d9e0ee', o: 'grande', oi: '#f3d9e4', n: 'gros', voix: 300 },
};

// Le poil : la même forme redessinée en couches de plus en plus hautes, où il ne reste que des brins.
const pelage = (n, long) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); m.onBeforeCompile = s => { s.uniforms.uL = { value: long };
  s.vertexShader = 'uniform float uL; varying vec3 vR; varying float vH,vN;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vH=(${(n - 1).toFixed(1)}-float(gl_InstanceID))/${(n - 1).toFixed(1)}; vR=position; float nu=smoothstep(.24,.72,length((position-vec3(0.,-.2,.98))*vec3(.72,1.,.72))); vN=nu;
    vec3 pe=vec3(sin(position.y*7.+position.z*3.),-1.5+.5*sin(position.x*6.),.7*sin(position.x*5.+position.y*4.)); transformed+=normalize(normal+pe*.42*vH)*uL*(.06+.94*nu)*vH;`);
  s.fragmentShader = 'varying vec3 vR; varying float vH,vN;\nfloat h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    vec3 q=vR*34.,i=floor(q),f=fract(q)-.5; float a=h3(i); f-=vec3(a,h3(i+7.),h3(i+13.))*.5-.25; float t=1.-vH/(.45+.55*a); float br=.56*sqrt(max(0.,t))-length(f); if(vH>.01){ diffuseColor.a=clamp(br/max(fwidth(br),.02)+.5,0.,1.); if(diffuseColor.a<.1)discard; }
    diffuseColor.rgb*=mix(1.06,mix(.60,1.12,vH)*(.9+.2*a),.25+.75*vN);`); }; m.customProgramCacheKey = () => 'poil' + n; return m; };
export const POIL = { cochon: .035, pingouin: .05, lapin: .13, ours: .13, lion: .10, koala: .14, hippo: .03, dalmatien: .07, dragon: .045, souris: .08 };
// une boule plus joufflue vers le bas
export const joufflue = n => { const g = boule(1, n), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), k = 1 + .10 * Math.exp(-(((y + .38) / .42) ** 2)) - .05 * Math.max(0, y); a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * (1 + (k - 1) * .4)); } g.computeVertexNormals(); return g; };


/* ── Les tenues : du tissu posé autour du corps, des chapeaux, des accessoires ── */
let _t; const tissu = () => _t ||= greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .84, side: 2, envMapIntensity: .5 }), { couleur: 'diffuseColor.rgb*=.94+.08*sin(vM.x*150.)*sin(vM.y*150.);', sortie: LISERE });
// rayon du corps à la hauteur y (repère de la bête), et un pan de tissu qui le suit : a0 à a1 en angle, y0 en haut, y1 en bas, ec : l'écart, ev : l'évasement
const taille = y => { const P = [[-1.6, .74], [-1.22, .92], [-.65, 1.02], [.1, .9], [.5, .64], [.7, .3]]; for (let i = 1; i < P.length; i++) if (y < P[i][0]) { const [a, r] = P[i - 1], [b, q] = P[i]; return r + (q - r) * borne((y - a) / (b - a)); } return .3; };
const pan = (a0, a1, y0, y1, ec = .08, ev = 0, pli = 0) => nappe((u, v) => { const a = a0 + (a1 - a0) * u, y = y0 + (y1 - y0) * v, r = Math.max(taille(y), v > .4 && ev ? taille(y0 + (y1 - y0) * .4) : 0) + ec + ev * v * v + pli * Math.sin(a * 14) * v; return [Math.sin(a) * r, y, Math.cos(a) * r * .86]; }, 44, 12);
const noeud = (c, x, y, z, k = 1, ry = 0) => [-1, 1].map(s => F(boule(.2, 16), c, [x + s * .2 * k, y, z], { r: [0, ry, s * .25], s: [1.05 * k, .68 * k, .42 * k] })).concat(F(boule(.09 * k, 12), c, [x, y, z + .05]));
const perles = (y, r, n, c, t = .07) => Array.from({ length: n }, (_, i) => { const a = -1.5 + 3 * i / (n - 1); return F(boule(t, 12), c, [Math.sin(a) * r, y - .16 * Math.cos(a), Math.cos(a) * r * .86 + .06]); });
const lunettes = c => [...[-1, 1].map(s => F(tore(.25, .035, 30, 8), c, [s * .41, .06, .98], { r: [0, s * .3, 0] })), F(tube([[-.17, .1, 1.05], [0, .15, 1.08], [.17, .1, 1.05]], .03, 8, 6), c)];
const VESTE = '#2f3f8f', JAUNE = '#ffe04a', ROUGE = '#ee3a3f';
const TENUES = {
  pompier: { manche: VESTE, bandes: JAUNE, bottes: '#ee3a3f', faire({ g, tete, mesh, tissu, lisse, nom }) {
    mesh(unir([F(pan(-PI, PI, .56, -1.36, .1, .05), VESTE, [0, 0, 0], { fn: (q, x, y, z) => { if (y < -.98 && y > -1.2 || y < -.02 && y > -.2) q.set(JAUNE); else if (y < -1.2 && y > -1.25 || y < -.2 && y > -.25 || y < -.93 && y > -.98) q.set('#e9f2ff'); if (z > 0 && Math.abs(x) < .04) q.set('#20295e'); } }), F(pan(-PI, PI, -.5, -.68, .15), '#3b2a35'), F(tour([[.5, 0], [.62, .05], [.66, .16], [.6, .2]], 30), VESTE, [0, .42, 0], { s: [1, 1, .86] })]), tissu, g);
    mesh(unir([F(pave(.3, .24, .1, .05), '#ffc93c', [0, -.6, .99]), ...[.32, .02, -.32].map((y, i) => F(boule(.065, 14), '#ffc93c', [.13, y, [.76, .93, 1.0][i]]))]), lisse, g);
    // le casque : un dôme rouge verni, une crête et un insigne dorés ; les oreilles dépassent
    const cas = new THREE.Group(); mesh(unir([F(tour([[1.16, -.02], [1.2, .02], [1.17, .1], [1.1, .4], [.92, .72], [.6, .94], [.25, 1.03], [0, 1.05]], 48), ROUGE), F(nappe((u, v) => { const a = u * 2 * PI, r = 1.1 + v * (.24 + .3 * Math.max(0, -Math.cos(a)) + .12 * Math.max(0, Math.cos(a))); return [Math.sin(a) * r, .06 - v * v * (.1 + .16 * Math.max(0, -Math.cos(a))), Math.cos(a) * r]; }, 52, 5), ROUGE), F(tore(1.165, .05, 52, 8), '#ffc93c', [0, .1, 0], { r: [PI / 2, 0, 0] }), F(tube(Array.from({ length: 9 }, (_, i) => { const a = -1.15 + i * .3; return [0, Math.cos(a) * 1.08, -Math.sin(a) * 1.12 + .02]; }), .085, 24, 10), '#ffc93c'), F(pave(.6, .1, .62, .05), '#ffc93c', [0, .46, 1.02], { r: [PI / 2 - .34, 0, 0], s: [1, .9, 1] }), F(boule(.17, 18), '#ff8a3c', [0, .43, 1.12], { s: [.8, 1.1, .4] }), F(boule(.1, 14), '#fff0a8', [0, .4, 1.17], { s: [.8, 1.1, .4] })]), vernis(), cas); cas.position.set(0, nom === 'koala' ? .4 : .33, -.06); cas.rotation.x = -.1; cas.scale.set(1, .92, .98); tete.add(cas);
  } },
  mamie: { cils: 1, manche: '#f7a9c4', faire({ g, tete, mesh, tissu, lisse }) { // robe de chambre à pois, bigoudis, lunettes
    mesh(unir([F(pan(-PI, PI, .52, -1.55, .09, .14, .012), '#f7a9c4', [0, 0, 0], { fn: (q, x, y) => { const a = Math.atan2(x, .5) * 5, b = y * 5; if ((a - Math.round(a)) ** 2 + (b - Math.round(b)) ** 2 < .07) q.set('#ffffff'); if (y < -1.42) q.set('#fff3f6'); } }), F(pan(-PI, PI, -.42, -.56, .13), '#a9508c'), F(tour([[.5, 0], [.68, .06], [.72, .18], [.62, .24]], 30), '#fff3f6', [0, .34, 0], { s: [1, 1, .88] }), ...noeud('#a9508c', 0, -.5, 1.05, .9)]), tissu, g);
    mesh(unir([...[[0, 1.0, .1, 0], [-.44, .88, .12, .4], [.44, .88, .12, -.4], [0, .92, -.4, 0], [-.5, .7, -.4, .5], [.5, .7, -.4, -.5]].flatMap(([x, y, z, r], i) => { const c = ['#7fd6c8', '#ffd16a', '#ff8fb1'][i % 3]; return [F(rouleau(.19, .19, .5, 18), '#e9e4ee', [x, y, z], { r: [0, 0, PI / 2 + r] }), ...[-1, 0, 1].map(k => F(tore(.2, .035, 20, 6), c, [x + Math.cos(r) * k * .17, y + Math.sin(r) * k * .17, z], { r: [0, PI / 2, r] }))]; }), ...lunettes('#8a4fc0')]), lisse, tete); } },
  dame: { cils: 1, faire({ g, tete, mesh, tissu, lisse }) { // robe corolle, collier de perles, chapeau fleuri
    mesh(unir([F(pan(-PI, PI, .3, -1.35, .08, .42, .05), '#3fb8b0', [0, 0, 0], { fn: (q, x, y) => { if (y < -1.2) q.set('#fff6e2'); else if (Math.sin(Math.atan2(x, .6) * 9) > .8) q.set('#66d2c6'); } }), F(pan(-PI, PI, -.3, -.46, .12), '#ff8f6a'), ...noeud('#ff8f6a', .1, -.38, 1.02, .8)]), tissu, g); mesh(unir(perles(.44, .8, 15, '#fff8ef')), lisse, g);
    mesh(unir([F(nappe((u, v) => { const a = u * 2 * PI, r = v * 1.32; return [Math.cos(a) * r, .1 * Math.sin(a * 2 + .5) * v * v - .12 * v * v, Math.sin(a) * r]; }, 44, 6), '#fff0cf'), F(tour([[.66, 0], [.64, .3], [.5, .48], [0, .52]], 34), '#fff0cf'), F(tour([[.7, .02], [.7, .17], [.66, .18]], 34), '#ff8f6a'), ...[0, 1, 2].flatMap(i => [...Array.from({ length: 5 }, (_, k) => F(boule(.1, 10), ['#ff7fa4', '#ffffff', '#ffb95c'][i], [.42 - i * .26 + Math.cos(k * 1.257) * .1, .16 + Math.sin(k * 1.257) * .1, .62 + (i === 1 ? .08 : 0)], { s: [1, 1, .5] })), F(boule(.07, 10), '#ffd84a', [.42 - i * .26, .16, .69 + (i === 1 ? .08 : 0)])])].map(q => q.translate(0, .78, -.05).rotateZ(.1))), tissu, tete); } },
  centenaire: { cils: 1, manche: '#8f6fd8', faire({ g, tete, mesh, tissu, lisse }) { // châle, chignon blanc, double rang de perles
    mesh(unir([F(pan(-PI, PI, .4, -1.5, .08, .16, .015), '#8f6fd8'), F(pan(-2.2, 2.2, .6, -.42, .16, .1, .02), '#ffe3c2', [0, 0, 0], { fn: (q, x, y) => { if (Math.sin(y * 22) > .5) q.set('#ffc48f'); } })]), tissu, g); mesh(unir([...perles(.4, .86, 15, '#fff8ef'), ...perles(.24, .94, 15, '#fff8ef', .06), ...lunettes('#ffc23c')]), lisse, g); mesh(unir([F(boule(.5, 24), '#fbf7ff', [0, 1.12, -.12], { s: [1, .8, 1] }), F(boule(.3, 20), '#ffffff', [0, 1.55, -.14]), ...[-1, 0, 1].map(k => F(boule(.36, 18), '#f4eeff', [k * .5, .84, .22], { s: [1, .6, .8] })), ...noeud('#ff7fa4', .42, 1.2, .3, .8)]), tissu, tete); } },
  fillette: { cils: 1, faire({ g, tete, mesh, tissu }) { mesh(unir([F(pan(-PI, PI, .36, -1.3, .08, .4, .05), '#ffd14f', [0, 0, 0], { fn: (q, x, y) => { if (y < -1.12) q.set('#ffffff'); } }), F(tour([[.5, 0], [.7, .02], [.74, .1], [.6, .16]], 30), '#ffffff', [0, .34, 0], { s: [1, 1, .9] })]), tissu, g); mesh(unir(noeud('#ff5f86', 0, 1.02, .18, 1.9)), tissu, tete); } },
  cuisinier: { faire({ g, tete, mesh, tissu }) { mesh(unir([F(pan(-1.5, 1.5, .1, -1.4, .1, .06, .012), '#ffffff', [0, 0, 0], { fn: (q, x, y) => { if (Math.sin(x * 16) > .3) q.set('#ff8f7a'); if (y < -1.28) q.set('#ffffff'); } }), F(pan(-PI, PI, -.42, -.54, .12), '#ff6a5c')]), tissu, g); mesh(unir([F(tour([[.6, 0], [.62, .36], [.6, .4]], 34), '#ffffff'), ...Array.from({ length: 7 }, (_, i) => F(boule(.36, 18), '#ffffff', [Math.cos(i * .9) * .42, .58, Math.sin(i * .9) * .42])), F(boule(.5, 18), '#ffffff', [0, .72, 0])].map(q => q.translate(.12, .86, -.05).rotateZ(-.12))), tissu, tete); } },
  danseuse: { cils: 1, faire({ g, tete, mesh, tissu, lisse }) { const vo = (r, y, c, p) => F(nappe((u, v) => { const a = u * 2 * PI, q = .9 + v * r; return [Math.cos(a) * q, y - .1 * v * v + .1 * Math.sin(a * p) * v, Math.sin(a) * q * .9]; }, 90, 5), c); mesh(unir([F(pan(-PI, PI, .3, -.95, .06), '#ff8fb8'), vo(1.25, -.72, '#ffffff', 15), vo(1.1, -.84, '#ffc3dc', 13), vo(.9, -.96, '#ff9fc6', 11), ...noeud('#ffd84a', 0, .2, .86, .8)]), tissu, g); mesh(unir([F(boule(.3, 20), '#8f5fb0', [0, 1.16, -.1]), F(tore(.3, .08, 24, 8), '#ff8fb8', [0, 1.0, -.1], { r: [PI / 2, 0, 0] })]), lisse, tete); } },
  demenageur: { faire({ g, tete, mesh, tissu }) { mesh(unir([F(pan(-PI, PI, -.2, -1.5, .08), '#4f7fd8'), ...[-1, 1].map(s => F(tube([[s * .42, -.2, .98], [s * .5, .3, .84], [s * .52, .62, .3]], .09, 10, 8), '#4f7fd8'))]), tissu, g); mesh(unir([F(tour([[.86, 0], [.84, .3], [.6, .55], [0, .62]], 34), '#4f7fd8'), F(boule(.6, 20), '#3b64b8', [0, .04, .72], { s: [1, .16, .8] })].map(q => q.translate(0, .66, -.02))), tissu, tete); } },
};
let _v; const vernis = () => _v ||= greffe(new THREE.MeshPhysicalMaterial({ vertexColors: true, side: 2, roughness: .2, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1 }), { sortie: LISERE });
export const POMPIERS = ['dalmatien', 'ours', 'renard', 'panda', 'raton', 'koala', 'lapin'];
// tenue : nom d'un habit de TENUES ; robe : autre couleur de pelage ; petit : moins de couches de poil, pour les petits et les lointains
export function creerBete(nom, { leger = false, tenue = '', robe = null, petit = false } = {}) {
  const e = { ...ESPECES[nom], ...robe }, g = new THREE.Group(), tete = new THREE.Group(), lisse = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .18, clearcoat: .6 });
  const mesh = (geo, mat, par) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = par === g; par.add(m); return m; };
  const NC = petit ? leger ? 5 : 7 : leger ? 8 : 11, four = pelage(NC, POIL[nom] || .115), I4 = new THREE.Matrix4(), touffu = (geo, par) => { geo = sain(mergeVertices(geo, 1e-3)); const m = new THREE.InstancedMesh(geo, four, NC); for (let i = 0; i < NC; i++) m.setMatrixAt(i, I4); m.castShadow = false; m.receiveShadow = par === g; m.frustumCulled = false; par.add(m); const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); o.castShadow = true; par.add(o); return m; };
  const S = [1.06, .94, .92], tet = [F(joufflue(petit ? 30 : leger ? 40 : 52), e.c, [0, 0, 0], { s: S, fn: e.fn && ((q, x, y, z) => e.fn(q, x, y, z)) })], corps = e.corps || e.c, co = e.co || e.c;
  // oreilles
  const paire = f => [-1, 1].flatMap(f);
  if (e.o === 'ronde' || e.o === 'grande') { const r = e.o === 'grande' ? .5 : .32, d = e.o === 'grande' ? .98 : .74, h = e.o === 'grande' ? .42 : .74; tet.push(...paire(s => [F(boule(r, 26), co, [s * d, h, -.08], { s: [1, 1, .5] }), F(boule(r * .66, 22), e.oi, [s * d, h - .01, .06], { s: [1, 1, .45] })])); }
  if (e.o === 'pointe') tet.push(...paire(s => [F(new THREE.ConeGeometry(.35, .68, 24, 6), co, [s * .6, .92, -.05], { r: [0, 0, -s * .3], s: [1, 1, .55] }), F(new THREE.ConeGeometry(.22, .48, 20, 4), e.oi, [s * .59, .87, .08], { r: [.05, 0, -s * .3], s: [1, 1, .5] })]));
  if (e.o === 'longue') tet.push(...paire(s => [F(boule(.24, 26), co, [s * .4, 1.36, -.1], { r: [0, 0, -s * .16], s: [1, 2.8, .55] }), F(boule(.14, 20), e.oi, [s * .4, 1.36, .02], { r: [0, 0, -s * .16], s: [1, 3.4, .4] })]));
  if (e.o === 'pliee') tet.push(...paire(s => [F(new THREE.ConeGeometry(.36, .66, 22, 6), '#ff96a8', [s * .66, .84, .12], { r: [.5, 0, -s * .55], s: [1, 1, .4] })]));
  if (e.o === 'mini') tet.push(...paire(s => [F(boule(.2, 18), e.c, [s * .62, .8, -.05], { s: [1, 1.1, .6] }), F(boule(.12, 14), e.oi, [s * .62, .81, .05], { s: [1, 1.1, .5] })]));
  if (e.o === 'tombe') tet.push(...paire(s => [F(boule(.3, 24), co, [s * 1.02, .12, -.02], { r: [0, 0, s * .22], s: [.55, 1.75, .8] })]));
  if (e.crin) for (let i = 0; i < 17; i++) { const a = i / 17 * 2 * PI; tet.push(F(boule(.36, 16), e.crin, [Math.cos(a) * 1.03, Math.sin(a) * .98, -.26 + .08 * (i % 2)], { s: [1, 1, .8], fn: (q, x, y) => q.offsetHSL(0, 0, (i % 2) * .05) })); }
  // museau
  if (e.n === 'hippo') tet.push(F(boule(.62, 30), e.m, [0, -.34, .62], { s: [1.22, .8, .78] })); else if (e.n === 'naseaux') tet.push(F(boule(.52, 30), e.m, [0, -.3, .66], { s: [1.15, .72, .85] }));
  else if (e.n !== 'bec' && e.n !== 'groin') tet.push(F(boule(.4, 28), e.m, [0, -.24, .72], { s: [1.12, .74, .7] }));
  touffu(unir(tet), tete);
  // truffe, moustaches
  const lis = [];
  if (e.n === 'groin') lis.push(F(boule(.34, 30), '#ff8ba2', [0, -.17, .93], { s: [1.12, .84, .5], fn: (q, x, y, z) => q.offsetHSL(0, 0, z > .28 ? .05 : 0) }), ...[-1, 1].map(s => F(boule(.075, 14), '#a8405c', [s * .125, -.15, 1.09], { s: [.75, 1.1, .4] })));
  else if (e.n === 'bec') lis.push(F(new THREE.ConeGeometry(.26, .5, 24, 6), '#ffb23d', [0, -.12, 1.0], { r: [PI / 2, 0, 0], s: [1.15, 1, .55] }));
  else if (e.n === 'gros') lis.push(F(boule(.2, 24), '#3a3648', [0, -.05, .97], { s: [.85, 1.25, .6] }));
  else lis.push(F(boule(.12, 20), e.n[0] === '#' ? e.n : '#6d4a80', [0, -.07, 1.0], { s: [1.15, .75, .7] }));
  if (e.n === 'hippo' || e.n === 'naseaux') { lis.pop(); lis.push(...[-1, 1].map(s => F(boule(.075, 14), '#6d4a80', [s * .22, e.n === 'hippo' ? -.08 : -.06, e.n === 'hippo' ? 1.02 : 1.04], { s: [1, 1.25, .5] }))); }
  if (e.o === 'corne') { lis.push(...paire(s => [F(new THREE.ConeGeometry(.13, .5, 16), '#ffe2a8', [s * .42, 1.05, -.05], { r: [-.2, 0, -s * .25] })])); for (let i = 0; i < 5; i++) lis.push(F(new THREE.ConeGeometry(.16, .34, 4), '#ff9a5c', [0, 1.02 - i * .3 - i * i * .02, -.22 - i * .2], { r: [-.35 - i * .4, PI / 4, 0] })); }
  if (e.moust) for (const s of [-1, 1]) for (const k of [-1, 0, 1]) lis.push(F(tube([[s * .36, -.22 + k * .06, .9], [s * .68, -.2 + k * .12, .9], [s * .98, -.24 + k * .2, .76]], .011, 8, 5), '#fffaf0'));
  if (e.dents) lis.push(...[-1, 1].map(s => F(boule(.07, 12), '#fff', [s * .06, -.4, .98], { s: [.8, 1.1, .4] })));
  mesh(unir(lis), lisse, tete);
  // joues roses
  const joue = new THREE.MeshBasicMaterial({ color: '#ff5f86', transparent: true, opacity: .34, depthWrite: false, map: rond() });
  for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(.46, .36), joue); q.position.set(s * .66, -.2, .75); q.lookAt(s * 1.6, -.35, 2.1); tete.add(q); }
  // yeux ouverts ou plissés de plaisir, sourcils, bouche
  const yeux = new THREE.Group(), joie = new THREE.Group(), sour = new THREE.Group(), noir = new THREE.MeshPhysicalMaterial({ color: '#1d1220', roughness: .08, clearcoat: 1 }), blanc = new THREE.MeshBasicMaterial({ color: '#fff' }), sombre = e.fn && (nom === 'panda' || nom === 'raton');
  const X = nom === 'pingouin' ? .32 : .41, Y = .06, Z = .87; const iris = new THREE.MeshBasicMaterial({ color: C(IRIS[nom] || '#8a4a2a'), transparent: true, opacity: .85, map: rond() }); tete.add(yeux, joie, sour);
  for (const s of [-1, 1]) {
    const o = new THREE.Group(); o.position.set(s * X, Y, Z); o.rotation.y = s * .3; yeux.add(o); const b = mesh(boule(.175, 28), noir, o); b.scale.set(1, 1.16, .55); { const ir = new THREE.Mesh(new THREE.CircleGeometry(.115, 24), iris); ir.position.set(0, -.075, .093); ir.rotation.x = .2; ir.scale.y = .8; o.add(ir); } if (sombre) { const h = new THREE.Mesh(boule(.195, 26), blanc); h.scale.set(1, 1.15, .42); h.position.z = -.012; o.add(h); }
    for (const [x, y, r] of [[-.052, .078, .058], [.06, -.06, .028], [.055, .06, .018]]) { const w = new THREE.Mesh(boule(r, 12), blanc); w.scale.z = .5; w.position.set(x, y, .088); o.add(w); }
    const a = new THREE.Mesh(new THREE.TorusGeometry(.145, .036, 8, 24, PI), sombre ? blanc : noir); a.position.set(s * X, Y - .03, Z + .07); a.rotation.y = s * .3; joie.add(a);
    const c = new THREE.Mesh(new THREE.CapsuleGeometry(.032, .2, 4, 8), sombre ? blanc : new THREE.MeshStandardMaterial({ color: '#3a1f28' })); c.position.set(s * X, Y + .31, Z + .05); c.userData.s = s; sour.add(c);
    if (TENUES[tenue]?.cils) for (const k of [0, 1, 2]) { const l = new THREE.Mesh(tube([[0, 0, 0], [s * .06, .035, .01], [s * .1, .095, 0]], .017, 5, 5), noir); l.position.set(s * (.12 + k * .012), .12 - k * .075, .05); l.rotation.z = -s * k * .5; o.add(l); }
  }
  const bouche = new THREE.Group(); bouche.position.set(0, e.n === 'groin' ? -.5 : e.n === 'bec' ? -.36 : -.42, e.n === 'hippo' ? 1.06 : e.n === 'naseaux' ? 1.04 : .9); const bo = new THREE.Mesh(boule(.2, 22), new THREE.MeshStandardMaterial({ color: '#6e1526', roughness: .5 })); bo.scale.set(1.15, 1, .42); const la = new THREE.Mesh(boule(.12, 16), new THREE.MeshStandardMaterial({ color: '#ff6f86', roughness: .35 })); la.position.set(0, -.09, .045); la.scale.set(1.1, .7, .4); bouche.add(bo, la); bouche.rotation.x = .28; tete.add(bouche);
  const sculptee = teteSculptee(tete, robe?.tete || (nom === 'chat' ? 'minou' : nom), { leger: leger || petit }); // avec le moteur Rust, la tête de Paf ; le reste ne change pas
  // corps
  const buste = touffu(unir([F(tour([[0, -1.78], [.55, -1.74], [.9, -1.42], [1, -.85], [.88, -.1], [.62, .3], [0, .5]], 40), corps, [0, 0, 0], { s: [1, 1, .82] }), F(boule(.72, 30), nom === 'panda' || nom === 'pingouin' ? '#ffffff' : e.m, [0, -.72, .34], { s: [.95, 1.15, .72] })]), g); buste.position.y = .2; buste.parent.children.at(-1).position.y = .2;
  // bras et pieds ; les bras tournent autour de l'épaule : 0 levés, 1 le long du corps, 2 tendus devant
  const bras = [], pieds = [], queue = new THREE.Group(), T = TENUES[tenue] || {};
  for (const s of [-1, 1]) {
    const b = new THREE.Group(), main = nom === 'renard' ? '#4a2430' : corps; b.position.set(s * .8, .1, 0); b.s = s; const ge = F(tube([[0, 0, 0], [s * .4, .5, 0], [s * .46, 1.2, 0], [s * .34, 1.9, 0]], .2, 14, 12), corps), gm = F(boule(.27, 18), main, [s * .32, 1.98, 0], { s: [1.1, .85, 1.1] });
    if (T.manche) { touffu(gm, b); mesh(unir([F(tube([[0, -.06, 0], [s * .4, .5, 0], [s * .46, 1.2, 0], [s * .37, 1.72, 0]], .255, 16, 14), T.manche), ...(T.bandes ? [[.52, 1.16], [.4, 1.62]].map(([x, y]) => F(tore(.262, .045, 26, 8), T.bandes, [s * (x - .05), y, 0], { r: [PI / 2, 0, 0], s: [1, 1, 2.2] })) : [])]), tissu(), b); } else touffu(unir([ge, gm]), b); g.add(b); bras.push(b);
    const p = new THREE.Group(), cp = nom === 'pingouin' ? '#ffb23d' : nom === 'renard' ? '#4a2430' : nom === 'panda' ? '#2d2838' : e.c; p.position.set(s * .44, -1.72, .1);
    if (T.bottes) mesh(unir([F(boule(.38, 22), T.bottes, [0, 0, .16], { s: [1, .62, 1.35] }), F(rouleau(.33, .33, .42, 22), T.bottes, [0, .22, -.02]), F(tore(.34, .05, 24, 8), '#ffd84a', [0, .42, -.02], { r: [PI / 2, 0, 0] }), F(rouleau(.37, .35, .1, 26), '#3a2f3a', [0, -.2, .16], { s: [1, 1, 1.35] })]), lisse, p); else touffu(F(boule(.36, 22), cp, [0, 0, .14], { s: [1, .55, 1.3] }), p); g.add(p); pieds.push(p);
  }
  const Q = { renard: [[[0, 0, 0], [0, -.1, -.6], [.15, .35, -1.2], [.1, 1.0, -1.35]], .34], raton: [[[0, 0, 0], [0, -.15, -.6], [.2, .2, -1.15], [.15, .85, -1.3]], .29], chat: [[[0, 0, 0], [.2, -.25, -.45], [.75, .1, -.65], [.95, .95, -.6]], .16], dalmatien: [[[0, 0, 0], [.1, 0, -.4], [.4, .5, -.7], [.5, 1.05, -.7]], .13], souris: [[[0, 0, 0], [.2, -.3, -.5], [.8, -.2, -.8], [1.2, .4, -.7]], .06], dragon: [[[0, 0, 0], [.3, -.35, -.6], [1.1, -.5, -.8], [1.8, -.1, -.6]], .3] }[nom];
  queue.position.set(0, -1.15, -.72); if (Q) touffu(unir([F(tube(Q[0], Q[1], 22, 14), nom === 'souris' ? '#ffb3c2' : e.c, [0, 0, 0], { fn: (q, x, y, z) => { if (nom === 'renard' && y > .62) q.set('#fff3e4'); if (nom === 'raton' && Math.sin(y * 9 - z * 4) > .2) q.set('#3a3850'); if (nom === 'chat' && e.fn && bande(y - z, 13)) q.set(e.raye || '#d9661a'); } }), F(boule(Q[1] * 1.04, 16), nom === 'renard' ? '#fff3e4' : nom === 'raton' ? '#3a3850' : nom === 'dalmatien' ? '#2f2a35' : nom === 'dragon' ? '#ff9a5c' : e.c, Q[0].at(-1))]), queue); else touffu(F(boule(.24, 16), nom === 'panda' ? '#ffffff' : e.c, [0, -.1, -.22]), queue); g.add(queue);
  T.faire?.({ g, tete, mesh, touffu, lisse, tissu: tissu(), e, nom });
  tete.position.y = 1.32; g.add(tete);
  const POSE = [[0, 0], [-2.35, 0], [-1.0, 1.35], [-.75, 0]]; // bras levés, baissés, tendus devant, grands ouverts
  const b = { nom, g, tete, bras2: 1, teinte: C(e.c), bras, pieds, queue, hum: 'attend', mach: 0, saut: 0, bond: 0, t: rnd(0, 9), clin: 2, regard: V(0, 1.9, 1), voix: e.voix, haut: e.o === 'longue' ? 1.0 : e.o === 'grande' ? .8 : .86,
    tick(dt) {
      b.t += dt; b.saut = Math.max(0, b.saut - dt * 1.4); b.bond = Math.abs(Math.sin(b.saut * PI * 3)) * .28 * Math.min(1, b.saut * 2);
      const imp = b.hum === 'presse', fa = b.hum === 'fache' || imp, con = b.hum === 'content' || (b.mach > 0 && b.hum !== 'beurk');
      b.mach = Math.max(0, b.mach - dt); const m = b.mach > 0 ? .5 + .5 * Math.sin(b.t * 22) : 0;
      const but = b.mach > 0 ? .25 + m * .75 : b.hum === 'content' ? .95 : b.hum === 'beurk' ? .5 : b.hum === 'surpris' ? 1.15 : fa ? .2 : .32 + .06 * Math.sin(b.t * 2); b.bo = vers(b.bo ?? .3, but, 18, dt); bouche.scale.set(b.hum === 'surpris' ? .7 : 1, Math.max(.12, b.bo), 1);
      b.clin -= dt; if (b.clin < -.13) b.clin = rnd(1.6, 4.5); yeux.visible = !con; joie.visible = con; const fe = b.hum === 'beurk' ? .22 : b.clin < 0 ? .12 : b.hum === 'surpris' ? 1.25 : 1; yeux.children.forEach(o => { o.scale.y = vers(o.scale.y, fe, 26, dt); });
      sour.visible = fa || b.hum === 'surpris' || b.hum === 'beurk'; sour.children.forEach(c => { c.rotation.z = PI / 2 + c.userData.s * (fa ? .45 : -.3); c.position.y = Y + (b.hum === 'surpris' ? .4 : .29); });
      const rx = borne((1.9 - b.regard.y) * .22, -.45, .42), ry = borne(b.regard.x * .16, -.5, .5); tete.rotation.x = vers(tete.rotation.x, rx + (b.mach > 0 ? m * .1 : 0) + (b.hum === 'beurk' ? -.15 : 0), 7, dt); tete.rotation.y = vers(tete.rotation.y, b.hum === 'beurk' ? .4 * Math.sin(b.t * 9) : ry, 9, dt); tete.rotation.z = Math.sin(b.t * 1.7) * .05 + (b.hum === 'content' ? Math.sin(b.t * 9) * .1 : 0);
      tete.position.y = 1.32 + Math.sin(b.t * 2.2) * .02; sculptee?.anime(dt, { humeur: con ? 'joie' : HUMEURS[b.hum], saut: b.saut > 0 ? .4 : 0 });
      const P = POSE[b.bras2]; bras.forEach(q => { const z = q.s * P[0] + (b.hum === 'content' && b.bras2 === 0 ? Math.sin(b.t * 11) * .22 : 0); q.rotation.z = vers(q.rotation.z, z, 10, dt); q.rotation.x = vers(q.rotation.x, P[1] + Math.sin(b.t * 2.2 + q.s) * .03, 10, dt); }); queue.rotation.y = Math.sin(b.t * (b.hum === 'content' ? 9 : 2.4)) * .35;
    } };
  b.nm = { g, tete, yeux, joie, sour, bouche, bras, pieds, queue, oy: yeux.children, sr: sour.children }; // pour le relevé
  b.jeter = () => { sculptee?.libere(); g.removeFromParent(); g.traverse(o => { o.geometry?.dispose(); }); };
  return b;
}
export const IRIS = { dalmatien: '#7a5230', souris: '#8a5a6a', hippo: '#7a4fa0', dragon: '#e0702a', chat: '#58a83a', lapin: '#c0506a', renard: '#d07a1e', raton: '#5a86d8', koala: '#8a5a3a', lion: '#c07a1a', pingouin: '#4a7ad0' };
let _r; const rond = () => _r ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), s = k.createRadialGradient(32, 32, 0, 32, 32, 32); s.addColorStop(0, '#fff'); s.addColorStop(.5, '#ffffffb0'); s.addColorStop(1, '#fff0'); k.fillStyle = s; k.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
