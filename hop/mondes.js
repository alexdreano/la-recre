// « Hop » : les cinq mondes, dessinés pas à pas de gauche à droite.
// Chaque tronçon (sol, pente, trou…) pose son repère : les objets qui suivent se placent par rapport à son début et à sa hauteur.
// Après un changement : node hop/parcours.mjs vérifie que tout reste atteignable.
class Carte {
  constructor(h) { this.cur = 0; this.h = h; this.s = 0; this.b = h; this.c = new Map(); this.o = { plates: [], champis: [], betes: [], vents: [], ronces: [], etoiles: [], fleurs: [], reps: [], voiles: [], fonds: [] }; this.glace = false; this.haut = 0; }
  met(x, y, k, gl = this.glace) { if (y >= 0) this.c.set(x + ',' + y, [k, gl]); }
  col(x, h, k) { for (let y = 0; y < h; y++) this.met(x, y, 1); if (k) this.met(x, h, k); if (this.haut) for (let y = this.haut; y < 46; y++) this.met(x, y, 1, false); }
  repere(n) { this.s = this.cur; this.b = this.h; this.cur += n; return this; }
  sol(n) { for (let i = 0; i < n; i++) this.col(this.cur + i, this.h); return this.repere(n); }
  pente(d) { const n = Math.abs(d) * 2; for (let i = 0; i < n; i++) { const q = i >> 1; d > 0 ? this.col(this.cur + i, this.h + q, i % 2 ? 3 : 2) : this.col(this.cur + i, this.h - 1 - q, i % 2 ? 5 : 4); } this.repere(n); this.h += d; return this; }
  marche(d) { this.h += d; return this; }
  trou(n) { if (this.haut) for (let i = 0; i < n; i++) for (let y = this.haut; y < 46; y++) this.met(this.cur + i, y, 1, false); return this.repere(n); }
  mur(n, d) { for (let i = 0; i < n; i++) this.col(this.cur + i, this.h + d); return this.repere(n); }
  toit(d) { this.haut = d ? this.h + d : 0; return this; }                                    // plafond, au-dessus du sol actuel
  bloc(x, y, w, h) { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) this.met(this.s + x + i, this.b + y + j, 1); return this; }
  creuse(x, y, w, h) { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) this.c.delete((this.s + x + i) + ',' + (this.b + y + j)); return this; }
  secret(x, y, w, h) { this.creuse(x, y, w, h); this.o.voiles.push({ x: this.s + x, y: this.b + y, w, h }); return this; } // passage caché derrière une façade
  p(l, o) { this.o[l].push(o); return this; } X(x) { return this.s + x; } Y(y) { return this.b + y; }
  depart(x) { this.dep = { x: this.X(x), y: this.b }; return this; }
  e(x, y, n = 1, px = 1, py = 0) { for (let i = 0; i < n; i++) this.p('etoiles', { x: this.X(x + i * px), y: this.Y(y + i * py) }); return this; }
  arc(x, y, w, h, n = 5) { for (let i = 0; i < n; i++) { const u = i / (n - 1); this.p('etoiles', { x: this.X(x + w * u), y: this.Y(y + 4 * h * u * (1 - u)) }); } return this; }
  G(x, y) { return this.p('etoiles', { x: this.X(x), y: this.Y(y), g: true }); }
  pl(x, y, w) { return this.p('plates', { k: 'fixe', x: this.X(x + w / 2), y: this.Y(y), w }); }
  va(x, y, w, ax, ay, per, ph = 0) { return this.p('plates', { k: 'va', x: this.X(x + w / 2), y: this.Y(y), w, ax, ay, per, ph }); }
  roue(x, y, r, n, w, per) { for (let i = 0; i < n; i++) this.p('plates', { k: 'roue', x: this.X(x), y: this.Y(y), w, r, per, ph: i / n }); return this.p('fonds', { k: 'roue', x: this.X(x), y: this.Y(y), r, n, per }); }
  chute(x, y, w) { return this.p('plates', { k: 'chute', x: this.X(x + w / 2), y: this.Y(y), w }); }
  rythme(x, y, w, g) { x -= .3; w += .6; return this.p('plates', { k: 'rythme', x: this.X(x + w / 2), y: this.Y(y), w, per: 6, ph: g ? .5 : 0, g }); }
  fleur(x, y, n) { return this.p('fleurs', { x: this.X(x), y: this.Y(y), n }); }
  lum(x, y, w, n, rang = 0) { return this.p('plates', { k: 'lum', x: this.X(x + w / 2), y: this.Y(y), w, id2: n, rang }); }
  champi(x, r = 1.05, h = .8) { return this.p('champis', { x: this.X(x), y: this.b, r, h }); }
  pompon(a, b, v = 1.5) { return this.p('betes', { k: 'pompon', x0: this.X(a), x1: this.X(b), y: this.b, r: .5, h: .85, v, ph: .1 }); }
  sauteur(a, b, v = 1.1) { return this.p('betes', { k: 'sauteur', x0: this.X(a), x1: this.X(b), y: this.b, r: .48, h: .95, v, ph: (a * .37) % 1 }); }
  bogue(a, b, v = 2.6) { return this.p('betes', { k: 'bogue', x0: this.X(a), x1: this.X(b), y: this.b, r: .5, h: .95, v, ph: .2 }); }
  bourdon(x, y, ax = 0, ay = .5, per = 3, ph = 0) { return this.p('betes', { k: 'bourdon', x0: this.X(x), x1: this.X(x), y: this.Y(y), r: .55, h: .9, ax, ay, per, ph }); }
  vent(x, y, w, h, fx, fy, per = 0) { return this.p('vents', { x: this.X(x), y: this.Y(y), w, h, fx, fy, per }); }
  ronces(x, w) { return this.p('ronces', { x: this.X(x), y: this.b, w }); }
  rep(x) { return this.p('reps', { x: this.X(x), y: this.b }); }
  fin(n, x) { this.sol(n); this.cloche = { x: this.X(x), y: this.b }; return this.mur(8, this.haut ? this.haut - this.h : 13); }
  pret() {
    const L = this.cur, H = 46, g = new Uint8Array(L * H), gl = new Uint8Array(L * H); for (const [k, [v, i]] of this.c) { const [x, y] = k.split(',').map(Number); if (x < L && y < H) { g[y * L + x] = v; gl[y * L + x] = i ? 1 : 0; } }
    const o = this.o; o.plates.forEach((p, i) => { p.id = i; p.mx = p.x + (p.ax || 0) / 2; p.ex = p.w / 2 + Math.abs(p.ax || 0) / 2 + (p.r || 0) + 1; }); o.champis.forEach((p, i) => { p.id = i; }); o.betes.forEach((e, i) => { e.id = i; e.mx = (e.x0 + e.x1) / 2; e.ex = (e.x1 - e.x0) / 2 + (e.ax ? Math.abs(e.ax) : 0) + 1.2; }); o.reps.sort((a, b) => a.x - b.x); let n = 0; o.etoiles.forEach(e => { if (e.g) e.n = n++; });
    // sous cette hauteur, on est tombé : cinq cases sous l'appui le plus bas des environs
    const bas = new Float32Array(L).fill(99), min = (a, b, y) => { for (let x = Math.max(0, Math.floor(a) - 9); x < Math.min(L, b + 9); x++) bas[x] = Math.min(bas[x], y - 5); };
    for (let x = 0; x < L; x++) for (let y = H - 1; y > 0; y--) if (!g[y * L + x] && g[(y - 1) * L + x]) min(x, x, y); for (const p of o.plates) min(p.x - p.w / 2 - (p.r || 0) + Math.min(0, p.ax || 0), p.x + p.w / 2 + (p.r || 0) + Math.max(0, p.ax || 0), p.y - (p.r || 0) + Math.min(0, p.ay || 0)); for (const z of o.vents) if (z.fy) min(z.x, z.x + z.w, z.y + 4); for (let x = 0; x < L; x++) bas[x] = Math.max(-3, bas[x]);
    return { L, H, g, gl, dep: this.dep, cloche: this.cloche, bas, ...o };
  }
}

