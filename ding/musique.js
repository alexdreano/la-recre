// La valse d'orgue de barbarie et tous les bruits du flipper, synthétisés.
import { audio, midi, Sequencer } from './son.js';
// air original : une mesure à trois temps par ligne de six croches ; 0 laisse sonner
const AIR = [[76, 0, 79, 0, 84, 0], [83, 84, 83, 79, 76, 0], [74, 0, 77, 0, 83, 0], [81, 83, 81, 77, 74, 0], [71, 0, 74, 0, 79, 0], [81, 79, 77, 74, 71, 0], [72, 0, 76, 0, 79, 0], [84, 0, 0, 0, 0, 0], [76, 0, 79, 0, 84, 0], [86, 84, 82, 79, 76, 0], [77, 0, 81, 0, 84, 0], [86, 84, 81, 77, 0, 0], [74, 77, 81, 0, 86, 0], [83, 0, 79, 0, 77, 74], [76, 0, 79, 0, 72, 0], [72, 0, 0, 0, 0, 0],
  [81, 0, 0, 84, 81, 77], [81, 0, 77, 0, 72, 0], [79, 0, 0, 84, 79, 76], [79, 0, 76, 0, 72, 0], [77, 79, 77, 74, 71, 74], [77, 0, 74, 0, 71, 0], [76, 77, 79, 0, 84, 0], [79, 0, 0, 0, 0, 0], [81, 0, 0, 84, 81, 77], [81, 0, 84, 0, 89, 0], [88, 0, 86, 84, 79, 0], [81, 0, 76, 0, 72, 0], [74, 78, 81, 78, 81, 84], [83, 0, 79, 0, 74, 0], [77, 0, 76, 74, 71, 74], [72, 0, 76, 0, 84, 0]];
const AC = { C: [48, 60, 64, 67], G: [43, 59, 65, 67], F: [41, 60, 65, 69], D: [50, 57, 62, 65], K: [48, 58, 64, 67], A: [45, 60, 64, 69], E: [50, 60, 62, 66] }, SUITE = 'CCGGGGCCCKFFDGCCFFCCGGCCFFCAEGGC';
let accord = AC.C;

export function musique() {
  const e = { niveau: 0, fete: false }; let seq = null;
  const pas = (n, t) => {
    const i = n % 6, m = (n / 6 | 0) % 32, a = accord = AC[SUITE[m]], b = audio.music, note = AIR[m][i], d = 60 / seq.bpm / 2;
    if (note) { let l = 1; while (i + l < 6 && !AIR[m][i + l]) l++; const f = midi(note), u = l * d * .92; audio.tone({ f, type: 'triangle', dur: u + .06, vol: .17, attack: .018, t, bus: b, verb: true }); audio.tone({ f: f * 2.003, type: 'sine', dur: u, vol: .055, attack: .012, t, bus: b }); audio.tone({ f: f * .998, type: 'square', dur: u, vol: .016, attack: .02, t, bus: b }); if (e.niveau > 0) audio.tone({ f: f * 2, type: 'sine', dur: .5, vol: .05, t, bus: b, verb: true }); }
    if (i === 0) { audio.tone({ f: midi(m % 2 ? a[0] + (a === AC.C || a === AC.F ? 7 : 0) : a[0]), type: 'triangle', dur: d * 1.9, vol: .32, t, bus: b }); if (e.fete) audio.tone({ f: 130, to: 46, type: 'sine', dur: .16, vol: .4, t, bus: b }); }
    if (i === 2 || i === 4) { for (const q of a.slice(1)) audio.tone({ f: midi(q), type: 'triangle', dur: d * .9, vol: .07, t, bus: b }); if (e.niveau > 1 || e.fete) audio.noise({ dur: .04, vol: .07, f: 6000, t, bus: b }); if (e.fete) audio.noise({ dur: .09, vol: .12, type: 'bandpass', f: 1800, t, bus: b }); }
    if (e.niveau > 2 || e.fete) audio.tone({ f: midi(a[1 + n % 3] + 24), type: 'sine', dur: .14, vol: .035, t, bus: b, verb: true });
  };
  return { e, start() { seq?.stop(); seq = new Sequencer(e.fete ? 196 : 164, 2, pas); seq.start(); }, stop() { seq?.stop(); seq = null; }, regle(niveau, fete) { e.niveau = niveau; e.fete = fete; if (seq) seq.bpm = fete ? 196 : 164; } };
}

