// Musique de « Houla ! » : six morceaux pour les huit plateaux (musique/*.m4a, écrits et joués par orchestre.js), en boucle, avec des fondus ; et les bruitages, accordés au morceau.
import { audio, midi } from './son.js';
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const DUREES = { clairiere: 68.5714, plage: 80, neige: 69.2308, potager: 64, desert: 76.8, etoiles: 68.5714 }, MARGE = .5; // la boucle commence une demi-seconde après le début du fichier
const NIVEAU = .78, BAS = .2;
// gamme douce de chaque morceau (cinq notes) : elle monte quand on réussit
const GAMMES = { clairiere: [65, 67, 69, 72, 74], plage: [62, 64, 66, 69, 71], neige: [67, 69, 72, 74, 76], potager: [67, 69, 71, 74, 76], desert: [65, 67, 69, 72, 74], etoiles: [67, 69, 72, 74, 76] };

export function creerMusique() {
  let ro = null, nom = null, src = null, fini = false, enPause = false, rate = -1e9, gamme = GAMMES.clairiere; const bandes = new Map(), charge = new Set(), note = n => midi(gamme[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5));
  const preparer = n => { if (bandes.has(n) || charge.has(n)) return; charge.add(n); fetch(new URL(`musique/${n}.m4a`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, non) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(a, ok, non))).then(b => { if (bandes.size > 1) for (const k of bandes.keys()) if (k !== nom && k !== src?.nom) bandes.delete(k); bandes.set(n, b); }).catch(() => { rate = performance.now(); }).finally(() => charge.delete(n)); };
  const couper = d => { if (!src) return; const { g, s, c } = src; src = null; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, d / 4); s.stop(c.currentTime + d * 1.5); } catch { /* moteur remplacé */ } };
  const vivre = () => { const c = audio.ctx; if (fini || !nom || !c || c.state !== 'running') return; if (src && src.c !== c) src = null; if (src && src.nom !== nom && bandes.has(nom)) couper(1.6); if (!bandes.has(nom)) { if (performance.now() - rate > 5000) preparer(nom); } else if (!src) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = bandes.get(nom); s.loop = true; s.loopStart = MARGE; s.loopEnd = MARGE + DUREES[nom]; g.gain.value = 0; s.connect(g).connect(audio.music); s.start(0, MARGE); src = { s, g, c, nom, but: -1 }; }
    const but = enPause ? BAS : NIVEAU; if (src && but !== src.but) { src.g.gain.setTargetAtTime(but, c.currentTime, src.but < 0 ? .5 : .3); src.but = but; } };
  const minut = setInterval(vivre, 110);
  /* ── Bruitages : bois, feutre, verre et clochettes, tout en rondeur ── */
  const T = o => audio.ctx && audio.tone({ type: 'sine', attack: .004, ...o }), N = o => audio.ctx && audio.noise({ attack: .004, ...o }), lame = (f, vol, at = 0, dur = .5) => { T({ f, dur, vol, at, attack: .006, verb: true }); T({ f: f * 3.98, dur: .06, vol: vol * .09, at }); }, coup = (f, vol, at = 0) => { T({ f: f * 1.7, to: f, dur: .14, vol, at, attack: .003 }); N({ dur: .04, vol: vol * .3, type: 'lowpass', f: 800, at }); };
  return {
    air(n) { nom = n; gamme = GAMMES[n]; preparer(n); }, pause(v) { enPause = v; }, neuf() { src = null; ro = null; }, destroy() { fini = true; clearInterval(minut); couper(.4); try { ro?.s.stop(); } catch { /* moteur remplacé */ } bandes.clear(); },
    clic() { lame(note(2), .08, 0, .25); }, depart() { [0, 2, 4].forEach((n, i) => lame(note(n), .11, i * .09, .6)); },
    // la bille contre le bois : un petit « toc » rond, plus grave quand elle arrive vite
    bois(f) { const k = borne(f * .22, .12, 1); coup(230 - f * 14, .5 * k); T({ f: note(0), dur: .05, vol: .06 * k, attack: .003 }); },
    // aïe : « hou-la », deux notes qui glissent, puis la bille qui tinte. Un animal répond plus haut
    choc(animal) { coup(120, .7); lame(note(7), .07, .02, .5); const b = animal ? 1.35 : 1; T({ f: 330 * b, to: 250 * b, dur: .17, vol: .24, attack: .02, at: .06 }); T({ f: 300 * b, to: 470 * b, dur: .26, vol: .22, attack: .03, at: .24, verb: true }); T({ f: 165 * b, to: 235 * b, dur: .26, vol: .1, attack: .03, at: .24 }); if (animal) [0, 1].forEach(i => T({ f: 520, to: 700, dur: .09, vol: .07, attack: .015, at: .56 + i * .13 })); },
    // un grelot : trois lames proches qui frissonnent, de plus en plus haut
    grelot(n) { const f = note(3 + n); for (let i = 0; i < 4; i++) lame(f * [1, 1.5, 1, 2][i], .1 - i * .015, i * .055, .5); for (let i = 0; i < 5; i++) N({ dur: .03, vol: .035, type: 'bandpass', f: 3600, q: 3, at: i * .05 }); if (n >= 5) [5, 7, 9, 10].forEach((n, i) => lame(note(n), .12, .3 + i * .08, .9)); },
    balise() { [0, 2, 4, 7].forEach((n, i) => lame(note(n), .11, i * .07, .8)); },
    perdu() { [4, 2, 0, -3].forEach((n, i) => T({ f: note(n), to: note(n) * .96, dur: .22, vol: .18, at: i * .15, attack: .02 })); T({ f: note(-5), to: note(-8), dur: .5, vol: .2, at: .6, attack: .03 }); }, repart() { T({ f: 200, to: 460, dur: .16, vol: .22, attack: .01 }); lame(note(4), .1, .1, .5); },
    gagne() { [0, 2, 4, 5, 7, 5, 7, 10].forEach((n, i) => { lame(note(n), .15, i * .11, 1.1); if (i % 2 === 0) lame(note(n - 5), .1, i * .11, 1.2); }); }, bilan(i) { lame(note(i * 2 + 1), .14, 0, .9); lame(note(i * 2 + 3), .08, .05, .9); },
    // la bille qui roule : un souffle feutré sur l'herbe et le sable, plus clair et chantant sur la glace
    roule(v, glace) { const c = audio.ctx; if (!c) return; if (!ro || ro.c !== c) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = audio.noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = .6; f.frequency.value = 260; g.gain.value = 0; s.connect(f).connect(g).connect(audio.sfx); s.start(); ro = { c, s, f, g }; } ro.g.gain.setTargetAtTime(borne(v * (glace ? .02 : .034), 0, .13), c.currentTime, .06); ro.f.frequency.setTargetAtTime((glace ? 900 : 190) + v * (glace ? 160 : 70), c.currentTime, .08); },
  };
}
