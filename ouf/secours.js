// « Ouf » : les règles, sans affichage. Une tournée enchaîne les secours ; chacun se fait avec un seul outil : l'échelle, la lance ou la toile.
// Tout se passe dans un cadre de 9 mètres sur 9, vu de face : x de -4,5 à 4,5, y de 0 (le trottoir) à 9.
export const COEURS = 3, BORD = 4.4, HAUT = 8.7, TOILE_Y = 1.72, BASE = [-4.25, 2.1], LANCE = [-2.15, 1.3], TAPIS = [-1.9, .95];
const borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), PI = Math.PI;
export const TEMPS = { route: 3.3, arrive: 1.9, bravo: 2.7, rate: 2.5 };
// outil : ce que tient le pompier ; places : où les choses se passent (le décor de lieux.js suit ces mesures)
export const SECOURS = {
  chat: { outil: 'echelle', titre: 'Minou a le vertige', places: [[-.1, 4.9], [2.7, 4.5], [1.3, 6.9], [3.5, 6.1], [.1, 6.5], [1.9, 5.4]] },
  balcon: { outil: 'echelle', titre: 'Mamie est enfermée dehors', places: [[.3, 5.05], [3.1, 5.05], [.3, 7.35], [3.1, 7.35], [3.1, 2.75], [.3, 2.75]] },
  ballons: { outil: 'echelle', titre: 'Elle s\'envole !', places: [[.6, 2.4], [2.8, 2.1], [1.7, 3], [3.6, 2.8], [-.2, 3.2]] },
  etoile: { outil: 'echelle', titre: 'Une étoile est tombée', places: [[1.5, 3.7], [3.5, 3.3], [.1, 3.15], [2.6, 3.95], [3.95, 2.9]], crochets: [[1.2, 8.1], [-1.4, 7.7], [3.5, 7.5], [2.4, 6.7], [-.2, 7]] },
  oisillons: { outil: 'echelle', titre: 'Tombés du nid', places: [[1.1, .75], [3.2, .75], [-.1, .75], [2.2, .75], [4, .75]], nid: [2.5, 7.25] },
  barbecue: { outil: 'lance', titre: 'Les saucisses ont trop chaud', places: [[1.5, 2.15], [3.3, 3.85], [-.35, 1.75], [3.6, 1.7], [2.5, 1.15], [-1.2, 1.1], [2.2, 3.7], [4.1, 3.1]], gens: [[.45, 1.05]] },
  gateau: { outil: 'lance', titre: 'Mamie a cent ans', places: [[-.1, 3.05], [1, 2.95], [2.2, 2.95], [3.3, 3.05], [.45, 4.75], [1.6, 4.65], [2.75, 4.75], [1.1, 6.35], [2.1, 6.35]], gens: [[-1.35, 1.1]] },
  dragon: { outil: 'lance', titre: 'Le dragon a le hoquet', places: [[-.9, 1], [.4, .95], [1.6, .9], [2.9, .95], [4, 1.05], [-.5, 2.9], [3.9, 3.1]] },
  maison: { outil: 'lance', titre: 'La soupe a brûlé', places: [[-.3, 2.35], [1.75, 2.35], [3.8, 2.35], [-.3, 4.6], [1.75, 4.6], [3.8, 4.6], [-.3, 6.85], [1.75, 6.85], [3.8, 6.85]] },
  fleurs: { outil: 'lance', titre: 'Les fleurs ont soif', places: [[.2, 1.55], [2.1, 2.35], [3.9, 3.15], [-.9, 3.3], [1, 4.75], [2.9, 5.6], [-.7, 6.2]], gens: [[1.15, 1.05]] },
  chatons: { outil: 'toile', titre: 'Sautez, les chatons !', places: [[-.3, 5.6], [1.75, 7.1], [3.6, 5.6]] },
  piano: { outil: 'toile', titre: 'Jour de déménagement', places: [[1.75, 7.2]] },
  danseuse: { outil: 'toile', titre: 'La danseuse a trop d\'élan', places: [[1.75, 6.6]] },
  oeufs: { outil: 'toile', titre: 'La poule est montée sur le toit', places: [[1.4, 6.55]] },
  lessive: { outil: 'toile', titre: 'Le vent vole le linge', places: [[-.6, 8], [1.2, 8.3], [3, 8]] },
};
const PAR = { echelle: ['chat', 'balcon', 'ballons', 'etoile', 'oisillons'], lance: ['barbecue', 'gateau', 'fleurs', 'maison', 'dragon'], toile: ['chatons', 'oeufs', 'piano', 'lessive', 'danseuse'] };
export const OUTILS = Object.keys(PAR), NOMS = Object.keys(SECOURS), OBJETS = ['coussin', 'vase', 'fauteuil', 'aquarium', 'piano', 'lampe'], POIDS = { coussin: .5, lampe: .85, vase: 1, aquarium: 1.05, fauteuil: 1.15, piano: 1.3 }, LINGE = ['chemise', 'culotte', 'chaussette', 'drap'];

