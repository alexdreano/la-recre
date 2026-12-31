// Ce que tous les décors de « Vroum » partagent : ciel, lumière, terrain, route, barrières, départ. Chaque circuit a ensuite son fichier decor-<nom>.js.
import { auFond } from '../../commun/rendu/ciel.js';
import { THREE, mergeGeometries, U, BRUIT, PI, rnd, C, V, borne, doux, peint, pose, lathe, boule, tube, pave, nappe, toile, greffe, mat, maille, semer, planche, Feuilles } from './formes.js';
import * as P from './piste.js';
const { N, tour, en } = P;
export const CORAIL = '#ff5a4f', CREME = '#fff6e6', BLEU = '#2f6bff', VIOLET = '#7a5cff', MENTHE = '#2fd1b0', ROSE = '#ff7fb6', SOLEIL = '#ffc53d';

// bande qui suit la piste : profil(i) donne la liste des [écart, hauteur au-dessus du sol] ; coul(i, j) sa couleur
export function bande(a, b, pas, profil, coul, { net = false, garde } = {}) {
  const p = [], c = [], r = [], ix = [], q = C(0), L = b > a ? b - a : b - a + N, n = Math.round(L / pas), m = profil(a).length; const rang = i => profil(i).forEach(([d, h, abs], j) => { const { x, z } = P.place(i, d); p.push(x, abs ? h : P.sol(i, d, false) + h, z); r.push(d, i * P.PAS, P.lire(P.LARG, i)); q.set(coul ? coul(i, j) : '#fff').toArray(c, c.length); });
  for (let k = 0; k < n; k++) { const i = a + k * L / n, i2 = a + (k + 1) * L / n; if (garde && !garde(i)) continue; const o = p.length / 3; if (net) { const im = (i + i2) / 2, s = c.length; rang(i); rang(i2); for (let j = 0; j < 2 * m; j++) q.set(coul(im, j % m)).toArray(c, s + j * 3); } else { rang(i); rang(i2); } for (let j = 0; j < m - 1; j++) ix.push(o + j, o + j + 1, o + m + j, o + m + j, o + j + 1, o + m + j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('rd', new THREE.Float32BufferAttribute(r, 3)); g.setIndex(ix); g.computeVertexNormals();
  if (!net) { // normales continues d'un tronçon au suivant
    const no = g.attributes.normal, M = p.length / 3 / (2 * m); for (let k = 0; k < M; k++) { const s = (k + 1) % M; if (Math.hypot(p[(k * 2 + 1) * m * 3] - p[s * 2 * m * 3], p[(k * 2 + 1) * m * 3 + 2] - p[s * 2 * m * 3 + 2]) > .01) continue; for (let j = 0; j < m; j++) { const u = (k * 2 + 1) * m + j, w = s * 2 * m + j, x = no.getX(u) + no.getX(w), y = no.getY(u) + no.getY(w), z = no.getZ(u) + no.getZ(w), l = Math.hypot(x, y, z) || 1; no.setXYZ(u, x / l, y / l, z / l); no.setXYZ(w, x / l, y / l, z / l); } } }
  return g;
}

export async function monter(S, R, leger) {
  const anim = [], D = { noms: {}, plus: {} }; // anim : fonctions appelées à chaque image
  const terre = i => P.lire(P.PONT, i) < .5, w = i => P.lire(P.LARG, i), lg = i => P.lire(P.GAUCHE, i), ld = i => P.lire(P.DROITE, i);
  const mt = mat({ roughness: .9 }), q = leger ? .55 : 1;

  /* ── Ciel, lumière, reflets ── */
  function ciel(o) { // o : haut, milieu, brume, env, hemi, soleil, astre, et des morceaux de shader facultatifs
    U.uAstre.value.set(...o.astre).normalize(); S.fog = new THREE.Fog(o.brume, ...(o.portee || [130, 560]));
    const ciel = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...U, a: { value: C(o.haut) }, b: { value: C(o.milieu) }, c: { value: C(o.brume) } }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform vec3 a,b,c,uAstre; uniform float uT; ${BRUIT}
      void main(){ vec3 v=normalize(d); float y=v.y, m=max(dot(v,uAstre),0.); vec3 k=mix(c,b,smoothstep(.0,.2,y)); k=mix(k,a,smoothstep(.12,.62,y)); k+=${o.halo || 'vec3(1.,.9,.7)'}*(pow(m,10.)*.16+pow(m,120.)*.5); k=mix(k,${o.disque || 'vec3(1.,.98,.9)'},smoothstep(${o.taille || '.9975,.9982'},m)); ${o.fond || ''}
        float w=y>.12?smoothstep(.52,.8,bf(v.xz/(y+.25)*1.6+uT*.004))*smoothstep(.12,.4,y):0.; k=mix(k,${o.voile || 'vec3(1.)'},w*${o.nuees ?? '.35'});
        ${o.plus || ''}
        ${o.monts === null ? '' : `float az=atan(v.x,v.z); if(y<.18) for(int i=0;i<3;i++){ float o=float(i), t=.105-o*.028+(.09-o*.02)*(bn(vec2(az*(2.5+o*1.5)*1.59+o*9.,o*5.))-.4)+.012*bn(vec2(az*16.,o)); vec3 g=mix(${(o.monts || ['vec3(.45,.68,.93)', 'vec3(.36,.70,.56)']).join()},o*.5); g=mix(c,g,.35+.3*o*.5+.25*smoothstep(-.02,t,y)); k=mix(k,g,smoothstep(t+.0022,t-.0022,y)); }`}
        gl_FragColor=vec4(k,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); ciel.frustumCulled = false; auFond(ciel); S.add(ciel);
    { // reflets : le ciel et un sol vert, vus une seule fois
      const e = new THREE.Scene(), c2 = ciel.clone(), mc = c2.material = ciel.material.clone(); mc.uniforms.a.value.set(o.env[0]); mc.uniforms.b.value.set(o.env[1]); mc.uniforms.c.value.set(o.env[2]); const sol = new THREE.Mesh(new THREE.CircleGeometry(500, 32).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: o.env[3] })), soleil = new THREE.Mesh(boule(70), new THREE.MeshBasicMaterial({ color: C(o.env[4] || '#fff6dd').multiplyScalar(o.env[5] ?? 9) })); sol.position.y = -12; soleil.position.copy(U.uAstre.value).multiplyScalar(700); e.add(c2, sol, soleil); const g = new THREE.PMREMGenerator(R); S.environment = g.fromScene(e, .02, 1, 2000).texture; S.environmentIntensity = o.reflets ?? .75; g.dispose(); }
    const hemi = new THREE.HemisphereLight(...o.hemi), sol = new THREE.DirectionalLight(...o.soleil); sol.castShadow = true; sol.shadow.mapSize.setScalar(leger ? 1024 : 2048); const E = leger ? 34 : 46; Object.assign(sol.shadow.camera, { left: -E, right: E, top: E, bottom: -E, near: 1, far: 190 }); sol.shadow.normalBias = .06; sol.shadow.bias = -.0005; sol.shadow.radius = 3; S.add(hemi, sol, sol.target); D.noms.soleil = sol;
    const ax = V(), ay = V(), az = U.uAstre.value; ax.crossVectors(V(0, 1, 0), az).normalize(); ay.crossVectors(az, ax);
    D.eclairer = (x, y, z) => { // l'ombre suit le joueur, par pas d'un texel pour ne pas scintiller
      const t = 2 * E / sol.shadow.mapSize.x, v = V(x, y, z), u = Math.round(v.dot(ax) / t) * t, w = Math.round(v.dot(ay) / t) * t, k = v.dot(az); v.copy(ax).multiplyScalar(u).addScaledVector(ay, w).addScaledVector(az, k); sol.target.position.copy(v); sol.position.copy(v).addScaledVector(az, 95); };
    D.ciel = ciel;
  }
  function nuages(ombre = 'vec3(.66,.76,.97)', clair = 'vec3(1.)') {
    { const L = [0, 1, 2].map(() => { const g = []; for (let i = 0, n = 9; i < n; i++) { const u = i / (n - 1) * 2 - 1, r = (1 - u * u * .72) * rnd(6.5, 9); g.push(pose(new THREE.IcosahedronGeometry(1, 4), u * 21, r * .55 + rnd(-1, 1), rnd(-5, 5), 0, [r * 1.12, r, r])); } return peint(mergeGeometries(g), '#fff'); });
      const m = new THREE.ShaderMaterial({ fog: false, uniforms: U, vertexShader: 'varying vec3 n; varying float h; void main(){ n=normalize(mat3(instanceMatrix)*normal); h=position.y; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 n; varying float h; uniform vec3 uAstre; void main(){ float l=dot(normalize(n),uAstre)*.5+.5, b=smoothstep(-7.,8.,h); vec3 c=mix(${ombre},${clair},clamp(l*.75+b*.45,0.,1.)); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` });
      const n = L.map((g, k) => { const o = new THREE.InstancedMesh(g, m, 6), O = new THREE.Object3D(); for (let i = 0; i < 6; i++) { const a = (i * 3 + k) / 18 * 2 * PI + rnd(-.1, .1), r = rnd(330, 560); O.position.set(Math.cos(a) * r, rnd(95, 190), Math.sin(a) * r); O.rotation.y = -a + PI / 2 + rnd(-.4, .4); O.scale.setScalar(rnd(1, 2.1)); O.updateMatrix(); o.setMatrixAt(i, O.matrix); } o.frustumCulled = false; S.add(o); return o; }); D.noms.nuages = n; anim.push(dt => n.forEach((o, i) => { o.rotation.y += dt * (.0022 + i * .0008); })); }
  }

  /* ── Terrain et route ── */
  function terrain(pre) {
    { const T = 700, n = leger ? 110 : 150, g = new THREE.PlaneGeometry(T, T, n, n).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) + 20; p.setXYZ(i, x, P.relief(x, z), z); } g.computeVertexNormals(); const m = new THREE.Mesh(g, pre); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3)); m.receiveShadow = true; S.add(m); }
  }
  function accotements(ton) {
    for (const c of [-1, 1]) { const l = c < 0 ? lg : ld; const o = maille(bande(0, N, 2, i => { const W = w(i), M = l(i), p = [[W - .3, -.02], [W + 1, 0], [W + 3, .02], [Math.max(M, W + 3.2), .02], [M + 3.6, -.05], [M + 7.5, -.75]].map(([d, h]) => [c * d, h]); return c < 0 ? p.reverse() : p; }, null, { garde: terre }), ton); o.castShadow = false; S.add(o); }
  }
  function route(o = {}) {
    const rte = mat({ roughness: .82, envMapIntensity: .45, ...o.matiere }); greffe(rte, { varie: 'attribute vec3 rd; varying vec3 vR;', sommet: 'vR=rd;', couleur: `float D=abs(vR.x), W=vR.z, e1=bn(vM.xz*.11), e2=bn(vM.xz*5.), e3=b1(floor(vM.xz*26.)), pr=smoothstep(45.,6.,length(vM-cameraPosition)); vec3 k=mix(${o.fonce || 'vec3(.175,.178,.235)'},${o.clair || 'vec3(.235,.232,.295)'},e1)*(.94+.1*e2+(e3-.5)*.06*pr); k*=1.-.13*exp(-pow((D-2.1)*.75,2.));
        float bl=smoothstep(.03,.0,abs(D-W+.75)-.13); ${o.motif || ''} k=mix(k,${o.bord || 'vec3(.95,.91,.82)'},bl*.92); float ax=smoothstep(.03,0.,D-.1)*step(fract(vR.y/6.),.45); k=mix(k,${o.axe || 'vec3(.93,.90,.84)'},ax*.75);
        float ds=vR.y-${(P.DEPART * P.PAS).toFixed(2)}; if(abs(ds)<1.8&&D<W-.55){ vec2 q=floor(vec2(vR.x,ds)/.9); k=mix(vec3(.05,.05,.09),vec3(.95),mod(q.x+q.y,2.)); } diffuseColor.rgb=k;`, sortie: o.sortie || '' });
    { const m = maille(bande(0, N, 1, i => [-1, -.66, -.33, 0, .33, .66, 1].map(u => [u * w(i), .035]), null, { garde: o.partout ? undefined : terre }), rte); m.castShadow = false; S.add(m); }
  }
  function vibreurs(c1 = CREME, c2 = CORAIL, matiere = {}) {
    const vib = []; for (const c of [-1, 1]) vib.push(bande(0, N, 2, i => { const W = w(i), p = [[W - .32, .03], [W - .2, .1], [W + .62, .13], [W + .8, .02]].map(([d, h]) => [c * d, h]); return c < 0 ? p.reverse() : p; }, i => Math.floor(i / 2) % 2 ? c1 : c2, { net: true, garde: i => terre(i) && Math.abs(P.lire(P.K, i)) > .011 })); const o = maille(vib, mat({ roughness: .5, ...matiere })); o.castShadow = false; S.add(o);
  }
  function tremplin(fond = BLEU, chevrons = ['#8fe3ff', '#d5f5ff', '#fff'], cote = '#1d3fb8', matiere = {}) {
    const T = P.TREMPLIN, u = 24, g = nappe((a, b) => { const i = T.a + a * T.long * .998, d = (b * 2 - 1) * (T.demi + 1.1), q = P.place(i, d); return [q.x, P.sol(i, d) + .05, q.z]; }, u, 30); const m = new THREE.MeshStandardMaterial({ roughness: .4, ...matiere, map: toile(512, 512, (g, W, H) => { g.fillStyle = fond; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.fillRect(0, 0, W, 26); g.fillRect(0, H - 26, W, 26); g.lineJoin = 'round'; for (let i = 0; i < 3; i++) { g.strokeStyle = chevrons[i]; g.lineWidth = 34; g.beginPath(); g.moveTo(80 + i * 140, 130); g.lineTo(160 + i * 140, 256); g.lineTo(80 + i * 140, 382); g.stroke(); } }) }); const o = new THREE.Mesh(g, m); o.receiveShadow = true; S.add(o);
    const f = nappe((a, b) => { const i = T.a + T.long * .998, d = (a * 2 - 1) * (T.demi + 1.1), q = P.place(i, d), y = P.sol(i, d, false); return [q.x, y + (P.saut(i, d) + .05) * (1 - b), q.z]; }, 30, 2); const o2 = new THREE.Mesh(f, new THREE.MeshStandardMaterial({ color: cote, side: 2 })); S.add(o2);
  }
  function accelerateurs(teinte = '#fff8e8') { // flèches lumineuses, et places de départ
    { // accélérateurs : flèches lumineuses qui défilent
      const m = new THREE.ShaderMaterial({ transparent: true, uniforms: U, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float uT; void main(){ float x=abs(v.y-.5)*2., k=fract(v.x*2.2+x*.7-uT*1.8), f=smoothstep(.55,.59,k)*smoothstep(.98,.94,k); vec3 a=mix(vec3(.95,.05,.30),vec3(1.,.30,.01),v.x), b=vec3(1.,.86,.30); float bo=smoothstep(.86,.89,max(x,abs(v.x-.5)*1.86)); vec3 c=mix(mix(a,b,f),vec3(1.),bo); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` });
      for (const A of P.ACCELS) S.add(new THREE.Mesh(nappe((a, b) => { const i = A.i + a * A.long, d = A.d + (b * 2 - 1) * A.demi, q = P.place(i, d); return [q.x, P.sol(i, d) + .075, q.z]; }, 10, 6), m)); }
    { // places de départ
      const g = []; for (let k = 0; k < 8; k++) { const { i, d } = P.grille(k); for (const [a, b, c, e] of [[1.75, 1.9, -1.2, 1.2], [.6, 1.9, -1.2, -1.05], [.6, 1.9, 1.05, 1.2]]) g.push(nappe((u, v) => { const j = i + en(a + (b - a) * u), y = d + c + (e - c) * v, q = P.place(j, y); return [q.x, P.sol(j, y) + .055, q.z]; }, 1, 1)); } S.add(new THREE.Mesh(mergeGeometries(g), new THREE.MeshStandardMaterial({ color: teinte, roughness: .7 }))); }
  }

  /* ── Feuillages ── */
  const PL = planche(), feu = (o = {}) => greffe(new THREE.MeshStandardMaterial({ map: PL, vertexColors: true, alphaTest: .5, side: 2, roughness: .85, envMapIntensity: .35, ...o }), { varie: 'attribute float souple;', sommet: 'transformed.xz+=souple*vec2(sin(uT*1.7+vM.x*.35+vM.z*.2+position.y),cos(uT*1.3+vM.z*.4+position.x))*1.;', sortie: 'outgoingLight+=diffuseColor.rgb*.10;' });
  const mf = feu(), tronc = (h, r0, r1, c = '#8a5a44') => peint(lathe([[r0 * 1.6, -.6], [r0 * 1.15, .3], [r0, h * .3], [r1, h]], 9), c, (k, x, y, z) => k.multiplyScalar(.85 + .2 * Math.sin(Math.atan2(z, x) * 5 + y)));
  const coeur = (L, c) => L.map(([x, y, z, r]) => pose(peint(new THREE.IcosahedronGeometry(r * .8, 1), c), x, y, z));
  // L : fonctions qui remplissent un Feuilles et renvoient le bois ; donne les deux formes à semer
  const especes = L => L.map(f => { const F = new Feuilles(), T = f(F); return { feuilles: F.fini(), bois: mergeGeometries(T.map(g => g.index ? g.toNonIndexed() : g)) }; });
  // loin de la piste, de l'eau et des zones occupées [[x, z, rayon]]
  const libre = (x, z, m = 4, occupe = []) => { const { i, d } = P.loin(x, z); if (Math.abs(d) < P.lire(d > 0 ? P.DROITE : P.GAUCHE, i) + m) return false; if (P.eau(x, z) < 1.12) return false; return !occupe.some(([a, b, r]) => Math.hypot(x - a, z - b) < r); };

  /* ── Barrières : la limite se voit partout ── */
  // f(i, x, y, z, cap, écart) tous les « pas » mètres, du côté c (-1 gauche, 1 droite), là où garde(i, c) est vrai
  const limite = (c, i) => c * ((c < 0 ? lg : ld)(i) + .55);
  function marche(c, pas, garde, f) { let s = 0; for (let i = 0; i < N; i += .5) { const d = limite(c, i), r = 1 - d * P.lire(P.K, i); s += .5 * P.PAS * r; if (s >= pas) { s -= pas; if (garde(i, c)) { const p = P.place(i, d); f(i, p.x, P.sol(i, d, false), p.z, P.cap(i), d); } } } }
  // éléments droits posés bout à bout : [{ x, y, z, a, rx }]
  const suite = (pas, garde) => { const L = []; for (const c of [-1, 1]) marche(c, pas, garde, (i, x, y, z, a, d) => { const e = en(pas) / (1 - d * P.lire(P.K, i)), p2 = P.place(i + e, d), y2 = P.sol(i + e, d, false); L.push({ x, y, z, a: Math.atan2(p2.x - x, p2.z - z), rx: -Math.atan2(y2 - y, pas), i, cote: c }); }); return L; };
  // muret continu ; garde(i) dit où
  function muret(coul, garde, haut = .95, matiere = {}, l = .3) { const L = []; for (const c of [-1, 1]) { const pm = i => { const d = limite(c, i) * c, p = [[d - l, 0], [d - l, haut * .82], [d - l * .66, haut], [d + l * .66, haut], [d + l, haut * .82], [d + l, -.1]].map(([a, h]) => [c * a, h]); return c < 0 ? p.reverse() : p; }; L.push(bande(0, N, 3.5, pm, (i, j) => coul(i, j, c), { net: true, garde: i => garde(i, c) })); } const m = maille(L.filter(g => g.index.count), mat({ roughness: .45, side: 2, ...matiere })); S.add(m); return m; }
  function pneus(garde, tons) { const T = []; let k = 0; for (const c of [-1, 1]) marche(c, 1.02, garde, (i, x, y, z) => T.push({ x, y, z, a: rnd(0, 6), c: tons[Math.floor(k++ / 3) % tons.length] })); const pn = [0, 1, 2].map(i => pose(new THREE.TorusGeometry(.36, .17, 7, 14).rotateX(PI / 2), 0, .17 + i * .32, 0)); semer(S, peint(mergeGeometries(pn), '#fff'), mat({ roughness: .6 }), T); }
  function panneaux(fond = VIOLET, trait = '#fff', matiere = {}, sauf) {
   const L = []; let der = -99; for (let i = 0; i < N; i += 1) { const k = P.lire(P.K, i); if (Math.abs(k) > .024 && i - der > 9 && !P.dansTunnel(i, 12) && (!sauf || !sauf(i))) { der = i; const c = -Math.sign(k), d = c * ((c < 0 ? lg : ld)(i) + 1.7), p = P.place(i, d); L.push({ x: p.x, y: P.sol(i, d, false), z: p.z, a: P.cap(i) + PI + c * -.35, s: [c < 0 ? 1 : -1, 1, 1] }); } }
    const t = toile(256, 256, g => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, 256, 256, 0); g.fill(); g.fillStyle = fond; g.beginPath(); g.roundRect(16, 16, 224, 224, 34); g.fill(); g.strokeStyle = trait; g.lineWidth = 34; g.lineCap = g.lineJoin = 'round'; for (const x of [66, 136]) { g.beginPath(); g.moveTo(x, 70); g.lineTo(x + 52, 128); g.lineTo(x, 186); g.stroke(); } });
    const pan = new THREE.PlaneGeometry(1.9, 1.9).translate(0, 1.75, .06), pied = mergeGeometries([peint(pose(pave(2, 2, .1, .05, 1), 0, 1.75, 0), '#fff'), peint(pose(new THREE.CylinderGeometry(.09, .09, 1.6, 8).toNonIndexed(), 0, .4, -.05), '#8d93b8')]); semer(S, pan, new THREE.MeshStandardMaterial({ map: t, roughness: .5, side: 2, ...matiere }), L); semer(S, pied, mt, L);
  }

  /* ── Départ : arche, feux, fanions ── */
  function depart(o) {
  const i = P.DEPART, a = P.cap(i), p = P.place(i, 0), y = P.sol(i, 0), G = new THREE.Group(); G.position.set(p.x, y, p.z); G.rotation.y = a; S.add(G); const n = 15, r = 1.05, pts = []; for (let k = 0; k <= 60; k++) { const t = k / 60 * PI; pts.push([Math.cos(t) ** 1 * 9.3 * (1 + .08 * Math.sin(t)), Math.sin(t) ** .72 * 7.6 - .3, 0]); }
    const g = tube(pts, r, 120, 20); { const ni = g.toNonIndexed(), c2 = []; for (let k = 0; k < ni.attributes.position.count; k += 6) { const j = Math.floor(k / 6 / 20), cc = C(Math.floor(j / 120 * n) % 2 ? o.arche[0] : o.arche[1]); for (let e = 0; e < 6; e++) cc.toArray(c2, c2.length); } ni.setAttribute('color', new THREE.Float32BufferAttribute(c2, 3)); G.add(maille(ni, mat({ roughness: .35, ...o.matiere }))); }
    const ban = toile(1024, 220, (g, W, H) => { g.fillStyle = o.fond || '#3a2bb8'; g.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 32) for (const [yy, k] of [[0, 0], [H - 32, 1]]) for (const e of [0, 1]) { g.fillStyle = (x / 32 + e + k) % 2 ? '#fff' : '#20185f'; g.fillRect(x, yy + e * 16, 16, 16); g.fillStyle = (x / 32 + e + k) % 2 ? '#20185f' : '#fff'; g.fillRect(x + 16, yy + e * 16, 16, 16); } g.font = '900 128px Grandstander, "Comic Sans MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 20; g.strokeStyle = '#20185f'; const L = 'VROUM', cs = ['#ff7fb6', '#ffc53d', '#5fe3c6', '#6fc3ff', '#ff8a5c']; [...L].forEach((l, i) => { const x = W / 2 + (i - 2) * 118; g.save(); g.translate(x, H / 2 + 8 + (i % 2 ? 5 : -5)); g.rotate((i - 2) * .03); g.strokeText(l, 0, 0); g.fillStyle = cs[i]; g.fillText(l, 0, 0); g.restore(); }); });
    for (const s of [0, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 2.06), new THREE.MeshStandardMaterial({ map: ban, roughness: .6 })); b.position.set(0, 5.35, s ? .26 : -.26); b.rotation.y = s ? 0 : PI; G.add(b); } G.add(maille([pose(peint(pave(9.8, 2.26, .46, .12, 2), CREME), 0, 5.35, 0)], mt));
    // feux de départ
    D.feux = [0, 1, 2].map(k => { const m = new THREE.MeshStandardMaterial({ color: '#31304a', roughness: .25, emissive: '#000' }), o = new THREE.Mesh(boule(.44, 20, 14), m); o.scale.z = .5; o.position.set((k - 1) * -1.25, 3.75, -.32); G.add(o); return m; }); G.add(maille([pose(peint(pave(4.1, 1.2, .4, .3, 3), '#2a2850'), 0, 3.75, 0), ...[-1, 1].map(s => pose(peint(new THREE.CylinderGeometry(.06, .06, .6, 8), CREME), s * 1.4, 4.4, 0))], mt));
    // fanions au-dessus de la ligne droite
    const F = [], cf = o.fanions || [CORAIL, BLEU, SOLEIL, MENTHE, ROSE, VIOLET], mats = [], fils = []; for (const k of [-52, -26, 26, 52]) { const j = i + en(k), A = P.place(j, -10.6), B = P.place(j, 10.6), y0 = P.sol(j, 0); for (const Q of [A, B]) mats.push(pose(peint(new THREE.CylinderGeometry(.13, .17, 8.4, 10), o.mat || CREME), Q.x, y0 + 4, Q.z), pose(peint(boule(.32, 14, 10), o.arche[1]), Q.x, y0 + 8.3, Q.z)); const pt = u => [A.x + (B.x - A.x) * u, y0 + 8 - Math.sin(u * PI) * 1.5, A.z + (B.z - A.z) * u]; fils.push(peint(tube([0, .2, .4, .6, .8, 1].map(pt), .035, 20, 5), '#fff')); for (let e = 0; e < 17; e++) { const [x, y, z] = pt((e + .5) / 17); F.push({ x, y, z, a: P.cap(j), c: cf[(e + k * k) % 6] }); } }
    S.add(maille([...mats, ...fils], mt)); const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, 0, -1.05, 0], 3)); tri.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); semer(S, tri, greffe(new THREE.MeshStandardMaterial({ side: 2, roughness: .7 }), { sommet: 'transformed.z+=position.y*.35*sin(uT*3.+vM.z*1.3+vM.x);', sortie: 'outgoingLight+=diffuseColor.rgb*.35;' }), F);
    return G;
  }
  // point de la voûte d'un tunnel : i le long, t l'angle (0 à droite, PI à gauche), r le rayon
  const voute = (i, t, r) => { const p = P.place(i, Math.cos(t) * r); return [p.x, P.lire(P.Y, i) + 1.1 + Math.sin(t) * r, p.z]; };
  // nappe d'eau : la profondeur vient du relief, l'écume suit donc vraiment la côte
  function mer(couleur, { y = 0, x = 0, z = 0, l = 800, L = 800, n = leger ? 110 : 170, sortie = '', matiere = {} } = {}) { const g = new THREE.PlaneGeometry(l, L, n, n).rotateX(-PI / 2), p = g.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = y - P.relief(p.getX(i) + x, p.getZ(i) + z); g.setAttribute('prof', new THREE.BufferAttribute(a, 1)); const o = new THREE.Mesh(g, greffe(new THREE.MeshStandardMaterial({ roughness: .12, envMapIntensity: .9, ...matiere }), { varie: 'attribute float prof; varying float vP;', sommet: 'vP=prof;', couleur, sortie })); o.position.set(x, y, z); o.receiveShadow = true; S.add(o); return o; }

  const kit = { S, R, D, leger, anim, q, mt, mf, terre, w, lg, ld, ciel, nuages, terrain, accotements, route, vibreurs, tremplin, accelerateurs, tronc, coeur, especes, libre, limite, marche, suite, muret, pneus, panneaux, depart, voute, mer };
  await (await import(`./decor-${P.CIRCUIT.id}.js`)).default(kit);
  D.tick = (dt, t) => { U.uT.value = t; for (const f of anim) f(dt, t); };
  return D;
}
// tablier de planches sur le pont, avec ses rambardes et ses pieux
export function pontBois({ S }, { bois, rails, poteau, pomme, pieu, fond = -3.4 }) {
  const [a, b] = P.LIEUX.pont, n = Math.floor((b - a + 10) * P.PAS / 1.02), L = []; for (let k = 0; k < n; k++) { const i = a - 5 + (k + .5) * 1.02 / P.PAS, p = P.place(i, 0); L.push({ x: p.x, y: P.sol(i, 0) - .1, z: p.z, a: P.cap(i), rx: -Math.atan2(P.lire(P.Y, i + 1) - P.lire(P.Y, i - 1), 2 * P.PAS), rz: rnd(-.002, .002), c: bois[Math.random() * bois.length | 0] }); }
  semer(S, peint(pave(15.4, .24, .97, .05, 1), '#fff', (c, x, y, z) => c.multiplyScalar(.93 + .07 * Math.sin(x * 7 + z * 9))), mat({ roughness: .75 }), L);
  const ro = []; for (const c of [-1, 1]) { for (const [d, h, r, k, creux = 0] of rails) { const pts = []; for (let i = a - 6, e = 0; i <= b + 6; i += en(1.55), e++) { const p = P.place(i, c * d); pts.push([p.x, P.sol(i, 0, false) + h - (e % 2) * creux, p.z]); } ro.push(peint(tube(pts, r, pts.length * 3, 7), k)); }
    for (let i = a - 5; i <= b + 5; i += en(3.1)) { const p = P.place(i, c * 7.45), y = P.sol(i, 0, false); ro.push(pose(peint(new THREE.CylinderGeometry(.17, .2, 1.7, 10), poteau), p.x, y + .55, p.z), pose(peint(boule(.23, 12, 8), pomme), p.x, y + 1.45, p.z)); }
    for (let i = a + 4; i <= b - 2; i += en(9)) { const p = P.place(i, c * 6.2), y = P.sol(i, 0, false), h = y - .3 - fond; ro.push(pose(peint(new THREE.CylinderGeometry(.42, .55, h, 12), pieu, (k, x, yy) => k.multiplyScalar(.7 + .3 * doux(-h / 2, h / 2, yy))), p.x, fond + h / 2, p.z)); } }
  S.add(maille(ro, mat({ roughness: .5 })));
}
// toit, murs… : applique la même pose à une liste de formes
export const groupe = (L, ...a) => L.map(g => pose(g.index ? g.toNonIndexed() : g, ...a));
export const fusion = L => mergeGeometries(L.map(g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g; }));
