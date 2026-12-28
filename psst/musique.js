// « Psst » : la musique. Trois airs de nuit et un final (musique/*.m4a, écrits et joués par orchestre.js), en boucle, avec des fondus.
import { audio } from './son.js';
const DUREES = { grenier: 32 * 4 * 60 / 84, veilleuse: 32 * 3 * 60 / 80, pendule: 32 * 4 * 60 / 96, lever: 24 * 4 * 60 / 88 }, MARGE = .25;
const NIVEAU = { play: .7, intro: .75, end: .85, pause: .2 };
export function creerMusique() {
  const prets = new Map(), encours = new Set(); let id = 'grenier', src = null, fini = false, rate = -1e9;
  const preparer = i => { if (prets.has(i) || encours.has(i)) return; encours.add(i); fetch(new URL(`musique/${i}.m4a`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, non) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(a, ok, non))).then(b => { prets.set(i, b); for (const k of prets.keys()) if (prets.size > 2 && k !== id) prets.delete(k); }).catch(() => { rate = performance.now(); }).finally(() => { encours.delete(i); if (i !== id && !fini) preparer(id); }); };
  const couper = d => { if (!src) return; const { g, s, c } = src; src = null; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, d / 4); s.stop(c.currentTime + d * 1.5); } catch { } };
  const lancer = d => { const b = prets.get(id), L = DUREES[id], c = audio.ctx, s = c.createBufferSource(), g = c.createGain(); couper(d); s.buffer = b; s.loop = true; s.loopStart = MARGE; s.loopEnd = MARGE + L; g.gain.value = 0; s.connect(g).connect(audio.music); s.start(0, MARGE * 2); src = { s, g, c, id, d, but: -1 }; };
  return {
    air(i) { id = i; if (!encours.size) preparer(i); },
    vivre(st, k = 1) { // à chaque image : le bon morceau, au bon volume ; k : plus bas quand l'énigme s'écoute
      const c = audio.ctx; if (fini || !c || c.state !== 'running') return; if (src && src.c !== c) src = null; if (!prets.has(id)) { if (src && src.id !== id) couper(1.2); if (!encours.size && performance.now() - rate > 5000) preparer(id); return; }
      if (!src || src.id !== id) lancer(1.2); const but = (NIVEAU[st] ?? .7) * k; if (but !== src.but) { src.g.gain.setTargetAtTime(but, c.currentTime, src.but < 0 ? src.d / 3 : .35); src.but = but; }
    },
    arreter() { fini = true; couper(.4); prets.clear(); },
  };
}
