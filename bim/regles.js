// « Bim » : les règles des onze duels, sans aucun affichage. Importable tel quel dans Node (voir equite.mjs).
// Le joueur 0 est à gauche (x < 0), le joueur 1 à droite. Tout est symétrique : personne n'a d'avantage.
// pas(dt, [e0, e1]) : e = { g, d }, les deux boutons tenus ou non. ev : ce qui vient d'arriver, pour l'image et le son.
export const alea = g => () => { g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const { PI, hypot, abs, min, max, sin, cos, atan2, sign, exp, sqrt } = Math, borne = (v, a = 0, b = 1) => max(a, min(b, v)), tour = a => atan2(sin(a), cos(a));
export const DT = 1 / 120;

class Duel {
  constructor(graine = 1) { this.r = alea(graine); this.t = 0; this.pts = [0, 0]; this.fini = false; this.gagnant = null; this.ev = []; this.reste = 0; this.av = [{ g: false, d: false }, { g: false, d: false }]; this.e = [{}, {}]; }
  h(a, b) { return a + this.r() * (b - a); }
  dit(q, i = -1, plus) { this.ev.push({ q, i, ...plus }); }
  // n, ng, nd : bouton qui vient d'être enfoncé ; l : bouton qui vient d'être lâché ; b : l'un des deux est tenu
  pas(dt, E) {
    if (this.fini) return; this.t += dt; for (const i of [0, 1]) { const a = this.av[i], e = E[i], o = this.e[i]; o.g = !!e.g; o.d = !!e.d; o.b = o.g || o.d; o.ng = o.g && !a.g; o.nd = o.d && !a.d; o.n = o.ng || o.nd; o.l = !o.b && (a.g || a.d); a.g = o.g; a.d = o.d; }
    if (this.reste > 0) { this.reste -= dt; this.repos?.(dt); if (this.reste <= 0) { this.reste = 0; if (this.pts[0] >= this.but || this.pts[1] >= this.but) this.finir(); else this.manche(); } return; }
    this.jeu(dt, this.e); if (!this.fini && this.reste <= 0 && this.t >= this.duree) this.finir();
  }
  point(i, plus = {}) { this.pts[i]++; this.dernier = i; this.dit('point', i, plus); this.reste = this.souffle ?? 1.9; }
  finir() { this.fini = true; const [a, b] = this.pts; this.gagnant = a > b ? 0 : b > a ? 1 : -1; this.dit('fin', this.gagnant); }
}
// imprécision d'un robot, en cloche
const flou = (r, s) => (r() + r() + r() - 1.5) * s * 1.15, rien = () => ({ g: false, d: false });

/* ── 1. Le tambour : de gros oiseaux ronds tournent sur eux-mêmes ; tenir charge l'élan, lâcher fonce ── */
class Tambour extends Duel {
  static R = 2.75; static r = .62; but = 3; duree = 40;
  constructor(g) { super(g); this.manche(); }
  manche() { this.o = [-1, 1].map(s => ({ x: s * 1.45, z: 0, vx: 0, vz: 0, a: s < 0 ? PI / 2 : -PI / 2, s: -s, c: 0, tient: false, tombe: 0, sonne: 0 })); this.dit('manche'); } // a : cap (0 vers +z, PI/2 vers +x)
  jeu(dt, e) {
    const { R, r } = Tambour, k = 1 + this.t * .012;
    this.o.forEach((o, i) => { if (e[i].n && !o.tient) { o.tient = true; o.c = 0; this.dit('charge', i); }
      if (o.tient) { o.c = min(1, o.c + dt * 1.35); if (!e[i].b) { const v = (2.6 + 5.2 * o.c) * k; o.vx += sin(o.a) * v; o.vz += cos(o.a) * v; this.dit('elan', i, { f: o.c }); o.tient = false; o.c = 0; o.s = -o.s; } }
      else o.a = tour(o.a + o.s * dt * 2.5);
      const f = exp(-dt * (o.tient ? 3.4 : 2.1)); o.vx *= f; o.vz *= f; o.x += o.vx * dt; o.z += o.vz * dt; });
    const [a, b] = this.o, dx = b.x - a.x, dz = b.z - a.z, l = hypot(dx, dz) || 1e-6; if (l < 2 * r) { const nx = dx / l, nz = dz / l, u = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz, p = (2 * r - l) / 2; a.x -= nx * p; a.z -= nz * p; b.x += nx * p; b.z += nz * p; if (u > 0) { const j = u * .98 + .5; a.vx -= nx * j; a.vz -= nz * j; b.vx += nx * j; b.vz += nz * j; this.dit('choc', -1, { f: borne(u / 8), x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }); } }
    const T = this.o.map(o => hypot(o.x, o.z) > R + .12); if (T[0] || T[1]) { this.o.forEach((o, i) => { if (T[i]) { o.tombe = 1e-6; this.dit('chute', i); } }); if (T[0] && T[1]) { this.dit('nul'); this.reste = 1.9; } else this.point(T[0] ? 1 : 0); }
  }
  repos(dt) { for (const o of this.o) { if (o.tombe) o.tombe += dt; const f = exp(-dt * (o.tombe ? .8 : 3)); o.vx *= f; o.vz *= f; o.x += o.vx * dt; o.z += o.vz * dt; o.tient = false; o.c = 0; } }
  robot(i, n, m) { const o = this.o[i], q = this.o[1 - i], b = rien(), bord = hypot(o.x, o.z) > 1.75; if (this.reste > 0) return b;
    if (m.lache) { if (o.c < m.lache) b.d = true; else { m.lache = 0; m.w = this.t + [.75, .35, .12][n] * this.r(); } return b; } if (this.t < (m.w || .3)) return b;
    const cx = bord ? -o.x : q.x + q.vx * .15 - o.x, cz = bord ? -o.z : q.z + q.vz * .15 - o.z; m.e ??= flou(this.r, [.5, .27, .13][n]); if (abs(tour(atan2(cx, cz) - o.a + m.e)) < .05) { m.e = null; m.lache = bord ? .2 : borne(hypot(cx, cz) * .2 + this.r() * [.5, .4, .3][n], .25, .95); b.d = true; } return b; }
}

/* ── 2. La corde : tirer quand le cercle se referme, au-dessus de la boue ── */
class Corde extends Duel {
  duree = 36; p = 0; v = 0; coup = [0, 0]; // p : -1, le joueur 0 a gagné ; 1, le joueur 1
  constructor(g) { super(g); this.battre = 1.5; this.per = .95; this.k = 0; this.fait = [false, false]; this.note = [0, 0]; this.glisse = [0, 0]; }
  jeu(dt, e) {
    for (const i of [0, 1]) { this.coup[i] = max(0, this.coup[i] - dt * 2.6); this.glisse[i] = max(0, this.glisse[i] - dt * 2.2); if (e[i].n && !this.fait[i]) { this.fait[i] = true; const d = abs(this.t - this.battre), f = d < .06 ? 1 : d < .12 ? .72 : d < .19 ? .42 : 0; if (f) { this.v += (i ? 1 : -1) * f * .3; this.coup[i] = f; this.dit('tire', i, { f }); } else { this.v -= (i ? 1 : -1) * .07; this.glisse[i] = 1; this.dit('glisse', i); } } }
    if (this.t > this.battre + .2) { this.per = max(.56, this.per * .975); this.battre += this.per; this.k++; this.fait = [false, false]; } else if (this.t > this.battre && this.sonne !== this.k) { this.sonne = this.k; this.dit('temps'); }
    this.p += this.v * dt * 2.3; this.v *= exp(-dt * 2.3); if (abs(this.p) >= 1) { this.pts[this.p > 0 ? 1 : 0] = 1; this.dit('plouf', this.p > 0 ? 0 : 1); this.finir(); }
    else if (this.t >= this.duree) { if (abs(this.p) > .1) this.pts[this.p > 0 ? 1 : 0] = 1; this.finir(); }
  }
  // place du cercle : 1 au loin, 0 quand il faut tirer
  get cercle() { return (this.battre - this.t) / this.per; }
  robot(i, n, m) { const b = rien(); if (m.k !== this.k) { m.k = this.k; m.a = this.battre + flou(this.r, [.21, .14, .085][n]) + (this.r() < [.1, .04, .01][n] ? .3 : 0); } if (this.t >= m.a && this.t < m.a + .07) b.d = true; return b; }
}

/* ── 3. Les canards : ils tournent dans le bassin, on plonge l'hameçon au bon moment ── */
class Canards extends Duel {
  static R = 1.95; duree = 32; N = 9;
  constructor(g) { super(g); this.a = this.h(0, 6); this.w = 0; this.sens = this.r() < .5 ? 1 : -1; this.vise = .75; this.tour = 7; this.c = Array.from({ length: this.N }, (_, j) => ({ j, t: this.genre(), la: this.h(0, 1), pris: -1, n: 0, vu: 1 })); this.l = [0, 1].map(() => ({ ph: 'haut', u: 0, prise: null, pince: 0 })); }
  genre() { const x = this.r(); return x < .16 ? 'crabe' : x < .29 ? 'or' : 'jaune'; }
  angle(c) { return this.a + c.j / this.N * 2 * PI; }
  jeu(dt, e) {
    this.tour -= dt; if (this.tour < 0) { this.tour = this.h(4, 7); if (this.r() < .55) { this.sens = -this.sens; this.dit('courant'); } this.vise = this.h(.65, 1) + this.t * .012; } this.w += (this.vise * this.sens - this.w) * (1 - exp(-dt * 1.4)); this.a += this.w * dt;
    for (const c of this.c) if (c.pris >= 0) { c.n -= dt; if (c.n < 0) { const x = cos(this.angle(c)); if (abs(x) < .35) { c.pris = -1; c.t = this.genre(); c.vu = 0; } } } else { c.vu = min(1, c.vu + dt * 2); c.age = c.t === 'crabe' ? (c.age || 0) + dt : 0; if (c.age > 7 && abs(cos(this.angle(c))) < .3) { c.t = this.genre(); c.age = 0; c.vu = 0; } }
    this.l.forEach((l, i) => { const q = i ? 0 : PI; if (l.pince > 0) { l.pince -= dt; return; }
      if (l.ph === 'haut') { if (e[i].n) { l.ph = 'bas'; l.u = 0; this.dit('lance', i); } }
      else if (l.ph === 'bas') { l.u += dt / .24; if (l.u >= 1) { l.u = 1; l.ph = 'monte'; let m = .4, p = null; for (const c of this.c) if (c.pris < 0) { const d = abs(tour(this.angle(c) - q)) * Canards.R; if (d < m) { m = d; p = c; } } if (p) { p.pris = i; p.n = 1.5; l.prise = p.t; const v = p.t === 'or' ? 3 : p.t === 'crabe' ? -1 : 1; this.pts[i] = max(0, this.pts[i] + v); if (v < 0) l.pince = .9; this.dit(v < 0 ? 'crabe' : 'prise', i, { v }); } else { l.prise = null; this.dit('rate', i); } } }
      else { l.u -= dt / (l.prise ? .5 : .62); if (l.u <= 0) { l.u = 0; l.ph = 'haut'; l.prise = null; } } });
  }
  robot(i, n, m) { const b = rien(), l = this.l[i], q = i ? 0 : PI; if (l.ph !== 'haut' || l.pince > 0) { m.e = null; return b; } m.e ??= flou(this.r, [.62, .36, .2][n]); if (this.t < (m.w || 0)) return b;
    for (const c of this.c) if (c.pris < 0 && (c.t !== 'crabe' || (m.sot ??= this.r() < [.3, .12, .03][n]))) { const d = tour(this.angle(c) + this.w * .24 - q) * Canards.R + m.e; if (abs(d) < .05) { b.d = true; m.w = this.t + [.9, .5, .15][n] * this.r() + .3; m.sot = null; } } return b; }
}

/* ── 4. Les oreillers : frapper déséquilibre, parer renvoie, tenir la parade fatigue ── */
class Oreillers extends Duel {
  but = 2; duree = 42; static ARME = .36; static SUITE = .34;
  constructor(g) { super(g); this.manche(); }
  manche() { this.o = [0, 1].map(() => ({ q: 0, ph: 'rien', u: 0, garde: 0, tg: 0, sonne: 0, tombe: 0, dos: 0 })); this.dit('manche'); }
  jeu(dt, e) {
    const { ARME, SUITE } = Oreillers, touche = [false, false], O = this.o;
    O.forEach((o, i) => { o.dos *= exp(-dt * 5); if (o.sonne > 0) { o.sonne -= dt; o.garde = max(0, o.garde - dt * 8); return; }
      if (o.ph === 'arme') { o.u += dt; if (o.u >= ARME) { o.ph = 'suite'; o.u = 0; touche[i] = true; } } else if (o.ph === 'suite') { o.u += dt; if (o.u >= SUITE) o.ph = 'rien'; }
      else if (e[i].nd) { o.ph = 'arme'; o.u = 0; o.garde = 0; this.dit('arme', i); }
      const g = o.ph === 'rien' && e[i].g; o.garde = borne(o.garde + (g ? dt * 14 : -dt * 10)); o.tg = g ? o.tg + dt : 0; if (o.tg > .55) o.q += dt * .3; else if (o.ph === 'rien' && !g) o.q = max(0, o.q - dt * .075); });
    const recul = (i, d) => { O[i].q += d; O[i].dos = 1; };
    if (touche[0] && touche[1]) { recul(0, .1); recul(1, .1); this.dit('double'); O[0].sonne = O[1].sonne = .2; }
    else for (const i of [0, 1]) if (touche[i]) { const o = O[1 - i]; if (o.garde > .5) { recul(i, .22); O[i].sonne = .5; O[i].ph = 'rien'; o.tg = 0; this.dit('pare', 1 - i); } else { recul(1 - i, .34); if (o.ph === 'arme') o.ph = 'rien'; o.sonne = .22; this.dit('touche', 1 - i); } }
    const T = O.map(o => o.q >= 1); if (T[0] || T[1]) { O.forEach((o, i) => { if (T[i]) { o.tombe = 1e-6; this.dit('chute', i); } }); if (T[0] && T[1]) { this.dit('nul'); this.reste = 2; } else this.point(T[0] ? 1 : 0); }
  }
  repos(dt) { for (const o of this.o) { if (o.tombe) o.tombe += dt; o.garde = max(0, o.garde - dt * 6); o.dos *= exp(-dt * 5); if (o.ph !== 'rien') { o.u += dt; if (o.u > .4) o.ph = 'rien'; } } }
  robot(i, n, m) { const b = rien(), o = this.o[i], q = this.o[1 - i]; if (this.reste > 0 || o.sonne > 0) { m.g = 0; return b; }
    if (q.ph === 'arme' && !m.vu) { m.vu = 1; m.g = this.r() < [.25, .5, .85][n] ? this.t + [.26, .21, .13][n] + this.r() * .1 : 0; m.fin = this.t + .55; } if (q.ph !== 'arme') m.vu = 0; if (m.g && this.t >= m.g) { if (this.t < m.fin) { if (o.ph === 'rien') b.g = true; return b; } m.g = 0; }
    if (o.ph !== 'rien' || m.g) return b; m.w ??= this.t + .5 + this.r() * [1.5, 1.1, .6][n]; if (n === 2 && (q.sonne > .12 || q.ph === 'suite' && q.u < .1)) m.w = min(m.w, this.t + .08); if (this.t >= m.w) { b.d = true; m.w = this.t + .35 + this.r() * [1.5, 1.1, .6][n]; } return b; }
}

/* ── 5. La course en sac : rebondir pile à l'arrivée au sol donne de l'élan ; appuyer en l'air fait trébucher ── */
class Sacs extends Duel {
  static L = 46; static HAIES = [12, 22, 32, 40]; duree = 45; static VOL = .44;
  constructor(g) { super(g); this.o = [0, 1].map(() => ({ x: 0, air: 0, x0: 0, lg: 0, sol: 0, elan: 0, tr: 0, gr: 0, haie: 0, attend: false, arr: 0 })); }
  jeu(dt, e) {
    const { L, HAIES, VOL } = Sacs; this.o.forEach((o, i) => {
      if (o.arr) return; if (o.tr > 0) { o.tr -= dt; o.sol = 0; return; } if (o.gr > 0) { o.gr -= dt; if (o.gr <= 0) { o.x = HAIES[o.haie] + .35; o.haie++; o.sol = 0; } return; }
      const saute = q => { o.elan = q === 2 ? min(6, o.elan + 1) : q === 1 ? max(0, o.elan - 1) : 0; o.lg = 1.0 + .16 * o.elan + (q ? borne((this.o[1 - i].x - o.x - 1.5) * .07, 0, .4) : 0); o.x0 = o.x; const h = HAIES[o.haie]; if (h !== undefined && o.x + o.lg > h - .3) { if (o.elan >= 2) { o.lg = max(o.lg, h + .4 - o.x); o.haie++; this.dit('haie', i); } else { o.x = h - .4; o.gr = .75; o.elan = 0; this.dit('grimpe', i); return; } } o.air = 1e-6; o.attend = false; this.dit('saut', i, { j: q, k: o.elan }); };
      if (o.air > 0) { o.air += dt / VOL; const u = min(1, o.air); o.x = o.x0 + o.lg * u; if (e[i].n) { if (o.air > .76) o.attend = true; else if (o.air > .12) o.rate = true; } if (o.air >= 1) { o.air = 0; o.sol = 0; this.dit('pose', i); if (o.x >= L) { o.arr = this.t; this.dit('arrive', i); return; } if (o.rate) { o.rate = false; o.attend = false; o.tr = .7; o.elan = 0; this.dit('trebuche', i); } else if (o.attend) saute(2); } }
      else { o.sol += dt; if (e[i].n) saute(o.sol < .13 ? 2 : o.sol < .34 ? 1 : 0); } });
    const [a, b] = this.o; if (a.arr || b.arr) { if (a.arr && b.arr) { if (abs(a.x - b.x) < .02) { /* ensemble : égalité */ } else this.pts[a.x > b.x ? 0 : 1] = 1; } else this.pts[a.arr ? 0 : 1] = 1; this.finir(); } else if (this.t >= this.duree) { if (abs(a.x - b.x) > .5) this.pts[a.x > b.x ? 0 : 1] = 1; this.finir(); }
  }
  robot(i, n, m) { const o = this.o[i], b = rien(); if (o.tr > 0 || o.gr > 0) { m.a = null; return b; } if (o.air > 0 && m.s !== o.x0) { m.s = o.x0; m.a = this.t + (1 - o.air) * Sacs.VOL + .03 + flou(this.r, [.3, .17, .1][n]) + (this.r() < [.12, .05, .015][n] ? -.2 : 0); } if (o.air === 0 && m.a == null) m.a = this.t + .15 + this.r() * .15; if (m.a != null && this.t >= m.a) { b.d = this.t < m.a + .05; if (this.t > m.a + .06) m.a = o.air > 0 ? 1e9 : null; } return b; }
}

/* ── 6. La chaise : on tourne en musique ; quand elle s'arrête, le premier assis marque ── */
class Chaise extends Duel {
  but = 3; duree = 70; souffle = 2.1; static R = 1.75;
  constructor(g) { super(g); this.a = 0; this.n = 0; this.manche(); }
  manche() { this.n++; this.mus = this.h(2.6, 6.4) + (this.r() < .25 ? 1.6 : 0); this.tm = 0; this.joue = true; this.ralenti = 0; this.faux = this.n > 1 && this.r() < .6 ? this.h(1.4, this.mus - .8) : -1; this.assis = -1; this.sol = [0, 0]; this.dit('musique'); }
  jeu(dt, e) {
    this.tm += dt; for (const i of [0, 1]) this.sol[i] = max(0, this.sol[i] - dt);
    if (this.joue) { if (this.faux > 0 && this.tm > this.faux) { this.faux = -1; this.ralenti = .75; this.dit('ralenti'); } this.ralenti = max(0, this.ralenti - dt); this.a += dt * (this.ralenti > 0 ? .35 : 1.25 + this.n * .12); for (const i of [0, 1]) if (e[i].n && !this.sol[i]) { this.sol[i] = 1.15; this.dit('tropTot', i); } if (this.tm >= this.mus) { this.joue = false; this.stop = this.t; this.dit('silence'); } return; }
    const [A, B] = [0, 1].map(i => e[i].n && this.sol[i] <= 0); if (A && B) { this.dit('nul'); this.assis = 2; this.reste = 1.7; } else if (A || B) { this.assis = A ? 0 : 1; this.dit('assis', this.assis, { r: this.t - this.stop }); this.point(this.assis); } else if (this.t - this.stop > 5) { this.dit('nul'); this.reste = 1.4; }
  }
  robot(i, n, m) { const b = rien(); if (this.reste > 0 || this.sol[i] > 0) return b; if (this.joue) { m.a = null; if (this.ralenti > 0 && m.f !== this.n) { m.f = this.n; if (this.r() < [.35, .2, .1][n]) m.b = this.t + .25; } if (m.b && this.t > m.b) { m.b = 0; b.d = true; } return b; } m.b = 0; m.a ??= this.t + [.52, .36, .25][n] + this.r() * [.32, .2, .13][n]; if (this.t >= m.a) b.d = this.t < m.a + .1 || (m.a = this.t + .1, false); return b; }
}

/* ── 7. Les lucioles : on court tout seul, on tourne à gauche ou à droite ── */
class Lucioles extends Duel {
  static R = 4.1; duree = 34; N = 6;
  constructor(g) { super(g); this.o = [-1, 1].map(s => ({ x: s * 2.6, z: 0, a: s < 0 ? PI / 2 : -PI / 2, v: 0, sonne: 0, prend: 0 })); this.l = Array.from({ length: this.N }, () => this.neuve({})); this.or = 11; }
  neuve(l, or = false) { let x, z, k = 0; do { const a = this.h(0, 2 * PI), r = sqrt(this.r()) * 3.7; x = cos(a) * r; z = sin(a) * r; } while (this.o && ++k < 20 && this.o.some(o => hypot(o.x - x, o.z - z) < 1.3)); if (or) x = z = 0; return Object.assign(l, { x, z, a: this.h(0, 7), da: 0, or, ne: 0, y: this.h(.75, 1.15) }); }
  jeu(dt, e) {
    const { R } = Lucioles, O = this.o; O.forEach((o, i) => { o.prend = max(0, o.prend - dt * 3); if (o.sonne > 0) { o.sonne -= dt; o.v *= exp(-dt * 6); } else { const deux = e[i].g && e[i].d; o.v += ((deux ? 1.2 : 2.75) - o.v) * (1 - exp(-dt * 5)); if (!deux) o.a += (e[i].g ? 1 : 0) * dt * 3.5 - (e[i].d ? 1 : 0) * dt * 3.5; } o.x += sin(o.a) * o.v * dt; o.z += cos(o.a) * o.v * dt; const l = hypot(o.x, o.z); if (l > R) { o.x *= R / l; o.z *= R / l; const n = atan2(-o.x, -o.z), d = tour(n - o.a); if (abs(d) > 1.35) o.a += sign(d) * dt * 3.2; } });
    const [a, b] = O, dx = b.x - a.x, dz = b.z - a.z, l = hypot(dx, dz) || 1e-6; if (l < .72) { const p = (.72 - l) / 2 / l; a.x -= dx * p; a.z -= dz * p; b.x += dx * p; b.z += dz * p; if (a.sonne <= 0 && b.sonne <= 0 && a.v + b.v > 2.5) { a.sonne = b.sonne = .42; a.v = b.v = -2.2; this.dit('choc', -1, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, f: .5 }); } }
    this.or -= dt; if (this.or < 0) { this.or = 11; this.l.push(this.neuve({}, true)); this.dit('or'); }
    for (let j = this.l.length - 1; j >= 0; j--) { const L = this.l[j]; L.ne = min(1, L.ne + dt * 1.6); L.da += (this.r() - .5) * dt * 40; L.da *= exp(-dt * 2); L.a += L.da * dt; const v = L.or ? 1.35 : .55; L.x += sin(L.a) * v * dt; L.z += cos(L.a) * v * dt; const q = hypot(L.x, L.z); if (q > 3.7) { L.x *= 3.7 / q; L.z *= 3.7 / q; L.a = atan2(-L.x, -L.z) + (this.r() - .5); } if (L.ne < 1) continue;
      const D = O.map(o => o.sonne > 0 ? 9 : hypot(o.x + sin(o.a) * .6 - L.x, o.z + cos(o.a) * .6 - L.z)), i = D[0] < D[1] ? 0 : D[1] < D[0] ? 1 : this.r() < .5 ? 0 : 1; if (D[i] < .5) { this.pts[i] += L.or ? 3 : 1; O[i].prend = 1; this.dit('attrape', i, { v: L.or ? 3 : 1, x: L.x, z: L.z, y: L.y }); if (L.or) this.l.splice(j, 1); else this.neuve(L); } }
  }
  robot(i, n, m) { const o = this.o[i], b = rien(); if (this.t > (m.w || 0)) { m.w = this.t + [.42, .24, .12][n]; let best = null, d = 99; for (const l of this.l) { const da = abs(tour(atan2(l.x - o.x, l.z - o.z) - o.a)), k = (hypot(l.x - o.x, l.z - o.z) + da * .7) * (l.or ? .5 : 1) + this.r() * [2.4, 1, .3][n]; if (k < d) { d = k; best = l; } } m.c = best; m.e = flou(this.r, [.8, .4, .15][n]); } const c = m.c; if (!c) return b; const D = hypot(c.x - o.x, c.z - o.z), d = tour(atan2(c.x - o.x, c.z - o.z) - o.a + m.e); if (abs(d) > .16) b[d > 0 ? 'g' : 'd'] = true; if (n && D < 1.2 && abs(d) > 1.2) b.g = b.d = true; if (b.g && b.d && abs(d) > .2 && (this.t * 6 | 0) % 2) b[d > 0 ? 'd' : 'g'] = false; return b; }
}