/* 1. La clairière : apprendre à sauter, rebondir sur les champignons */
function clairiere() {
  const m = new Carte(10); m.mur(8, 13).sol(13).depart(3).e(7, 1, 4);
  m.pente(2).e(1, 1.7, 2, 1.5, .75).sol(10).pompon(4, 8, 1.2).arc(3, 1.6, 5, 1.4);
  m.trou(3).arc(-.5, 1.4, 4, 1.5).sol(12).rep(2).pl(4, 2, 3).pl(8, 4, 3).e(4.7, 2.8, 3, .8).e(8.7, 4.8, 3, .8).pl(3, 6, 3).pl(-2, 8, 3).G(-.5, 9);
  m.marche(-2).sol(15).pompon(3, 8).champi(12.5).e(12.5, 3, 4, 0, 1.1);
  m.marche(5).sol(10).secret(0, -5, 8, 3).e(1.5, -4.2, 4, 1.2).G(6.8, -4).e(3, 1, 4);
  m.pente(-3).sol(7).pompon(2, 6, 1.7).arc(1, 1.6, 5, 1.5);
  m.trou(9).pl(3, 0, 3).arc(-.5, 1.3, 3.7, 1.4, 4).arc(5.8, 1.3, 3.7, 1.4, 4);
  m.sol(9).rep(1.5).bourdon(6, 2.4, 0, .5).e(6, 4.6, 3, 0, .9);
  m.trou(4).sol(3).champi(1.5).trou(4).arc(-1.8, 3, 7.6, 3, 6).sol(3).champi(1.5).e(1.5, 4, 5, 0, 1).trou(4).sol(3).champi(1.5).trou(4).arc(-1.8, 3, 7.6, 3, 6);
  m.sol(8).rep(2).bloc(-9, 6, 4, 1).G(-7, 7);
  m.pente(-2).sol(9).bogue(2, 8, 2.2).arc(3, 1.8, 4, 1.4).pente(3).sol(5).sauteur(3, 3).trou(3).arc(-.5, 1.3, 4, 1.5).sol(3).marche(2).sol(3).e(.5, 1, 3).marche(2).sol(4).e(.5, 1, 3);
  return m.pente(-3).fin(16, 8).pret();
}

