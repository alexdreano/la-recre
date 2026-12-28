// La petite musique de cuisine (air original) et tous les bruits : tout est synthétisé.
import { audio, midi, Sequencer } from './son.js';

const rnd = (a, b) => a + Math.random() * (b - a), ACC = [[48, 55, 64, 69], [45, 52, 60, 67], [50, 57, 65, 69], [43, 50, 59, 65], [48, 55, 64, 71], [52, 59, 62, 67], [53, 57, 64, 69], [43, 53, 59, 62]];
// deux phrases de huit mesures, en croches (0 : silence)
const AIR = [[76, 0, 79, 76, 0, 72, 74, 0], [72, 0, 69, 0, 72, 0, 67, 0], [69, 0, 74, 72, 0, 69, 77, 0], [76, 0, 74, 0, 71, 0, 0, 0], [76, 0, 79, 83, 0, 79, 76, 0], [79, 0, 76, 0, 74, 71, 74, 0], [77, 0, 76, 74, 0, 72, 69, 0], [71, 0, 74, 0, 79, 0, 0, 0]];
export function creerMusique() {
  let etage = 0; const seq = new Sequencer(104, 2, (n, t) => {
    const m = (n >> 3) % 8, k = n % 8, tour = (n >> 6) % 3, a = ACC[m], d = 60 / seq.bpm / 2, sw = k % 2 ? d * .14 : 0, b = audio.music; t += sw;
    if (k === 0 || k === 3 || k === 4) audio.tone({ f: midi(a[0] - 12 + (k === 4 ? 7 : 0)), type: 'triangle', dur: d * 1.5, vol: .42, t, bus: b, attack: .008 });
    if (k === 2 || k === 5 || k === 6) for (const x of a.slice(1)) audio.pluck(midi(x), { vol: .1, t: t + (x % 3) * .006, bus: b, bright: .45, dur: .7 });
    audio.noise({ dur: k % 2 ? .035 : .06, vol: k % 2 ? .05 : .085, type: 'highpass', f: 7000, t, bus: b }); if (k === 2 || k === 6) audio.noise({ dur: .05, vol: .16, type: 'bandpass', f: 2300, q: 3, t, bus: b });
    const x = AIR[m][k]; if (x && (tour !== 2 || etage > 2)) { audio.pluck(midi(x + (tour === 1 ? 0 : 0)), { vol: .3, t, bus: b, bright: .7, dur: 1 }); if (etage > 0) audio.tone({ f: midi(x + 12), type: 'sine', dur: d * 1.4, vol: .07, t, bus: b, verb: true }); }
    if (etage > 1 && k % 4 === 0) audio.tone({ f: 120, to: 46, type: 'sine', dur: .16, vol: .5, t, bus: b }); if (etage > 2 && k % 2) audio.tone({ f: midi(a[1 + (n >> 1) % 3] + 24), type: 'triangle', dur: .09, vol: .06, t, bus: b, verb: true });
  });
  return { marche() { seq.start(); }, arrete() { seq.stop(); }, rythme(n) { etage = Math.min(4, n / 3 | 0); seq.bpm = Math.min(150, 104 + n * 2.6); } };
}
const G = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
export const B = {
  gresille: f => audio.noise({ dur: rnd(.05, .16), vol: rnd(.012, .04) * f, type: 'bandpass', f: rnd(3200, 7500), q: 1.2 }),
  frotte: (f = 1) => audio.noise({ dur: .09, vol: .055 * f, type: 'bandpass', f: rnd(600, 900), to: 1400 }), rape: () => audio.noise({ dur: .07, vol: .14, type: 'bandpass', f: rnd(2400, 3400), q: 3 }), sucre: () => audio.noise({ dur: .08, vol: .1, type: 'highpass', f: 6000 }),
  roule: () => { audio.noise({ dur: .22, vol: .13, type: 'lowpass', f: 420 }); audio.tone({ f: 95, to: 70, type: 'sine', dur: .2, vol: .14 }); },
  saute: c => { audio.tone({ f: 230, to: 520 + c * 700, type: 'sine', dur: .32, vol: .22 }); audio.noise({ dur: .25, vol: .13, type: 'bandpass', f: 700, to: 2400 }); },
  flop: () => { audio.noise({ dur: .12, vol: .32, type: 'lowpass', f: 700 }); audio.tone({ f: 170, to: 80, type: 'sine', dur: .14, vol: .3 }); }, parfait: () => [76, 81, 88].forEach((n, i) => audio.tone({ f: midi(n), type: 'triangle', dur: .25, vol: .13, at: i * .06, verb: true })),
  plafond: () => { audio.noise({ dur: .18, vol: .4, type: 'lowpass', f: 1100 }); audio.tone({ f: 130, to: 210, type: 'triangle', dur: .25, vol: .3 }); }, decolle: () => audio.tone({ f: 900, to: 260, type: 'sawtooth', dur: .3, vol: .07 }), chapeau: () => { audio.noise({ dur: .15, vol: .3, type: 'lowpass', f: 600 }); [392, 370, 349, 311].forEach((f, i) => audio.tone({ f, type: 'triangle', dur: i === 3 ? .5 : .15, vol: .17, at: .12 + i * .16 })); },
  plop: i => { audio.tone({ f: midi(G[i % 11]), to: midi(G[i % 11]) * 1.02, type: 'sine', dur: .2, vol: .24, verb: true }); audio.noise({ dur: .05, vol: .16, type: 'lowpass', f: 900 }); }, lance: () => audio.noise({ dur: .16, vol: .07, type: 'bandpass', f: 900, to: 2600 }), choix: () => audio.tone({ f: 640, type: 'sine', dur: .05, vol: .08 }),
  beurk: () => { audio.tone({ f: 210, to: 120, type: 'sawtooth', dur: .28, vol: .1 }); audio.tone({ f: 216, to: 116, type: 'sawtooth', dur: .3, vol: .08 }); }, pouf: () => { audio.noise({ dur: .5, vol: .4, type: 'lowpass', f: 900, to: 160 }); audio.tone({ f: 110, to: 45, type: 'sine', dur: .4, vol: .35 }); }, enfourne: () => audio.noise({ dur: .5, vol: .16, type: 'lowpass', f: 380, to: 900, attack: .15 }), feu: () => audio.noise({ dur: .12, vol: rnd(.01, .05), type: 'bandpass', f: rnd(300, 900), q: .7 }), cuit: () => { audio.tone({ f: midi(88), type: 'sine', dur: .5, vol: .16, verb: true }); audio.tone({ f: midi(93), type: 'sine', dur: .6, vol: .12, at: .09, verb: true }); },
  coupe: () => { audio.noise({ dur: .16, vol: .2, type: 'bandpass', f: 3200, to: 1500 }); audio.tone({ f: 180, to: 90, type: 'sine', dur: .1, vol: .2 }); }, presse: c => audio.tone({ f: 190 + c * 330, type: 'triangle', dur: .07, vol: .09 }), sonnette: () => { for (const [f, v] of [[2093, .16], [4186, .07], [5270, .04]]) audio.tone({ f, type: 'sine', dur: .9, vol: v, verb: true }); }, croque: () => { audio.noise({ dur: .07, vol: .26, type: 'bandpass', f: rnd(900, 1500), q: 1.5 }); audio.noise({ dur: .04, vol: .15, type: 'highpass', f: 3000, at: .03 }); },
  voix: (v, hum) => { const l = { salut: [1, 1.26], content: [1, 1.26, 1.5, 2], fache: [1, .8, .62], surpris: [1, 1.7] }[hum]; l.forEach((k, i) => audio.tone({ f: v * k, to: v * k * (hum === 'fache' ? .86 : 1.12), type: 'triangle', dur: .13, vol: .2, at: i * .11 })); }, tic: () => audio.tone({ f: 1250, type: 'square', dur: .03, vol: .05 }),
};