const cloche = (n, vol = .16, at = 0, d = .5) => { const f = midi(n); audio.tone({ f, type: 'sine', dur: d, vol, at, verb: true }); audio.tone({ f: f * 2.76, type: 'sine', dur: d * .3, vol: vol * .4, at }); audio.tone({ f: f * 5.4, type: 'sine', dur: .05, vol: vol * .3, at }); };
let tour = 0;
export const bruit = {
  batteur() { audio.noise({ dur: .035, vol: .22, type: 'bandpass', f: 1300 }); audio.tone({ f: 190, to: 80, type: 'triangle', dur: .06, vol: .3 }); },
  lache() { audio.noise({ dur: .025, vol: .07, type: 'bandpass', f: 800 }); },
  frappe(v) { audio.noise({ dur: .03, vol: Math.min(.16, v * .006), type: 'bandpass', f: 2300 }); },
  mur(v) { audio.tone({ f: 900 + v * 12, to: 500, type: 'sine', dur: .03, vol: Math.min(.08, v * .004) }); audio.noise({ dur: .02, vol: Math.min(.09, v * .004), type: 'bandpass', f: 3200 }); },
  bumper(i) { cloche(accord[1 + tour++ % 3] + 12 + (i ? 12 : 0), .2); audio.tone({ f: 210, to: 60, type: 'sine', dur: .13, vol: .42 }); audio.noise({ dur: .04, vol: .16, type: 'lowpass', f: 1500 }); },
  fronde() { audio.tone({ f: 330, to: 720, type: 'triangle', dur: .09, vol: .2 }); audio.noise({ dur: .03, vol: .15, type: 'bandpass', f: 1700 }); },
  canards(i) { for (const at of [0, .11]) { audio.tone({ f: 620 + i * 60, to: 380 + i * 40, type: 'sawtooth', dur: .09, vol: .085, at }); audio.tone({ f: 1250 + i * 90, to: 800, type: 'square', dur: .07, vol: .03, at }); } audio.noise({ dur: .2, vol: .1, type: 'lowpass', f: 1400, to: 300, at: .1 }); },
  boites() { for (let i = 0; i < 6; i++) { const at = i * .045 + Math.random() * .02; audio.tone({ f: 1500 + Math.random() * 1700, type: 'square', dur: .05, vol: .05, at }); audio.noise({ dur: .05, vol: .12 - i * .015, type: 'bandpass', f: 2600 + Math.random() * 2000, q: 4, at }); } },
  borne() { cloche(91, .05, 0, .2); },
  lettre(i) { cloche(accord[1 + i % 3] + 24, .16, 0, .7); cloche(accord[1 + (i + 1) % 3] + 24, .1, .07, .6); },
  tend(k) { audio.tone({ f: 130 + k * 160, type: 'triangle', dur: .04, vol: .1 }); },
  lance(f) { audio.noise({ dur: .35, vol: .25, type: 'bandpass', f: 500, to: 2600 }); audio.tone({ f: 160, to: 620 + f * 300, type: 'triangle', dur: .22, vol: .25 }); },
  rampe() { for (let i = 0; i < 9; i++) audio.noise({ dur: .03, vol: .13, type: 'bandpass', f: 1500 + i * 160, q: 3, at: i * .065 }); audio.noise({ dur: 2.6, vol: .13, type: 'bandpass', f: 500, to: 2400, q: 1.5, at: .55, attack: .7 }); audio.tone({ f: 330, to: 990, type: 'sine', dur: .8, vol: .09, at: .5, attack: .2, verb: true }); audio.tone({ f: 990, to: 420, type: 'sine', dur: 1.2, vol: .08, at: 1.3, attack: .2, verb: true }); },
  roue() { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => cloche(n, .12, i * .13, .6)); },
  trampo() { audio.tone({ f: 170, to: 760, type: 'sine', dur: .3, vol: .35 }); audio.tone({ f: 340, to: 1500, type: 'triangle', dur: .24, vol: .1, at: .04 }); },
  fini() { [72, 76, 79, 84, 88].forEach((n, i) => { cloche(n, .17, i * .075, .7); audio.tone({ f: midi(n - 12), type: 'square', dur: .1, vol: .035, at: i * .075 }); }); },
  pret() { [79, 84, 79, 84, 88, 91].forEach((n, i) => cloche(n, .15, i * .1, .5)); },
  fete() { [60, 67, 72, 76, 79, 84, 88, 91, 96].forEach((n, i) => { cloche(n, .18, i * .06, .9); audio.tone({ f: midi(n - 12), type: 'sawtooth', dur: .16, vol: .05, at: i * .06, verb: true }); }); audio.taiko({ vol: .7 }); },
  gros() { [84, 88, 91, 96].forEach((n, i) => cloche(n, .2, i * .06, .9)); audio.taiko({ vol: .5 }); },
  fusee() { audio.tone({ f: 95, to: 40, type: 'sine', dur: .4, vol: .3, verb: true }); audio.noise({ dur: .7, vol: .13, type: 'bandpass', f: 1800, to: 500, verb: true }); },
  sauve() { [67, 72, 76].forEach((n, i) => cloche(n, .16, i * .08, .4)); },
  perdue() { [67, 64, 60, 55].forEach((n, i) => audio.tone({ f: midi(n), to: midi(n - 1.5), type: 'triangle', dur: .24, vol: .2, at: i * .15, verb: true })); },
  billes() { audio.tone({ f: 2400, type: 'sine', dur: .04, vol: .09 }); audio.tone({ f: 3700, type: 'sine', dur: .03, vol: .05 }); },
};