/* ── 8. La tarte : la renvoyer pile au bon moment, de plus en plus vite ── */
class Tarte extends Duel {
  but = 3; duree = 60; souffle = 2.2;
  constructor(g) { super(g); this.vers = this.r() < .5 ? 0 : 1; this.manche(); }
  manche() { this.vers = 1 - this.vers; this.T = 1.25; this.vol = 1.5; this.u = 0; this.n = 0; this.haut = 1.6; this.de = -1; this.o = [0, 1].map(() => ({ bras: 0, rate: 0, creme: 0, frappe: 0 })); this.dit('sert', this.vers); }
  jeu(dt, e) {
    this.u += dt / this.vol; const reste = (1 - this.u) * this.vol; this.o.forEach((o, i) => { o.bras = max(0, o.bras - dt * 3.2); o.frappe = max(0, o.frappe - dt * 3); if (o.rate > 0) o.rate -= dt; });
    for (const i of [0, 1]) if (e[i].n && this.o[i].rate <= 0) { const o = this.o[i]; o.bras = 1; if (i !== this.vers || reste > .19) { o.rate = .42; this.dit('vide', i); } else { const q = abs(reste) < .075 ? 2 : reste > 0 ? 1 : 0; this.n++; this.T = max(.46, this.T * .925); this.vol = this.T * (q === 2 ? .8 : q === 1 ? 1.22 : 1); this.haut = q === 2 ? .35 : q === 1 ? 1.7 : .9; this.u = 0; this.de = i; this.vers = 1 - i; o.frappe = 1; this.dit('renvoie', i, { j: q, n: this.n }); return; } }
    if (reste < -.13) { const i = this.vers; this.o[i].creme = 1; this.dit('creme', i); this.point(1 - i); }
  }
  robot(i, n, m) { const b = rien(); if (this.reste > 0 || this.vers !== i) { m.k = -1; return b; } if (m.k !== this.n) { m.k = this.n; const vite = borne((1 - this.vol) * 1.1); m.a = this.t + (1 - this.u) * this.vol + flou(this.r, [.21, .145, .105][n] * (1 + vite * [.7, .75, .8][n])) + (this.r() < [.07, .03, .01][n] ? .3 : 0); } if (this.t >= m.a && this.t < m.a + .06) b.d = true; return b; }
}

