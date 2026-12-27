// Musique et bruitages de « Gloups » : un petit orchestre de jardin qui accélère avec la chenille.
import { audio, midi, Sequencer } from './son.js';

const _ = null, AIR = [
  [76, _, 79, _, 81, 79, 76, _, 74, _, 76, _, 72, _, _, _, 77, _, 81, _, 84, _, 81, _, 83, _, 81, _, 79, _, _, _, 84, _, 83, 81, 79, _, 76, _, 77, _, 81, _, 79, _, 76, _, 74, _, 77, _, 76, _, 74, _, 72, _, _, 67, 72, _, _, _],
  [72, 76, 79, _, 84, _, 79, _, 81, _, 84, 81, 76, _, _, _, 81, _, 77, _, 72, 77, 81, _, 79, _, 74, _, 71, _, _, _, 76, _, 76, 77, 79, _, 81, _, 84, _, 81, 77, 81, _, _, _, 79, 77, 74, _, 71, _, 74, _, 72, _, 76, _, 72, _, _, _],
], ACC = [[48, 64, 67], [45, 60, 64], [41, 60, 65], [43, 59, 65], [45, 60, 64], [41, 60, 65], [43, 59, 65], [48, 64, 67]], GAM = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93];

// Trois timbres ronds, faits de sinus : ni corde pincée ni son carré, trop durs à la longue.
const marimba = (m, { vol = .2, dur = .5, ...o } = {}) => { const f = midi(m); audio.tone({ f, type: 'sine', dur, vol, attack: .008, verb: true, ...o }); audio.tone({ f: f * 4, type: 'sine', dur: dur * .16, vol: vol * .1, attack: .005, ...o }); };
const flute = (m, { vol = .15, dur = .4, ...o } = {}) => { const f = midi(m); audio.tone({ f, type: 'sine', dur, vol, attack: .045, verb: true, ...o }); audio.tone({ f: f * 2, type: 'sine', dur: dur * .8, vol: vol * .12, attack: .06, ...o }); };
const basse = (m, { vol = .3, dur = .5, ...o } = {}) => { const f = midi(m); audio.tone({ f, type: 'sine', dur, vol, attack: .02, ...o }); audio.tone({ f: f * 2, type: 'sine', dur: dur * .7, vol: vol * .4, attack: .02, ...o }); };

