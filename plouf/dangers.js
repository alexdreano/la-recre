// Ce qui complique la traversée : frelon (se gobe), plante carnivore (s'évite), brochet (bondit hors de l'eau).
import { THREE, mergeGeometries, PI, C, borne, doux, peint, pose, lathe, nappe } from './formes.js';

const unir = L => mergeGeometries(L.map(g => g.index ? g.toNonIndexed() : g)), boule = (r, c, x, y, z, s = 1, fn) => pose(peint(new THREE.SphereGeometry(r, 24, 18), c, fn), x, y, z, 0, s);

/* ── Frelon : il fait face à la grenouille, sourcils froncés ── */
export function frelon(mat) {
  const L = [boule(.36, '#ffc21f', 0, 0, -.3, [1, .95, 1.5], (q, x, y, z) => { if (Math.sin(z * 21 + 1) > .1) q.set('#2a1a1c'); }), boule(.27, '#3a2422', 0, .04, .22), boule(.27, '#ffb01c', 0, .06, .52, [1.1, 1, .9]), pose(peint(new THREE.ConeGeometry(.07, .3, 12), '#2a1a1c'), 0, -.03, -.93, 0, 1, -PI / 2)];
  for (const s of [-1, 1]) L.push(boule(.115, '#ffffff', s * .14, .1, .7), boule(.06, '#1b1420', s * .12, .08, .79), pose(peint(new THREE.CapsuleGeometry(.032, .17, 4, 8), '#2a1a1c'), s * .15, .23, .76, 0, 1, 0, PI / 2 + s * .5), pose(peint(new THREE.CapsuleGeometry(.018, .24, 4, 8), '#2a1a1c'), s * .13, .4, .58, 0, 1, .3, -s * .4));
  const corps = unir(L), w = new THREE.Shape(); w.moveTo(0, 0); w.bezierCurveTo(.2, .3, .85, .4, .95, .1); w.bezierCurveTo(.95, -.15, .3, -.14, 0, 0);
  const wg = new THREE.ShapeGeometry(w, 14).rotateX(-PI / 2), wm = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .6, roughness: .15, side: THREE.DoubleSide, depthWrite: false, emissive: '#ffffff', emissiveIntensity: .2 });
  return () => { const m = new THREE.Group(), b = new THREE.Mesh(corps, mat); b.castShadow = true; m.add(b); m.ailes = [-1, 1].map(s => { const p = new THREE.Group(), q = new THREE.Mesh(wg, wm); p.scale.x = s; p.position.set(s * .1, .26, .1); q.rotation.y = .25; p.add(q); m.add(p); return p; }); return m; };
}

/* ── Plante carnivore : deux mâchoires à charnière, bordées de dents ── */
export function carnivore(mat, feuille, matF) {
  const rouge = C('#ff2f5e'), sombre = C('#8d0f3a'), pt = (u, v, e) => { const a = v * PI, x = Math.sin(a) * u * .98; return [x, .12 - .34 * Math.sin(PI * borne(x)) * (1 - u * .4) - e, -Math.cos(a) * u * .9]; };
  const L = [peint(nappe((u, v) => pt(u, v, 0), 14, 26), '#fff', (q, x, y, z) => { q.copy(sombre).lerp(rouge, doux(.1, .75, Math.hypot(x, z))); if (Math.sin(x * 19) * Math.sin(z * 17) > .72) q.set('#ffb3c4'); }), peint(nappe((u, v) => pt(u, v, .07), 14, 26), '#8fdc3c', (q, x) => q.lerp(C('#3f9a3a'), borne(1 - x)))];
  for (let i = 1; i < 11; i++) { const a = i / 11 * PI; L.push(pose(peint(new THREE.ConeGeometry(.065, .36, 10), '#fff8dc'), Math.sin(a) * .99, .26, -Math.cos(a) * .91, 0, 1, 0, .25)); }
  const mach = unir(L), pied = unir([peint(lathe([[0, -.4], [.24, -.4], [.3, .05], [.16, .26], [0, .3]], 24), '#3f9a3a')]);
  return () => { const m = new THREE.Group(), aj = (g, k, p = m) => { const q = new THREE.Mesh(g, k); q.castShadow = q.receiveShadow = true; p.add(q); return q; }; aj(feuille, matF).scale.set(.95, .8, .95); aj(pied, mat); m.mach = [1, -1].map(s => { const p = new THREE.Group(); p.position.y = .28; p.rotation.y = s > 0 ? 0 : PI; const q = new THREE.Group(); p.add(q); aj(mach, mat, q); m.add(p); return q; }); return m; };
}

/* ── Brochet : museau vers +X, l'aileron dépasse de l'eau avant le bond ── */
export function brochet(mat) {
  const dos = C('#1f8f8a'), flanc = C('#5fd6b0'), ventre = C('#fff3cf'), nag = (pts, x, y, z, rx = 0) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.quadraticCurveTo(...p); return pose(peint(new THREE.ExtrudeGeometry(s, { depth: .04, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 10 }), '#ff7a3c', (q, a, b) => q.lerp(C('#ffc14d'), borne(b * 1.2))), x, y, z, 0, 1, rx); };
  const corps = peint(nappe((u, v) => { const a = v * 2 * PI, r = .4 * Math.sin(PI * borne(.06 + u * .94)) ** .62 * (1 - .5 * doux(.62, 1, u)) + .035, x = -1.15 + u * 2.35; return [x, Math.sin(a) * r * .95, Math.cos(a) * r * .72]; }, 40, 28), '#fff', (q, x, y, z) => { q.copy(flanc).lerp(dos, doux(-.02, .24, y)).lerp(ventre, doux(-.02, -.2, y)); if (y > -.08 && x < .55 && Math.sin(x * 13 + z * 3) * Math.sin(y * 17 + x * 4) > .45) q.lerp(C('#d9ffb0'), .7); });
  const L = [corps, nag([[-.3, 0], [-.35, .55, -.65, .6], [-.5, .3, -.75, 0], [-.5, -.05, -.3, 0]], .1, .3, -.02), nag([[0, 0], [-.3, .5, -.62, .55], [-.35, 0, -.62, -.55], [-.3, -.5, 0, 0]], -1.02, 0, -.02)];
  for (const s of [-1, 1]) { L.push(boule(.12, '#ffffff', .62, .17, s * .2), boule(.065, '#16202a', .67, .19, s * .29), nag([[0, 0], [-.1, -.35, -.42, -.42], [-.3, -.1, 0, 0]], .3, -.12, s * .24, -s * .5)); for (let i = 0; i < 6; i++) L.push(pose(peint(new THREE.ConeGeometry(.028, .1, 7), '#ffffff'), .72 + i * .075, -.05, s * (.19 - i * .018), 0, 1, PI)); }
  const g = unir(L.map(q => { q = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(k)) q.deleteAttribute(k); return q; }));
  return () => { const m = new THREE.Mesh(g, mat); m.scale.setScalar(.85); m.castShadow = true; return m; };
}