/* ── 9. La luge : deux boutons pour tourner, une pente en miroir, éviter les sapins ── */
class Luge extends Duel {
  static L = 270; static W = 5.2; duree = 48;
  constructor(g) { super(g); this.o = [-1, 1].map(s => ({ x: s * 1.6, y: 0, v: 0, c: 0, choc: 0, bonus: 0, vus: new Set() }));
    // la pente est la même des deux côtés : chaque obstacle a son reflet
    this.obs = []; this.fl = []; for (let y = 26, k = 0; y < Luge.L - 14; y += this.h(8.5, 12) - y * .009, k++) { const x = this.h(.9, 4.7), q = this.r(), t = q < .5 ? 'sapin' : q < .78 ? 'neige' : 'roche'; if (this.r() < .28) this.obs.push({ x: 0, y, t }); else this.obs.push({ x, y, t }, { x: -x, y, t }); if (k % 2) { const f = this.h(.8, 4.4); this.fl.push({ x: f, y: y + 4.5 }, { x: -f, y: y + 4.5 }); } } }
  jeu(dt, e) {
    // l'écart est relevé avant de bouger : sinon le second joueur profiterait d'un pas d'avance
    const { L, W } = Luge, O = this.o, ecart = O[1].y - O[0].y; O.forEach((o, i) => { const d = (e[i].d ? 1 : 0) - (e[i].g ? 1 : 0), av = i ? -ecart : ecart; o.c += (d - o.c) * (1 - exp(-dt * 7)); if (o.choc > 0) { o.choc -= dt; o.v += (3 - o.v) * (1 - exp(-dt * 5)); } else { o.bonus = max(0, o.bonus - dt); o.v += ((11.2 + (o.bonus > 0 ? 4.2 : 0) + borne(av * .16, 0, 1.5)) * (1 - abs(o.c) * .05) - o.v) * (1 - exp(-dt * 1.7)); } o.x += o.c * 5.4 * dt * borne(o.v / 7); o.y += o.v * dt; if (abs(o.x) > W) { o.x = sign(o.x) * W; o.v *= exp(-dt * 1.6); }
      this.obs.forEach((b, k) => { if (o.choc <= 0 && !o.vus.has(k) && abs(b.y - o.y) < .7 && abs(b.x - o.x) < (b.t === 'sapin' ? .82 : .9)) { o.vus.add(k); o.choc = .85; o.bonus = 0; this.dit('choc', i, { k, t: b.t }); } }); this.fl.forEach((f, k) => { const c = 'f' + k; if (!o.vus.has(c) && abs(f.y - o.y) < .8 && abs(f.x - o.x) < .95) { o.vus.add(c); o.bonus = 1.1; this.dit('flocon', i, { k }); } }); });
    const [a, b] = O; if (abs(a.y - b.y) < 1.5 && abs(a.x - b.x) < 1.05) { const p = (1.05 - abs(a.x - b.x)) / 2 * (a.x < b.x ? 1 : -1); a.x -= p; b.x += p; if (this.t > (this.tc || 0)) { this.tc = this.t + .5; this.dit('coude'); } a.c -= p * 2; b.c += p * 2; }
    const A = a.y >= L, B = b.y >= L; if (A || B) { if (!(A && B && abs(a.y - b.y) < .02)) this.pts[a.y > b.y ? 0 : 1] = 1; this.finir(); } else if (this.t >= this.duree) { if (abs(a.y - b.y) > .5) this.pts[a.y > b.y ? 0 : 1] = 1; this.finir(); }
  }
  robot(i, n, m) { const o = this.o[i], b = rien(); if (this.t < (m.w || 0)) return m.b; m.w = this.t + [.3, .2, .07][n]; const vue = [7, 9.5, 15][n]; let cible = 0, mieux = 1e9; for (let k = -10; k <= 10; k++) { const x = k * (i ? .48 : -.48); let c = abs(x - o.x) * .28 + this.r() * [1.5, .9, .1][n]; for (const q of this.obs) { const d = q.y - o.y; if (d > -.5 && d < vue && abs(q.x - x) < 1.3) c += (1.35 - abs(q.x - x)) * 14 / (1 + d * .15); if (d > 0 && d < 4 && (q.x - o.x) * (q.x - x) < 0) c += 3; } for (const f of this.fl) { const d = f.y - o.y; if (d > 0 && d < vue && abs(f.x - x) < .8) c -= [.6, 1.1, 2.4][n]; } if (abs(x) > 4.6) c += 1; if (c < mieux) { mieux = c; cible = x; } } const d = cible - o.x - o.c * .5; if (abs(d) > .25) b[d > 0 ? 'd' : 'g'] = true; return m.b = b; }
}