export function creerMusique(etat) { // etat() → { mode, pas, tour, joue }
  const pas = (n, t) => {
    const e = etat(); seq.bpm = e.mode === 'papillon' ? 132 : e.mode === 'chenille' ? Math.round(Math.min(168, 24 / e.pas)) : 100; if (!e.joue) return; const b = audio.music, i = n % 64, a = ACC[i >> 3], tr = [0, 2, -3, 5][e.tour % 4], air = AIR[(n >> 6) % 2], d = 60 / seq.bpm / 2;
    if (e.mode !== 'chenille') { // harpe du papillon
      const l = [a[0] + 12, a[1], a[2], a[1] + 12, a[2] + 12, a[1] + 12, a[2], a[1]]; marimba(l[i % 8] + tr, { vol: .2, dur: .7, t, bus: b }); if (i % 8 === 0) for (const m of a) audio.tone({ f: midi(m + 12 + tr), type: 'sine', dur: d * 8, vol: .07, t, bus: b, attack: .25, verb: true }); if (e.mode === 'papillon' && air[i]) flute(air[i] + tr, { vol: .16, dur: d * 2.4, t, bus: b }); return;
    }
    if (i % 4 === 0) basse((i % 8 ? a[0] - 5 : a[0]) + tr, { t, bus: b });
    if (i % 4 === 2) for (const m of a.slice(1)) marimba(m + tr, { vol: .11, dur: .3, t, bus: b });
    if (air[i]) flute(air[i] + tr, { vol: .22, dur: d * (air[(i + 1) % 64] ? 1.5 : 2.6), t, bus: b });
    audio.noise({ dur: .025, vol: i % 2 ? .022 : .01, type: 'bandpass', f: 4500, t, bus: b }); if (e.tour > 0 && i % 8 === 4) audio.noise({ dur: .06, vol: .06, type: 'bandpass', f: 1300, t, bus: b }); if (e.tour > 0 && i % 8 === 0) audio.tone({ f: 120, to: 50, type: 'sine', dur: .13, vol: .3, t, bus: b });
    if (e.tour > 1 && i % 2) audio.tone({ f: midi(a[1 + (i >> 1) % 2] + 24 + tr), type: 'sine', dur: .12, vol: .06, t, bus: b, verb: true });
  };
  const seq = new Sequencer(120, 2, pas); let n = 0; const T = (f, to, dur, vol, at = 0, type = 'sine') => audio.tone({ f, to, dur, vol, at, type });
  return {
    jouer: () => seq.start(), arreter: () => seq.stop(),
    gloups() { T(250, 560, .08, .26); T(470, 130, .15, .3, .08); audio.noise({ dur: .05, vol: .12, type: 'bandpass', f: 1800 }); marimba(GAM[n++ % 10], { vol: .2, at: .03 }); },
    etoile() { [79, 84, 88, 91, 96].forEach((m, i) => marimba(m, { vol: .14, at: i * .055 })); }, acide() { T(900, 1700, .1, .13, .08, 'triangle'); T(1600, 500, .28, .13, .18, 'triangle'); for (let i = 0; i < 4; i++) T(500 - i * 60, 900 - i * 80, .06, .16, .3 + i * .07); },
    dodo() { [79, 76, 72, 67].forEach((m, i) => audio.tone({ f: midi(m), type: 'sine', dur: .5, vol: .14, at: i * .13, verb: true })); }, bout() { T(320, 640, .07, .1); }, virage() { audio.noise({ dur: .025, vol: .045, type: 'bandpass', f: 1300 }); }, pousse() { T(120, 210, .22, .09, 0, 'triangle'); audio.noise({ dur: .16, vol: .06, type: 'lowpass', f: 700 }); }, bulle() { T(700, 1100, .12, .06); },
    cocon() { for (let i = 0; i < 12; i++) T(300 + i * 60, 420 + i * 70, .09, .1, i * .09, 'triangle'); for (let i = 0; i < 5; i++) audio.noise({ dur: .07, vol: .1, type: 'bandpass', f: 900 + i * 200, at: 1.4 + i * .22 }); }, papillon() { for (let i = 0; i < 12; i++) marimba(48 + [0, 4, 7][i % 3] + 12 * Math.floor(i / 3), { vol: .15, dur: .8, at: i * .06 }); }, nectar() { const m = GAM[n++ % 10] + 5; marimba(m, { vol: .17 }); }, naissance() { T(200, 900, .22, .2); T(600, 1200, .1, .14, .2); },
    fin(record) { (record ? [60, 64, 67, 72, 76, 79, 84] : [67, 72]).forEach((m, i) => marimba(m, { vol: .2, dur: .8, at: i * .1 })); },
    choc(c) { if (c === 'queue') { T(700, 1300, .16, .2, 0, 'triangle'); T(1300, 500, .3, .2, .16, 'triangle'); } else { audio.noise({ dur: .08, vol: .4, type: 'lowpass', f: 900 }); T(c === 'bord' ? 150 : 420, 60, .2, .5); } for (let i = 0; i < 7; i++) { const v = .22 * .82 ** i; T(170 + i * 25, 420 + i * 30, .09, v, .2 + i * .13, 'triangle'); T(420 + i * 30, 190, .1, v * .8, .29 + i * .13, 'triangle'); } [1500, 1700, 1450, 1650, 1500].forEach((f, i) => T(f, f * 1.12, .09, .04, .9 + i * .14)); },
  };
}
