// « Dodo » : la musique. Cinq airs (musique/*.m4a, écrits et joués par orchestre.js), en boucle, avec de longs fondus. La berceuse finit seule, à la boîte à musique.
import { audio } from './son.js';
export const DUREES = { soir: 32 * 3 * 60 / 92, bain: 40 * 4 * 60 / 116, table: 40 * 3 * 60 / 126, histoire: 32 * 4 * 60 / 76, berceuse: 40 * 3 * 60 / 72, boite: 40 * 3 * 60 / 72 }, MARGE = .25;
const NIVEAU = { play: .72, intro: .8, end: .7, pause: .18 };
export function creerMusique() {
  const prets = new Map(), encours = new Set(), rates = new Map(), src = {}; let id = 'soir', file = ['soir'], fini = false;
  const preparer = i => { if (fini || prets.has(i) || encours.has(i) || performance.now() - (rates.get(i) || -1e9) < 5000) return; encours.add(i); fetch(new URL(`musique/${i}.m4a`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, non) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(a, ok, non))).then(b => { prets.set(i, b); for (const k of prets.keys()) if (prets.size > 3 && k !== id && !src[k] && !file.includes(k)) prets.delete(k); }).catch(() => rates.set(i, performance.now())).finally(() => { encours.delete(i); }); };
  const couper = (k, d) => { const q = src[k]; if (!q) return; delete src[k]; try { q.g.gain.cancelScheduledValues(q.c.currentTime); q.g.gain.setTargetAtTime(0, q.c.currentTime, d / 4); q.s.stop(q.c.currentTime + d * 1.6); } catch { /* moteur remplacé */ } };
  const lancer = (k, debut) => { const c = audio.ctx, s = c.createBufferSource(), g = c.createGain(), L = DUREES[k]; s.buffer = prets.get(k); s.loop = true; s.loopStart = MARGE; s.loopEnd = MARGE + L; g.gain.value = 0; s.connect(g).connect(audio.music); const t = c.currentTime + .03; s.start(t, MARGE + (debut % L)); src[k] = { s, g, c, but: -1, t0: t - debut % L }; };
  return {
    // « suite » : les airs qui vont venir, téléchargés à l'avance
    air(i, suite = []) { id = i; file = [i, ...suite]; }, get id() { return id; },
    vivre(st, k = 1) {
      const c = audio.ctx; if (fini) return; for (const i of file) if (!encours.size) preparer(i); if (!c || c.state !== 'running') return; for (const i in src) if (src[i].c !== c) delete src[i];
      const joue = prets.has(id) ? id : null; if (!joue) return;
      // la boîte à musique reprend exactement où en est la berceuse
      if (!src[id]) { const b = id === 'boite' ? src.berceuse : null; lancer(id, b && b.c === c ? c.currentTime - b.t0 : 0); src[id].d = id === 'boite' ? 5 : 2; } for (const i in src) if (i !== id) couper(i, i === 'berceuse' && id === 'boite' ? 7 : 2.4); const q = src[id], but = (NIVEAU[st] ?? .7) * k; if (Math.abs(but - q.but) > .004) { q.g.gain.setTargetAtTime(but, c.currentTime, q.but < 0 ? q.d / 3 : .4); q.but = but; }
    },
    arreter() { fini = true; for (const i in src) couper(i, .4); prets.clear(); },
  };
}
