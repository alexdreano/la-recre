// « Scritch » : la musique. Trois airs calmes (musique/*.m4a, écrits et joués par orchestre.js), en boucle, avec des fondus ; elle s'efface un peu pendant qu'on dessine.
import { audio } from './son.js';
const MARGE = .5, NIVEAU = { play: .8, intro: .75, pause: .2 }; export const DUREES = { atelier: 32 * 3 * 60 / 84, chevalet: 24 * 4 * 60 / 76, pluie: 24 * 4 * 60 / 66 };
export function creerMusique() {
  const prets = new Map(); let id = 'atelier', src = null, fini = false, encours = false, rate = -1e9;
  const preparer = i => { if (prets.has(i) || encours) return; encours = true; fetch(new URL(`musique/${i}.m4a`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, non) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(a, ok, non))).then(b => { prets.set(i, b); for (const k of prets.keys()) if (prets.size > 2 && k !== id) prets.delete(k); }).catch(() => { rate = performance.now(); }).finally(() => { encours = false; }); };
  const couper = d => { if (!src) return; const { g, s, c } = src; src = null; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, d / 4); s.stop(c.currentTime + d * 1.5); } catch { } };
  return {
    air(i) { id = i; preparer(i); },
    vivre(st, dessine) {
      const c = audio.ctx; if (fini || !c || c.state !== 'running') return; if (src && src.c !== c) src = null; if (!prets.has(id)) { if (!encours && performance.now() - rate > 5000) preparer(id); if (src && src.id !== id && prets.size) couper(1.5); return; }
      if (!src || src.id !== id) { couper(1.5); const s = c.createBufferSource(), g = c.createGain(); s.buffer = prets.get(id); s.loop = true; s.loopStart = MARGE; s.loopEnd = MARGE + DUREES[id]; g.gain.value = 0; s.connect(g).connect(audio.music); s.start(0, MARGE); src = { s, g, c, id, but: -1 }; }
      const but = (NIVEAU[st] ?? .7) * (dessine ? .62 : 1); if (but !== src.but) { src.g.gain.setTargetAtTime(but, c.currentTime, src.but < 0 ? .5 : .7); src.but = but; }
    },
    arreter() { fini = true; couper(.4); prets.clear(); },
  };
}
