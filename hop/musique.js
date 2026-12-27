// « Hop » : la musique. Un morceau par monde (musique/*.m4a, écrits et joués par orchestre.js), en boucle, avec des fondus.
import { audio } from './son.js';
const DUREES = { clairiere: 32 * 4 * 60 / 92, vent: 48 * 3 * 60 / 108, glace: 24 * 4 * 60 / 72, grotte: 24 * 4 * 60 / 66, fete: 64 }, MARGE = .25; // la boucle commence un quart de seconde après le début du fichier
const NIVEAU = { play: .95, intro: .75, end: .7, pause: .22 };
export function creerMusique() {
  const prets = new Map(), encours = new Set(); let id = 'clairiere', src = null, vu = -1, calage = 0, fini = false, rate = -1e9;
  const preparer = i => { if (prets.has(i) || encours.has(i)) return; encours.add(i); fetch(new URL(`musique/${i}.m4a`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, non) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(a, ok, non))).then(b => { prets.set(i, b); for (const k of prets.keys()) if (prets.size > 2 && k !== id) prets.delete(k); }).catch(() => { rate = performance.now(); }).finally(() => { encours.delete(i); if (i !== id && !fini) preparer(id); }); };
  const couper = d => { if (!src) return; const { g, s, c } = src; src = null; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, d / 4); s.stop(c.currentTime + d * 1.5); } catch { } };
  const lancer = (pos, d) => { const b = prets.get(id), L = DUREES[id], c = audio.ctx, s = c.createBufferSource(), g = c.createGain(); couper(d); s.buffer = b; s.loop = true; s.loopStart = MARGE; s.loopEnd = MARGE + L; g.gain.value = 0; s.connect(g).connect(audio.music); s.start(0, MARGE + (pos + .5 - MARGE) % L); src = { s, g, c, id, t0: c.currentTime - pos, L, d, but: -1 }; };
  return {
    air(i) { id = i; if (!encours.size) preparer(i); },
    vivre(st, t, fete) { // à chaque image : le bon morceau, au bon volume ; à la fête, les plateformes donnent la mesure
      const c = audio.ctx; if (fini || !c || c.state !== 'running') return; if (src && src.c !== c) src = null; if (!prets.has(id)) { if (src && src.id !== id) couper(1.2); if (!encours.size && performance.now() - rate > 5000) preparer(id); return; }
      const cale = id === 'fete' && st === 'play' && !fete, av = t !== vu; vu = t; if (!src || src.id !== id) lancer(cale ? t : 0, 1.2);
      else if (cale && av && c.currentTime - calage > .5) { const L = src.L; let e = (c.currentTime - src.t0 - t) % L; if (e > L / 2) e -= L; if (e < -L / 2) e += L; if (Math.abs(e) > .08) { calage = c.currentTime; lancer(t, .12); } }
      const but = fete ? .4 : NIVEAU[st] ?? .7; if (but !== src.but) { src.g.gain.setTargetAtTime(but, c.currentTime, src.but < 0 ? src.d / 3 : .35); src.but = but; }
    },
    arreter() { fini = true; couper(.4); prets.clear(); },
  };
}
