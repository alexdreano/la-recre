// Les karts de « Vroum » et leurs pilotes : huit animaux, une même belle carrosserie, huit jeux de couleurs.
// Avant : +z. Gauche : +x. Le sol est à y = 0.
import { teteSculptee } from '../../commun/rendu/tetes.js';
import { THREE, mergeGeometries, PI, C, V, borne, peint, pose, pave, toile, mat, maille } from './formes.js';
import * as F from './formes.js';
// finesse des formes : 1 pour le joueur, moins pour les autres karts
let Q = 1; const q = (n, m = 4) => Math.max(m, Math.round(n * Q));
const boule = (r, a = 24, b = 16) => F.boule(r, q(a, 6), q(b, 5)), lathe = (p, n = 32) => F.lathe(p, q(n, 8)), tube = (p, r, a = 20, b = 10) => F.tube(p, r, q(a, 3), q(b, 5)), nappe = (f, a = 12, b = 4) => F.nappe(f, q(a, 2), q(b, 2));

export const PILOTES = [
  { nom: 'renard', poil: '#ff7a2e', clair: '#fff3e2', kart: '#12b5a6', deux: '#ffe7b8', trait: '#ff5a4f', echarpe: '#ff4f6d', oreilles: 'pointe', queue: 'touffe', museau: 'fin' },
  { nom: 'panda', poil: '#ffffff', clair: '#ffffff', kart: '#f23b46', deux: '#fff6ea', trait: '#ffc53d', echarpe: '#2fb8ff', oreilles: 'ronde', noir: '#2b2a3d', museau: 'rond' },
  { nom: 'lapin', poil: '#e9dcf7', clair: '#ffffff', kart: '#7d55f5', deux: '#ffd9ec', trait: '#ff7fb6', echarpe: '#ffc53d', oreilles: 'longue', queue: 'pompon', museau: 'rond' },
  { nom: 'grenouille', poil: '#66cf3f', clair: '#f3f8d2', kart: '#ff6fae', deux: '#fff1f6', trait: '#7d55f5', echarpe: '#ff8a3c', oreilles: 'yeux', museau: 'aucun' },
  { nom: 'chat', poil: '#7f93c9', clair: '#f4f3ff', kart: '#ff8a1f', deux: '#fff1d8', trait: '#2f6bff', echarpe: '#45d08a', oreilles: 'pointe', queue: 'fine', museau: 'rond' },
  { nom: 'ours', poil: '#a9683c', clair: '#f5d7ae', kart: '#2878f0', deux: '#e8f5ff', trait: '#ffc53d', echarpe: '#ff5a4f', oreilles: 'ronde', museau: 'rond' },
  { nom: 'manchot', poil: '#2d3a78', clair: '#ffffff', kart: '#ffc21f', deux: '#fff9e4', trait: '#ff5a4f', echarpe: '#ff5a4f', oreilles: 'aucune', museau: 'bec' },
  { nom: 'koala', poil: '#9fb0c2', clair: '#eef4fa', kart: '#37b84d', deux: '#f3ffd9', trait: '#ffffff', echarpe: '#a06bff', oreilles: 'plume', museau: 'truffe' },
];

