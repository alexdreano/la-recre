// La musique de « Splatch » : une boîte à musique par monde, qui s'étoffe à mesure que le monde se colore.
import { audio, midi, Sequencer } from './son.js';
const AIRS = [
  { bpm: 104, g: [60, 62, 64, 67, 69, 72, 74, 76, 79, 81], a: [[48, 55, 64, 67], [45, 52, 60, 67], [41, 48, 57, 64], [43, 50, 59, 62]], m: [4, -1, 5, 6, -1, 5, 4, -1, 3, -1, 4, 2, -1, -1, 3, -1, 5, -1, 6, 7, -1, 6, 5, -1, 4, -1, 3, 4, -1, -1, -1, -1] },
  { bpm: 88, g: [62, 64, 66, 69, 71, 74, 76, 78, 81, 83], a: [[50, 57, 66, 69], [47, 54, 62, 69], [43, 50, 59, 66], [45, 52, 61, 64]], m: [5, -1, -1, 4, 3, -1, 4, -1, 5, -1, -1, 7, 6, -1, -1, -1, 5, -1, -1, 4, 3, -1, 2, -1, 3, -1, 1, -1, 2, -1, -1, -1] },
  { bpm: 122, g: [65, 67, 69, 72, 74, 77, 79, 81, 84, 86], a: [[41, 53, 57, 60], [48, 55, 58, 64], [46, 53, 58, 62], [48, 52, 58, 60]], m: [5, 5, -1, 4, 3, -1, 2, -1, 3, 3, -1, 2, 1, -1, 0, -1, 5, 5, -1, 6, 7, -1, 6, 5, 4, -1, 3, -1, 5, -1, -1, -1] },
  { bpm: 80, g: [57, 60, 62, 64, 67, 69, 72, 74, 76, 79], a: [[45, 52, 59, 64], [41, 48, 57, 64], [48, 55, 62, 64], [43, 50, 57, 62]], m: [5, -1, -1, -1, 7, -1, -1, 8, -1, -1, 6, -1, -1, -1, -1, -1, 5, -1, -1, -1, 6, -1, -1, 4, -1, -1, 3, -1, -1, -1, -1, -1] },
];
export function creerMusique() {
  let seq = null, air = AIRS[0], part = 0, fete = false, der = 0;
  const t = o => audio.tone({ bus: audio.music, ...o });
  const pas = (n, s) => {
    const a = air.a[(n >> 3) % 4], i = n % 8, d = 60 / air.bpm / 2; if (part > .02 || i % 4 === 0) audio.pluck(midi(a[[0, 2, 1, 3, 2, 3, 1, 2][i]] + 12), { vol: i % 4 ? .13 : .2, t: s, bus: audio.music, bright: .45 });
    if (part > .15 && (i === 0 || i === 5)) t({ f: midi(a[0] - (a[0] > 45 ? 12 : 0)), type: 'triangle', dur: d * 2.4, vol: .3, t: s, attack: .01 });
    if (part > .3 && i % 2) audio.noise({ dur: .035, vol: .06, f: 7000, t: s, bus: audio.music });
    if (part > .45 && i === 0) for (const q of a.slice(1)) t({ f: midi(q + 12), type: 'sine', dur: d * 8, vol: .05, t: s, attack: d * 2, verb: true });
    if (part > .6 && i % 4 === 0) t({ f: 120, to: 45, type: 'sine', dur: .18, vol: .34, t: s }); if (part > .6 && i % 4 === 2) audio.noise({ dur: .09, vol: .09, type: 'bandpass', f: 1800, t: s, bus: audio.music, verb: true });
    const q = air.m[n % 32]; if ((part > .5 || fete) && q >= 0) { t({ f: midi(air.g[q] + 12), type: 'triangle', dur: d * 1.7, vol: fete ? .17 : .1, t: s, verb: true }); if (fete) t({ f: midi(air.g[q] + 24), type: 'sine', dur: d * 1.2, vol: .07, t: s, verb: true }); }
  };
  const son = {
    monde(i) { air = AIRS[i % AIRS.length]; part = 0; fete = false; if (seq) { son.stop(); son.start(); } }, niveau(p, f = false) { part = p; fete = f; },
    start() { if (seq || !audio.ctx) return; seq = new Sequencer(air.bpm, 2, pas); seq.start(); }, stop() { seq?.stop(); seq = null; },
    lance() { audio.noise({ dur: .13, vol: .07, type: 'bandpass', f: 700, to: 2200, q: 1.2 }); },
    // une tache : un « splatch » mouillé et la note de sa couleur
    tache(c, fort) { const n = audio.now; if (n - der < .045) return; der = n; audio.noise({ dur: .11, vol: .3, type: 'lowpass', f: 1500, to: 260 }); audio.noise({ dur: .16, vol: .07, type: 'bandpass', f: 2600, to: 900, at: .02 }); audio.tone({ f: 260 + Math.random() * 60, to: 85, type: 'sine', dur: .1, vol: .22 }); audio.pluck(midi(air.g[c % 7 + (fort ? 3 : 0)]), { vol: .3, bright: .55 }); },
    eveil(quoi, i) { [0, 2, 4, 7].forEach((k, j) => { const f = midi(air.g[Math.min(9, k + i % 3)] + 12); audio.tone({ f, type: 'triangle', dur: .32, vol: .13, at: j * .07, verb: true }); audio.tone({ f: f * 2, type: 'sine', dur: .4, vol: .05, at: j * .07, verb: true }); }); CRIS[quoi]?.(); },
    fin() { audio.badge(); for (let i = 0; i < 10; i++) audio.pluck(midi(air.g[i] + 12), { vol: .26, at: .6 + i * .06, bright: .7 }); },
  };
  return son;
}
const S = o => audio.tone({ at: .3, verb: true, ...o });
const CRIS = {
  mouton() { for (let i = 0; i < 7; i++) S({ f: i % 2 ? 330 : 370, type: 'sawtooth', dur: .075, vol: .07, at: .3 + i * .06 }); }, oiseau() { for (let i = 0; i < 4; i++) S({ f: 2100 + i * 160, to: 2900, type: 'sine', dur: .08, vol: .08, at: .25 + i * .12 }); },
  cloche() { for (const at of [.3, 1, 1.7]) for (const [k, v] of [[1, .16], [2.4, .07], [3, .05]]) S({ f: 392 * k, type: 'sine', dur: 1.5, vol: v, at }); }, grave() { S({ f: 98, to: 82, type: 'triangle', dur: .9, vol: .3 }); },
  baleine() { S({ f: 160, to: 420, type: 'sine', dur: .9, vol: .18, attack: .2 }); S({ f: 420, to: 210, type: 'sine', dur: .9, vol: .15, at: 1.1, attack: .1 }); }, nuage() { audio.noise({ dur: 1, vol: .06, type: 'highpass', f: 4000, at: .3, attack: .3 }); },
  manege() { [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => S({ f: midi(72 + n), type: 'square', dur: .12, vol: .04, at: .3 + i * .11 })); }, elephant() { S({ f: 300, to: 620, type: 'sawtooth', dur: .5, vol: .09, attack: .06 }); S({ f: 304, to: 628, type: 'square', dur: .5, vol: .04, attack: .06 }); },
  train() { for (const at of [.3, .75]) for (const f of [523, 659, 784]) S({ f, type: 'triangle', dur: .32, vol: .09, at, attack: .03 }); }, tambour() { for (const at of [.25, .4, .55, .85]) audio.taiko({ vol: .4, f: 110, at }); },
  fusee() { audio.noise({ dur: 1.6, vol: .22, type: 'lowpass', f: 300, to: 1800, at: .2, attack: .4 }); S({ f: 110, to: 660, type: 'sine', dur: 1.5, vol: .12, attack: .3 }); }, soucoupe() { for (let i = 0; i < 8; i++) S({ f: i % 2 ? 640 : 820, to: i % 2 ? 820 : 640, type: 'sine', dur: .13, vol: .09, at: .25 + i * .11 }); },
  martien() { for (const [i, f] of [500, 760, 620, 980].entries()) S({ f, to: f * 1.3, type: 'square', dur: .07, vol: .05, at: .28 + i * .1 }); }, cristal() { for (let i = 0; i < 6; i++) S({ f: 1568 * (1 + i * .25), type: 'sine', dur: .7, vol: .05, at: .25 + i * .08 }); },
};
