// commun/rendu/souder.js rend-il exactement ce que rend Three.js ? Formes variées, avec et sans couleurs, plusieurs tolérances ; dit aussi le temps gagné. node outils/essai-souder.mjs
import { registerHooks } from 'node:module'; import { fileURLToPath } from 'node:url';
const C = new URL('../commun/three-0.170.0/', import.meta.url); registerHooks({ resolve: (s, c, suite) => suite(s === 'three' ? new URL('build/three.module.min.js', C).href : s.startsWith('three/addons/') ? new URL('jsm/' + s.slice(13), C).href : s, c), load: (u, c, suite) => suite(u, u.endsWith('.js') ? { ...c, format: 'module' } : c) }); void fileURLToPath;
const T = await import('three'), { mergeVertices: avant } = await import('three/addons/utils/BufferGeometryUtils.js'), { mergeVertices: apres } = await import('../commun/rendu/souder.js');
let faute = 0, ta = 0, tb = 0, n = 0, graine = 7; const h = () => (graine = Math.imul(graine ^ graine >>> 15, 0x2c1b3c6d) + 0x9e37 | 0, (graine >>> 0) / 2 ** 32);
const F = [new T.IcosahedronGeometry(1, 24), new T.IcosahedronGeometry(.3, 3), new T.SphereGeometry(1, 40, 30), new T.BoxGeometry(1, 2, 3, 6, 6, 6), new T.TorusGeometry(1, .3, 16, 60), new T.ConeGeometry(.3, .6, 14, 3), new T.PlaneGeometry(9, 9, 260, 260), new T.LatheGeometry([[0, 0], [.4, .2], [.3, .9], [0, 1]].map(p => new T.Vector2(...p)), 24)];
const egal = (a, b) => a.constructor === b.constructor && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
for (const f of F) for (const sorte of [0, 1, 2, 3]) for (const tol of [1e-4, 1e-3, .02]) {
  let g = f.clone(); if (sorte) { g.deleteAttribute('uv'); if (sorte > 1) g.deleteAttribute('normal'); } if (sorte === 3) { g = g.index ? g.toNonIndexed() : g; const c = new Float32Array(g.attributes.position.count * 3).map(() => Math.round(h() * 2) / 2); g.setAttribute('color', new T.BufferAttribute(c, 3)); const p = g.attributes.position.array; for (let i = 0; i < p.length; i++) p[i] += (h() - .5) * 1e-3; }
  let t = performance.now(); const a = avant(g, tol); ta += performance.now() - t; t = performance.now(); const b = apres(g, tol); tb += performance.now() - t; n++;
  if (!egal(a.index.array, b.index.array) || Object.keys(a.attributes).join() !== Object.keys(b.attributes).join() || Object.keys(a.attributes).some(k => !egal(a.attributes[k].array, b.attributes[k].array))) { faute++; console.log('✗', f.type, sorte, tol); }
}
console.log(faute ? `✗ ${faute} formes différentes sur ${n}` : `✓ ${n} formes identiques ; ${ta | 0} ms avant, ${tb | 0} ms après`); process.exit(faute ? 1 : 0);
