// « Patatras » : la musique (musique/*.m4a, écrits et joués par orchestre.js) et les bruitages, ronds et boisés, accordés au morceau.
import { audio, midi } from './son.js';
const DUREES = { matin: 32 * 4 * 60 / 116, couchant: 32 * 4 * 60 / 104, soir: 32 * 4 * 60 / 84 }, MARGE = .25; // la boucle commence un quart de seconde après le début du fichier
const NIVEAU = { play: .8, intro: .75, pause: .22 }, GAMMES = { matin: [67, 69, 71, 74, 76], couchant: [65, 67, 69, 72, 74], soir: [60, 62, 64, 67, 69] };
export function creerMusique() {
  const prets = new Map(), encours = new Set(); let id = 'couchant', src = null, fini = false, rate = -1e9;
  const preparer = i => { if (prets.has(i) || encours.has(i)) return; encours.add(i); fetch(new URL(`musique/${i}.m4a`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, non) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(a, ok, non))).then(b => { prets.set(i, b); for (const k of prets.keys()) if (prets.size > 2 && k !== id) prets.delete(k); }).catch(() => { rate = performance.now(); }).finally(() => { encours.delete(i); if (i !== id && !fini) preparer(id); }); };
  const couper = d => { if (!src) return; const { g, s, c } = src; src = null; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, d / 4); s.stop(c.currentTime + d * 1.5); } catch { } };
  const lancer = d => { const b = prets.get(id), L = DUREES[id], c = audio.ctx, s = c.createBufferSource(), g = c.createGain(); couper(d); s.buffer = b; s.loop = true; s.loopStart = MARGE; s.loopEnd = MARGE + L; g.gain.value = 0; s.connect(g).connect(audio.music); s.start(0, MARGE * 2); src = { s, g, c, id, d, but: -1 }; };
  return {
    air(i) { id = i; if (!encours.size) preparer(i); },
    vivre(st) { // à chaque image : le bon morceau, au bon volume
      const c = audio.ctx; if (fini || !c || c.state !== 'running') return; if (src && src.c !== c) src = null; if (!prets.has(id)) { if (src && src.id !== id) couper(1.2); if (!encours.size && performance.now() - rate > 5000) preparer(id); return; }
      if (!src || src.id !== id) lancer(1.2); const but = NIVEAU[st] ?? .7; if (but !== src.but) { src.g.gain.setTargetAtTime(but, c.currentTime, src.but < 0 ? src.d / 3 : .35); src.but = but; }
    },
    arreter() { fini = true; couper(.4); prets.clear(); },
  };
}

export function creerBruits() {
  let G = GAMMES.couchant, fil = null; const A = audio, h = (a, b) => a + Math.random() * (b - a);
  const gamme = i => G[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5);
  const lame = (n, vol = .2, at = 0) => { const f = midi(n); A.tone({ f, type: 'sine', dur: .55, vol, at, attack: .006, verb: true }); A.tone({ f: f * 2, type: 'sine', dur: .16, vol: vol * .18, at, attack: .005 }); };
  const toc = (f, vol, d = .07) => { A.tone({ f: f * 1.5, to: f, type: 'sine', dur: d, vol, attack: .003 }); A.noise({ dur: .03, vol: vol * .35, type: 'lowpass', f: 1500, attack: .001 }); }; // bois creux
  const sourd = (f, vol, d = .16) => { A.tone({ f, to: f * .5, type: 'sine', dur: d, vol, attack: .004 }); A.noise({ dur: d * .7, vol: vol * .4, type: 'lowpass', f: 520, to: 160, attack: .004 }); };
  // roues et glisse : deux souffles graves tenus en continu
  const fils = () => { if (!A.ctx) return null; if (fil?.c === A.ctx) return fil; const c = A.ctx, mk = (f, q) => { const s = c.createBufferSource(), a = c.createBiquadFilter(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = A.noiseBuf; s.loop = true; a.type = 'bandpass'; a.frequency.value = f; a.Q.value = q; b.type = 'lowpass'; b.frequency.value = 1500; g.gain.value = 0; s.connect(a).connect(b).connect(g).connect(A.sfx); s.start(0, Math.random()); return { s, f: a.frequency, g: g.gain, o: g }; }; return fil = { c, r: mk(190, .6), g: mk(520, 1.1), v: mk(420, .5) }; };
  return {
    ton(m) { G = GAMMES[m]; },
    fond(sol, glisse, v, vol, bois) { const f = fils(); if (!f) return; const t = f.c.currentTime; f.r.g.setTargetAtTime(sol * (bois ? .34 : .26), t, .05); f.r.f.setTargetAtTime((bois ? 130 : 180) + v * 24, t, .06); f.g.g.setTargetAtTime(glisse * .3, t, .03); f.g.f.setTargetAtTime(440 + v * 26 + Math.sin(t * 21) * 60, t, .03); f.v.g.setTargetAtTime(vol * .07, t, .12); },
    joint(v, bois) { toc(bois ? h(170, 200) : h(240, 280), Math.min(.09, .015 + v * .008), .04); },
    pop(f = 0) { toc(330 + f * 60, .42, .08); sourd(150, .16, .09); }, pousse() { A.noise({ dur: .13, vol: .09, type: 'lowpass', f: 700, to: 260, attack: .03 }); },
    flip() { A.noise({ dur: .24, vol: .1, type: 'bandpass', f: 500, to: 1100, q: .7, attack: .06 }); for (let i = 0; i < 3; i++) A.tone({ f: 420 + i * 60, to: 380 + i * 60, type: 'sine', dur: .04, vol: .05, at: .05 + i * .07 }); },
    envol() { A.noise({ dur: .4, vol: .09, type: 'bandpass', f: 380, to: 900, q: .6, attack: .1 }); toc(240, .2); }, saisie() { toc(420, .14, .05); },
    pose(f) { sourd(125, .2 + f * .3, .15); toc(210, .14 + f * .1, .06); }, choc(f) { sourd(120, Math.min(.35, .08 + f * .06), .12); },
    accroche(bois) { toc(bois ? 260 : 340, .32, .1); lame(gamme(5), .06, .01); },
    figure(i) { lame(gamme(Math.min(12, 2 + i)), .13); },
    gagne(n, v) { const k = Math.min(6, n + 1); for (let i = 0; i < k; i++) lame(gamme(3 + i * 2 - (i > 3 ? i - 3 : 0)), .12 + Math.min(.05, v / 4e4), i * .065); },
    record() { [5, 7, 9, 10, 12].forEach((i, k) => { lame(gamme(i), .15, .3 + k * .1); lame(gamme(i - 5), .1, .3 + k * .1); }); },
    chute() { sourd(105, .5, .24); A.tone({ f: 330, to: 98, type: 'sine', dur: .42, vol: .17, attack: .02, at: .03 }); A.tone({ f: 165, to: 60, type: 'triangle', dur: .4, vol: .12, attack: .02, at: .05 }); },
    rebond(f) { const k = Math.min(1, f * .16); sourd(h(85, 110), .12 + k * .25, .14); A.tone({ f: h(180, 210), to: h(260, 300), type: 'sine', dur: .12, vol: .05 + k * .06, attack: .02 }); },
    debout() { A.tone({ f: 210, to: 420, type: 'sine', dur: .16, vol: .1, attack: .02 }); toc(250, .2); }, clic() { lame(gamme(5), .12); lame(gamme(7), .12, .07); }, choix() { lame(gamme(7), .12); },
    couper() { if (fil) { for (const k of ['r', 'g', 'v']) { try { fil[k].s.stop(); } catch { } fil[k].o.disconnect(); } fil = null; } },
  };
}
