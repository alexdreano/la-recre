// « Clac » : les règles, sans aucun affichage. Un match (cartes reçues, choix, places, étoiles), les chamailleries entre deux équipes, et le joueur automatique.
import { CARTES, FAMILLES, PALIERS, JOUEURS, PAQUET, MELANGE } from './cartes.js';
import { DOREES } from './dorees.js';

export const REG = { main: 3, choix: 2, victoires: 3, etoiles: 3, pv: [1, 1.65, 2.6], f: [1, 1.5, 2.25], pouv: [1, 1.55, 2.4], pas: 1 / 30, contact: .24, tir: .42, fatigue: 14, revanche: .03, aide: .04,
  miettes: [6, .22], noisettes: [3, 3.6, .11], manege: 5, glace: .68, dodo: 3, piment: [8, 1.8], // les surprises : moments en secondes, puis leur force
  coupe: [.86, .9, .94], coupes: .006, signe: .9 }; // la Grande Coupe ; l'adversaire annonce son coup de pouce une seconde avant
export const hasard = g => { let a = (g >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const melange = (L, r) => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ── Une équipe : six places, 0 à 2 devant, 3 à 5 derrière ; chaque place est vide ou { id, et : étoiles } ── */
export const familles = eq => { const n = {}; for (const u of eq) if (u) n[CARTES[u.id].fam] = (n[CARTES[u.id].fam] || 0) + 1; const o = {}; for (const f in FAMILLES) { const k = n[f] || 0; o[f] = { n: k, rang: k >= PALIERS[1] ? 2 : k >= PALIERS[0] ? 1 : 0 }; } return o; };
export const trouver = (eq, id) => eq.findIndex(u => u?.id === id);
// la place libre conseillée : dans la bonne rangée, le milieu d'abord
export const place = (eq, id) => { const p = CARTES[id].pl, R = p ? [3, 5, 4, 1, 0, 2] : [1, 0, 2, 4, 3, 5]; return R.find(i => !eq[i]); };

/* ── Un match : le premier à trois manches ── */
export class Match {
  constructor({ paquet, adv, muscle = 1, graine = Math.random() * 1e9, table = adv.table, dorees = {} }) { this.rt = hasard(graine ^ 0x2f6e2b1); this.table = table; this.surprise = table === 'filou' ? '' : table || ''; this.gel = []; this.dorees = [dorees, {}]; this.r = hasard(graine); this.ra = hasard(graine ^ 0x5bd1e995); this.paquets = [paquet, adv.paquet]; this.adv = adv; this.muscle = muscle; this.eq = [Array(6).fill(null), Array(6).fill(null)]; this.v = [0, 0]; this.manche = 0; this.main = []; this.pris = 0; this.relance = true; }
  tirer(i, r, sauf = []) { const L = this.paquets[i].filter(id => { const k = trouver(this.eq[i], id); return k < 0 || this.eq[i][k].et < REG.etoiles; }), n = melange(L.filter(id => !sauf.includes(id)), r), v = melange(L.filter(id => sauf.includes(id)), r); return [...n, ...v].slice(0, REG.main); }
  // nouvelle manche : l'adversaire choisit d'abord, à découvert
  ouvrir() { this.manche++; const T = this.rt; if (this.table === 'filou') this.surprise = melange(MELANGE.filter(x => x !== this.surprise), T)[0]; this.gel = this.surprise === 'glace' ? [T() * 3 | 0, 3 + (T() * 3 | 0)] : []; this.pris = 0; this.relance = true; this.main = this.tirer(0, this.r); const m = this.tirer(1, this.ra), L = []; for (let k = 0; k < REG.choix; k++) { const id = conseil(this.eq[1], m, this.adv.ruse, this.ra); L.push({ id, ...this.poser(1, id) }); m.splice(m.indexOf(id), 1); } if (this.adv.ruse > .4 && this.surprise !== 'confiture') ranger(this.eq[1]); return L; }
  poser(i, id, ou) { const eq = this.eq[i], k = trouver(eq, id); if (k >= 0) { eq[k].et = Math.min(REG.etoiles, eq[k].et + 1); return { q: 'etoile', ou: k }; } if (ou == null || eq[ou]) ou = place(eq, id); eq[ou] = { id, et: 1, or: this.dorees[i][id] || 0 }; return { q: 'pose', ou }; }
  get reste() { return Math.min(REG.choix - this.pris, this.main.filter(Boolean).length); }
  prendre(j, ou) { const id = this.main[j]; if (!id || !this.reste) return null; this.main[j] = null; this.pris++; return { id, ...this.poser(0, id, ou) }; }
  relancer() { if (!this.relance || this.pris) return false; this.relance = false; this.main = this.tirer(0, this.r, this.main); return true; }
  echanger(a, b) { const e = this.eq[0]; if (a === b || !e[a] || this.surprise === 'confiture') return false; [e[a], e[b]] = [e[b], e[a]]; return true; }
  // auto : l'adresse du joueur automatique qui donne ton coup de pouce ; sans elle, c'est à toi de le faire
  combat(auto = null) { return new Combat(this.eq, [1, this.muscle], this.r() * 1e9 | 0, { table: this.surprise, gel: this.gel, ruses: [auto, this.adv.ruse || null] }); }
  finir(g) { this.v[g]++; return this.v[g] >= REG.victoires; }
  get gagnant() { return this.v.findIndex(v => v >= REG.victoires); }
}
// force d'un adversaire : elle grandit à chaque revanche ; après des défaites de suite, il se relâche un peu
export const muscle = (j, battu = 0, defaites = 0) => JOUEURS[j].muscle * (1 + REG.revanche * battu) * (1 - REG.aide * Math.min(3, defaites));

/* ── La Grande Coupe : trois joueurs déjà battus, tirés au hasard, à battre à la suite ── */
export const tirerCoupe = (battus, r = Math.random) => melange(battus, r).slice(0, 3);
export const muscleCoupe = (n, gagnees = 0, ratees = 0) => REG.coupe[n] * (1 + REG.coupes * Math.min(10, gagnees)) * (1 - REG.aide * Math.min(3, ratees));

/* ── Le joueur automatique : ce que vaut une carte pour cette équipe ── */
export function valeur(eq, id) { const k = trouver(eq, id), c = CARTES[id], n = eq.filter(Boolean).length; if (k >= 0) return eq[k].et === 1 ? 1.12 + .07 * (n - 1) : 1.25 + .06 * (n - 1); const fa = familles(eq)[c.fam].n, dev = [0, 1, 2].filter(i => eq[i]).length; let v = 1 + (fa === 1 ? .32 : fa === 3 ? .45 : fa === 2 ? .12 : 0); v += c.pl === 0 ? (dev === 0 ? .4 : dev < 2 ? .15 : -.05) : (dev ? .1 : -.1); return v; }
export function conseil(eq, main, ruse, r) { let b = null, m = -9; for (const id of main) if (id) { const v = valeur(eq, id) * ruse + r() * (1.05 - ruse) * 1.4; if (v > m) { m = v; b = id; } } return b; }
// chacun dans sa rangée, tant qu'il y a de la place
export function ranger(eq) { const L = eq.filter(Boolean).sort((a, b) => CARTES[b.id].pv - CARTES[a.id].pv); eq.fill(null); for (const p of [0, 1]) for (const u of L.filter(u => CARTES[u.id].pl === p)) eq[place(eq, u.id)] = u; }

/* ── Les chamailleries ── tout avance à pas fixe ; ev reçoit ce qui se passe, pour l'image et le son */
export class Combat {
  constructor(eqs, muscles, graine = 1, { table = '', gel = [], ruses = [null, null] } = {}) {
    this.table = table; this.gel = gel; this.ruses = ruses; this.pouce = [1, 1]; this.feu = 1; this.tic = 0; this.debut = true; const rp = hasard(graine ^ 0x7a31c5); this.rp = rp; this.moment = [2.5 + rp() * 5, 2.5 + rp() * 5]; this.signe = [null, null];
    this.r = hasard(graine); this.t = 0; this.ev = []; this.file = []; this.fini = false; this.gagnant = -1; this.u = []; this.fam = eqs.map(familles); this.repos = 0;
    eqs.forEach((eq, i) => { const F = this.fam[i], b = f => F[f].rang ? FAMILLES[f].k[F[f].rang - 1] : 0; eq.forEach((e, ou) => { if (!e) return; const c = CARTES[e.id], s = e.et - 1, m = muscles[i], pv = Math.round(c.pv * REG.pv[s] * m * (1 + b('foret'))); this.u.push({ n: this.u.length, i, ou, col: ou % 3, der: ou > 2, id: e.id, c, et: e.et, pv, max: pv, f: c.f * REG.f[s] * m * (1 + b('soleil')), f0: c.f * REG.f[s] * m, o: e.or ? DOREES[e.id][e.or - 1] : null, or: e.or || 0, vit: (1 + b('ferme')) * (gel.includes(ou) ? REG.glace : 1), soigne: b('eau'), k: REG.pouv[s], kp: REG.pouv[s] * m, t: c.cad * (.55 + .4 * this.r()), charge: 0, abri: 0, fige: 0, lent: 0, lentK: 0, elan: 0, elanK: 0, vies: c.p === 'vies' ? (e.or && DOREES[e.id][e.or - 1].vies) || 1 : 0, figes: 0, ko: false, occupe: 0 }); }); });
    if (table === 'dodo') for (const u of this.u) if (u.ou !== 1) { u.fige = REG.dodo; this.dire('fige', { v: u.n, s: REG.dodo, dodo: 1 }); }
  }
  camp(i) { return this.u.filter(u => u.i === i && !u.ko); }
  // qui viser : la rangée de devant d'abord, le plus en face ; la girafe préfère le fond
  cible(u, fond = u.c.p === 'loin') { let b = null, m = 1e9; for (const v of this.u) if (v.i !== u.i && !v.ko) { const d = Math.abs(v.col - u.col) + (v.der === fond ? 0 : 10) + (v.col - 1) * .01; if (d < m) { m = d; b = v; } } return b; }
  // plus ça dure, plus les coups comptent et moins on se repose : une chamaillerie finit toujours
  get usure() { const x = Math.max(0, this.t - REG.fatigue); return x * .12 + x * x * .02; }
  dire(q, o) { this.ev.push({ q, t: this.t, ...o }); }
  apres(d, f) { this.file.push({ t: this.t + d, f }); this.file.sort((a, b) => a.t - b.t); }
  touche(u, v, n, o = {}) {
    if (v.ko || this.fini) return; n *= (1 + this.usure) * this.feu; let p = n; const a = Math.min(v.abri, p); v.abri -= a; p -= a; v.pv -= p; this.dire('touche', { u: u?.n, v: v.n, n: Math.round(n), abri: a > 0 && p <= 0, ...o });
    if (!o.pique && u && !u.ko && v.c.p === 'epines' && (!u.c.tir || v.o?.loin)) this.touche(v, u, v.f * v.c.k[0] * 1.6, { pique: 1 });
    if (v.pv <= 0) { if (v.vies) { v.vies--; v.pv = Math.round(v.max * Math.min(.9, v.c.k[0] * (.85 + .15 * v.et))); this.dire('releve', { v: v.n }); this.plus(v, 'releve'); return; } v.pv = 0; v.ko = true; this.dire('dodo', { v: v.n }); this.plus(v, 'dodo'); if (!this.camp(v.i).length) { this.fini = true; this.gagnant = 1 - v.i; this.file.length = 0; this.dire('fin', { i: 1 - v.i }); } }
  }
  soin(v, n) { if (v.ko || this.fini) return; n /= 1 + this.usure; const a = Math.min(v.max - v.pv, n); v.pv += a; this.dire('soin', { v: v.n, n: Math.round(n) }); }
  protege(v, n) { if (v.ko || this.fini) return; v.abri = Math.min(v.max, v.abri + n / (1 + this.usure)); this.dire('abri', { v: v.n }); }
  figer(v, s) { if (v.ko || this.fini) return; s *= .75 ** v.figes++ / (1 + this.usure); v.fige = Math.max(v.fige, s); this.dire('fige', { v: v.n, s }); }
  // le pouvoir en plus d'une carte dorée
  plus(u, quand, v = this.cible(u), L = []) { if (u.o?.quand === quand && v) { u.o.f(this, u, v, L); this.dire('dore', { v: u.n }); } }
  // le coup de pouce : une fois par manche, une figurine se réveille et lance son pouvoir tout de suite
  donner(n) { const u = this.u[n]; if (this.fini || !u || u.ko || !this.pouce[u.i]) return false; this.pouce[u.i]--; u.fige = u.lent = 0; this.dire('pouce', { u: n }); this.lancer(u); return true; }
  lancer(u, v = this.cible(u)) { if (!v) return; u.occupe = .55; const L = POUVOIRS[u.c.p](this, u, v, u.o?.k || u.c.k) || []; this.dire('pouvoir', { u: u.n, p: u.c.p, v: L.map(x => x.n) }); this.plus(u, 'pouvoir', v, L); }
  // les coups de pouce des joueurs automatiques : un signe, puis le pouvoir
  aider(i) {
    if (this.ruses[i] == null || !this.pouce[i] || this.t < this.moment[i]) return; const s = this.signe[i]; if (s && !this.u[s.n].ko) { if (this.t >= s.t) this.donner(s.n); return; }
    const n = conseilPouce(this, i, this.ruses[i]); this.signe[i] = { n, t: this.t + REG.signe }; this.dire('signe', { v: n });
  }
  // la surprise de la table, la même pour les deux camps
  surprendre() {
    const { table: q, t } = this, [a, b, c] = [].concat(REG[q] || 0); if (q === 'miettes' && t >= a && !this.tic) { this.tic = 1; this.dire('miettes'); for (const u of this.u) this.soin(u, u.max * b); }
    if (q === 'piment' && t >= a && !this.tic) { this.tic = 1; this.feu = b; this.dire('piment'); }
    if (q === 'noisettes' && t >= a + b * this.tic) { this.tic++; for (const i of [0, 1]) { const m = this.camp(i).filter(u => u.col === 1).sort((x, y) => x.der - y.der)[0]; if (m) { this.dire('noisette', { v: m.n, d: .7 }); this.apres(.7, () => this.touche(null, m, m.max * c, { p: 1 })); } } }
    if (q === 'manege' && t >= a * (this.tic + 1)) { this.tic++; for (const u of this.u) { u.ou = TOURNE[u.ou]; u.col = u.ou % 3; u.der = u.ou > 2; } this.dire('tourne'); }
  }
  pas(dt = REG.pas) {
    if (this.fini) return; this.t += dt; if (this.debut) { this.debut = false; for (const u of this.u) this.plus(u, 'debut'); } if (this.table) this.surprendre(); this.aider(0); this.aider(1); while (this.file.length && this.file[0].t <= this.t) { this.file.shift().f(); if (this.fini) return; }
    this.repos += dt; if (this.repos >= 1) { this.repos -= 1; for (const u of this.u) if (!u.ko && u.soigne && u.pv < u.max) u.pv = Math.min(u.max, u.pv + u.max * u.soigne / (1 + this.usure)); }
    for (const u of this.u) { if (u.ko) continue; if (u.fige > 0) { u.fige -= dt; continue; } if (u.lent > 0) u.lent -= dt; if (u.elan > 0) u.elan -= dt; if (u.occupe > 0) { u.occupe -= dt; continue; } u.t -= dt * u.vit * (u.elan > 0 ? 1 + u.elanK : 1) * (u.lent > 0 ? 1 - u.lentK : 1); if (u.t <= 0) this.agir(u); }
  }
  agir(u) {
    const v = this.cible(u); if (!v) return; u.t += u.c.cad; if (u.c.n && u.charge >= u.c.n) { u.charge = 0; this.lancer(u, v); return; }
    u.charge++; const d = u.c.tir ? REG.tir : REG.contact; u.occupe = d; this.dire('frappe', { u: u.n, v: v.n, tir: u.c.tir, d }); this.apres(d, () => { this.touche(u, v, u.f, { tir: u.c.tir }); if (!this.fini) this.plus(u, 'coup', v); });
  }
}
const TOURNE = [1, 2, 5, 0, 3, 4]; // la place suivante, sur le manège
// à qui donner son coup de pouce : un malin aide celui dont le pouvoir tombe le mieux, les autres au hasard
export function conseilPouce(C, i, ruse) { const L = C.camp(i), las = 1 - Math.min(...L.map(u => u.pv / u.max)); let b = L[0], m = -9; for (const u of L) { const v = ({ attaque: 1.3, defense: .5 + las, soutien: las * 3.2, blocage: 1.5 })[u.c.role] * u.k + (u.fige > .5 ? .6 : 0) - (u.c.n && u.charge >= u.c.n ? .5 : 0), w = v * ruse + C.rp() * (1.1 - ruse) * 3; if (w > m) { m = w; b = u; } } return b.n; }
const plusFatigue = L => L.reduce((a, b) => b.pv / b.max < a.pv / a.max ? b : a), costaud = L => L.reduce((a, b) => b.f / b.c.cad > a.f / a.c.cad ? b : a);
const devant = (C, i) => { const L = C.camp(i), d = L.filter(v => !v.der); return d.length ? d : L; };
// chaque pouvoir rend la liste de ceux qu'il touche, pour la mise en scène
const POUVOIRS = {
  // ces trois-là n'agissent que sur un coup de pouce : leur force de tous les jours est ailleurs
  epines: (C, u, v) => { const L = devant(C, v.i); L.forEach((w, j) => C.apres(.35 + j * .08, () => C.touche(u, w, u.f * 1.7, { p: 1 }))); return L; },
  loin: (C, u, v) => { const D = C.camp(v.i).filter(w => w.der), L = D.length ? D : C.camp(v.i); L.forEach((w, j) => C.apres(.42 + j * .08, () => C.touche(u, w, u.f * 1.6, { p: 1 }))); return L; },
  vies: (C, u, v) => { u.vies = Math.max(1, u.vies); C.apres(.42, () => C.touche(u, v, u.f * 2.2, { p: 1 })); return [v]; },
  pluie: (C, u, v, [k]) => { const L = devant(C, v.i); L.forEach((w, j) => C.apres(.45 + j * .1, () => C.touche(u, w, u.f * k, { p: 1 }))); return L; },
  rebond: (C, u, v, [k, n]) => { const L = [v, ...melange(C.camp(v.i).filter(w => w !== v), C.r)].slice(0, n); L.forEach((w, j) => C.apres(.3 + j * .22, () => C.touche(u, w, u.f * k, { p: 1 }))); return L; },
  soin: (C, u, v, [n]) => { const w = plusFatigue(C.camp(u.i)); C.apres(.4, () => C.soin(w, n * u.kp)); return [w]; },
  serie: (C, u, v, [k, n]) => { for (let j = 0; j < n; j++) C.apres(.2 + j * .15, () => C.touche(u, v.ko ? C.cible(u) || v : v, u.f * k, { p: 1 })); return [v]; },
  peau: (C, u, v, [k, s]) => { C.apres(.42, () => { C.touche(u, v, u.f * k, { p: 1 }); C.figer(v, s); }); return [v]; },
  chipe: (C, u, v, [k]) => { const w = costaud(C.camp(v.i)); C.apres(.42, () => { const n = w.f * k; w.f -= n; u.f += Math.min(n, u.f * .8); C.touche(u, w, u.f, { p: 1 }); C.dire('force', { v: u.n }); }); return [w]; },
  carapace: (C, u, v, [n]) => { C.apres(.25, () => C.protege(u, n * u.kp)); return [u]; },
  ruse: (C, u, v, [k]) => { const w = plusFatigue(C.camp(v.i)); C.apres(.4, () => C.touche(u, w, u.f * k, { p: 1 })); return [w]; },
  gouter: (C, u, v, [n]) => { C.apres(.4, () => C.soin(u, n * u.kp)); return [u]; },
  barrage: (C, u, v, [n]) => { const L = devant(C, u.i); C.apres(.35, () => L.forEach(w => C.protege(w, n * u.kp))); return L; },
  bond: (C, u, v, [k]) => { C.apres(.5, () => C.touche(u, v, u.f * k, { p: 1, gros: 1 })); return [v]; },
  berce: (C, u, v, [s]) => { C.apres(.4, () => { C.touche(u, v, u.f, { p: 1 }); C.figer(v, s * (.8 + .2 * u.et)); }); return [v]; },
  vague: (C, u, v, [k]) => { const L = C.camp(v.i).filter(w => w.col === v.col); L.forEach((w, j) => C.apres(.4 + (w.der ? .15 : 0), () => C.touche(u, w, u.f * k, { p: 1 }))); return L; },
  hou: (C, u, v, [s]) => { const w = costaud(C.camp(v.i)); C.apres(.4, () => { C.touche(u, w, u.f, { p: 1 }); C.figer(w, s * (.8 + .2 * u.et)); }); return [w]; },
  glisse: (C, u, v, [k, l, s]) => { const L = devant(C, v.i); L.forEach((w, j) => C.apres(.35 + j * .08, () => { C.touche(u, w, u.f * k, { p: 1 }); w.lent = s; w.lentK = l; })); return L; },
  calin: (C, u, v, [k, s]) => { C.apres(.45, () => { C.touche(u, v, u.f * k, { p: 1, gros: 1 }); C.figer(v, s); }); return [v]; },
  danse: (C, u, v, [k, s]) => { const L = C.camp(u.i); C.apres(.35, () => L.forEach(w => { w.elan = s; w.elanK = k * (.75 + .25 * u.et); })); return L; },
  lait: (C, u, v, [n]) => { const L = C.camp(u.i); C.apres(.4, () => L.forEach(w => C.soin(w, n * u.kp))); return L; },
  sieste: (C, u, v, [k, n]) => { C.apres(.5, () => { u.f += u.f0 * k; C.soin(u, n * u.kp); C.dire('force', { v: u.n }); }); return [u]; },
  abri: (C, u, v, [n]) => { const L = C.camp(u.i); C.apres(.35, () => L.forEach(w => C.protege(w, n * u.kp))); return L; },
  trompe: (C, u, v, [k, s]) => { const L = devant(C, v.i); L.forEach((w, j) => C.apres(.4 + j * .07, () => { C.touche(u, w, u.f * k, { p: 1 }); C.figer(w, s); })); return L; },
};

/* ── Un paquet que le robot compose avec ce qu'il possède (pour equilibre.mjs et le bouton « Idée ») ── */
export function composer(cartes, r = Math.random) { let best = null, m = -1; for (let e = 0; e < 60; e++) { const p = melange(cartes, r).slice(0, PAQUET), n = {}; let av = 0; for (const id of p) { n[CARTES[id].fam] = (n[CARTES[id].fam] || 0) + 1; av += CARTES[id].pl === 0; } const s = Object.values(n).reduce((a, k) => a + (k >= 4 ? 5 : k === 3 ? 2 : k === 2 ? 2 : 0), 0) - Math.abs(av - 3) * 1.5 + r(); if (s > m) { m = s; best = p; } } return best; }
