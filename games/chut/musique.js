// Bruitages et petite musique de cambrioleur, tout est synthétisé. Rien d'aigu ni de dur : chaque note passe par un filtre qui l'arrondit.
import { audio, midi, Sequencer } from './son.js';
const r = (a, b) => a + Math.random() * (b - a), N = o => audio.noise(o);

/* ── Une note douce : glisse (`to`), tremble (`vib`), arrondie au-dessus de `lp` hertz ── */
function T({ f, to, type = 'sine', dur = .1, vol = .2, at = 0, t, bus, attack = .006, verb = false, lp = 1500, vib = 0, tenue = false, glisse }) {
  const c = audio.ctx; if (!c) return; const s = t ?? c.currentTime + at, o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter(), fin = s + dur;
  o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + (glisse || dur)); fl.type = 'lowpass'; fl.Q.value = .5; fl.frequency.value = lp;
  g.gain.setValueAtTime(.0001, s); g.gain.linearRampToValueAtTime(vol, s + attack); if (tenue) { g.gain.setValueAtTime(vol, Math.max(s + attack, fin - .07)); g.gain.linearRampToValueAtTime(.0001, fin); } else g.gain.exponentialRampToValueAtTime(.0001, fin);
  if (vib) { const l = c.createOscillator(), p = c.createGain(); l.frequency.value = 5; p.gain.setValueAtTime(0, s); p.gain.linearRampToValueAtTime(f * vib, s + Math.min(.35, dur)); l.connect(p).connect(o.frequency); l.start(s); l.stop(fin + .02); }
  o.connect(fl).connect(g).connect(bus || audio.sfx); if (verb) { const e = c.createGain(); e.gain.value = bus ? .4 : .7; g.connect(e).connect(audio.echo(bus, true)); } o.start(s); o.stop(fin + .02);
}

/* ── Les instruments ── */
const marimba = (n, o = {}) => { const f = midi(n), v = o.vol ?? .2; T({ ...o, f, dur: .42, vol: v, attack: .003, verb: true }); T({ ...o, f: f * 3.93, dur: .06, vol: v * .16, attack: .002, lp: 2200 }); };
const contrebasse = (n, o) => { const f = midi(n), v = o.vol; T({ ...o, f: f * 1.03, to: f, glisse: .05, dur: .42, vol: v, attack: .009 }); T({ ...o, f: f * 2, type: 'triangle', dur: .2, vol: v * .3, attack: .007, lp: 520 }); };
const basson = (n, d, o) => { const f = midi(n), v = o.vol; T({ ...o, f: f * .965, to: f, glisse: .05, type: 'sawtooth', dur: d, vol: v * .5, attack: .03, lp: 900, tenue: true, vib: d > .5 ? .006 : 0, verb: true }); T({ ...o, f, dur: d, vol: v * .7, attack: .025, tenue: true }); };
const ocarina = (n, d, o) => { const f = midi(n); T({ ...o, f: f * .94, to: f, glisse: .07, dur: d, attack: .05, tenue: true, vib: d > .4 ? .009 : 0, verb: true }); };

