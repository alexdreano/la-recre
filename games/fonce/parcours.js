// « Fonce » : le parcours, sans affichage. Il s'écrit au fur et à mesure, toujours avec un passage : voir essai.mjs, qui le prouve.
// Tout est une fonction de la distance parcourue S : la vitesse, la place des pastèques qui roulent, la hauteur du chemin. Même graine, même course.
export const VOIE = 2.3, TR = 24, LONG = TR * 18, LIEUX = ['marche', 'port', 'vignes', 'neige', 'fete'], VUE = 190;
export const TEMPO = { marche: 126, port: 116, vignes: 108, neige: 104, fete: 132 }; // battements par minute, les mêmes dans orchestre.js : les fruits tombent en croches
export const niveau = s => Math.log2(1 + Math.max(0, s) / 480), vitesse = s => 11.5 + 3.9 * niveau(s); // ni l'un ni l'autre ne plafonne
export const TOIT = 2.5, HV = 6.4; // hauteur des toits, hauteur du vol
const { min, max, abs, floor, exp, sin, cos, PI, round } = Math, borne = (v, a = 0, b = 1) => max(a, min(b, v)), tri = v => 3 * round(v / 3), doux = v => { v = borne(v); return v * v * (3 - 2 * v); };

/* b, h : bas et haut de ce qui cogne ; L : longueur ; e : demi-largeur ; ce qu'il faut faire */
export const TYPES = {
  bas: { b: 0, h: .78, L: .9, e: .8 },          // on saute : cageots, jarres, tonneau couché
  haut: { b: 1.12, h: 2.9, L: .3, e: .95 },     // on se baisse : linge, tapis, guirlande
  plein: { b: 0, h: 2.3, L: 3, e: .85 },        // on change de voie : charrette, étal
  toit: { b: 0, h: TOIT, L: 12, e: 1.02 },      // on court dessus
  rampe: { b: 0, h: TOIT, L: 6, e: 1.02 },      // on y monte
  rebond: { b: 0, h: .55, L: 2, e: 1.05 },      // toile tendue : on s'envole
  boule: { b: 0, h: 1.0, L: 1.1, e: .6 },       // elle roule vers nous : on saute ou on s'écarte
  balance: { b: .3, h: 2.6, L: 1, e: .62 },     // un sac se balance d'une voie à l'autre
};
export const ROULE = .75, LACHE = 46; // une boule attend, puis roule vers nous quand on arrive à 46 m du point de rencontre
// place d'un obstacle quand on est à la distance S : o.s (le début) et x
export function place(o, S, q) { q.s = o.s; q.x = o.l * VOIE; if (o.t === 'boule') q.s = o.s + ROULE * borne(o.s - S, -30, LACHE); else if (o.t === 'balance') q.x = o.l * VOIE * 1.02 * cos((o.s - S) * o.w); return q; }

/* ── Le relief : un nœud tous les 4 m ; cap et pente glissent vers des valeurs tirées pour chaque lieu ── */
export const PASN = 4;
const RELIEF = { marche: [.55, -.2, .03], port: [.5, 0, 0], vignes: [.62, -.17, .14], neige: [.6, -.25, -.02], fete: [.55, -.12, .07] }; // cap maximal, pente la plus forte en descente, en montée

export class Parcours {
  constructor(graine = 1, depart = 0) {
    this.g = (graine * 7919 + 17) % 2147483646 + 1; this.gr = (graine * 104729 + 5) % 2147483646 + 1; this.depart = depart;
    this.obs = []; this.fruits = []; this.objets = []; this.noeuds = []; this.n0 = 0; this.libres = []; this.id = 0; this.phrase = 0;
    this.s = 0; this.c = 0; this.flou = false; this.avantAct = '.'; this.chemin = [{ s: 0, l: 0, a: '.' }]; this.sf = 16; this.rest = 8; this.compte = 0; this.prochain = 3; this.prochObjet = 1; this.sac = []; this.sacO = []; this.finC = 0;
    this.cap = 0; this.pente = 0; this.vCap = 0; this.butCap = 0; this.butPente = 0; this.reliefS = 60; this.X = this.Y = this.Z = 0;
    this.s = 46; this.relief(VUE + 40); this.jusque(VUE);
  }
  a() { return (this.g = this.g * 16807 % 2147483647) / 2147483647; }
  ar() { return (this.gr = this.gr * 16807 % 2147483647) / 2147483647; }
  tire(l) { return l[floor(this.a() * l.length)]; }
  lieu(s) { return LIEUX[(this.depart + floor(max(0, s) / LONG)) % LIEUX.length]; }

