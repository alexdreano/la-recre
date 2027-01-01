// Petits animaux ronds qui vivent dans les décors : ils respirent, clignent des yeux, tournent la tête.
import { THREE, G, Batch, oiseaux } from './decor.js';

const E = {
  lapin: { c: '#f3e3d3', v: '#fffaf4', o: (B, c) => { for (const s of [-1, 1]) { B.add(G.sph(.055, 16, 12), c, { p: [s * .062, .22, -.02], s: [.72, 2.3, .5], r: [-.12, 0, -s * .16] }); B.add(G.sph(.038, 12, 10), '#ffb3b8', { p: [s * .064, .225, .008], s: [.6, 2.2, .3], r: [-.12, 0, -s * .16] }); } }, q: (B, c) => B.add(G.sph(.07, 14, 10), '#ffffff', { p: [0, .13, -.2] }) },
  renard: { c: '#e2783a', v: '#fff4e6', o: (B, c) => { for (const s of [-1, 1]) { B.add(G.cone(.062, .13, 18), c, { p: [s * .09, .165, -.01], r: [-.1, 0, -s * .3] }); B.add(G.cone(.036, .085, 14), '#4a2a26', { p: [s * .09, .16, .022], r: [-.02, 0, -s * .3] }); } }, q: (B, c) => { B.add(G.sph(.1, 18, 14), c, { p: [.16, .12, -.14], s: [.85, .85, 1.7], r: [-.5, .8, 0] }); B.add(G.sph(.07, 14, 12), '#fff4e6', { p: [.27, .2, -.02], s: [.85, .85, 1.1], r: [-.5, .8, 0] }); } },
  chat: { c: '#f0a860', v: '#fff3e2', o: (B, c) => { for (const s of [-1, 1]) { B.add(G.cone(.055, .105, 16), c, { p: [s * .092, .155, -.01], r: [0, 0, -s * .34] }); B.add(G.cone(.032, .07, 12), '#ffb0a8', { p: [s * .09, .15, .02], r: [.05, 0, -s * .34] }); } }, q: (B, c) => B.add(G.tube([[0, .06, -.16], [.14, .05, -.2], [.23, .12, -.12], [.24, .22, -.08]], .032, 24, 10), c) },
  ours: { c: '#a8714a', v: '#e8c79c', o: (B, c) => { for (const s of [-1, 1]) { B.add(G.sph(.052, 16, 12), c, { p: [s * .108, .125, -.01] }); B.add(G.sph(.032, 12, 10), '#e8c79c', { p: [s * .108, .125, .03] }); } } },
  ecureuil: { c: '#b8633a', v: '#fbe6cd', o: (B, c) => { for (const s of [-1, 1]) B.add(G.cone(.036, .11, 14), c, { p: [s * .075, .165, -.01], r: [0, 0, -s * .16] }); }, q: (B, c) => { B.add(G.sph(.1, 18, 14), c, { p: [0, .2, -.2], s: [.75, 1.7, .9], r: [.15, 0, 0] }); B.add(G.sph(.09, 18, 14), '#cf7c4c', { p: [0, .38, -.25], s: [.8, .9, 1], r: [.1, 0, 0] }); } },
};
const oeil = (O, x, y, z, r) => { O.add(G.sph(r, 16, 12), '#150c14', { p: [x, y, z], s: [1, 1.12, .6] }); };
export function bete(g, genre, x, y, z, s = 1, ry = 0, o = {}) {
  const A = E[genre], c = o.c || A.c, v = o.v || A.v, corps = new Batch(), tete = new Batch(), yeux = new Batch(), lum = new Batch();
  corps.add(G.sph(.17, 26, 20), c, { p: [0, .15, -.03], s: [1, 1.02, 1.06] }); corps.add(G.sph(.12, 20, 16), v, { p: [0, .145, .062], s: [.95, 1.1, .75] }); A.q?.(corps, c);
  for (const q of [-1, 1]) { corps.add(G.sph(.048, 14, 10), c, { p: [q * .085, .035, .125], s: [1, .75, 1.45] }); corps.add(G.sph(.038, 14, 10), c, { p: [q * .098, .185, .105], s: [.9, 1.5, .9], r: [-.5, 0, q * .3] }); }
  tete.add(G.sph(.155, 30, 22), c, { s: [1.08, .96, .98] }); tete.add(G.sph(.075, 20, 14), v, { p: [0, -.048, .105], s: [1.25, .8, .75] }); tete.add(G.sph(.017, 12, 8), genre === 'lapin' ? '#ff8f9a' : '#2a171c', { p: [0, -.02, .163], s: [1.3, .9, .8] }); A.o(tete, c);
  for (const q of [-1, 1]) { oeil(yeux, q * .066, .018, .131, .029); lum.add(G.sph(.0095, 8, 6), '#ffffff', { p: [q * .066 + .009, .031, .149] }); lum.add(G.sph(.005, 8, 6), '#ffffff', { p: [q * .066 - .009, .006, .150] }); tete.add(G.sph(.027, 12, 8), '#ff9a94', { p: [q * .108, -.034, .104], s: [1, .62, .4], r: [0, q * .75, 0] }); }
  const R = new THREE.Group(), T = new THREE.Group(), Y = new THREE.Group(), b = corps.mesh(), ph = x * 7 + z * 3; Y.add(yeux.mesh(), lum.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.4, 1.4, 1.4) }))); T.add(tete.mesh(), Y); T.position.set(0, .385, .03); R.add(b, T); R.position.set(x, y, z); R.rotation.y = ry; R.scale.setScalar(s); R.traverse(m => { m.userData.ombre = m.isMesh; });
  R.userData.tick = t => { const r = Math.sin(t * 2 + ph), k = Math.sin(t * .31 + ph) + Math.sin(t * .53 + ph * 2); b.scale.set(1 + r * .012, 1 - r * .012, 1 + r * .012); T.position.y = .385 - r * .004; T.rotation.set(.06 * Math.sin(t * .7 + ph), .34 * Math.tanh(k * 1.6) + (o.vers || 0), .10 * Math.sin(t * .43 + ph)); const w = (t * .37 + ph) % 1.9; Y.scale.y = w > 1.84 ? .08 : 1; Y.position.y = w > 1.84 ? .016 : 0; R.position.y = y + (o.saut ? Math.max(0, Math.sin(t * 5 + ph)) * .07 * (Math.sin(t * .6 + ph) > .75 ? 1 : 0) : 0); };
  R.userData.an = ['bete', y, ph, o.vers || 0, o.saut ? 1 : 0]; g.push(R); return R;
}
// canard ou cygne qui glisse sur l'eau, crabe qui se balade, tortue marine
export function mobile(g, genre, f) {
  const B = new Batch(), oe = (x, y, z, r) => { for (const q of [-1, 1]) { B.add(G.sph(r, 12, 10), '#150c14', { p: [q * x, y, z] }); B.add(G.sph(r * .35, 6, 5), '#ffffff', { p: [q * x * 1.12, y + r * .4, z + r * .75] }); } };
  if (genre === 'canard') { B.add(G.sph(.2, 24, 18), '#fff6e2', { p: [0, .08, 0], s: [.85, .7, 1.25] }); B.add(G.cone(.09, .16, 14), '#fff6e2', { p: [0, .16, -.26], r: [-.9, 0, 0] }); B.add(G.sph(.12, 22, 16), '#fff6e2', { p: [0, .3, .16] }); B.add(G.sph(.05, 14, 10), '#ff9f3f', { p: [0, .27, .29], s: [1.1, .45, 1.1] }); for (const q of [-1, 1]) B.add(G.sph(.12, 16, 12), '#ffe9c4', { p: [q * .14, .12, -.02], s: [.4, .65, 1.2] }); oe(.062, .33, .255, .02); }
  if (genre === 'crabe') { B.add(G.sph(.15, 24, 16), '#ff7a5a', { p: [0, .12, 0], s: [1.3, .72, .9] }); for (const q of [-1, 1]) { B.add(G.tube([[q * .15, .12, .05], [q * .26, .16, .1], [q * .27, .25, .12]], .024, 10, 8), '#ff7a5a'); B.add(G.sph(.062, 16, 12), '#ff6448', { p: [q * .27, .3, .12], s: [.8, 1, .7] }); for (let i = 0; i < 3; i++) B.add(G.tube([[q * .13, .1, -.07 + i * .06], [q * .24, .13, -.1 + i * .08], [q * .29, 0, -.12 + i * .1]], .014, 8, 6), '#f0644a'); B.add(G.cyl(.012, .012, .09, 8), '#ff7a5a', { p: [q * .055, .25, .06] }); B.add(G.sph(.034, 14, 10), '#ffffff', { p: [q * .055, .3, .065] }); B.add(G.sph(.02, 10, 8), '#150c14', { p: [q * .055, .302, .09] }); } }
  if (genre === 'tortue') { B.add(G.sph(.24, 28, 18), '#4fa38a', { p: [0, .05, 0], s: [1, .55, 1.2], f: (c, v) => { if (Math.abs(Math.sin(v.x * 26) * Math.sin(v.z * 22)) < .22) c.set('#9fe0b8'); } }); B.add(G.sph(.21, 20, 12), '#ffe6b0', { p: [0, .0, 0], s: [1, .35, 1.2] }); B.add(G.sph(.1, 20, 16), '#8fd6a0', { p: [0, .08, .36] }); oe(.056, .11, .43, .02); for (const q of [-1, 1]) { B.add(G.sph(.12, 14, 10), '#8fd6a0', { p: [q * .27, .02, .14], s: [1.5, .2, .65], r: [0, q * .5, q * -.25] }); B.add(G.sph(.08, 12, 8), '#8fd6a0', { p: [q * .17, 0, -.28], s: [1.1, .22, .9] }); } }
  const m = B.mesh(); m.userData.an = [genre]; m.userData.tick = t => f(m, t); g.push(m); return m;
}

