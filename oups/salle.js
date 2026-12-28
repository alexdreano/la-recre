// La salle et le service, sans affichage. On avance vers les z négatifs, sans jamais s'arrêter de force :
// tout le parcours est posé d'avance, HORIZON mètres devant (dans la brume), comptoirs, tables, convives et commandes compris.
import { creerPlateau, REG } from './plateau.js';
export const L = 3.62, CORPS = .3, OUPS = 4, HORIZON = 122, TR = 16, ZONE = 14; // TR : longueur d'un tronçon de décor ; ZONE : tronçons par lieu, les deux derniers mènent au lieu suivant
const PAS = 5, BORD = .68, XT = 3.72, GENS = 10, hasard = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.floor(Math.random() * l.length)], borne = (v, a, b) => Math.max(a, Math.min(b, v)), lisse = v => { v = borne(v, 0, 1); return v * v * (3 - 2 * v); };

// le lieu (0 terrasse, 1 bateau, 2 neige) à une profondeur z, pour un départ donné : { a, b, t } glisse de a vers b
export const lieuEn = (z, d = 0) => { const j = Math.max(0, -z / TR), k = Math.floor((j + 3) / ZONE), c = k * ZONE - 1, t = k > 0 ? lisse((j - c + 1.7) / 3.4) : 1; return { a: (d + k + 2) % 3, b: (d + k) % 3, t: k > 0 ? t : 1 }; };
export const styleEn = (z, d = 0) => { const j = Math.max(0, Math.floor(-z / TR)); return (d + Math.floor((j + 1) / ZONE)) % 3; }; // les meubles changent au bout du passage

// un plat à la fois pour commencer, puis on mélange ; toujours un peu plus exigeant, sans plafond
const DEBUT = [['soupe'], ['gateau'], ['soupe', 'gateau'], ['melon'], ['soupe', 'soupe'], ['gateau', 'melon'], ['soupe', 'gateau']];
export const commande = n => DEBUT[n] ?? (n < 10 || n % 3 === 0 ? pick([['soupe', 'gateau'], ['melon', 'soupe'], ['gateau', 'gateau'], ['gateau', 'melon']]) : [pick(['soupe', 'melon']), 'gateau', pick(['soupe', 'soupe', 'melon'])]);
export const exigence = n => .85 + .09 * n + .008 * n * n;
// ce qui peut se mettre en travers, et à partir de quelle tournée
const APPARAIT = { ilot: 1, leve: 1, flaque: 2, ballons: 3, petit: 4, danse: 5, chariot: 6, lampions: 7, haie: 8 };
const GLISSE = 9, PRUDENT = 1.7; // sous cette vitesse, on traverse une flaque sans déraper ; GLISSE : secousse du plateau (m/s²)

