// Musique calme, une par ciel : nappes, notes rondes et petits bruits de la nature. Ni batterie, ni corde pincée (audio.pluck).
// Tous les airs vivent sur les notes de do majeur, pour que les éclatements (gamme de cinq notes) sonnent toujours juste.
import { audio, midi, Sequencer } from './son.js';
export const GAMME = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];
export const note = i => midi(GAMME[Math.min(i, GAMME.length - 1)]);
const _ = 0, hasard = (a, b) => a + Math.random() * (b - a);

// bpm : tempo ; acc : un accord par mesure (basse d'abord) ; air : huit croches par mesure ; voix : l'instrument qui chante ; nature : le fond
const THEMES = [
  { bpm: 72, voix: 'kalimba', nature: 'oiseaux', acc: [[48, 55, 64, 71], [45, 55, 60, 64], [41, 53, 60, 64], [43, 55, 59, 62]], // matin
    air: [76, _, _, 79, _, _, 74, _, 72, _, _, _, 76, _, _, _, 69, _, _, 72, _, _, 76, _, 74, _, _, _, _, _, _, _, 76, _, _, 79, _, _, 84, _, 79, _, _, _, 76, _, _, _, 72, _, _, 69, _, _, 72, _, 74, _, _, _, 67, _, _, _] },
  { bpm: 66, voix: 'perle', nature: 'brise', acc: [[41, 53, 57, 64], [48, 55, 60, 64], [45, 52, 60, 67], [43, 55, 60, 62]], // après-midi doré
    air: [_, _, 72, _, 76, _, _, _, 79, _, _, _, 76, _, 74, _, 72, _, _, _, 69, _, 72, _, 74, _, _, _, _, _, _, _, _, _, 72, _, 76, _, _, _, 84, _, _, _, 79, _, 76, _, 74, _, _, _, 72, _, 69, _, 67, _, _, _, _, _, _, _] },
  { bpm: 60, voix: 'flute', nature: 'vagues', acc: [[45, 52, 60, 64], [41, 53, 60, 69], [48, 55, 64, 67], [43, 55, 62, 67]], // couchant
    air: [69, _, _, _, _, _, 72, _, 76, _, _, _, _, _, _, _, 74, _, _, _, 72, _, _, _, 67, _, _, _, _, _, _, _, 69, _, _, _, _, _, 72, _, 79, _, _, _, 76, _, _, _, 74, _, _, _, _, _, 72, _, 74, _, _, _, _, _, _, _] },
  { bpm: 56, voix: 'boite', nature: 'grillons', acc: [[48, 55, 64, 67], [40, 52, 59, 67], [41, 53, 57, 60], [48, 55, 60, 64]], // nuit
    air: [79, _, 76, _, 72, _, _, _, 74, _, 71, _, 67, _, _, _, 69, _, 72, _, 76, _, _, _, 72, _, _, _, _, _, _, _, 79, _, 76, _, 84, _, _, _, 83, _, 79, _, 74, _, _, _, 76, _, 72, _, 69, _, _, _, 72, _, _, _, _, _, _, _] },
  { bpm: 52, voix: 'verre', nature: 'scintille', acc: [[38, 50, 57, 64], [45, 52, 59, 64], [41, 53, 60, 67], [48, 55, 62, 67]], // aurore
    air: [81, _, _, _, _, _, 76, _, _, _, _, _, 74, _, _, _, 72, _, _, _, _, _, _, _, 79, _, _, _, _, _, _, _, 74, _, _, _, _, _, 81, _, _, _, _, _, 76, _, _, _, 84, _, _, _, _, _, 79, _, 74, _, _, _, _, _, _, _] }];