export function creerTournee(dire = () => { }, graine = Math.random() * 1e9 | 0) {
  const al = () => { graine = graine + 0x6D2B79F5 | 0; let t = Math.imul(graine ^ graine >>> 15, 1 | graine); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, entre = (a, b) => a + al() * (b - a), tire = l => l[al() * l.length | 0], melange = l => { l = [...l]; for (let i = l.length; i-- > 1;) { const j = al() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const G = { n: 0, sauves: 0, coeurs: COEURS, serie: 0, phase: 'repos', t: 0, M: null, but: { x: 0, y: 4 }, suivant: null }, sacs = {}, R = { x: 0, y: 3 }; let ordre = [], force = null;
  // chaque trio de secours emploie les trois outils ; une situation ne revient qu'après toutes les autres du même outil
  function choisir(n) { if (force) return force; if (n % 3 === 0) { ordre = n ? melange(OUTILS) : ['echelle', 'toile', 'lance']; if (ordre[0] === G.M?.outil) ordre.reverse(); } const o = ordre[n % 3]; if (!sacs[o]?.length) { const l = sacs[o] ? melange(PAR[o]) : [PAR[o][0], ...melange(PAR[o].slice(1))]; if (l[0] === G['der' + o]) l.push(l.shift()); sacs[o] = l; } return G['der' + o] = sacs[o].shift(); }

  /* ── Préparer un secours : d monte d'un point toutes les deux ou trois interventions, sans plafond ── */
  function preparer(id, n) {
    const S = SECOURS[id], d = n / 2, v = 1 + .11 * d ** .92, P = S.places, M = { id, n, d, v, outil: S.outil, titre: S.titre, cibles: [], dangers: [], gens: [], feux: [], jets: [], fait: 0, total: 1, calme: 1, duree: 20, t: 0, me: { x: 0, y: 0, vx: 0, vy: 0, w: .9 }, choc: 0, prevu: 0 }, k = (a, b, m = 99) => Math.min(m, Math.floor(a + b * d)), pl = melange(P);
    if (S.outil === 'echelle') {
      Object.assign(M.me, { x: -2.4, y: 2.7 }); const T = id === 'oisillons' ? k(3, 1) : id === 'etoile' ? k(2, .6, 5) : k(3, .8), N = Math.min(T, id === 'oisillons' ? 5 : 3), c = (p, o = {}) => ({ x: p[0], y: p[1], x0: p[0], y0: p[1], etat: 'attend', ph: al() * 6, i: M.cibles.length, ...o }), L = n < 1 ? P : pl;
      for (let i = 0; i < N; i++) M.cibles.push(c(L[i], id === 'ballons' ? { vol: .3 * v, amp: Math.min(1.5, .5 + d * .14) } : {})); M.total = T; M.reste = T - N; M.neuf = p => c(p, id === 'ballons' ? { vol: .3 * v, amp: Math.min(1.5, .5 + d * .14), nait: 0 } : { nait: 0 }); M.att = 1; M.vm = 3.2 * v ** .4; M.lache = id === 'oisillons' ? [S.nid] : id === 'etoile' ? S.crochets.slice(0, T) : [TAPIS];
      M.pris = new Set(); if (id === 'chat' && d >= 2) M.cibles.forEach((c, i) => { c.saute = 3.5 + i * 1.3; });
      const B = k(.1, id === 'chat' ? .36 : id === 'etoile' ? .4 : id === 'ballons' ? .62 : .5, 5), genre = { chat: ['abeille'], balcon: ['linge', 'linge', 'pigeon'], ballons: ['pigeon', 'nuage'], etoile: ['nuage', 'chauve'], oisillons: ['abeille', 'pigeon'] }[id];
      for (let i = 0; i < B; i++) { const g = genre[i % genre.length], q = i / Math.max(1, B); if (g === 'abeille') M.dangers.push({ g, r: .28, cx: [.6, -.9, 2.4, 1.5, -1.2, 3][i], cy: [3.4, 5.4, 3.3, 5.9, 3.2, 5.2][i], ax: entre(1.1, 1.6), ay: entre(.5, .9), w: (i % 2 ? -1 : 1) * 1.15 * v, ph: q * 6 }); if (g === 'linge') M.dangers.push({ g, r: .46, cx: [1.7, -1.1, 1.7, -1.1][i % 4], cy: [6.1, 4.3, 3.8, 7.2][i % 4], ax: .9, w: 1.25 * v, ph: q * 6 }); if (g === 'pigeon' || g === 'chauve') M.dangers.push({ g, r: .36, sens: i % 2 ? -1 : 1, y0: entre(3.8, 6.8), vit: 2.1 * v, x: 99, y: 5, pause: 1.5 + i * 1.7 }); if (g === 'nuage') M.dangers.push({ g, r: .68, cx: 0, cy: [5.6, 4.8, 6.4][i % 3], ax: 3, w: .55 * v, ph: q * 6 + 2 }); }
      M.duree = (9 + T * (id === 'oisillons' ? 4.6 : id === 'etoile' ? 7.5 : 5)) / (1 + .04 * d) + 2;
    } else if (S.outil === 'lance') {
      Object.assign(M.me, { x: 0, y: 3 }); M.eau = { x: 0, y: 3 }; M.places = P.map(p => ({ x: p[0], y: p[1], pris: 0 })); M.gens = (S.gens || []).map(p => ({ x: p[0], y: p[1], x0: p[0], sec: 0 })); M.max = k(2, .55, P.length - 1); M.pas = Math.max(.5, 2.1 / v); M.att = 1.2;
      if (id === 'fleurs') { const N = k(3, .7, P.length), L = melange(P.slice(0, N)); L.forEach((p, i) => M.cibles.push({ x: p[0], y: p[1], soif: 1, etat: 'attend', i, plein: 1.7 + .07 * d })); M.total = N; M.duree = 6 + N * (3.3 + .02 * d); }
      else if (id === 'dragon') { M.cibles.push({ x: 1.6, y: 3.3, x0: 1.6, soif: 1, etat: 'attend', plein: 5 + .3 * d, amp: Math.min(1.7, .5 + .3 * d), i: 0 }); M.total = 1; M.reste = 99; M.hoquet = 2.2; M.duree = 19 + 1.6 * d; }
      else { M.total = id === 'gateau' ? k(8, 1.7) : k(5, 1.15); M.reste = M.total; const N = id === 'gateau' ? Math.min(P.length, M.total) : Math.min(2, M.total); if (id === 'gateau') M.max = P.length; for (let i = 0; i < N; i++) allumer(M, (n < 3 && id === 'barbecue' ? P.map((_, j) => j) : melange(P.map((_, j) => j)))[i], .1); M.duree = 6 + M.total * (id === 'gateau' ? 1.55 : 2.2) / (1 + .1 * d); }
      if (id === 'maison') { const l = melange(P.map((_, i) => i)).filter(i => !M.places[i].pris).slice(0, k(1, .34, 3)); for (const i of l) { M.places[i].pris = 9; M.gens.push({ x: P[i][0], y: P[i][1], x0: P[i][0], sec: 0, fixe: 1 }); } M.max = Math.min(M.max, P.length - l.length); }
    } else {
      Object.assign(M.me, { x: 0, y: TOILE_Y, w: Math.max(.52, .98 - .035 * d) }); M.g = (id === 'danseuse' ? 4.6 : 3) * v ** (id === 'chatons' || id === 'piano' ? 1.45 : 1.15); M.total = { chatons: k(3, 1.05), oeufs: k(4, .9), piano: k(4, 1.05), lessive: k(4, 1.15), danseuse: k(4, 1.05) }[id]; M.pas = Math.max(.5, (id === 'lessive' ? 1.75 : 2.25) / v); M.att = .7; M.der = 0; M.duree = 11 + M.total * M.pas * 1.75; if (id === 'danseuse') M.danse = d >= 4 ? 2 : 1;
    }
    M.cote = 1; G.but.x = M.me.x; G.but.y = M.me.y; return M;
  }
  function allumer(M, i, att = .85) { const p = M.places[i]; if (p.pris) return; p.pris = 1; M.reste--; const f = { x: p.x, y: p.y, i, f: -att, max: M.id === 'gateau' ? .6 : 1.15 }; M.feux.push(f); if (G.phase === 'agit') dire('allume', f); }
  // un objet part : on sait d'avance où il tombera, pour que ce soit toujours rattrapable
  function lancer(M, bonus) {
    const S = SECOURS[M.id], q = bonus || {}, p = q.p || tire(S.places), id = M.id, k = id === 'piano' ? (M.jets.length ? tire(OBJETS) : 'coussin') : id === 'lessive' ? tire(LINGE) : id === 'oeufs' ? (M.d >= .9 && al() < Math.min(.36, .16 + .03 * M.d) ? 'botte' : 'oeuf') : id === 'danseuse' ? 'danseuse' : 'chaton', g = M.g * (POIDS[k] || 1), o = { k, x: p[0], y: p[1], x0: p[0], vx: 0, vy: 0, g, t: -(id === 'chatons' ? .8 : .55), etat: 'pret', i: M.no = (M.no || 0) + 1, ph: al() * 6 }; M.jets.push(o);
    const portee = Math.min(4.6, 3.2 * M.pas + .07 * M.d), but = borne(M.der + entre(-1, 1) * portee, -2.4, 3.9); o.but = Math.abs(but - M.der) < .7 ? borne(M.der + (M.der > .3 ? -1.4 : 1.4), -2.4, 3.9) : but;
    if (id === 'oeufs') { const c = al() < .5 ? -1 : 1; o.c = c; o.x = 1.4 + c * .5; o.x0 = o.x; o.but = c < 0 ? entre(-2.3, -.9) : entre(3.7, 4.1); if (al() < .5) o.but = entre(.1, 2.8); o.roule = 1; o.bord = o.but; o.t = 0; } M.der = o.but; if (id === 'chatons') o.saut = 2.1; if (id === 'danseuse') o.saut = 1.5; dire('annonce', o); return o;
  }
  // vitesse de côté pour tomber en `but` : on calcule la durée de la chute
  const viser = (o, but) => { const h = o.y - TOILE_Y, t = (o.vy + Math.sqrt(Math.max(0, o.vy * o.vy + 2 * o.g * h))) / o.g; o.vx = (but - o.x) / Math.max(.2, t); };

  const perdre = (M, v) => { M.calme -= v; }, gagner = (M, v) => { M.calme = Math.min(1, M.calme + v); };
  function agir(M, dt) {
    const me = M.me, B = G.but; M.t += dt; M.choc = Math.max(0, M.choc - dt); M.calme -= dt / M.duree;
    if (M.outil === 'echelle') {
      B.x = borne(B.x, -BORD + .4, BORD); B.y = borne(B.y, 1.15, HAUT); if (M.choc < 1) { let x = (B.x - me.x) * 7, y = (B.y - me.y) * 7; const l = Math.hypot(x, y), m = M.vm; if (l > m) { x *= m / l; y *= m / l; } const a = 1 - Math.exp(-dt * 11); me.vx += (x - me.vx) * a; me.vy += (y - me.vy) * a; } else { me.vx *= 1 - dt * 3; me.vy *= 1 - dt * 3; } me.x = borne(me.x + me.vx * dt, -BORD + .4, BORD); me.y = borne(me.y + me.vy * dt, 1.15, HAUT);
      const porte = M.cibles.filter(c => c.etat === 'porte'), la = M.cibles.filter(c => c.etat === 'attend');
      if (M.reste > 0 && la.length < 3 && (M.att -= dt) < 0) { const L = SECOURS[M.id].places.filter(p => Math.hypot(p[0] - me.x, p[1] - me.y) > 1.4 && !la.some(q => Math.hypot(q.x0 - p[0], q.y0 - p[1]) < .3)); if (L.length) { const c = M.neuf(tire(L)); M.reste--; M.att = 1; M.cibles.push(c); dire('encore', c); } }
      for (const c of M.cibles) { if (c.etat !== 'attend') continue; if (c.vol) { c.y = Math.min(HAUT - .9, c.y + c.vol * dt); c.x = borne(c.x0 + Math.sin(M.t * .9 * M.v + c.ph) * c.amp, -1.4, 4.1); } if (c.saute && (c.saute -= dt) < 0) { const L = SECOURS[M.id].places.filter(p => !M.cibles.some(q => q.etat === 'attend' && Math.hypot(q.x0 - p[0], q.y0 - p[1]) < .3)); c.saute = 4.5 / M.v ** .5; if (L.length) { const p = tire(L); c.de = [c.x, c.y]; c.x0 = p[0]; c.y0 = p[1]; c.u = 0; dire('bondit', c); } }
        if (c.u < 1) { c.u = Math.min(1, c.u + dt * 1.9); c.x = c.de[0] + (c.x0 - c.de[0]) * c.u; c.y = c.de[1] + (c.y0 - c.de[1]) * c.u + Math.sin(c.u * PI) * .8; }
        if (porte.length < 2 && Math.hypot(c.x - me.x, (c.y - me.y - .15) * .9) < .7) { c.etat = 'porte'; porte.push(c); gagner(M, .06); dire('prend', c, porte.length); } }
      if (porte.length) for (let i = 0; i < M.lache.length; i++) { const l = M.lache[i]; if (M.pris.has(i) || Math.hypot(l[0] - me.x, l[1] - me.y) > .95) continue; const L = M.id === 'etoile' ? porte.splice(0, 1) : porte.splice(0); for (const c of L) { c.etat = 'sauve'; c.ou = i; c.rang = M.fait++; dire('pose', c, M.fait); } if (M.id === 'etoile') M.pris.add(i); break; }
      for (const q of M.dangers) { if (q.vit) { if (q.pause > 0) { q.pause -= dt; if (q.pause <= 0) { q.x = -q.sens * 7.5; q.y1 = borne(me.y + entre(-1, 1), 3, 7.6); dire('crie', q); } } else { q.x += q.sens * q.vit * dt; q.y = q.y1 + Math.sin(M.t * 3 + q.y0) * .3; if (Math.abs(q.x) > 8) { q.x = 99; q.pause = entre(1.5, 3) / M.v; } } } else { const a = M.t * q.w + q.ph; q.x = q.cx + Math.sin(a) * q.ax; q.y = q.g === 'linge' ? q.cy - .25 * Math.cos(a * 2) : q.cy + Math.sin(a * (q.g === 'nuage' ? 1.7 : 2)) * (q.ay || .3); }
        const l = Math.hypot(q.x - me.x, q.y - me.y); if (M.choc <= 0 && l < q.r + .42) { M.choc = 1.25; me.vx = (me.x - q.x) / (l || 1) * 4.6; me.vy = (me.y - q.y) / (l || 1) * 4.6; perdre(M, .13); q.fier = 1; dire('pique', q); } }
      return M.fait >= M.total;
    }
    if (M.outil === 'lance') {
      B.x = borne(B.x, -1.5, BORD); B.y = borne(B.y, .7, HAUT); const a = 1 - Math.exp(-dt * 13); let x = B.x - me.x, y = B.y - me.y; const l = Math.hypot(x, y), m = 13 * dt; me.vx = me.vy = 0; const k = Math.min(1, m / (l * a || 1)) * a; me.x += x * k; me.y += y * k; const e = 1 - Math.exp(-dt * 9); M.eau.x += (me.x - M.eau.x) * e; M.eau.y += (me.y - M.eau.y) * e; const W = M.eau, touche = (o, r = .66) => Math.hypot(o.x - W.x, o.y - W.y) < r;
      M.mouille = 0; for (const f of M.feux) { if (f.f <= 0) { f.f += dt; if (f.f > 0) f.f = .25; continue; } f.f = Math.min(f.max, f.f + dt * (f.f < f.max * .75 ? .42 : .09) * M.v ** .5); if (touche(f)) { f.f -= dt * (M.id === 'gateau' ? 1.9 : 1.45); M.mouille = 1; if (f.f <= 0) { f.mort = 1; M.places[f.i].pris = 0; if (M.id !== 'dragon') M.fait++; gagner(M, .03); dire('eteint', f, M.fait); } } }
      M.feux = M.feux.filter(f => !f.mort); const vifs = M.feux.length; if (M.id === 'dragon') perdre(M, vifs * .006 * dt); else perdre(M, vifs * .0009 * M.d * dt);
      for (const c of M.cibles) { if (c.amp) c.x = c.x0 + Math.sin(M.t * .75 * M.v) * c.amp; if (c.etat !== 'attend') continue; if (touche(c, .78)) { c.soif -= dt / c.plein; M.mouille = 2; c.boit = .2; if (c.soif <= 0) { c.soif = 0; c.etat = 'sauve'; M.fait++; dire('boit', c, M.fait); } } else { c.boit = Math.max(0, (c.boit || 0) - dt); c.soif = Math.min(1, c.soif + dt * .025 * M.v); } }
      for (const g of M.gens) { if (!g.fixe && M.d >= 1 && M.id === 'barbecue') g.x = g.x0 + Math.sin(M.t * 1.1 * M.v) * 1.5 + .6; g.sec = Math.max(0, g.sec - dt); if (!g.sec && Math.hypot(g.x - W.x, g.y - W.y) < .5) { g.tremp = (g.tremp || 0) + dt; if (g.tremp > .28) { g.sec = 1.8; g.tremp = 0; perdre(M, .08); dire('mouille', g); } } else g.tremp = Math.max(0, (g.tremp || 0) - dt); }
      if (M.hoquet) { if (M.cibles[0].etat === 'attend' && (M.hoquet -= dt) < 0) { M.hoquet = Math.max(1.1, 2.9 / M.v); const L = M.places.map((p, i) => i).filter(i => !M.places[i].pris); dire('hoquet', M.cibles[0]); if (L.length && vifs < M.max + 1) allumer(M, tire(L), .55); } return M.cibles[0].etat === 'sauve' && !M.feux.length; }
      if (M.id === 'fleurs') return M.fait >= M.total;
      if (M.reste > 0 && vifs < M.max && ((M.att -= dt) < 0 || !vifs)) { M.att = M.pas; const L = M.places.map((p, i) => i).filter(i => !M.places[i].pris); if (L.length) allumer(M, tire(L)); }
      return M.fait >= M.total;
    }
    // la toile
    B.x = borne(B.x, -2.5, BORD); B.y = TOILE_Y; const vm = 8.6; let vx = borne((B.x - me.x) * 11, -vm, vm); me.vx += (vx - me.vx) * (1 - Math.exp(-dt * 16)); me.x = borne(me.x + me.vx * dt, -2.5, BORD);
    const dehors = M.jets.filter(o => o.etat === 'pret' || o.etat === 'tombe'), bons = dehors.filter(o => o.k !== 'botte').length; M.att -= dt;
    if (M.id === 'danseuse') { if (dehors.length < M.danse && M.att < 0) { lancer(M); M.att = 1.3; } } else if (M.fait + bons < M.total && M.att < 0 || M.fait < M.total && !dehors.length && M.att < 0) { lancer(M); M.att = M.pas; }
    for (const o of M.jets) { if (o.etat !== 'pret' && o.etat !== 'tombe') continue; o.t += dt;
      if (o.etat === 'pret') { if (o.roule) { o.x += Math.sign(o.bord - o.x) * 2.1 * M.v ** .5 * dt; if (Math.abs(o.bord - o.x) < .06) { o.etat = 'tombe'; o.x = o.bord; o.vy = .7; dire('saute', o); } } else if (o.t >= 0) { o.etat = 'tombe'; o.vy = o.saut || 0; viser(o, o.but); dire('saute', o); } continue; }
      const av = o.y; if (M.id === 'lessive') { const vt = 1.75 * M.v ** 1.25; o.vy += (-vt - o.vy) * dt * 3; o.y += o.vy * dt; const u = borne((8 - o.y) / 5); o.x = borne(o.x0 + (o.but - o.x0) * u + Math.sin(o.t * 2.3 + o.ph) * (1.15 - .5 * u), -2.5, BORD); } else { o.vy -= o.g * dt; o.y += o.vy * dt; o.x += o.vx * dt; }
      if (o.vy < 0 && av >= TOILE_Y && o.y < TOILE_Y && Math.abs(o.x - me.x) < me.w + .12) { o.ec = o.x - me.x;
        if (o.k === 'botte') { o.etat = 'pris'; perdre(M, .16); dire('botte', o); }
        else if (o.k === 'danseuse') { M.fait++; o.y = TOILE_Y; o.vy = Math.sqrt(2 * o.g * entre(3.4, 5.2)); const q = 2 * o.vy / o.g, but = borne(o.x + entre(-1, 1) * Math.min(5, q * 4.4), -2.4, 3.9); viser(o, Math.abs(but - o.x) < 1 ? borne(o.x + (o.x > 0 ? -1.6 : 1.6), -2.4, 3.9) : but); gagner(M, .025); dire('rebond', o, M.fait); if (M.fait >= M.total) o.etat = 'pris'; }
        else { o.etat = 'pris'; M.fait++; gagner(M, .025); dire('rattrape', o, M.fait); } }
      else if (o.y < .35) { o.y = .35; o.etat = 'terre'; if (o.k === 'botte') dire('botteterre', o); else { perdre(M, .27); M.att = Math.max(M.att, .5); dire('rate', o); } } }
    return M.fait >= M.total;
  }

  const phase = p => { G.phase = p; G.t = 0; dire(p, G.M); };
  Object.assign(G, {
    // ajoute la situation demandée (essais) ou la suite de la tournée
    debut(id) { force = id || null; G.suivant = preparer(choisir(0), 0); G.M = G.suivant; G.suivant = null; phase('route'); },
    forcer(id, n = G.n) { force = id; G.n = n; G.M = preparer(id, n); G.suivant = null; phase('arrive'); force = null; },
    avance(dt) {
      G.t += dt; const M = G.M; if (!M) return;
      if (G.phase === 'agit') {
        if (agir(M, dt)) { G.sauves++; G.serie++; phase('bravo'); if (G.serie % 5 === 0 && G.coeurs < COEURS) { G.coeurs++; dire('coeur'); } }
        else if (M.calme <= 0) { M.calme = 0; G.coeurs--; G.serie = 0; phase('perdu'); }
      } else if (G.phase === 'arrive') { if (G.t > TEMPS.arrive) phase('agit'); }
      else if (G.phase === 'bravo' || G.phase === 'perdu') { if (G.t > TEMPS[G.phase === 'bravo' ? 'bravo' : 'rate']) { if (G.coeurs <= 0) { phase('fin'); return; } G.n++; G.M = preparer(choisir(G.n), G.n); phase('route'); } }
      else if (G.phase === 'route' && G.t > TEMPS.route) phase('arrive');
    },
    // un joueur automatique : adresse de 0 (maladroit) à 1
    robot(a) {
      const M = G.M, B = G.but; if (G.phase !== 'agit') return; const me = M.me, pr = (l, f) => l.reduce((m, o) => f(o) < f(m) ? o : m, l[0]), D = o => Math.hypot(o.x - me.x, o.y - me.y); let x = me.x, y = me.y;
      if (M.outil === 'echelle') { const p = M.cibles.filter(c => c.etat === 'porte'), att = M.cibles.filter(c => c.etat === 'attend'), c = p.length && (!att.length || p.length > 1 || M.id === 'etoile') ? pr(M.lache.map((l, i) => ({ x: l[0], y: l[1], i })).filter(l => !M.pris.has(l.i)), D) : pr(att, D); if (c) { x = c.x; y = c.y; } const s = 1.4 + a; let l = Math.hypot(x - me.x, y - me.y); if (l > s) { x = me.x + (x - me.x) * s / l; y = me.y + (y - me.y) * s / l; } for (const q of M.dangers) { const dx = me.x - q.x, dy = me.y - q.y, e = Math.hypot(dx, dy); if (e < 1.7 && al() < .3 + a) { const k = (1.7 - e) * 1.6 * a; x += (dx / e - dy / e * .7) * k; y += (dy / e + dx / e * .7) * k; } } }
      else if (M.outil === 'lance') { const L = [...M.feux.filter(f => f.f > 0), ...M.cibles.filter(c => c.etat === 'attend')]; if (L.length) { const c = pr(L, D); x = c.x; y = c.y; } }
      else { const L = M.jets.filter(o => (o.etat === 'tombe' || o.etat === 'pret') && o.k !== 'botte'); if (L.length) { const o = pr(L, o => o.etat === 'pret' ? 99 : o.vy > 0 ? 30 + o.y : o.y); x = M.id === 'lessive' ? o.x + (o.but - o.x) * .25 : o.vy > 0 || o.y > 5.5 && a < .5 ? o.x : o.x + o.vx * Math.max(0, (o.vy + Math.sqrt(Math.max(0, o.vy ** 2 + 2 * o.g * (o.y - TOILE_Y)))) / o.g); } }
      R.x += (x - R.x) * .11; R.y += (y - R.y) * .11; x = R.x + (1 - a) * Math.sin(G.t * 2.1 + M.n) * .75; y = R.y + (1 - a) * Math.cos(G.t * 1.7) * .6; // une main : un temps de réaction, un geste pas trop vif
      const dx = x - B.x, dy = y - B.y, l = Math.hypot(dx, dy), m = (.03 + a * .11), k = l > m ? m / l : 1; B.x += dx * k; B.y += dy * k;
    },
  });
  return G;
}
