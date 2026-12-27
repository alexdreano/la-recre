// Le jardin autour du potager : gazon tondu en damier, muret, haie fleurie, massifs, allée, arrosoir, lanternes, arbres.
import { THREE, PI, C, U, rnd, pick, clamp, toile, piece, souder, galet, tour, boule, tube, feuille, mat, verni, maille, semis, vent, jeter } from './formes.js';

export function creerJardin(W, H, leger) {
  const g = new THREE.Group(), hw = W / 2, hh = H / 2, dens = leger ? .5 : 1, bord = (x, z) => Math.max(Math.abs(x) - hw, Math.abs(z) - hh), vc = (o = {}) => mat({ vertexColors: true, side: 2, ...o });
  const ajoute = m => (g.add(m), m);

  /* ── Sol ── */
  const N = 48, damier = toile(W * N, H * N, (c, w, h) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { c.fillStyle = (x + y) % 2 ? '#62b248' : '#4b9d3d'; c.fillRect(x * N, y * N, N, N); } for (let i = 0; i < W * H * 60; i++) { c.fillStyle = pick(['#8fd4601c', '#4a9a3822', '#a6e07018']); c.fillRect(Math.random() * w, Math.random() * h, 3, 7); } });
  const sol = ajoute(new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-PI / 2), mat({ map: damier, roughness: 1 }))); sol.receiveShadow = true;
  const T = 60, K = 1024 / T, plan = toile(1024, 1024, c => {
    c.fillStyle = '#5fae4a'; c.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 5000; i++) { c.fillStyle = pick(['#6cbc5230', '#4a9a4430', '#7cc85a28']); c.beginPath(); c.arc(Math.random() * 1024, Math.random() * 1024, rnd(2, 9), 0, 7); c.fill(); }
    const cadre = (d, k, e) => { c.strokeStyle = k; c.lineWidth = e * K; c.lineJoin = 'round'; c.strokeRect(512 - (hw + d) * K, 512 - (hh + d) * K, 2 * (hw + d) * K, 2 * (hh + d) * K); }; cadre(2.4, '#5d4636', 4.6); cadre(6, '#f0d9bd', 2.3); cadre(6, '#f7e6cf', 1.9);
    for (let i = 0; i < 5200; i++) { const x = rnd(-hw - 8, hw + 8), z = rnd(-hh - 8, hh + 8), d = bord(x, z); if (d < 5 || d > 7) continue; c.fillStyle = pick(['#e2c4a4', '#fff4e4', '#d8b896', '#efd3c4']); c.beginPath(); c.arc(512 + x * K, 512 + z * K, rnd(.8, 2.4), 0, 7); c.fill(); }
  });
  const loin = ajoute(new THREE.Mesh(new THREE.PlaneGeometry(T, T).rotateX(-PI / 2), mat({ map: plan, roughness: 1 }))); loin.position.y = -.03; loin.receiveShadow = true;
  const pre = ajoute(new THREE.Mesh(new THREE.CircleGeometry(170, 40).rotateX(-PI / 2), mat({ color: '#5fae4a', roughness: 1 }))); pre.position.y = -.09;

  /* ── Gazon ── */
  const brin = (() => { const p = []; for (let i = 0; i < 4; i++) { const a = i * 1.7, x = Math.sin(a) * .09, z = Math.cos(a) * .09, l = .022, h = .15 + (i % 3) * .035, dx = Math.cos(a) * l, dz = -Math.sin(a) * l; p.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x * 1.8, h, z * 1.8); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); return b; })(), herbe = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let i = 0; i < 26 * dens; i++) herbe.push({ p: [x - hw + rnd(0, 1), 0, y - hh + rnd(0, 1)], r: [0, rnd(0, 6), 0], s: rnd(.7, 1.15), c: (x + y) % 2 ? pick(['#6cbb4c', '#78c755', '#62b046']) : pick(['#52a540', '#489a3a', '#5aae46']) });
  ajoute(semis(brin, vent(mat({ side: 2, roughness: 1 }), .9, true), herbe));
  const haute = []; for (let i = 0; i < 3600 * dens; i++) { const x = rnd(-hw - 16, hw + 16), z = rnd(-hh - 16, hh + 11), d = bord(x, z); if (d < 7.1) continue; haute.push({ p: [x, -.03, z], r: [0, rnd(0, 6), 0], s: rnd(1.6, 3), c: pick(['#6cbc52', '#7ccb5c', '#5aa948']) }); } ajoute(semis(brin, vent(mat({ side: 2, roughness: 1 }), .5, true), haute));

  /* ── Muret : la limite, bien claire sur le gazon ── */
  const pierre = (() => { const b = new THREE.BoxGeometry(1, 1, 1, 6, 6, 6), p = b.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const q = v.clone().clampScalar(-.36, .36), d = v.clone().sub(q); if (d.lengthSq() > 0) d.setLength(.14); q.add(d); p.setXYZ(i, q.x, q.y, q.z); } b.computeVertexNormals(); return b; })(), pierres = [], TON = ['#fff1e2', '#f6dfd0', '#e9e4f2', '#ffe6da', '#dfe3f0', '#f9ead9'];
  const rang = (lon, y, h, ep, dec, pose) => { let a = -lon / 2 - dec; while (a < lon / 2 - .02) { const l = Math.min(rnd(.85, 1.45), lon / 2 - a); if (l > .2) pierres.push(pose(a + l / 2, y, [l - .03, h, ep], pick(TON))); a += l; } };
  for (const s of [-1, 1]) for (const [y, h, e, d] of [[.17, .36, .62, 0], [.45, .24, .74, .4]]) {
    rang(W + 1.5, y, h, e, d, (a, y, sc, c) => ({ p: [a, y, s * (hh + .4)], r: [rnd(-.03, .03), rnd(-.02, .02), 0], s: [sc[0] * 1.0, sc[1], sc[2]], c }));
    rang(H + .1, y, h, e, d, (a, y, sc, c) => ({ p: [s * (hw + .4), y, a], r: [0, PI / 2 + rnd(-.02, .02), rnd(-.03, .03)], s: sc, c })); }
  ajoute(semis(pierre, mat({ roughness: .85 }), pierres, { ombre: true }));

  /* ── Haie fleurie : derrière le muret, sauf devant nous où ce sont des fleurs basses ── */
  const coeur = mat({ color: '#2d6e38', roughness: 1 }), HH = 1.15; const bloc = (w, d, x, z) => { const m = maille(new THREE.BoxGeometry(w, HH - .1, d), coeur); m.position.set(x, HH / 2 - .05, z); g.add(m); };
  bloc(W + 3.6, .8, 0, -hh - 1.4); for (const s of [-1, 1]) bloc(.8, H + 2.6, s * (hw + 1.4), -.3);
  const feuilles = [], fleurs = [], surHaie = f => { const Lh = W + 3.8, Lc = H + 2.8, t = Math.random() * (Lh + 2 * Lc), dessus = Math.random() < .5, u = rnd(-.48, .48), y = dessus ? HH + rnd(-.04, .05) : rnd(.15, HH), e = dessus ? u : pick([-.47, .47]); if (t < Lh) f(t - Lh / 2, y, -hh - 1.4 + e, dessus, 0, Math.sign(e)); else { const s = t < Lh + Lc ? -1 : 1; f(s * (hw + 1.4) + e, y, rnd(-Lc / 2, Lc / 2) - .3, dessus, 1, Math.sign(e)); } };
  for (let i = 0; i < 7600 * (leger ? .6 : 1); i++) surHaie((x, y, z, d, c, s) => feuilles.push({ p: [x, y, z], r: d ? [rnd(-.9, .2), rnd(0, 6), rnd(-.5, .5)] : [rnd(-1.3, -.2), c ? s * PI / 2 + rnd(-.8, .8) : (s > 0 ? 0 : PI) + rnd(-.8, .8), 0], s: rnd(.8, 1.35), c: pick(['#3f9444', '#57ad4c', '#2f7f3d', '#6cc055', '#48a047']) }));
  ajoute(semis(feuille(.24, .17, .25, leger ? 2 : 4), mat({ side: 2, roughness: .75 }), feuilles, { ombre: !leger }));
  const rose = souder([...Array.from({ length: 5 }, (_, i) => piece(boule(.1, 6, 4), '#ffffff', { p: [Math.sin(i * 1.257) * .1, 0, Math.cos(i * 1.257) * .1], s: [1, .55, 1] })), ...Array.from({ length: 3 }, (_, i) => piece(boule(.075, 6, 4), '#ffe9f2', { p: [Math.sin(i * 2.1) * .045, .05, Math.cos(i * 2.1) * .045] }))]);
  for (let i = 0; i < 210 * dens + 60; i++) surHaie((x, y, z, d, c, s) => fleurs.push({ p: [x, y + .04, z], r: d ? [rnd(-.3, .3), 0, rnd(-.3, .3)] : c ? [0, 0, -s * 1.1] : [s * 1.1, 0, 0], s: rnd(.8, 1.4), c: pick(['#ff5f9e', '#ff86b8', '#ffffff', '#ff4f7f', '#ffb3d2']) })); ajoute(semis(rose, vc({ side: 0 }), fleurs, { ombre: true }));

  /* ── Massifs ── */
  const tige = (h, n) => souder([piece(tube([[0, 0, 0], [.02, h * .5, .01], [0, h, 0]], .03, 5, 5), '#4f9f45'), ...Array.from({ length: n }, (_, i) => piece(feuille(h * .62, .2, .25), '#4fa552', { p: [0, .02, 0], r: [-1.05, i * 2.3, 0], bas: '#3b8443' }))]);
  const especes = {
    tulipe: { h: 1.35, tige: tige(1.35, 3), fl: souder([piece(new THREE.LatheGeometry([[0, 0], [.13, .02], [.21, .1], [.24, .2], [.2, .4], [.15, .46]].map(p => new THREE.Vector2(...p)), 12), '#fff', { bas: '#e8d2d2' }), ...[0, 1, 2].map(i => piece(feuille(.5, .32, -.2), '#fff', { p: [Math.sin(i * 2.09) * .13, .02, Math.cos(i * 2.09) * .13], r: [-1.42, i * 2.09, 0], bas: '#f0d8d8' }))]), coul: ['#ff4f6d', '#ff8a3c', '#ff6fb0', '#a65cf0', '#fff4ea', '#ff3b4e'] },
    marguerite: { h: .62, tige: tige(.62, 2), fl: souder([...Array.from({ length: 11 }, (_, i) => piece(feuille(.27, .12, .1), '#fff', { r: [-.12, i / 11 * 2 * PI, 0] })), piece(boule(.095, 10, 7), '#ffc21f', { p: [0, .03, 0], s: [1, .6, 1] })]), coul: ['#ffffff', '#ffffff', '#ffeaf4'] },
    allium: { h: 1.75, tige: tige(1.75, 2), fl: souder([piece(boule(.2, 12, 9), '#c8b8e8', { p: [0, .1, 0] }), ...Array.from({ length: 46 }, (_, i) => { const y = 1 - 2 * (i + .5) / 46, r = Math.sqrt(1 - y * y), a = i * 2.4; return piece(new THREE.TetrahedronGeometry(.08), '#fff', { p: [Math.sin(a) * r * .28, .1 + y * .28, Math.cos(a) * r * .28] }); })]), coul: ['#a86bff', '#8a63ff', '#cf8cff', '#6f8bff'] },
    cosmos: { h: .95, tige: tige(.95, 2), fl: souder([...Array.from({ length: 7 }, (_, i) => piece(feuille(.3, .24, .12), '#fff', { r: [-.3, i / 7 * 2 * PI, 0], bas: '#ffe0ee' })), piece(boule(.075, 10, 7), '#ffd23e', { p: [0, .03, 0] })]), coul: ['#6fb8ff', '#ff8fc4', '#5a9cff', '#ffa0cf'] },
  }, noms = Object.keys(especes), plants = Object.fromEntries(noms.map(n => [n, []])), alea = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return s - Math.floor(s); };
  for (let i = 0; i < 1500 * (leger ? .62 : 1); i++) {
    const x = rnd(-hw - 4.6, hw + 4.6), z = rnd(-hh - 4.6, hh + 4.4), d = bord(x, z), devant = z > hh; if (d < (devant ? 1 : 2) || d > 4.6) continue; if (x < -hw + 2.2 && z < -hh - 1.6 && x > -hw - 3.4) continue; // la place de l'arrosoir
    const a = Math.floor((x + rnd(-.5, .5)) / 2.6), b = Math.floor((z + rnd(-.5, .5)) / 2.6), q = alea(a, b), n = devant ? d < 2.4 ? 'marguerite' : 'cosmos' : d < 2.7 ? pick(['cosmos', 'marguerite']) : q < .5 ? 'tulipe' : q < .72 ? 'allium' : 'cosmos', L = especes[n].coul; plants[n].push({ p: [x, 0, z], r: [rnd(-.09, .09), rnd(0, 6), rnd(-.09, .09)], s: rnd(.8, 1.15), c: L[alea(b, a + 9) * L.length | 0] });
  }
  // des feuilles basses couvrent la terre
  const bas = []; for (let i = 0; i < 1500 * (leger ? .6 : 1); i++) { const x = rnd(-hw - 4.7, hw + 4.7), z = rnd(-hh - 4.7, hh + 4.7), d = bord(x, z); if (d < (z > hh ? .95 : 1.9) || d > 4.75) continue; bas.push({ p: [x, 0, z], r: [0, rnd(0, 6), 0], s: rnd(.7, 1.3), c: pick(['#4a9a48', '#5cae50', '#3b8a45', '#74bf5c']) }); }
  ajoute(semis(souder([0, 1, 2, 3, 4].map(i => piece(feuille(.42, .24, .2), '#ffffff', { p: [0, .03, 0], r: [-.5 - (i % 2) * .3, i * 1.257, 0], bas: '#b8c8b0' }))), vc(), bas, { ombre: !leger }));
  for (let i = 0; i < 240 * dens; i++) { const x = rnd(-hw - 15, hw + 15), z = rnd(-hh - 14, hh + 8); if (bord(x, z) > 7.4) plants[pick(['marguerite', 'cosmos', 'tulipe'])].push({ p: [x, 0, z], r: [0, rnd(0, 6), 0], s: rnd(.8, 1.2), c: pick(['#ffffff', '#ff9ac8', '#ffffff', '#ff6f7f', '#9ab8ff']) }); }
  for (const n of noms) { const e = especes[n], l = plants[n]; ajoute(semis(e.tige, vent(vc(), .035), l.map(({ c, ...o }) => o))); e.fl.translate(0, e.h, 0); ajoute(semis(e.fl, vent(vc({ roughness: .6 }), .035), l, { ombre: true })); }

  /* ── Objets ── */
  const arrosoir = (() => { const a = new THREE.Group(), m = verni({ vertexColors: true, side: 2, roughness: .3 }), b = '#2f7fe0', c = '#1f5cb8';
    a.add(maille(souder([piece(tour([[0, 0], [.85, 0], [.88, .08], [.8, .9], [.72, 1.35], [.66, 1.4]], 36), b, { bas: c }), piece(new THREE.TorusGeometry(.86, .05, 8, 36).rotateX(PI / 2), '#ffffff', { p: [0, .1, 0] }), piece(new THREE.TorusGeometry(.7, .05, 8, 36).rotateX(PI / 2), '#ffffff', { p: [0, 1.38, 0] }), piece(tube([[.7, .35, 0], [1.2, .6, 0], [1.65, 1.35, 0], [1.85, 1.6, 0]], .13, 18, 10), b), piece(tour([[.12, 0], [.34, .22], [.3, .27], [0, .3]], 24), '#ffffff', { p: [1.8, 1.54, 0], r: [0, 0, -.7] }), piece(tube([[-.72, .4, 0], [-1.35, .7, 0], [-1.25, 1.5, 0], [-.6, 1.5, 0]], .075, 20, 9), '#ffffff'), piece(tube([[-.62, 1.4, 0], [-.4, 2, 0], [.4, 2, 0], [.62, 1.4, 0]], .07, 20, 9), '#ffffff')]), m)); a.position.set(-hw - .4, 0, -hh - 3.2); a.rotation.y = -.45; a.scale.setScalar(1.15); return a; })(); g.add(arrosoir);
  const lampes = new THREE.MeshStandardMaterial({ color: '#fff3dc', emissive: '#ffb14a', emissiveIntensity: 0, roughness: .5 }), poteau = mat({ color: '#e9e4f2' }), lueurs = [];
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const p = maille(new THREE.CylinderGeometry(.34, .4, .8, 20), poteau), l = maille(boule(.4, 24, 18), lampes), t = maille(new THREE.ConeGeometry(.4, .24, 20), mat({ color: '#ff5f7f' })); l.scale.y = .92; p.position.set(x * (hw + .45), .4, z * (hh + .45)); l.position.set(x * (hw + .45), 1.12, z * (hh + .45)); t.position.set(x * (hw + .45), 1.54, z * (hh + .45)); const e = new THREE.PointLight('#ffab4a', 0, 11, 1.7); e.position.set(x * (hw - .2), 2, z * (hh - .2)); lueurs.push(e); g.add(p, l, t, e); }

  /* ── Au loin : arbres ronds et collines ── */
  const touffe = galet(leger ? 3 : 7, (x, y, z) => 1 + .055 * Math.sin(x * 9 + z * 4) * Math.sin(y * 8 + 1) + .04 * Math.sin(x * 17 + y * 13) * Math.sin(z * 19)), houppes = [], troncs = [];
  const arbre = (x, z, h, k) => { troncs.push({ p: [x, h * .3, z], s: [h * .07, h * .6, h * .07], c: '#8a6248' }); for (const [a, b, c, r] of [[0, .72, 0, .3], [.2, .58, .08, .22], [-.2, .6, -.06, .23], [.04, .6, .2, .22], [-.05, .93, 0, .2]]) houppes.push({ p: [x + a * h, b * h, z + c * h], r: [0, rnd(0, 6), 0], s: r * h, c: pick(k) }); };
  const VERTS = ['#4fa04c', '#62b355', '#3f8f4a'], CERIS = ['#ffa9cb', '#ffbcd8', '#ff93bd'], BLEU = ['#3f9a78', '#4fae88']; for (let i = 0; i < 17; i++) { const a = i / 16, x = -hw - 24 + a * (W + 48), z = -hh - rnd(12, 24); arbre(x, z, rnd(7, 12), i % 4 === 1 ? CERIS : i % 3 ? VERTS : BLEU); } for (const s of [-1, 1]) for (let i = 0; i < 4; i++) arbre(s * (hw + rnd(11, 18)), -hh + i * 6 - 5, rnd(5.5, 9), i === 1 ? CERIS : VERTS);
  ajoute(semis(touffe, mat({ roughness: 1 }), houppes, { ombre: false })); ajoute(semis(new THREE.CylinderGeometry(.8, 1.2, 1, 10), mat(), troncs));
  ajoute(semis(boule(1, 40, 20), mat({ roughness: 1 }), [[-60, -95, 52, 7, '#74bf6c'], [10, -115, 70, 8, '#86cc80'], [80, -100, 55, 7.5, '#6ab872'], [-120, -60, 50, 7, '#7ec878'], [125, -40, 48, 6.5, '#7ec878']].map(([x, z, r, h, c]) => ({ p: [x, -4, z], s: [r, h, r], c })), { recoit: false }));
  return { g, W, H, lampes, lueurs, jeter: () => jeter(g) };
}
