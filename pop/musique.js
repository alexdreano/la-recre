// Une boîte à musique de salle de bains : marimba, basse ronde et gouttes. L'orchestre s'étoffe avec les niveaux.
import { audio, midi, Sequencer } from './son.js';
const ACC = [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [48, 55, 60, 64], [40, 47, 52, 55], [41, 48, 53, 57], [43, 50, 55, 62]];
const AIR = [76, 0, 79, 0, 0, 76, 74, 0, 72, 0, 0, 74, 76, 0, 0, 0, 69, 0, 72, 0, 0, 74, 72, 0, 74, 0, 0, 71, 67, 0, 0, 0, 76, 0, 79, 0, 0, 84, 83, 0, 79, 0, 0, 76, 71, 0, 0, 0, 69, 0, 72, 0, 77, 0, 76, 0, 74, 0, 71, 0, 74, 0, 0, 0];
export const GAMME = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];
export const note = i => midi(GAMME[Math.min(i, GAMME.length - 1)]);

export function creerMusique() {
  let seq = null, danger = 0, niveau = 1;
  const pas = (n, t) => {
    const p = n % 64, a = ACC[p >> 3], q = p % 8, b = audio.music, tour = (n / 64 | 0) % 3;
    if (q === 0 || q === 5) audio.tone({ f: midi(a[0] - 12), type: 'triangle', dur: q ? .22 : .4, vol: .3, t, bus: b });
    if (q % 2 === 0) audio.pluck(midi(a[[1, 2, 3, 2][q >> 1]]), { vol: .17, bright: .3, t, bus: b, dur: .9 });
    const m = AIR[p]; if (m && tour < 2) { audio.pluck(midi(m), { vol: .3, bright: .45, t, bus: b }); if (niveau > 2) audio.tone({ f: midi(m + 12), type: 'sine', dur: .3, vol: .05, t, bus: b, verb: true }); }
    if (tour === 2 && q % 4 === 2) audio.tone({ f: midi(a[(n >> 2) % 4] + 24), type: 'sine', dur: .5, vol: .09, t, bus: b, verb: true });
    if (niveau > 1) { if (q % 4 === 2) audio.noise({ dur: .035, vol: .07, f: 6500, t, bus: b }); if (q === 0) audio.tone({ f: 120, to: 48, type: 'sine', dur: .15, vol: .34, t, bus: b }); }
    if (niveau > 3 && q % 2) audio.noise({ dur: .02, vol: .035, f: 8000, t, bus: b });
    if (danger > .35 && q % 4 === 0) audio.tone({ f: q ? 82 : 98, to: 60, type: 'sine', dur: .2, vol: .5 * danger, t, bus: b });
  };
  const blop = (f, v = .2, at = 0) => audio.tone({ f: f * .5, to: f * 1.5, type: 'sine', dur: .075, vol: v, at });
  return {
    jouer() { if (!seq && audio.ctx) { seq = new Sequencer(53, 4, pas); seq.start(); } }, taire() { seq?.stop(); seq = null; },
    regler(d, n) { danger = d; niveau = n; if (seq) seq.bpm = (53 + Math.min(6, n) * 1.5) * (1 + d * .12); },
    tir() { audio.tone({ f: 260, to: 820, type: 'sine', dur: .11, vol: .2 }); audio.noise({ dur: .09, vol: .07, type: 'bandpass', f: 900, to: 2400 }); },
    rebond() { audio.tone({ f: 620, type: 'triangle', dur: .3, vol: .12, verb: true }); audio.tone({ f: 1660, type: 'sine', dur: .4, vol: .05, verb: true }); },
    pose() { audio.tone({ f: 330, to: 210, type: 'sine', dur: .09, vol: .22 }); }, echange() { blop(520, .16); blop(700, .14, .07); },
    pop(i) { const f = note(i); blop(f * 1.5, .22); audio.noise({ dur: .03, vol: .13, f: 3200 }); audio.pluck(f, { vol: .34, bright: .65 }); audio.tone({ f: f * 2, type: 'sine', dur: .35, vol: .06, verb: true }); },
    plouf(i) { const f = note(i); audio.pluck(f, { vol: .3, bright: .5 }); audio.tone({ f: f * .5, to: f * 1.2, type: 'sine', dur: .1, vol: .14 }); audio.noise({ dur: .14, vol: .06, type: 'lowpass', f: 1400, to: 400, verb: true }); },
    bombe() { audio.tone({ f: 170, to: 38, type: 'sine', dur: .5, vol: .6 }); audio.noise({ dur: .4, vol: .3, type: 'lowpass', f: 2200, to: 180, verb: true }); },
    cadeau() { [72, 76, 79, 84].forEach((n, i) => audio.tone({ f: midi(n), type: 'triangle', dur: .25, vol: .11, at: i * .06, verb: true })); },
    coin() { for (const at of [0, .13]) audio.tone({ f: 480, to: 330, type: 'sawtooth', dur: .09, vol: .07, at }); },
    alerte() { audio.tone({ f: 740, dur: .1, vol: .08, type: 'triangle' }); audio.tone({ f: 740, dur: .1, vol: .08, at: .15, type: 'triangle' }); },
    niveau() { audio.badge(); }, fin() { [67, 64, 60, 55].forEach((n, i) => audio.pluck(midi(n), { vol: .4, at: .15 + i * .2, bright: .4 })); },
  };
}
