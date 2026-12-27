// La salle et le service, sans affichage : comptoirs, clients, obstacles, serveur. On avance vers les z négatifs.
import { creerPlateau, REG, PLATS } from './plateau.js';
export const L = 4.6, CORPS = .32, OUPS = 3; const PAS = 4.8, BORD = .68, hasard = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.floor(Math.random() * l.length)], borne = (v, a, b) => Math.max(a, Math.min(b, v));
// les premiers services présentent un plat à la fois, puis on mélange
const DEBUT = [['soupe'], ['gateau'], ['melon'], ['soupe', 'gateau'], ['melon', 'soupe'], ['gateau', 'melon']], RANGS = [['tables'], ['tables', 'dossiers'], ['tables', 'flaque', 'dossiers']], TOUS = ['tables', 'dossiers', 'flaque', 'chariot', 'lampions'];
export const commande = n => DEBUT[n] ?? (n % 3 === 0 ? pick([['soupe', 'gateau'], ['melon', 'gateau'], ['gateau', 'gateau']]) : [pick(['soupe', 'melon']), 'gateau', pick(['soupe', 'melon', 'soupe'])]);

export function creerService(dire = () => { }) {
  const G = { t: 0, n: -1, x: 0, z: 0, vx: 0, vz: 0, ux: 0, uz: 0, haut: 0, score: 0, oups: 0, serie: 0, servis: 0, obst: [], clients: [], comptoirs: [], pause: 0, pourboire: 1, chrono: 0, par: 1, glisse: false, fini: false };
  const P = G.P = creerPlateau((nom, p, v) => { if (nom === 'chute') { G.oups++; G.serie = 0; const c = G.clients.find(c => c.plat === p); if (c) c.etat = 'triste'; dire('chute', p); if (G.oups >= OUPS) { G.fini = true; dire('fin'); } else if (!P.plats.length) G.but = 'comptoir'; } else dire(nom, p, v); });

  // un rang laisse toujours un passage (g) ; lever : il faut lever le plateau pour le prendre
  function rang(k, z, n) {
    const o = [], g = hasard(-2.7, 2.7), v = 1 + Math.min(1, n * .07);
    if (k === 'tables') { for (const x of [-3.3, -1.1, 1.1, 3.3]) if (Math.abs(x - g) > 1.25) o.push({ k: 'table', x: x + hasard(-.2, .2), z: z + hasard(-.7, .7), r: .62, corps: 1 }); }
    else if (k === 'dossiers') { // passage étroit au milieu (plateau levé), large au bord
      const s = g < 0 ? -1 : 1, a = s * hasard(.2, 1.3), l = -s * (L - 1), bouts = [[-L, L]]; const coupe = (c, w) => { for (const b of [...bouts]) if (c > b[0] && c < b[1]) { bouts.splice(bouts.indexOf(b), 1); bouts.push([b[0], c - w / 2], [c + w / 2, b[1]]); } }; coupe(a, .95); coupe(l, 2);
      for (const [p, q] of bouts) if (q - p > .1) o.push({ k: 'dossier', x: (p + q) / 2, z, w: q - p, d: .3, corps: 1, bas: 1 }); return { o, g: a, lever: 1, z };
    }
    else if (k === 'flaque') { for (const x of [-2.2, 2.2]) o.push({ k: 'flaque', x: x + hasard(-.6, .6), z: z + hasard(-.5, .5), r: hasard(1, 1.35) }); o.push({ k: 'table', x: 0, z: z - 1.1, r: .62, corps: 1 }); return { o, g: hasard(0, 1) < .5 ? -1.3 : 1.3, z }; }
    else if (k === 'chariot') { o.push({ k: 'chariot', x: 0, z, r: .52, corps: 1, bas: 1, v: .75 * v, a: hasard(0, 6), l: 3.6 }); }
    else { o.push({ k: 'lampions', x: 0, z, w: 2 * L, d: .3, hauts: 1 }); for (const x of [-2.9, 2.9]) o.push({ k: 'table', x, z, r: .62, corps: 1 }); return { o, g: hasard(-1.2, 1.2), z, baisse: 1 }; }
    return { o, g, z };
  }
  function construire(z0) {
    const n = G.n, plats = commande(n), nr = 2 + Math.min(4, Math.floor(n / 3)) + plats.length, choix = RANGS[n] ?? TOUS, rangs = []; let z = z0 - 5.2, dern = ''; G.rangs = rangs;
    P.charger(plats, 1 + Math.min(.45, n * .025)); const ordre = [...P.plats].sort(() => Math.random() - .5), quand = ordre.map((_, i) => Math.round((i + 1) * nr / ordre.length));
    for (let i = 1; i <= nr; i++) {
      const k = pick(choix.length > 1 ? choix.filter(c => c !== dern) : choix); dern = k; const r = rang(k, z, n); rangs.push(r); G.obst.push(...r.o); z -= PAS;
      const q = quand.indexOf(i); if (q >= 0) { const s = Math.random() < .5 ? -1 : 1; G.clients.push({ plat: ordre[q], x: s * 3.5, z, rx: s * 2.1, etat: 'attend' }); G.obst.push({ k: 'client', x: s * 3.5, z, r: .7, corps: 1 }); z -= PAS * .85; }
    }
    G.comptoirs.push({ x: -3.2, z: z - .6, rx: -1.5 }); G.obst.push({ k: 'comptoir', x: -3.4, z: z - .6, w: 2.2, d: 1.5, corps: 1, bas: 1 });
    G.chrono = 0; G.par = (z0 - z) / 2.3; G.but = 'client'; dire('charge', P.plats);
  }
  G.depart = () => { G.comptoirs.push({ x: -3.2, z: 0, rx: 0 }); G.obst.push({ k: 'comptoir', x: -3.4, z: 0, w: 2.2, d: 1.5, corps: 1, bas: 1 }); G.but = 'comptoir'; };
  const cible = G.cible = () => { if (G.but === 'comptoir') { const c = G.comptoirs.at(-1); return { x: c.rx, z: c.z, r: 1.15 }; } const c = G.clients.find(c => c.etat === 'attend' && P.plats.includes(c.plat)); return c && { x: c.rx, z: c.z, r: 1.15, c }; };

  // cercle (corps ou plateau) contre obstacle : renvoie la sortie la plus courte
  const contact = (o, r) => { let dx, dz, e; if (o.r) { dx = G.x - o.x; dz = G.z - o.z; const d = Math.hypot(dx, dz) || .001; e = o.r + r - d; dx /= d; dz /= d; } else { const px = borne(G.x, o.x - o.w / 2, o.x + o.w / 2), pz = borne(G.z, o.z - o.d / 2, o.z + o.d / 2); dx = G.x - px; dz = G.z - pz; const d = Math.hypot(dx, dz); if (d < 1e-4) { dx = 0; dz = 1; e = r + o.d / 2; } else { e = r - d; dx /= d; dz /= d; } } return e > 0 ? [dx, dz, e] : null; };
  const cogne = (nx, nz, e, o, vo = 0) => { G.x += nx * e; G.z += nz * e; const vn = (G.vx - vo) * nx + G.vz * nz; if (vn >= 0) return; const q = -vn * 1.3, dx = nx * q, dz = nz * q; G.vx += dx; G.vz += dz; G.ux += dx * .7; G.uz += dz * .7; P.choc(dx, dz); if (-vn > .9) dire('choc', o, -vn); };

  // mx, mz : la commande, de -1 à 1 ; lever : vrai si l'action est tenue
  G.avance = (dt, mx, mz, lever) => {
    if (G.fini) return; G.t += dt; if (G.pause > 0) { G.pause -= dt; mx = mz = 0; } const m = Math.hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; }
    G.glisse = G.obst.some(o => o.k === 'flaque' && Math.hypot(o.x - G.x, o.z - G.z) < o.r); const k = 1 - Math.exp(-dt / (REG.elan * (G.glisse ? 3.2 : 1))), av = [G.vx, G.vz];
    G.ux += (mx * REG.vmax - G.ux) * k; G.uz += (mz * REG.vmax - G.uz) * k; G.vx += (G.ux - G.vx) * k; G.vz += (G.uz - G.vz) * k; const ax = (G.vx - av[0]) / dt, az = (G.vz - av[1]) / dt; G.x += G.vx * dt; G.z += G.vz * dt; G.ax = ax; G.az = az;
    let but = lever ? 1 : 0; for (const o of G.obst) {
      if (o.k === 'chariot') { const a = o.x; o.x = Math.sin(G.t * o.v + o.a) * o.l; o.vx = (o.x - a) / dt; } if (Math.abs(o.z - G.z) > 3) continue;
      if (o.corps) { const c = contact(o, CORPS); if (c) cogne(...c, o, o.vx); }
      if (o.bas) { const c = contact(o, BORD); if (c) { if (G.haut < .6) cogne(...c, o, o.vx); else but = Math.max(but, .75); } } // au-dessus d'un dossier, le plateau ne redescend pas
      if (o.hauts) { const c = contact(o, BORD); if (c) { if (G.haut > .5) cogne(...c, o); else if (but > .35) { but = .35; if (!o.t || G.t - o.t > .6) { o.t = G.t; dire('frole', o); } } } }
    }
    G.haut += borne(but - G.haut, -dt * 3.6, dt * 3.6);
    if (Math.abs(G.x) > L - CORPS) cogne(-Math.sign(G.x), 0, Math.abs(G.x) - L + CORPS, { k: 'mur' }); if (G.z > 2.6) cogne(0, -1, G.z - 2.6, { k: 'mur' });
    P.avance(dt, borne(ax, -16, 16), borne(az, -16, 16), G.haut); if (G.fini) return; G.chrono += dt; G.pourboire = borne(1.25 - .75 * G.chrono / G.par / 1.6, .4, 1);
    const c = cible(); if (!c || Math.hypot(c.x - G.x, c.z - G.z) > c.r) return;
    if (G.but === 'comptoir') { G.n++; G.pause = .9; G.obst = G.obst.filter(o => o.z < G.z + 14); G.clients = G.clients.filter(q => q.z < G.z + 14); G.comptoirs = G.comptoirs.slice(-1); construire(G.comptoirs[0].z); }
    else if (Math.hypot(G.vx, G.vz) < 1.7) { const p = c.c.plat; G.serie++; G.servis++; const gain = Math.round(p.prix * p.vol * G.pourboire * (1 + Math.min(1, (G.serie - 1) * .1))); G.score += gain; c.c.etat = 'servi'; P.retirer(p); dire('servi', p, gain, c.c); if (!P.plats.length) { G.but = 'comptoir'; dire('vide'); } }
  };

  // joueur automatique : adresse de 0 (fonce sans regarder le plateau) à 1 (dose et rattrape)
  G.robot = (adresse = 1) => {
    const c = cible(); if (!c) return [0, 0, 0]; let tx = c.x, tz = c.z, lever = 0, v = .55 + .45 * (1 - adresse); const r = (G.rangs ?? []).find(r => r.z < G.z + 1.2 && r.z > c.z - .2);
    if (r) { tx = r.g; tz = r.z - 1.3; if (G.z - r.z > .8 && Math.abs(G.x - r.g) > .2) tz = r.z + 1.5; lever = r.lever && Math.abs(G.z - r.z) < 1.9 ? 1 : 0; const h = r.o.find(o => o.k === 'chariot'); if (h && G.z - h.z > 1.3 && G.z - h.z < 2.6 && Math.abs(h.x + h.vx * .7 - G.x) < 1.6) tz = G.z + .02; }
    let dx = tx - G.x, dz = tz - G.z; const d = Math.hypot(dx, dz) || 1, a = Math.min(1, d / 1.4) * v; dx *= a / d; dz *= a / d;
    let sx = 0, sz = 0; for (const p of P.plats) if (p.k === 'melon') { sx += p.vx * .35; sz += p.vz * .35; } else { sx += (p.lx + p.mx * .1) * 1.6; sz += (p.lz + p.mz * .1) * 1.6; } return [dx + sx * adresse, dz + sz * adresse, lever];
  };
  return G;
}