export function creerService(dire = () => { }, depart = 0) {
  const G = { t: 0, n: -1, x: 0, z: 0, vx: 0, vz: 0, ux: 0, uz: 0, haut: 0, score: 0, oups: 0, serie: 0, servis: 0, sauves: 0, depart, obst: [], tables: [], gens: [], comptoirs: [], pourboire: 1, chrono: 0, glisse: null, derape: 0, force: 0, sens: 1, chutes: 0, glissades: 0, fini: false, zmin: 0, ralenti: 1, propre: true };
  const P = G.P = creerPlateau((nom, p, v) => {
    if (nom === 'chute') { G.oups++; G.chutes++; G.serie = 0; G.propre = false; const c = G.gens.find(c => c.sert === p); if (c) { c.etat = 'triste'; c.sert = null; } emouvoir('surpris', 9); dire('chute', p); if (G.oups >= OUPS) { G.fini = true; dire('fin'); } }
    else { if (nom === 'sauve') { G.sauves++; G.score += 5; emouvoir('bravo', 5); } else if (nom === 'vacille') emouvoir('surpris', 5); dire(nom, p, v); }
  });
  // les convives alentour réagissent
  const emouvoir = (h, r) => { for (const g of G.gens) if (Math.hypot(g.x - G.x, g.z - G.z) < r && g.etat !== 'triste') { g.emoi = h; g.tEmoi = h === 'bravo' ? hasard(1.4, 2.4) : hasard(.9, 1.6); } }; G.emouvoir = emouvoir;

  /* ── Construire ── */
  let id = 0; const etres = o => { const g = { id: ++id, e: Math.floor(Math.random() * GENS), t: hasard(.9, 1.1), ph: hasard(0, 20), geste: 'mange', cap: 0, assis: true, marche: 0, emoi: '', tEmoi: 0, etat: '', annonce: 0, look: Math.random(), ...o }; G.gens.push(g); return g; };
  function table(x, z, places, extra = {}) { // places : angles des convives autour de la table
    const t = { id: ++id, x, z, r: .62, corps: 1, k: 'table', v: Math.floor(Math.random() * 4), L: styleEn(z, depart), a: hasard(0, 6), gens: [], ...extra }; G.tables.push(t); G.obst.push(t);
    const paire = places.length > 1 ? pick(['trinque', 'bavarde', 'bavarde', 'rit']) : pick(['mange', 'mange', 'reve', 'dort']); let der = -1;
    for (const a of places) { const c = Math.cos(a) * .78; t.d0 = Math.min(t.d0 || 0, c); t.d1 = Math.max(t.d1 || 0, c); } // table et chaises : un seul bloc arrondi, sans recoin où rester coincé
    places.forEach((a, i) => { let e; do e = Math.floor(Math.random() * GENS); while (e === der); der = e; const r = .84 + hasard(-.02, .04), g = etres({ e, x: x + Math.sin(a) * r, z: z + Math.cos(a) * r, cap: a + Math.PI, geste: i > 1 || Math.random() < .28 ? 'mange' : paire, rang: i, t: Math.random() < .2 && i ? hasard(.68, .78) : hasard(.92, 1.12), table: t }); t.gens.push(g); });
    return t;
  }
  function rang(k, z, n) { // ce qui se met en travers, au milieu ; un passage d'au moins deux mètres reste toujours libre
    const s = Math.random() < .5 ? -1 : 1, vite = 1 + Math.min(1.2, n * .03), debout = o => etres({ assis: false, geste: 'debout', ...o });
    if (k === 'ilot') table(s * hasard(.5, 1.3), z, [0, Math.PI]);
    else if (k === 'ballons') { const g = debout({ x: s * 2.75, z, cap: -s * Math.PI / 2, geste: 'ballons' }); G.obst.push({ k, g, x: g.x, z, r: .36, corps: 1, s, v: .85 * vite, ph: 0, tt: 0 }); }
    else if (k === 'petit') { const g = debout({ x: s * 2.85, z, cap: -s * Math.PI / 2, t: .62, geste: 'balle' }); G.obst.push({ k, g, x: g.x, z, r: .26, corps: 1, s, v: 1.7 * vite, ph: 0, tt: 0, balle: { x: s * 2.4, y: .2, z: z + .1, a: 0, c: Math.floor(Math.random() * 3) } }); }
    else if (k === 'danse') { const x = s * hasard(.8, 1.4), o = { k, x, z, r: .82, corps: 1, a: hasard(0, 6), s }; o.duo = [0, 1].map(() => debout({ x, z, geste: 'danse' })); G.obst.push(o); }
    else if (k === 'chariot') { const g = debout({ x: s * 2, z, geste: 'pousse' }); G.obst.push({ k, g, x: s * 1.9, z, r: .5, corps: 1, bas: 1, s: -s, l: 1.9, v: .7 * vite, att: hasard(0, 1), L: styleEn(z, depart) }); }
    else if (k === 'flaque') { const f = (x, z) => G.obst.push({ k, x, z, r: hasard(1, 1.25) + Math.min(.35, n * .03), L: styleEn(z, depart), a: hasard(0, 6), v: Math.floor(Math.random() * 3) }); f(s * hasard(.7, 1.4), z); if (n > 6 && Math.random() < .6) f(-s * hasard(1, 1.6), z - 2.1); } // plus tard, deux flaques à contourner en zigzag
    else if (k === 'lampions') G.obst.push({ k, x: 0, z, w: 9.2, d: .3, hauts: 1, L: styleEn(z, depart) });
    else if (k === 'haie') { // passage large d'un côté, passage étroit au milieu pour qui lève son plateau
      const bouts = s < 0 ? [[-2.95, -.75], [.2, .85]] : [[-.85, -.2], [.75, 2.95]]; for (const [p, q] of bouts) G.obst.push({ k: 'haie', x: (p + q) / 2, z, w: q - p, d: .3, corps: 1, bas: 1, L: styleEn(z, depart) }); }
  }
  let zfin = -7, prochain = 0, dernier = '';
  function tournee(n) { // un comptoir, puis des rangs : obstacles au milieu, tables et convives sur les côtés
    const z0 = zfin, plats = commande(n), nr = 2 + plats.length + Math.min(4, Math.floor(n / 4)), c = { x: -XT + .1, z: z0, n, plats, L: styleEn(z0, depart) }, dur = exigence(n);
    c.chef = etres({ x: c.x - .1, z: z0 - 1.02, cap: .5, assis: false, geste: 'chef', chef: true, t: 1.25 }); G.comptoirs.push(c); G.obst.push(Object.assign(c, { k: 'comptoir', w: 2.2, d: 1.5, corps: 1 })); table(XT, z0 + .2, [Math.PI / 2, pick([0, Math.PI])]);
    const permis = Object.keys(APPARAIT).filter(k => APPARAIT[k] <= n), part = Math.min(1, .3 + n * .1), quand = plats.map((_, i) => Math.round((i + 1) * nr / plats.length)), ordre = plats.map((k, i) => i).sort(() => Math.random() - .5);
    for (let i = 1; i <= nr; i++) {
      const zr = z0 - .6 - (i - .5) * PAS, zt = zr - PAS / 2; let k = ''; if (permis.length && i > 0 && Math.random() < part) { const neufs = permis.filter(q => APPARAIT[q] === n); k = i === 2 && neufs.length ? pick(neufs) : pick(permis.length > 1 ? permis.filter(q => q !== dernier) : permis); dernier = k; }
      for (const s of [-1, 1]) G.obst.push({ k: 'bac', x: s * 4.12, z: zr + hasard(-.1, .1), w: 1.15, d: 1.7, corps: 1, v: Math.floor(Math.random() * 3), L: styleEn(zr, depart) });
      const T = [-1, 1].map(s => { const nb = Math.random(), o = s * Math.PI / 2; return table(s * XT, zt + hasard(-.35, .35), nb < .16 ? [o] : nb < .4 ? [o, 0] : nb < .68 ? [o, Math.PI] : nb < .84 ? [Math.PI, 0] : [o, 0, Math.PI]); });
      if (k === 'leve') { const s = Math.random() < .5 ? 0 : 1, t = T[s]; let g = t.gens.find(g => Math.cos(g.cap + Math.PI) > .9); if (!g) k = 'ballons'; else { g.leve = true; G.obst.push({ k: 'leve', g, x: g.x, z: g.z, r: .36, s: s ? 1 : -1, x0: g.x, z0: g.z, ph: 0, tt: 0 }); } }
      if (k && k !== 'leve') rang(k, zr, n);
      const q = quand.indexOf(i); if (q >= 0) { const t = pick(T), g = t.gens.find(g => !g.leve) ?? etres({ x: t.x + Math.sign(t.x) * .84, z: t.z, cap: -Math.sign(t.x) * Math.PI / 2, table: t }); Object.assign(g, { etat: 'attend', plat: plats[ordre[q]], i: ordre[q], n, geste: 'leve-patte', t: Math.max(.95, g.t) }); }
    }
    zfin = z0 - .6 - nr * PAS - 5.2; c.dur = dur; c.par = 2.6; // secondes accordées par rang pour un bon pourboire
  }
  const etendre = () => { while (zfin > G.z - HORIZON) tournee(prochain++); };
  G.debut = () => { for (const s of [-1, 1]) for (const z of [-2.6, 2.4, 7.4]) if (z < 5) table(s * XT, z, z < 0 ? [s * Math.PI / 2, Math.PI] : [s * Math.PI / 2]); etendre(); };

  /* ── Servir ── */
  const attendus = () => G.gens.filter(c => c.etat === 'attend' && c.n === G.n && c.sert), spot = c => ({ x: Math.sign(c.x) * 2.2, z: c.table.z, r: 2.1, c });
  G.cible = () => { let m = null; for (const c of attendus()) if (!m || c.z > m.z) m = c; if (m) return spot(m); const c = G.comptoirs.find(c => c.n === G.n + 1); return c && { x: -.9, z: c.z + .2, r: 1.5, comptoir: c }; };
  function charger(c) {
    for (const p of [...P.plats]) { P.retirer(p); dire('rendu', p, 0, c); } for (const g of attendus()) { g.etat = ''; g.sert = null; }
    if (G.n >= 0 && G.propre && G.oups > 0) { G.oups--; dire('cloche'); } G.propre = true; G.n = c.n; P.charger(c.plats, c.dur); for (const g of G.gens) if (g.etat === 'attend' && g.n === c.n) g.sert = P.plats[g.i]; G.chrono = 0; dire('charge', P.plats, 0, c);
  }
  // on a dépassé un client sans le servir : un autre gourmand, plus loin, réclame le plat
  function relais(c) {
    const p = c.sert, fin = G.comptoirs.find(q => q.n === G.n + 1)?.z ?? -1e9, l = G.gens.filter(g => g.assis && !g.leve && !g.etat && Math.abs(g.x) > 3 && g.z < G.z - 7 && g.z > fin + 3).sort((a, b) => b.z - a.z)[0]; c.etat = 'rate'; c.sert = null; c.geste = 'mange';
    if (l) { Object.assign(l, { etat: 'attend', plat: p.k, sert: p, n: G.n, geste: 'leve-patte' }); dire('relais', l); }
  }

  /* ── Contacts ── cercle (corps ou plateau) contre obstacle : renvoie la sortie la plus courte */
  const contact = (o, r) => { let dx, dz, e; if (o.r) { dx = G.x - o.x; dz = G.z - borne(G.z, o.z + (o.d0 || 0), o.z + (o.d1 || 0)); const d = Math.hypot(dx, dz) || .001; e = o.r + r - d; dx /= d; dz /= d; } else { const px = borne(G.x, o.x - o.w / 2, o.x + o.w / 2), pz = borne(G.z, o.z - o.d / 2, o.z + o.d / 2); dx = G.x - px; dz = G.z - pz; const d = Math.hypot(dx, dz); if (d < 1e-4) { dx = 0; dz = 1; e = r + o.d / 2; } else { e = r - d; dx /= d; dz /= d; } } return e > 0 ? [dx, dz, e] : null; };
  const appui = [0, 0]; // s'appuyer contre une table ne secoue pas le plateau
  const cogne = (nx, nz, e, o, vo = 0) => { G.x += nx * e; G.z += nz * e; const vn = (G.vx - vo) * nx + G.vz * nz; if (vn >= 0) return; const q = -vn * 1.12, dx = nx * q, dz = nz * q; G.vx += dx; G.vz += dz; G.ux += dx * .7; G.uz += dz * .7; if (-vn < .6) { appui[0] += dx; appui[1] += dz; return; } P.choc(dx, dz); if (o.g || o.gens) for (const g of o.gens || [o.g]) { g.emoi = 'surpris'; g.tEmoi = 1; } if (-vn > .9) dire('choc', o, -vn); };

  /* ── Ceux qui se lèvent, traversent, dansent ── chacun s'annonce avant de bouger : « ph » 1 est l'annonce */
  function vivre(o, dt) {
    const g = o.g, pres = G.z - o.z, va = (x, z, v) => { const dx = x - g.x, dz = z - g.z, d = Math.hypot(dx, dz), q = Math.min(d, v * dt); if (d > .02) { g.x += dx / d * q; g.z += dz / d * q; g.cap += Math.atan2(Math.sin(Math.atan2(dx, dz) - g.cap), Math.cos(Math.atan2(dx, dz) - g.cap)) * Math.min(1, dt * 9); } g.marche = d > .02 ? v : 0; return d < .05; }, passe = p => { o.ph = p; o.tt = 0; if (p === 1) { g.annonce = 1; dire('annonce', o); } else g.annonce = 0; };
    o.tt += dt;
    if (o.k === 'leve') {
      if (!o.ph) { if (pres < 8.5 && pres > 1) passe(1); } else if (o.ph === 1) { if (o.tt > 1.5) { passe(2); g.assis = false; g.geste = 'debout'; o.corps = 1; } }
      else if (o.ph === 2) { if (va(o.s * 1.75, o.z0 + .45, 1.3)) { passe(3); g.geste = 'etire'; } } else if (o.ph === 3) { g.marche = 0; if (o.tt > 2.4) { passe(4); g.geste = 'debout'; } }
      else if (o.ph === 4 && va(o.x0, o.z0, 1.3)) { passe(5); g.assis = true; g.marche = 0; g.cap = o.z0 > g.table.z ? Math.PI : 0; g.geste = 'mange'; o.corps = 0; } o.x = g.x; o.z = g.z;
    } else if (o.k === 'ballons' || o.k === 'petit') {
      const b = o.balle; if (!o.ph) { if (pres < 9.5) passe(1); if (b) b.y = .2; }
      else if (o.ph === 1) { if (b) b.y = .2 + Math.abs(Math.sin(o.tt * 6.5)) * .75; if (o.tt > 1.5) passe(2); }
      else if (o.ph === 2) { if (b) { b.x += (-o.s * 2.95 - b.x > 0 ? 1 : -1) * Math.min(Math.abs(-o.s * 2.95 - b.x), 2.1 * dt); b.y = .2 + Math.abs(Math.sin(o.tt * 5)) * .3 * Math.max(0, 1 - o.tt * .5); b.a += dt * 9 * -o.s; } if ((!b || o.tt > .55) && va(-o.s * 2.75, o.z, o.v)) { passe(3); g.marche = 0; g.cap = 0; g.geste = b ? 'saute' : 'ballons'; } }
      o.x = g.x;
    } else if (o.k === 'danse') { o.a += dt * 1.7; o.duo.forEach((g, i) => { const a = o.a + i * Math.PI; g.x = o.x + Math.sin(a) * .42; g.z = o.z + Math.cos(a) * .42; g.cap = a + Math.PI; g.marche = .8; }); }
    else if (o.k === 'chariot') { const a = o.x; if (o.att > 0) { o.att -= dt; if (o.att <= 0) dire('annonce', o); } else { o.x += o.s * o.v * dt; if (Math.abs(o.x) > o.l) { o.x = Math.sign(o.x) * o.l; o.s *= -1; o.att = 1.3; } } o.vx = (o.x - a) / dt; const u = o.att > 0 ? lisse(1 - o.att / 1.1) : 1; g.x = o.x - o.s * .82 * (u * 2 - 1); g.z = o.z - Math.sin(u * Math.PI) * .75; g.cap = o.s * Math.PI / 2 * (u * 2 - 1); g.marche = o.att > 1.2 ? 0 : o.v; }
  }

  // mx, mz : la commande, de -1 à 1 ; lever : vrai si l'action est tenue
  G.avance = (dt, mx, mz, lever) => {
    if (G.fini) return; const bas = P.plats.some(p => p.bascule > 0); G.ralenti += ((bas ? .7 : 1) - G.ralenti) * Math.min(1, dt * 10); dt *= G.ralenti; G.t += dt; const m = Math.hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; }
    const sous = G.obst.find(o => o.k === 'flaque' && Math.hypot(o.x - G.x, o.z - G.z) < o.r) || null, allure = Math.hypot(G.vx, G.vz);
    // entrer vite sur l'eau ou la glace : les pieds partent, on ne dirige presque plus et le plateau valse. La glace emmène plus loin.
    if (sous && sous !== G.glisse && allure > PRUDENT) { G.force = borne(.45 + .55 * (allure - PRUDENT) / (REG.vmax * .9 - PRUDENT), 0, 1); G.derape = G.duree = sous.L === 2 ? 1.15 : .85; G.sens = Math.random() < .5 ? -1 : 1; G.glissades++; dire('derape', sous, G.force); } else if (sous && !G.glisse) dire('clapote', sous);
    G.glisse = sous; G.derape = Math.max(0, G.derape - dt); const k = 1 - Math.exp(-dt / (REG.elan * (G.derape ? 7 : sous ? 1.8 : 1))), av = [G.vx, G.vz];
    G.ux += (mx * REG.vmax - G.ux) * k; G.uz += (mz * REG.vmax - G.uz) * k; G.vx += (G.ux - G.vx) * k; G.vz += (G.uz - G.vz) * k; let ax = (G.vx - av[0]) / dt, az = (G.vz - av[1]) / dt; G.x += G.vx * dt; G.z += G.vz * dt; appui[0] = appui[1] = 0;
    let but = lever ? 1 : 0; for (const o of G.obst) {
      const d = G.z - o.z; if (d > 16 || d < -9) continue; if (o.g || o.duo) vivre(o, dt); if (Math.abs(d) > 3) continue;
      if (o.corps) { const c = contact(o, CORPS); if (c) { cogne(...c, o, o.vx); if (mz < -.2 && Math.abs(mx) < .6 && c[1] > .3) { const s = Math.abs(o.x) > 2.4 ? -Math.sign(o.x) : Math.sign(G.x - o.x) || 1; G.x += s * 1.5 * dt * c[1]; } } } // face à une table, on glisse vers le passage au lieu de rester coincé
      if (o.bas) { const c = contact(o, BORD); if (c) { if (G.haut < .6) { if (o.k === 'haie') but = Math.max(but, .75); else cogne(...c, o, o.vx); } else but = Math.max(but, .75); } } // le serveur lève tout seul son plateau au-dessus d'une haie : le faire d'avance évite le sursaut
      if (o.hauts) { const c = contact(o, BORD); if (c) { if (but > .35) { but = .35; if (!o.t || G.t - o.t > .6) { o.t = G.t; dire('frole', o); } } } }
    }
    const h = G.haut; G.haut += borne(but - G.haut, -dt * 3.6, dt * 3.6); if (!lever && G.haut - h > dt * 3 && G.haut < .12) P.choc(0, .7);
    if (Math.abs(G.x) > L - CORPS) cogne(-Math.sign(G.x), 0, Math.abs(G.x) - L + CORPS, { k: 'mur' }); if (G.z > G.zmin + 13) cogne(0, -1, G.z - G.zmin - 13, { k: 'retour' });
    if (G.derape) { const u = 1 - G.derape / G.duree, q = G.force * GLISSE * borne(1.75 / P.dur, 1, 1.6) * (1 - u * .55), a = u * G.duree * 6; ax += G.sens * Math.cos(a) * q; az += Math.sin(a) * q * .6; G.vx += G.sens * Math.cos(a) * G.force * 3.4 * dt; } P.allure = Math.hypot(G.vx, G.vz); if (P.valse && !G.derape) for (const p of P.plats) if (p.bascule > 0) p.bascule = Math.max(p.bascule, .85); P.valse = G.derape ? G.force : 0; // la glissade finie, il reste toujours le temps de s'arrêter
    ax += appui[0] / dt; az += appui[1] / dt; P.avance(dt, borne(ax, -16, 16), borne(az, -16, 16), G.haut); if (G.fini) return; G.chrono += dt; for (const g of G.gens) if (g.tEmoi > 0 && (g.tEmoi -= dt) <= 0) g.emoi = '';
    G.zmin = Math.min(G.zmin, G.z); etendre(); if (G.zmin < (G.net ?? 0) - 4) { G.net = G.zmin; const f = o => o.z < G.zmin + 24; G.obst = G.obst.filter(f); G.tables = G.tables.filter(f); G.gens = G.gens.filter(f); G.comptoirs = G.comptoirs.filter(f); }
    const c = attendus(); G.pourboire = c.length ? borne(1.3 - .75 * G.chrono / 14, .4, 1) : 1;
    for (const q of c) { const s = spot(q); if (Math.hypot(s.x - G.x, s.z - G.z) < s.r) { const p = q.sert; G.serie++; G.servis++; const gain = Math.round(p.prix * p.vol * G.pourboire * (1 + Math.min(2, (G.serie - 1) * .1))); G.score += gain; q.etat = 'servi'; q.sert = null; q.geste = 'mange'; P.retirer(p); G.chrono = 0; emouvoir('bravo', 6); dire('servi', p, gain, q); } else if (q.z > G.z + 6) relais(q); }
    const s = G.comptoirs.find(q => q.n === G.n + 1); if (s && G.z < s.z + .6) charger(s);
  };

  // joueur automatique : adresse de 0 (fonce sans regarder le plateau) à 1 (dose, rattrape et contourne de loin)
  G.robot = (adresse = 1) => {
    const c = G.cible(); if (!c) return [0, -1, 0]; const v = .62 + .38 * (1 - adresse), la = !c.comptoir && Math.abs(G.z - c.z) < 2.2, loin = 1.6 + 2.2 * adresse, obs = G.obst.filter(o => o.corps && !(o.w && o.k === 'comptoir' && G.x > -1.8) && G.z - o.z > -.5 && G.z - o.z < (la ? .9 : loin + 1.5)), tz = c.z; const eaux = G.obst.filter(o => o.k === 'flaque' && G.z - o.z > -o.r && G.z - o.z < loin + 1.5); let tx = Math.abs(G.z - tz) < 5 && !c.comptoir ? c.x * .75 : borne(G.x, -1.9, 1.9), mieux = 1e9, choix = tx;
    for (let x = -2.6; x <= 2.61; x += .4) { let q = Math.abs(x - tx) * .5 + Math.abs(x - G.x) * .35; for (const o of obs) { if (Math.abs(G.z - o.z) < (o.d1 || 0) + (o.r || .3) + .2 && (G.x - o.x) * (x - o.x) < 0) q += 9; const r = (o.r || o.w / 2) + CORPS + .22, ox = o.x + (o.vx || (o.ph === 2 ? -o.s * o.v : 0)) * .5; if (Math.abs(x - ox) < r) q += 6 * (r - Math.abs(x - ox)) + 2; } for (const o of eaux) if (Math.abs(x - o.x) < o.r + .1) q += 2.5 * adresse; if (q < mieux) { mieux = q; choix = x; } }
    let dx = (choix - G.x) * 1.3, dz = -1; if (G.z < tz - .4 && !c.comptoir) dz = .6; const bloc = obs.some(o => G.z - o.z < 1.2 + (o.d1 || 0) + (o.r || .3) && G.z - o.z > 0 && Math.abs(o.x - G.x) < (o.r || o.w / 2) + CORPS + .05); if (la && Math.abs(c.x - G.x) > 1.2) dz *= .3; if (bloc && adresse > .2) dz = Math.abs(dx) > .15 ? -.25 : .3; const d = Math.hypot(dx, dz) || 1; if (d > 1) { dx /= d; dz /= d; } dx *= v; dz *= v; if (adresse > .3 && eaux.some(o => Math.hypot(o.x - G.x, o.z - G.z) < o.r + .7)) { dx *= .5; dz *= .5; }
    let sx = 0, sz = 0; for (const p of P.plats) if (p.k === 'melon') { sx += p.vx * .35; sz += p.vz * .35; } else { sx += (p.lx + p.mx * .1) * 1.6; sz += (p.lz + p.mz * .1) * 1.6; } const h = P.plats.some(p => p.bascule > 0) ? .3 + .7 * (1 - adresse) : 1; return [dx * h + sx * adresse, dz * h + sz * adresse, G.obst.some(o => o.k === 'haie' && Math.abs(o.z - G.z) < 1.8 && Math.abs(o.x - G.x) < o.w / 2 + 1) ? adresse > .3 : 0];
  };
  return G;
}
