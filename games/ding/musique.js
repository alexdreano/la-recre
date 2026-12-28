// La musique (deux valses de musique/*.m4a, écrites et jouées par orchestre.js) et les bruits du flipper :
// marimba, bois et cloches douces, toujours dans le ton de la valse (ré majeur). Rien d'aigu ni de dur.
import { audio, midi } from './son.js';
const DUREES = { valse: 64 * 3 * 60 / 112, fete: 48 * 3 * 60 / 156 }, MARGE = .25, FORCE = { valse: .8, fete: .85 }; // la boucle commence un quart de seconde après le début du fichier

export function musique() {
  const prets = new Map(); let id = 'valse', voulu = false, src = null, pos = { valse: 0, fete: 0 }, fini = false;
  const charger = i => prets.has(i) ? null : (prets.set(i, null), fetch(new URL(`musique/${i}.m4a`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, non) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(a, ok, non))).then(b => { if (fini) return; prets.set(i, b); jouer(); }).catch(() => { prets.delete(i); }));
  const couper = d => { if (!src) return; const { g, s, c, i, t0 } = src; src = null; pos[i] = (c.currentTime - t0) % DUREES[i]; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, d / 4); s.stop(c.currentTime + d * 1.5); } catch { } };
  function jouer() { const c = audio.ctx, b = prets.get(id); if (!voulu || !c || !b) return; if (src && src.c !== c) src = null; if (src?.i === id) return; const d = src ? .9 : .35; couper(d); const s = c.createBufferSource(), g = c.createGain(), L = DUREES[id], p = id === 'fete' ? 0 : pos[id]; s.buffer = b; s.loop = true; s.loopStart = MARGE; s.loopEnd = MARGE + L; g.gain.value = 0; g.gain.setTargetAtTime(FORCE[id], c.currentTime, d / 3); s.connect(g).connect(audio.music); s.start(0, MARGE + (p + .5 - MARGE) % L); src = { s, g, c, i: id, t0: c.currentTime - p }; }
  charger('valse')?.then(() => charger('fete'));
  return { start() { voulu = true; charger(id); jouer(); }, stop() { voulu = false; couper(.4); }, regle(niveau, fete) { const n = fete ? 'fete' : 'valse'; if (n === id) return; if (n === 'valse') pos.valse = 0; id = n; charger(id); jouer(); }, neuve() { pos.valse = 0; }, fin() { fini = true; voulu = false; couper(.4); prets.clear(); } };
}

