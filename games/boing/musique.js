// Musique de « Boing » : un morceau par lieu (musique/*.m4a, écrits et joués par orchestre.js), en boucle, avec des fondus ; et les bruitages, accordés au morceau.
import { audio, midi } from './son.js';
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const DUREES = { potager: 66.2069, gouter: 62.6087, etoiles: 72 }, MARGE = .5; // la boucle commence une demi-seconde après le début du fichier
const NIVEAU = .78, BAS = .2;
// gamme douce de chaque morceau (cinq notes) : elle monte quand on réussit
const GAMMES = { potager: [67, 69, 71, 74, 76], gouter: [62, 64, 66, 69, 71], etoiles: [65, 67, 69, 72, 74] };

export function creerMusique() {
  let ro = null, nom = null, src = null, fini = false, enPause = false, rate = -1e9, gamme = GAMMES.potager; const bandes = new Map(), charge = new Set(), note = n => midi(gamme[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5));
  const preparer = n => { if (bandes.has(n) || charge.has(n)) return; charge.add(n); fetch(new URL(`musique/${n}.m4a`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, non) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(a, ok, non))).then(b => { if (bandes.size > 1) for (const k of bandes.keys()) if (k !== nom && k !== src?.nom) bandes.delete(k); bandes.set(n, b); }).catch(() => { rate = performance.now(); }).finally(() => charge.delete(n)); };
  const couper = d => { if (!src) return; const { g, s, c } = src; src = null; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, d / 4); s.stop(c.currentTime + d * 1.5); } catch { /* moteur remplacé */ } };
  const vivre = () => { const c = audio.ctx; if (fini || !nom || !c || c.state !== 'running') return; if (src && src.c !== c) src = null; if (src && src.nom !== nom && bandes.has(nom)) couper(1.6); if (!bandes.has(nom)) { if (performance.now() - rate > 5000) preparer(nom); } else if (!src) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = bandes.get(nom); s.loop = true; s.loopStart = MARGE; s.loopEnd = MARGE + DUREES[nom]; g.gain.value = 0; s.connect(g).connect(audio.music); s.start(0, MARGE); src = { s, g, c, nom, but: -1 }; }
    const but = enPause ? BAS : NIVEAU; if (src && but !== src.but) { src.g.gain.setTargetAtTime(but, c.currentTime, src.but < 0 ? .5 : .3); src.but = but; } };
  const minut = setInterval(vivre, 110);
  /* ── Bruitages : bois, feutre, gelée et clochettes, tout en rondeur ── */
  const T = o => audio.ctx && audio.tone({ type: 'sine', attack: .004, ...o }), N = o => audio.ctx && audio.noise({ attack: .004, ...o }), lame = (f, vol, at = 0, dur = .5) => { T({ f, dur, vol, at, attack: .006, verb: true }); T({ f: f * 3.98, dur: .06, vol: vol * .09, at }); }, coup = (f, vol, at = 0) => { T({ f: f * 1.7, to: f, dur: .14, vol, at, attack: .003 }); N({ dur: .04, vol: vol * .3, type: 'lowpass', f: 800, at }); };
  return {
    air(n) { nom = n; gamme = GAMMES[n]; preparer(n); }, pause(v) { enPause = v; }, neuf() { src = null; }, destroy() { fini = true; clearInterval(minut); couper(.4); try { ro?.s.stop(); } catch { /* moteur remplacé */ } bandes.clear(); },
    appelle() { [0, 2, 4].forEach((n, i) => lame(note(n), .11, i * .1, .7)); lame(note(5), .13, .32, 1); }, clic() { lame(note(2), .08, 0, .25); },
    // le « poc » du maillet rembourré : plus plein quand on tire fort
    poc(f) { const k = .5 + f * .55; coup(150 - f * 30, .6 * k); T({ f: note(0) / 2, to: note(0) / 2.1, dur: .16, vol: .24 * k, attack: .003 }); if (f > .5) N({ dur: .35, vol: .06 * k, type: 'bandpass', f: 420, to: 900, q: .8, attack: .08, at: .03 }); },
    // tendre l'élastique : un cran de bois par palier de force
    cran(n) { T({ f: 180 + n * 22, dur: .035, vol: .07, attack: .003 }); },
    bord(f, lieu) { const k = borne(f * .1, .1, 1), n = note(Math.random() * 3 | 0) / 2; if (lieu === 'gouter') { T({ f: n * 1.5, to: n * 1.3, dur: .12, vol: .22 * k }); N({ dur: .05, vol: .12 * k, type: 'lowpass', f: 700 }); } else if (lieu === 'etoiles') lame(n * 2, .13 * k, 0, .5); else { T({ f: n, dur: .13, vol: .34 * k, attack: .003 }); T({ f: n * 2.76, dur: .05, vol: .1 * k, attack: .003 }); } },
    sol(f) { const k = borne(f * .12, .1, 1); T({ f: 150, to: 86, dur: .11, vol: .36 * k }); N({ dur: .06, vol: .1 * k, type: 'lowpass', f: 600 }); },
    choc(genre, f) { const k = borne(.35 + f * .06, 0, 1); if (genre === 'metal') { const n = note(2); T({ f: n, dur: .4, vol: .13 * k, attack: .003, verb: true }); T({ f: n * 1.51, dur: .2, vol: .06 * k }); coup(170, .3 * k); } else if (genre === 'tasse') { lame(note(5), .13 * k, 0, .6); lame(note(7), .08 * k, .05, .6); } else if (genre === 'mou') { T({ f: 260, to: 150, dur: .16, vol: .3 * k, attack: .01 }); T({ f: 190, to: 300, dur: .14, vol: .14 * k, at: .1, attack: .02 }); } else { T({ f: note(0) / 2, dur: .14, vol: .3 * k, attack: .003 }); coup(150, .3 * k); } },
    // « boing » : la gelée monte, retombe et tremble, de plus en plus haut
    boing(i = 0) { const n = note(Math.min(9, i)) / 2; T({ f: n, to: n * 1.9, dur: .13, vol: .32, attack: .006 }); T({ f: n * 1.85, to: n * 1.25, dur: .16, vol: .2, at: .1, attack: .02 }); T({ f: n * 1.3, to: n * 1.5, dur: .14, vol: .1, at: .23, attack: .03 }); lame(note(Math.min(9, i)), .08, .02, .5); },
    elan() { [0, 1, 2, 4].forEach((n, i) => lame(note(n), .08, i * .045, .3)); N({ dur: .4, vol: .09, type: 'bandpass', f: 300, to: 1100, q: .8, attack: .1 }); },
    entre(genre) { if (genre === 'porte') { [7, 5, 4, 2].forEach((n, i) => lame(note(n), .1, i * .04, .5)); return; } if (genre === 'soucoupe') { for (let i = 0; i < 5; i++) T({ f: 300 + i * 60, to: 390 + i * 60, dur: .2, vol: .11, at: i * .16, attack: .05, verb: true }); return; } if (genre === 'grille') { coup(120, .5); for (let i = 0; i < 5; i++) T({ f: 330, dur: .03, vol: .07, at: .15 + i * .19 }); return; } if (genre === 'boucle') { for (let i = 0; i < 6; i++) lame(note(i), .08, i * .07, .35); return; } for (let i = 0; i < 6; i++) T({ f: 210 + i * 26, to: 150 + i * 26, dur: .1, vol: .16, at: i * .11, attack: .012 }); },
    sort(genre) { T({ f: 170, to: 420, dur: .13, vol: .32, attack: .006 }); N({ dur: .12, vol: .16, type: 'lowpass', f: 900 }); if (genre) lame(note(5), .1, .04, .6); },
    feu() { coup(74, .85); N({ dur: .3, vol: .3, type: 'lowpass', f: 900, to: 260 }); [0, 2, 4, 7].forEach((n, i) => lame(note(n), .1, .06 + i * .05, .6)); },
    // la balle tombe dans le trou : trois petits chocs qui descendent, puis on respire
    trou() { [[290, 0], [240, .07], [200, .13]].forEach(([f, a]) => T({ f, to: f * .82, dur: .08, vol: .3, at: a, attack: .003 })); lame(note(4), .13, .16, .8); },
    etoile() { [4, 5, 7, 9].forEach((n, i) => lame(note(n), .12, i * .055, .9)); },
    bilanEtoile(i) { lame(note(i * 2 + 1), .15, 0, .9); lame(note(i * 2 + 3), .08, .05, .9); },
    fete(niv) { [[0, 2, 4, 5], [0, 2, 4, 5, 7], [0, 2, 4, 5, 7, 9, 10, 12]][niv].forEach((n, i) => { lame(note(n), .15, .25 + i * .085, 1); if (niv > 1) lame(note(n - 5), .1, .25 + i * .085, 1); }); },
    eau(choco) { N({ dur: .3, vol: .32, type: 'lowpass', f: choco ? 480 : 900, to: 240, attack: .01 }); T({ f: 300, to: 90, dur: .2, vol: .3, attack: .01 }); [0, 1, 2].forEach(i => T({ f: 220 + i * 70, to: 380 + i * 90, dur: .08, vol: .13, at: .28 + i * .12, attack: .012 })); },
    dehors() { T({ f: note(3), to: note(-4), dur: .75, vol: .16, attack: .03, verb: true }); }, oups() { T({ f: note(-3), to: note(-5), dur: .24, vol: .18, attack: .02 }); T({ f: note(-5), to: note(-8), dur: .4, vol: .2, at: .2, attack: .02 }); },
    leche() { T({ f: note(2), to: note(4), dur: .12, vol: .16 }); T({ f: note(1), to: note(-1), dur: .25, vol: .16, at: .12, attack: .02 }); },
    saute() { T({ f: 240, to: 430, dur: .12, vol: .16, attack: .01 }); }, vole() { N({ dur: .7, vol: .05, type: 'bandpass', f: 380, to: 800, q: .7, attack: .25 }); },
    // la balle qui roule : un souffle feutré qui suit sa vitesse
    roule(v) { const c = audio.ctx; if (!c) return; if (!ro || ro.c !== c) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = audio.noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0; s.connect(f).connect(g).connect(audio.sfx); s.start(); ro = { c, s, f, g }; } ro.g.gain.setTargetAtTime(borne(v * .016, 0, .12), c.currentTime, .06); ro.f.frequency.setTargetAtTime(200 + v * 45, c.currentTime, .08); },
    victoire() { [0, 2, 4, 5, 4, 5, 7, 10].forEach((n, i) => { lame(note(n), .15, i * .12, 1.1); if (i % 2 === 0) lame(note(n - 5), .11, i * .12, 1.2); }); },
  };
}
