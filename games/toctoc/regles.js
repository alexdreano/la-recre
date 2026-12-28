// « Toc Toc » : les règles de l'île, sans affichage. Ce qu'on pose et comment ça s'emboîte, qui vient habiter et pourquoi, l'annulation, la sauvegarde.
// Vérifié par : node games/toctoc/parcours.mjs
export const N = 12, NIV = 3, ETAGES = 6, TEINTES = 6;
export const COTES = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // devant, droite, derrière, gauche
const alea = i => { let x = (i + 11) * 2654435761 >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; return ((x ^ x >>> 13) >>> 0) / 4294967296; };
export const hasard = alea;

/* ── Les éléments : quatre familles de six ──
   trait : se pose d'un seul geste en glissant ; max : grandit quand on le repose dessus ; teinte : se colorie ; eau : tient sur l'eau */
export const ELEMENTS = {
  terre: { nom: 'Terre', trait: 1 }, eau: { nom: 'Bassin', trait: 1 }, chemin: { nom: 'Chemin', trait: 1, eau: 1 }, maison: { nom: 'Maison', max: ETAGES, teinte: 1, eau: 1 }, barriere: { nom: 'Barrière', trait: 1, teinte: 1 }, lanterne: { nom: 'Lanterne' },
  arbre: { nom: 'Arbre', max: 3 }, sapin: { nom: 'Sapin', max: 3 }, fruitier: { nom: 'Arbre fruitier', max: 2 }, fleurs: { nom: 'Fleurs', trait: 1, teinte: 1 }, potager: { nom: 'Potager', trait: 1 }, champignon: { nom: 'Champignons', max: 2, teinte: 1 },
  balancoire: { nom: 'Balançoire', teinte: 1 }, toboggan: { nom: 'Toboggan', teinte: 1 }, trampoline: { nom: 'Trampoline', teinte: 1 }, banc: { nom: 'Pique-nique', teinte: 1 }, feu: { nom: 'Feu de camp' }, kiosque: { nom: 'Kiosque à musique', teinte: 1 },
  moulin: { nom: 'Moulin', teinte: 1 }, phare: { nom: 'Phare', teinte: 1 }, puits: { nom: 'Fontaine' }, ruche: { nom: 'Ruches', teinte: 1 }, ballon: { nom: 'Montgolfière', teinte: 1 }, bateau: { nom: 'Bateau', teinte: 1, eau: 2 },
};
export const FAMILLES = [['Bâtir', ['terre', 'eau', 'chemin', 'maison', 'barriere', 'lanterne']], ['Planter', ['arbre', 'sapin', 'fruitier', 'fleurs', 'potager', 'champignon']], ['Jouer', ['balancoire', 'toboggan', 'trampoline', 'banc', 'feu', 'kiosque']], ['Rêver', ['moulin', 'phare', 'puits', 'ruche', 'ballon', 'bateau']]];
const CLES = Object.keys(ELEMENTS).filter(k => k !== 'terre' && k !== 'eau'); // ce qui se pose vraiment sur une case
export const LIBRES = ['', 'chemin', 'fleurs', 'potager', 'champignon', 'lanterne', 'arbre', 'sapin', 'fruitier', 'barriere']; // cases où l'on peut marcher

/* ── Les habitants ──
   logis : où ils dorment ; veut : ce qu'il leur faut pour venir ; aime : leurs envies une fois installés ; nuit : ils sortent le soir */
