// Les gestes du musicien : toute la partition est répartie entre ses deux maillets, qui se lèvent avant la note et tombent dessus à l'instant juste.
import { THREE, borne, doux } from './formes.js';

export function creerGestes(marimba, bete) {
  const P = new THREE.Vector3(), H = [[], []], ptr = [0, 0], cible = [0, 1].map(i => ({ x: i ? 1 : -1, y: 0, z: 1, h: .5 })), e = bete.g.scale.x; let roule = null, libre = [[], []], tl = 0, frappes = [];
  const lieu = (b, k, o) => { marimba.point(b, k, P); P.add(marimba.g.position).sub(bete.g.position).divideScalar(e); o.x = P.x; o.y = P.y + .1; o.z = P.z; return o; };
  // quelle main : la plus proche si elle a le temps, sinon l'autre
  function repartir(L) { const M = [[], []], der = [-9, -9]; for (let i = 0; i < L.length; i++) { const c = L[i], j = L[i + 1]; if (j && Math.abs(j.t - c.t) < .01) { const [a, b] = c.b < j.b ? [c, j] : [j, c]; M[0].push(a); M[1].push(b); der[0] = der[1] = c.t; i++; continue; } let h = c.b < 4 ? 0 : 1; if (c.t - der[h] < .32 && der[1 - h] <= der[h]) h = 1 - h; M[h].push(c); der[h] = c.t; } return M; }
  // un petit air pour l'accueil et la fin
  { const A = [0, 2, 4, 6, 7, 5, 3, 1, 2, 4, 3, 5, 4, 6, 5, 7], L = []; for (let i = 0; i < 32; i++) { if (i % 8 === 7 || i % 16 === 11) continue; L.push({ t: i * .3 + .3, b: A[(i * 3 + (i >> 3)) % 16], air: 1 }); } libre = repartir(L); }
  const BOUCLE = 32 * .3;
  function main(i, L, t, ptrI) { // position du maillet i à l'instant t
    let k = ptrI; while (k < L.length && L[k].t <= t) k++; const av = L[k - 1], ap = L[k], c = cible[i], A = av ? lieu(av.b, i ? .22 : -.05, { }) : lieu(i ? 5 : 2, .1, {}), d0 = av ? t - av.t : 9, d1 = ap ? ap.t - t : 9, ec = ap ? ap.t - (av ? av.t : -9) : 9; let u = 0; const B = ap ? lieu(ap.b, i ? .22 : -.05, {}) : A;
    if (ap) { const du = Math.min(.42, ec * .9); u = doux(du, du * .22, d1); } c.x = A.x + (B.x - A.x) * u; c.y = A.y + (B.y - A.y) * u; c.z = A.z + (B.z - A.z) * u; const haut = Math.min(.72, .2 + Math.min(ec, .9) * .9), mo = 1 - Math.exp(-d0 * 9), de = 1 - (1 - borne(d1 / .15)) ** 2, elan = haut * (1 + .28 * Math.exp(-(((d1 - .24) / .1) ** 2))); c.h = Math.max(0, Math.min(mo, 1) * de * elan); return k; }
  return {
    morceau(m, N) {
      const rang = [0, 1, 2, 3].map(v => [...new Set(N.filter(n => n.v === v).map(n => n.n))].sort((a, b) => a - b)), lame = (v, n) => v * 2 + (rang[v].indexOf(n) >= rang[v].length / 2 ? 1 : 0), L = [];
      for (const n of N) { L.push(n.geste = { t: n.t, b: lame(n.v, n.n), n }); for (const s of n.suite || []) { const q = N.filter(o => o.k === n.k).reduce((a, o) => Math.abs(o.n - s.n) < Math.abs(a.n - s.n) ? o : a, n); L.push({ t: s.t, b: Math.min(7, Math.max(0, lame(q.v, q.n) + Math.sign(s.n - q.n))), n, suite: 1 }); } }
      L.sort((a, b) => a.t - b.t); [H[0], H[1]] = repartir(L); ptr[0] = ptr[1] = 0; roule = null; frappes = [];
    },
    // l'enfant a réussi la note : la lame sonne tout de suite, le maillet finit son geste
    joue(n, t) { const g = n.geste; g.t = Math.min(g.t, t + .02); marimba.frappe(g.b, 1); bete.frappe(.7); for (const h of H) for (const c of h) if (c.n === n && c.suite) frappes.push(c); if (n.tenue) roule = n; },
    tick(dt, t, bt, en, jeu) {
      if (jeu) {
        for (let i = 0; i < 2; i++) { ptr[i] = main(i, H[i], t, ptr[i]); } frappes = frappes.filter(c => { if (c.t > t) return true; marimba.frappe(c.b, .7); return false; });
        if (roule && !roule.tient) roule = null; if (roule) { const b = roule.geste.b & 6; for (let i = 0; i < 2; i++) { const p = lieu(b + i, i ? .22 : -.05, {}), f = Math.sin(t * 26 + i * Math.PI); Object.assign(cible[i], p); cible[i].h = .05 + .3 * Math.max(0, f); if (f < -.9 && Math.random() < .3) marimba.frappe(b + i, .45); } }
      } else { const av = tl; tl = (tl + dt) % BOUCLE; for (let i = 0; i < 2; i++) { main(i, libre[i], tl, 0); for (const c of libre[i]) if (c.t > av && c.t <= tl) marimba.frappe(c.b, .6); } }
      bete.anime(dt, bt, en, cible, jeu);
    },
  };
}
