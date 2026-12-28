// Le son d'« Ouste » : l'air du sentier et celui de la dispute (musique/*.m4a, écrits et joués par orchestre.js), avec des fondus ; et les bruitages, accordés au morceau.
import { audio, midi } from './son.js';
import { DUREES } from './durees.js';
const MARGE = .5, GAMMES = { sentier: [62, 64, 66, 69, 71], dispute: [62, 65, 67, 69, 72] };
export function creerMusique() {
  const tampons = {}, demande = {}; let nom = null, src = null, fini = false, baisse = false, ou = {}, gamme = GAMMES.sentier, serie = 0;
  const note = n => midi(gamme[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5));
  const charger = n => { if (tampons[n] || performance.now() - (demande[n] ?? -1e9) < 6000) return; demande[n] = performance.now(); fetch(new URL(`musique/${n}.m4a`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, non) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(a, ok, non))).then(b => { tampons[n] = b; }).catch(() => { }); };
  const couper = d => { if (!src) return; const { g, s, c } = src; ou[src.nom] = (src.de + c.currentTime - src.t0) % DUREES[src.nom]; src = null; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, d / 4); s.stop(c.currentTime + d * 1.6); } catch { /* déjà arrêté */ } };
  function vivre() {
    const c = audio.ctx; if (fini || !c || !nom) return; for (const n in DUREES) charger(n); if (src && src.c !== c) src = null; if (c.state !== 'running') return; if (src && src.nom !== nom) couper(1.1); if (!tampons[nom]) return;
    if (!src) { const s = c.createBufferSource(), g = c.createGain(), de = nom === 'dispute' ? 0 : ou[nom] || 0; s.buffer = tampons[nom]; s.loop = true; s.loopStart = MARGE; s.loopEnd = MARGE + DUREES[nom]; g.gain.value = 0; s.connect(g).connect(audio.music); s.start(0, MARGE + de); src = { s, g, c, nom, de, t0: c.currentTime, but: -1 }; }
    const but = baisse ? .16 : .74; if (but !== src.but) { src.g.gain.setTargetAtTime(but, c.currentTime, src.but < 0 ? .3 : .2); src.but = but; }
  }
  const horloge = setInterval(vivre, 120);
  const ton = o => audio.ctx && audio.tone({ type: 'sine', ...o }), souffle = o => audio.ctx && audio.noise(o);
  const lame = (f, vol, at = 0, dur = .5) => { ton({ f, dur, vol, at, attack: .006, verb: true }); ton({ f: f * 3.98, dur: .07, vol: vol * .1, at, attack: .004 }); }, bois = (f, vol, at = 0) => { ton({ f: f * 1.25, to: f, dur: .11, vol, at, attack: .003 }); souffle({ dur: .035, vol: vol * .35, type: 'lowpass', f: 900, at, attack: .003 }); }, boum = (f, vol, at = 0, dur = .34) => { ton({ f: f * 1.7, to: f, dur, vol, at, attack: .004, verb: true }); souffle({ dur: .06, vol: vol * .2, type: 'lowpass', f: 500, at, attack: .003 }); }, pouf = (vol, f = 700, dur = .2, at = 0) => souffle({ dur, vol, type: 'lowpass', f, to: f * .35, attack: .012, at });
  const VOIX = { piquou: 150, bougonnet: 190, bouillotte: 125, ronchon: 72 };
  const son = {
    clic() { lame(note(3), .1, 0, .18); }, tour() { lame(note(2), .08, 0, .3); lame(note(5), .08, .07, .4); }, pas() { bois(150 + Math.random() * 40, .05); },
    elan() { souffle({ dur: .5, vol: .06, type: 'bandpass', f: 380, to: 900, q: .8, attack: .15 }); }, monte() { [0, 1, 2, 3, 4, 5, 6].forEach((n, i) => lame(note(n), .07, i * .14, .4)); },
    // l'anneau : 2 parfait, 1 bien, 0 raté ; les réussites d'affilée montent la gamme
    anneau(n) { if (!n) { serie = 0; bois(140, .16); return; } serie = Math.min(7, serie + 1); lame(note(3 + serie), .17); lame(note(5 + serie), .13, .06); if (n > 1) { lame(note(8 + serie), .12, .12, .8); } },
    rire(i) { const b = 300 + i * 40; [0, 1, 2].forEach(k => ton({ f: b * (1.25 - k * .08), to: b * (1 - k * .06), dur: .08, vol: .09, at: k * .075, attack: .012, verb: true })); }, splatch() { pouf(.5, 1300, .3); boum(82, .42); ton({ f: 260, to: 120, dur: .3, vol: .16, at: .04, attack: .01 }); }, plouf() { ton({ f: 210, to: 520, dur: .16, vol: .28, attack: .01, verb: true }); souffle({ dur: .4, vol: .22, type: 'lowpass', f: 1700, to: 400, attack: .01 }); },
    miam() { [4, 5, 7, 9].forEach((n, i) => lame(note(n), .13, i * .09, .8)); }, fete() { [2, 4, 5, 7, 9, 10].forEach((n, i) => lame(note(n), .12, i * .06, .7)); pouf(.2, 1200, .4); }, souffle() { souffle({ dur: 1.1, vol: .07, type: 'lowpass', f: 700, attack: .3 }); }, bulles() { for (let i = 0; i < 6; i++) ton({ f: 260 + i * 60, to: 420 + i * 80, dur: .1, vol: .1, at: i * .07, attack: .012, verb: true }); },
    pop() { ton({ f: 520, to: 900, dur: .07, vol: .2, attack: .004, verb: true }); pouf(.14, 1600, .1); }, grogne(id) { const f = VOIX[id]; for (const [k, at] of [[1, 0], [.86, .2]]) { ton({ f: f * k, to: f * k * .8, type: 'triangle', dur: .24, vol: .22, at, attack: .03, verb: true }); ton({ f: f * k * 2.02, to: f * k * 1.6, dur: .2, vol: .06, at, attack: .03 }); } }, siffle() { ton({ f: 620, to: 900, dur: .7, vol: .05, attack: .2, verb: true }); souffle({ dur: .7, vol: .08, type: 'bandpass', f: 900, to: 1500, q: .8, attack: .25 }); }, boum() { boum(58, .7, 0, .5); pouf(.4, 500, .5); },
    aie() { ton({ f: note(-3), to: note(-5), dur: .24, vol: .17, attack: .02, verb: true }); pouf(.2, 600, .2); }, esquive() { ton({ f: 300, to: 620, dur: .16, vol: .11, attack: .02, verb: true }); }, boude() { [2, 0, -2].forEach((n, i) => ton({ f: note(n - 5), to: note(n - 5) * .96, dur: .36, vol: .16, at: i * .16, attack: .03, verb: true })); },
    content() { [0, 2, 4, 5, 7].forEach((n, i) => lame(note(n + 3), .14, i * .07, .8)); }, victoire() { [0, 2, 4, 5, 4, 5, 7, 10].forEach((n, i) => { lame(note(n), .16, i * .11, 1.1); if (i % 2 === 0) { lame(note(n - 5), .12, i * .11, 1.2); } }); },
  };
  return { son, air(n) { if (n !== nom) serie = 0; nom = n; gamme = GAMMES[n]; vivre(); }, pause(on) { baisse = on; vivre(); }, neuf() { src = null; vivre(); }, arret() { fini = true; clearInterval(horloge); couper(.4); } };
}