  relief(fin) {
    while ((this.n0 + this.noeuds.length) * PASN < fin) {
      const s = (this.n0 + this.noeuds.length) * PASN, [K, D, M] = RELIEF[this.lieu(s + 30)];
      if (s >= this.reliefS) { const v = this.ar(); this.butCap = (this.butCap > 0 ? -1 : 1) * K * (v < .2 ? .15 : .45 + .55 * this.ar()); const r = this.ar(); this.butPente = r < .58 ? D * (.45 + .55 * this.ar()) : r < .78 ? D * .15 : M * (.5 + .5 * this.ar()); this.reliefS = s + 44 + 40 * this.ar(); }
      const q = s % LONG, plat = this.lieu(s + 70) === 'port' || this.lieu(s - 20) === 'port'; const bp = plat || q > LONG - 26 || q < 14 ? 0 : this.butPente;
      this.vCap += borne((this.butCap - this.cap) * .2 - this.vCap, -.014, .014); this.vCap = borne(this.vCap, -.062, .062); this.cap += this.vCap; this.pente += borne((bp - this.pente) * .2, -.03, .03);
      this.noeuds.push([this.X, this.Y, this.Z, this.cap, this.pente]); this.X += Math.sin(this.cap) * PASN; this.Z += cos(this.cap) * PASN; this.Y += this.pente * PASN;
    }
  }
  // le point du chemin à la distance s : [x, y, z, cap, pente]
  point(s, r) { const k = max(0, s / PASN - this.n0), i = min(this.noeuds.length - 2, floor(k)), f = k - i, A = this.noeuds[i], B = this.noeuds[i + 1]; for (let j = 0; j < 5; j++) r[j] = A[j] + (B[j] - A[j]) * f; if (s < 0) { r[0] = s * Math.sin(A[3]); r[2] = s * cos(A[3]); r[1] = 0; } return r; }

  /* ── Écriture ── */
  met(t, l, s, o = {}) { const T = TYPES[t], q = { id: this.id++, t, l, s, L: T.L, b: T.b, h: T.h, e: T.e, v: this.a(), lieu: this.lieu(s), ...o }; this.obs.push(q); return q; }
  fruit(s, x, y, k, n, ciel = 0) { this.fruits.push({ id: this.id++, s, x, y, k, n, ph: this.phrase, ciel, lieu: this.lieu(s) }); }
  objet(k, l, s, y = 1) { this.objets.push({ id: this.id++, k, l, s, y }); }
  // réserve une zone sans obstacle (atterrissages, portes entre deux lieux)
  libre(a, b) { this.libres.push([a, b]); }
  passe(s, L) {
    for (let t = 0, av = -1; t < 9 && av !== s; t++) { av = s; for (const [a, b] of this.libres) if (s + L > a && s < b) { s = b; this.flou = true; } const q = s % LONG, f = vitesse(s) * .9 + 4; if (q > LONG - 13 - L) s += LONG - q + f; else if (q < f && s > LONG / 2) s += f - q; }
    return s;
  }

  jusque(fin) { while (this.s < fin) this.suite(); this.semer(); this.relief(fin + 40); }
  oublier(S) { const a = S - 24; const f = l => { let i = 0; while (i < l.length && l[i].s + (l[i].L || 0) < a) i++; if (i > 12) l.splice(0, i); }; f(this.obs); f(this.fruits); f(this.objets); while (this.noeuds.length > 8 && (this.n0 + 6) * PASN < S - 30) { this.noeuds.shift(); this.n0++; } this.libres = this.libres.filter(l => l[1] > S); while (this.chemin.length > 3 && this.chemin[2].s < S - 60 && this.chemin[2].s < this.sf - 60) this.chemin.shift(); }

  suite() {
    const n = niveau(this.s);
    if (++this.compte >= this.prochain) { this.compte = 0; this.prochain = 4 + floor(this.a() * 3); this.figure(n); }
    else if (this.prochObjet-- <= 0) { this.prochObjet = 7 + floor(this.a() * 4); this.surprise(n); }
    else this.rang(n);
  }
  // temps entre deux rangs, en secondes
  ecart(n) { return .62 + .78 * exp(-n * .5) + (this.a() - .5) * .14; }
  avance(n, plus = 0) { const v = vitesse(this.s), G = max(this.ecart(n), .6 + plus) + (this.flou ? .75 : 0); return { v, G }; }