export const HABITANTS = {
  souris: { nom: 'La souris', logis: 'maison', veut: { maison: 1 }, aime: ['fleurs', 'champignon', 'banc'] },
  lapin: { nom: 'Le lapin', logis: 'maison', veut: { potager: 2 }, aime: ['potager', 'fleurs', 'trampoline'] },
  canard: { nom: 'Le canard', logis: 'eau', veut: { eau: 2 }, aime: ['eau', 'bateau', 'fleurs'] },
  ecureuil: { nom: "L'écureuil", logis: 'arbre', veut: { arbre: 3 }, aime: ['arbre', 'sapin', 'toboggan'] },
  herisson: { nom: 'Le hérisson', logis: 'maison', veut: { fleurs: 4 }, aime: ['fleurs', 'champignon', 'lanterne'], nuit: 1 },
  renard: { nom: 'Le renard', logis: 'maison', veut: { sapin: 3 }, aime: ['sapin', 'feu', 'ruche'] },
  grenouille: { nom: 'La grenouille', logis: 'eau', veut: { eau: 3, champignon: 2 }, aime: ['champignon', 'eau', 'trampoline'] },
  ours: { nom: "L'ours", logis: 'maison', veut: { ruche: 1 }, aime: ['ruche', 'sapin', 'banc'] },
  chat: { nom: 'Le chat', logis: 'maison', veut: { haut: 3, lanterne: 1 }, aime: ['lanterne', 'bateau', 'maison'], nuit: 1 },
  tortue: { nom: 'La tortue', logis: 'maison', veut: { chemin: 8 }, aime: ['chemin', 'puits', 'fleurs'] },
  cochon: { nom: 'Le cochon', logis: 'maison', veut: { banc: 1 }, aime: ['potager', 'fruitier', 'banc'] },
  mouton: { nom: 'Le mouton', logis: 'maison', veut: { barriere: 5 }, aime: ['barriere', 'fleurs', 'moulin'] },
  raton: { nom: 'Le raton laveur', logis: 'maison', veut: { feu: 1 }, aime: ['feu', 'puits', 'lanterne'], nuit: 1 },
  singe: { nom: 'Le singe', logis: 'maison', veut: { balancoire: 1, fruitier: 1 }, aime: ['fruitier', 'balancoire', 'kiosque'] },
  castor: { nom: 'Le castor', logis: 'maison', veut: { pont: 3 }, aime: ['chemin', 'eau', 'arbre'] },
  hibou: { nom: 'Le hibou', logis: 'arbre', veut: { grand: 1 }, aime: ['arbre', 'phare', 'lanterne'], nuit: 1 },
  taupe: { nom: 'La taupe', logis: 'terrier', veut: { colline: 3 }, aime: ['terre', 'potager', 'champignon'] },
  loutre: { nom: 'La loutre', logis: 'maison', veut: { bateau: 1 }, aime: ['bateau', 'eau', 'toboggan'] },
  kangourou: { nom: 'Le kangourou', logis: 'maison', veut: { trampoline: 1 }, aime: ['trampoline', 'terre', 'ballon'] },
  macareux: { nom: 'Le macareux', logis: 'phare', veut: { phare: 1 }, aime: ['phare', 'bateau', 'terre'] },
  vache: { nom: 'La vache', logis: 'maison', veut: { moulin: 1 }, aime: ['fleurs', 'moulin', 'kiosque'], ile: 'pre' },
  elephant: { nom: "L'éléphant", logis: 'maison', veut: { puits: 1 }, aime: ['puits', 'fruitier', 'ballon'], ile: 'pre' },
  flamant: { nom: 'Le flamant rose', logis: 'eau', veut: { eau: 7 }, aime: ['eau', 'fleurs', 'kiosque'], ile: 'lagon' },
  girafe: { nom: 'La girafe', logis: 'maison', veut: { haut: 5 }, aime: ['maison', 'arbre', 'phare'], ile: 'lagon' },
  cerf: { nom: 'Le cerf', logis: 'maison', veut: { kiosque: 1 }, aime: ['kiosque', 'arbre', 'champignon'], ile: 'automne' },
  panda: { nom: 'Le panda roux', logis: 'arbre', veut: { ballon: 1 }, aime: ['ballon', 'balancoire', 'arbre'], ile: 'automne' },
  pingouin: { nom: 'Le pingouin', logis: 'maison', veut: { toboggan: 1 }, aime: ['toboggan', 'bateau', 'terre'], ile: 'neige' },
  ourson: { nom: "L'ours blanc", logis: 'maison', veut: { feu: 1, sapin: 4 }, aime: ['sapin', 'puits', 'maison'], ile: 'neige' },
};
export const TOUS = Object.keys(HABITANTS), habitantsDe = ile => TOUS.filter(h => !HABITANTS[h].ile || HABITANTS[h].ile === ile);
// l'image qui représente chaque besoin
export const IMAGE = { haut: 'maison', grand: 'arbre', pont: 'chemin', colline: 'terre' };

