// « Petit Tofu » : un air par moment du jour (musique/*.m4a, écrits et joués par orchestre.js), en boucle et en fondu ; bruitages de bois et de marimba.
import { audio, midi } from './son.js';
const DUREES = { matin: 32 * 4 * 60 / 112, couchant: 32 * 4 * 60 / 100, nuit: 48 * 3 * 60 / 126 }, MARGE = .25; // la boucle commence un quart de seconde après le début du fichier
const NIVEAU = { play: .92, intro: .72, end: .66, pause: .2, dying: .4 }, FORCE = { matin: 1.12, couchant: 1, nuit: .94 }, TON = { matin: 0, couchant: 2, nuit: -3 }; // les bruitages suivent le ton du morceau
let ton = 0;
export function creerMusique() {
  const prets = new Map(), encours = new Set(); let id = 'matin', src = null, fini = false, rate = -1e9;
  const preparer = i => { if (prets.has(i) || encours.has(i)) return; encours.add(i); fetch(new URL(`musique/${i}.m4a`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, non) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(a, ok, non))).then(b => { if (!fini) prets.set(i, b); for (const k of prets.keys()) if (prets.size > 2 && k !== id && k !== i) prets.delete(k); }).catch(() => { rate = performance.now(); }).finally(() => { encours.delete(i); if (i !== id && !fini) preparer(id); }); };
  const couper = d => { if (!src) return; const { g, s, c } = src; src = null; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, d / 4); s.stop(c.currentTime + d * 1.5); } catch { } };
  const lancer = d => { const b = prets.get(id), c = audio.ctx, s = c.createBufferSource(), g = c.createGain(); couper(d); s.buffer = b; s.loop = true; s.loopStart = MARGE; s.loopEnd = MARGE + DUREES[id]; g.gain.value = 0; s.connect(g).connect(audio.music); s.start(0, MARGE * 2); src = { s, g, c, id, d, but: -1 }; };
  const suite = { matin: 'couchant', couchant: 'nuit', nuit: 'matin' };
  return {
    air(i) { id = i; ton = TON[i]; if (!encours.size) preparer(i); },
    vivre(st) { // à chaque image : le bon morceau, au bon volume ; le suivant se prépare pendant la partie
      const c = audio.ctx; if (fini || !c || c.state !== 'running') return; if (src && src.c !== c) src = null; if (!prets.has(id)) { if (src && src.id !== id) couper(1.8); if (!encours.size && performance.now() - rate > 5000) preparer(id); return; }
      if (st === 'play' && !encours.size && !prets.has(suite[id]) && performance.now() - rate > 5000) preparer(suite[id]);
      if (!src || src.id !== id) lancer(src ? 2.2 : 1.1); const but = (NIVEAU[st] ?? .7) * FORCE[id]; if (but !== src.but) { src.g.gain.setTargetAtTime(but, c.currentTime, src.but < 0 ? src.d / 3 : .35); src.but = but; }
    },
    arreter() { fini = true; couper(.4); prets.clear(); },
  };
}