  /* un rang : au plus deux voies fermées sur trois ; le chemin sûr c change d'une ou deux voies, selon le temps qu'il reste */
  rang(n) {
    const act = this.avantAct !== '.' ? .12 : 0, { v, G } = this.avance(n, act), s = this.passe(this.s + G * v, 4), T = (s - this.s) / v;
    const port = T > .95 ? 2 : 1; let c = this.flou ? 0 : this.c; if (this.a() < .72) c = borne(c + (this.a() < .5 ? -1 : 1) * (port > 1 && this.a() < .3 ? 2 : 1), -1, 1); if (this.flou && T < 1.1) c = 0;
    const large = this.a() < .07 + .03 * min(n, 4), r = { [-1]: '.', 0: '.', 1: '.' }; let a = '.';
    if (large) { a = this.a() < .5 ? 'b' : 'h'; r[-1] = r[0] = r[1] = a; }
    else {
      if (this.a() < min(.74, .16 + .16 * n)) a = this.a() < .55 ? 'b' : 'h'; r[c] = a; const p = min(1, .5 + .17 * n); let k = 0;
      for (const l of [-1, 0, 1]) if (l !== c && this.a() < p) { const w = this.a(); r[l] = w < .34 + .1 * min(n, 3) ? 'p' : w < .72 ? 'b' : 'h'; k++; }
      if (!k && a === '.') r[c ? 0 : this.a() < .5 ? -1 : 1] = this.tire(['p', 'b', 'h']);
    }
    const peau = this.a(); for (const l of [-1, 0, 1]) if (r[l] !== '.') this.met({ b: 'bas', h: 'haut', p: 'plein' }[r[l]], l, s, large ? { v: peau, large: 1 } : {});
    this.route(s, c, a); this.s = s + (Object.values(r).includes('p') ? 3 : .9); this.c = c; this.avantAct = a; this.flou = false;
  }
  route(s, l, a, y = 0) { this.chemin.push({ s, l, a, y }); }

  /* ── Les figures ── */
  figure(n) {
    if (!this.sac.length) { this.sac = ['toits', 'rebond', 'descente', 'boules', 'toits', 'rebond']; if (n > .5) this.sac.push('balance', 'boules'); if (n > 1.2) this.sac.push('balance', 'boules'); for (let i = this.sac.length - 1; i > 0; i--) { const j = floor(this.a() * (i + 1)); [this.sac[i], this.sac[j]] = [this.sac[j], this.sac[i]]; } }
    let f = this.sac.pop(); if (f === 'balance' && this.s < (this.volFin || 0) + 20) f = 'boules'; this[f](n); // jamais de poutre dans le ciel pendant un vol
  }
  // une figure entière doit tenir hors des zones réservées
  debut(n, L) { const v = vitesse(this.s); let s = this.s + v * (this.flou ? 1.7 : 1.15); s = this.passe(s, L); return s; }
  fini(s, l) { this.s = s; this.flou = true; this.avantAct = '.'; this.c = l; }

