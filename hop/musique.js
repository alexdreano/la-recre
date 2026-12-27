// « Hop » : un air original par monde. La musique suit l'horloge du jeu : les plateformes en rythme tombent juste.
import { audio, midi } from './son.js';
// accords : basse, puis trois notes ; air : une note par croche (0 = silence), 64 croches
const AIRS = {
  clairiere: { bpm: 118, ac: [[48, 64, 67, 72], [45, 64, 69, 72], [41, 65, 69, 72], [43, 62, 67, 71]], air: [76, 0, 79, 76, 0, 74, 72, 0, 74, 0, 76, 0, 69, 0, 0, 72, 77, 0, 76, 74, 0, 72, 74, 0, 71, 0, 67, 0, 71, 74, 0, 0, 76, 0, 79, 84, 0, 83, 79, 0, 81, 0, 76, 0, 72, 0, 76, 0, 77, 81, 0, 79, 77, 0, 76, 0, 74, 0, 71, 0, 72, 0, 0, 0], v: 'corde' },
  vent: { bpm: 104, ac: [[50, 62, 66, 69], [48, 64, 67, 72], [43, 62, 67, 71], [45, 64, 69, 73]], air: [81, 0, 0, 78, 74, 0, 76, 78, 79, 0, 0, 76, 72, 0, 74, 76, 74, 0, 71, 0, 67, 0, 71, 74, 76, 0, 0, 0, 73, 0, 69, 0, 78, 0, 81, 0, 86, 0, 85, 81, 84, 0, 0, 79, 76, 0, 79, 0, 83, 0, 79, 0, 74, 0, 78, 79, 81, 0, 0, 0, 0, 0, 0, 0], v: 'flute' },
  glace: { bpm: 92, ac: [[52, 64, 67, 71], [48, 64, 67, 72], [43, 62, 67, 71], [50, 62, 66, 69]], air: [83, 0, 79, 0, 76, 0, 79, 83, 84, 0, 79, 0, 0, 0, 76, 0, 83, 0, 79, 0, 74, 0, 79, 0, 81, 0, 78, 0, 74, 0, 0, 0, 88, 0, 83, 0, 79, 0, 83, 88, 86, 0, 84, 0, 79, 0, 84, 0, 83, 0, 86, 0, 83, 0, 79, 0, 78, 0, 81, 0, 76, 0, 0, 0], v: 'cristal' },
  grotte: { bpm: 88, ac: [[45, 60, 64, 69], [41, 60, 65, 69], [48, 60, 64, 67], [40, 59, 64, 68]], air: [0, 0, 76, 0, 0, 72, 0, 69, 0, 0, 77, 0, 0, 72, 0, 0, 0, 0, 79, 0, 0, 76, 0, 72, 71, 0, 0, 0, 68, 0, 0, 0, 0, 0, 81, 0, 0, 76, 0, 72, 0, 0, 77, 0, 76, 0, 72, 0, 74, 0, 72, 0, 67, 0, 72, 0, 71, 0, 0, 0, 0, 0, 0, 0], v: 'goutte' },
  fete: { bpm: 120, ac: [[41, 65, 69, 72], [46, 65, 70, 74], [48, 64, 67, 70], [41, 65, 69, 72]], air: [77, 0, 77, 79, 81, 0, 77, 0, 82, 0, 81, 79, 77, 0, 74, 0, 76, 0, 76, 77, 79, 0, 76, 0, 81, 0, 79, 0, 77, 0, 0, 72, 81, 0, 81, 82, 84, 0, 81, 0, 86, 0, 84, 82, 81, 0, 79, 0, 82, 0, 81, 79, 76, 0, 79, 0, 77, 0, 84, 0, 77, 0, 0, 0], v: 'orgue' },
};
export function creerMusique() {
  let a = AIRS.clairiere, id = 'clairiere', n = 0, off = null, muet = false;
  const joue = (i, t, d) => {
    const mes = i >> 3, q = i % 8, ac = a.ac[mes % 4], bus = audio.music, note = a.air[i % 64], tour = (i >> 6) % 2, f = midi(note);
    if (note) { if (a.v === 'corde') { audio.pluck(f, { vol: .5, t, bus, bright: .55, dur: 1 }); audio.tone({ f: f / 2, type: 'triangle', dur: d * 1.4, vol: .07, t, bus }); } else if (a.v === 'flute') { audio.tone({ f, type: 'sine', dur: d * 2.4, vol: .2, t, bus, attack: .03, verb: true }); audio.tone({ f: f * 2, type: 'triangle', dur: d, vol: .03, t, bus, attack: .02 }); } else if (a.v === 'cristal') { audio.tone({ f, type: 'sine', dur: 1.1, vol: .19, t, bus, verb: true }); audio.tone({ f: f * 3.01, type: 'sine', dur: .25, vol: .04, t, bus, verb: true }); } else if (a.v === 'goutte') { audio.pluck(f, { vol: .4, t, bus, bright: .3, dur: 1.4 }); audio.tone({ f, type: 'sine', dur: .5, vol: .06, t: t + d * 1.5, bus, verb: true }); } else { audio.tone({ f, type: 'square', dur: d * 1.1, vol: .07, t, bus, attack: .012 }); audio.tone({ f: f * 1.004, type: 'triangle', dur: d * 1.3, vol: .14, t, bus, attack: .01 }); } }
    if (id === 'grotte') { if (q === 0) { audio.tone({ f: midi(ac[0]), type: 'sine', dur: d * 7, vol: .22, t, bus, attack: .2 }); for (const x of ac.slice(1)) audio.tone({ f: midi(x), type: 'sine', dur: d * 8, vol: .045, t, bus, attack: d * 2, verb: true }); } if (q === 6 || q === 3) audio.noise({ dur: .04, vol: .035, type: 'bandpass', f: 3800, t, bus, verb: true }); return; }
    if (id === 'fete' ? q % 2 === 0 : q === 0 || q === 4 || q === 3 && tour) audio.tone({ f: midi(ac[0] - (id === 'fete' ? 0 : 0) + (q === 4 ? 7 : 0)), type: 'triangle', dur: d * 1.5, vol: .27, t, bus, attack: .006 });
    if (id === 'fete' ? q % 2 === 1 : id === 'glace' || id === 'vent' ? true : q % 2 === 1) { const x = id === 'glace' || id === 'vent' ? [ac[1 + [0, 1, 2, 1][q % 4]]] : ac.slice(1); for (const y of x) audio.pluck(midi(y), { vol: x.length > 1 ? .13 : .2, t, bus, bright: .4, dur: .8 }); }
    if (q === 0 || q === 4) audio.tone({ f: 120, to: 46, type: 'sine', dur: .14, vol: .3, t, bus }); if (q === 2 || q === 6) audio.noise({ dur: .07, vol: .1, type: 'bandpass', f: 1900, t, bus }); if (id !== 'glace' || q % 2 === 0) audio.noise({ dur: .025, vol: .035, type: 'highpass', f: 7500, t, bus });
  };
  return {
    air(i) { id = i; a = AIRS[i]; n = 0; off = null; }, caler() { off = null; }, get croche() { return 30 / a.bpm; },
    suivre(t) { if (!audio.ctx || audio.ctx.state !== 'running') { off = null; return; } const d = 30 / a.bpm, e = audio.now - t; if (off === null || Math.abs(e - off) > .07) { off = e; n = Math.ceil(t / d + .05); } else off += (e - off) * .04; while (n * d < t + .13) { const w = n * d + off; if (w > audio.now - .02) joue(n, Math.max(audio.now, w), d); n++; } },
  };
}
