// La musique (musique/*.m4a, écrite et jouée par orchestre.js) et les bruits de service : marimba, bois, porcelaine douce.
import { audio, midi } from './son.js';
const MORCEAUX = ['terrasse', 'bateau', 'neige'], DUREES = { terrasse: 64 * 3 * 60 / 132, bateau: 48 * 4 * 60 / 108, neige: 48 * 4 * 60 / 138 }, MARGE = .25, FORCE = .78; // la boucle commence un quart de seconde après le début du fichier
const TON = [65, 67, 62]; let ton = 65; // fa, sol, ré : les bruits suivent le ton du morceau

export function creerMusique() {
  const prets = new Map(); let id = 'terrasse', voulu = false, src = null, reste = null, pos = {}, frisson = 0, dernier = 0;
  const charger = i => prets.has(i) ? null : (prets.set(i, null), fetch(new URL(`musique/${i}.m4a`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, non) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(a, ok, non))).then(b => { prets.set(i, b); jouer(); }).catch(() => { prets.delete(i); }));
  const couper = d => { if (d < 2 && reste) { try { reste.stop(reste.context.currentTime + d); } catch { } reste = null; } if (!src) return; const { g, s, c, i, t0 } = src; reste = s; src = null; pos[i] = (c.currentTime - t0) % DUREES[i]; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, d / 4); s.stop(c.currentTime + d * 1.5); } catch { } };
  function jouer() { const c = audio.ctx, b = prets.get(id); if (!voulu || !c || !b) return; if (src && src.c !== c) src = null; if (src?.i === id) return; const d = src ? 6 : .35; couper(d); const s = c.createBufferSource(), g = c.createGain(), L = DUREES[id], p = pos[id] || 0; s.buffer = b; s.loop = true; s.loopStart = MARGE; s.loopEnd = MARGE + L; g.gain.value = 0; g.gain.setTargetAtTime(FORCE, c.currentTime + (d > 1 ? 1.6 : 0), d / 4); // d'un lieu à l'autre, un air s'efface pendant que le suivant arrive
    s.connect(g).connect(audio.music); s.start(0, MARGE + p % L); src = { s, g, c, i: id, t0: c.currentTime - p }; }
  return { lieu(i, debut) { id = MORCEAUX[i]; ton = TON[i]; if (debut) pos[id] = 0; charger(id)?.then(() => charger(MORCEAUX[(i + 1) % 3])); charger(MORCEAUX[(i + 1) % 3]); jouer(); }, jouer() { voulu = true; charger(id); jouer(); }, arreter(d = .4) { voulu = false; couper(d); }, neuf() { src = null; jouer(); },
    // quand un plat vacille, la vaisselle se met à trembler
    vivre(danger) { frisson += (danger - frisson) * .2; const c = audio.ctx; if (!c || frisson < .22 || c.currentTime - dernier < .075) return; dernier = c.currentTime; T({ f: midi(ton + 19 + (Math.random() * 3 | 0) * 2), dur: .06, vol: .035 + frisson * .05, attack: .004, lp: 2200 }); } };
}