  toits(n) {
    const v = vitesse(this.s), L1 = tri(max(12, v * 1.25)), trou = v * .34, deux = n > .7 && this.a() < .75, L2 = deux ? tri(max(11, v * 1.05)) : 0, tot = 6 + L1 + (deux ? trou + L2 : 0), s = this.debut(n, tot + v), a = borne(this.c + (this.a() < .5 ? -1 : 1), -1, 1), g = a === 0 ? (this.c || (this.a() < .5 ? -1 : 1)) : 0, m = -a - g; // a : voie du toit ; g : voie au sol toujours sûre ; m : la troisième
    this.met('rampe', a, s); this.met('toit', a, s + 6, { L: L1 }); if (deux) this.met('toit', a, s + 6 + L1 + trou, { L: L2, isole: 1 });
    this.met('plein', m, s + v * .5); if (n > .4) this.met('bas', g, s + v * 1.0); if (n > 1.4) this.met(this.a() < .5 ? 'bas' : 'haut', g, s + v * 2.1); if (n > 1) this.met('bas', m, s + v * 1.6);
    this.pause(s - 3); let k = 0; const e = this.pasF(s); this.phrase++; for (let d = 2; d < tot - 1; d += e) { const u = d < 6 ? d / 6 * TOIT : TOIT, dt = d - 6 - L1, saut = deux && dt > -v * .16 && dt < trou + v * .14 ? this.arc((dt + v * .16) / (trou + v * .3)) : 0; this.fruit(s + d, a * VOIE, u + .75 + saut, k, 0); k++; } this.regle(k);
    this.route(s + 1, a, '.'); this.route(s + tot, a, '.'); this.sf = s + tot + v * .4; this.fini(s + tot + v * .15, a);
  }
  arc(u) { return 4 * u * (1 - u) * 1.5; }
  rebond(n) {
    const v = vitesse(this.s), T = 2 * 15.4 / 30, D = T * v, s = this.debut(n, D + v), a = this.flou ? 0 : borne(this.c + this.tire([-1, 0, 1]), -1, 1), g = a === 0 ? (this.a() < .5 ? -1 : 1) : 0, m = -a - g, perche = n > .8 && this.a() < .5; // perché : la toile envoie sur un toit sans rampe
    this.met('rebond', a, s); this.met(this.tire(['plein', 'bas']), m, s + v * .3); if (n > .6) this.met('bas', g, s + v * .75); const L = perche ? v * 1.1 : 0; if (perche) this.met('toit', a, s + D * .62, { L: tri(D * .3 + L), isole: 1 }); else this.met('plein', a, s + D * .5 - 1.5);
    this.pause(s - 3); this.phrase++; let k = 0; const e = this.pasF(s); for (let d = 1.4; d < D * .97 + L; d += e) { const u = d / D, y = u < 1 ? 15.4 * T * u - 15 * (T * u) ** 2 : 0; this.fruit(s + d, a * VOIE, max(perche && d > D * .6 ? TOIT : 0, y) + .75, k++, 0); } this.regle(k);
    this.route(s, a, '.'); this.route(s + D + L, a, '.'); this.sf = s + D + L + v * .3; this.fini(s + D + L + v * .1, a);
  }
  // un grand moment sans obstacle : les fruits dansent d'une voie à l'autre
  descente(n) {
    const v = vitesse(this.s), T = 3.4, s = this.debut(n, T * v); this.pause(s); this.phrase++; const e = this.pasF(s) * .82; let k = 0; const w = (this.a() < .5 ? -1 : 1), ph = this.tire([1.3, .9]); for (let d = 0; d < T * v; d += e) { this.fruit(s + d, w * VOIE * sin(d / v * PI * ph * .8), .75, k++, 0); } this.regle(k); this.fete = s;
    this.route(s, 0, '.'); this.route(s + T * v, 0, '.'); this.sf = s + T * v + v * .4; this.fini(s + T * v, 0);
  }
  // les pastèques dévalent : à chaque vague, une ou deux boules, toujours une voie libre
  boules(n) {
    const v = vitesse(this.s), N = 3 + floor(min(5, 1 + n + this.a() * 2)), G = max(.72, 1.15 - .12 * n), s = this.debut(n, (N * G + 2) * v); let c = 0; this.pause(s - v * .5); this.route(s - v * .4, 0, '.');
    for (let i = 0; i < N; i++) { const q = s + i * G * v; c = borne(c + this.tire([-1, 1, c ? -c * 2 : 1]), -1, 1); if (i && abs(c - this.cb) > 1) c = 0; this.cb = c; const L = [-1, 0, 1].filter(l => l !== c), deux = this.a() < .25 + .2 * n; if (deux) for (const l of L) this.met('boule', l, q, { i }); else this.met('boule', this.tire(L), q, { i }); this.route(q, c, '.'); }
    const fin = s + (N - 1) * G * v; this.fini(fin + max(2, LACHE * ROULE - v * .9), c); this.c = c; this.flou = false;
  }
  balance(n) {
    const v = vitesse(this.s), N = 1 + floor(min(3, this.a() * (1 + n))), G = max(.8, 1.2 - .1 * n), s = this.debut(n, N * G * v); let c = this.flou ? 0 : this.c;
    for (let i = 0; i < N; i++) { const q = s + i * G * v, l = c ? c : this.a() < .5 ? -1 : 1; this.met('balance', l, q, { w: PI / (v * (.95 + .1 * i)) }); const d = l === c ? 0 : c; if (n > 1) this.met(this.a() < .5 ? 'bas' : 'plein', -l, q); this.route(q, d, '.'); c = d; }
    this.s = s + (N - 1) * G * v + 3; this.c = c; this.flou = false; this.avantAct = '.';
  }