// qui vit où ; h(x, z) donne la hauteur du sol
const nage = (r, v, d, x0, z0, y, e = .5) => (m, t) => { const a = t * v + d; m.position.set(x0 + Math.cos(a) * r, y + Math.sin(t * 1.4 + d) * .02, z0 + Math.sin(a) * r * e); m.rotation.y = -a + (v > 0 ? 0 : Math.PI); };
const BETES = {
  hiver: (g, h) => { bete(g, 'renard', -1.15, h(-1.15, -1.5), -1.5, 1, .5); bete(g, 'lapin', 1.15, h(1.15, -1.7), -1.7, .8, -.5, { c: '#f7f7fc', v: '#ffffff', saut: 1 }); },
  printemps: (g, h) => { bete(g, 'lapin', -1.2, h(-1.2, -1.5) + .02, -1.5, 1.05, .5, { saut: 1 }); bete(g, 'lapin', -.82, h(-.82, -1.95) + .02, -1.95, .75, .2, { c: '#c99a74', v: '#f6e3cc', saut: 1 }); oiseaux(g, { y: 8, z: -30, c: '#ffffff', n: 5 }); },
  ete: (g, h) => { mobile(g, 'crabe', (m, t) => { const u = Math.sin(t * .5) + .2 * Math.sin(t * 1.3); m.position.set(-1.15 + u * .22, h(-1.15, -1.25) + Math.abs(Math.sin(t * 9)) * .008, -1.25); m.rotation.y = .3; }).userData.an.push(h(-1.15, -1.25)); oiseaux(g, { y: 7, z: -34, c: '#ffffff', n: 7, s: .6 }); },
  automne: (g, h) => { bete(g, 'ecureuil', -1.12, h(-1.12, -1.35), -1.35, .95, .5, { saut: 1 }); bete(g, 'renard', 1.35, h(1.35, -2), -2, 1.1, -.5); oiseaux(g, { y: 8.5, z: -32, c: '#8a5a3c', n: 9 }); },
  halloween: (g, h) => { bete(g, 'chat', 1.0, h(1.0, -1.5), -1.5, 1.1, -.45, { c: '#3a2c50', v: '#5a4878' }); },
  valentin: (g, h) => { bete(g, 'lapin', -1.05, h(-1.05, -1.5), -1.5, 1, .45, { c: '#fff1ee', v: '#ffffff', saut: 1 }); },
  noel: g => { bete(g, 'chat', -1.35, .03, -2.1, 1.15, .5); },
  anniv: (g, h) => { bete(g, 'ours', -1.25, h(-1.25, -1.6), -1.6, 1.15, .5); bete(g, 'lapin', 1.3, h(1.3, -1.7), -1.7, 1, -.5, { saut: 1 }); },
  manga: g => { bete(g, 'chat', -1.3, .01, -1.7, 1.05, .5, { c: '#fff3ea', v: '#ffffff' }); },
  sirenes: g => { mobile(g, 'tortue', (m, t) => { const a = t * .13; m.position.set(-.6 + Math.cos(a) * 2.7, 2.1 + Math.sin(t * .5) * .2, -4.6 + Math.sin(a) * 1.3); m.rotation.set(.1 * Math.sin(t), -a, .2 * Math.sin(t * .6)); m.scale.set(1.2, 1.2, 1.2); }); },
  conte: (g, h) => { bete(g, 'lapin', -1.15, h(-1.15, -1.5) + .02, -1.5, 1, .5, { c: '#e6d6f4', v: '#ffffff', saut: 1 }); bete(g, 'ecureuil', 1.25, h(1.25, -1.8), -1.8, 1, -.5); },
  france: g => { bete(g, 'chat', -1.0, .01, -1.25, 1, .5, { c: '#8d8aa0', v: '#ece8f0' }); oiseaux(g, { y: 9, z: -34, c: '#8f88a8', n: 5 }); },
  japon: (g, h) => { bete(g, 'renard', -1.1, h(-1.1, -1.5), -1.5, 1.1, .45, { c: '#f4ece2', v: '#ffffff' }); },
  patissiere: g => { bete(g, 'ours', -1.3, .01, -1.6, 1.05, .5, { c: '#c98a5a' }); },
  heroine: g => { bete(g, 'chat', -1.2, .01, -1.4, 1.05, .5, { c: '#f0a050' }); },
  pirates: g => { bete(g, 'chat', -1.15, .01, -1.5, 1.05, .5, { c: '#c98a52' }); oiseaux(g, { y: 6.5, z: -30, c: '#ffffff', n: 5, s: .6 }); },
};
export function peupler(id, g) {
  if (!BETES[id]) return; const sol = g.find(m => m.isMesh && m.geometry.type === 'RingGeometry'), P = sol?.geometry.attributes.position;
  BETES[id](g, (x, z) => { if (!P) return 0; let b = 9, y = 0; for (let i = 0; i < P.count; i++) { const d = (P.getX(i) - x) ** 2 + (P.getZ(i) - z) ** 2; if (d < b) { b = d; y = P.getY(i); } } return y; });
}
