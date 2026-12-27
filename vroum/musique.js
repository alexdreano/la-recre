// La musique et les moteurs de « Vroum », entièrement synthétisés.
import { audio, midi, Sequencer } from './son.js';
const _ = 0, A = [76, _, 79, 76, 72, _, 74, 76, 76, _, 81, 79, 76, _, 72, _, 77, _, 81, 77, 72, _, 74, 77, 79, _, 77, 74, 71, _, 74, _, 76, _, 79, 76, 84, _, 83, 81, 81, _, 84, 81, 76, _, 79, _, 77, 79, 81, 84, 83, _, 81, _, 79, _, 83, _, 86, _, 79, _], B = [81, _, _, 84, _, _, 81, _, 83, _, _, 79, _, _, 83, _, 79, _, _, 83, _, _, 79, _, 84, _, _, 81, _, 79, 76, _, 77, _, 81, _, 84, _, 86, _, 83, _, 86, _, 88, _, 86, _, 84, _, _, _, 79, _, 76, _, 74, _, 79, _, 83, _, _, _];
const AIR = [...A, ...A, ...B, ...A], a = [[48, 64, 67, 72], [45, 64, 69, 72], [41, 65, 69, 72], [43, 62, 67, 71]], b = [[41, 65, 69, 72], [43, 62, 67, 71], [40, 64, 67, 71], [45, 64, 69, 72], [41, 65, 69, 72], [43, 62, 67, 71], [48, 64, 67, 72], [43, 62, 67, 71]], GRILLE = [...a, ...a, ...a, ...a, ...b, ...a, ...a];

