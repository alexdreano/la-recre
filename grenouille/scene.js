// Décor de « Plouf » : la rivière, ses rives fleuries, les nénuphars et la grenouille.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };

// l'horizon s'arrondit doucement (vue du jeu seulement, pas les ombres)
THREE.ShaderChunk.project_vertex += '\nif (projectionMatrix[2][3] < -.5) { mvPosition.y -= .0022 * mvPosition.z * mvPosition.z; gl_Position = projectionMatrix * mvPosition; }\n';
export const PAS = 4.3, FLEURS = [0xff8fb1, 0xffd45e, 0xffffff, 0xb79bff, 0xff8a66];
let DET = 3; // finesse des feuillages
const PI = Math.PI, LONG = 44, NB = 4, rnd = (a, b) => a + Math.random() * (b - a), C = c => new THREE.Color(c), V = (x, y, z) => new THREE.Vector3(x, y, z);
// une ambiance par couronne terminée : ciel haut, ciel bas, eau profonde, eau claire, soleil, lumière du ciel, lumière du sol, forces, nuit
const AMB = [
  ['#4fb0e8', '#fff0c4', '#0f9a94', '#7fe3d2', '#ffe3c0', '#dfe9ff', '#ffc9b0', 3.1, 1.15, 0],
  ['#2f8fe8', '#d3f2ff', '#0d86c4', '#6fdcf0', '#fff3d6', '#e2f3ff', '#c9e8b8', 3.4, 1.2, 0],
  ['#7a78d8', '#ffc37d', '#5f7fd0', '#ffb7a6', '#ffbf7a', '#ffd9c4', '#ff9f86', 3.3, 1.05, 0],
  ['#4a3f9e', '#ff9fb8', '#5a4bb0', '#c79bf0', '#ffb3b0', '#d5c4ff', '#d68fc4', 2.5, 1.1, .35],
  ['#141a52', '#5a62c4', '#141f6b', '#4f7fe0', '#a9c0ff', '#93a4ff', '#4a4aa0', 1.7, 1.2, 1],
].map(a => a.map(v => typeof v === 'string' ? C(v) : v));

const peint = (g, c, fn) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); const p = g.attributes.position, a = new Float32Array(p.count * 3), q = new THREE.Color(), b = C(c); for (let i = 0; i < p.count; i++) { q.copy(b); fn?.(q, p.getX(i), p.getY(i), p.getZ(i)); q.toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const pose = (g, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : V(...s))); return g; };

// boule de feuillage : normales arrondies, plus claire en haut
function touffe(x, y, z, r, haut, bas, det = DET) {
  const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, n = g.attributes.normal, k = rnd(0, 9); for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), d = 1 + .07 * Math.sin(a * 6 + k) * Math.sin(b * 7 + k) + .06 * Math.sin(c * 8 - k); n.setXYZ(i, a, b * .8 + .25, c); p.setXYZ(i, a * d, b * d * .84, c * d); }
  const h = C(haut), bb = C(bas), t = peint(g, haut, (q, a, b) => q.copy(bb).lerp(h, Math.min(1, Math.max(0, b * .62 + .5)))); return pose(t, x, y, z, 0, r);
}
function arbre(x, y, z, s, teinte) {
  const L = [], [h, b] = teinte, a = rnd(0, 7); const tr = new THREE.CylinderGeometry(.16, .32, 2.5, 7, 4); { const p = tr.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.sin(p.getY(i) * .9 + a) * .16); tr.computeVertexNormals(); } L.push(pose(peint(tr, '#8d5a52'), 0, 1.1, 0));
  for (let i = 0; i < 6; i++) { const w = a + i * 1.05, d = i ? 1.05 : 0; L.push(touffe(Math.cos(w) * d, 2.9 + (i ? rnd(-.35, .4) : .75), Math.sin(w) * d, i ? rnd(.85, 1.15) : 1.35, h, b)); } return pose(mergeGeometries(L), x, y, z, 0, s);
}
const VERTS = [['#b4e874', '#4fae6d'], ['#7fd9a4', '#2a9484']], ROSES = [['#ffe07a', '#f0a83e'], ['#d5f07c', '#7cc04f'], ['#9be3c0', '#3a9f94']];
const rive = (x, z) => { const d = Math.abs(x) - 7.4 - Math.sin(z / LONG * PI * 4 + (x > 0 ? 1 : 3)) * .7; return d < 0 ? d * .55 : Math.min(1, d * .55) + Math.max(0, d - 3) * .2 + (1 + Math.sin(z / LONG * PI * 6 + x * .3)) * Math.min(1, d * .15) * .8; };