/* ── Les îles de départ : # terre, 2 et 3 collines, ~ bassin, a A arbre, s S sapin, f fleurs, o fruitier ── */
export const ILES = {
  pre: { nom: 'Les Prés', plan: ['............', '............', '...sA##.....', '..S22###a...', '..#22####...', '..####f###..', '..a######A..', '..##~~###f..', '...#~~###...', '...#####....', '....a##.....', '............'] },
  lagon: { nom: 'Le Lagon', plan: ['............', '.......a#...', '..A##..##...', '.a####......', '.#####..##..', '..####f####.', '...#######A.', '...##~####..', '..f#~~###...', '..a#~##.....', '....##......', '............'] },
  automne: { nom: "L'Automne", plan: ['............', '....a##.....', '..A2332#....', '..#2332##...', '..#22####A..', '..#######a..', '...####~##..', '..o####~###.', '..#####~~#..', '...a####....', '.....##.....', '............'] },
  neige: { nom: 'La Neige', plan: ['............', '......S.....', '...S####....', '..s#22##S...', '..##22###s..', '...##S####..', '..#######2..', '..s##~~##2..', '...##~~###..', '....####S...', '.....s#.....', '............'] },
};
// une maison posée sur la mer est au niveau du rivage : elle se soude à celles du bord
export const niv = c => c.h || 1;
const vide = () => ({ h: 0, s: 0, k: '', n: 0, c: 0 }), copie = c => ({ ...c }), egal = (a, b) => a.h === b.h && a.s === b.s && a.k === b.k && a.n === b.n && a.c === b.c;

export class Ile {
  constructor(id = 'pre') { this.id = id; this.c = Array.from({ length: N * N }, vide); this.gens = []; this.passe = []; this.coeurs = 0; this.vus = 0; }
  static neuve(id) {
    const I = new Ile(id); ILES[id].plan.forEach((l, z) => [...l].forEach((q, x) => {
      if (q === '.') return; const c = I.c[z * N + x], O = { a: ['arbre', 1], A: ['arbre', 2], s: ['sapin', 1], S: ['sapin', 2], f: ['fleurs', 1], o: ['fruitier', 1] }[q];
      c.h = q === '2' ? 2 : q === '3' ? 3 : 1; if (q === '~') c.s = 1; if (O) { [c.k, c.n] = O; c.c = O[0] === 'fleurs' ? 1 : 0; }
    })); return I;
  }
  ou(x, z) { return x >= 0 && z >= 0 && x < N && z < N ? this.c[z * N + x] : null; }
  voisin(i, d) { const x = i % N + COTES[d][0], z = (i / N | 0) + COTES[d][1]; return x >= 0 && z >= 0 && x < N && z < N ? z * N + x : -1; }
  mouille(i) { const c = this.c[i]; return !c.h || !!c.s; }

  /* ── Poser, enlever, déplacer : rien n'est interdit, l'île s'adapte ── */
  // ce que deviendrait la case, ou null si ça ne change rien
  apres(i, k, t = 0) {
    const c = this.c[i], r = copie(c), E = ELEMENTS[k]; if (!E) return null; const vider = () => { r.k = ''; r.n = r.c = 0; };
    if (k === 'terre') { if (c.s) r.s = 0; else if (c.h < NIV) r.h++; else return null; if (r.k === 'bateau') vider(); return r; }
    if (k === 'eau') { if (!c.h || c.s) return null; r.s = 1; if (r.k && !ELEMENTS[r.k].eau) vider(); return r; }
    if (c.k === k) { if (E.max && c.n < E.max) { r.n++; if (E.teinte) r.c = t; return r; } if (E.teinte && c.c !== t) { r.c = t; return r; } return null; }
    if (c.k === 'maison' || c.k === 'phare' || c.k === 'moulin') return null; // les grands bâtiments ne disparaissent pas par mégarde : il faut la gomme
    if (E.eau === 2) { if (c.h) r.s = 1; } else if (!E.eau) { r.s = 0; if (!r.h) r.h = 1; }
    r.k = k; r.n = 1; r.c = E.teinte ? t : 0; return r;
  }
  sans(i) { const c = this.c[i], r = copie(c); if (c.k === 'maison' && c.n > 1) r.n--; else if (c.k) { r.k = ''; r.n = r.c = 0; } else if (c.s) r.s = 0; else if (c.h) r.h--; else return null; return r; }
  noter(L) { const D = L.filter(([i, r]) => !egal(this.c[i], r)).map(([i, r]) => { const av = copie(this.c[i]); Object.assign(this.c[i], r); return [i, av]; }); if (D.length) { if (this.trait) this.trait.push(...D); else this.passe.push(D); if (this.passe.length > 300) this.passe.shift(); } return D.length > 0; }
  poser(i, k, t = 0) { const r = this.apres(i, k, t); return !!r && this.noter([[i, r]]); }
  enlever(i) { const r = this.sans(i); return !!r && this.noter([[i, r]]); }
  // un objet change de case ; s'il y en avait un à l'arrivée, ils échangent leur place
  deplacer(a, b) {
    const A = this.c[a], B = this.c[b]; if (a === b || !A.k) return false;
    const tient = (c, k) => { const r = copie(c); if (!k) return r; const e = ELEMENTS[k].eau; if (e === 2) { if (r.h) r.s = 1; } else if (!e) { r.s = 0; if (!r.h) r.h = 1; } return r; };
    const nb = Object.assign(tient(B, A.k), { k: A.k, n: A.n, c: A.c }), na = Object.assign(tient(A, B.k), { k: B.k, n: B.n, c: B.c }), ok = this.noter([[b, nb], [a, na]]); if (ok) for (const g of this.gens) { if (g.l === a) g.l = b; else if (g.l === b) g.l = a; } return ok;
  }
  debut() { this.trait = []; } // un geste continu s'annule d'un seul coup
  fin() { const t = this.trait; this.trait = null; if (t?.length) this.passe.push(t); }
  annuler() { this.fin(); const D = this.passe.pop(); if (!D) return null; for (const [i, av] of [...D].reverse()) Object.assign(this.c[i], av); return [...new Set(D.map(d => d[0]))]; }
  toutEffacer() { const I = Ile.neuve(this.id); return this.noter(I.c.map((c, i) => [i, copie(c)])); }