/* ── 10. Le ballon : souffler le plus gros sans qu'il éclate ; lâcher, c'est faire le nœud ── */
class Ballon extends Duel {
  but = 3; duree = 60; souffle = 2;
  constructor(g) { super(g); this.manche(); }
  manche() { this.lim = this.h(.5, 1); this.tm = 0; this.o = [0, 1].map(() => ({ v: .12, ph: 'pret', tr: 0 })); this.dit('manche'); }
  jeu(dt, e) {
    this.tm += dt; this.o.forEach((o, i) => { if (o.ph === 'pret') { if (e[i].n) { o.ph = 'souffle'; this.dit('souffle', i); } else if (this.tm > 4) { o.ph = 'noue'; this.dit('noue', i); } } else if (o.ph === 'souffle') { o.v += dt * (.2 + .1 * o.v); o.tr = borne((o.v - this.lim + .2) / .2); if (o.v >= this.lim) { o.ph = 'pan'; this.dit('pan', i); } else if (!e[i].b) { o.ph = 'noue'; this.dit('noue', i); } } });
    const [a, b] = this.o, f = o => o.ph === 'noue' || o.ph === 'pan'; if (f(a) && f(b)) { const A = a.ph === 'pan' ? -1 : a.v, B = b.ph === 'pan' ? -1 : b.v; if (abs(A - B) < .004) { this.dit('nul'); this.reste = 1.8; } else this.point(A > B ? 0 : 1, { v: max(A, B) }); }
  }
  robot(i, n, m) { const o = this.o[i], q = this.o[1 - i], b = rien(); if (this.reste > 0) { m.v = m.p = null; return b; } if (o.ph === 'pret') { m.v = null; m.w ??= this.t + .25 + this.r() * .4; b.d = this.t > m.w; return b; } m.w = null; m.v ??= this.h(...[[.3, 1], [.5, 1.1], [1.1, 1.2]][n]); m.p ??= this.h(...[[.1, 1.5], [.4, 1.2], [.66, 1.04]][n]);
    if (o.ph === 'souffle') { let but = m.v; if (q.ph === 'noue') but = min(max(q.v + .03, .2), n ? 2 : max(m.v, .3)); else if (q.ph === 'pan') but = 0; if (o.tr > m.p && !(q.ph === 'noue' && q.v > o.v)) but = 0; b.d = o.v < but; } return b; }
}