/* ── Une note douce : glisse (`to`), arrondie au-dessus de `lp` hertz ── */
function T({ f, to, type = 'sine', dur = .1, vol = .2, at = 0, attack = .006, verb = false, lp = 1600 }) {
  const c = audio.ctx; if (!c) return; const s = c.currentTime + at, o = c.createOscillator(), g = c.createGain(), q = c.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + dur); q.type = 'lowpass'; q.Q.value = .4; q.frequency.value = lp;
  g.gain.setValueAtTime(.0001, s); g.gain.linearRampToValueAtTime(vol, s + attack); g.gain.exponentialRampToValueAtTime(.0001, s + dur); o.connect(q).connect(g).connect(audio.sfx); if (verb) { const e = c.createGain(); e.gain.value = .6; g.connect(e).connect(audio.verb); } o.start(s); o.stop(s + dur + .02);
}
const N = o => audio.noise(o);
const marimba = (n, vol = .2, at = 0) => { const f = midi(n + ton); T({ f, dur: .5, vol, at, attack: .004, verb: true }); T({ f: f * 3.93, dur: .06, vol: vol * .12, at, attack: .003, lp: 2200 }); };
const cloche = (n, vol = .1, at = 0, dur = 1.1) => { const f = midi(n + ton); T({ f, dur, vol, at, attack: .01, verb: true, lp: 2600 }); T({ f: f * 2, dur: dur * .5, vol: vol * .16, at, attack: .01, lp: 2600 }); };
const bois = (f, vol, at = 0) => T({ f, to: f * .55, type: 'triangle', dur: .08, vol, at, attack: .003, lp: 1000 });
const GAMME = [65, 67, 69, 72, 74, 77, 79, 81, 84]; let pas = 0;
export const bruit = {
  debut() { [65, 69, 72, 77].forEach((n, i) => marimba(n, .2, i * .09)); },
  leve(d, gros) { T({ f: gros ? 95 : 140, to: gros ? 230 : 290, type: 'triangle', dur: d, vol: gros ? .13 : .07, attack: d * .7, lp: 520 }); N({ dur: d, vol: gros ? .05 : .025, type: 'lowpass', f: 260, to: 700, attack: d * .7 }); },
  toc(gros) { T({ f: gros ? 130 : 170, to: gros ? 55 : 78, dur: gros ? .34 : .22, vol: gros ? .6 : .42, attack: .004 }); bois(gros ? 300 : 390, gros ? .3 : .24); N({ dur: .05, vol: .11, type: 'bandpass', f: 900 }); marimba(GAMME[(pas++ * 2) % 5] - 12, .13, .01); }, // chaque coup ajoute sa note de bois à l'air
  file(d) { N({ dur: d, vol: .06, type: 'bandpass', f: 320, to: 1100, q: .9, at: .02, attack: d * .7 }); },
  coupe() { T({ f: 300, to: 120, dur: .24, vol: .34, attack: .006 }); T({ f: 190, to: 330, dur: .16, vol: .2, at: .13, attack: .02 }); N({ dur: .14, vol: .2, type: 'lowpass', f: 900, to: 260, attack: .006 }); T({ f: midi(53 + ton), to: midi(48 + ton), type: 'triangle', dur: .42, vol: .2, at: .1, attack: .02, lp: 700 }); },
  pouf() { T({ f: 180, to: 90, dur: .14, vol: .2 }); N({ dur: .1, vol: .07, type: 'lowpass', f: 500 }); T({ f: 420, to: 560, dur: .1, vol: .07, at: .32, attack: .02 }); },
  poil(n) { const k = Math.min(n - 1, 5); marimba(GAMME[k + 1], .22); marimba(GAMME[k + 3], .17, .08); cloche(GAMME[Math.min(8, k + 3)], .05, .08, .8); },
  palier(n) { [65, 69, 72, 77, 81].slice(0, 3 + (n > 2) + (n > 4)).forEach((q, i) => { marimba(q, .19, i * .1); cloche(q, .06, i * .1, 1.3); }); },
  deux() { [72, 69, 65].forEach((n, i) => T({ f: midi(n + ton), to: midi(n + ton - .8), type: 'triangle', dur: .3, vol: .19, at: i * .16, attack: .02, lp: 900, verb: true })); for (const [at, f] of [[.95, 240], [1.2, 310]]) { T({ f, to: f * 1.9, dur: .17, vol: .17, at, attack: .015 }); marimba(f < 300 ? 77 : 81, .16, at + .05); } },
  fin() { [77, 72, 69, 65].forEach((n, i) => marimba(n, .16, i * .13)); }, record() { [65, 69, 72, 77, 72, 77, 81, 84].forEach((n, i) => { marimba(n, .19, i * .12); cloche(n, .06, i * .12); }); },
};
