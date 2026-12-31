// Le marimba de scène : huit lames, deux par piste, sur un cadre de noyer et des tubes de laiton qui s'allument.
import { THREE, PI, V, C, F, PISTES, unir, boule, tour, tube, rouleau, pave, bois, laque, lueur, maille, borne } from './formes.js';

export function creerMarimba(large = 7.6) {
  const g = new THREE.Group(), pas = large / 8, HAUT = 2.55, INCL = .42, L = [];
  const noyer = bois('#b06a3a', '#4f2817', 'x', .9), laiton = laque({ metalness: .75, roughness: .26, envMapIntensity: 1.5 }), blanc = laque({ roughness: .6, clearcoat: 0 });
  const xs = i => (i - 3.5) * pas, arc = i => -.055 * ((i - 3.5) ** 2) * .55; // les lames s'enroulent un peu autour du musicien
  const plan = new THREE.Group(); plan.position.set(0, HAUT, 0); plan.rotation.x = INCL; g.add(plan);
  for (let i = 0; i < 8; i++) {
    const v = i >> 1, l = 2.35 - i * .13, q = new THREE.Group(), m = bois('#ffffff', '#c9b4a8', 'z', 1.1, { color: C(PISTES[v]).offsetHSL(0, .02, i % 2 ? .035 : -.02), emissive: PISTES[v], emissiveIntensity: .06 }), b = maille(pave(pas * .86, .2, l, .09), m); b.position.y = .1; q.add(b);
    for (const s of [-1, 1]) q.add(maille(unir([F(rouleau(.045, .045, .06, 12), '#fff6e2', [0, .2, s * l * .29]), F(tube([[-pas * .5, .2, s * l * .29], [0, .245, s * l * .29], [pas * .5, .2, s * l * .29]], .026, 8, 6), '#fff6e2')]), blanc, false));
    q.position.set(xs(i), 0, -arc(i)); q.rotation.y = (i - 3.5) * -.035; plan.add(q);
    // le tube qui résonne sous la lame
    const h = 2.0 - i * .13, t = maille(unir([F(rouleau(pas * .36, pas * .36, h, 28), '#ffcf86', [0, -h / 2, 0]), F(tour([[pas * .36, 0], [pas * .42, -.03], [pas * .42, -.1], [pas * .36, -.13]], 28), '#ffe2ae'), F(tour([[0, -h - .1], [pas * .2, -h - .07], [pas * .34, -h + .02], [pas * .37, -h + .1]], 28), '#ffe2ae'), F(tour([[pas * .365, -h * .5 + .05], [pas * .385, -h * .5], [pas * .365, -h * .5 - .05]], 28), PISTES[v])]), laiton); t.position.set(xs(i), HAUT - .3 - .1, .35 - arc(i)); g.add(t);
    const lu = lueur(PISTES[v], 2.6, 0, [xs(i), HAUT + .25, .5 - arc(i)]); g.add(lu); L.push({ v, q, m, lu, t, d: 0, vit: 0, ec: 0 });
  }
  // cadre : deux longerons courbes et des pieds tournés
  for (const [z, y, r] of [[-1.25, .52, .11], [1.22, -.5, .13]]) { const P = []; for (let i = -1; i <= 8; i++) P.push([xs(i) + (i < 0 ? .35 : i > 7 ? -.35 : 0), HAUT + y - .12, z - arc(Math.max(-.6, Math.min(7.6, i))) * 1]); g.add(maille(tube(P, r, 40, 12), noyer)); }
  for (const s of [-1, 1]) { const x = s * (large / 2 + .18), z0 = -arc(0) - .02; g.add(maille(tube([[x, HAUT + .42, z0 - 1.3], [x + s * .02, HAUT + .02, z0], [x, HAUT - .66, z0 + 1.3]], .12, 16, 12), noyer)); for (const [z, h] of [[-.85, HAUT + .2], [.95, HAUT - .5]]) { const m = maille(tour([[.05, 0], [.17, .02], [.17, .12], [.09, .2], [.08, h * .45], [.15, h * .5], [.08, h * .55], [.1, h - .1], [.05, h]], 20), noyer); m.position.set(x, 0, z0 + z); g.add(m); } }
  const M = V(); return {
    g, L, HAUT, INCL, plan,
    // point frappé (repère du marimba) sur la lame i ; k : décalage le long de la lame
    point(i, k = 0, o = M) { const l = L[i]; o.set(0, .28, k); o.applyEuler(l.q.rotation).add(l.q.position).applyEuler(plan.rotation).add(plan.position).multiplyScalar(g.scale.x); return o; },
    frappe(i, f = 1) { const l = L[i]; l.vit -= 2.6 * f; l.ec = Math.max(l.ec, f); },
    tick(dt, en, coup) { for (const l of L) { const n = Math.ceil(dt * 120) || 1, h = dt / n; for (let j = 0; j < n; j++) { l.vit += (-l.d * 520 - l.vit * 15) * h; l.d += l.vit * h; } l.ec *= Math.exp(-dt * 5); l.q.position.y = borne(l.d, -.16, .1); l.m.emissiveIntensity = .03 + en * .05 + l.ec * .75; l.lu.material.opacity = l.ec * .75; } },
  };
}