function troncon(pont) {
  const L = [], pre = C('#a5dc79'), pre2 = C('#6cc48a'), sable = C('#ffe6bd');
  for (const s of [-1, 1]) {
    let g = new THREE.PlaneGeometry(34, LONG, 26, 30); g.rotateX(-PI / 2); g.translate(s * 22.4, 0, -LONG / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, rive(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    L.push(peint(g, '#fff', (q, x, y, z) => { q.copy(pre).lerp(pre2, .5 + .5 * Math.sin(x * .5 + z * .28)); q.lerp(sable, Math.max(0, Math.min(1, 1.25 - y * 1.6))); }));
    for (let i = 0; i < 9; i++) { const z = -(i + rnd(.1, .9)) * LONG / 9, x = s * (i % 3 ? rnd(10.6, 17) : rnd(18, 26)); L.push(arbre(x, rive(x, z) - .1, z, rnd(.95, 1.5), Math.random() < .55 ? ROSES[Math.random() * 3 | 0] : VERTS[Math.random() * 2 | 0])); }
    for (let i = 0; i < 9; i++) { const z = -rnd(1, LONG - 1), x = s * rnd(9.4, 14), v = VERTS[Math.random() * 2 | 0]; L.push(touffe(x, rive(x, z) + .15, z, rnd(.4, .8), ...v)); for (let k = 0; k < 5; k++) { const a = rnd(0, 7), b = x + Math.cos(a) * rnd(.6, 1.2), c = z + Math.sin(a) * rnd(.6, 1.2); L.push(pose(peint(new THREE.IcosahedronGeometry(.11, 1), FLEURS[(i + k) % 5]), b, rive(b, c) + .16, c)); } }
    for (let i = 0; i < 10; i++) { const z = -rnd(0, LONG), x = s * rnd(6.9, 8.2); const g2 = new THREE.IcosahedronGeometry(1, 2), n = rnd(0, 9), q = g2.attributes.position; for (let j = 0; j < q.count; j++) { const d = 1 + .1 * Math.sin(q.getX(j) * 3 + n) * Math.cos(q.getZ(j) * 4 + n); q.setXYZ(j, q.getX(j) * d, q.getY(j) * d, q.getZ(j) * d); } g2.computeVertexNormals(); L.push(pose(peint(g2, ['#d9d3e6', '#c5c3dd', '#efe2dc'][i % 3]), x, .02, z, rnd(0, 6), [rnd(.35, .8), rnd(.25, .5), rnd(.35, .8)])); }
    for (let i = 0; i < 7; i++) { const z = -rnd(0, LONG), x = s * rnd(6.5, 7.6); for (let k = 0; k < 6; k++) { const h = rnd(.9, 1.9), a = x + rnd(-.35, .35), b = z + rnd(-.35, .35), t = rnd(-.13, .13); L.push(pose(peint(new THREE.ConeGeometry(.045, h, 5), '#59b26a'), a, h / 2 - .1, b, 0, 1, 0, t)); if (k < 2) L.push(pose(peint(new THREE.CapsuleGeometry(.07, .26, 3, 8), '#a8644e'), a - t * h * .55, h - .1, b)); } }
  }
  if (pont) { // petit pont de bois
    const yo = x => 3.9 * Math.cos(x / 10.5 * PI / 2) + 1.3, N = 26; for (let i = 0; i < N; i++) { const x = -9.6 + (i + .5) * 19.2 / N, a = Math.atan((yo(x + .1) - yo(x - .1)) / .2); L.push(pose(peint(new THREE.BoxGeometry(.8, .16, 2.5), i % 2 ? '#d9a066' : '#cd9258'), x, yo(x), -24, 0, 1, 0, a)); for (const z of [-25.1, -22.9]) { L.push(pose(peint(new THREE.BoxGeometry(.86, .13, .15), '#a86f42'), x, yo(x) + .95, z, 0, 1, 0, a)); if (i % 3 === 1) L.push(pose(peint(new THREE.CylinderGeometry(.09, .09, 1.05, 8), '#a86f42'), x, yo(x) + .5, z), pose(peint(new THREE.SphereGeometry(.13, 10, 8), '#ffd45e'), x, yo(x) + 1.12, z)); } }
  }
  return mergeGeometries(L);
}

/* ── Plateformes ── */
function nenuphar() {
  const P = [], Cc = [], I = [], N = 56, K = 7, a0 = .2, c1 = C('#1f9a86'), c2 = C('#63cfa0'), c3 = C('#8ce8bb'); for (let k = 0; k <= K; k++) for (let i = 0; i <= N; i++) { const a = a0 + (2 * PI - 2 * a0) * i / N, r = k / K, y = .1 + Math.pow(r, 6) * .15 - (1 - r) * .02 + Math.cos(a * 9) * .012 * r; P.push(Math.sin(a) * r, y, Math.cos(a) * r); const q = c1.clone().lerp(c2, .25 + r * .6); if (Math.abs(((a * 9 / PI) % 2) - 1) > .86) q.lerp(c3, .1).offsetHSL(0, 0, .09); q.toArray(Cc, Cc.length); }
  for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { const a = k * (N + 1) + i, b = a + N + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.computeVertexNormals(); const h = g.clone().toNonIndexed(), t = g.toNonIndexed(), p = h.attributes.position, n = h.attributes.normal; for (let i = 0; i < p.count; i++) { p.setY(i, p.getY(i) - .07); n.setXYZ(i, p.getX(i), -.2, p.getZ(i)); } for (let i = 0; i < p.count; i++) h.attributes.color.setXYZ(i, .05, .3, .3); return mergeGeometries([h, t]);
}
const lathe = (pts, n = 40) => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), n);
export function lotus(c1 = '#ff8fb1', c2 = '#fff0f4', n = 8) { const L = [], A = C(c1), B = C(c2); for (const [m, r, o, h] of [[n, .5, .95, 0], [n - 2, .36, .55, .3]]) for (let i = 0; i < m; i++) { const g = new THREE.SphereGeometry(1, 10, 8); g.scale(.15, .05, .32); g.translate(0, 0, .3); const q = peint(g, c1, (k, x, y, z) => k.copy(B).lerp(A, Math.max(0, Math.min(1, z * 1.6)))); q.rotateX(-o * .75); q.rotateY((i + h * 1.7) / m * 2 * PI); q.translate(0, .02, 0); L.push(pose(q, 0, 0, 0, 0, r / .4)); } L.push(pose(peint(new THREE.SphereGeometry(.13, 12, 8), '#ffd45e'), 0, .13, 0)); return mergeGeometries(L); }
function champignon() { const L = [peint(lathe([[0, -.5], [.34, -.5], [.28, .1], [.36, .3]], 24), '#fff1df'), peint(lathe([[0, .26], [.7, .22], [.97, .28], [1, .4], [.86, .62], [.5, .8], [0, .86]], 40), '#ff6f61')]; for (const [a, r, s] of [[0, 0, .2], [.6, .62, .15], [1.9, .58, .19], [3.1, .66, .14], [4.2, .56, .17], [5.3, .68, .16]]) { const y = r ? .86 - r * r * .5 : .86; L.push(pose(peint(new THREE.SphereGeometry(1, 14, 8), '#fff6ea'), Math.cos(a) * r, y - .03, Math.sin(a) * r, 0, [s, .06, s], Math.sin(a) * r * .8, -Math.cos(a) * r * .8)); } return mergeGeometries(L); }
function barque() { const g = lathe([[0, -.16], [.62, -.16], [.92, .12], [1, .34], [.93, .36], [.84, .16], [.6, .06], [0, .06]], 44); return mergeGeometries([peint(g, '#e8a062', (q, x, y, z) => { if (y > .33) q.set('#fff1df'); else if (y > .1 && Math.hypot(x, z) > .85) q.set('#5b7be0'); }), pose(peint(new THREE.TorusGeometry(.98, .035, 8, 44), '#5b7be0'), 0, .3, 0, 0, 1, PI / 2)]); }

/* ── Grenouille : regarde vers +Z ── */
export function creerGrenouille() {
  const g = new THREE.Group(), corps = new THREE.Group(), std = (c, o) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .38, clearcoat: .55, clearcoatRoughness: .3, ...o }), vert = std('#8fe05a', { emissive: '#4a9a2a', emissiveIntensity: .12 }), fonce = std('#6cc845'), clair = std('#fbffd6', { emissive: '#ffffd0', emissiveIntensity: .12 }), boule = (r, m, x, y, z, sx = 1, sy = 1, sz = 1, p = corps) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 36, 26), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; p.add(o); return o; }; g.add(corps);
  // corps rond peint : ventre clair, dos à pois
  const cg = new THREE.SphereGeometry(1, 64, 48), pc = cg.attributes.position, cc = new Float32Array(pc.count * 3), a = C('#8fe05a'), b = C('#fbffd6'), d = C('#62bf40'), q = new THREE.Color(), pois = [[.1, .75, -.65, .2], [-.45, .5, -.74, .16], [.5, .42, -.75, .17], [.02, .25, -.97, .15], [-.62, .72, -.3, .12], [.62, .74, -.25, .12]]; for (let i = 0; i < pc.count; i++) { const x = pc.getX(i), y = pc.getY(i), z = pc.getZ(i), v = Math.max(0, Math.min(1, (z * 1.1 - y * .95 - .42 - x * x * .35) * 9)); q.copy(a); for (const [u, w, t, r] of pois) q.lerp(d, Math.max(0, Math.min(1, (r - Math.hypot(x - u, y - w, z - t)) * 22))); q.lerp(b, v).toArray(cc, i * 3); } cg.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  const tronc = new THREE.Mesh(cg, std('#ffffff', { vertexColors: true })); tronc.position.y = .56; tronc.scale.set(.62, .5, .55); tronc.castShadow = true; corps.add(tronc);
  // visage dessiné sur une calotte qui épouse le corps
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const vis = new THREE.Mesh(new THREE.SphereGeometry(1.012, 48, 24, PI * 1.5 - 1 - PI, 2, 1.05, 1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })); vis.scale.copy(tronc.scale); vis.position.copy(tronc.position); vis.rotation.y = 0; corps.add(vis);
  // gros yeux
  const noir = std('#1d2b3a', { roughness: .1 }), blanc = std('#ffffff', { roughness: .15, emissive: '#ffffff', emissiveIntensity: .15 }), lueur = new THREE.MeshBasicMaterial({ color: '#ffffff' }), ouverts = new THREE.Group(), fermes = new THREE.Group(), pup = []; corps.add(ouverts, fermes);
  for (const s of [-1, 1]) { boule(.215, vert, s * .3, 1.0, .12); boule(.17, blanc, s * .315, 1.03, .2, 1, 1, .9, ouverts); const p = new THREE.Group(); p.position.set(s * .315, 1.03, .2); boule(.112, noir, s * -.012, 0, .085, 1, 1.12, .75, p); boule(.036, lueur, -.035, .05, .158, 1, 1, .6, p); boule(.018, lueur, .038, -.03, .163, 1, 1, .6, p); ouverts.add(p); pup.push(p); const pa = new THREE.Mesh(new THREE.TorusGeometry(.105, .022, 10, 26, PI), noir); pa.position.set(s * .315, .985, .325); pa.rotation.x = -.1; fermes.add(pa); }
  // pattes arrière repliées, qui se déplient en l'air ; petites pattes avant
  const pattes = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .46, .34, -.12); boule(.25, vert, s * .06, -.02, .03, .78, .95, 1.25, p); for (const k of [-1, 0, 1]) boule(.1, fonce, s * .1 + k * .085, -.25, .32 - Math.abs(k) * .03, .7, .42, 1.25, p); boule(.12, fonce, s * .1, -.24, .15, .9, .5, 1.5, p); corps.add(p); return p; });
  const bras = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .36, .48, .36); const m = new THREE.Mesh(new THREE.CapsuleGeometry(.075, .24, 6, 14), vert); m.position.y = -.16; m.castShadow = true; p.add(m); for (const k of [-1, 0, 1]) boule(.058, fonce, k * .062, -.35, .05, 1, .7, 1.1, p); corps.add(p); return p; });
  let ex = ''; const face = e => {
    if (e === ex) return; ex = e; ouverts.visible = e === 'ok' || e === 'oups'; fermes.visible = !ouverts.visible; for (const p of pup) p.scale.setScalar(e === 'oups' ? .62 : 1); fermes.children.forEach(p => { p.scale.y = e === 'clin' ? .25 : 1; });
    c.clearRect(0, 0, 1024, 512); c.lineCap = c.lineJoin = 'round'; c.fillStyle = '#ff9fa0'; for (const x of [196, 828]) { c.beginPath(); c.ellipse(x, 150, 62, 38, 0, 0, 7); c.fill(); } c.strokeStyle = c.fillStyle = '#2c5a36'; c.lineWidth = 17;
    if (e === 'joie') { c.beginPath(); c.moveTo(372, 130); c.quadraticCurveTo(512, 158, 652, 130); c.quadraticCurveTo(640, 292, 512, 296); c.quadraticCurveTo(384, 292, 372, 130); c.fill(); c.save(); c.clip(); c.fillStyle = '#ff8b86'; c.beginPath(); c.ellipse(512, 290, 88, 62, 0, 0, 7); c.fill(); c.restore(); } else if (e === 'oups') { c.beginPath(); c.ellipse(512, 190, 44, 52, 0, 0, 7); c.fill(); } else { c.beginPath(); c.moveTo(318, 122); c.quadraticCurveTo(512, 262, 706, 122); c.stroke(); } tx.needsUpdate = true;
  }; face('ok');
  const mv = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide }), couronne = FLEURS.map((f, i) => { const m = new THREE.Mesh(lotus(f, '#ffffff', 7), mv), t = (i - 2) * .5; m.position.set(Math.sin(t) * .56, .6 + Math.cos(t) * .5, -.1); m.rotation.set(-.1, i, -t * .8, 'ZXY'); m.castShadow = true; m.scale.setScalar(0); corps.add(m); return m; });
  return { g, corps, pattes, bras, couronne, face, gorge(T) { const k = 1 + Math.sin(T * 5) * .012; tronc.scale.x = vis.scale.x = .62 * k; }, get ex() { return ex; } };
}

