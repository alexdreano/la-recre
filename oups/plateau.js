// Le plateau et ses plats, sans affichage. Une seule idée : tout part à l'opposé de l'élan du serveur,
// et on rattrape un plat qui penche en allant du même côté que lui.
export const REG = {
  vmax: 4.4, elan: .2,             // vitesse du serveur (m/s) ; plus « elan » est grand, plus il démarre et freine en douceur
  R: .66,                          // rayon utile du plateau
  penche: .02, charge: .09, ressort: 8.5, amorti: .36, // inclinaison : due à l'élan, due au poids mal réparti, raideur, amortissement
  inertie: .35, leve: 1.18,        // part de l'élan que sentent les plats ; tout est amplifié plateau levé
};
// mu : adhérence ; saut : vitesse qui fait passer le rebord ; tient : poussée que le rebord retient
export const PLATS = {
  soupe: { nom: 'Soupe', r: .25, poids: 1, mu: 2.7, saut: 1.9, tient: 3.2, prix: 10 },
  gateau: { nom: 'Pièce montée', r: .23, poids: 1.3, mu: 3.3, saut: 2, tient: 3.6, prix: 15 },
  melon: { nom: 'Melon', r: .17, poids: .9, mu: .22, saut: 1.0, tient: 1.15, prix: 15 },
};
const PLACES = { 1: [[0, 0]], 2: [[-.32, 0], [.32, 0]], 3: [[-.33, .17], [.33, .17], [0, -.36]] };
const CRIT = .2, CHUTE = .8, VAGUE = .165, borne = (v, a, b) => Math.max(a, Math.min(b, v));

export function creerPlateau(dire = () => { }) {
  const P = { ix: 0, iz: 0, wx: 0, wz: 0, plats: [], dur: 1 }; // i : pente (vers le bas), w : sa vitesse
  P.charger = (noms, dur = 1) => { P.dur = dur; P.plats = noms.map((k, i) => ({ k, ...PLATS[k], x: PLACES[noms.length][i][0], z: PLACES[noms.length][i][1], vx: 0, vz: 0, lx: 0, lz: 0, mx: 0, mz: 0, vol: 1, bord: 0, danger: 0 })); };
  P.retirer = p => { P.plats = P.plats.filter(q => q !== p); };
  // choc : changement brusque de vitesse du serveur
  P.choc = (dx, dz) => { P.wx -= dx * .16; P.wz -= dz * .16; for (const p of P.plats) { const k = p.k === 'melon' ? .4 : .3; p.vx -= dx * k; p.vz -= dz * k; const l = p.k === 'gateau' ? .33 : .3; p.mx -= dx * l; p.mz -= dz * l; } };
  P.avance = (dt, ax, az, haut = 0) => {
    const ampli = 1 + (REG.leve - 1) * haut; let cx = 0, cz = 0; for (const p of P.plats) { cx += p.x * p.poids; cz += p.z * p.poids; }
    const w = REG.ressort, bx = -ax * REG.penche * ampli + cx * REG.charge, bz = -az * REG.penche * ampli + cz * REG.charge;
    P.wx += ((bx - P.ix) * w * w - 2 * REG.amorti * w * P.wx) * dt; P.wz += ((bz - P.iz) * w * w - 2 * REG.amorti * w * P.wz) * dt; P.ix = borne(P.ix + P.wx * dt, -.45, .45); P.iz = borne(P.iz + P.wz * dt, -.45, .45);
    for (const p of [...P.plats]) {
      const fx = 9.8 * P.ix - ax * REG.inertie * ampli, fz = 9.8 * P.iz - az * REG.inertie * ampli, f = Math.hypot(fx, fz), v = Math.hypot(p.vx, p.vz);
      // glisser ou rouler
      if (v < .03 && f < p.mu) p.vx = p.vz = 0; else { const g = v > .001 ? Math.min(p.mu * dt, v) / v : 0; p.vx += fx * dt - p.vx * g; p.vz += fz * dt - p.vz * g; } if (p.k === 'melon') { p.vx *= 1 - .9 * dt; p.vz *= 1 - .9 * dt; }
      p.x += p.vx * dt; p.z += p.vz * dt;
      // le rebord retient, puis cède
      const d = Math.hypot(p.x, p.z), max = REG.R - p.r; let pousse = 0;
      if (d > max) { const nx = p.x / d, nz = p.z / d, vn = p.vx * nx + p.vz * nz; p.x = nx * max; p.z = nz * max; if (vn > 0) { if (vn > .25) dire('tinte', p, vn); if (vn > p.saut) p.bord += .75; p.vx -= vn * 1.25 * nx; p.vz -= vn * 1.25 * nz; } pousse = fx * nx + fz * nz; }
      p.bord = pousse > p.tient ? p.bord + (pousse - p.tient) * .9 * P.dur * dt : Math.max(0, p.bord - 1.1 * dt); p.danger = p.bord;
      if (p.k === 'gateau') { // droit, il se redresse ; trop penché, il bascule doucement
        const l = Math.hypot(p.lx, p.lz) || 1e-6, c = CRIT / P.dur, r = l < c ? 30 * l : 30 * c * Math.max(-.45, 1 - .75 * (l - c) / c);
        p.mx += (fx * 1.15 - r * p.lx / l - 2.6 * p.mx) * dt; p.mz += (fz * 1.15 - r * p.lz / l - 2.6 * p.mz) * dt; p.lx += p.mx * dt; p.lz += p.mz * dt; p.danger = Math.max(p.danger, borne((l - c) / (CHUTE - c), 0, 1)); if (l > CHUTE) p.bord = 1;
      } else if (p.k === 'soupe') { // une vague qui continue après l'arrêt
        p.mx += (fx - 25 * p.lx - .9 * p.mx) * dt; p.mz += (fz - 25 * p.lz - .9 * p.mz) * dt; p.lx += p.mx * dt; p.lz += p.mz * dt; const l = Math.hypot(p.lx, p.lz), t = l - VAGUE; if (t > 0) { p.vol -= t * 3 * P.dur * dt; dire('goutte', p, t); } p.danger = Math.max(p.danger, borne(t * 6, 0, .8)); if (p.vol < .3) p.bord = 1;
      }
      if (p.bord >= 1) { P.retirer(p); dire('chute', p); }
    }
    for (let i = 0; i < P.plats.length; i++) for (let j = 0; j < i; j++) { const a = P.plats[i], b = P.plats[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .001, e = a.r + b.r - d; if (e <= 0) continue; const nx = dx / d, nz = dz / d, vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; a.x -= nx * e / 2; a.z -= nz * e / 2; b.x += nx * e / 2; b.z += nz * e / 2; if (vn < 0) { const q = -vn * .6; a.vx -= nx * q; a.vz -= nz * q; b.vx += nx * q; b.vz += nz * q; if (vn < -.3) dire('tinte', a, -vn); } }
  };
  return P;
}
