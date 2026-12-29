// Musique de « Paf » : un morceau par lieu (musique/*.m4a, écrits et joués par orchestre.js), en boucle, avec des fondus ; et les bruitages, accordés au morceau.
import { audio, midi } from './son.js';
const DUREES = { mer: 76.8, serre: 65.4545, aurore: 91.4286, ocean: 87.2727 }, MARGE = .5; // la boucle commence une demi-seconde après le début du fichier
const NIVEAU = { play: .8, choix: .72, end: .6, pause: .2 };
// gamme douce de chaque morceau (cinq notes) : les frappes d'un échange la montent marche après marche
const GAMMES = { mer: [62, 64, 66, 69, 71], serre: [67, 69, 71, 74, 76], aurore: [64, 67, 69, 71, 74], ocean: [65, 67, 69, 72, 74] };
let gamme = GAMMES.mer; const note = n => midi(gamme[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5));

export function creerMusique() {
  let nom = null, tampon = null, charge = false, src = null, fini = false, rate = -1e9;
  const preparer = () => { charge = true; fetch(new URL(`musique/${nom}.m4a`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, non) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(a, ok, non))).then(b => { tampon = b; }).catch(() => { rate = performance.now(); }).finally(() => { charge = false; }); };
  const couper = d => { if (!src) return; const { g, s, c } = src; src = null; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, d / 4); s.stop(c.currentTime + d * 1.5); } catch { } };
  return {
    air(n) { nom = n; gamme = GAMMES[n]; preparer(); },
    vivre(st) { // à chaque image : le bon volume ; relance tout si le moteur audio a changé
      const c = audio.ctx; if (fini || !c || c.state !== 'running') return; if (src && src.c !== c) src = null; if (!tampon) { if (nom && !charge && performance.now() - rate > 5000) preparer(); return; }
      if (!src) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = tampon; s.loop = true; s.loopStart = MARGE; s.loopEnd = MARGE + DUREES[nom]; g.gain.value = 0; s.connect(g).connect(audio.music); s.start(0, MARGE); src = { s, g, c, but: -1 }; }
      const but = NIVEAU[st] ?? .7; if (but !== src.but) { src.g.gain.setTargetAtTime(but, c.currentTime, src.but < 0 ? .6 : .35); src.but = but; }
    },
    arreter() { fini = true; couper(.4); tampon = null; },
  };
}

/* ── Bruitages : bois, feutre et verre épais, tout en rondeur ── */
const lame = (f, vol, at = 0, dur = .5) => { audio.tone({ f, type: 'sine', dur, vol, at, attack: .006, verb: true }); audio.tone({ f: f * 3.98, type: 'sine', dur: .07, vol: vol * .1, at, attack: .004 }); }, bois = (f, vol, at = 0) => { audio.tone({ f: f * 1.25, to: f, type: 'sine', dur: .11, vol, at, attack: .003 }); audio.noise({ dur: .035, vol: vol * .35, type: 'lowpass', f: 900, at, attack: .003 }); };
export const bruits = {
  // le « poc » de la raquette, coiffé d'une note qui monte à chaque échange
  frappe(genre, n, moi) { const fort = genre === 'smash', k = moi ? 1 : .7; bois(fort ? 150 : genre === 'lob' ? 215 : 185, (fort ? .75 : .5) * k); audio.noise({ dur: .07, vol: .2 * k, type: 'bandpass', f: fort ? 700 : 560, q: .9, attack: .003 }); lame(note(Math.min(n, 11) - (moi ? 0 : 5)), .13 * k, .008, .42); if (fort) { audio.tone({ f: 96, to: 52, type: 'sine', dur: .32, vol: .5, attack: .004 }); audio.noise({ dur: .3, vol: .07, type: 'lowpass', f: 1100, to: 260, attack: .02 }); } },
  sol(v) { const k = Math.min(1, Math.abs(v) / 6.5) ** 1.3; if (k < .04) return; /* une balle qui meurt s'éteint, elle ne tambourine pas */ audio.tone({ f: 165, to: 92, type: 'sine', dur: .1, vol: .34 * k, attack: .003 }); audio.noise({ dur: .05, vol: .07 * k, type: 'lowpass', f: 620, attack: .004 }); },
  // la vitre : un verre épais qui sonne grave et doux
  mur(grille, v = 9) { const k = Math.min(1, Math.abs(v) / 7); if (k < .12) return; if (grille) { for (let i = 0; i < 3; i++) audio.tone({ f: note(1 + i * 2), type: 'sine', dur: .16, vol: .05 * k, at: i * .035, attack: .008, verb: true }); audio.noise({ dur: .12, vol: .08 * k, type: 'bandpass', f: 900, q: 1.5, attack: .006 }); return; } audio.tone({ f: note(0), type: 'sine', dur: .5, vol: .16 * k, attack: .005, verb: true }); audio.tone({ f: note(0) * 2.32, type: 'sine', dur: .22, vol: .04 * k, attack: .005, verb: true }); audio.tone({ f: 130, to: 88, type: 'sine', dur: .12, vol: .3 * k, attack: .003 }); },
  // un pas sur le gazon : un souffle étouffé, bien sous la musique ; jamais deux fois le même
  pas(f, moi) { const k = (.35 + .65 * Math.min(1, f)) * (moi ? 1 : .4), h = .85 + Math.random() * .3; audio.noise({ dur: .055, vol: .042 * k, type: 'lowpass', f: 420 * h, attack: .008 }); audio.tone({ f: 88 * h, to: 58, type: 'sine', dur: .06, vol: .05 * k, attack: .006 }); },
  filet(v = 9) { const k = Math.min(1, Math.abs(v) / 6); if (k < .12) return; audio.noise({ dur: .26, vol: .24 * k, type: 'lowpass', f: 520, to: 180, attack: .012 }); audio.tone({ f: 120, to: 74, type: 'sine', dur: .2, vol: .24 * k, attack: .008 }); },
  point(moi) { if (moi) [0, 2, 4, 5].forEach((n, i) => lame(note(n), .15, i * .075, .7)); else { audio.tone({ f: note(-3), to: note(-5), type: 'sine', dur: .3, vol: .2, attack: .02, verb: true }); audio.tone({ f: note(-5), to: note(-8), type: 'sine', dur: .5, vol: .22, at: .22, attack: .02, verb: true }); } },
  jeu(moi) { if (moi) [0, 2, 4, 5, 7, 9].forEach((n, i) => { lame(note(n), .16, i * .09, .9); lame(note(n - 5), .1, i * .09, .9); }); else bruits.point(false); },
  victoire() { [0, 2, 4, 5, 4, 5, 7, 10].forEach((n, i) => { lame(note(n), .17, i * .12, 1.1); if (i % 2 === 0) lame(note(n - 5), .13, i * .12, 1.2); }); },
  defaite() { [2, 1, 0, -3].forEach((n, i) => audio.tone({ f: note(n - 5), to: note(n - 5) * .97, type: 'sine', dur: .5, vol: .2, at: i * .2, attack: .03, verb: true })); },
  clic() { lame(note(3), .1, 0, .18); }, ok() { lame(note(2), .13, 0, .25); lame(note(5), .13, .07, .4); },
};