/* 2. Le grand vent : courants d'air, rafales et ballons */
function vent() {
  const m = new Carte(14); m.mur(8, 13).sol(11).depart(3).e(6, 1, 4).trou(4).arc(-.4, 1.4, 4.8, 1.5).sol(7).pompon(2, 6);
  m.sol(7).vent(2, 0, 4, 13, 0, 9).e(4, 2, 6, 0, 1.4).bloc(-4, 11, 4, 1).G(-2, 12).marche(7).sol(9).rep(3).e(4, 1, 4).bourdon(7.5, 2.2, 0, .5);
  m.trou(11).va(.6, 0, 3, 6.6, 0, 6).e(2.5, 1.2, 5, 1.6).sol(5);
  m.marche(-2).sol(10).bogue(3, 9).e(3, 3, 5, 1.3).trou(4).arc(-.4, 1.4, 4.8, 1.4).sol(6).rep(2);
  m.trou(16).vent(1, -7, 14, 11, 0, 8.5).e(2, 1, 4, 1.2, .5).e(6.8, 2, 4, 1.2, -.7).e(11.2, 0, 3, 1.1, .7);
  m.sol(10).secret(0, -6, 8, 3).e(1.5, -5, 4, 1.2).G(6.8, -5).pompon(3, 9, 1.8);
  m.sol(14).rep(1.5).vent(4, 0, 22, 9, -4.6, 0, 4.4).e(5, 1, 3).ronces(9, 2).arc(8, 1.8, 4, 1.3).trou(4).arc(-.4, 1.4, 4.8, 1.4).sol(8).sauteur(3, 6);
  m.trou(14).va(1, -2, 3, 0, 7, 5).va(5.5, 5, 3, 0, -6, 5).va(10, -1, 3, 0, 9, 5.6).e(2.5, 1, 4, 0, 1.3).e(7, 1, 4, 0, 1.3).bloc(5, 10, 4, 1).G(7, 11).e(11.5, 1, 5, 0, 1.3);
  m.marche(5).sol(8).rep(2).e(4, 1, 3).trou(17).bourdon(3.2, .4, 0, .4, 3).bourdon(7.6, .8, 0, .4, 3, .3).bourdon(12.2, .6, 0, .4, 3, .6).arc(.4, 2.4, 2.6, .8, 3).arc(4.2, 2.8, 3, .8, 3).arc(8.6, 3, 3, .8, 3);
  m.sol(7).rep(1.5).trou(12).vent(3, -6, 6, 16, 0, 9).e(6, 0, 6, 0, 1.5).marche(5).sol(6).e(2, 1, 3);
  return m.pente(-2).fin(16, 8).pret();
}

