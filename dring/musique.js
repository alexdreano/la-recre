// La musique (musique/*.m4a, écrite et jouée par orchestre.js) et les bruits de l'épicerie : clochette, marimba, bois, papier, pièces.
// Chaque boutique a son air en deux bandes jouées ensemble : la petite formation, puis l'orchestre qui la rejoint quand la boutique grandit.
import { audio, midi } from './son.js';
export const DUREES = { village: 64 * 3 * 60 / 126, port: 48 * 4 * 60 / 96, montagne: 48 * 4 * 60 / 126, marche: 48 * 4 * 60 / 88 }, MARGE = .25, FORCE = .74; // la boucle commence un quart de seconde après le début du fichier
const TON = { village: 67, port: 65, montagne: 57, marche: 64 }; let ton = 67; // les bruits suivent le ton du morceau

export function creerMusique() {
  const prets = new Map(); let id = 'village', voulu = false, src = null, plein = 0, fete = 0;
  const lire1 = i => fetch(new URL(`musique/${i}.m4a`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, non) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(a, ok, non)));
  const charger = i => prets.has(i) ? null : (prets.set(i, null), Promise.all([lire1(i), lire1(i + '-plein')]).then(b => { prets.set(i, b); jouer(); }).catch(() => { prets.delete(i); }));
  const couper = d => { if (!src) return; const { g, s, c } = src; src = null; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, d / 4); s.forEach(q => q.stop(c.currentTime + d * 1.5)); } catch { /* moteur remplacé */ } }, pos = {};
  const noter = () => { if (src) pos[src.i] = (src.c.currentTime - src.t0) % DUREES[src.i]; };
  function jouer() { const c = audio.ctx, b = prets.get(id); if (!voulu || !c || !b) return; if (src && src.c !== c) src = null; if (src?.i === id) return; noter(); couper(1.5); const L = DUREES[id], g = c.createGain(), h = c.createGain(), t = c.currentTime + .06, p = pos[id] || 0, s = b.map(q => { const o = c.createBufferSource(); o.buffer = q; o.loop = true; o.loopStart = MARGE; o.loopEnd = MARGE + L; o.start(t, MARGE + p % L); return o; }); g.gain.value = 0; g.gain.setTargetAtTime(FORCE, t, .25); h.gain.value = plein; s[0].connect(g); s[1].connect(h).connect(g); g.connect(audio.music); src = { s, g, h, c, i: id, t0: t - p }; }
  return { lieu(i) { id = i; ton = TON[i]; charger(id); jouer(); }, jouer() { voulu = true; charger(id); jouer(); }, arreter(d = .4) { voulu = false; noter(); couper(d); }, neuf() { src = null; jouer(); },
    grandir(v, f = false) { v = Math.max(.12, Math.min(1, v)); if (f) v = 1; if (Math.abs(v - plein) < .01 && fete === f) return; plein = v; fete = f; src?.h.gain.setTargetAtTime(v, src.c.currentTime, 1.6); } };
}