// coque le long de z : cles [z, demi-largeur, bas, haut], section en rectangle très arrondi
function coque(cles, coul, { x = 0, nu = 44, nv = 36, e = 3.2 } = {}) {
  const lu = (k, u) => { const t = u * (cles.length - 1), i = Math.min(cles.length - 2, Math.floor(t)), f = t - i, q = j => cles[borne(j, 0, cles.length - 1)][k], a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f); };
  nu = q(nu); nv = q(nv); const g = F.nappe((u0, v) => { const bout = u0 < 1e-6 || u0 > 1 - 1e-6 ? .001 : 1, u = borne((u0 * nu - 1) / (nu - 2)), t = v * 2 * PI, c = Math.cos(t) * bout, s = Math.sin(t) * bout, l = Math.max(.001, lu(1, u)), b = lu(2, u), h = lu(3, u), k = 2 / e; return [x + Math.sign(c) * Math.abs(c) ** k * l, (b + h) / 2 + Math.sign(s) * Math.abs(s) ** k * (h - b) / 2, lu(0, u)]; }, nu, nv);
  { const n = g.attributes.normal, w = nv + 1; for (let i = 0; i <= nu; i++) { const a = i * w, b = a + nv, m = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, m.x, m.y, m.z); n.setXYZ(b, m.x, m.y, m.z); } } const o = peint(g, '#fff', coul);
  // bande posée sur le dessus, d'un écart à l'autre, entre deux positions le long de la coque
  o.bande = (x0, x1, u0, u1, c, h = .006) => peint(nappe((u, v) => { const w = u0 + (u1 - u0) * u, X = x0 + (x1 - x0) * v, l = lu(1, w), b = lu(2, w), y = lu(3, w); return [x - X, (b + y) / 2 + Math.max(0, 1 - Math.abs(X / l) ** e) ** (1 / e) * (y - b) / 2 + h, lu(0, w)]; }, 40, 6), c); return o;
}
const sym = f => [-1, 1].flatMap(s => f(s)), nu = g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; };
const fondre = (L, m) => maille(L.map(nu), m);

// matières partagées par tous les karts
let M; const matieres = () => M ||= {
  laque: new THREE.MeshPhysicalMaterial({ vertexColors: true, side: 2, roughness: .32, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.1 }), chrome: mat({ roughness: .16, metalness: 1, envMapIntensity: 1.5 }), mat: mat({ roughness: .62 }), gomme: mat({ roughness: .88, envMapIntensity: .5 }), poil: mat({ roughness: .8, envMapIntensity: .45 }), oeil: mat({ roughness: .08, envMapIntensity: 1.4 }),
  verre: new THREE.MeshPhysicalMaterial({ color: '#bfe9ff', transparent: true, opacity: .42, roughness: .05, envMapIntensity: 1.6, side: 2, depthWrite: false }), flamme: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uC: { value: C('#49b6ff') } }, vertexShader: 'varying float y; uniform float uT; void main(){ y=uv.y; vec3 p=position; p.xy*=1.+.16*sin(uT*46.+p.z*9.); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }', fragmentShader: 'varying float y; uniform vec3 uC; void main(){ float a=pow(1.-y,1.4); gl_FragColor=vec4(mix(uC,vec3(1.,.96,.7),smoothstep(.5,.05,y)),min(1.,a*1.5)); }' }),
};

function roue(r, l, jante, trait) { // axe le long de x, face extérieure vers +x
  const G = new THREE.Group(), m = matieres(), a = l / 2, b = r * .58, p = [[b, -a * .8], [r * .8, -a], [r * .95, -a * .78], [r, -a * .4], [r, a * .4], [r * .95, a * .78], [r * .8, a], [b, a * .8]], T = [peint(lathe(p, 36).rotateZ(-PI / 2), '#2c2b3a', (c, x, y, z) => { const q = Math.hypot(y, z); if (q > r * .74 && q < r * .84 && Math.abs(x) > a * .85) c.set('#fff3df'); })];
  for (let i = 0; i < 16; i++) T.push(...[-1, 1].map(s => pose(peint(new THREE.BoxGeometry(l * .36, .03, r * .14), '#232230'), s * l * .2, 0, 0).translate(0, r * .995, 0).rotateX(i / 16 * 2 * PI + (s > 0 ? .19 : 0))));
  const J = [peint(lathe([[b * 1.02, -a * .7], [b * 1.02, a * .72], [b * .9, a * .8], [b * .84, a * .5], [.001, a * .42]], 32).rotateZ(-PI / 2), jante)]; for (let i = 0; i < 5; i++) J.push(peint(pave(a * .34, b * .8, b * .3, .03, 2), '#fff8ec').translate(a * .62, b * .46, 0).rotateX(i * PI * .4)); J.push(peint(boule(b * .3, 18, 12), trait).scale(.8, 1, 1).translate(a * .74, 0, 0));
  G.add(fondre(T, m.gomme), fondre(J, m.laque)); return G;
}