export function creerMusique() {
  let seq = null, sortie = null, danger = 0, niveau = 1, th = 0, n0 = 0;
  const son = (f, type, dur, vol, t, attack = .01, to) => audio.tone({ f, to, type, dur, vol, t, attack, bus: sortie.bus });
  // une nappe : elle monte et redescend lentement, deux voix à peine désaccordées
  const nappe = (f, t, dur, vol) => { const c = audio.ctx, g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .4); g.gain.linearRampToValueAtTime(vol * .7, t + dur * .75); g.gain.linearRampToValueAtTime(0, t + dur * 1.35); g.connect(sortie.bus); for (const d of [-4, 4]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = d; o.connect(g); o.start(t); o.stop(t + dur * 1.4); } };
  const VOIX = {
    kalimba(f, t) { son(f, 'sine', 1.5, .16, t, .014); son(f * 2, 'sine', .5, .014, t, .016); },
    perle(f, t) { son(f, 'sine', 1.9, .14, t, .022); son(f * 2, 'sine', .8, .016, t, .03); son(f / 2, 'sine', 1.5, .035, t, .04); },
    flute(f, t) { son(f, 'sine', 2, .13, t, .14); son(f * 2, 'sine', 1.3, .018, t, .2); son(f * 1.003, 'triangle', 1.8, .025, t, .18); },
    boite(f, t) { son(f * 2, 'sine', 1.8, .055, t, .012); son(f, 'sine', 1.6, .08, t, .016); },
    verre(f, t) { son(f, 'sine', 3.2, .1, t, .05); son(f * 2.004, 'sine', 2.4, .03, t, .08); son(f, 'sine', 2.2, .03, t + .55, .05); } };
  const NATURE = { // quelques touches discrètes, jamais au même moment
    oiseaux(t) { if (Math.random() < .4) { const f = hasard(2100, 2900), k = 2 + (Math.random() * 3 | 0); for (let i = 0; i < k; i++) son(f * (1 + i * .04), 'sine', .09, .011, t + i * .13, .02, f * 1.18); } },
    brise(t) { audio.noise({ dur: 3.6, vol: .022, type: 'bandpass', f: 500, to: 900, q: .7, t, attack: 1.6, bus: sortie.bus }); },
    vagues(t) { audio.noise({ dur: 4, vol: .05, type: 'lowpass', f: 420, to: 240, q: .4, t, attack: 1.7, bus: sortie.bus }); },
    grillons(t) { if (Math.random() < .6) for (let i = 0; i < 6; i++) son(3900, 'sine', .05, .005, t + i * .085, .015); },
    scintille(t) { for (let i = 0; i < 3; i++) if (Math.random() < .5) son(note(10 + (Math.random() * 6 | 0)), 'sine', 1.3, .013, t + hasard(0, 3), .02); } };

  function pas(n, t) {
    if ((n - n0) % 8 === 0 && th !== (niveau - 1) % THEMES.length) { th = (niveau - 1) % THEMES.length; n0 = n; } // le thème change au début d'une mesure
    const T = THEMES[th], i = n - n0, p = i % 64, q = p % 8, a = T.acc[(p >> 3) % 4], tour = (i / 64 | 0) % 3, mesure = 240 / T.bpm; if (seq) seq.bpm = T.bpm;
    if (q === 0) { for (const m of a.slice(1)) nappe(midi(m), t, mesure, .026); son(midi(a[0]), 'sine', mesure * .85, .2, t, .06); NATURE[T.nature](t + hasard(.2, mesure * .5)); }
    if (q === 3 || q === 6) son(midi(a[q === 3 ? 2 : 3]), 'sine', 1, .05, t, .012); // l'accord s'égrène, tout bas
    if (T.air[p] && tour < 2) VOIX[T.voix](midi(T.air[p]), t + Math.random() * .012);
    if (danger > .35 && q % 4 === 0) { son(70, 'sine', .22, .2 * danger, t, .015, 52); son(66, 'sine', .2, .13 * danger, t + .2, .015, 50); } // un cœur qui bat, sans affoler
  }
  const goutte = (f, v = .12, at = 0) => audio.tone({ f: f * .6, to: f * 1.3, type: 'sine', dur: .09, vol: v, at, attack: .008 });
  const carillon = (l, ecart, vol) => l.forEach((n, i) => { audio.tone({ f: midi(n), type: 'sine', dur: .9, vol, at: i * ecart, attack: .008, verb: true }); audio.tone({ f: midi(n + 12), type: 'sine', dur: .5, vol: vol * .22, at: i * ecart, attack: .008, verb: true }); });
  // la sortie de la musique : un filtre doux, un peu de salle, et un fondu quand elle s'arrête
  const ouvrir = () => { const c = audio.ctx, bus = c.createGain(), f = c.createBiquadFilter(), s = c.createGain(); f.type = 'lowpass'; f.frequency.value = 3200; f.Q.value = .3; bus.connect(f).connect(audio.music); f.connect(s).connect(audio.salle); s.gain.value = .22; bus.gain.setValueAtTime(0, c.currentTime); bus.gain.linearRampToValueAtTime(1, c.currentTime + 1.2); sortie = { bus, c, bouts: [f, s] }; };
  return {
    pas, ouvrir, jouer() { if (seq || !audio.ctx) return; ouvrir(); th = (niveau - 1) % THEMES.length; n0 = 0; seq = new Sequencer(THEMES[th].bpm, 2, pas); seq.start(); },
    taire() { seq?.stop(); seq = null; if (!sortie) return; const o = sortie; sortie = null; if (o.c.state === 'closed') return; const g = o.bus.gain, t = o.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, .12); setTimeout(() => { o.bus.disconnect(); o.bouts.forEach(b => b.disconnect()); }, 900); },
    regler(d, n) { danger = d; niveau = n; },
    tir() { audio.tone({ f: 300, to: 620, type: 'sine', dur: .13, vol: .19, attack: .012 }); audio.noise({ dur: .12, vol: .025, type: 'bandpass', f: 700, to: 1500, attack: .02 }); },
    rebond() { audio.tone({ f: 523, type: 'sine', dur: .5, vol: .13, attack: .006, verb: true }); audio.tone({ f: 1318, type: 'sine', dur: .35, vol: .018, attack: .006, verb: true }); },
    pose() { audio.tone({ f: 300, to: 220, type: 'sine', dur: .11, vol: .24, attack: .008 }); }, echange() { goutte(440, .09); goutte(587, .08, .08); },
    pop(i) { const f = note(i); goutte(f * 1.4, .12); audio.noise({ dur: .035, vol: .03, type: 'bandpass', f: 2200 }); audio.tone({ f, type: 'sine', dur: .75, vol: .15, attack: .005, verb: true }); audio.tone({ f: f * 2, type: 'sine', dur: .4, vol: .035, attack: .005, verb: true }); },
    plouf(i) { const f = note(i); audio.tone({ f, type: 'sine', dur: .7, vol: .11, attack: .008, verb: true }); goutte(f * .8, .08); audio.noise({ dur: .22, vol: .03, type: 'lowpass', f: 900, to: 300, attack: .02, verb: true }); },
    bombe() { audio.tone({ f: 130, to: 42, type: 'sine', dur: .6, vol: .38, attack: .01 }); audio.noise({ dur: .5, vol: .12, type: 'lowpass', f: 1100, to: 150, attack: .012, verb: true }); },
    cadeau() { carillon([72, 76, 79, 84], .08, .07); }, coin() { for (const at of [0, .15]) audio.tone({ f: 420, to: 320, type: 'triangle', dur: .1, vol: .07, at, attack: .012 }); },
    alerte() { carillon([76, 72], .16, .08); }, niveau() { carillon([67, 72, 76, 79], .13, .08); }, fin() { carillon([67, 64, 62, 60], .28, .1); }, bravo() { carillon([60, 64, 67, 72, 76], .12, .09); },
  };
}
