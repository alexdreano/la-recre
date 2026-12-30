// Les musiciens de « Tralala » : six animaux en fourrure derrière le marimba. Leurs maillets connaissent les notes à venir et tombent pile dessus.
import { teteSculptee } from '../../commun/rendu/tetes.js'; import { contourner } from '../../commun/rendu/ecart.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { THREE, PI, V, C, F, unir, boule, tour, tube, rouleau, cone, rnd, vers, borne, doux, halo, laque, mat } from './formes.js';

const bande = (v, f) => Math.sin(v * f) > .35;
// c : pelage, m : museau, o : oreilles, oi : dedans, n : truffe, q : queue, a : ce qui le rend unique, fn : dessin du pelage
export const ESPECES = {
  roux: { c: '#e0662a', m: '#fff4e6', o: 'ronde', oi: '#fff0dc', n: '#33191a', corps: '#6a2c1c', ventre: '#4a1f1a', q: ['#e0662a', '#a83c18'], a: 'noeud', ac: '#1fc4b8', iris: '#a85a22', fn: (q, x, y, z) => { if (z > 0 && ((Math.abs(x) - .4) / .2) ** 2 + ((y - .42) / .13) ** 2 < 1) q.set('#fff4e6'); else if (z > 0 && y < .02 && Math.abs(x) > .58 + y * .3) q.set('#fff4e6'); else if (z > .3 && y < .0 && y > -.55 && Math.abs(Math.abs(x) - .46) < .1) q.set('#a83c18'); } },
  lapin: { c: '#fdf2ee', m: '#ffffff', o: 'longue', oi: '#ffb0c4', n: '#ff86a8', dents: 1, q: ['#ffffff', '#ffffff'], a: 'fleur', ac: '#a878ff', iris: '#b04a78' },
  loutre: { c: '#94603d', m: '#f8e4ca', o: 'petite', oi: '#c98f62', n: '#3a2020', ventre: '#f3d9b8', moust: 1, q: ['#94603d', '#7a4c2e'], a: 'echarpe', ac: '#ff5a5f', iris: '#7a4a26', fn: (q, x, y, z) => { if (z > .1 && y < -.18 + Math.abs(x) * .22) q.set('#f8e4ca'); } },
  koala: { c: '#aab6d2', m: '#dfe6f4', o: 'grande', oi: '#ffd6e2', n: 'gros', ventre: '#eef2fb', a: 'lunettes', ac: '#ffb02e', iris: '#8a5a3a' },
  chat: { c: '#ff9c48', m: '#fff3e0', o: 'pointe', oi: '#ffb7b0', n: '#ff7f8f', moust: 1, ventre: '#fff3e0', q: ['#ff9c48', '#e06c1e'], a: 'chapeau', ac: '#5a48c8', iris: '#58a83a', fn: (q, x, y) => { if (y > .35 && Math.abs(x) < .5 && bande(x, 17)) q.set('#de6a1c'); if (Math.abs(x) > .72 && bande(y, 14)) q.set('#de6a1c'); } },
  ours: { c: '#f3f4ff', m: '#ffffff', o: 'ronde', oi: '#c8d4f6', n: '#2b3050', ventre: '#ffffff', a: 'bonnet', ac: '#ff5f8f', iris: '#4a78d8' },
};