/* ── Une note douce : glisse (`to`), arrondie au-dessus de `lp` hertz ── */
function T({ f, to, type = 'sine', dur = .1, vol = .2, at = 0, attack = .006, verb = false, lp = 1600 }) {
  const c = audio.ctx; if (!c) return; const s = c.currentTime + at, o = c.createOscillator(), g = c.createGain(), q = c.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + dur); q.type = 'lowpass'; q.Q.value = .4; q.frequency.value = lp;
  g.gain.setValueAtTime(.0001, s); g.gain.linearRampToValueAtTime(vol, s + attack); g.gain.exponentialRampToValueAtTime(.0001, s + dur); o.connect(q).connect(g).connect(audio.sfx); if (verb) { const e = c.createGain(); e.gain.value = .6; g.connect(e).connect(audio.verb); } o.start(s); o.stop(s + dur + .02);
}
const N = o => audio.noise(o), hz = (a, b) => a + Math.random() * (b - a);
const marimba = (n, vol = .2, at = 0) => { const f = midi(n); T({ f, dur: .5, vol, at, attack: .004, verb: true }); T({ f: f * 3.93, dur: .06, vol: vol * .14, at, attack: .003, lp: 2400 }); };
const cloche = (n, vol = .12, at = 0, dur = 1.1) => { const f = midi(n); T({ f, dur, vol, at, attack: .008, verb: true, lp: 3000 }); T({ f: f * 2, dur: dur * .5, vol: vol * .18, at, attack: .008, lp: 3000 }); };
const bois = (f, vol, at = 0) => T({ f, to: f * .55, type: 'triangle', dur: .07, vol, at, attack: .003, lp: 1100 });
const GAMME = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
export const bruit = {
  commande(n) { cloche(ton + 12, .14); cloche(ton + 16, .1, .13); for (let i = 0; i < n; i++) marimba(ton + [0, 4, 7][i], .1, .3 + i * .16); }, // la sonnette du comptoir
  pose(k) { if (k === 'melon') { bois(170, .3); T({ f: 120, to: 70, dur: .12, vol: .22 }); } else if (k === 'gateau') { T({ f: 150, to: 85, dur: .13, vol: .26 }); N({ dur: .05, vol: .04, type: 'lowpass', f: 700 }); } else { T({ f: 620, dur: .12, vol: .12, attack: .003, lp: 1800, verb: true }); bois(300, .16); } },
  servi(serie) { const b = Math.min(5, serie - 1); [0, 2, 4].forEach((q, i) => { marimba(ton + GAMME[Math.min(9, b + q)], .24, i * .085); cloche(ton + 12 + GAMME[Math.min(7, b + q)], .06, i * .085); }); },
  choc(k, v) { T({ f: k === 'dossier' ? 150 : 120, to: 58, dur: .16, vol: Math.min(.42, .14 + v * .07) }); bois(k === 'lampions' ? 420 : 210, .16); }, papier() { N({ dur: .16, vol: .06, type: 'bandpass', f: 900, to: 500, attack: .03 }); },
  tinte(k, v) { const w = Math.min(.15, v * .11); if (k === 'melon') bois(200, w * 1.6); else { T({ f: hz(720, 860), dur: .14, vol: w, attack: .003, lp: 2000, verb: true }); bois(420, w * .6); } },
  goutte() { const f = hz(300, 480); T({ f, to: f * 1.7, dur: .07, vol: .09, lp: 1400 }); },
  derape(glace, f = 1) { const v = .1 + .1 * f; T({ f: glace ? 720 : 430, to: glace ? 980 : 620, dur: .22, vol: v, attack: .02, lp: 1500, verb: true }); T({ f: glace ? 940 : 600, to: 250, dur: .5, vol: v, at: .2, attack: .03, lp: 1300, verb: true }); for (let i = 0; i < 3; i++) bois(hz(300, 420), .1 * f, .08 + i * .11); }, // « ou-iiip » et petits pas affolés
  clapote() { T({ f: hz(420, 520), to: 760, dur: .07, vol: .07, attack: .006, lp: 1500 }); T({ f: hz(360, 430), to: 620, dur: .06, vol: .05, at: .08, attack: .006, lp: 1500 }); },
  glisse() { T({ f: 640, to: 210, dur: .5, vol: .17, attack: .03, lp: 1300, verb: true }); }, // le plat s'en va…
  oups(k) { T({ f: 110, to: 46, dur: .3, vol: .5 }); N({ dur: .22, vol: .2, type: 'lowpass', f: k === 'gateau' ? 500 : 800, to: 240 }); if (k === 'soupe') for (let i = 0; i < 4; i++) T({ f: hz(520, 800), dur: .16, vol: .08, at: i * .06 + hz(0, .03), lp: 1700, verb: true }); [ton - 5, ton - 6, ton - 12].forEach((n, i) => T({ f: midi(n), to: midi(n - .8), type: 'triangle', dur: .3, vol: .22, at: .28 + i * .2, attack: .025, lp: 800, verb: true })); }, // … et le basson commente
  vacille() { T({ f: midi(ton + 7), to: midi(ton + 12), dur: .45, vol: .14, attack: .05, lp: 1500, verb: true }); for (let i = 0; i < 6; i++) bois(hz(380, 460), .1, i * .07); }, // attention…
  sauve() { [7, 12, 16].forEach((n, i) => marimba(ton + n, .2, i * .07)); T({ f: 300, to: 190, dur: .35, vol: .08, at: .2, attack: .08, lp: 900 }); }, // … ouf
  cloche() { [12, 16, 19, 24].forEach((n, i) => cloche(ton + n, .09, i * .1)); },
  relais() { marimba(ton + 9, .13); marimba(ton + 14, .13, .09); },
  annonce(k) { if (k === 'leve') { T({ f: 190, to: 260, type: 'triangle', dur: .2, vol: .12, attack: .03, lp: 700 }); T({ f: 180, to: 290, type: 'triangle', dur: .16, vol: .12, at: .24, attack: .03, lp: 700 }); } else if (k === 'petit') [0, .24, .48].forEach((a, i) => T({ f: 230 - i * 20, to: 120, dur: .1, vol: .2, at: a })); else if (k === 'chariot') { cloche(ton + 19, .05); cloche(ton + 19, .05, .15); } else { marimba(ton + 12, .1); marimba(ton + 7, .1, .12); } }, // chaise qui recule, balle qui rebondit, sonnette
  pardon() { T({ f: 300, to: 420, dur: .13, vol: .1, attack: .02, lp: 1200, at: .08 }); T({ f: 400, to: 260, dur: .2, vol: .1, attack: .02, lp: 1200, at: .22 }); },
  fin(record) { (record ? [0, 4, 7, 12, 7, 12, 16, 19] : [12, 9, 7, 4, 0]).forEach((n, i) => { marimba(ton + n, .2, i * (record ? .12 : .17)); if (record) cloche(ton + n + 12, .06, i * .12); }); },
};