  /* ── Les surprises, posées sur le chemin sûr ── */
  surprise(n) {
    if (!this.sacO.length) { this.sacO = ['parapluie', 'aimant', 'bulle', 'melon', 'ressort']; for (let i = 4; i > 0; i--) { const j = floor(this.a() * (i + 1)); [this.sacO[i], this.sacO[j]] = [this.sacO[j], this.sacO[i]]; } if (!this.deja) { this.deja = 1; this.sacO.push('bulle'); } }
    let k = this.sacO.pop(); const v = vitesse(this.s); // on ne vole pas à travers la porte d'un lieu
    if (k === 'parapluie' && (this.s % LONG) + v * (VOL + 2.5) > LONG - 16) { const i = this.sacO.length ? 0 : -1; if (i < 0) { this.sacO.push('parapluie'); k = 'aimant'; } else { [k, this.sacO[0]] = [this.sacO[0], k]; } }
    const s = this.passe(this.s + v * .75, 3), c = this.flou ? 0 : this.c; this.objet(k, c, s); this.route(s, c, '.'); this.s = s; this.c = c; this.flou = false; this.avantAct = '.';
    if (k === 'parapluie') { const D = v * VOL; this.volFin = s + D; this.libre(s + D - v * .25, s + D + v * 1.0); this.phrase++; let e = this.pasF(s) * .8, i = 0; const w = this.a() < .5 ? -1 : 1; for (let d = v * .9; d < D - v * .5; d += e) this.fruit(s + d, w * VOIE * borne(1.7 * sin((d / v - .9) * 1.45), -1, 1), HV + .7, i++, 0, 1); this.regle(i); }
    if (k === 'melon') this.libre(s + v * MELON - v * .2, s + v * MELON + v * .9);
  }

  /* ── Les fruits : des phrases de huit notes le long du chemin sûr, qui montrent où passer ── */
  pasF(s) { return vitesse(s) * 30 / TEMPO[this.lieu(s)]; }
  regle(n) { for (let i = this.fruits.length - 1; i >= 0 && this.fruits[i].ph === this.phrase; i--) this.fruits[i].n = n; }
  pause(s) { this.semer(s); this.k = 0; this.rest = 2; }
  semer(fin = this.s - 1) { // pose les fruits en croches jusqu'à fin
    fin = min(fin, this.chemin.at(-1).s - 1); while (this.sf < fin) {
      const s = this.sf, e = this.pasF(s); this.sf += e; if (this.rest > 0) { this.rest--; this.k = 0; this.neuf = true; continue; }
      if (this.neuf) { this.phrase++; this.neuf = false; }
      const C = this.chemin; let i = C.length - 1; while (i > 0 && C[i].s > s) i--; const A = C[i], B = C[min(C.length - 1, i + 1)], v = vitesse(s), d = max(.1, B.s - A.s - 3.2), u = doux((s - A.s - 3.2 - max(0, d - v * .5) * .35) / min(d, v * .5)), x = (A.l + (B.l - A.l) * u) * VOIE; let y = .75;
      for (const q of [A, B]) if (q.a === 'b') { const t = abs(s - q.s - .45) / (v * .32); if (t < 1) y = max(y, .75 + 1.5 * (1 - t * t)); } else if (q.a === 'h' && abs(s - q.s) < v * .3) y = .5;
      if (this.obs.some(o => o.s < s + .8 && o.s + o.L > s - .8 && abs(o.l * VOIE - x) < 1.4 && o.t !== 'boule' && o.t !== 'balance' && !(o.h < y || o.b > y))) { this.rest = 1; this.regle(this.k); continue; }
      this.fruit(s, x, y, this.k, 8); if (++this.k >= 8) { this.k = 0; this.rest = 2 + floor(this.a() * 5); }
    }
  }
}
export const VOL = 6.2, MELON = 5.6; // durée du vol et de la pastèque géante, en secondes à la vitesse du départ