export const sons = {
  pas(sol, f) { if (sol === 'tapis') return; sol === 'parquet' ? T({ f: r(150, 190), to: 90, type: 'triangle', dur: .05, vol: .06 + f * .08 }) : N({ dur: .025, vol: .03 + f * .06, type: 'bandpass', f: r(1100, 1500), q: 2 }); },
  grince(f = 1) { const a = r(130, 165); for (let i = 0; i < 5; i++) T({ f: a * (1 + i * .12) * r(.96, 1.04), to: a * (1.2 + i * .12), type: 'sawtooth', dur: .085, vol: .15 * f, at: i * .06, lp: 700, verb: true }); N({ dur: .3, vol: .06 * f, type: 'bandpass', f: 450, to: 800, q: 6 }); },
  pouet(f = 1) { T({ f: 290, to: 520, type: 'triangle', dur: .13, vol: .26 * f, tenue: true, lp: 1000 }); T({ f: 500, to: 240, type: 'triangle', dur: .22, vol: .24 * f, at: .13, lp: 1000, verb: true }); },
  coin(f = 1) { for (const a of [0, .17]) { T({ f: 270, to: 195, type: 'sawtooth', dur: .14, vol: .24 * f, at: a, attack: .015, lp: 850 }); N({ dur: .1, vol: .04 * f, type: 'bandpass', f: 700, q: 4, at: a }); } },
  couic(f = 1) { T({ f: 520, to: 820, dur: .1, vol: .2 * f, attack: .015, tenue: true }); T({ f: 800, to: 480, dur: .17, vol: .2 * f, at: .1, attack: .015, verb: true }); },
  xylo(f = 1) { [0, 4, 7, 11, 14].forEach((n, i) => marimba(60 + n + (Math.random() * 2 | 0), { vol: .24 * f, at: i * .07 })); },
  vaisselle() { for (let i = 0; i < 11; i++) { const a = i < 4 ? i * .045 : r(.15, .85), f = r(480, 1150); T({ f, dur: r(.1, .26), vol: .12, at: a, lp: 1800, verb: true }); T({ f: f * 1.51, type: 'triangle', dur: .06, vol: .05, at: a, lp: 1800 }); } N({ dur: .25, vol: .13, type: 'bandpass', f: 1000, to: 500, q: .8 }); T({ f: 210, to: 95, dur: .22, vol: .25 }); },
  saut() { T({ f: 200, to: 430, dur: .15, vol: .15 }); }, pose(sol) { sol === 'tapis' ? N({ dur: .06, vol: .06, type: 'lowpass', f: 400 }) : T({ f: 170, to: 70, dur: .1, vol: .22 }); },
  carton() { N({ dur: .16, vol: .16, type: 'bandpass', f: 520, to: 260, q: 1.5 }); T({ f: 130, to: 80, type: 'triangle', dur: .12, vol: .16 }); },
  croc(n) { for (let i = 0; i < 3; i++) N({ dur: .05, vol: .15, type: 'bandpass', f: r(800, 1400), q: 1.6, at: i * .075 }); [0, 4, 7].forEach((k, i) => marimba(65 + Math.min(9, n * 2) + k, { vol: .2, at: .1 + i * .085 })); },
  tous() { [65, 69, 72, 77].forEach((n, i) => marimba(n, { vol: .24, at: .4 + i * .11 })); },
  ronfle(v) { if (v < .02) return; N({ dur: .95, vol: .13 * v, type: 'lowpass', f: 190, to: 520, q: 4, attack: .5 }); T({ f: 72, to: 94, type: 'sawtooth', dur: .9, vol: .035 * v, attack: .45, lp: 600 }); T({ f: 620, to: 330, dur: .55, vol: .025 * v, at: 1.15, attack: .15 }); },
  hum() { T({ f: 170, to: 290, type: 'triangle', dur: .24, vol: .17, attack: .03 }); }, plop() { T({ f: 210, to: 700, dur: .08, vol: .24 }); },
  ouaf() { for (const a of [.02, .26]) { T({ f: 235, to: 110, type: 'sawtooth', dur: .15, vol: .34, at: a, attack: .012, lp: 750 }); N({ dur: .1, vol: .11, type: 'bandpass', f: 520, to: 300, q: 1.2, at: a }); } },
  bip() { [67, 72, 70].forEach((n, i) => T({ f: midi(n), type: 'triangle', dur: .1, vol: .15, at: i * .14, attack: .012, lp: 1100 })); }, sirene(v) { T({ f: 330, to: 440, type: 'triangle', dur: .18, vol: .13 * v, attack: .03, lp: 900 }); T({ f: 440, to: 330, type: 'triangle', dur: .18, vol: .13 * v, at: .18, attack: .03, lp: 900 }); },
  couac() { for (let i = 0; i < 2; i++) { T({ f: 330, to: 500, type: 'sawtooth', dur: .1, vol: .2, at: i * .29, attack: .015, lp: 1100, tenue: true }); T({ f: 500, to: 250, type: 'sawtooth', dur: .18, vol: .2, at: .1 + i * .29, attack: .012, lp: 1000, verb: true }); } },
  miaou() { const a = r(.95, 1.08); T({ f: 340 * a, to: 560 * a, type: 'triangle', dur: .18, vol: .2, attack: .04, tenue: true }); T({ f: 560 * a, to: 300 * a, type: 'triangle', dur: .42, vol: .2, at: .15, attack: .03, verb: true }); },
  slurp() { for (let i = 0; i < 3; i++) N({ dur: .2, vol: .2, type: 'bandpass', f: 380, to: 1200, q: 4, at: .25 + i * .36, attack: .08 }); }, manege() { [60, 64, 67, 64, 62, 65, 69, 65].forEach((n, i) => marimba(n, { vol: .15, at: .15 + i * .16 })); },
  alarme() { basson(58, .17, { vol: .22 }); basson(53, .34, { vol: .22, at: .22 }); T({ f: 120, to: 52, dur: .45, vol: .34 }); }, // « oh-oh »
  ronron() { for (let i = 0; i < 22; i++) N({ dur: .05, vol: .12, type: 'lowpass', f: i % 12 < 6 ? 260 : 190, at: .5 + i * .055 }); [60, 65, 69, 72, 74, 77].forEach((n, i) => marimba(n, { vol: .24, at: i * .1 })); },
  rate() { [60, 59, 58].forEach((n, i) => basson(n, .2, { vol: .26, at: i * .25 })); T({ f: midi(57), to: midi(50), type: 'triangle', dur: .75, vol: .26, at: .75, attack: .04, lp: 800, vib: .02, verb: true }); }, // trombone penaud
};