  /* ── Comment les cases s'accordent ── */
  // côté de la porte : vers un chemin, sinon vers un bout de terrain libre, sinon n'importe quel mur extérieur
  porte(i) {
    const c = this.c[i]; if (c.k !== 'maison') return -1; let m = -1, best = 0;
    for (let d = 0; d < 4; d++) { const j = this.voisin(i, d), v = j < 0 ? null : this.c[j]; if (v?.k === 'maison' && niv(v) === niv(c)) continue; let p = 1; if (v) { if (v.k === 'chemin') p = 60 - 9 * Math.abs(v.h - c.h) + (v.h ? 3 : 0); else if (v.h && !v.s) p = (v.k ? LIBRES.includes(v.k) ? 24 : 9 : 30) - 6 * Math.abs(v.h - c.h); else p = 3; } p += [.6, .5, .1, .3][d]; if (p > best) { best = p; m = d; } } return m;
  }
  // toutes les cases d'un même bâtiment
  batisse(i) { const L = [i], vu = new Set(L); for (const a of L) for (let d = 0; d < 4; d++) { const j = this.voisin(a, d); if (j >= 0 && !vu.has(j) && this.c[j].k === 'maison' && niv(this.c[j]) === niv(this.c[i])) { vu.add(j); L.push(j); } } return L; }
  entree(i) { if (this.c[i]?.k !== 'maison') return -1; for (const j of this.batisse(i)) if (this.porte(j) >= 0) return j; return -1; }
  relie(i, d) { const c = this.c[i], j = this.voisin(i, d); if (j < 0) return false; const v = this.c[j]; if (c.k === 'chemin') return v.k === 'chemin' && Math.abs(niv(v) - niv(c)) < 2 || v.k === 'maison' && this.porte(j) === (d + 2) % 4; return v.k === c.k && v.h === c.h; }

