// Musique de « But » : un morceau par terrain et l'hymne de la coupe (musique/*.m4a, écrits et joués par orchestre.js), en boucle, avec des fondus ; et les bruitages, accordés au morceau.
import { audio, midi } from './son.js';
const DUREES = { pre: 68.57143, plage: 75, neige: 62.6087, nuit: 75.78947, coupe: 62.6087 }, MARGE = .5; // la boucle commence une demi-seconde après le début du fichier
const NIVEAU = .78, BAS = .2;
// gamme douce de chaque morceau (cinq notes) : elle monte quand on réussit
const GAMMES = { pre: [65, 67, 69, 72, 74], plage: [69, 71, 73, 76, 78], neige: [67, 69, 72, 74, 76], nuit: [68, 70, 72, 75, 77], coupe: [63, 65, 67, 70, 72] };

export function creerMusique() {
  let nom = null, src = null, fini = false, enPause = false, rate = -1e9, gamme = GAMMES.pre; const bandes = new Map(), charge = new Set(), note = n => midi(gamme[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5));
  const preparer = n => { if (bandes.has(n) || charge.has(n)) return; charge.add(n); fetch(new URL(`musique/${n}.m4a`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, non) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(a, ok, non))).then(b => { if (bandes.size > 1) for (const k of bandes.keys()) if (k !== nom && k !== src?.nom) bandes.delete(k); bandes.set(n, b); }).catch(() => { rate = performance.now(); }).finally(() => charge.delete(n)); };
  const couper = d => { if (!src) return; const { g, s, c } = src; src = null; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, d / 4); s.stop(c.currentTime + d * 1.5); } catch { /* moteur remplacé */ } };
  const vivre = () => { const c = audio.ctx; if (fini || !nom || !c || c.state !== 'running') return; if (src && src.c !== c) src = null; if (src && src.nom !== nom && bandes.has(nom)) couper(1.6); if (!bandes.has(nom)) { if (performance.now() - rate > 5000) preparer(nom); } else if (!src) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = bandes.get(nom); s.loop = true; s.loopStart = MARGE; s.loopEnd = MARGE + DUREES[nom]; g.gain.value = 0; s.connect(g).connect(audio.music); s.start(0, MARGE); src = { s, g, c, nom, but: -1 }; }
    const but = enPause ? BAS : NIVEAU; if (src && but !== src.but) { src.g.gain.setTargetAtTime(but, c.currentTime, src.but < 0 ? .5 : .3); src.but = but; } };
  const minut = setInterval(vivre, 110);
  /* ── Bruitages : cuir, bois, corde et feutre, tout en rondeur ── */
  const T = o => audio.ctx && audio.tone({ type: 'sine', attack: .004, ...o }), N = o => audio.ctx && audio.noise({ attack: .004, ...o }), lame = (f, vol, at = 0, dur = .5) => { T({ f, dur, vol, at, attack: .006, verb: true }); T({ f: f * 3.98, dur: .06, vol: vol * .09, at }); }, coup = (f, vol, at = 0) => { T({ f: f * 1.7, to: f, dur: .14, vol, at, attack: .003 }); N({ dur: .04, vol: vol * .3, type: 'lowpass', f: 800, at }); };
  return {
    air(n) { nom = n; gamme = GAMMES[n]; preparer(n); }, pause(v) { enPause = v; }, neuf() { src = null; }, destroy() { fini = true; clearInterval(minut); couper(.4); bandes.clear(); },
    appelle() { [0, 2, 4].forEach((n, i) => lame(note(n), .12, i * .11, .7)); lame(note(5), .14, .36, 1); }, dose() { lame(note(0), .08, 0, .25); },
    // le « poum » du cuir : plus grave et plus plein quand on tire fort
    tir(type, f) { const k = Math.min(1.2, .55 + f * .5); if (type === 'plage') { T({ f: 330, to: 170, dur: .16, vol: .42 * k }); T({ f: 660, to: 400, dur: .08, vol: .1 * k }); } else if (type === 'pasteque') { coup(78, .72 * k); T({ f: 210, to: 150, dur: .12, vol: .3 }); } else if (type === 'neige') { N({ dur: .2, vol: .34, type: 'lowpass', f: 900, to: 300 }); coup(96, .5 * k); } else { coup(98 - f * 14, .72 * k); T({ f: 235, to: 140, dur: .09, vol: .26 * k }); } N({ dur: .35, vol: .06 * k, type: 'bandpass', f: 500, to: 900, q: .8, attack: .08, at: .03 }); },
    sol(f, type, lieu) { const k = Math.min(1, f * .13); if (lieu === 'neige') N({ dur: .11, vol: .2 * k, type: 'lowpass', f: 850 }); else if (lieu === 'plage') N({ dur: .13, vol: .2 * k, type: 'lowpass', f: 560 }); T({ f: type === 'plage' ? 240 : 150, to: 88, dur: .11, vol: .36 * k }); },
    // le poteau : du bois plein, qui résonne sur la note du morceau
    poteau(f, barre) { const k = Math.min(1, .4 + f * .06), n = note(barre ? 2 : 0) / 2; T({ f: n, dur: .7, vol: .34 * k, attack: .003, verb: true }); T({ f: n * 2.76, dur: .22, vol: .11 * k, attack: .003, verb: true }); coup(140, .4 * k); },
    arret(f, quoi) { const k = Math.min(1, .45 + f * .05); if (quoi === 'gants') { N({ dur: .09, vol: .3 * k, type: 'lowpass', f: 700 }); coup(120, .5 * k); } else if (quoi === 'quille') { T({ f: 392, to: 370, dur: .16, vol: .24 * k, attack: .003 }); coup(190, .4 * k); } else if (quoi === 'canards') { for (const [a, b] of [[0, 330], [.09, 300]]) { T({ f: b, to: b * .72, dur: .09, vol: .15, at: a, attack: .012 }); T({ f: b * 2, to: b * 1.5, dur: .07, vol: .05, at: a, attack: .012 }); } coup(130, .35 * k); } else if (quoi === 'crabe') { T({ f: 520, to: 480, dur: .07, vol: .14 }); T({ f: 640, to: 590, dur: .07, vol: .12, at: .07 }); coup(130, .4 * k); } else { T({ f: 170, to: 300, dur: .16, vol: .22 * k, attack: .01 }); coup(110, .45 * k); } },
    pris(moi) { N({ dur: .12, vol: .32, type: 'lowpass', f: 520 }); coup(92, .5); if (!moi) T({ f: 260, to: 110, dur: .28, vol: .26, at: .08, attack: .02 }); },
    filet(f) { const k = Math.min(1, .4 + f * .05); N({ dur: .34, vol: .3 * k, type: 'bandpass', f: 1300, to: 420, q: .7, attack: .02 }); T({ f: 110, to: 66, dur: .24, vol: .26 * k, attack: .015 }); },
    seau(f) { const k = Math.min(1, .3 + f * .14), n = note(Math.random() * 5 | 0); T({ f: n, to: n * .97, dur: .26, vol: .15 * k, attack: .003, verb: true }); T({ f: n * 1.51, dur: .1, vol: .07 * k, attack: .003 }); coup(170, .22 * k); },
    cible(coeur) { (coeur ? [0, 2, 4, 5, 7] : [0, 2, 4]).forEach((n, i) => lame(note(n), .16, i * .06, .7)); T({ f: 300, to: 220, dur: .1, vol: .3, attack: .003 }); },
    but(niv, serie = 0) { const b = Math.min(4, serie >> 1); [[0, 2, 4], [0, 2, 4, 5], [0, 2, 4, 5, 7, 9]][niv].forEach((n, i) => { lame(note(n + b), .16, .06 + i * .085, .9); if (niv > 1) lame(note(n + b - 5), .1, .06 + i * .085, .9); }); },
    rate() { T({ f: note(-3), to: note(-5), dur: .28, vol: .2, attack: .02, verb: true }); T({ f: note(-5), to: note(-8), dur: .5, vol: .22, at: .22, attack: .02, verb: true }); },
    victoire() { [0, 2, 4, 5, 4, 5, 7, 10].forEach((n, i) => { lame(note(n), .16, i * .12, 1.1); if (i % 2 === 0) lame(note(n - 5), .12, i * .12, 1.2); }); },
    defaite(record) { if (record) return this.victoire(); [2, 1, 0, -3].forEach((n, i) => T({ f: note(n - 5), to: note(n - 5) * .97, dur: .5, vol: .2, at: i * .2, attack: .03, verb: true })); },
    elan(nom, d) { const n = nom === 'canards' ? 3 : nom === 'herisson' ? 6 : 2; for (let i = 0; i < n; i++) T({ f: 120 + i * 8, to: 90, dur: .1, vol: .14, at: d * (i + 1) / (n + 1), attack: .006 }); },
  };
}
