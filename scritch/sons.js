// Bruits doux et boisés, calculés sur place : chaque outil a son frottement, chaque objet son choc.
import { audio } from './son.js';
const GAMME = [0, 2, 4, 7, 9], note = n => 261.63 * 2 ** ((GAMME[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12), borne = (v, a, b) => Math.max(a, Math.min(b, v));
// f : hauteur du souffle, q : étroitesse, v : force, g : irrégularité du grain, c : part de corps grave
const FROTTE = { crayon: [1500, .8, .5, .5, .1], feutre: [900, 1.6, .24, .12, .25], craie: [1150, .9, .85, .7, .35], pinceau: [620, .7, .42, .2, .1], aquarelle: [480, .7, .3, .15, .05], gomme: [380, 1.3, .8, .45, .5], eponge: [420, .8, .8, .3, .4], doigt: [520, 1.4, .34, .25, .3], vitre: [760, 7, .55, .2, .05], paillettes: [2100, 1.1, .2, .9, 0] };
export function creerSons() {
  let dernier = 0, chocs = 0, fr = null; const c = () => audio.ctx, pret = () => audio.ctx?.state === 'running' && !audio.muted;
  const sort = (n, pan) => { const x = c(); if (pan && x.createStereoPanner) { const p = x.createStereoPanner(); p.pan.value = borne(pan, -.7, .7); n.connect(p).connect(audio.sfx); } else n.connect(audio.sfx); };
  function onde(f, t, dur, v, { f2 = f, type = 'sine', att = .003, pan = 0 } = {}) { const x = c(), o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur); sort(o.connect(g), pan); o.start(t); o.stop(t + dur + .02); }
  function souffle(t, dur, v, f, q = 1, pan = 0, f2 = f, att = .002) { const x = c(), s = x.createBufferSource(), b = x.createBiquadFilter(), g = x.createGain(); s.buffer = audio.noiseBuf; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2 !== f) b.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur); sort(s.connect(b).connect(g), pan); s.start(t, Math.random() * 1.5); s.stop(t + dur + .02); }
  const S = {
    choc(genre, ton, force, pan = 0) {
      if (!pret()) return; const t = c().currentTime; if (t - dernier > .05) { dernier = t; chocs = 0; } if (++chocs > 4) return; const v = .05 + .28 * force * force, k = 2 ** (ton / 12) * (.96 + Math.random() * .08);
      if (genre === 'verre') { onde(1050 * k, t, .1, v * .45, { pan }); onde(1690 * k, t, .05, v * .16, { pan }); souffle(t, .012, v * .4, 2200, 1, pan); }
      else if (genre === 'mou') { onde(150 * k, t, .11, v, { f2: 90, pan }); souffle(t, .03, v * .3, 400, 1, pan); }
      else if (genre === 'craie') { onde(620 * k, t, .06, v * .7, { f2: 560 * k, pan }); souffle(t, .03, v * .7, 1500, .8, pan); }
      else { onde(330 * k, t, .1, v, { f2: 285 * k, pan }); onde(330 * 2.76 * k, t, .045, v * .35, { pan }); souffle(t, .022, v * .7, 1100 * Math.min(k, 1.7), .8, pan); onde(120, t, .07, v * .45, { pan }); }
    },
    marimba(n, v = .24, dans = 0, pan = 0) { if (!pret()) return; const t = c().currentTime + dans, f = note(n); onde(f, t, .55, v, { pan }); onde(f * 3.93, t, .1, v * .18, { pan }); souffle(t, .014, v * .3, 1200, 1, pan); },
    glisse(a, b, d = .3, v = .15) { if (pret()) onde(a, c().currentTime, d, v, { f2: b, att: .02 }); },
    vent(d = .35, v = .11, f = 380, f2 = 1200) { if (pret()) souffle(c().currentTime, d, v, f, .9, 0, f2, d * .3); },
    papier() { if (!pret()) return; const t = c().currentTime; for (let i = 0; i < 5; i++) souffle(t + i * .055 + Math.random() * .03, .09, .09 - i * .01, 900 + Math.random() * 900, .7, i * .12 - .2); souffle(t, .5, .1, 500, .6, 0, 1100, .16); },
    goutte(n = 4, v = .2) { if (!pret()) return; const t = c().currentTime, f = note(n); onde(f * .7, t, .13, v, { f2: f * 1.55, att: .006 }); },
    eau() { if (!pret()) return; const t = c().currentTime; for (let i = 0; i < 6; i++) { const f = 300 + Math.random() * 480; onde(f, t + i * .075 + Math.random() * .03, .09, .09, { f2: f * 1.7, att: .008 }); } souffle(t, .5, .1, 600, .7, 0, 900, .1); },
    touffe() { if (!pret()) return; const t = c().currentTime; onde(210, t, .12, .2, { f2: 120 }); souffle(t, .08, .1, 500, .8); },
    tampon() { if (!pret()) return; const t = c().currentTime; onde(170, t, .14, .34, { f2: 95 }); souffle(t, .05, .16, 700, .8); onde(note(Math.random() * 5 | 0), t + .03, .3, .09); },
    cric(n) { if (pret()) souffle(c().currentTime, .035, .1, 1300 + n * 120, 1.4); },
    gobe() { if (!pret()) return; const t = c().currentTime; onde(260, t, .1, .2, { f2: 620, att: .01 }); onde(420, t + .17, .16, .2, { f2: 150, att: .01 }); },
    eternue() { if (!pret()) return; const t = c().currentTime; onde(300, t, .3, .12, { f2: 520, att: .15 }); souffle(t + .34, .22, .26, 1100, .7, 0, 500); onde(480, t + .34, .16, .16, { f2: 200 }); },
    ronron() { if (pret()) onde(174, c().currentTime, .5, .07, { f2: 150, att: .2 }); },
    // le frottement continu de l'outil : vitesse (unités par seconde) et pression
    frotter(genre, vit, pression = .5, grain = 1) {
      if (!pret()) return; const x = c(); if (!fr || fr.x !== x) { const s = x.createBufferSource(), b = x.createBiquadFilter(), l = x.createBiquadFilter(), gb = x.createGain(), gl = x.createGain(), g = x.createGain(); s.buffer = audio.noiseBuf; s.loop = true; b.type = 'bandpass'; l.type = 'bandpass'; l.frequency.value = 190; l.Q.value = 1.1; g.gain.value = 0; s.connect(b).connect(gb).connect(g); s.connect(l).connect(gl).connect(g); g.connect(audio.sfx); s.start(); fr = { x, b, gb, gl, g }; }
      if (!genre) { fr.g.gain.setTargetAtTime(0, x.currentTime, .035); return; } const [f, q, v, gr, co] = FROTTE[genre], k = borne(vit / 14, 0, 1), a = v * .2 * Math.sqrt(k) * (.5 + .7 * pression) * (1 - gr * grain * .6 * Math.random()); fr.b.Q.value = q; fr.gb.gain.value = 1; fr.gl.gain.value = co * 1.6; fr.b.frequency.setTargetAtTime(f * (.75 + .6 * k) * (.93 + Math.random() * .14), x.currentTime, .04); fr.g.gain.setTargetAtTime(a, x.currentTime, .018);
    },
  };
  return S;
}
