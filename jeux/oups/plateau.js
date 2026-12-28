// Le plateau et ses plats, sans affichage. Une seule idée : tout part à l'opposé de l'élan du serveur,
// et on rattrape un plat qui penche en allant du même côté que lui, ou en s'arrêtant.
export const REG = {
  vmax: 4, elan: .26,              // vitesse du serveur (m/s) ; plus « elan » est grand, plus il démarre et freine en douceur
  R: .66,                          // rayon utile du plateau
  penche: .02, charge: .09, ressort: 8.5, amorti: .42, // inclinaison : due à l'élan, due au poids mal réparti, raideur, amortissement
  inertie: .35, leve: 1.18,        // part de l'élan que sentent les plats ; tout est amplifié plateau levé
  repit: .95,                      // secondes pour rattraper un plat qui bascule, à la première tournée
};
// mu : adhérence ; saut : vitesse qui fait passer le rebord ; tient : poussée que le rebord retient
export const PLATS = {
  soupe: { nom: 'Soupe', r: .25, poids: 1, mu: 2.7, saut: 1.9, tient: 3.2, prix: 10 },
  gateau: { nom: 'Pièce montée', r: .23, poids: 1.3, mu: 3.3, saut: 2, tient: 3.6, prix: 15 },
  melon: { nom: 'Melon', r: .17, poids: .9, mu: .3, saut: 1.1, tient: 1.3, prix: 15 },
};
const PLACES = { 1: [[0, 0]], 2: [[-.32, 0], [.32, 0]], 3: [[-.33, .17], [.33, .17], [0, -.36]] };
const CRIT = .2, CHUTE = .8, VAGUE = .165, borne = (v, a, b) => Math.max(a, Math.min(b, v));