/* ── 11. Un, deux, trois, neige : avancer dans le dos du hibou, ne plus bouger quand il regarde ── */
class Neige extends Duel {
  static L = 13; duree = 50;
  constructor(g) { super(g); this.o = [0, 1].map(() => ({ x: 0, v: 0, vu: 0, x0: 0 })); this.ph = 'dos'; this.u = 0; this.d = this.h(1.6, 2.6); this.n = 0; }
  jeu(dt, e) {
    this.u += dt; if (this.u >= this.d) { this.u = 0; if (this.ph === 'dos') { this.ph = 'tourne'; this.d = max(.34, .55 - this.n * .02); this.dit('tourne'); } else if (this.ph === 'tourne') { this.ph = 'voit'; this.d = this.h(.8, 1.5); this.n++; this.dit('voit'); } else { this.ph = 'dos'; this.d = this.h(.9, 2.7); this.dit('dos'); } }
    this.o.forEach((o, i) => { if (o.vu > 0) { o.vu -= dt; o.x = max(0, o.x0 - 2.4 * borne((.9 - o.vu) / .7)); o.v = 0; return; } o.v += ((e[i].b ? 1.75 : 0) - o.v) * (1 - exp(-dt * (e[i].b ? 4 : 11))); if (!e[i].b && o.v < .03) o.v = 0; o.x += o.v * dt; if (this.ph === 'voit' && this.u > .06 && o.v > .3) { o.vu = .9; o.x0 = o.x; o.v = 0; this.dit('vu', i); } });
    const [a, b] = this.o, { L } = Neige; if (a.x >= L || b.x >= L) { if (abs(a.x - b.x) > .004) this.pts[a.x > b.x ? 0 : 1] = 1; this.finir(); } else if (this.t >= this.duree) { if (abs(a.x - b.x) > .3) this.pts[a.x > b.x ? 0 : 1] = 1; this.finir(); }
  }
  robot(i, n, m) { const b = rien(); if (this.ph === 'dos') { if (m.k !== this.n) { m.k = this.n; m.a = this.t + [.5, .28, .16][n] * (.6 + this.r() * .8); m.s = null; m.peur = this.r() < [.35, .3, .1][n] ? this.t + this.h(.8, 1.7) : 1e9; } b.d = this.t >= m.a && this.t < m.peur; } else if (this.ph === 'tourne') { m.s ??= this.t + [.3, .235, .19][n] + this.r() * [.32, .22, .16][n]; b.d = this.t < m.s && this.t < m.peur; } else b.d = m.s != null && this.t < m.s; return b; }
}

