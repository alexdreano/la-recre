// Musique et bruitages de « Badaboum » : chaque objet a son petit cri quand il se pose.
import { audio, midi, Sequencer } from './son.js';

// une voix : note qui glisse, passée dans deux filtres comme dans une bouche
function voix(notes, dur, bouche, vol = .3, type = 'sawtooth', trem = 0) {
  const c = audio.ctx; if (!c) return; const t = c.currentTime + .01, o = c.createOscillator(), g = c.createGain(), s = c.createGain(); o.type = type; notes.forEach((f, i) => i ? o.frequency.linearRampToValueAtTime(f, t + dur * i / (notes.length - 1)) : o.frequency.setValueAtTime(f, t)); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.08, dur * .2)); g.gain.setValueAtTime(vol, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  if (trem) { const l = c.createOscillator(), k = c.createGain(); l.frequency.value = trem; k.gain.value = notes[0] * .07; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + dur); } for (const [i, f] of bouche.entries()) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 4; b.frequency.setValueAtTime(f[0], t); b.frequency.linearRampToValueAtTime(f[1] ?? f[0], t + dur); o.connect(b).connect(i ? s : g); } s.gain.value = .6; s.connect(g); g.connect(audio.sfx); g.connect(audio.verb); o.start(t); o.stop(t + dur + .05);
}
const cloche = (n, vol = .12, at = 0, dur = .5) => { audio.tone({ f: midi(n), type: 'triangle', dur, vol, at, verb: true }); audio.tone({ f: midi(n + 12), type: 'sine', dur: dur * .7, vol: vol * .5, at, verb: true }); };
const CRIS = {
  canape: () => { voix([190, 120, 160], .3, [[500], [1100]], .12, 'triangle'); audio.noise({ dur: .3, vol: .12, type: 'lowpass', f: 700, to: 200 }); },
  piano: () => { for (const [i, n] of [48, 55, 60, 63, 64, 70, 73].entries()) audio.pluck(midi(n), { vol: .26, at: i * .012, bright: .75 }); },
  vache: () => voix([150, 175, 170, 118], .95, [[300, 640], [900, 1100]], .6),
  gateau: () => { audio.noise({ dur: .16, vol: .2, type: 'lowpass', f: 900, to: 200 }); audio.tone({ f: 300, to: 110, type: 'sine', dur: .16, vol: .25 }); },
  baignoire: () => { voix([700, 980, 620], .16, [[1300], [2300]], .3, 'square'); setTimeout(() => voix([720, 1040, 600], .2, [[1300], [2300]], .3, 'square'), 170); audio.noise({ dur: .4, vol: .15, type: 'bandpass', f: 1200, to: 400, at: .05 }); },
  frigo: () => { audio.tone({ f: 82, to: 60, type: 'triangle', dur: .4, vol: .3 }); for (const [i, n] of [88, 91, 86].entries()) cloche(n, .05, .04 + i * .05, .2); },
  laveuse: () => { for (let i = 0; i < 6; i++) audio.noise({ dur: .07, vol: .13, type: 'bandpass', f: 500 + i % 2 * 300, at: i * .07 }); cloche(84, .08, .42, .4); },
  elephant: () => { voix([330, 520, 640, 560, 480], .8, [[900, 1500], [2000, 2500]], .5, 'sawtooth', 24); },
  voiture: () => { for (const at of [0, .2]) for (const f of [392, 494]) audio.tone({ f, type: 'sawtooth', dur: .13, vol: .1, at }); },
  tortue: () => { audio.tone({ f: 520, to: 340, type: 'sine', dur: .12, vol: .22 }); audio.tone({ f: 640, to: 420, type: 'sine', dur: .14, vol: .2, at: .13 }); },
  lit: () => { for (let i = 0; i < 4; i++) audio.tone({ f: 260 + i * 60, to: 520 - i * 40, type: 'triangle', dur: .1, vol: .14 / (1 + i * .3), at: i * .1 }); },
  hamburger: () => { voix([210, 130], .22, [[500, 300], [1000, 700]], .3); },
  theiere: () => { for (const [i, n] of [91, 96, 93].entries()) cloche(n, .09, i * .06, .35); voix([1400, 1750], .4, [[1800], [2600]], .05, 'sine'); },
  livres: () => { audio.noise({ dur: .08, vol: .3, type: 'lowpass', f: 1200, to: 300 }); audio.noise({ dur: .18, vol: .08, type: 'highpass', f: 3500, at: .06 }); },
  tele: () => { audio.noise({ dur: .22, vol: .1, type: 'highpass', f: 4000 }); for (const [i, n] of [72, 79, 76, 84].entries()) audio.tone({ f: midi(n), type: 'square', dur: .07, vol: .06, at: .06 + i * .07 }); },
  tambour: () => { audio.taiko({ vol: .7, f: 92 }); audio.taiko({ vol: .4, f: 110, at: .16 }); },
  fromage: () => { voix([1500, 1900, 1500], .1, [[2200], [3200]], .16, 'triangle'); setTimeout(() => voix([1600, 2100, 1500], .13, [[2200], [3200]], .16, 'triangle'), 130); },
  mouton: () => voix([330, 350, 300], .6, [[600, 750], [1500]], .5, 'sawtooth', 9),
};
export const cri = nom => CRIS[nom]?.();
export const boum = v => { const k = Math.min(1, v / 9); audio.tone({ f: 130 + 40 * Math.random(), to: 42, type: 'sine', dur: .22 + k * .15, vol: .2 + k * .4 }); audio.noise({ dur: .12, vol: .1 + k * .2, type: 'lowpass', f: 700, to: 150 }); };
export const lacher = () => { audio.noise({ dur: .05, vol: .12, type: 'bandpass', f: 2600 }); audio.tone({ f: 980, to: 340, type: 'sine', dur: .42, vol: .08 }); };
export const parfait = n => { for (const [i, k] of [0, 4, 7, 12].entries()) cloche(72 + Math.min(4, n) * 2 + k, .11, i * .055); };
export const perdu = () => { voix([420, 380, 180], .5, [[500, 350], [1100]], .3, 'triangle'); };
export const eclate = () => { audio.noise({ dur: .07, vol: .32, type: 'highpass', f: 1200 }); audio.tone({ f: 900, to: 160, type: 'square', dur: .06, vol: .08 }); };
export const fanfare = () => { for (const [i, n] of [60, 64, 67, 72, 76, 79].entries()) { cloche(n + 12, .1, i * .075); audio.pluck(midi(n), { vol: .28, at: i * .075, bright: .65 }); } };
export const craque = () => { for (let i = 0; i < 9; i++) audio.noise({ dur: .04, vol: .16, type: 'bandpass', f: 300 + Math.random() * 900, q: 4, at: i * .06 + Math.random() * .03 }); voix([90, 70, 130], .8, [[260, 500], [700]], .35); };