// libellule : vole vers -Z
function libellule() {
  const m = new THREE.Group(), std = (c, o) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .25, clearcoat: .8, ...o }), bl = std('#3f7bff'), cy = std('#36d1dc'), aj = (g, k, x, y, z) => { const q = new THREE.Mesh(g, k); q.position.set(x, y, z); q.castShadow = true; m.add(q); return q; };
  for (let i = 0; i < 7; i++) aj(new THREE.SphereGeometry(.15 - i * .012, 16, 12), i % 2 ? cy : bl, 0, i * .012, .25 + i * .19).scale.z = 1.35; aj(new THREE.SphereGeometry(.25, 22, 16), bl, 0, 0, 0).scale.set(1, .95, 1.25); for (const s of [-1, 1]) aj(new THREE.SphereGeometry(.17, 20, 14), std('#ff5d8f', { emissive: '#ff5d8f', emissiveIntensity: .25 }), s * .16, .08, -.32);
  const w = new THREE.Shape(); w.moveTo(0, 0); w.bezierCurveTo(.4, .3, 1.5, .34, 1.75, .06); w.bezierCurveTo(1.8, -.16, .6, -.16, 0, 0); const wg = new THREE.ShapeGeometry(w, 18).rotateX(-PI / 2), wm = new THREE.MeshPhysicalMaterial({ color: '#d8fbff', transparent: true, opacity: .55, roughness: .1, side: THREE.DoubleSide, depthWrite: false, emissive: '#9ff0ff', emissiveIntensity: .25 });
  m.ailes = []; for (const s of [-1, 1]) for (const [z, r] of [[-.02, .28], [.16, -.2]]) { const p = new THREE.Group(), q = new THREE.Mesh(wg, wm); p.scale.x = s; q.rotation.y = r; p.position.set(s * .1, .16, z); p.add(q); m.add(p); m.ailes.push(p); } m.scale.setScalar(1.15); return m;
}

