// Musique douce et vent : tout est synthétisé. Chaque lieu a sa couleur ; chaque anneau joue une note de l'accord.
import { audio, midi, Sequencer } from './son.js';
const ACC = [ // quatre accords par lieu, en notes du grave à l'aigu
  [[48, 55, 64, 67, 71], [45, 52, 60, 67, 72], [41, 53, 60, 64, 69], [43, 55, 62, 65, 71]],
  [[50, 57, 66, 69, 73], [47, 54, 62, 69, 74], [43, 55, 62, 66, 71], [45, 57, 64, 67, 73]],
  [[45, 52, 61, 64, 68], [42, 54, 61, 64, 69], [50, 57, 62, 66, 73], [40, 52, 59, 64, 68]],
];
const AIR = [[4, , 3, , , 2, , 3, 4, , , , 2, , , ,], [2, , 3, 4, , , 3, , 2, , 1, , , , , ,], [3, , , 4, , 3, , , 2, , 3, , 4, , , ,], [4, , 3, , 2, , , 1, 2, , , , , , , ,]], GAMME = [0, 2, 4, 7, 9];
export function creerMusique() {
  let lieu = 0, nuit = 0, mes = 0, v = null, voulu = false;
  const pas = (n, t) => {
    const i = n % 16; mes = n >> 4; const A = ACC[lieu][mes % 4], d = 60 / seq.bpm / 4, bus = audio.music;
    if (i === 0) for (const [k, q] of A.slice(1).entries()) { audio.tone({ f: midi(q), type: 'sine', dur: d * 17, vol: .055, attack: d * 5, t, bus, verb: true }); audio.tone({ f: midi(q) * 1.003, type: 'triangle', dur: d * 16, vol: .02, attack: d * 6, t: t + k * .02, bus, verb: true }); }
    if (i === 0 || (i === 10 && lieu === 1)) audio.tone({ f: midi(A[0]), type: 'triangle', dur: d * (i ? 5 : 9), vol: .17, attack: .02, t, bus });
    const arp = [0, 2, 3, 1, 4, 3, 2, 3], q = i % 2 === 0 ? A[arp[(i / 2 + mes) % 8] % 5] : 0; if (q && !(lieu === 2 && i % 4)) audio.pluck(midi(q + (lieu === 1 ? 0 : 12)), { vol: .15 + (i % 8 ? 0 : .05), bright: lieu === 1 ? .5 : .28, t, bus });
    const m = AIR[(mes >> 1) % 4][i]; if (m !== undefined && mes % 4 > 0) { const f = midi(A[m] + 12); lieu === 0 ? (audio.tone({ f: f * 2, type: 'sine', dur: .9, vol: .07, t, bus, verb: true }), audio.tone({ f: f * 6, type: 'sine', dur: .12, vol: .018, t, bus })) : lieu === 1 ? audio.pluck(f, { vol: .24, bright: .62, t, bus }) : audio.tone({ f, type: 'triangle', dur: 1.5, vol: .075, attack: .06, t, bus, verb: true }); }
    if (lieu === 1 && i % 4 === 2) audio.noise({ dur: .05, vol: .035, type: 'highpass', f: 7000, t, bus }); if (lieu === 2 && i === 0) audio.noise({ dur: d * 15, vol: .05, type: 'lowpass', f: 320, to: 900, q: .3, attack: d * 7, t, bus });
  }, seq = new Sequencer(76, 4, pas);
  // le vent : un souffle filtré qui suit la vitesse
  const vent = () => { if (v || !audio.ctx) return; const c = audio.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), f2 = c.createBiquadFilter(), g2 = c.createGain(); s.buffer = audio.noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = .7; f.frequency.value = 400; f2.type = 'bandpass'; f2.Q.value = 5; f2.frequency.value = 900; g.gain.value = g2.gain.value = 0; s.connect(f).connect(g).connect(audio.sfx); s.connect(f2).connect(g2).connect(audio.sfx); s.start(); v = { s, f, g, f2, g2, c }; };
  const taire = () => { if (v) { v.g.gain.setTargetAtTime(0, v.c.currentTime, .15); v.g2.gain.setTargetAtTime(0, v.c.currentTime, .15); } };
  return {
    lance() { voulu = true; vent(); seq.start(); }, arrete() { voulu = false; seq.stop(); taire(); }, neuf() { v = null; seq.stop(); if (voulu) { vent(); seq.start(); } },
    regle(l, n) { lieu = l; nuit = n; seq.bpm = [76, 84, 66][l] - n * 6; },
    vent(vit, virage, montee) { if (!v || !audio.ctx || v.c !== audio.ctx) return; const t = v.c.currentTime, k = Math.max(0, Math.min(1, (vit - 6) / 15)); v.f.frequency.setTargetAtTime(280 + k * 900 + montee * 260, t, .12); v.g.gain.setTargetAtTime(.025 + k * k * .2 + montee * .09, t, .12); v.f2.frequency.setTargetAtTime(620 + k * 800, t, .2); v.g2.gain.setTargetAtTime(.012 * k + Math.abs(virage) * .05 * k, t, .12); },
    anneau(serie) { const A = ACC[lieu][mes % 4], r = A[1] % 12 + 60, n = serie - 1, f = midi(r + GAMME[n % 5] + 12 * Math.min(2, n / 5 | 0)); audio.pluck(f, { vol: .4, bright: .7 }); audio.tone({ f: f * 2, type: 'sine', dur: .7, vol: .1, verb: true }); audio.tone({ f: f * 3, type: 'sine', dur: .35, vol: .03, at: .04, verb: true }); audio.noise({ dur: .3, vol: .07, type: 'bandpass', f: 900, to: 3600, q: 1.2 }); },
    courant() { audio.noise({ dur: 1.1, vol: .2, type: 'bandpass', f: 300, to: 1500, q: 1.4, attack: .22 }); const A = ACC[lieu][mes % 4]; A.slice(1).forEach((q, i) => audio.tone({ f: midi(q + 12), type: 'sine', dur: .8, vol: .05, at: i * .07, attack: .05, verb: true })); },
    frotte(f) { audio.noise({ dur: .14, vol: .12 + f * .15, type: 'bandpass', f: 2200, to: 900, q: .8 }); }, choc() { for (let i = 0; i < 5; i++) audio.noise({ dur: .06, vol: .24 - i * .03, type: 'bandpass', f: 1500 + Math.random() * 2200, q: 1.2, at: i * .045 }); audio.tone({ f: 260, to: 110, type: 'sine', dur: .22, vol: .2 }); },
    plouf() { audio.noise({ dur: .55, vol: .3, type: 'lowpass', f: 1700, to: 260 }); audio.tone({ f: 220, to: 80, type: 'sine', dur: .3, vol: .24 }); }, rafale() { audio.noise({ dur: 1.2, vol: .22, type: 'bandpass', f: 350, to: 1900, q: 1.1, attack: .3 }); }, lieu(l) { const A = ACC[l][0]; A.forEach((q, i) => audio.pluck(midi(q + 12), { vol: .26, bright: .5, at: i * .09 })); },
  };
}
