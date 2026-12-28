// L'avion en papier, plié en trois : quille, ailes, et un second pli par-dessus.
import { THREE, C, V, peinture, choix, ombreSouple } from './formes.js';
// feuille blanche, avec une couleur tirée au hasard à chaque partie
export const PAPIERS = [['#ff5f6d', '#ffd0c9'], ['#2f7fe0', '#bfe0ff'], ['#19a88c', '#bdf0dd'], ['#8a5cf0', '#ddd0ff'], ['#ff7a3c', '#ffd9bd'], ['#f0509a', '#ffcfe4']];
export function creerAvion(papier = choix(PAPIERS)) {
  const g = new THREE.Group(), m = peinture({ roughness: .62, envMapIntensity: .8 }), om = ombreSouple(), blanc = C('#fffdf8'), k1 = C(papier[0]), k2 = C(papier[1]);
  // surface réglée : f(s le long, t en travers) → point ; teinte(s, t) → couleur
  const feuille = (f, teinte, ns = 26, nt = 60) => { const p = [], c = [], a = [], q = [], ix = []; for (let i = 0; i <= ns; i++) for (let j = 0; j <= nt; j++) { const s = i / ns, t = j / nt, P = f(s, t), K = teinte(s, t); p.push(...P); c.push(K.r, K.g, K.b); a.push(12, 0, 0, 0); q.push(P[0] * 2, P[2] * 2); if (i && j) { const b = i * (nt + 1) + j; ix.push(b - nt - 2, b - 1, b - nt - 1, b - nt - 1, b - 1, b); } } const G = new THREE.BufferGeometry(), at = (k, v, n) => G.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); at('position', p, 3); at('color', c, 3); at('aA', a, 4); at('aQ', q, 2); G.setIndex(ix); G.computeVertexNormals(); const M = new THREE.Mesh(G, m); M.castShadow = M.receiveShadow = true; M.customDepthMaterial = om; return M; };
  const ombre = C(0), nuance = (c, k) => ombre.copy(c).multiplyScalar(k), z = s => -1.3 + s * 2.2;
  const ailes = [1, -1].map(k => { const A = new THREE.Group(); A.position.set(k * .045, .05, 0);
    A.add(feuille((s, t) => [k * t * s * .92, t * s * .13 + .03 * s * Math.sin(t * 3.1), z(s) - t * s * .06], (s, t) => t > .66 ? nuance(k1, 1) : t > .57 ? nuance(k2, 1) : nuance(blanc, .86 + .14 * Math.min(1, t * 5))));
    A.add(feuille((s, t) => [k * t * s * .5, t * s * .075 + .018 + .012 * s, z(s) + .02], (s, t) => t > .93 ? nuance(k2, .96) : nuance(blanc, .92 + .08 * Math.min(1, t * 4)), 20, 8)); g.add(A); return A; });
  for (const k of [1, -1]) g.add(feuille((s, t) => [k * (.045 * (1 - t) + .008), .05 - t * s * .42, z(s) + t * s * .05], (s, t) => t > .82 ? nuance(k1, .96) : nuance(blanc, 1 - .16 * (1 - t)), 20, 8));
  const bouts = [V(.86, .19, .84), V(-.86, .19, .84)];
  return { g, ailes, bouts, papier, points: [[0, 0, -1.2, .1], [.8, .16, .75, .1], [-.8, .16, .75, .1], [0, -.2, .8, .12], [0, 0, 0, .2]],
    // les ailes plient sous l'effort et frémissent dans le vent
    tick(T, charge, vite) { ailes.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * (.06 + charge * .2 + Math.sin(T * (13 + vite * 9) + i * 1.3) * (.012 + vite * .022)); }); } };
}
