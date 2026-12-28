// Chute : l'animal roule comme une peluche. Son corps est un ensemble de points reliés (articulations), soumis à la gravité, aux chocs et au frottement.
import { THREE, H, normal, LIM, BARRES, ILOTS } from './plan.js';
const G = 11, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), d = V(), n = V(), a = V(), b = V();
const RAYON = { hF: .1, hB: .1, sF: .085, sB: .085, t: .235, kF: .06, kB: .06, aF: .07, aB: .07, eF: .05, eB: .05, wF: .055, wB: .055 }, MASSE = { hF: 4, hB: 4, sF: 3.2, sB: 3.2, t: 2.6, kF: 1.4, kB: 1.4, aF: 1, aB: 1, eF: .7, eB: .7, wF: .5, wB: .5 };
const OS = [['hF', 'hB'], ['sF', 'sB'], ['hF', 'sF'], ['hB', 'sB'], ['hF', 'sB'], ['hB', 'sF'], ['t', 'sF'], ['t', 'sB'], ['hF', 'kF'], ['kF', 'aF'], ['hB', 'kB'], ['kB', 'aB'], ['sF', 'eF'], ['eF', 'wF'], ['sB', 'eB'], ['eB', 'wB']];
// distances minimales : un genou ou un coude ne se replie pas à fond, la tête ne rentre pas dans le ventre
const MINI = [['hF', 'aF', .15], ['hB', 'aB', .15], ['sF', 'wF', .12], ['sB', 'wB', .12], ['t', 'hF', .46], ['t', 'hB', .46], ['kF', 'kB', .13], ['aF', 'aB', .14], ['kF', 'sF', .19], ['kB', 'sB', .19], ['wF', 't', .27], ['wB', 't', .27], ['kF', 't', .28], ['kB', 't', .28]];