/* ── Musique : à pas de loup. Contrebasse feutrée, marimba à contretemps, basson malicieux, ocarina rêveur ──
   A : le basson avance sur la pointe des pieds ; B : l'ocarina regarde la lune. Ordre : A, A (marimba seul), B, A. Airs : [croche, note, durée]. */
const A = {
  basse: [[41, 48], [41, 38], [43, 38], [36, 40], [41, 48], [44, 47], [43, 36], [41, 0]], accords: [[57, 60, 62], [57, 60, 62], [58, 62, 65], [58, 60, 64], [57, 60, 62], [56, 59, 62], [58, 60, 64], [57, 60, 65]],
  air: [[[0, 60, .7], [2, 62, .7], [4, 65, .7], [6, 69, .7]], [[0, 68, .8], [1, 69, 2.6], [6, 67, .7]], [[0, 70, .7], [2, 69, .7], [4, 67, .7], [6, 62, .7]], [[0, 63, .8], [1, 64, 3]], [[0, 60, .7], [2, 62, .7], [4, 65, .7], [6, 69, .7]], [[0, 71, .8], [1, 74, 2.4], [4, 71, .7], [6, 68, .7]], [[0, 67, .7], [2, 70, .7], [4, 64, .7], [6, 67, .7]], [[0, 65, 1.6]]],
};
const B = {
  basse: [[46, 41], [47, 41], [48, 41], [38, 42], [43, 38], [43, 47], [36, 43], [36, 0]], accords: [[58, 62, 65], [59, 62, 65], [57, 60, 65], [57, 60, 66], [58, 62, 65], [59, 62, 65], [58, 61, 64], null],
  air: [[[0, 74, 3.2], [4, 72, 1.4], [6, 70, 1.8]], [[0, 71, 3.2], [4, 74, 1.4], [6, 77, 1.8]], [[0, 72, 5]], [[2, 69, 1], [4, 66, 1], [6, 69, 1.4]], [[0, 70, 3.2], [4, 69, 1.4], [6, 67, 1.8]], [[0, 71, 3.2], [4, 69, 1.4], [6, 67, 1.8]], [[0, 70, .8], [2, 67, .8], [4, 64, .8], [6, 61, .8]], [[0, 60, .8]]],
};
const ORDRE = [A, A, B, A], CALME = 92;
export function creerMusique() {
  let danger = 0, seq = null, n = 0, tempo = CALME;
  const pas = (_, t) => {
    const vite = danger > .75; tempo += ((vite ? 138 : CALME + danger * 10) - tempo) * .2; seq.bpm = tempo;
    const i = n % 8, m = (n >> 3) % 8, tour = (n >> 6) % 4, P = ORDRE[tour], bus = audio.music, c = 30 / tempo, o = v => ({ vol: v, t: t + (i % 2 ? c * .28 : 0), bus }); n++; // croches qui se balancent
    const q = i % 4 ? 0 : P.basse[m][i / 4]; if (q) contrebasse(q, o(.5)); if (vite && i % 4 === 2) contrebasse(P.basse[m][0] + 7, o(.3));
    if (P.accords[m] && (i === 2 || i === 6)) P.accords[m].forEach((k, j) => marimba(k, { ...o(.085), t: t + j * .012 }));
    if (i === 6 || vite) N({ dur: .05, vol: vite ? .05 : .035, type: 'bandpass', f: 1300, q: 1.2, t: o(0).t, bus }); // balai sur la caisse claire
    for (const [k, note, d] of P.air[m]) if (k === i) { if (P === B) ocarina(note, d * c, o(.2)); else if (tour === 1) { if (m % 4 !== 2) marimba(note, o(.26)); } else basson(note, d * c, o(.3)); }
    if (P === A && m === 7 && (i === 4 || i === 5)) marimba(i === 4 ? 72 : 77, o(.17)); // « toc toc »
    if (P === B && m === 7 && i === 4) T({ f: midi(48), to: midi(60), type: 'triangle', dur: c * 3, vol: .2, attack: .05, lp: 700, tenue: true, t, bus, verb: true }); // une question, et ça repart
  };
  return { jouer() { if (!audio.ctx) return; seq ||= new Sequencer(CALME, 2, pas); n -= n % 8; seq.start(); }, taire() { seq?.stop(); }, danger(v) { danger = v; } };
}
