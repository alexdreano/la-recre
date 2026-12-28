// Le son de « Clac » : un morceau par lieu (musique/*.m4a, écrits et joués par orchestre.js), en deux bandes jouées ensemble : le calme quand on choisit, l'élan quand ça se chamaille. Et les bruitages, accordés au morceau.
import { audio, midi } from './son.js';
export const DUREES = { pre: 85.7142857, fete: 73.8461538, neige: 80, nuit: 73.8461538 }, MARGE = .5; // la boucle commence une demi-seconde après le début du fichier
const GAMMES = { pre: [60, 62, 64, 67, 69], fete: [65, 67, 69, 72, 74], neige: [62, 64, 66, 69, 71], nuit: [64, 67, 69, 71, 74] };

export function creerMusique() {
  const tampons = {}, demande = {}, ou = {}; let nom = null, src = null, fini = false, baisse = false, elan = 0, gamme = GAMMES.pre, monte = 0, dernier = 0;
  const note = n => midi(gamme[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5));
  const lire1 = n => fetch(new URL(`musique/${n}.m4a`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, non) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(a, ok, non)));
  const charger = n => { if (tampons[n] || performance.now() - (demande[n] ?? -1e9) < 6000) return; demande[n] = performance.now(); Promise.all([lire1(n), lire1(n + '-elan')]).then(b => { for (const k in tampons) if (k !== nom) { delete tampons[k]; demande[k] = -1e9; } tampons[n] = b; }).catch(() => { }); };
  const couper = d => { if (!src) return; const { g, s, c } = src, D = DUREES[src.nom]; ou[src.nom] = (src.de + c.currentTime - src.t0) % D; src = null; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, d / 4); s.forEach(q => q.stop(c.currentTime + d * 1.6)); } catch { /* déjà arrêté */ } };
  function vivre() {
    const c = audio.ctx; if (fini || !c || !nom) return; if (src && src.c !== c) src = null; if (c.state !== 'running') return; if (src && src.nom !== nom) couper(.9); if (!tampons[nom]) return charger(nom);
    if (!src) { const de = ou[nom] || 0, t = c.currentTime + .05, g = c.createGain(), h = c.createGain(), s = tampons[nom].map(b => { const o = c.createBufferSource(); o.buffer = b; o.loop = true; o.loopStart = MARGE; o.loopEnd = MARGE + DUREES[nom]; o.start(t, MARGE + de); return o; }); g.gain.value = 0; h.gain.value = elan; s[0].connect(g); s[1].connect(h).connect(g); g.connect(audio.music); src = { s, g, h, c, nom, de, t0: t, but: -1, e: elan }; }
    const but = baisse ? .18 : .74; if (but !== src.but) { src.g.gain.setTargetAtTime(but, c.currentTime, .3); src.but = but; } if (elan !== src.e) { src.h.gain.setTargetAtTime(elan, c.currentTime, elan > src.e ? .35 : .8); src.e = elan; }
  }
  const horloge = setInterval(vivre, 120);

  /* ── Timbres : bois, feutre et carton, tout en rondeur ── */
  const ton = o => audio.tone({ type: 'sine', ...o }), souffle = o => audio.noise(o);
  const lame = (f, vol, at = 0, dur = .5) => { ton({ f, dur, vol, at, attack: .006, verb: true }); ton({ f: f * 3.98, dur: .07, vol: vol * .1, at, attack: .004 }); }, bois = (f, vol, at = 0) => { ton({ f: f * 1.25, to: f, dur: .11, vol, at, attack: .003 }); souffle({ dur: .035, vol: vol * .35, type: 'lowpass', f: 900, at, attack: .003 }); };
  const boum = (f, vol, at = 0, dur = .34) => { ton({ f: f * 1.7, to: f, dur, vol, at, attack: .004, verb: true }); souffle({ dur: .06, vol: vol * .2, type: 'lowpass', f: 500, at, attack: .003 }); }, pouf = (vol, f = 700, dur = .2, at = 0) => souffle({ dur, vol, type: 'lowpass', f, to: f * .35, attack: .012, at }), voix = (a, b, dur, vol, at = 0) => ton({ f: a, to: b, dur, vol, at, attack: .03, verb: true });
  // la carte claque : un coup de bois sec, puis la figurine sort sur une note
  const clac = n => { souffle({ dur: .045, vol: .34, type: 'bandpass', f: 1250, q: .7, attack: .002 }); bois(330, .42); boum(120, .22); lame(note(n), .15, .11); lame(note(n + 2), .1, .19); };
  const P = {
    pluie() { for (let i = 0; i < 7; i++) bois(420 + (i * 97) % 260, .13, .3 + i * .055); }, rebond() { for (let i = 0; i < 3; i++) voix(260 + i * 60, 520 + i * 90, .16, .15, i * .22); }, soin() { [4, 6, 8].forEach((n, i) => lame(note(n), .12, .2 + i * .09, .7)); }, serie() { for (let i = 0; i < 3; i++) boum(150 + i * 26, .3, .2 + i * .15, .16); }, peau() { voix(620, 190, .4, .13, .4); },
    chipe() { voix(700, 960, .09, .08); voix(760, 1040, .1, .08, .12); }, carapace() { bois(230, .32, .2); bois(170, .28, .3); }, ruse() { souffle({ dur: .3, vol: .12, type: 'bandpass', f: 500, to: 1500, q: .9, attack: .08 }); }, gouter() { for (let i = 0; i < 3; i++) bois(200 + (i % 2) * 40, .2, .15 + i * .12); lame(note(6), .1, .5); }, barrage() { for (let i = 0; i < 4; i++) bois(240 + (i % 2) * 70, .26, .1 + i * .08); }, bond() { voix(150, 420, .45, .2); boum(70, .5, .5); },
    berce() { for (let i = 0; i < 5; i++) voix(330 + (i % 2) * 22, 318, .09, .11, i * .08); }, vague() { souffle({ dur: .7, vol: .2, type: 'lowpass', f: 500, to: 1500, attack: .25 }); voix(200, 480, .3, .1, .35); }, hou() { voix(330, 345, .16, .2); voix(350, 300, .42, .22, .22); }, glisse() { voix(900, 380, .5, .08); souffle({ dur: .45, vol: .1, type: 'bandpass', f: 1500, to: 600, q: .8, attack: .05 }); }, calin() { voix(180, 240, .3, .18); pouf(.3, 700, .3, .42); boum(82, .35, .45); },
    danse() { [2, 4, 5, 7, 9].forEach((n, i) => lame(note(n), .11, i * .08, .4)); }, lait() { voix(190, 165, .55, .22); }, sieste() { voix(110, 90, .35, .2); [2, 5, 7].forEach((n, i) => lame(note(n), .12, .45 + i * .07)); }, abri() { [0, 2, 4, 7].forEach((n, i) => voix(note(n), note(n), .7, .07, i * .04)); }, trompe() { voix(230, 300, .16, .22); voix(300, 330, .4, .24, .17); },
  };
  return {
    lieu(n) { nom = n; gamme = GAMMES[n]; charger(n); vivre(); }, get etat() { return { nom, joue: !!src, elan, pret: Object.keys(tampons) }; }, elan(v) { elan = v; monte = 0; vivre(); },
    // ce qui se passe sur la table ; moi : est-ce mon camp qui agit ?
    jeu(e, moi) {
      if (!audio.ctx) return; const t = performance.now();
      if (e.q === 'touche') { if (t - dernier < 45) return; dernier = t; if (e.abri) return bois(260, .16); pouf(e.gros ? .5 : .2, 800, e.gros ? .3 : .12); boum(e.gros ? 74 : moi ? 128 : 104, e.gros ? .5 : .2, 0, .16); if (moi) { monte = (monte + 1) % 10; lame(note(monte), .055, .01, .3); } }
      if (e.q === 'pouvoir') P[e.p]?.(); if (e.q === 'fige') { ton({ f: 520, to: 470, dur: .3, vol: .06, attack: .02, verb: true }); } if (e.q === 'force') [3, 5, 8].forEach((n, i) => lame(note(n), .1, i * .06)); if (e.q === 'releve') { voix(420, 700, .2, .14); voix(700, 480, .3, .12, .2); }
      if (e.q === 'dodo') { voix(note(moi ? -1 : 3), note(moi ? -3 : 1), .5, .13); pouf(.16, 500, .35, .1); }
    },
    clac, bruit(q, n = 0) { if (!audio.ctx) return; if (q === 'clic') lame(note(3), .1, 0, .18); if (q === 'non') { bois(180, .25); bois(150, .25, .1); } if (q === 'donne') for (let i = 0; i < n; i++) { souffle({ dur: .07, vol: .13, type: 'bandpass', f: 1000, to: 1600, q: .8, at: i * .1, attack: .015 }); bois(300 + i * 30, .1, i * .1 + .05); } if (q === 'etoile') [2, 4, 7, 9].forEach((k, i) => lame(note(k), .15, i * .07, .7)); if (q === 'echange') { bois(280, .22); bois(340, .2, .07); } if (q === 'famille') [0, 2, 4].forEach((k, i) => voix(note(k + 5), note(k + 5), .5, .08, .25 + i * .06));
      if (q === 'depart') { boum(80, .5); [0, 2, 5, 7].forEach((k, i) => lame(note(k), .13, i * .05)); } if (q === 'gagne') [0, 2, 4, 5, 7].forEach((k, i) => { lame(note(k), .16, i * .09, .8); lame(note(k - 5), .1, i * .09, .8); }); if (q === 'perdu') [2, 1, 0, -3].forEach((k, i) => voix(note(k - 5), note(k - 5) * .97, .45, .18, i * .17)); if (q === 'match') [0, 2, 4, 5, 4, 5, 7, 10].forEach((k, i) => { lame(note(k), .16, i * .11, 1.1); if (i % 2 === 0) lame(note(k - 5), .12, i * .11, 1.2); }); if (q === 'carte') { pouf(.12, 900, .3); [4, 5, 7, 9, 12].forEach((k, i) => lame(note(k), .12, .1 + i * .08, .9)); } if (q === 'rideau') souffle({ dur: .4, vol: .09, type: 'bandpass', f: 400, to: 1100, q: .7, attack: .12 }); },
    pause(on) { baisse = on; vivre(); }, neuf() { src = null; vivre(); }, arret() { fini = true; clearInterval(horloge); couper(.4); },
  };
}