export class Chute {
  constructor(J, v) {
    this.J = J; this.N = Object.keys(J); this.v = {}; this.t = 0; this.calme = 0; this.centre = V(); this.reste = 0; this.long = OS.map(([p, q]) => J[p].distanceTo(J[q]));
    // les pieds sont arrêtés net, le haut du corps continue : on bascule dans le sens de la marche
    const s = Math.hypot(v.x, v.z), av = s > .5 ? V(v.x / s, 0, v.z / s) : V(1, 0, 0).applyAxisAngle(V(0, 1, 0), Math.random() * 6.3), axe = V(av.z, 0, -av.x), pied = J.aF.clone().add(J.aB).multiplyScalar(.5), w = Math.min(4.2, 1.5 + s * .36), vr = (Math.random() - .5) * (1.5 + s * .3); this.av = av;
    for (const k of this.N) { const r = J[k].clone().sub(pied); this.v[k] = v.clone().multiplyScalar(k[0] === 'a' ? .55 : .8).add(V().crossVectors(axe, r).multiplyScalar(w)).add(V(-r.z * vr, 0, r.x * vr)); this.v[k].y = Math.min(this.v[k].y, 3) + .5; } this.milieu();
  }
  milieu() { const J = this.J; this.centre.copy(J.hF).add(J.hB).add(J.sF).add(J.sB).multiplyScalar(.25); }
  copie() { return Object.fromEntries(this.N.map(k => [k, this.J[k].clone()])); }
  deplacer(p) { d.copy(p).sub(this.centre); let bas = 9; for (const k of this.N) { this.J[k].x += d.x; this.J[k].z += d.z; bas = Math.min(bas, this.J[k].y - RAYON[k]); } for (const k of this.N) this.J[k].y += p.y - bas; this.milieu(); }
  // renvoie la violence du plus gros choc du pas de temps
  pas(dt) { let c = 0; this.reste += dt; while (this.reste >= 1 / 120) { this.reste -= 1 / 120; c = Math.max(c, this.sous(1 / 120)); } return c; }
  sous(dt) {
    const { J, v, N } = this, av = {}; let choc = 0, vit = 0; this.t += dt;
    // réflexe : les mains partent vers le sol, devant
    if (this.t < .45) for (const k of ['wF', 'wB']) v[k].addScaledVector(this.av, dt * 16).setY(v[k].y - dt * 9);
    for (const k of N) { av[k] = J[k].clone(); v[k].y -= G * dt; v[k].multiplyScalar(1 - dt * .35); J[k].addScaledVector(v[k], dt); }
    for (let i = 0; i < 9; i++) {
      OS.forEach(([p, q], j) => this.tenir(p, q, this.long[j], 1)); for (const [p, q, m] of MINI) if (J[p].distanceToSquared(J[q]) < m * m) this.tenir(p, q, m, .5);
      // tonus : bras et jambes restent à demi pliés, genoux vers l'avant, coudes vers l'arrière
      for (const c of ['F', 'B']) { this.tenir('h' + c, 'a' + c, .3, .014); this.tenir('s' + c, 'w' + c, .27, .012); } this.sens();
      for (const k of N) { const p = J[k], h = H(p.x, p.z), r = RAYON[k]; if (p.y < h + r) { if (h - av[k].y > .3) { p.x = av[k].x; p.z = av[k].z; } else p.y = h + r; } p.x = Math.max(-LIM.x - .3, Math.min(LIM.x + .3, p.x)); p.z = Math.max(-LIM.z - .3, Math.min(LIM.z + .3, p.z)); for (const c of ILOTS) { const x = p.x - c.x, z = p.z - c.z, l = Math.hypot(x, z) || 1; if (l < c.r + r) { p.x = c.x + x / l * (c.r + r); p.z = c.z + z / l * (c.r + r); } } if (i % 3 === 2) for (const s of BARRES) this.barre(p, av[k], s, r); }
    }
    for (const k of N) {
      const p = J[k], u = v[k], vy = u.y; u.copy(p).sub(av[k]).divideScalar(dt); if (u.lengthSq() > 144) u.setLength(12);
      if (p.y < H(p.x, p.z) + RAYON[k] + .006) { normal(p.x, p.z, n); const vn = u.dot(n); a.copy(u).addScaledVector(n, -vn); const l = a.length(), f = Math.min(l, (8 + Math.max(0, -vy) * 8) * dt); if (l > 1e-4) a.multiplyScalar((l - f) / l); if (vy < -1.2) choc = Math.max(choc, -vy * MASSE[k] / 4); u.copy(a).addScaledVector(n, vn > 0 ? vn * .3 : vn); } vit += u.length();
    }
    this.calme = vit / N.length < .55 ? this.calme + dt : 0; this.milieu(); return choc;
  }
  // un point du corps contre une barre (ou un garde-corps, plein sur toute sa hauteur)
  barre(p, av, s, r) { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((p.x - s.a[0]) * dx + (p.z - s.a[1]) * dz) / (dx * dx + dz * dz))), x = p.x - s.a[0] - dx * t, z = p.z - s.a[1] - dz * t, R = r + .05; if (x * x + z * z > R * R) return; const haut = s.haut[0] + (s.haut[1] - s.haut[0]) * t, bas = s.bas[0] + (s.bas[1] - s.bas[0]) * t, y = p.y - Math.max(bas, Math.min(haut, p.y)), l = Math.hypot(x, y, z); if (l >= R) return; if (l < 1e-4) { p.copy(av); return; } const k = R / l - 1; p.x += x * k; p.y += y * k; p.z += z * k; }
  tenir(p, q, l, k) { const A = this.J[p], B = this.J[q], ma = 1 / MASSE[p], mb = 1 / MASSE[q]; d.copy(B).sub(A); const L = d.length() || .001; d.multiplyScalar((L - l) / L * k / (ma + mb)); A.addScaledVector(d, ma); B.addScaledVector(d, -mb); }
  sens() { const { J } = this; a.copy(J.sF).add(J.sB).sub(J.hF).sub(J.hB); b.copy(J.hF).sub(J.hB); n.crossVectors(b, a).normalize(); // n : avant du corps
    for (const c of ['F', 'B']) for (const [x, y, z, s, m] of [['h', 'k', 'a', 1, .035], ['s', 'e', 'w', -1, .02]]) { const K = J[y + c]; d.copy(J[x + c]).add(J[z + c]).multiplyScalar(.5).sub(K); const e = -d.dot(n) * s; if (e < m) K.addScaledVector(n, s * (m - e) * .25); } }
}