// Le poil : la même forme redessinée en couches de plus en plus hautes, où il ne reste que des brins.
const pelage = (n, long, visage = true) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, depthFunc: THREE.LessDepth, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); m.onBeforeCompile = s => { s.uniforms.uL = { value: long };
  s.vertexShader = 'uniform float uL; varying vec3 vR; varying float vH,vN;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vH=(${(n - 1).toFixed(1)}-float(gl_InstanceID))/${(n - 1).toFixed(1)}; vR=position; float nu=${visage ? 'smoothstep(.24,.72,length((position-vec3(0.,-.2,.98))*vec3(.72,1.,.72)))' : '1.'}; vN=nu;
    vec3 pe=vec3(sin(position.y*7.+position.z*3.),-1.5+.5*sin(position.x*6.),.7*sin(position.x*5.+position.y*4.)); transformed+=normalize(normal+pe*.42*vH)*uL*(.06+.94*nu)*vH;`);
  s.fragmentShader = 'varying vec3 vR; varying float vH,vN;\nfloat h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    vec3 q=vR*32.,i=floor(q),f=fract(q)-.5; float a=h3(i); f-=vec3(a,h3(i+7.),h3(i+13.))*.5-.25; float t=1.-vH/(.45+.55*a); float br=.56*sqrt(max(0.,t))-length(f); if(vH>.01){ diffuseColor.a=clamp(br/max(fwidth(br),.02)+.5,0.,1.); if(diffuseColor.a<.1)discard; }
    diffuseColor.rgb*=mix(1.06,mix(.60,1.12,vH)*(.9+.2*a),.25+.75*vN);`).replace('#include <opaque_fragment>', `float fz=1.-max(dot(normalize(vViewPosition),normal),0.); outgoingLight+=diffuseColor.rgb*fz*fz*.55;\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'tr-poil' + n + visage; return m; };
const joufflue = n => { const g = boule(1, n), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), k = 1 + .10 * Math.exp(-(((y + .38) / .42) ** 2)) - .05 * Math.max(0, y); a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * (1 + (k - 1) * .4)); } g.computeVertexNormals(); return g; };
let _r; const rond = () => _r ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), s = k.createRadialGradient(32, 32, 0, 32, 32, 32); s.addColorStop(0, '#fff'); s.addColorStop(.5, '#ffffffb0'); s.addColorStop(1, '#fff0'); k.fillStyle = s; k.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();

export function creerBete(nom, leger) {
  const e = ESPECES[nom], g = new THREE.Group(), corps = new THREE.Group(), tete = new THREE.Group(), lisse = laque({ roughness: .18 }); g.add(corps); corps.add(tete);
  const mesh = (geo, m, par) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
  const NC = leger ? 8 : 12, four = pelage(NC, nom === 'lapin' || nom === 'ours' ? .13 : .115), ras = pelage(NC, .09, false), I4 = new THREE.Matrix4();
  const touffu = (geo, par, m = four) => { geo = mergeVertices(geo, 1e-3); const o = new THREE.InstancedMesh(geo, m, NC); for (let i = 0; i < NC; i++) o.setMatrixAt(i, I4); o.receiveShadow = true; o.frustumCulled = false; par.add(o); const s = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); s.castShadow = true; par.add(s); return o; };
  const T = [F(joufflue(leger ? 40 : 52), e.c, [0, 0, 0], { s: [1.06, .94, .92], fn: e.fn })], paire = f => [-1, 1].flatMap(f), co = e.c;
  /* ── Oreilles : à part, pour qu'elles bougent ── */
  const oreilles = [-1, 1].map(s => {
    const p = new THREE.Group(), L = []; const [x, y] = { ronde: [.68, .62], grande: [.8, .34], petite: [.76, .56], pointe: [.56, .66], longue: [.36, .74] }[e.o]; p.position.set(s * x, y, -.08);
    if (e.o === 'ronde' || e.o === 'grande' || e.o === 'petite') { const r = { ronde: .33, grande: .52, petite: .2 }[e.o], d = r * .55; L.push(F(boule(r, 26), co, [s * d, d * (e.o === 'grande' ? .4 : .9), 0], { s: [1, 1, .5] }), F(boule(r * .66, 22), e.oi, [s * d, d * (e.o === 'grande' ? .38 : .88), .14 * r / .33], { s: [1, 1, .45] })); }
    else if (e.o === 'pointe') L.push(F(new THREE.ConeGeometry(.35, .72, 24, 6), co, [s * .06, .28, 0], { r: [0, 0, -s * .3], s: [1, 1, .55] }), F(new THREE.ConeGeometry(.22, .5, 20, 4), e.oi, [s * .05, .23, .13], { r: [.05, 0, -s * .3], s: [1, 1, .5] }));
    else L.push(F(boule(.24, 26), co, [s * .06, .62, 0], { r: [0, 0, -s * .14], s: [1, 2.9, .55] }), F(boule(.14, 20), e.oi, [s * .06, .62, .12], { r: [0, 0, -s * .14], s: [1, 3.5, .4] }));
    touffu(unir(L), p, ras); tete.add(p); p.userData = { s, a: 0, v: 0 }; return p;
  });
  T.push(F(boule(.4, 28), e.m, [0, -.24, .72], { s: [1.12, .74, .7] })); touffu(unir(T), tete);
  /* ── Truffe, moustaches, joues, yeux, sourcils, bouche ── */
  const lis = [e.n === 'gros' ? F(boule(.2, 24), '#3a3648', [0, -.05, .97], { s: [.85, 1.25, .6] }) : F(boule(.12, 20), e.n, [0, -.07, 1.0], { s: [1.15, .75, .7] })];
  if (e.moust) for (const s of [-1, 1]) for (const k of [-1, 0, 1]) lis.push(F(tube([[s * .36, -.22 + k * .06, .9], [s * .68, -.2 + k * .12, .9], [s * .98, -.24 + k * .2, .76]], .011, 8, 5), '#fffaf0'));
  if (e.dents) lis.push(...paire(s => F(boule(.07, 12), '#fff', [s * .06, -.4, .98], { s: [.8, 1.1, .4] }))); mesh(unir(lis), lisse, tete);
  const joue = new THREE.MeshBasicMaterial({ color: '#ff5f86', transparent: true, opacity: .4, depthWrite: false, map: rond() }); for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(.48, .38), joue); q.position.set(s * .66, -.2, .75); q.lookAt(s * 1.6, -.35, 2.1); tete.add(q); }
  const yeux = new THREE.Group(), joie = new THREE.Group(), aie = new THREE.Group(), sour = new THREE.Group(), noir = new THREE.MeshPhysicalMaterial({ color: '#1d1220', roughness: .08, clearcoat: 1 }), blanc = new THREE.MeshBasicMaterial({ color: '#fff' }), X = .41, Y = .06, Z = .87, iris = new THREE.MeshBasicMaterial({ color: C(e.iris), transparent: true, opacity: .9, map: rond() }); joie.visible = aie.visible = false; tete.add(yeux, joie, aie, sour);
  for (const s of [-1, 1]) {
    const o = new THREE.Group(); o.position.set(s * X, Y, Z); o.rotation.y = s * .3; yeux.add(o); const b = mesh(boule(.19, 28), noir, o); b.castShadow = false; b.scale.set(1, 1.16, .55); { const ir = new THREE.Mesh(new THREE.CircleGeometry(.125, 24), iris); ir.position.set(0, -.08, .1); ir.rotation.x = .2; ir.scale.y = .8; o.add(ir); }
    for (const [x, y, r] of [[-.056, .084, .062], [.065, -.065, .03], [.06, .065, .019]]) { const w = new THREE.Mesh(boule(r, 12), blanc); w.scale.z = .5; w.position.set(x, y, .096); o.add(w); }
    const a = new THREE.Mesh(new THREE.TorusGeometry(.155, .048, 10, 24, PI), noir); a.position.set(s * X, Y - .03, Z + .11); a.rotation.y = s * .3; joie.add(a);
    for (const k of [-1, 1]) { const c = new THREE.Mesh(new THREE.CapsuleGeometry(.032, .2, 4, 8), noir); c.position.set(s * X, Y + k * .062, Z + .08); c.rotation.z = PI / 2 + s * k * .52; aie.add(c); }
    const c = new THREE.Mesh(new THREE.CapsuleGeometry(.03, .18, 4, 8), new THREE.MeshStandardMaterial({ color: '#4a2a30', roughness: .8 })); c.position.set(s * X, Y + .33, Z + .03); c.rotation.z = PI / 2; c.userData.s = s; sour.add(c);
  }
  const bouche = new THREE.Group(); bouche.position.set(0, -.42, .9); { const bo = new THREE.Mesh(boule(.2, 22), new THREE.MeshStandardMaterial({ color: '#7a1a30', roughness: .5 })); bo.scale.set(1.15, 1, .42); const la = new THREE.Mesh(boule(.12, 16), new THREE.MeshStandardMaterial({ color: '#ff7a90', roughness: .35 })); la.position.set(0, -.09, .045); la.scale.set(1.1, .7, .4); bouche.add(bo, la); } bouche.rotation.x = .28; tete.add(bouche);
  const sculptee = teteSculptee(tete, { chat: 'minou', ours: 'polaire' }[nom] || nom, { leger }); // avec le moteur Rust, la tête de Paf ; chapeaux et lunettes viennent après, donc restent
  /* ── Corps, queue ── */
  touffu(unir([F(tour([[.0, -1.75], [1.0, -1.7], [1.08, -1.1], [.98, -.5], [.82, .0], [.6, .34], [0, .5]], 40), e.corps || e.c, [0, 0, 0], { s: [1, 1, .84] }), F(boule(.74, 30), e.ventre || e.m, [0, -.72, .32], { s: [.95, 1.2, .74] })]), corps, ras);
  let queue = null; if (e.q) { queue = new THREE.Group(); queue.position.set(.55, -1.2, -.6); const P = nom === 'lapin' ? null : [[0, 0, 0], [.75, -.05, -.15], [1.35, .35, -.2], [1.5, 1.05, -.15], [1.28, 1.6, -.05]]; if (P) { const cr = new THREE.CatmullRomCurve3(P.map(p => V(...p))), tg = new THREE.TubeGeometry(cr, 40, .3, 16), a = tg.attributes.position; for (let i = 0; i <= 40; i++) { const u = i / 40, c = cr.getPointAt(u), k = (nom === 'roux' ? .75 + .55 * Math.sin(u * PI * .85) : 1 - .55 * u) * (nom === 'chat' ? .72 : 1); for (let j = 0; j <= 16; j++) { const o = i * 17 + j; a.setXYZ(o, c.x + (a.getX(o) - c.x) * k, c.y + (a.getY(o) - c.y) * k, c.z + (a.getZ(o) - c.z) * k); } } tg.computeVertexNormals(); const bout = cr.getPointAt(1), rb = .3 * (nom === 'roux' ? 1.02 : .45) * (nom === 'chat' ? .72 : 1); touffu(unir([F(tg, e.q[0], [0, 0, 0], { fn: (q, x, y) => { if (nom !== 'loutre' && bande(x * 1.2 + y * 2, 4.2)) q.set(e.q[1]); } }), F(boule(rb * 1.02, 16), e.q[1], [bout.x, bout.y, bout.z])]), queue, ras); } else touffu(unir([F(boule(.34, 20), '#fff', [.5, -.1, -.2])]), queue, ras); corps.add(queue); }
  /* ── Bras et maillets : le bras est une seule forme souple, étirée de l'épaule à la main ── */
  const cPatte = nom === 'roux' ? '#4a1f1a' : e.c, bout = ['#ff5f8f', '#3fc8ff'];
  const mains = [-1, 1].map((s, i) => {
    const bras = new THREE.Group(), main = new THREE.Group(), maillet = new THREE.Group(); touffu(unir([F(tube([[0, 0, -.06], [0, .1, .3], [0, .08, .7], [0, 0, 1]], .235, 14, 14), e.corps || e.c, [0, 0, 0]), F(boule(.26, 18), e.corps || e.c, [0, 0, -.04])]), bras, ras); touffu(unir([F(boule(.29, 22), cPatte, [0, 0, 0], { s: [1, .92, 1.08] }), F(boule(.12, 12), cPatte, [-s * .22, .08, .1])]), main, ras);
    mesh(F(rouleau(.036, .045, 1.75, 10), '#f0c890', [0, 0, .55], { r: [PI / 2, 0, 0] }), lisse, maillet); const bo = F(boule(.21, 22), bout[i], [0, 0, 1.5], { s: [1, 1, 1.05], fn: (q, x, y, z) => { if (Math.sin((x + y * .6 + z * .8) * 42) > .2) q.offsetHSL(0, 0, .07); } }); mesh(bo, mat({ roughness: .95 }), maillet); g.add(bras, main); main.add(maillet);
    return { s, bras, main, maillet, tip: V(s * 1.2, .6, 1.8), ep: V(), h: V(), pas: 0 };
  });
  /* ── Ce qui le rend unique ── */
  const ac = e.ac, acc = []; if (e.a === 'noeud') mesh(unir([F(boule(.11, 14), ac, [0, .28, .72]), ...paire(s => F(boule(.22, 18), ac, [s * .24, .29, .68], { s: [1.15, .8, .42], r: [0, s * .25, s * .12], fn: (q, x) => q.offsetHSL(0, 0, Math.sin(x * 40) * .03) }))]), lisse, corps);
  if (e.a === 'fleur') { const P = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; P.push(F(boule(.15, 14), ac, [.62 + Math.cos(a) * .17, .74 + Math.sin(a) * .17, .5], { s: [1, 1, .5] })); } P.push(F(boule(.1, 12), '#ffd34a', [.62, .74, .58])); mesh(unir(P), lisse, tete); mesh(unir([F(boule(.1, 14), '#ff7fb0', [0, .28, .7]), ...paire(s => F(boule(.2, 18), '#ff7fb0', [s * .22, .29, .66], { s: [1.15, .8, .42], r: [0, s * .25, s * .12] }))]), lisse, corps); }
  if (e.a === 'echarpe') { const L = [F(new THREE.TorusGeometry(.62, .17, 14, 40), ac, [0, .28, .06], { r: [PI / 2 - .12, 0, 0], s: [1.04, .92, 1], fn: (q, x, y) => { if (Math.sin(Math.atan2(y, x) * 14) > .3) q.set('#fff3e4'); } }), F(boule(.17, 14), ac, [.36, .18, .6], { s: [1, 1, .8] })]; for (const [x, l] of [[.3, .62], [.52, .5]]) L.push(F(new THREE.CapsuleGeometry(.12, l, 4, 12), ac, [x, -.12, .78], { r: [-.12, 0, x * .3], s: [1, 1, .5], fn: (q, X1, y) => { if (Math.sin(y * 22) > .3) q.set('#fff3e4'); } })); mesh(unir(L), mat({ roughness: .9 }), corps); }
  if (e.a === 'lunettes') { mesh(unir([...paire(s => F(new THREE.TorusGeometry(.27, .032, 10, 36), ac, [s * .42, .06, 1.0], { r: [0, s * .22, 0] })), F(tube([[-.17, .1, 1.05], [0, .16, 1.09], [.17, .1, 1.05]], .028, 10, 8), ac)]), laque({ metalness: .5, roughness: .2 }), tete); mesh(unir([F(boule(.1, 14), '#8f6bff', [0, .28, .72]), ...paire(s => F(boule(.2, 18), '#8f6bff', [s * .22, .29, .68], { s: [1.15, .8, .42], r: [0, s * .25, s * .12] }))]), lisse, corps); }
  if (e.a === 'chapeau') { const q = mesh(unir([F(tour([[0, 0], [.46, 0], [.49, .03], [.46, .06], [.3, .07], [.28, .1], [.3, .5], [.29, .54], [0, .55]], 36), ac), F(tour([[.3, .08], [.315, .1], [.312, .2], [.29, .21]], 36), '#ffcf5a')]), mat({ roughness: .6 }), tete); q.position.set(.16, .88, .12); q.rotation.set(.12, 0, -.24); acc.push(q); }
  if (e.a === 'bonnet') { const q = mesh(unir([F(tour([[.74, -.06], [.78, .02], [.74, .1], [.66, .14], [.6, .34], [.4, .56], [.12, .68], [0, .69]], 40), ac, [0, 0, 0], { fn: (k, x, y, z) => { if (y < .12) k.set('#fff'); else if (Math.sin(y * 34) > .2) k.offsetHSL(0, 0, .1); } }), F(boule(.16, 18), '#fff', [0, .78, 0])]), mat({ roughness: .95 }), tete); q.position.set(0, .56, -.06); q.rotation.x = -.16; q.scale.set(1.02, 1, 1.02); acc.push(q); for (const o of oreilles) o.position.y -= .2; }
  tete.position.y = 1.3;

  /* ── Mouvement ── */
  const A = V(), B = V(), O = new THREE.Object3D(), E = { t: rnd(0, 9), clin: 2, rire: 0, oups: 0, chant: 0, saut: 0, vs: 0, sq: 0, x: 0, bat: 0 };
  // cibles : pour chaque main { x, y, z du point frappé (repère de l'animal), h: hauteur du maillet, f: force du coup }
  function anime(dt, bt, en, cible, regard) {
    E.t += dt; const t = E.t, k = v => 1 - Math.exp(-dt * v); E.rire = Math.max(0, E.rire - dt); E.oups = Math.max(0, E.oups - dt); E.chant *= Math.exp(-dt * 6); E.saut = Math.max(0, E.saut - dt * 1.5);
    const f = bt - Math.floor(bt), coup = Math.exp(-f * 5), bond = Math.abs(Math.sin(E.saut * PI * 2)) * .4 * Math.min(1, E.saut * 2); E.vs += (-E.sq * 260 - E.vs * 17) * dt; E.sq += E.vs * dt; const mx = (cible[0].x + cible[1].x) / 2; E.x += (mx * .3 - E.x) * k(7);
    const sy = 1 + Math.sin(t * 2.1) * .008 - coup * .025 * (.4 + en) + E.sq * .5; corps.position.set(E.x, bond - coup * .05 * (.3 + en), .0); corps.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy)); corps.rotation.z = -E.x * .1 + Math.sin(bt * PI / 2) * .05 * (.3 + en); corps.rotation.x = .06;
    tete.rotation.z = Math.sin(bt * PI / 2 + .5) * .1 * (.35 + en) + (E.oups > 0 ? Math.sin(t * 34) * .05 * E.oups : 0); tete.rotation.x += ((regard ? .2 : -.06) + coup * .09 * (.3 + en) - tete.rotation.x) * k(12); tete.rotation.y += (borne((regard ? mx * .26 : Math.sin(t * .5) * .14), -.5, .5) - tete.rotation.y) * k(8); tete.position.y = 1.3 + Math.sin(t * 2.1) * .015 + E.sq * .3;
    // visage
    E.clin -= dt; if (E.clin < -.12) E.clin = rnd(1.6, 4.2); const ou = E.oups > .25, ri = !ou && (E.rire > 0); yeux.visible = !ri && !ou; joie.visible = ri; aie.visible = ou; for (const o of yeux.children) o.scale.y = vers(o.scale.y, E.clin < 0 ? .1 : 1 + en * .06, 30, dt); sour.position.y = vers(sour.position.y, ou ? .02 : en * .06 + E.chant * .05, 12, dt); for (const c of sour.children) c.rotation.z = vers(c.rotation.z, PI / 2 + c.userData.s * (ou ? -.42 : -.05), 14, dt);
    const bo = ou ? .34 : ri ? .95 : .22 + en * .28 + E.chant * .5; bouche.scale.set(ou ? 1.35 : 1 - E.chant * .12, bouche.scale.y + (bo - bouche.scale.y) * k(20), 1); bouche.children[1].visible = !ou;
    for (const o of oreilles) { const u = o.userData, but = (ou ? -.55 : 0) + Math.sin(bt * PI + u.s) * .05 * (.4 + en) + E.sq * .8; u.v += ((but - u.a) * 160 - u.v * 11) * dt; u.a += u.v * dt; o.rotation.z = -u.s * (-u.a * (e.o === 'longue' ? 1.4 : .7)); o.rotation.x = e.o === 'longue' ? -.12 - u.a * .5 : 0; }
    sculptee?.anime(dt, { humeur: ou ? 'triste' : ri || E.chant > .3 ? 'joie' : '' });
    if (queue) { queue.rotation.z = Math.sin(bt * PI) * .1 * (.4 + en); queue.rotation.y = Math.sin(bt * PI / 2) * .2 * (.4 + en); }
    // bras : le bout du maillet est exactement où la note le demande, la main et le bras suivent
    mains.forEach((m, i) => {
      const c = cible[i]; m.tip.set(c.x, c.y + c.h, c.z); m.ep.set(m.s * .74, -.06, .28); corps.updateMatrix(); m.ep.applyMatrix4(corps.matrix);
      A.copy(m.ep); A.y += .08 + c.h * .35; A.x += m.s * .55; A.z += .3; A.sub(m.tip).setLength(1.5); m.h.copy(m.tip).add(A); if (sculptee) contourner(m.h, m.tip, tete, { marge: .24 }); /* le manche garde sa longueur */ A.subVectors(m.h, m.tip).setLength(1.5); m.h.copy(m.tip).add(A); m.main.position.copy(m.h); O.position.copy(m.h); O.lookAt(m.tip); m.main.quaternion.copy(O.quaternion);
      B.subVectors(m.h, m.ep); const l = Math.max(.35, B.length()); m.bras.position.copy(m.ep); O.position.copy(m.ep); O.lookAt(m.h); m.bras.quaternion.copy(O.quaternion); m.bras.scale.set(1, 1, l);
    });
  }
  return { nom, g, corps, tete, mains, anime, E, couleurs: bout, rire(s = .7) { E.rire = Math.max(E.rire, s); E.oups = 0; }, oups() { E.oups = .75; E.rire = 0; E.vs -= 1.2; }, chante(v = 1) { E.chant = v; }, frappe(v = 1) { E.vs -= v; }, sauter() { E.saut = 1; E.rire = 1.1; }, jeter() { g.removeFromParent(); g.traverse(o => o.geometry?.dispose()); four.dispose(); ras.dispose(); } };
}