export function musique() {
  let seq = null, tempo = 148, haut = 0; const joue = (n, t) => { // n : doubles croches
    const m = audio.music, c = n >> 1, i = c % AIR.length, ac = GRILLE[i >> 3], t8 = n % 2 === 0, p = c % 8, note = AIR[i];
    if (t8) { if (note) { const f = midi(note + haut), l = AIR[(i + 1) % AIR.length] ? .17 : .3; audio.tone({ f, type: 'square', dur: l, vol: .085, t, bus: m, attack: .008 }); audio.tone({ f: f * 2, type: 'triangle', dur: l, vol: .07, t, bus: m, verb: true }); if (i >= 128 && i < 192) audio.tone({ f: midi(note + haut - 12), type: 'triangle', dur: l * 1.6, vol: .1, t, bus: m }); }
      if (p % 2) for (const h of ac.slice(1)) audio.pluck(midi(h + haut), { vol: .17, t, bus: m, bright: .75, verb: false, dur: .5 });
      const ba = [0, _, 0, 7, 0, _, 7, 12][p]; if (p === 0 || ba) audio.tone({ f: midi(ac[0] - 12 + haut + ba), type: 'triangle', dur: .2, vol: .36, t, bus: m, attack: .006 });
      if (p % 4 === 0) audio.tone({ f: 135, to: 46, type: 'sine', dur: .15, vol: .5, t, bus: m }); if (p % 4 === 2) { audio.noise({ dur: .12, vol: .2, type: 'bandpass', f: 1900, q: .6, t, bus: m }); audio.tone({ f: 210, to: 130, type: 'triangle', dur: .08, vol: .16, t, bus: m }); } }
    audio.noise({ dur: n % 4 === 2 ? .05 : .025, vol: n % 4 === 2 ? .075 : .035, type: 'highpass', f: 7500, t, bus: m }); if (i >= 60 && i % 64 >= 60) audio.noise({ dur: .05, vol: .12, type: 'bandpass', f: 1400 + (n % 8) * 150, t, bus: m });
  };
  /* moteur du joueur, crissement des pneus, vent */
  let mo = null; const moteur = () => { const c = audio.ctx; if (!c) return; const g = c.createGain(), f = c.createBiquadFilter(), o = ['sawtooth', 'square', 'triangle'].map((t, i) => { const o = c.createOscillator(), v = c.createGain(); o.type = t; v.gain.value = [.3, .16, .5][i]; o.connect(v).connect(f); o.start(); return o; }); f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; f.connect(g).connect(audio.sfx); const br = (type, fr, q) => { const n = c.createBufferSource(), l = c.createBiquadFilter(), v = c.createGain(); n.buffer = audio.noiseBuf; n.loop = true; l.type = type; l.frequency.value = fr; l.Q.value = q; v.gain.value = 0; n.connect(l).connect(v).connect(audio.sfx); n.start(); return { n, v, l }; }; mo = { c, g, f, o, pneu: br('bandpass', 1500, 5), vent: br('lowpass', 500, .5) }; };
  const couper = () => { if (!mo) return; try { mo.o.forEach(o => o.stop()); mo.pneu.n.stop(); mo.vent.n.stop(); } catch { } mo = null; };
  return {
    lancer(vite = false) { seq?.stop(); tempo = vite ? 168 : 148; haut = vite ? 2 : 0; seq = new Sequencer(tempo, 4, joue); seq.start(); }, arreter() { seq?.stop(); seq = null; }, get vite() { return haut > 0; },
    moteur(v, gaz, derive, herbe, turbo) { if (!audio.ctx) return; if (!mo || mo.c !== audio.ctx) { mo = null; moteur(); } const t = audio.now, r = Math.abs(v) / 26, e = r * 3.2, k = Math.min(2, Math.floor(e)), f = 62 + (e - k) * 46 + k * 24 + (turbo ? 34 : 0) + gaz * 8; mo.o[0].frequency.setTargetAtTime(f, t, .05); mo.o[1].frequency.setTargetAtTime(f * .5, t, .05); mo.o[2].frequency.setTargetAtTime(f * 1.5, t, .05); mo.f.frequency.setTargetAtTime(380 + r * 800 + gaz * 260, t, .06); mo.g.gain.setTargetAtTime(.055 + gaz * .03, t, .06); mo.pneu.v.gain.setTargetAtTime(derive ? .07 : 0, t, .05); mo.pneu.l.frequency.setTargetAtTime(1300 + r * 500, t, .1); mo.vent.v.gain.setTargetAtTime((herbe ? .2 : .03) * Math.min(1, r) + (turbo ? .13 : 0), t, .08); mo.vent.l.frequency.setTargetAtTime(turbo ? 1200 : herbe ? 420 : 600, t, .1); },
    silence() { if (!mo) return; const t = audio.now; for (const g of [mo.g, mo.pneu.v, mo.vent.v]) g.gain.setTargetAtTime(0, t, .04); }, neuf() { mo = null; }, couper,
  };
}
// bruitages : un nom d'événement, un son
export function bruit(e, v) {
  const T = (f, to, dur, vol, type = 'sine', at = 0) => audio.tone({ f, to, dur, vol, type, at }), N = (dur, vol, type, f, to, at = 0) => audio.noise({ dur, vol, type, f, to, at });
  switch (e) {
    case 'bond': T(260, 520, .1, .13); break; case 'sol': if (v > 3) { N(.12, Math.min(.3, v * .025), 'lowpass', 600); T(120, 55, .12, Math.min(.35, v * .03)); } break;
    case 'etage': T([520, 660, 880][v - 1], [780, 990, 1320][v - 1], .13, .12, 'triangle'); break; case 'elan': N(.4, .2, 'bandpass', 500, 2600); T(240, 720 + v * 160, .28, .13, 'sawtooth'); break; case 'accel': N(.5, .24, 'bandpass', 400, 3000); T(330, 990, .3, .13, 'square'); break;
    case 'piment': N(.9, .26, 'bandpass', 400, 3400); T(180, 900, .5, .16, 'sawtooth'); break; case 'mur': N(.12, Math.min(.35, .08 + v * .02), 'lowpass', 900); T(150, 70, .13, .25); break; case 'choc': T(210, 110, .1, Math.min(.25, .05 + v * .02), 'triangle'); N(.06, .1, 'bandpass', 900); break;
    case 'toupie': T(700, 180, .7, .16, 'triangle'); N(.6, .12, 'bandpass', 1700, 900); break; case 'bulle': N(.1, .25, 'highpass', 2500); T(900, 300, .16, .16); break; case 'protege': [660, 880, 1100].forEach((f, i) => T(f, f * 1.1, .16, .09, 'sine', i * .06)); break;
    case 'bulleprise': T(700, 1500, .09, .16); N(.05, .12, 'highpass', 4000); break; case 'objet': [784, 1046, 1318].forEach((f, i) => T(f, f, .12, .1, 'triangle', i * .06)); break; case 'tic': T(900 + Math.random() * 500, 0, .03, .05, 'square'); break; case 'lance': T(300, 700, .14, .16); N(.12, .1, 'bandpass', 900); break; case 'pose': T(420, 160, .16, .16); break; case 'glisse': N(.3, .16, 'lowpass', 900, 300); break;
    case 'plot': T(330, 200, .09, .18, 'triangle'); T(480, 300, .06, .08, 'square', .03); break; case 'figure': [784, 988, 1175].forEach((f, i) => T(f, f, .1, .09, 'triangle', i * .05)); break; case 'remis': T(300, 600, .2, .12); break; case 'rebond': T(190, 120, .07, .1); break;
    case 'feu': T(440, 440, .3, .2, 'square'); break; case 'partez': T(880, 880, .7, .22, 'square'); T(1320, 1320, .7, .1, 'triangle'); break; case 'tour': [659, 784, 988].forEach((f, i) => T(f, f, .15, .13, 'triangle', i * .09)); break;
  }
}
