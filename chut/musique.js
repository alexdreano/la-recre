// Bruitages et petite musique de cambrioleur, tout est synthétisé.
import { audio, midi, Sequencer } from './son.js';
const r = (a, b) => a + Math.random() * (b - a), T = o => audio.tone(o), N = o => audio.noise(o);
export const sons = {
  pas(sol, f) { if (sol === 'tapis') return; sol === 'parquet' ? T({ f: r(150, 190), to: 90, type: 'triangle', dur: .05, vol: .05 + f * .07 }) : N({ dur: .025, vol: .02 + f * .05, type: 'bandpass', f: r(2200, 2900), q: 3 }); },
  grince(f = 1) { const a = r(210, 280); for (let i = 0; i < 5; i++) T({ f: a * (1 + i * .13) * r(.95, 1.05), to: a * (1.25 + i * .13), type: 'sawtooth', dur: .075, vol: .055 * f, at: i * .055, verb: true }); N({ dur: .3, vol: .05 * f, type: 'bandpass', f: 900, to: 1700, q: 9 }); },
  pouet(f = 1) { T({ f: 620, to: 1250, type: 'square', dur: .11, vol: .075 * f }); T({ f: 1150, to: 540, type: 'square', dur: .17, vol: .065 * f, at: .12, verb: true }); },
  coin(f = 1) { for (const a of [0, .15]) { T({ f: 420, to: 290, type: 'sawtooth', dur: .12, vol: .1 * f, at: a }); N({ dur: .1, vol: .05 * f, type: 'bandpass', f: 1300, q: 5, at: a }); } },
  couic(f = 1) { T({ f: 1500, to: 2300, type: 'sine', dur: .08, vol: .12 * f }); T({ f: 2200, to: 1400, type: 'sine', dur: .13, vol: .12 * f, at: .09, verb: true }); },
  xylo(f = 1) { [0, 4, 7, 11, 14].forEach((n, i) => T({ f: midi(79 + n + (Math.random() * 2 | 0)), type: 'triangle', dur: .32, vol: .13 * f, at: i * .06, verb: true })); },
  vaisselle() { for (let i = 0; i < 13; i++) { const a = i < 4 ? i * .03 : r(.1, .75), f = r(1800, 5200); T({ f, type: 'sine', dur: r(.12, .4), vol: .075, at: a, verb: true }); T({ f: f * 1.47, type: 'triangle', dur: .09, vol: .04, at: a }); } N({ dur: .35, vol: .16, f: 3500, verb: true }); },
  saut() { T({ f: 240, to: 560, type: 'sine', dur: .14, vol: .12 }); }, pose(sol) { sol === 'tapis' ? N({ dur: .06, vol: .06, type: 'lowpass', f: 400 }) : T({ f: 170, to: 70, type: 'sine', dur: .1, vol: .22 }); },
  carton() { N({ dur: .16, vol: .16, type: 'bandpass', f: 520, to: 260, q: 1.5 }); T({ f: 130, to: 80, type: 'triangle', dur: .12, vol: .16 }); },
  croc(n) { for (let i = 0; i < 3; i++) N({ dur: .05, vol: .16, type: 'bandpass', f: r(1300, 2300), q: 1.6, at: i * .075 }); [0, 4, 7].forEach((k, i) => T({ f: midi(72 + Math.min(12, n * 2) + k), type: 'triangle', dur: .24, vol: .12, at: .08 + i * .07, verb: true })); },
  tous() { [67, 71, 74, 79].forEach((n, i) => audio.pluck(midi(n), { vol: .32, at: .3 + i * .09, bright: .7 })); },
  ronfle(v) { if (v < .02) return; N({ dur: .95, vol: .13 * v, type: 'lowpass', f: 190, to: 520, q: 4, attack: .5 }); T({ f: 72, to: 94, type: 'sawtooth', dur: .9, vol: .028 * v, attack: .45 }); T({ f: 900, to: 500, type: 'sine', dur: .55, vol: .02 * v, at: 1.15, attack: .15 }); },
  hum() { T({ f: 190, to: 330, type: 'triangle', dur: .2, vol: .13 }); }, plop() { T({ f: 300, to: 1300, type: 'sine', dur: .06, vol: .22 }); },
  ouaf() { for (const a of [.02, .24]) { T({ f: 290, to: 125, type: 'sawtooth', dur: .14, vol: .17, at: a }); N({ dur: .11, vol: .17, type: 'bandpass', f: 720, to: 380, q: 1.3, at: a }); } },
  bip() { for (let i = 0; i < 3; i++) T({ f: 980, to: 1420, type: 'square', dur: .09, vol: .055, at: i * .13 }); }, sirene(v) { T({ f: 680, to: 980, type: 'triangle', dur: .16, vol: .075 * v }); T({ f: 980, to: 680, type: 'triangle', dur: .16, vol: .075 * v, at: .17 }); },
  couac() { for (let i = 0; i < 2; i++) { T({ f: 760, to: 1250, type: 'sawtooth', dur: .1, vol: .1, at: i * .27 }); T({ f: 1240, to: 560, type: 'sawtooth', dur: .15, vol: .1, at: .1 + i * .27, verb: true }); N({ dur: .2, vol: .11, type: 'bandpass', f: 1900, q: 2, at: i * .27 }); } },
  miaou() { const a = r(.95, 1.1); T({ f: 480 * a, to: 830 * a, type: 'triangle', dur: .16, vol: .17, attack: .03 }); T({ f: 830 * a, to: 430 * a, type: 'triangle', dur: .38, vol: .17, at: .14, attack: .02, verb: true }); T({ f: 1660 * a, to: 880 * a, type: 'sine', dur: .34, vol: .04, at: .15 }); },
  slurp() { for (let i = 0; i < 3; i++) N({ dur: .2, vol: .2, type: 'bandpass', f: 500, to: 1900, q: 4, at: .25 + i * .36, attack: .08 }); }, manege() { for (let i = 0; i < 8; i++) T({ f: midi([72, 76, 79, 76, 74, 77, 81, 77][i]), type: 'square', dur: .12, vol: .04, at: .15 + i * .15 }); },
  alarme() { [0, .16, .32].forEach(a => { T({ f: midi(81), type: 'triangle', dur: .13, vol: .13, at: a }); T({ f: midi(82), type: 'triangle', dur: .13, vol: .1, at: a }); }); T({ f: 90, to: 45, type: 'sine', dur: .5, vol: .4 }); },
  ronron() { for (let i = 0; i < 22; i++) N({ dur: .05, vol: .12, type: 'lowpass', f: i % 12 < 6 ? 260 : 190, at: .5 + i * .055 }); [60, 64, 67, 72, 76, 79].forEach((n, i) => audio.pluck(midi(n), { vol: .32, at: i * .085, bright: .65 })); T({ f: midi(84), type: 'triangle', dur: .6, vol: .1, at: .55, verb: true }); },
  rate() { [67, 63, 60, 55].forEach((n, i) => audio.pluck(midi(n), { vol: .34, at: i * .16, bright: .5 })); },
};