// l'ordre est celui de la fiche de choix ; b : nombre de boutons ; tenir : on garde le doigt appuyé
export const DUELS = {
  tambour: { C: Tambour, nom: 'Le tambour', dit: 'Fais tomber l’autre !', b: 1, bt: ['Foncer'], lieu: 'fete', tenir: 1 },
  corde: { C: Corde, nom: 'La corde', dit: 'Tire quand le cercle se ferme !', b: 1, bt: ['Tirer'], lieu: 'pre' },
  canards: { C: Canards, nom: 'Les canards', dit: 'Attrape-les, pas les crabes !', b: 1, bt: ['Pêcher'], lieu: 'pre' },
  oreillers: { C: Oreillers, nom: 'Les oreillers', dit: 'Frappe et protège-toi !', b: 2, bt: ['Parer', 'Frapper'], lieu: 'nuit' },
  sacs: { C: Sacs, nom: 'Les sacs', dit: 'Rebondis dès que tu touches le sol !', b: 1, bt: ['Sauter'], lieu: 'pre' },
  chaise: { C: Chaise, nom: 'La chaise', dit: 'Quand la musique s’arrête, assis !', b: 1, bt: ['S’asseoir'], lieu: 'fete' },
  lucioles: { C: Lucioles, nom: 'Les lucioles', dit: 'Attrape la lumière !', b: 2, bt: ['↶', '↷'], lieu: 'nuit' },
  tarte: { C: Tarte, nom: 'La tarte', dit: 'Renvoie-la au bon moment !', b: 1, bt: ['Renvoyer'], lieu: 'fete' },
  luge: { C: Luge, nom: 'La luge', dit: 'Le premier en bas !', b: 2, bt: ['←', '→'], lieu: 'neige' },
  ballon: { C: Ballon, nom: 'Le ballon', dit: 'Le plus gros… sans éclater !', b: 1, bt: ['Souffler'], lieu: 'fete', tenir: 1 },
  neige: { C: Neige, nom: 'Le hibou', dit: 'Avance… mais pas quand il regarde !', b: 1, bt: ['Avancer'], lieu: 'neige', tenir: 1 },
};
export const CLASSES = { Tambour, Corde, Canards, Oreillers, Sacs, Chaise, Lucioles, Tarte, Luge, Ballon, Neige };
export const creer = (id, graine) => { const d = new DUELS[id].C(graine); d.id = id; return d; };