/* ── Musique : une petite marche sautillante, de plus en plus aérienne ── */
const ACC = [[48, 64, 67], [45, 60, 64], [41, 60, 65], [43, 59, 65], [48, 64, 67], [40, 59, 64], [41, 60, 65], [43, 59, 62]];
const AIR = [72, 0, 76, 79, 0, 76, 72, 0, 69, 0, 72, 76, 0, 72, 69, 0, 77, 0, 76, 74, 0, 72, 69, 0, 71, 0, 74, 79, 0, 0, 0, 0, 84, 0, 79, 76, 0, 79, 84, 0, 83, 0, 79, 76, 0, 71, 0, 0, 81, 79, 77, 76, 77, 0, 72, 0, 74, 0, 71, 74, 72, 0, 0, 0];
let etage = 0, seq; export const ambiance = n => { etage = n; };
export function musique(on) {
  if (!on) { seq?.stop(); seq = null; return; } if (seq || !audio.ctx) return;
  seq = new Sequencer(116, 2, (n, t) => {
    const b = audio.music, a = ACC[(n >> 3) % 8], k = n % 8, m = AIR[n % 64], tour = (n >> 6) % 3;
    if (k % 4 === 0) audio.tone({ f: midi(a[0] - (k ? 5 : 0) - (etage > 2 ? 0 : 0)), type: 'triangle', dur: etage > 1 ? .5 : .22, vol: .42, t, bus: b }); if (k % 2 === 1 || k === 2 || k === 6) if (k % 2 === 0) for (const q of a.slice(1)) audio.pluck(midi(q), { vol: .22, t, bus: b, bright: .4 });
    if (etage < 2 || k % 4 === 2) audio.noise({ dur: .03, vol: k % 2 ? .05 : .1, type: 'highpass', f: 6500, t, bus: b }); if (etage && k === 4) audio.noise({ dur: .1, vol: .12, type: 'bandpass', f: 1700, t, bus: b });
    if (m && !(tour === 2 && n & 32)) { if (etage === 0) audio.pluck(midi(m), { vol: .42, t, bus: b, bright: .65 }); else if (etage === 1) { audio.tone({ f: midi(m), type: 'square', dur: .16, vol: .07, t, bus: b, verb: true }); audio.pluck(midi(m), { vol: .3, t, bus: b }); } else { audio.tone({ f: midi(m), type: 'sine', dur: .7, vol: .2, t, bus: b, verb: true }); audio.tone({ f: midi(m + 12), type: 'triangle', dur: .3, vol: .06, t: t + .13, bus: b, verb: true }); } }
    if (etage > 1 && k === 0) for (const q of a) audio.tone({ f: midi(q + 12), type: 'sine', dur: 2, vol: .06, attack: .5, t, bus: b, verb: true });
  }); seq.start();
}