/* ── Musique : contrebasse à pas de loup, clarinette, claquements de doigts ; tout s'emballe quand on est poursuivi ── */
const BASSE = [[38, 0, 41, 0, 45, 0, 44, 0], [43, 0, 41, 0, 40, 0, 37, 0], [38, 0, 41, 0, 45, 0, 48, 0], [46, 0, 45, 44, 43, 0, 37, 0], [43, 0, 46, 0, 50, 0, 49, 0], [48, 0, 46, 0, 45, 0, 41, 0], [38, 0, 40, 0, 41, 0, 44, 0], [45, 0, 0, 0, 33, 0, 37, 0]];
const AIR = [[0, 0, 0, 74, 0, 77, 76, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 74, 77, 0, 80, 81], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 82, 0, 81, 0, 79, 0], [77, 0, 0, 0, 76, 0, 77, 0], [74, 0, 0, 73, 0, 74, 0, 69], [0, 0, 0, 0, 0, 0, 0, 0]];
export function creerMusique() {
  let danger = 0, seq = null;
  const pas = (n, t) => { const D = danger > .75; seq.bpm = D ? 176 : 104 + danger * 14; const i = n % 8, b = (n >> 3) % 8, dec = i % 2 && !D ? 60 / seq.bpm / 2 * .3 : 0, bus = audio.music; t += dec; const q = BASSE[b][i] || (D && i % 2 ? BASSE[b][i - 1] + 12 : 0); if (q) { audio.pluck(midi(q), { vol: .62, t, bus, bright: .3, dur: .8, verb: false }); T({ f: midi(q), type: 'sine', dur: .2, vol: .22, t, bus }); }
    if (i === 2 || i === 6) { N({ dur: .035, vol: .13, type: 'bandpass', f: 2500, q: 4, t, bus, verb: true }); } if (D) { N({ dur: .03, vol: i % 2 ? .05 : .09, f: 7000, t, bus }); if (i % 4 === 0) T({ f: 120, to: 48, type: 'sine', dur: .13, vol: .4, t, bus }); }
    const a = AIR[b][i]; if (a && ((n >> 6) % 2 || D)) { T({ f: midi(a - (D ? 0 : 12)), type: 'square', dur: D ? .12 : .26, vol: .05, t, bus, attack: .02, verb: true }); T({ f: midi(a - (D ? 0 : 12)), type: 'triangle', dur: D ? .14 : .3, vol: .13, t, bus, attack: .02 }); } if (!D && i === 4 && b % 2 === 1) for (const k of [65, 69, 74]) audio.pluck(midi(k), { vol: .09, t, bus, bright: .6 }); };
  return { jouer() { if (!audio.ctx) return; seq ||= new Sequencer(104, 2, pas); seq.start(); }, taire() { seq?.stop(); }, danger(v) { danger = v; } };
}