/* ── Une note douce : glisse (`to`), arrondie au-dessus de `lp` hertz ── */
function T({ f, to, type = 'sine', dur = .1, vol = .2, at = 0, attack = .006, verb = false, lp = 1600 }) {
  const c = audio.ctx; if (!c) return; const s = c.currentTime + at, o = c.createOscillator(), g = c.createGain(), q = c.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + dur); q.type = 'lowpass'; q.Q.value = .4; q.frequency.value = lp;
  g.gain.setValueAtTime(.0001, s); g.gain.linearRampToValueAtTime(vol, s + attack); g.gain.exponentialRampToValueAtTime(.0001, s + dur); o.connect(q).connect(g).connect(audio.sfx); if (verb) { const e = c.createGain(); e.gain.value = .6; g.connect(e).connect(audio.verb); } o.start(s); o.stop(s + dur + .02);
}
const N = o => audio.noise(o), hz = (a, b) => a + Math.random() * (b - a);
const marimba = (n, vol = .2, at = 0) => { const f = midi(n); T({ f, dur: .5, vol, at, attack: .004, verb: true }); T({ f: f * 3.93, dur: .06, vol: vol * .14, at, attack: .003, lp: 2400 }); };
const cloche = (n, vol = .12, at = 0, dur = 1.1) => { const f = midi(n); T({ f, dur, vol, at, attack: .006, verb: true, lp: 3000 }); T({ f: f * 2.0, dur: dur * .5, vol: vol * .18, at, attack: .006, lp: 3000 }); T({ f: f * 2.76, dur: dur * .22, vol: vol * .07, at, attack: .005, lp: 3200 }); };
const bois = (f, vol, at = 0) => T({ f, to: f * .55, type: 'triangle', dur: .07, vol, at, attack: .003, lp: 1100 });
const GAMME = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], G = i => GAMME[Math.max(0, Math.min(10, i))];
export const bruit = {
  dring(fort = 1) { for (let i = 0; i < 5; i++) cloche(ton + (i % 2 ? 16 : 19), (.085 - i * .012) * fort, i * .085, .8); }, // la clochette de la porte
  prend(n) { marimba(ton - 5 + G(n), .11); }, pose(n) { marimba(ton + G(n), .12); bois(240, .07); }, // la pile monte la gamme
  cuit() { T({ f: 170, to: 120, dur: .22, vol: .12, attack: .04, lp: 700 }); }, pret() { cloche(ton + 12, .035, 0, .5); },
  piece(i = 0) { marimba(ton + 12 + G(i % 9), .075); }, ramasse(v) { const n = Math.min(10, 3 + Math.round(Math.log2(v + 1))); for (let i = 0; i < n; i++) marimba(ton + G(i), .1, i * .042); },
  verse(u) { marimba(ton - 12 + Math.round(u * 24), .07); }, paie() { cloche(ton + 12, .06); marimba(ton + 7, .1, .07); },
  agrandi() { [0, 4, 7, 12, 16, 19].forEach((n, i) => { marimba(ton + n, .17, i * .07); cloche(ton + n + 12, .045, i * .07 + .02); }); T({ f: midi(ton - 24), dur: .9, vol: .3, attack: .02, lp: 500 }); T({ f: 90, to: 50, dur: .2, vol: .3 }); },
  piece2() { [0, 5, 9, 12, 17, 21, 24].forEach((n, i) => { marimba(ton + n, .16, i * .09); cloche(ton + n + 12, .05, i * .09); }); [0, 7, 12].forEach(n => T({ f: midi(ton - 12 + n), type: 'triangle', dur: 1.8, vol: .11, attack: .12, lp: 900, verb: true })); }, // une pièce entière s'ouvre
  ravi() { T({ f: 420, to: 640, dur: .12, vol: .07, attack: .02, lp: 1500 }); T({ f: 560, to: 820, dur: .16, vol: .07, at: .1, attack: .02, lp: 1600 }); },
  boude() { [ton - 5, ton - 6, ton - 12].forEach((n, i) => T({ f: midi(n), to: midi(n - .8), type: 'triangle', dur: .26, vol: .13, at: i * .17, attack: .025, lp: 800, verb: true })); },
  rale() { T({ f: 260, to: 200, type: 'triangle', dur: .16, vol: .09, attack: .02, lp: 900 }); T({ f: 240, to: 170, type: 'triangle', dur: .24, vol: .09, at: .2, attack: .02, lp: 900 }); },
  miam() { bois(190, .16); bois(240, .14, .09); }, vapeur() { N({ dur: .25, vol: .025, type: 'lowpass', f: 900, attack: .08 }); },
  pointe() { for (let r = 0; r < 3; r++) [0, 4, 7, 12].forEach((n, i) => cloche(ton + 7 + n - (r === 1 ? 2 : 0), .055, r * .32 + i * .075, .5)); }, calme() { [12, 7, 4, 0].forEach((n, i) => marimba(ton + n, .12, i * .13)); },
  livraison() { T({ f: 180, to: 330, dur: .5, vol: .12, attack: .12, lp: 900 }); [0, 7, 12, 16].forEach((n, i) => marimba(ton + n, .15, .5 + i * .1)); }, boum() { T({ f: 120, to: 48, dur: .28, vol: .42 }); bois(210, .2); },
  souris() { [19, 21, 19, 24].forEach((n, i) => T({ f: midi(ton + n), to: midi(ton + n + 2), dur: .07, vol: .06, at: i * .1, lp: 2400 })); }, chipe() { T({ f: 700, to: 1100, dur: .12, vol: .08, lp: 2200 }); T({ f: 900, to: 500, dur: .2, vol: .07, at: .14, lp: 2000 }); }, attrape() { T({ f: 900, to: 420, dur: .2, vol: .1, lp: 2000 }); [12, 16, 19, 24].forEach((n, i) => marimba(ton + n, .15, .12 + i * .06)); },
  celebre() { [0, 7, 12, 7, 12, 16, 19].forEach((n, i) => { T({ f: midi(ton - 12 + n), type: 'triangle', dur: .3, vol: .12, at: i * .12, attack: .03, lp: 1000, verb: true }); cloche(ton + n + 12, .04, i * .12); }); }, bravo() { [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach((n, i) => { marimba(ton + n, .18, i * .09); cloche(ton + n + 12, .05, i * .09); }); },
  pluie() { for (let i = 0; i < 12; i++) cloche(ton + 12 + G(10 - i), .035, i * .08, .7); }, mur() { bois(360, .03); }, pas() { N({ dur: .035, vol: .018, type: 'lowpass', f: 420 }); }, choix() { marimba(ton + 7, .14); }, non() { marimba(ton - 5, .16); marimba(ton - 6, .16, .12); },
};