/* 3. Le lac gelé : glisser, garder son élan, ne pas traîner sur la glace mince */
function glace() {
  const m = new Carte(12), G = v => { m.glace = v; return m; }; m.mur(8, 13).sol(9).depart(3).e(5, 1, 3); G(true).sol(12).e(1, 1, 4, 1.4).pompon(6, 11, 2);
  G(false).trou(3).arc(-.5, 1.3, 4, 1.4).sol(3); G(true).marche(2).sol(9).sauteur(4, 7).e(3, 3.4, 4); G(false).trou(3).sol(5).rep(2);
  m.trou(13).chute(1, 0, 2.4).chute(5.3, 0, 2.4).chute(9.6, 0, 2.4).arc(1.6, 1.2, 1.2, .5, 3).arc(5.9, 1.2, 1.2, .5, 3).arc(10.2, 1.2, 1.2, .5, 3).sol(8).champi(6).e(6, 3, 3, 0, 1);
  m.marche(5).sol(11).rep(3).secret(0, -5, 9, 3).e(1.5, -4, 4, 1.3).G(7.7, -4); m.e(6, 1, 3);
  G(true).pente(-7).e(1, 1.1, 7, 2, -1).sol(5).trou(7).arc(-.6, 1.6, 8, 2, 7).sol(12).ronces(8, 1.4).arc(6.7, 1.8, 4, 1.3);
  G(false).sol(5).rep(2); G(true).marche(2).sol(5).pompon(1, 4, 2).marche(2).sol(5).e(1, 1, 3); G(false).pl(-1, 3, 3).pl(3, 6, 3).e(3.7, 7, 3, .8).chute(-2, 8, 2.4).chute(-6, 9, 2.4).bloc(-12, 10, 4, 1).G(-10, 11);
  m.trou(16).chute(1, 0, 2).chute(4.6, 1, 2).chute(8.2, 2, 2).chute(11.8, 2, 2).e(2, 1.3).e(5.6, 2.3).e(9.2, 3.3).e(12.8, 3.3).bourdon(7.4, 4.6, 0, .5); m.marche(2).sol(6).rep(2);
  G(true).sol(14).bogue(3, 12, 2.4).e(3, 3.2, 6, 1.5).bourdon(8, 2.8, 1.5, .3, 3.4).pente(-3).sol(4).trou(6).arc(-.5, 1.6, 7, 1.7, 6).sol(4); G(false).sol(4).champi(2).e(2, 3, 5, 0, 1.1);
  m.marche(5).sol(3).marche(-2); G(true).sol(8).sauteur(2, 6, 2).secret(0, -5, 8, 3).e(1.5, -4, 4, 1.2).G(6.7, -4).creuse(8, -5, 3, 5); G(false).trou(3).marche(-1); G(true).sol(7).rep(2).e(3, 1, 3);
  G(false); return m.pente(2).fin(16, 8).pret();
}

/* 4. La grotte : les fleurs-lanternes éclairent le noir et font naître des ponts */
function grotte() {
  const m = new Carte(16); m.toit(11).mur(8, 11).sol(13).depart(3).e(6, 1, 3).fleur(11, 1, 0);
  m.trou(9).lum(.5, 0, 2.5, 0, 0).lum(3.3, 0, 2.5, 0, 1).lum(6, 0, 2.5, 0, 2).e(1.7, 1.2, 4, 1.9); m.sol(10).pompon(4, 9).arc(3, 1.7, 5, 1.4).rep(1.5);
  m.marche(-4).sol(12).champi(9.5).e(9.5, 3, 4, 0, 1).sauteur(3, 6).e(2, 3.6, 4, 1.2); m.marche(5).sol(9).rep(2).secret(0, -5, 8, 3).e(1.4, -4, 4, 1.2).G(6.7, -4).fleur(6.5, 1, 1).e(3, 1, 3);
  m.trou(16).lum(1, 1, 2.4, 1, 0).lum(4.6, 2.5, 2.4, 1, 2).lum(8.2, 1.5, 2.4, 1, 4).lum(12, .5, 2.4, 1, 6).e(2.2, 2.2).e(5.8, 3.7).e(9.4, 2.7).e(13.2, 1.7).bourdon(7.6, 4.3, 0, .4);
  m.sol(7).rep(2).e(3, 1, 3).marche(-3).sol(18).bogue(3, 10, 2.4).ronces(12, 2).arc(11, 1.8, 4, 1.3).e(4, 3.4, 5, 1.4);
  m.toit(17); m.sol(15).pl(3, 2.5, 3).pl(8, 5, 3).pl(3, 7.5, 3).e(3.7, 3.4, 3, .8).e(8.7, 5.9, 3, .8).e(3.7, 8.4, 3, .8).fleur(-.6, 12, 2).bloc(-3, 10, 4, 1).lum(3, 10.3, 2.6, 2, 0).lum(7.5, 11, 2.6, 2, 2).e(4.3, 11.4).e(8.8, 12.2);
  m.bloc(11, 0, 4, 11).bloc(-10, 10, 3, 1).G(-8.6, 11.8).lum(-6.2, 11, 2.4, 2, 1); m.h += 11; m.toit(9).sol(8).rep(2).pompon(4, 7).arc(3, 1.7, 4, 1.4);
  m.pente(-4).trou(4).sol(3).champi(1.5).trou(5).arc(-1.8, 3.4, 8.6, 2.6, 6).sol(3).champi(1.5).trou(5).arc(-1.8, 3.4, 8.6, 2.6, 6).sol(6).rep(2).fleur(4.5, 1, 3);
  m.trou(15).lum(1, 0, 2.2, 3, 0).lum(5, 1.5, 2.2, 3, 2).lum(9, 0, 2.2, 3, 4).lum(12, 1.5, 2.2, 3, 6).e(2.1, 1.2).e(6.1, 2.7).e(10.1, 1.2).e(13, 2.7).bourdon(4, 3, .5, .5);
  m.sol(11).sauteur(3, 5).sauteur(7, 9).e(3, 3.6, 5, 1.2).secret(0, -5, 9, 3).e(1.5, -4, 4, 1.3).G(7.7, -4); m.pl(-3.5, -5, 3);
  m.pente(-3); return m.fin(16, 8).pret();
}

