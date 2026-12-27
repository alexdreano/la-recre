// Les animaux : clients attablés (en buste, serviette au cou) et serveurs (debout, nœud papillon et tablier), sur le même modèle.
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { THREE, PI, P3 as V, C, F, BRUIT, toile, unir, boule, tour, tube, pave, rnd, vers, nappe, borne } from './formes.js';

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
  koala: { c: '#a9b4cb', m: '#d9e0ee', o: 'grande', oi: '#f3d9e4', n: 'gros', voix: 300 },
};

// Le poil : la même forme redessinée en couches de plus en plus hautes, où il ne reste que des brins.
const pelage = (n, long) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); m.onBeforeCompile = s => { s.uniforms.uL = { value: long };
  s.vertexShader = 'uniform float uL; varying vec3 vR; varying float vH,vN;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vH=float(gl_InstanceID)/${(n - 1).toFixed(1)}; vR=position; float nu=smoothstep(.24,.72,length((position-vec3(0.,-.2,.98))*vec3(.72,1.,.72))); vN=nu;
    vec3 pe=vec3(sin(position.y*7.+position.z*3.),-1.5+.5*sin(position.x*6.),.7*sin(position.x*5.+position.y*4.)); transformed+=normalize(normal+pe*.42*vH)*uL*(.06+.94*nu)*vH;`);
  s.fragmentShader = 'varying vec3 vR; varying float vH,vN;\nfloat h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    vec3 q=vR*34.,i=floor(q),f=fract(q)-.5; float a=h3(i); f-=vec3(a,h3(i+7.),h3(i+13.))*.5-.25; float t=1.-vH/(.45+.55*a); float br=.56*sqrt(max(0.,t))-length(f); if(vH>.01){ diffuseColor.a=clamp(br/max(fwidth(br),.02)+.5,0.,1.); if(diffuseColor.a<.1)discard; }
    diffuseColor.rgb*=mix(1.06,mix(.60,1.12,vH)*(.9+.2*a),.25+.75*vN);`); }; m.customProgramCacheKey = () => 'poil' + n; return m; };
const POIL = { cochon: .035, pingouin: .05, lapin: .13, ours: .13, lion: .10, koala: .14 };
const serviette = {}, FOULARD = { chat: '#3f9fd0', ours: '#ff6f5c', lapin: '#ff7fa8', cochon: '#38b09c', panda: '#ff6a5a', renard: '#2f9c9a', pingouin: '#ff8a4a', raton: '#ffb12f', lion: '#5a7fe0', koala: '#ff7f9c' };
// une boule plus joufflue vers le bas
const joufflue = n => { const g = boule(1, n), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), k = 1 + .10 * Math.exp(-(((y + .38) / .42) ** 2)) - .05 * Math.max(0, y); a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * (1 + (k - 1) * .4)); } g.computeVertexNormals(); return g; };