  /* ── Qui peut venir ── */
  compter() {
    const S = { etages: 0, haut: 0, grand: 0, pont: 0, colline: 0, eau: 0, terre: 0, nids: 0 }; for (const k of CLES) S[k] = 0;
    this.c.forEach((c, i) => { if (c.h) S.terre++; if (c.h > 1) S.colline++; if (c.s) S.eau++; if (!c.k) return; S[c.k]++; if (c.k === 'maison') { S.etages += c.n; S.haut = Math.max(S.haut, c.n); } if (c.k === 'arbre' && c.n === 3) S.grand++; if (c.k === 'chemin' && this.mouille(i)) S.pont++; if (c.k === 'arbre') S.nids++; }); return S;
  }
  places(S = this.compter()) { return { maison: S.etages, eau: S.eau, arbre: S.nids, phare: S.phare * 2, terrier: 99 }; }
  ici(id) { return this.gens.some(g => g.id === id); }
  // ce qui manque encore à un animal : [{ k, n, a }] (il veut n fois k, il y en a déjà a)
  manque(id, S = this.compter()) {
    const H = HABITANTS[id], L = Object.entries(H.veut).filter(([k, n]) => S[k] < n).map(([k, n]) => ({ k, n, a: S[k] })), pris = this.gens.filter(g => HABITANTS[g.id].logis === H.logis).length, P = this.places(S);
    if (P[H.logis] <= pris && !L.some(l => l.k === H.logis)) L.push({ k: H.logis, n: P[H.logis] + 1, a: P[H.logis], logis: 1 }); return L;
  }
  absents() { return habitantsDe(this.id).filter(h => !this.ici(h)); }
  prets(S = this.compter()) { return this.absents().filter(h => !this.manque(h, S).length); }
  // le prochain visiteur à encourager : celui à qui il manque le moins de choses
  espoir(sauf = []) { const S = this.compter(); let m = null, best = 1e9; this.absents().forEach((h, r) => { if (sauf.includes(h)) return; const L = this.manque(h, S); if (!L.length) return; const p = L.reduce((s, l) => s + 1 + (l.n - l.a) * (l.k === 'chemin' || l.k === 'fleurs' ? .3 : .7), 0) + r * .35; if (p < best) { best = p; m = h; } }); return m; }
  // chacun a son logis ; quand le sien disparaît, il en prend un autre, sinon il campe (l = -1) sans jamais partir
  loger() {
    const pris = new Map(), libre = (g, i) => { const t = HABITANTS[g.id].logis, c = this.c[i]; if (!c) return false; const p = pris.get(i) || 0; return t === 'maison' ? c.k === 'maison' && p < c.n && this.entree(i) >= 0 : t === 'eau' ? !!c.s && !c.k && p < 1 : t === 'arbre' ? c.k === 'arbre' && p < 1 : t === 'phare' ? c.k === 'phare' && p < 2 : c.h > 1 && !c.s && !c.k && p < 1; }, prend = (g, i) => { g.l = i; if (i >= 0) pris.set(i, (pris.get(i) || 0) + 1); };
    const reste = this.gens.filter(g => { if (g.l >= 0 && libre(g, g.l)) { prend(g, g.l); return false; } return true; });
    for (const g of reste) { let m = -1, best = -1; for (let i = 0; i < N * N; i++) if (libre(g, i)) { const c = this.c[i], p = alea(i * 7 + TOUS.indexOf(g.id) * 131) + (c.k === 'arbre' && g.id === 'hibou' ? c.n : 0) - (pris.get(i) || 0) * .4; if (p > best) { best = p; m = i; } } prend(g, m); }
  }
  accueillir(id) { if (this.ici(id) || !HABITANTS[id]) return null; const g = { id, l: -1, j: 0 }; this.gens.push(g); this.loger(); return g; }

  /* ── Sauvegarde : un texte court, avec de quoi vérifier qu'il est entier ── */
  ecrire() { const t = this.c.map(c => c.h.toString() + c.s + (CLES.indexOf(c.k) + 1).toString(36) + c.n + c.c).join('') + '|' + this.gens.map(g => TOUS.indexOf(g.id).toString(36) + '.' + g.l + '.' + g.j).join(',') + '|' + this.coeurs; return `1|${this.id}|${t}|${somme(this.id + t)}`; }
  static lire(texte, id) {
    if (typeof texte !== 'string') return null; const P = texte.split('|'); if (P.length !== 6 || P[0] !== '1' || P[1] !== id || P[2].length !== N * N * 5 || somme(P[1] + P.slice(2, 5).join('|')) !== P[5]) return null;
    const I = new Ile(id), borne = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(v) ? Math.round(v) : a));
    for (let i = 0; i < N * N; i++) { const q = P[2].slice(i * 5, i * 5 + 5), c = I.c[i], k = CLES[parseInt(q[2], 36) - 1] || ''; c.h = borne(+q[0], 0, NIV); c.s = c.h ? borne(+q[1], 0, 1) : 0; if (k) { const E = ELEMENTS[k]; c.k = k; c.n = borne(+q[3], 1, E.max || 1); c.c = E.teinte ? borne(+q[4], 0, TEINTES - 1) : 0; if (!E.eau) { c.s = 0; c.h ||= 1; } if (E.eau === 2 && c.h) c.s = 1; } }
    for (const g of P[3].split(',')) { const [a, l, j] = g.split('.'), h = TOUS[parseInt(a, 36)]; if (h && habitantsDe(id).includes(h) && !I.ici(h)) I.gens.push({ id: h, l: borne(+l, -1, N * N - 1), j: borne(+j, 0, 1e6) }); }
    I.coeurs = borne(+P[4], 0, 1e7); I.loger(); return I;
  }
}
const somme = t => { let a = 5381; for (let i = 0; i < t.length; i++) a = (a * 33 ^ t.charCodeAt(i)) >>> 0; return a.toString(36); };