/* 5. La fête : plateformes en rythme, grande roue, tambours */
function fete() {
  const m = new Carte(12); m.mur(8, 13).sol(12).depart(3).e(6, 1, 4).trou(10).rythme(1, 0, 3.4, 0).rythme(5.6, 0, 3.4, 1).e(1.7, 1.2, 3).e(6.3, 1.2, 3);
  m.sol(8).rep(2).pompon(4, 7).arc(3, 1.7, 4, 1.4).trou(12).rythme(1, 1, 3, 1).rythme(4.6, 3, 3, 0).rythme(8.2, 5, 3, 1).e(2.5, 2.2, 2, 1).e(6, 4.2, 2, 1).e(9.6, 6.2, 2, 1);
  m.marche(6).sol(7).rep(2).e(4, 1, 2).trou(14).roue(7, 0, 4.6, 6, 2.4, 13).e(4.6, 3, 3, 2.4, 0).e(7, 6.4).e(7, 0); m.pl(5.5, 7.4, 3).G(7, 8.4);
  m.sol(12).rep(2).bogue(4, 11, 2.8).e(4, 3.3, 5, 1.4).trou(4).sol(3).champi(1.5).trou(4).arc(-1.8, 3, 7.6, 3, 6).marche(2).sol(3).champi(1.5).trou(4).arc(-1.8, 3, 7.6, 3, 6).marche(1).sol(8).rep(3).secret(0, -7, 7, 3).creuse(-1, -7, 1, 3).e(1.3, -6, 3, 1.2).G(5.6, -6).pl(-3, -7, 3).sauteur(5, 7);
  m.trou(17).va(.6, 0, 2.6, 5, 0, 5).va(7.2, 1, 2.6, 0, 4, 4.4).va(11, 3, 2.6, 3, 0, 5, .5).e(2, 1.2, 4, 1.6).e(8.5, 2.4, 3, 0, 1.4).e(12, 4.2, 4, 1.2);
  m.marche(3).sol(7).rep(2).sauteur(4, 6).trou(18).rythme(1, 0, 2.8, 0).pl(4.7, 1, 2.8).rythme(8.4, 2, 2.8, 1).pl(11.8, 1, 3.2).e(2.4, 1.2).e(6.2, 2.2).e(9.8, 3.2).e(13.2, 2.2).bourdon(15.9, 1.4, 0, .4); m.sol(9).rep(2).pompon(4, 6, 2).pompon(5, 8, 1.6).arc(3, 2.8, 5, 1.2);
  m.trou(18).roue(5.5, 2, 4.2, 5, 2.4, 11).roue(13.5, 4, 3.4, 4, 2.4, 10).e(5.5, 7.6).e(5.5, 2).e(13.5, 4).e(12, 9, 3, 1.5).pl(16.4, 9.6, 3).G(18, 10.6); m.marche(5).sol(7).rep(2).e(3, 1, 3);
  m.pente(-4); return m.fin(18, 9).pret();
}

export const MONDES = [
  { id: 'clairiere', nom: 'La clairière', teinte: '#8fe08a', faire: clairiere },
  { id: 'vent', nom: 'Le grand vent', teinte: '#ffb08a', faire: vent },
  { id: 'glace', nom: 'Le lac gelé', teinte: '#8fe6f2', faire: glace },
  { id: 'grotte', nom: 'La grotte', teinte: '#b79bff', faire: grotte },
  { id: 'fete', nom: 'La fête', teinte: '#ff8fb1', faire: fete },
];