/* ── Une note douce : glisse (`to`), arrondie au-dessus de `lp` hertz ── */
function T({ f, to, type = 'sine', dur = .1, vol = .2, at = 0, attack = .006, verb = false, lp = 1600 }) {
  const c = audio.ctx; if (!c) return; const s = c.currentTime + at, o = c.createOscillator(), g = c.createGain(), q = c.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + dur); q.type = 'lowpass'; q.Q.value = .4; q.frequency.value = lp;
  g.gain.setValueAtTime(.0001, s); g.gain.linearRampToValueAtTime(vol, s + attack); g.gain.exponentialRampToValueAtTime(.0001, s + dur); o.connect(q).connect(g).connect(audio.sfx); if (verb) { const e = c.createGain(); e.gain.value = .6; g.connect(e).connect(audio.verb); } o.start(s); o.stop(s + dur + .02);
}
const N = o => audio.noise(o), hz = (a, b) => a + Math.random() * (b - a);
const marimba = (n, vol = .2, at = 0) => { const f = midi(n); T({ f, dur: .5, vol, at, attack: .004, verb: true }); T({ f: f * 3.93, dur: .06, vol: vol * .14, at, attack: .003, lp: 2400 }); };
const cloche = (n, vol = .12, at = 0, dur = 1.1) => { const f = midi(n); T({ f, dur, vol, at, attack: .008, verb: true, lp: 3000 }); T({ f: f * 2, dur: dur * .5, vol: vol * .18, at, attack: .008, lp: 3000 }); };
const bois = (f, vol, at = 0) => { T({ f, to: f * .55, type: 'triangle', dur: .07, vol, at, attack: .003, lp: 1100 }); };
const GAMME = [62, 64, 66, 69, 71, 74, 76, 78, 81]; let tour = 0;
export const bruit = {
  batteur() { bois(230, .3); N({ dur: .03, vol: .07, type: 'bandpass', f: 900 }); }, lache() { bois(170, .1); }, frappe(v) { bois(320, Math.min(.2, v * .008)); },
  mur(v) { bois(380, Math.min(.12, v * .005)); }, borne() { marimba(74 + [0, 2, 4][tour++ % 3], .07); },
  bumper(i) { marimba(GAMME[(tour++ * 2 + i) % 9], .3); T({ f: 150, to: 62, dur: .14, vol: .34 }); }, // chaque choc ajoute sa note à la valse
  fronde() { T({ f: 210, to: 430, type: 'triangle', dur: .12, vol: .22, lp: 900 }); marimba(66, .1); },
  canards(i) { for (const at of [0, .15]) { T({ f: 330 + i * 24, to: 235 + i * 18, type: 'sawtooth', dur: .12, vol: .17, at, attack: .014, lp: 950 }); N({ dur: .08, vol: .03, type: 'bandpass', f: 700, q: 4, at }); } N({ dur: .3, vol: .1, type: 'lowpass', f: 900, to: 260, at: .2, attack: .03 }); },
  boites() { for (let i = 0; i < 6; i++) { const at = i * .055 + hz(0, .025), f = hz(420, 900); T({ f, dur: .13, vol: .12, at, lp: 1700, verb: true }); bois(f * .6, .1, at); } N({ dur: .16, vol: .06, type: 'bandpass', f: 1000, to: 600, at: .02 }); },
  lettre(i) { cloche([74, 78, 81, 86][i], .13); marimba([62, 66, 69, 74][i], .14, .02); },
  tend(k) { bois(130 + k * 130, .12); }, lance(f) { N({ dur: .4, vol: .14, type: 'bandpass', f: 350, to: 1300, attack: .03 }); T({ f: 130, to: 380 + f * 200, type: 'triangle', dur: .24, vol: .24, lp: 900 }); },
  rampe() { for (let i = 0; i < 10; i++) bois(240 + i * 16, .13, i * .075); N({ dur: 2.4, vol: .1, type: 'bandpass', f: 380, to: 1300, q: 1.1, at: .6, attack: .7 }); [62, 66, 69, 74, 78, 81].forEach((n, i) => marimba(n, .13, .8 + i * .11)); [78, 74, 69, 66].forEach((n, i) => marimba(n, .1, 1.7 + i * .13)); },
  roue() { [62, 66, 69, 74, 78, 81, 86].forEach((n, i) => cloche(n, .1, i * .16)); },
  trampo() { T({ f: 150, to: 480, dur: .26, vol: .34 }); T({ f: 300, to: 720, type: 'triangle', dur: .2, vol: .08, at: .05, lp: 1100 }); },
  fini() { [62, 66, 69, 74, 78].forEach((n, i) => { marimba(n, .2, i * .09); cloche(n + 12, .06, i * .09); }); }, pret() { [69, 74, 78, 74, 78, 81].forEach((n, i) => { marimba(n, .17, i * .13); cloche(n, .07, i * .13); }); },
  fete() { [50, 57, 62, 66, 69, 74, 78, 81, 86].forEach((n, i) => { marimba(n, .2, i * .08); if (i > 3) cloche(n, .1, i * .08, 1.6); }); T({ f: 98, to: 55, dur: .8, vol: .4, verb: true }); },
  gros() { [74, 78, 81, 86].forEach((n, i) => cloche(n, .13, i * .09, 1.4)); marimba(62, .22); }, record() { [62, 66, 69, 74, 69, 74, 78, 81, 86].forEach((n, i) => { marimba(n, .2, i * .13); cloche(n, .07, i * .13); }); }, fin() { [69, 66, 64, 62].forEach((n, i) => marimba(n, .2, i * .2)); },
  fusee() { T({ f: 90, to: 42, dur: .45, vol: .22, verb: true }); N({ dur: .9, vol: .06, type: 'bandpass', f: 1300, to: 420, attack: .02, verb: true }); },
  sauve() { [66, 69, 74].forEach((n, i) => marimba(n, .2, i * .1)); }, perdue() { [69, 66, 62, 57].forEach((n, i) => T({ f: midi(n), to: midi(n - .7), type: 'triangle', dur: .36, vol: .2, at: i * .2, attack: .02, lp: 900, verb: true })); },
  billes() { T({ f: 880, dur: .09, vol: .12, attack: .003, verb: true }); T({ f: 1320, dur: .05, vol: .04, attack: .003 }); },
};