export async function creerScene(root, leger = false) {
  DET = leger ? 2 : 3;
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping; root.prepend(R.domElement);
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(48, 1, .1, 900); S.fog = new THREE.Fog(0xffffff, 34, 118); const A = AMB[0].map(v => v.clone?.() ?? v); let but = 0;
  const hemi = new THREE.HemisphereLight(), sol = new THREE.DirectionalLight(); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -20, right: 20, top: 22, bottom: -16, near: 1, far: 70 }); sol.shadow.normalBias = .05; sol.shadow.bias = -.0004; S.add(hemi, sol, sol.target);
  const U = { uT: { value: 0 }, uHaut: { value: A[0] }, uBas: { value: A[1] }, uProf: { value: A[2] }, uClair: { value: A[3] }, uSol: { value: A[4] }, uNuit: { value: 0 }, uRonds: { value: Array.from({ length: 10 }, () => V(0, 0, -99)) }, uCoul: { value: Array.from({ length: 10 }, () => new THREE.Vector4(1, 1, 1, 0)) } };
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(600, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform vec3 uHaut,uBas,uSol,uProf; uniform float uT,uNuit;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);} float fb(vec2 p){return n(p)*.55+n(p*2.1)*.28+n(p*4.3)*.17;}
    void main(){ vec3 v=normalize(d); float y=v.y+.12; vec3 c=mix(uBas,uHaut,smoothstep(.0,.55,y)); vec3 s=normalize(vec3(-.34,.2,-1.)); float a=dot(v,s); c+=uSol*(pow(max(a,0.),24.)*.32); c=mix(c,mix(uSol,vec3(1.),.55),smoothstep(.9925,.9935,a));
      vec2 p=v.xz/(abs(v.y)+.24)*1.5; float k=smoothstep(.5,.78,fb(p*1.3+uT*.012))*smoothstep(.02,.2,y); c=mix(c,mix(vec3(1.),uSol,.35),k*mix(.85,.22,uNuit));
      if(uNuit>.01){ vec2 q=vec2(atan(v.x,-v.z)*60.,v.y*70.); float e=h(floor(q)); vec2 f=fract(q)-.5; c+=step(.965,e)*smoothstep(.28,.0,length(f))*uNuit*smoothstep(.05,.3,y)*(.6+.4*sin(uT*2.+e*400.)); }
      float az=atan(v.x,-v.z); for(int i=0;i<3;i++){ float o=float(i); float m=.085-o*.034+(.042-o*.007)*sin(az*(3.+o*2.)+o*2.1)+.014*sin(az*(9.+o*4.)+o); c=mix(c,mix(uBas,mix(uHaut,uProf,.25+o*.2),.34+o*.13),smoothstep(m+.002,m-.002,y-.04)); }
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); ciel.frustumCulled = false; S.add(ciel);
  const me = new THREE.MeshStandardMaterial({ roughness: .3 }); me.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = `varying vec3 vM; uniform float uT; uniform vec3 uProf,uClair,uBas,uHaut,uSol; uniform vec3 uRonds[10]; uniform vec4 uCoul[10];
      vec2 hh(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
      float maille(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),o=.5+.4*sin(uT*.7+6.28*hh(i+g)); float d=length(g+o-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } return b-a; }
      ` + s.fragmentShader.replace('#include <color_fragment>', `float bord=abs(vM.x); vec2 q=vM.xz+vec2(sin(vM.z*.5+uT)*.2,uT*.55); float lo=smoothstep(60.,8.,length(vM-cameraPosition)); float m=maille(q*.62); float on=0.; vec3 peint=vec3(0.); float pa=0.; for(int i=0;i<10;i++){ float t=uT-uRonds[i].z; if(t<3.){ float d=length(vM.xz-uRonds[i].xy), f=uCoul[i].w, k=1.-t/3., R=.8+t*(1.6+f*1.5); on+=(smoothstep(.15,.0,abs(d-R))+smoothstep(.1,.0,abs(d-R*.68))*.6+smoothstep(.07,.0,abs(d-R*.42))*.4)*k*k; float a=smoothstep(R,R-1.4,d)*smoothstep(0.,R,d+R*.35)*k*k*f*1.5; peint+=uCoul[i].rgb*a; pa+=a; } } pa=min(pa,1.);
        diffuseColor.rgb=mix(uProf,uClair,smoothstep(2.,8.,bord)*.75+.14*sin(vM.z*.11)+.1); diffuseColor.rgb=mix(diffuseColor.rgb,peint/max(pa,.001),min(pa,.88)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(uClair,vec3(1.),.5),(smoothstep(.13,.02,m)*.27*lo)+min(1.,on)*.75);`)
      .replace('#include <opaque_fragment>', `vec3 vv=normalize(cameraPosition-vM); float fr=pow(1.-max(vv.y,0.),3.2); outgoingLight=mix(outgoingLight,mix(uBas,uHaut,.25),fr*.72); float ec=smoothstep(.985,1.,sin(vM.x*3.1+sin(vM.z*1.7+uT*1.3)*2.)*sin(vM.z*4.3-uT*2.1+sin(vM.x*2.3)*1.7)); outgoingLight+=uSol*ec*.8*lo;\n#include <opaque_fragment>`); };
  const eau = new THREE.Mesh(new THREE.PlaneGeometry(40, 190, 10, 95).rotateX(-PI / 2), me); eau.receiveShadow = true; eau.frustumCulled = false; S.add(eau);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), bouts = Array.from({ length: NB }, (_, i) => { const m = new THREE.Mesh(troncon(i === 1), mat); m.castShadow = m.receiveShadow = true; m.position.z = 14 - i * LONG; m.frustumCulled = false; S.add(m); return m; });
  // boutons de fleurs flottants, qui s'allument le soir
  const lum = new THREE.MeshStandardMaterial({ color: '#fff0a8', emissive: '#ffd24a', emissiveIntensity: .3, roughness: .6 }), lg = new THREE.SphereGeometry(.3, 20, 14).scale(1, 1.2, 1), lants = new THREE.InstancedMesh(lg, lum, 16), lsoc = new THREE.InstancedMesh(new THREE.CylinderGeometry(.5, .42, .12, 20), new THREE.MeshStandardMaterial({ color: '#2f9e80' }), 16), LP = Array.from({ length: 16 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * rnd(5.7, 6.4), z: -i * 11 - rnd(0, 5), a: rnd(0, 6) })); for (const m of [lants, lsoc]) { m.castShadow = true; m.frustumCulled = false; S.add(m); }
  // pétales le jour, lucioles la nuit
  const NP = 120, pet = new THREE.InstancedMesh(new THREE.CircleGeometry(.055, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true }), NP), PP = Array.from({ length: NP }, () => ({ x: rnd(-12, 12), y: rnd(0, 9), z: rnd(-34, 8), a: rnd(0, 7), s: rnd(.6, 1.3) })); pet.frustumCulled = false; S.add(pet); const rose = C(0xfffbe6), luc = C(0xfff3a0);
  const NG = 160, gou = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ roughness: .3 }), NG), GP = Array.from({ length: NG }, () => ({ t: 0 })); for (let i = 0; i < NG; i++) gou.setColorAt(i, luc); gou.frustumCulled = false; S.add(gou); let gi = 0; const o = new THREE.Object3D(), blanc = C('#ffffff');
  const geo = { feuille: nenuphar(), barque: barque(), champi: champignon() }, gf = FLEURS.map(f => lotus(f)), mp = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: THREE.DoubleSide });
  const ombre = new THREE.Mesh(new THREE.CircleGeometry(.62, 32).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x0d4f4a, transparent: true, opacity: .28, depthWrite: false })); ombre.renderOrder = 2; S.add(ombre);
  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#ffffffee'); q.addColorStop(.22, '#ffffff88'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })(), gl = new THREE.SphereGeometry(.13, 18, 14);
  const rosé = new THREE.MeshStandardMaterial({ color: '#ff6f8f', roughness: .3 }), langue = new THREE.Mesh(new THREE.CylinderGeometry(.045, .055, 1, 12), rosé), bout = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), rosé); langue.visible = bout.visible = false; S.add(langue, bout);
  // carpes qui remontent la rivière avec la grenouille
  const NK = 9, kg = (() => { const s = new THREE.Shape(); s.moveTo(0, .75); s.bezierCurveTo(.3, .6, .3, .1, .08, -.5); s.lineTo(.3, -.95); s.quadraticCurveTo(0, -.75, -.3, -.95); s.lineTo(-.08, -.5); s.bezierCurveTo(-.3, .1, -.3, .6, 0, .75); return new THREE.ShapeGeometry(s, 14).rotateX(-PI / 2); })(), koi = new THREE.InstancedMesh(kg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .42, depthWrite: false }), NK), KP = Array.from({ length: NK }, (_, i) => ({ x: rnd(-4.5, 4.5), z: -i * 5, v: rnd(2.6, 4.4), a: rnd(0, 6), s: rnd(.6, 1.15) })); KP.forEach((_, i) => koi.setColorAt(i, C(['#ff7a45', '#fff4e6', '#ffb03a'][i % 3]))); koi.frustumCulled = false; koi.renderOrder = 1; S.add(koi);
  let T = 0, ri = 0; const taille = () => { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }; taille(); addEventListener('resize', taille);
  return {
    R, S, cam, ombre, U,
    ambiance(n, net) { but = n % AMB.length; if (net) AMB[but].forEach((v, i) => v.isColor ? A[i].copy(v) : A[i] = v); },
    plateforme(type, r) { const m = new THREE.Mesh(geo[type], mp); m.scale.set(r, type === 'feuille' ? 1.15 : r * .9, r); m.castShadow = m.receiveShadow = true; if (type === 'feuille') m.rotation.y = rnd(0, 6.3); S.add(m); return m; },
    fleur(i) { const m = new THREE.Mesh(gf[i], mp); m.castShadow = true; m.scale.setScalar(1.25); S.add(m); return m; },
    rond(x, z, coul, force = 0) { ri = (ri + 1) % 10; U.uRonds.value[ri].set(x, z, T); const q = C(coul || '#ffffff'); U.uCoul.value[ri].set(q.r, q.g, q.b, force); },
    luciole(coul) { const m = new THREE.Group(), b = new THREE.Mesh(gl, new THREE.MeshBasicMaterial({ color: C(coul).lerp(blanc, .55) })), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: coul, transparent: true, depthWrite: false, fog: false })); h.scale.setScalar(1.25); m.add(b, h); m.halo = h; S.add(m); return m; },
    libellule() { const m = libellule(); S.add(m); return m; },
    langue(de, a, k) { langue.visible = bout.visible = k > 0; if (!langue.visible) return; o.position.copy(de).lerp(a, k); bout.position.copy(o.position); langue.position.copy(de).add(o.position).multiplyScalar(.5); langue.scale.set(1, Math.max(.01, de.distanceTo(o.position)), 1); langue.quaternion.setFromUnitVectors(V(0, 1, 0), o.position.sub(de).normalize()); },
    gouttes(x, y, z, n, f = 1, coul) { for (let i = 0; i < n; i++) { gi = (gi + 1) % NG; const a = rnd(0, 7), v = rnd(.6, 2.4) * f; Object.assign(GP[gi], { x, y, z, vx: Math.cos(a) * v, vy: rnd(2, 5) * f, vz: Math.sin(a) * v, t: rnd(.5, .95), s: rnd(.04, .1) }); gou.setColorAt(gi, coul ? C(coul) : blanc); } gou.instanceColor.needsUpdate = true; },
    tick(dt, x, z) {
      T += dt; U.uT.value = T; const k = 1 - Math.exp(-dt * 1.1); AMB[but].forEach((v, i) => v.isColor ? A[i].lerp(v, k) : A[i] += (v - A[i]) * k); U.uNuit.value = A[9]; S.fog.color.copy(A[1]).lerp(A[0], .12); sol.color.copy(A[4]); sol.intensity = A[7] * 1.2; hemi.color.copy(A[5]); hemi.groundColor.copy(A[6]); hemi.intensity = A[8] * 1.5; lum.emissiveIntensity = .25 + A[9] * 2.2;
      ciel.position.copy(cam.position); eau.position.z = Math.round(z / 2) * 2 - 76; sol.target.position.set(0, 0, z - 5); sol.position.set(-11, 19, z + 3); for (const b of bouts) if (b.position.z - LONG > z + 14) b.position.z -= NB * LONG;
      LP.forEach((l, i) => { if (l.z > z + 12) l.z -= 176; o.position.set(l.x, .42 + Math.sin(T * 1.4 + l.a) * .04, l.z); o.rotation.set(Math.sin(T + l.a) * .05, l.a, Math.cos(T * 1.2 + l.a) * .05); o.scale.setScalar(1); o.updateMatrix(); lants.setMatrixAt(i, o.matrix); o.position.y -= .36; o.updateMatrix(); lsoc.setMatrixAt(i, o.matrix); }); lants.instanceMatrix.needsUpdate = lsoc.instanceMatrix.needsUpdate = true;
      pet.material.color.copy(rose).lerp(luc, A[9]); PP.forEach((p, i) => { p.a += dt; p.y -= dt * p.s * .7 * (1 - A[9]); p.x += (Math.sin(p.a) * .5 + .25 * (1 - A[9])) * dt; if (p.y < 0) p.y = 9; if (p.x > 12) p.x = -12; if (p.z > z + 9) p.z -= 42; o.position.set(p.x, p.y, p.z); o.rotation.set(p.a * 1.6, p.a, p.a * .4); o.scale.setScalar(p.s * (1 - A[9] * .45 + A[9] * .35 * Math.sin(p.a * 3))); o.updateMatrix(); pet.setMatrixAt(i, o.matrix); }); pet.instanceMatrix.needsUpdate = true;
      KP.forEach((p, i) => { p.a += dt; p.z -= p.v * dt; const w = Math.sin(p.a * .8) * .5; p.x += Math.max(-4.6, Math.min(4.6, p.x - Math.sin(w) * p.v * dt)) - p.x; if (p.z > z + 9) p.z = z - rnd(30, 44); if (p.z < z - 48) p.z = z + 8; o.position.set(p.x, .03, p.z); o.rotation.set(0, w + Math.sin(p.a * 7) * .13, 0); o.scale.set(p.s * (1 + Math.sin(p.a * 7) * .06), 1, p.s); o.updateMatrix(); koi.setMatrixAt(i, o.matrix); }); koi.instanceMatrix.needsUpdate = true; mp.emissive.copy(A[3]).multiplyScalar(A[9] * .3);
      GP.forEach((p, i) => { if (p.t > 0) { p.t -= dt; p.vy -= 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; o.position.set(p.x, p.y, p.z); o.scale.setScalar(p.s * Math.min(1, p.t * 5)); } else o.scale.setScalar(0); o.updateMatrix(); gou.setMatrixAt(i, o.matrix); }); gou.instanceMatrix.needsUpdate = true;
    },
    destroy() { removeEventListener('resize', taille); R.dispose(); R.forceContextLoss(); R.domElement.remove(); },
  };
}
