// « Fonce » : les cinq airs (musique/*.m4a, écrits dans airs.js, enregistrés avec orchestre.js), lus en boucle avec des fondus,
// et les bruitages : bois, peau, souffle. Les fruits jouent une petite phrase, toujours accordée à la musique du moment.
import { audio } from './son.js';
import { AIRS, suite } from './airs.js';
const MARGE = .25, DEBUT = .5, ORDRE = Object.keys(AIRS), SUITES = Object.fromEntries(ORDRE.map(i => [i, suite(i)])), midi = n => 440 * 2 ** ((n - 69) / 12);
const NIVEAU = { play: 1.25, intro: .95, end: .85, pause: .26 };
// les dessins mélodiques des rangées de fruits, en marches d'accord
const DESSINS = [[0, 1, 2, 1, 2, 3, 2, 3, 4, 3, 4, 5], [2, 1, 0, 1, 2, 3, 4, 3, 2, 3, 4, 5], [0, 2, 1, 3, 2, 4, 3, 5, 4, 3, 4, 5], [3, 2, 1, 2, 3, 4, 3, 2, 3, 4, 5, 6]];
export function creerMusique() {
  const prets = new Map(), encours = new Set(); let id = 'marche', src = null, fini = false, rate = -1e9, cote = 0, serie = 0, tSerie = -9;
  const suivant = i => ORDRE[(ORDRE.indexOf(i) + 1) % ORDRE.length];
  const preparer = i => { // un air à la fois ; le lieu d'après est prêt d'avance
    if (fini || prets.has(i) || encours.has(i)) return; encours.add(i);
    fetch(new URL(`musique/${i}.m4a`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, non) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(a, ok, non))).then(b => { if (fini) return; prets.set(i, b); for (const k of prets.keys()) if (prets.size > 2 && k !== id && k !== suivant(id)) prets.delete(k); }).catch(() => { rate = performance.now(); }).finally(() => { encours.delete(i); if (fini) return; if (!prets.has(id)) { if (performance.now() - rate > 100) preparer(id); } else if (performance.now() - rate > 100) preparer(suivant(id)); });
  };
  const couper = d => { if (!src) return; const { g, s, c } = src; src = null; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, d / 4); s.stop(c.currentTime + d * 1.5); } catch { } };
  const lancer = d => { const b = prets.get(id), L = SUITES[id].duree, c = audio.ctx, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); couper(d * 1.3); f.type = 'lowpass'; f.frequency.value = 16000; s.buffer = b; s.loop = true; s.loopStart = MARGE; s.loopEnd = MARGE + L; g.gain.value = 0; s.connect(f).connect(g).connect(audio.music); s.start(0, DEBUT); src = { s, g, f, c, id, d, t0: c.currentTime, but: -1, coupe: 0 }; };
  // l'accord que joue l'orchestre en ce moment
  const accord = l => { const S = SUITES[src?.id || l] || SUITES.marche; let t = 0; if (src) t = (src.c.currentTime + .05 - src.t0) * AIRS[src.id].bpm / 60 % S.temps; let a = S.S[0]; for (const x of S.S) if (x[0] <= t) a = x; else break; return a[1]; };
  const marche = (pc, k, bas = 67) => { const L = []; for (let n = bas; L.length < 12; n++) if (pc.includes(n % 12)) L.push(n); return L[Math.max(0, Math.min(11, k))]; };

  /* ── Bruitages ── */
  const c = () => audio.ctx, on = () => !fini && audio.ctx && audio.ctx.state === 'running';
  const sortie = (x = 0, v = 1, verbe = 0) => { const g = c().createGain(); g.gain.value = v * .78; let s = g; if (x && c().createStereoPanner) { const p = c().createStereoPanner(); p.pan.value = x; g.connect(p); s = p; } s.connect(audio.sfx); if (verbe) { const r = c().createGain(); r.gain.value = verbe; s.connect(r).connect(audio.verb); } return g; };
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(v * .001, t + a + d); g.gain.linearRampToValueAtTime(0, t + a + d + .01); };
  const sinus = (o, f, t, a, v, d, vers, quand = d * .6) => { const s = c().createOscillator(), g = c().createGain(); s.type = 'sine'; s.frequency.setValueAtTime(f, t); if (vers) s.frequency.exponentialRampToValueAtTime(vers, t + quand); env(g, t, a, v, d); s.connect(g).connect(o); s.start(t); s.stop(t + a + d + .02); return s; };
  const souffle = (o, t, a, v, d, f0, f1, q = .8, type = 'bandpass') => { const s = c().createBufferSource(), b = c().createBiquadFilter(), g = c().createGain(); s.buffer = audio.noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, t, a, v, d); s.connect(b).connect(g).connect(o); s.start(t, Math.random()); s.stop(t + a + d + .02); };
  // une lame de bois, une cloche douce
  const lame = (n, t, v, x = 0, d = .42) => { const f = midi(n), o = sortie(x, v, .22); sinus(o, f, t, .004, .5, d); sinus(o, f * 3.93, t, .002, .09, d * .22); souffle(o, t, .001, .1, .02, 900, 700, .7); };
  const cloche = (n, t, v, x = 0, d = 1.1) => { const f = midi(n), o = sortie(x, v, .5); sinus(o, f, t, .008, .4, d); sinus(o, f * 2, t, .006, .1, d * .5); };
  const toc = (f, t, v, x = 0, d = .1) => { const o = sortie(x, v, .08); sinus(o, f * 1.5, t, .003, .6, d, f, .03); souffle(o, t, .001, .22, .025, f * 4, f * 3, .8); };
  const B = f => (...a) => { if (on()) try { f(c().currentTime + .002, ...a); } catch { } };
  const monte = (t, l, k0, n, pas, v, d) => { const pc = accord(l); for (let i = 0; i < n; i++) cloche(marche(pc, k0 + i), t + i * pas, v, (i / n - .5) * .5, d); };
  return {
    air(i) { if (id === i && prets.has(i)) return; id = i; if (!encours.size) preparer(i); },
    vivre(st, J, tombe) { // à chaque image : le bon morceau, au bon volume
      const a = audio.ctx; if (fini || !a || a.state !== 'running') return; if (src && src.c !== a) src = null; if (!prets.has(id)) { if (src && src.id !== id) couper(1.6); if (!encours.size && performance.now() - rate > 5000) preparer(id); return; }
      if (!src || src.id !== id) lancer(src ? 1.6 : .6);
      const but = tombe && st === 'play' ? .3 : NIVEAU[st] ?? .7; if (but !== src.but) { src.g.gain.setTargetAtTime(but, a.currentTime, src.but < 0 ? src.d / 3 : tombe ? .08 : .35); src.but = but; }
      const coupe = tombe && st === 'play' || st === 'pause' ? 520 : J?.vol > 0 ? 5200 : 16000; if (coupe !== src.coupe) { src.f.frequency.setTargetAtTime(coupe, a.currentTime, .12); src.coupe = coupe; }
    },
    arreter() { couper(.4); fini = true; prets.clear(); },
    depart: B(t => { souffle(sortie(0, .5), t, .16, .5, .3, 400, 1300); [0, 1, 2].forEach(i => toc(180 + i * 40, t + i * .07, .4)); monte(t, id, 1, 3, .09, .3, .7); }),
    voie: B((t, d) => { cote = (d > 0 || d === 'd' ? 1 : -1) * .35; souffle(sortie(cote, .34), t, .035, .5, .12, 620, 1250, .9); }),
    bord: B(t => { toc(150, t, .5, cote); }),
    saut: B((t, grand) => { const o = sortie(0, grand ? .42 : .3, .1); sinus(o, grand ? 190 : 230, t, .012, .5, grand ? .34 : .2, grand ? 640 : 470); souffle(o, t, .02, .22, .16, 500, 1300); }),
    glisse: B(t => { souffle(sortie(0, .42), t, .04, .5, .42, 1200, 380, .7); }),
    pose: B((t, v, toit) => { const f = Math.min(1, .35 + v * .03); if (toit) { toc(210, t, f * .5); toc(290, t + .03, f * .22); } else { const o = sortie(0, f * .5); sinus(o, 130, t, .004, .6, .12, 66, .06); souffle(o, t, .002, .25, .05, 500, 300, .6); } }),
    pas: B((t, toit) => { cote = -cote || .1; toc(toit ? 260 + Math.random() * 30 : 120 + Math.random() * 14, t, toit ? .13 : .1, cote * .4, .05); }),
    toit: B(t => { monte(t + .03, id, 2, 3, .07, .26, .6); }),
    rebond: B(t => { const o = sortie(0, .55, .2); sinus(o, 150, t, .008, .6, .5, 520, .26); sinus(o, 76, t, .004, .6, .16, 120); monte(t + .06, id, 1, 5, .06, .26, .7); }),
    frole: B(t => { souffle(sortie(cote, .4, .2), t, .05, .45, .2, 500, 1500, 1); cloche(marche(accord(id), 5), t + .05, .2, cote); }),
    dessous: B(t => { souffle(sortie(0, .3), t, .05, .4, .18, 400, 900); lame(marche(accord(id), 0, 60), t + .05, .32); }),
    ecrase: B(t => { const o = sortie(0, .62, .15); sinus(o, 120, t, .003, .8, .2, 52, .09); souffle(o, t, .002, .55, .16, 900, 260, .6, 'lowpass'); for (let i = 0; i < 4; i++) toc(260 + Math.random() * 260, t + .03 + i * .045, .24, Math.random() - .5, .07); }),
    cote: B(t => { toc(130, t, .7, cote, .16); toc(240, t + .06, .3, cote); sinus(sortie(0, .3), 300, t + .05, .02, .4, .28, 180); }),
    eclate: B(t => { const o = sortie(0, .5, .35); sinus(o, 340, t, .003, .7, .1, 900, .06); souffle(o, t, .002, .4, .09, 1500, 700, .7); monte(t + .08, id, 4, 3, .08, .2, .9); }),
    fruit: B((t, l, k, n, ph) => { // une note par fruit : la rangée entière fait une phrase qui finit en haut
      if (t - tSerie > 1.6) serie = 0; serie++; tSerie = t; const D = DESSINS[Math.abs(ph | 0) % DESSINS.length], i = Math.max(0, k | 0), q = D[i % D.length] + (i >= D.length ? 1 : 0), h = marche(accord(l), i === n - 1 ? Math.max(5, q) : q); lame(h, t, .5, (i % 2 ? .15 : -.15)); if (serie % 4 === 0 || i === n - 1) cloche(h, t, .16); }),
    phrase: B((t, l) => { const pc = accord(l); [3, 4, 5, 6].forEach((k, i) => lame(marche(pc, k), t + .1 + i * .085, .38, i * .15 - .2)); cloche(marche(pc, 7), t + .44, .3, 0, 1.6); cloche(marche(pc, 4), t + .44, .2, 0, 1.6); }),
    objet: B((t, k) => { souffle(sortie(0, .4, .3), t, .14, .4, .3, 400, 1500); monte(t, id, 0, 6, .055, .28, .9); if (k === 'melon') { const o = sortie(0, .5); sinus(o, 70, t, .05, .7, .5, 110); } if (k === 'parapluie') souffle(sortie(0, .4), t + .05, .2, .5, .7, 300, 900, .6); }),
    finvol: B(t => { sinus(sortie(0, .3, .2), 420, t, .03, .4, .4, 210); souffle(sortie(0, .3), t, .06, .4, .3, 900, 350); }),
    chute: B((t, dur) => { // bong, dégringolade boisée, puis un basson penaud
      const o = sortie(0, .8, .3); sinus(o, dur ? 150 : 110, t, .003, .8, .34, dur ? 88 : 48, .12); souffle(o, t, .002, .5, .14, 1000, 250, .6, 'lowpass'); if (!dur) for (let i = 0; i < 7; i++) toc(180 + Math.random() * 280, t + .06 + i * (.05 + i * .006), .32 - i * .03, Math.random() - .5, .08);
      const w = c().createPeriodicWave(new Float32Array(6), new Float32Array([0, 1, .55, .3, .14, .06])), q = sortie(0, .34, .3); [[53, .42, .2], [52, .64, .2], [51, .86, .2], [46, 1.1, .55]].forEach(([n, a, d], i) => { const s = c().createOscillator(), g = c().createGain(), b = c().createBiquadFilter(); s.setPeriodicWave(w); b.type = 'lowpass'; b.frequency.value = 620; s.frequency.setValueAtTime(midi(n), t + a); if (i === 3) s.frequency.linearRampToValueAtTime(midi(n - 1.2), t + a + d); g.gain.setValueAtTime(0, t + a); g.gain.linearRampToValueAtTime(.5, t + a + .03); g.gain.setTargetAtTime(0, t + a + d * .7, .06); s.connect(b).connect(g).connect(q); s.start(t + a); s.stop(t + a + d + .5); }); }),
    defi: B(t => { const pc = accord(id); [2, 4, 3, 5].forEach((k, i) => cloche(marche(pc, k), t + i * .11, .3, i * .2 - .3, 1)); }),
    record: B(t => { const pc = accord(id); [0, 1, 2, 3, 4, 5, 6].forEach((k, i) => { lame(marche(pc, k), t + i * .07, .4, i * .12 - .36); if (i > 3) cloche(marche(pc, k), t + i * .07, .28, 0, 1.6); }); }),
    lieu: B(t => { souffle(sortie(0, .5, .4), t, .4, .4, .8, 350, 1300, .6); }),
  };
}