export const SERVEURS = ['pingouin', 'raton', 'renard', 'chat', 'panda', 'koala'], CLIENTS = Object.keys(ESPECES);
export function creerBete(nom, leger, serveur = false) {
  const e = ESPECES[nom], g = new THREE.Group(), tete = new THREE.Group(), lisse = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .18, clearcoat: .6 });
  const mesh = (geo, mat, par) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = par === g; par.add(m); return m; };
  const NC = leger ? 8 : 11, four = pelage(NC, POIL[nom] || .115), I4 = new THREE.Matrix4(), touffu = (geo, par) => { geo = mergeVertices(geo, 1e-3); const m = new THREE.InstancedMesh(geo, four, NC); for (let i = 0; i < NC; i++) m.setMatrixAt(i, I4); m.castShadow = false; m.receiveShadow = par === g; m.frustumCulled = false; par.add(m); const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); o.castShadow = true; par.add(o); return m; };
  const S = [1.06, .94, .92], tet = [F(joufflue(leger ? 40 : 52), e.c, [0, 0, 0], { s: S, fn: e.fn && ((q, x, y, z) => e.fn(q, x, y, z)) })], corps = e.corps || e.c, co = e.co || e.c;
  // oreilles
  const paire = f => [-1, 1].flatMap(f);
  if (e.o === 'ronde' || e.o === 'grande') { const r = e.o === 'grande' ? .5 : .32, d = e.o === 'grande' ? .98 : .74, h = e.o === 'grande' ? .42 : .74; tet.push(...paire(s => [F(boule(r, 26), co, [s * d, h, -.08], { s: [1, 1, .5] }), F(boule(r * .66, 22), e.oi, [s * d, h - .01, .06], { s: [1, 1, .45] })])); }
  if (e.o === 'pointe') tet.push(...paire(s => [F(new THREE.ConeGeometry(.35, .68, 24, 6), co, [s * .6, .92, -.05], { r: [0, 0, -s * .3], s: [1, 1, .55] }), F(new THREE.ConeGeometry(.22, .48, 20, 4), e.oi, [s * .59, .87, .08], { r: [.05, 0, -s * .3], s: [1, 1, .5] })]));
  if (e.o === 'longue') tet.push(...paire(s => [F(boule(.24, 26), co, [s * .4, 1.36, -.1], { r: [0, 0, -s * .16], s: [1, 2.8, .55] }), F(boule(.14, 20), e.oi, [s * .4, 1.36, .02], { r: [0, 0, -s * .16], s: [1, 3.4, .4] })]));
  if (e.o === 'pliee') tet.push(...paire(s => [F(new THREE.ConeGeometry(.36, .66, 22, 6), '#ff96a8', [s * .66, .84, .12], { r: [.5, 0, -s * .55], s: [1, 1, .4] })]));
  if (e.crin) for (let i = 0; i < 17; i++) { const a = i / 17 * 2 * PI; tet.push(F(boule(.36, 16), e.crin, [Math.cos(a) * 1.03, Math.sin(a) * .98, -.26 + .08 * (i % 2)], { s: [1, 1, .8], fn: (q, x, y) => q.offsetHSL(0, 0, (i % 2) * .05) })); }
  // museau
  if (e.n !== 'bec' && e.n !== 'groin') tet.push(F(boule(.4, 28), e.m, [0, -.24, .72], { s: [1.12, .74, .7] }));
  touffu(unir(tet), tete);
  // truffe, moustaches
  const lis = [];
  if (e.n === 'groin') lis.push(F(boule(.34, 30), '#ff8ba2', [0, -.17, .93], { s: [1.12, .84, .5], fn: (q, x, y, z) => q.offsetHSL(0, 0, z > .28 ? .05 : 0) }), ...[-1, 1].map(s => F(boule(.075, 14), '#a8405c', [s * .125, -.15, 1.09], { s: [.75, 1.1, .4] })));
  else if (e.n === 'bec') lis.push(F(new THREE.ConeGeometry(.26, .5, 24, 6), '#ffb23d', [0, -.12, 1.0], { r: [PI / 2, 0, 0], s: [1.15, 1, .55] }));
  else if (e.n === 'gros') lis.push(F(boule(.2, 24), '#3a3648', [0, -.05, .97], { s: [.85, 1.25, .6] }));
  else lis.push(F(boule(.12, 20), e.n, [0, -.07, 1.0], { s: [1.15, .75, .7] }));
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
  }
  const bouche = new THREE.Group(); bouche.position.set(0, e.n === 'groin' ? -.5 : e.n === 'bec' ? -.36 : -.42, e.n === 'groin' ? .9 : .9); const bo = new THREE.Mesh(boule(.2, 22), new THREE.MeshStandardMaterial({ color: '#6e1526', roughness: .5 })); bo.scale.set(1.15, 1, .42); const la = new THREE.Mesh(boule(.12, 16), new THREE.MeshStandardMaterial({ color: '#ff6f86', roughness: .35 })); la.position.set(0, -.09, .045); la.scale.set(1.1, .7, .4); bouche.add(bo, la); bouche.rotation.x = .28; tete.add(bouche);
  // corps et pattes posées sur le comptoir
  const buste = touffu(unir([F(tour(serveur ? [[0, -1.78], [.55, -1.74], [.9, -1.42], [1, -.85], [.88, -.1], [.62, .3], [0, .5]] : [[.0, -1.6], [1.02, -1.6], [1.0, -.7], [.86, -.1], [.62, .3], [0, .5]], 40), corps, [0, 0, 0], { s: [1, 1, .82] }), F(boule(.72, 30), nom === 'panda' || nom === 'pingouin' ? '#ffffff' : e.m, [0, -.72, .34], { s: [.95, 1.15, .72] })]), g); buste.position.y = .2; buste.parent.children.at(-1).position.y = .2;
  // la serviette du gourmand, nouée au cou
  if (!serveur) { const w = .98, sg = nappe((u, v) => { const a = (u - .5) * 2 * 1.32, l = 1 - .42 * Math.abs(u - .5) * 2, y = .34 - v * .8 * l, r = .60 + .36 * Math.sin(Math.min(1, v * l * 1.25) * PI / 2) + .02 * Math.sin(a * 7) * v; return [Math.sin(a) * r * w, y + .06 * Math.abs(a), Math.cos(a) * r * (.84 + .16 * v) + .12]; }, 34, 14), uv = []; for (let i = 0; i <= 34; i++) for (let j = 0; j <= 14; j++) uv.push(i / 34 * 9, j / 14 * 4.5); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const m = mesh(sg, serviette[nom] ||= new THREE.MeshStandardMaterial({ side: 2, roughness: .85, map: vichy(FOULARD[nom]) }), g); m.position.y = .14; }
  const pattes = serveur ? [] : [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .78, .1, .2); touffu(unir([F(tube([[0, .15, 0], [s * .1, .1, .4], [s * .02, .02, .8]], .21, 14, 14), corps), F(boule(.25, 22), nom === 'pingouin' ? corps : nom === 'renard' ? '#4a2430' : corps, [s * .02, .03, .86], { s: [1.05, .72, 1.1] })]), p); g.add(p); return p; });
  // la tenue du serveur : on le voit surtout de dos, le nœud du tablier et la queue comptent autant que la figure
  const bras = [], pieds = [], queue = new THREE.Group();
  if (serveur) {
    const tissu = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: 2 }), rouge = '#e2405a', lin = '#fff6ea', ruban = (x, y, z, s, c, ry = 0) => [-1, 1].map(k => F(boule(.2, 16), c, [x + k * .2 * s, y, z], { r: [0, ry, k * .25], s: [1.05 * s, .62 * s, .42 * s] })).concat(F(boule(.09 * s, 12), c, [x, y, z + (z > 0 ? .04 : -.04)]));
    const pan = (a0, a1, y0, y1, dr) => nappe((u, v) => { const a = a0 + (a1 - a0) * u, y = y0 + (y1 - y0) * v, r = (y > -.85 ? .88 + .16 * (-.1 - y) : 1 - .24 * (-.85 - y)) + dr + .018 * Math.sin(a * 11) * v; return [Math.sin(a) * r, y + .2, Math.cos(a) * r * .84]; }, 30, 8);
    mesh(unir([F(pan(-1.25, 1.25, -.6, -1.5, .07), lin, [0, 0, 0], { fn: (q, x, y) => { if (y < -1.2) q.set(rouge); } }), F(pan(-PI, PI, -.55, -.70, .085), rouge), ...ruban(0, -.42, -1.06, 1.5, rouge), ...[-1, 1].map(k => F(pave(.17, .62, .05, .02), rouge, [k * .15, -.78, -1.06], { r: [.12, 0, k * .22] })), ...ruban(0, .44, .72, 1.25, rouge)]), tissu, g);
    for (const s of [-1, 1]) {
      const b = new THREE.Group(); b.position.set(s * .8, .1, 0); touffu(unir([F(tube([[0, 0, 0], [s * .46, .5, 0], [s * .5, 1.5, 0], [s * .3, 2.45, 0]], .19, 16, 12), corps), F(boule(.27, 18), nom === 'renard' ? '#4a2430' : corps, [s * .28, 2.5, 0], { s: [1.1, .7, 1.1] })]), b); g.add(b); bras.push(b);
      const p = new THREE.Group(); p.position.set(s * .44, -1.72, .1); const c = nom === 'pingouin' ? '#ffb23d' : nom === 'renard' ? '#4a2430' : nom === 'panda' ? '#2d2838' : e.c; if (nom === 'pingouin') mesh(F(boule(.36, 22), c, [0, 0, .16], { s: [1, .42, 1.35] }), lisse, p); else touffu(F(boule(.36, 22), c, [0, 0, .14], { s: [1, .55, 1.3] }), p); g.add(p); pieds.push(p);
    }
    const Q = { renard: [[[0, 0, 0], [0, -.1, -.6], [.15, .35, -1.2], [.1, 1.0, -1.35]], .34], raton: [[[0, 0, 0], [0, -.15, -.6], [.2, .2, -1.15], [.15, .85, -1.3]], .29], chat: [[[0, 0, 0], [0, -.2, -.6], [.35, .3, -1.05], [.1, 1.15, -1.1]], .15] }[nom];
    queue.position.set(0, -1.15, -.72); if (Q) touffu(unir([F(tube(Q[0], Q[1], 22, 14), e.c, [0, 0, 0], { fn: (q, x, y, z) => { if (nom === 'renard' && y > .62) q.set('#fff3e4'); if (nom === 'raton' && Math.sin(y * 9 - z * 4) > .2) q.set('#3a3850'); if (nom === 'chat' && bande(y - z, 13)) q.set('#d9661a'); } }), F(boule(Q[1] * 1.04, 16), nom === 'renard' ? '#fff3e4' : nom === 'raton' ? '#3a3850' : e.c, Q[0].at(-1))]), queue); else touffu(F(boule(.24, 16), nom === 'panda' ? '#ffffff' : e.c, [0, -.1, -.22]), queue); g.add(queue);
  }
  tete.position.y = 1.32; g.add(tete);
  const b = { nom, g, tete, teinte: C(e.c), bras, pieds, queue, hum: 'attend', mach: 0, saut: 0, bond: 0, t: rnd(0, 9), clin: 2, regard: V(0, 1.9, 1), voix: e.voix, haut: e.o === 'longue' ? 1.0 : e.o === 'grande' ? .8 : .86,
    tick(dt) {
      b.t += dt; b.saut = Math.max(0, b.saut - dt * 1.4); b.bond = Math.abs(Math.sin(b.saut * PI * 3)) * .28 * Math.min(1, b.saut * 2);
      const imp = b.hum === 'presse', fa = b.hum === 'fache' || imp, con = b.hum === 'content' || (b.mach > 0 && b.hum !== 'beurk');
      b.mach = Math.max(0, b.mach - dt); const m = b.mach > 0 ? .5 + .5 * Math.sin(b.t * 22) : 0;
      const but = b.mach > 0 ? .25 + m * .75 : b.hum === 'content' ? .95 : b.hum === 'beurk' ? .5 : b.hum === 'surpris' ? 1.15 : fa ? .2 : .32 + .06 * Math.sin(b.t * 2); b.bo = vers(b.bo ?? .3, but, 18, dt); bouche.scale.set(b.hum === 'surpris' ? .7 : 1, Math.max(.12, b.bo), 1);
      b.clin -= dt; if (b.clin < -.13) b.clin = rnd(1.6, 4.5); yeux.visible = !con; joie.visible = con; const fe = b.hum === 'beurk' ? .22 : b.clin < 0 ? .12 : b.hum === 'surpris' ? 1.25 : 1; yeux.children.forEach(o => { o.scale.y = vers(o.scale.y, fe, 26, dt); });
      sour.visible = fa || b.hum === 'surpris' || b.hum === 'beurk'; sour.children.forEach(c => { c.rotation.z = PI / 2 + c.userData.s * (fa ? .45 : -.3); c.position.y = Y + (b.hum === 'surpris' ? .4 : .29); });
      const rx = borne((1.9 - b.regard.y) * .22, -.45, .42), ry = borne(b.regard.x * .16, -.5, .5); tete.rotation.x = vers(tete.rotation.x, rx + (b.mach > 0 ? m * .1 : 0) + (b.hum === 'beurk' ? -.15 : 0), 7, dt); tete.rotation.y = vers(tete.rotation.y, b.hum === 'beurk' ? .4 * Math.sin(b.t * 9) : ry, 9, dt); tete.rotation.z = Math.sin(b.t * 1.7) * .05 + (b.hum === 'content' ? Math.sin(b.t * 9) * .1 : 0);
      tete.position.y = 1.32 + Math.sin(b.t * 2.2) * .02; pattes.forEach((p, i) => { p.rotation.x = imp ? -Math.max(0, Math.sin(b.t * 16 + i * PI)) * .28 : b.hum === 'content' ? -.5 - Math.sin(b.t * 14 + i * PI) * .3 : 0; });
    } };
  b.jeter = () => { g.removeFromParent(); g.traverse(o => { o.geometry?.dispose(); }); };
  return b;
}
const IRIS = { chat: '#58a83a', lapin: '#c0506a', renard: '#d07a1e', raton: '#5a86d8', koala: '#8a5a3a', lion: '#c07a1a', pingouin: '#4a7ad0' };
const vichy = c => { const t = toile(64, 64, k => { k.fillStyle = '#fff8ee'; k.fillRect(0, 0, 64, 64); k.fillStyle = c; k.globalAlpha = .55; k.fillRect(0, 0, 32, 64); k.fillRect(0, 0, 64, 32); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
let _r; const rond = () => _r ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), s = k.createRadialGradient(32, 32, 0, 32, 32, 32); s.addColorStop(0, '#fff'); s.addColorStop(.5, '#ffffffb0'); s.addColorStop(1, '#fff0'); k.fillStyle = s; k.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