function carrosserie(p) {
  const m = matieres(), G = new THREE.Group(), a = C(p.kart), b = C(p.deux), t = C(p.trait), L = [], K = [], N = [];
  // coque centrale : nez rond, bande claire bordée d'un filet
  const nez = coque([[-1.22, .34, .32, .56], [-1.12, .55, .24, .7], [-.8, .62, .2, .74], [-.4, .64, .18, .66], [.1, .62, .18, .62], [.5, .57, .18, .74], [.9, .52, .18, .72], [1.26, .45, .19, .61], [1.52, .33, .22, .5], [1.64, .12, .3, .4]], (c, x, y) => { c.copy(a); if (y < .23) c.set('#34334a'); }, { nu: 60, nv: 48 });
  L.push(nez, nez.bande(-.16, .16, .56, .945, b), nez.bande(-.205, -.16, .56, .945, t), nez.bande(.16, .205, .56, .945, t));
  // pontons latéraux avec prise d'air
  for (const s of [-1, 1]) { const po = coque([[-.5, .1, .24, .46], [-.42, .2, .19, .55], [-.1, .25, .17, .6], [.28, .24, .17, .57], [.5, .17, .2, .48], [.56, .06, .27, .38]], c => c.copy(a), { x: s * .78, nu: 26, nv: 28 }); L.push(po, po.bande(-.11, .11, .12, .9, b)); for (let i = 0; i < 3; i++) N.push(pose(peint(pave(.03, .13, .05, .012, 1), '#34334a'), s * 1.02, .36, -.14 + i * .11, 0, 1, .35)); }
  // ailes avant au-dessus des roues, aileron arrière
  for (const s of [-1, 1]) L.push(peint(nappe((u, v) => { const g = -.85 + u * 2, q = v * 2 * PI, w = Math.max(0, 1 - (2 * u - 1) ** 6) ** .5, r = .425 + Math.sin(q) * .035 * w, x = Math.cos(q) * .19 * (.55 + .45 * w); return [s * .79 + x, .34 + Math.cos(g) * r - x * x * .5, .86 - Math.sin(g) * r]; }, 22, 16), a), pose(peint(pave(.24, .07, .09, .03, 2), '#34334a'), s * .56, .36, .86));
  L.push(peint(nappe((u, v) => { const x = u * 2 - 1, q = v * 2 * PI, e = Math.sin(q) * .045 * (1 + Math.cos(q) * .6); return [x * .86, 1.12 + x * x * .05 + e - Math.cos(q) * .05, -1.32 + Math.cos(q) * .2]; }, 24, 18), a, (c, x) => { if (Math.abs(x) < .3) c.copy(b); else if (Math.abs(x) < .35) c.copy(t); }));
  for (const s of [-1, 1]) { L.push(coque([[-1.56, .02, 1.02, 1.3], [-1.46, .045, 1, 1.38], [-1.25, .05, 1, 1.32], [-1.1, .02, 1.05, 1.2]], c => c.copy(t), { x: s * .87, nu: 12, nv: 16 })); K.push(peint(tube([[s * .34, .62, -1.02], [s * .36, .9, -1.16], [s * .36, 1.12, -1.3]], .035, 10, 8), '#e8ebf5')); }
  // numéro sur le nez : pastille blanche ; phares ronds
  for (const s of [-1, 1]) { K.push(pose(peint(new THREE.TorusGeometry(.115, .028, 10, 24), '#eef1fa'), s * .3, .54, 1.47, s * .3, 1, -.3)); N.push(pose(peint(boule(.11, 18, 12), '#fff7d8'), s * .3, .54, 1.455, s * .3, [1, 1, .6], -.3)); }
  // pare-chocs, échappements, moteur
  K.push(peint(tube([[-.62, .27, 1.24], [-.52, .25, 1.62], [-.2, .25, 1.82], [.2, .25, 1.82], [.52, .25, 1.62], [.62, .27, 1.24]], .05, 40, 10), '#f2f4fb'), peint(tube([[-.5, .3, -1.05], [-.42, .28, -1.36], [0, .28, -1.42], [.42, .28, -1.36], [.5, .3, -1.05]], .045, 30, 10), '#f2f4fb'));
  for (const s of [-1, 1]) { K.push(peint(tube([[s * .16, .6, -.86], [s * .3, .62, -1.05], [s * .34, .6, -1.25], [s * .34, .66, -1.46]], .065, 20, 14), '#f4f5fb'), pose(peint(lathe([[.065, 0], [.075, .05], [.115, .2], [.125, .22], [.1, .21], [.055, .04]], 20), '#ffffff', (c, x, y, z) => { if (Math.hypot(x, z) < .085 && y > .02) c.set('#3a3546'); }), s * .34, .655, -1.43, 0, 1, -PI / 2 + .25), pose(peint(new THREE.CylinderGeometry(.13, .13, .3, 18), '#cfd4e4'), s * .2, .74, -.86, 0, 1, 0, -s * .5)); for (let i = 0; i < 4; i++) K.push(pose(peint(new THREE.CylinderGeometry(.165, .165, .022, 18), '#aab1c9'), s * (.155 + i * .032), .66 + i * .055, -.86, 0, 1, 0, -s * .5)); L.push(pose(peint(boule(.12, 16, 10), t), s * .3, .92, -.86, 0, [1, .6, 1], 0, -s * .5)); }
  // siège, volant, colonne
  N.push(peint(nappe((u, v) => { const x = v * 2 - 1, y = u, l = .4 - .1 * Math.max(0, y - .55); return [x * l, .5 + y * .62, -.6 - y * .12 + x * x * .2]; }, 14, 14), '#3b3a55'), peint(nappe((u, v) => { const x = v * 2 - 1, y = u, l = .43 - .1 * Math.max(0, y - .55); return [-x * l, .48 + y * .67, -.65 - y * .12 + x * x * .2]; }, 14, 14), p.trait), peint(tube([[0, .5, .52], [0, .78, .27]], .03, 3, 8), '#3b3a55'));
  const volant = new THREE.Group(); volant.position.set(0, .8, .25); volant.rotation.x = -.75; const vi = new THREE.Group(); vi.add(fondre([peint(new THREE.TorusGeometry(.17, .032, 10, 28), '#34334a'), pose(peint(boule(.055, 12, 8), p.trait), 0, 0, 0, 0, [1, 1, .5]), ...[0, 1, 2].map(i => peint(pave(.03, .16, .02, .008, 1), '#e8ebf5').translate(0, .08, 0).rotateZ(PI / 3 + i * 2 * PI / 3))], m.mat)); volant.add(vi);
  const saute = new THREE.Mesh(nappe((u, v) => { const x = v * 2 - 1; return [x * .36 * (1 - u * .18), .66 + u * .26 - x * x * .05, .62 - u * .2 - x * x * .13]; }, 8, 16), m.verre);
  const feux = new THREE.Mesh(mergeGeometries(sym(s => [nu(pose(peint(boule(.075, 14, 10), '#ff2f45'), s * .47, .5, -1.17, 0, [1.3, .8, .5]))])), new THREE.MeshStandardMaterial({ color: '#ff3b4d', roughness: .25, emissive: '#ff1f35', emissiveIntensity: .35 }));
  // pastille du nez
  const pas = new THREE.Mesh(new THREE.CircleGeometry(.155, 32), new THREE.MeshStandardMaterial({ roughness: .35, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, map: toile(128, 128, g => { g.fillStyle = p.trait; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fill(); g.fillStyle = '#2b2a4a'; g.font = '900 82px Grandstander, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(PILOTES.indexOf(p) + 1, 64, 72); }) })); pas.position.set(0, .735, .93); pas.rotation.x = -PI / 2 + .16; pas.rotation.order = 'YXZ'; pas.scale.setScalar(.96);
  G.add(fondre(L, m.laque), fondre(K, m.chrome), fondre(N, m.mat), volant, saute, feux, pas); return { G, vi, feux };
}

function tete(p) {
  const m = matieres(), G = new THREE.Group(), T = [], O = [], poil = C(p.poil), cl = C(p.clair), noir = C(p.noir || '#2b2a3d'), R = .46, n = p.nom;
  // le visage est peint directement sur la tête
  const f = (c, k, e) => c.lerp(k, borne(e / .02 + .5)), min = Math.min, max = Math.max; // e : distance au bord du motif, positive dedans
  const face = (c, x, y, z) => { const X = Math.abs(x) / R, Y = y / R; if (z < 0) return;
    if (n === 'renard') f(c, cl, max(min(-.12 + X * .42 - Y, X - .1), -.35 - Y)); if (n === 'lapin') f(c, cl, min(-.15 - Y, .45 - X)); if (n === 'chat') { f(c, cl, min(-.05 - X * .15 - Y, .5 - X)); f(c, C('#53669c'), min(Y - .5, max(.06 - X, .055 - Math.abs(X - .225)))); }
    if (n === 'panda') f(c, noir, (1 - ((X - .43) ** 2 / .042 + (Y - .02 + (X - .43) * .5) ** 2 / .075)) * .12); if (n === 'grenouille') f(c, cl, -.12 + X * X * .2 - Y); if (n === 'manchot') f(c, cl, max((1 - ((X - .33) ** 2 / .13 + (Y - .02) ** 2 / .2)) * .17, min(.62 - X, -.05 - Y, Y + .8))); if (n === 'koala') f(c, cl, -.42 - Y); };
  { const W = 512, H = 256, c = C(0), t = toile(W, H, g => { const d = g.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = i / W * 2 * PI, b = j / H * PI; c.copy(poil); face(c, -Math.cos(a) * Math.sin(b) * R * 1.08, Math.cos(b) * R * .96, Math.sin(a) * Math.sin(b) * R); const h = c.getHex(); d.data.set([h >> 16, h >> 8 & 255, h & 255, 255], (j * W + i) * 4); } g.putImageData(d, 0, 0); }), o = new THREE.Mesh(boule(R, 56, 40).scale(1.08, .96, 1), new THREE.MeshStandardMaterial({ map: t, roughness: .8, envMapIntensity: .45 })); o.castShadow = o.receiveShadow = true; G.add(o); }
  // joues
  for (const s of [-1, 1]) T.push(pose(peint(boule(.075, 14, 10), '#ff9aa8'), s * .325, -.1, .335, s * .75, [1, .72, .35]));
  // yeux brillants
  const h = n === 'grenouille' ? .37 : .05, ex = n === 'grenouille' ? .25 : .19, ez = n === 'grenouille' ? .318 : .405; for (const s of [-1, 1]) { if (n === 'grenouille') T.push(pose(peint(boule(.185, 24, 18), poil), s * .25, .35, .12)), O.push(pose(peint(boule(.145, 24, 16), '#fff'), s * .25, .37, .185)); const y = n === 'grenouille' ? .375 : h; O.push(pose(peint(boule(.088, 22, 16), '#1d1a2e'), s * ex, y, ez, s * .3, [.86, 1.16, .5]), pose(peint(boule(.032, 12, 8), '#fff'), s * ex + .028, y + .042, ez + .037, 0, [1, 1, .5]), pose(peint(boule(.016, 8, 6), '#fff'), s * ex - .024, y - .036, ez + .04, 0, [1, 1, .5])); }
  const sourire = (y, z, l = .07) => O.push(peint(tube([[-l, y + .02, z - .012], [-l * .5, y - .015, z], [0, y + .008, z + .004], [l * .5, y - .015, z], [l, y + .02, z - .012]], .011, 16, 6), '#3a2433'));
  if (p.museau === 'fin') { T.push(pose(peint(boule(.17, 24, 16), cl, (c, x, y) => { if (y > .035) c.copy(poil); }), 0, -.13, .43, 0, [.95, .72, 1.25])); O.push(pose(peint(boule(.055, 14, 10), '#2b2135'), 0, -.075, .635, 0, [1.15, .85, .8])); sourire(-.185, .6, .055); }
  else if (p.museau === 'rond') { T.push(pose(peint(boule(.165, 24, 16), cl), 0, -.14, .39, 0, [1.12, .76, .72])); O.push(pose(peint(boule(.05, 14, 10), n === 'lapin' || n === 'chat' ? '#ff7f9d' : '#2b2135'), 0, -.085, .5, 0, [1.25, .85, .7])); sourire(-.175, .505); if (n === 'lapin') O.push(pose(peint(pave(.07, .07, .025, .012, 1), '#fff'), 0, -.215, .485)); if (n === 'chat') for (const s of [-1, 1]) for (const k of [-1, 1]) O.push(peint(tube([[s * .17, -.12 + k * .02, .44], [s * .38, -.1 + k * .055, .4]], .006, 3, 4), '#fff')); }
  else if (p.museau === 'truffe') { O.push(pose(peint(boule(.1, 20, 14), '#39364f'), 0, -.06, .455, 0, [.95, 1.35, .75])); sourire(-.24, .43, .06); }
  else if (p.museau === 'bec') T.push(pose(peint(boule(.12, 20, 12), '#ff9a1f'), 0, -.085, .46, 0, [1.1, .5, 1.15]), pose(peint(boule(.1, 20, 12), '#f07a12'), 0, -.13, .44, 0, [.95, .4, 1.05]));
  else { O.push(peint(tube([[-.21, -.05, .43], [-.11, -.125, .455], [0, -.145, .46], [.11, -.125, .455], [.21, -.05, .43]], .012, 20, 6), '#2f5a2a')); for (const s of [-1, 1]) O.push(pose(peint(boule(.012, 6, 5), '#2f5a2a'), s * .04, .06, .462)); }
  // lunettes de course relevées sur le front
  const nT = T.length, nO = O.length;
  const g = .27, B = p.trait === '#ffffff' ? p.kart : p.trait; if (n !== 'grenouille') T.push(peint(nappe((u, v) => { const a = u * 2 * PI, y = g + (v - .5) * .1 + Math.cos(a) * .06, r = Math.sqrt(Math.max(.01, 1 - (y / R / .96) ** 2)) * R * 1.02 + .008; return [-Math.sin(a) * r * 1.08, y, Math.cos(a) * r]; }, 48, 3), '#3b3a55')); if (n !== 'grenouille') for (const s of [-1, 1]) { T.push(pose(peint(new THREE.TorusGeometry(.105, .03, 10, 26), B), s * .13, .355, .335, s * .28, 1, -.72)); O.push(pose(peint(boule(.1, 20, 12), '#8fe0ff'), s * .13, .352, .33, s * .28, [1, 1, .32], -.72)); }
  const L1 = [T.splice(nT), O.splice(nO)];
  // oreilles
  const mob = []; const oreille = (s, L, x, y, z, rz) => { const o = fondre(L, m.poil); o.position.set(s * x, y, z); o.rotation.z = -s * rz; o.r0 = -s * rz; o.s = s; G.add(o); mob.push(o); };
  for (const s of [-1, 1]) {
    if (p.oreilles === 'pointe') { const f = (l, h, d, c, z) => peint(nappe((u, v) => { const a = v * 2 * PI, r = (1 - u) ** .8 * l; return [Math.sin(a) * r, u * h, Math.cos(a) * r * d + z]; }, 12, 20), c, n === 'renard' && c === p.poil ? (q, x, y) => { if (y > h * .62) q.set('#3a2733'); } : null); oreille(s, [f(.17, .36, .5, p.poil, 0), f(.11, .25, .3, n === 'chat' ? '#ffb3c7' : '#fff1e2', .058)], .27, .3, -.02, .38); }
    if (p.oreilles === 'ronde') oreille(s, [pose(peint(boule(.155, 20, 16), p.noir || p.poil), 0, .06, 0, 0, [1, 1, .6]), pose(peint(boule(.095, 16, 12), p.noir ? '#4a4862' : p.clair), 0, .055, .058, 0, [1, 1, .5])], .33, .31, -.03, .5);
    if (p.oreilles === 'longue') oreille(s, [peint(nappe((u, v) => { const a = v * 2 * PI, r = .1 * Math.sin(Math.min(1, u * 1.02) ** .75 * PI * .93 + .2); return [Math.sin(a) * r, u * .74, Math.cos(a) * r * .5 - u * u * .16]; }, 20, 18), p.poil), peint(nappe((u, v) => { const a = v * 2 * PI, r = .06 * Math.sin(u * PI); return [Math.sin(a) * r, .1 + u * .5, Math.cos(a) * r * .4 + .038 - (.1 + u * .5) ** 2 * .27]; }, 14, 12), '#ffb3cf')], .17, .36, -.06, .2);
    if (p.oreilles === 'plume') { const L = [pose(peint(boule(.2, 24, 18), p.poil), 0, 0, 0, 0, [1, 1, .55]), pose(peint(boule(.13, 18, 12), '#ffd3df'), -s * .01, -.01, .07, 0, [1, 1, .5])]; for (let i = 0; i < 8; i++) { const a = -.6 + i * .42; L.push(pose(peint(boule(.075, 12, 8), i % 2 ? p.clair : p.poil), s * Math.cos(a) * .16, Math.sin(a) * .16, .01)); } oreille(s, L, .47, .2, -.02, .15); }
  }
  if (n === 'manchot') T.push(...[-1, 0, 1].map(k => pose(peint(boule(.05, 10, 8), p.poil), k * .035, .49 - Math.abs(k) * .015, -.02, 0, [.55, 1.7, .55], -.3, -k * .4)));
  G.add(fondre(T, m.poil), fondre(O, m.oeil)); const lunettes = L1.map((l, i) => l.length ? fondre(l, i ? m.oeil : m.poil) : null).filter(Boolean); if (lunettes.length) G.add(...lunettes);
  const sculptee = teteSculptee(G, n === 'manchot' ? 'pingouin' : n, { garde: lunettes, taille: .475, leger: true, poils: 4 }); /* la tête sculptée est plus ronde derrière : la sangle, première forme des lunettes, en fait le tour au lieu d'y disparaître */ if (sculptee && lunettes[0] && !['grenouille', 'chat'].includes(n)) { const q = lunettes[0].geometry.attributes.position; for (let i = 0; i < 49 * 4; i++) { const k = borne(.15 - q.getZ(i) * 2.4, 0, 1); q.setX(i, q.getX(i) * (1 + .08 * k)); q.setZ(i, q.getZ(i) * (1 + .27 * k)); } q.needsUpdate = true; } return { G, mob, sculptee }; // avec le moteur Rust, la tête de Paf, sous les mêmes lunettes
}

export function creerKart(p, finesse = 1) {
  Q = finesse;
  const m = matieres(), g = new THREE.Group(), corps = new THREE.Group(), ca = carrosserie(p), te = tete(p), pil = new THREE.Group(), roues = []; g.add(corps); corps.add(ca.G, pil); pil.position.set(0, .5, -.3);
  // pilote : combinaison, bras, écharpe
  const co = C(p.kart).lerp(C('#fff'), .82), T = [pose(peint(boule(.3, 28, 20), co, (c, x, y, z) => { if (z > 0 && Math.abs(x) < .035) c.set(p.trait); }), 0, .22, 0, 0, [.98, 1.05, .84]), peint(lathe([[.13, .4], [.21, .46], [.22, .52], [.15, .57]], 24), p.echarpe)]; if (p.queue === 'touffe') T.push(peint(nappe((u, v) => { const a = v * 2 * PI, r = .19 * Math.sin(Math.min(1, u * .95 + .05) * PI) ** .75 + .01, x = .3 + u * .55 * .5; return [x + .2 * u + Math.sin(a) * r, .1 + u * .85, -.34 - u * .2 + Math.cos(a) * r]; }, 22, 18), p.poil, (c, x, y) => { if (y > .7) c.set('#fff6ea'); })); if (p.queue === 'fine') T.push(peint(tube([[.2, .1, -.25], [.45, .2, -.42], [.55, .55, -.5], [.45, .85, -.52], [.55, 1, -.55]], .05, 26, 10), p.poil, (c, x, y) => { if (Math.sin(y * 22) > .3) c.multiplyScalar(.72); }));
  pil.add(fondre(T, m.poil)); const bras = [-1, 1].map(s => { const b = new THREE.Group(); b.position.set(s * .26, .34, .06); const o = fondre([peint(tube([[0, 0, 0], [s * .07, -.09, .16], [-s * .04, -.02, .36]], .075, 12, 10), co), pose(peint(boule(.095, 16, 12), p.nom === 'panda' ? p.noir : p.poil), -s * .05, 0, .41)], m.poil); b.add(o); b.s = s; pil.add(b); return b; });
  te.G.position.set(0, .92, .02); te.G.scale.setScalar(1.06); pil.add(te.G);
  // pans de l'écharpe, animés par le vent
  const ge = new THREE.PlaneGeometry(.15, 1, 1, 10).translate(0, -.5, 0), me = new THREE.MeshStandardMaterial({ color: p.echarpe, side: 2, roughness: .75 }), pans = [-1, 1].map(s => { const o = new THREE.Mesh(ge.clone(), me); o.position.set(s * .1, .5, -.17); o.castShadow = true; o.s = s; pil.add(o); return o; });
  // roues : [x, rayon, largeur, z]
  for (const [x, r, l, z] of [[.79, .34, .3, .86], [-.79, .34, .3, .86], [.84, .42, .4, -.82], [-.84, .42, .4, -.82]]) { const pivot = new THREE.Group(), axe = roue(r, l, C(p.trait === '#ffffff' ? '#ffc53d' : p.trait), C(p.kart)), tourne = new THREE.Group(); if (x < 0) axe.rotation.y = PI; tourne.add(axe); pivot.add(tourne); pivot.position.set(x, r, z); g.add(pivot); roues.push({ pivot, tourne, r, x, z, avant: z > 0, y0: r }); }
  const gf = lathe([[.1, 0], [.13, .2], [.09, .6], [.001, 1.1]], 14).rotateX(-PI / 2), mf = m.flamme.clone(), flammes = [-1, 1].map(s => { const o = new THREE.Mesh(gf, mf); o.position.set(s * .34, .7, -1.6); o.rotation.x = .2; o.scale.setScalar(.001); o.visible = false; corps.add(o); return o; });
  return { g, corps, pil, tete: te.G, sculptee: te.sculptee, oreilles: te.mob, bras, volant: ca.vi, feux: ca.feux, roues, flammes, mf, pans, p, noms: { g, corps, pil, tete: te.G, sculptee: te.sculptee?.b.o, oreilles: te.mob, bras, volant: ca.vi, feux: ca.feux, pivots: roues.map(r => r.pivot), roues: roues.map(r => r.tourne), flammes, pans },
    // vent : 0 à 1 ; t : temps ; dev : courbe latérale
    ecoule(t, vent, dev) { for (const o of pans) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const u = -(-.0 + Math.floor(i / 2) / 10), l = -u * .62, k = Math.min(1, .12 + vent), w = Math.sin(t * 13 - l * 11 + o.s) * .09 * l * (.4 + vent * 1.6); a.setXYZ(i, (i % 2 ? .07 : -.07) + w * .9 - dev * l * .5 + o.s * l * .25, -l * (1 - k * .86) + w, -l * k); } a.needsUpdate = true; o.geometry.computeVertexNormals(); } } };
}
// portraits ronds pour le classement et la carte
export function portraits(R, env) {
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 10), c = document.createElement('canvas'), n = 112; c.width = c.height = n; S.environment = env; S.add(new THREE.HemisphereLight('#fff', '#ffd9c0', 1.6)); const l = new THREE.DirectionalLight('#fff', 2.4); l.position.set(-1, 2, 3); S.add(l); cam.position.set(.35, .16, 3); cam.lookAt(0, .07, 0);
  const cible = new THREE.WebGLRenderTarget(n, n, { samples: 4, colorSpace: THREE.SRGBColorSpace }), px = new Uint8Array(n * n * 4), x = c.getContext('2d');
  Q = .7; const r = PILOTES.map(p => { const t = tete(p); S.add(t.G); S.background = C(p.kart).lerp(C('#fff'), .3); R.setRenderTarget(cible); R.render(S, cam); R.readRenderTargetPixels(cible, 0, 0, n, n, px); S.remove(t.G); t.G.traverse(o => o.geometry?.dispose()); const d = x.createImageData(n, n); for (let y = 0; y < n; y++) for (let k = 0; k < n * 4; k++) { const v = px[(n - 1 - y) * n * 4 + k]; d.data[y * n * 4 + k] = k % 4 === 3 ? 255 : v; } x.putImageData(d, 0, 0); const i = new Image(); i.src = c.toDataURL(); return i; });
  R.setRenderTarget(null); cible.dispose(); return r;
}