export function creerPlateau(dire = () => { }) {
  const P = { ix: 0, iz: 0, wx: 0, wz: 0, plats: [], dur: 1, repit: REG.repit, calme: 0, allure: 0, valse: 0, apres: 0, freine: false }; // i : pente (vers le bas), w : sa vitesse ; dur : exigence ; calme : les plats qui viennent d'arriver ne craignent rien ; allure : vitesse du serveur ; apres : secondes de grâce après une glissade, si le serveur freine ; valse : de 0 à 1 pendant une glissade, les plats patinent
  P.charger = (noms, dur = 1) => { P.dur = dur; P.repit = Math.max(.55, REG.repit / (.6 + .4 * dur / .5)); P.calme = 1.1; P.plats = noms.map((k, i) => ({ k, ...PLATS[k], x: PLACES[noms.length][i][0], z: PLACES[noms.length][i][1], vx: 0, vz: 0, lx: 0, lz: 0, mx: 0, mz: 0, vol: 1, bord: 0, danger: 0, bascule: 0, sauve: 0 })); };
  P.retirer = p => { P.plats = P.plats.filter(q => q !== p); };
  // choc : changement brusque de vitesse du serveur ; il compte moins aux premières tournées
  P.choc = (dx, dz) => { const q = borne(P.dur, .3, 1.3); dx *= q; dz *= q; P.wx -= dx * .16; P.wz -= dz * .16; for (const p of P.plats) { const k = p.k === 'melon' ? .4 : .3; p.vx -= dx * k; p.vz -= dz * k; const l = p.k === 'gateau' ? .33 : .3; p.mx -= dx * l; p.mz -= dz * l; } };
  P.avance = (dt, ax, az, haut = 0) => {
    const doux = P.calme > 0 ? .25 : 1, ampli = (1 + (REG.leve - 1) * haut) * doux * borne(.6 + .36 * P.dur, .7, 2.2); P.calme = Math.max(0, P.calme - dt); const calme = Math.hypot(ax, az) < 1.2; let cx = 0, cz = 0; for (const p of P.plats) { cx += p.x * p.poids; cz += p.z * p.poids; }
    const w = REG.ressort, bx = -ax * REG.penche * ampli + cx * REG.charge * Math.min(1, P.dur), bz = -az * REG.penche * ampli + cz * REG.charge * Math.min(1, P.dur);
    P.wx += ((bx - P.ix) * w * w - 2 * REG.amorti * w * P.wx) * dt; P.wz += ((bz - P.iz) * w * w - 2 * REG.amorti * w * P.wz) * dt; P.ix = borne(P.ix + P.wx * dt, -.45, .45); P.iz = borne(P.iz + P.wz * dt, -.45, .45);
    for (const p of [...P.plats]) {
      const part = REG.inertie * ampli * (1 + .7 * P.valse), mu = p.mu * (1 - .65 * P.valse), fx = 9.8 * P.ix - ax * part, fz = 9.8 * P.iz - az * part, f = Math.hypot(fx, fz), v = Math.hypot(p.vx, p.vz);
      // glisser ou rouler
      if (v < .03 && f < mu) p.vx = p.vz = 0; else { const g = v > .001 ? Math.min(mu * dt, v) / v : 0; p.vx += fx * dt - p.vx * g; p.vz += fz * dt - p.vz * g; } if (p.k === 'melon') { p.vx *= 1 - 1.3 * dt; p.vz *= 1 - 1.3 * dt; }
      p.x += p.vx * dt; p.z += p.vz * dt;
      // le rebord retient, puis cède
      const d = Math.hypot(p.x, p.z), max = REG.R - p.r; let pousse = 0;
      if (d > max) { const nx = p.x / d, nz = p.z / d, vn = p.vx * nx + p.vz * nz; p.x = nx * max; p.z = nz * max; if (vn > 0) { if (vn > .25) dire('tinte', p, vn); if (vn > p.saut * (1 - .4 * P.valse)) p.bord += .75 * P.dur; p.vx -= vn * 1.25 * nx; p.vz -= vn * 1.25 * nz; } pousse = fx * nx + fz * nz; }
      if (!p.bascule) p.bord = pousse > p.tient ? p.bord + (pousse - p.tient) * .9 * P.dur * dt : Math.max(0, p.bord - 1.1 * dt); p.danger = p.bord; let tombe = p.bord >= 1;
      if (p.k === 'gateau') { // droit, il se redresse ; trop penché, il bascule doucement, sauf si le serveur ne bouge presque plus
        const l = Math.hypot(p.lx, p.lz) || 1e-6, c = Math.max(.085, CRIT / Math.max(.45, P.dur)), r = l < c ? 30 * l : 30 * c * Math.max(calme && P.allure < 1.4 ? .4 : -.45, 1 - .75 * (l - c) / c);
        p.mx += (fx * 1.15 - r * p.lx / l - 2.6 * p.mx) * dt; p.mz += (fz * 1.15 - r * p.lz / l - 2.6 * p.mz) * dt; p.lx += p.mx * dt; p.lz += p.mz * dt; p.danger = Math.max(p.danger, borne((l - c) / Math.max(.1, CHUTE - c), 0, 1));
        if (l > CHUTE) { tombe = true; p.lx *= CHUTE / l; p.lz *= CHUTE / l; const m = (p.mx * p.lx + p.mz * p.lz) / CHUTE; if (m > 0) { p.mx -= m * p.lx / CHUTE; p.mz -= m * p.lz / CHUTE; } }
      } else if (p.k === 'soupe') { // une vague qui continue après l'arrêt ; un bol à moitié vide rapporte moins, mais ne tombe pas pour ça
        p.mx += (fx - 25 * p.lx - 1.2 * p.mx) * dt; p.mz += (fz - 25 * p.lz - 1.2 * p.mz) * dt; p.lx += p.mx * dt; p.lz += p.mz * dt; const l = Math.hypot(p.lx, p.lz), t = l - VAGUE; if (t > 0 && p.vol > .35) { p.vol = Math.max(.35, p.vol - t * 2.4 * P.dur * dt); dire('goutte', p, t); } p.danger = Math.max(p.danger, borne(t * 5, 0, .6));
      }
      // sur le point de tomber : un temps de répit. S'arrêter ou aller du même côté le sauve ; continuer comme si de rien n'était, non.
      if (tombe && !p.bascule) { p.bascule = P.repit; p.sauve = 0; dire('vacille', p); }
      if (p.bascule > 0) {
        const nx = p.k === 'gateau' && p.bord < 1 ? p.lx : p.x, nz = p.k === 'gateau' && p.bord < 1 ? p.lz : p.z, n = Math.hypot(nx, nz) || 1, s = (fx * nx + fz * nz) / n; p.danger = 1;
        if (s < -.5) p.sauve += dt * 2.2; else if ((s < .9 || P.apres) && P.allure < 1.4) p.sauve += dt; else p.bascule -= dt * (P.valse || P.apres && P.freine ? .15 : s > .9 ? 1 : .6); // le temps de réagir commence surtout après la glissade
        if (p.sauve > .45) { p.bascule = 0; p.bord = .1; p.lx *= .35; p.lz *= .35; p.mx *= -.2; p.mz *= -.2; p.vx = -p.x * .8; p.vz = -p.z * .8; dire('sauve', p); }
        else if (p.bascule <= 0) { P.retirer(p); dire('chute', p); }
      }
    }
    for (let i = 0; i < P.plats.length; i++) for (let j = 0; j < i; j++) { const a = P.plats[i], b = P.plats[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .001, e = a.r + b.r - d; if (e <= 0) continue; const nx = dx / d, nz = dz / d, vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; a.x -= nx * e / 2; a.z -= nz * e / 2; b.x += nx * e / 2; b.z += nz * e / 2; if (vn < 0) { const q = -vn * .6; a.vx -= nx * q; a.vz -= nz * q; b.vx += nx * q; b.vz += nz * q; if (vn < -.3) dire('tinte', a, -vn); } }
  };
  return P;
}
