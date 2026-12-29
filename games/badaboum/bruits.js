// Musique et bruitages de « Badaboum » : une petite fanfare de dessin animé, et un cri rond pour chaque objet.
// Rien de strident : pas de corde pincée, les notes restent dans le médium et tout passe dans un filtre qui retire les aigus.
import { audio, midi, Sequencer } from './son.js';

/* ── Réglages faciles à retoucher ── */
const TEMPO = 112, BALANCE = .3, AIGUS = 3200; // croches chaloupées ; fréquence au-dessus de laquelle le son s'éteint

// une sortie adoucie par bus (« music » ou « sfx »), refaite si le moteur audio change
const sorties = {}; function sortie(nom) { const c = audio.ctx, s = sorties[nom]; if (s?.c === c) return s.f; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = AIGUS; f.Q.value = .4; f.connect(audio[nom]); sorties[nom] = { c, f }; return f; }

/* ── Les instruments ── */
// f : note ; de : demi-tons d'où elle glisse ; a, b : ouverture du filtre au début et à la fin ; vib : tremblement
function souffle(n, { t, dur = .2, vol = .2, type = 'triangle', de = 0, vers = 0, a = 900, b = a, q = .7, vib = 0, attaque = .015, nom = 'music', salle = 0 }) {
  const c = audio.ctx; if (!c) return; t ??= c.currentTime + .005; const o = c.createOscillator(), l = c.createBiquadFilter(), g = c.createGain(), F = midi(n), fin = t + dur; o.type = type; o.frequency.setValueAtTime(midi(n + de), t); if (de) o.frequency.exponentialRampToValueAtTime(F, t + Math.min(.07, dur * .4)); if (vers) { o.frequency.setValueAtTime(F, t + dur * .4); o.frequency.exponentialRampToValueAtTime(midi(n + vers), fin); }
  if (vib) { const v = c.createOscillator(), k = c.createGain(); v.frequency.value = 5.4; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(F * vib, t + Math.min(.25, dur)); v.connect(k).connect(o.frequency); v.start(t); v.stop(fin + .1); }
  l.type = 'lowpass'; l.Q.value = q; l.frequency.setValueAtTime(a, t); l.frequency.linearRampToValueAtTime(b, t + dur * .5); l.frequency.linearRampToValueAtTime(a, fin); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attaque); g.gain.setValueAtTime(vol, t + Math.max(attaque, dur * .55)); g.gain.linearRampToValueAtTime(0, fin); o.connect(l).connect(g).connect(sortie(nom)); if (salle) { const r = c.createGain(); r.gain.value = salle; g.connect(r).connect(nom === 'music' ? audio.salle : audio.verb); } o.start(t); o.stop(fin + .02);
}
// lame de bois : ronde et courte
function bois(n, { t, vol = .2, dur = .32, nom = 'music', salle = .12 } = {}) {
  const c = audio.ctx; if (!c) return; t ??= c.currentTime + .005; for (const [h, v, d] of [[1, 1, dur], [3.9, .13, .05]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = midi(n) * h; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(sortie(nom)); if (h === 1 && salle) { const r = c.createGain(); r.gain.value = salle; g.connect(r).connect(nom === 'music' ? audio.salle : audio.verb); } o.start(t); o.stop(t + d + .02); }
}
const tuba = (n, t, vol = .5, dur = .2) => souffle(n, { t, dur, vol, de: -2, a: 420, b: 650, attaque: .02 });
const clarinette = (n, t, dur, vol = .17) => souffle(n, { t, dur, vol, type: 'square', de: -.6, a: 700, b: 1150, attaque: .018, vib: dur > .3 ? .008 : 0, salle: .15 });
const basson = (n, t, dur, vol = .2) => souffle(n, { t, dur, vol, type: 'sawtooth', de: -1, a: 420, b: 760, attaque: .02 });
const wah = (n, t, dur, vol = .22, nom = 'music') => souffle(n, { t, dur, vol, nom, type: 'sawtooth', de: 1, vers: -1.5, a: 260, b: 950, q: 2.5, vib: .015, attaque: .04, salle: .1 });
const scie = (n, t, dur, vol = .2) => souffle(n, { t, dur, vol, type: 'sine', de: -3, a: 1500, vib: .014, attaque: .05, salle: .4 }); // chant doux et glissant des étoiles
const toc = (t, f = 420, vol = .14) => audio.tone({ f, to: f * .8, type: 'sine', dur: .06, vol, t, bus: sortie('music') });
const balai = (t, vol = .05) => audio.noise({ dur: .05, vol, type: 'bandpass', f: 2200, q: .6, attack: .01, t, bus: sortie('music') });
const caisse = (t, vol = .32) => audio.tone({ f: 105, to: 48, type: 'sine', dur: .14, vol, t, bus: sortie('music') });

/* ── Les bruitages ── */
const S = o => audio.ctx && audio.tone({ type: 'sine', ...o, bus: sortie('sfx') }), N = o => audio.ctx && audio.noise({ type: 'lowpass', ...o, bus: sortie('sfx') }), B = (n, at = 0, vol = .2, dur = .35) => audio.ctx && bois(n, { t: audio.now + .005 + at, vol, dur, nom: 'sfx' });
// une voix : note qui glisse, passée dans deux filtres comme dans une bouche
function voix(notes, dur, bouche, vol = .3, type = 'sawtooth', trem = 0, at = 0) {
  const c = audio.ctx; if (!c) return; const t = c.currentTime + .01 + at, o = c.createOscillator(), g = c.createGain(); o.type = type; notes.forEach((f, i) => i ? o.frequency.linearRampToValueAtTime(f, t + dur * i / (notes.length - 1)) : o.frequency.setValueAtTime(f, t)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.08, dur * .25)); g.gain.setValueAtTime(vol, t + dur * .6); g.gain.linearRampToValueAtTime(0, t + dur);
  if (trem) { const l = c.createOscillator(), k = c.createGain(); l.frequency.value = trem; k.gain.value = notes[0] * .06; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + dur); } for (const [i, f] of bouche.entries()) { const b = c.createBiquadFilter(), v = c.createGain(); b.type = 'bandpass'; b.Q.value = 3; b.frequency.setValueAtTime(f[0], t); b.frequency.linearRampToValueAtTime(f[1] ?? f[0], t + dur); v.gain.value = i ? .4 : 1; o.connect(b).connect(v).connect(g); } g.connect(sortie('sfx')); o.start(t); o.stop(t + dur + .05);
}
const CRIS = {
  canape: () => { S({ f: 150, to: 260, dur: .16, vol: .25 }); S({ f: 230, to: 120, dur: .2, vol: .2, at: .15 }); N({ dur: .3, vol: .12, f: 600, to: 180 }); },
  piano: () => { for (const n of [36, 48, 51, 54, 57, 60]) souffle(n, { dur: 1, vol: .1, a: 1100, b: 400, attaque: .004, nom: 'sfx' }); }, // gros accord maladroit
  vache: () => voix([150, 175, 170, 118], .95, [[300, 640], [800, 1000]], .6),
  gateau: () => { N({ dur: .18, vol: .22, f: 800, to: 180 }); S({ f: 280, to: 95, dur: .18, vol: .28 }); },
  baignoire: () => { for (const at of [0, .17]) voix([330, 420, 290], .14, [[700, 950], [1400]], .3, 'square', 0, at); for (let i = 0; i < 4; i++) S({ f: 200 + i * 60, to: 380 + i * 60, dur: .07, vol: .13, at: .3 + i * .07 }); },
  frigo: () => { S({ f: 82, to: 60, type: 'triangle', dur: .4, vol: .32 }); B(64, .05, .1); B(60, .12, .1); },
  laveuse: () => { for (let i = 0; i < 6; i++) S({ f: i % 2 ? 150 : 210, to: i % 2 ? 110 : 150, dur: .07, vol: .2, at: i * .08 }); },
  elephant: () => voix([200, 310, 390, 340, 280], .75, [[600, 950], [1300, 1600]], .42, 'sawtooth', 18),
  voiture: () => { for (const at of [0, .2]) { voix([233, 233], .13, [[500], [1000]], .3, 'sawtooth', 0, at); voix([294, 294], .13, [[500], [1000]], .24, 'sawtooth', 0, at); } },
  tortue: () => { S({ f: 380, to: 250, dur: .12, vol: .24 }); S({ f: 460, to: 300, dur: .14, vol: .22, at: .14 }); },
  lit: () => { for (let i = 0; i < 4; i++) S({ f: 170 + i * 25, to: 330 - i * 25, type: 'triangle', dur: .1, vol: .2 / (1 + i * .3), at: i * .11 }); },
  hamburger: () => voix([190, 110], .24, [[480, 280], [900, 600]], .36),
  theiere: () => { B(72, 0, .16); B(76, .07, .14); B(74, .14, .12); },
  livres: () => { N({ dur: .1, vol: .3, f: 900, to: 220 }); S({ f: 130, to: 80, dur: .12, vol: .2 }); },
  tele: () => { for (const [i, n] of [60, 67, 64, 72].entries()) B(n, i * .08, .16, .2); },
  tambour: () => { for (const [at, vol] of [[0, .6], [.15, .35], [.24, .4]]) S({ f: 150, to: 58, dur: .3, vol, at }); },
  fromage: () => { for (const at of [0, .13]) voix([520, 640, 500], .1, [[900], [1500]], .2, 'triangle', 0, at); },
  mouton: () => voix([240, 255, 220], .6, [[550, 700], [1300]], .5, 'sawtooth', 8),
};
export const cri = nom => audio.ctx && CRIS[nom]?.();
export const boum = v => { const k = Math.min(1, v / 9); S({ f: 120 + 30 * Math.random(), to: 42, dur: .22 + k * .15, vol: .2 + k * .4 }); N({ dur: .12, vol: .08 + k * .14, f: 500, to: 120 }); };
export const lacher = () => S({ f: 560, to: 190, dur: .42, vol: .12 }); // petit sifflet à coulisse, dans le grave
export const parfait = n => { for (const [i, k] of [0, 4, 7, 12].entries()) B(60 + Math.min(4, n) * 2 + k, i * .06, .22); };
export const perdu = () => { if (!audio.ctx) return; const t = audio.now + .02; wah(57, t, .2, .3, 'sfx'); wah(53, t + .22, .42, .3, 'sfx'); };
export const eclate = () => { N({ dur: .06, vol: .3, type: 'bandpass', f: 900, q: .7 }); S({ f: 420, to: 110, dur: .08, vol: .22 }); };
export const fanfare = grande => { if (!audio.ctx) return; const t = audio.now + .02; (grande ? [53, 57, 60, 65, 60, 65, 69] : [53, 57, 60, 65]).forEach((n, i, l) => { const d = i === l.length - 1 ? .5 : .11; souffle(n, { t: t + i * .12, dur: d, vol: .2, type: 'sawtooth', de: -1, a: 600, b: 1200, nom: 'sfx', salle: .15 }); bois(n + 12, { t: t + i * .12, vol: .14, nom: 'sfx' }); }); };
export const craque = () => { for (let i = 0; i < 8; i++) S({ f: 220 + Math.random() * 160, to: 110, dur: .06, vol: .2, at: i * .07 + Math.random() * .03 }); voix([75, 60, 120], .8, [[240, 450], [600]], .4); if (audio.ctx) for (const [i, n] of [60, 59, 58, 57].entries()) wah(n, audio.now + .25 + i * .3, i === 3 ? .9 : .27, .26, 'sfx'); };

/* ── La musique : une marche de clowns, en fa, avec ses petites notes à côté ── */
// une ligne par phrase, une croche par nombre ; 0 : silence
const A1 = [65, 0, 68, 69, 0, 72, 0, 69, 74, 0, 72, 0, 69, 0, 0, 0, 64, 0, 66, 67, 0, 70, 0, 67, 72, 0, 70, 0, 67, 0, 0, 0, 64, 0, 66, 67, 0, 70, 0, 67, 74, 0, 73, 0, 72, 0, 70, 0, 69, 0, 72, 0, 65, 0, 64, 0, 65, 0, 0, 0, 0, 0, 0, 0];
const B1 = [58, 0, 62, 0, 65, 0, 62, 0, 67, 0, 65, 0, 62, 0, 0, 0, 57, 0, 60, 0, 65, 0, 60, 0, 69, 0, 65, 0, 60, 0, 0, 0, 59, 0, 62, 0, 67, 0, 62, 0, 71, 0, 67, 0, 65, 0, 62, 0, 60, 61, 62, 63, 64, 65, 66, 67, 72, 0, 0, 0, 72, 0, 0, 0];
const ACA = [[41, 57, 60], [41, 57, 60], [36, 58, 64], [36, 58, 64], [36, 58, 64], [36, 58, 64], [41, 57, 60], [41, 57, 60]], ACB = [[46, 58, 62], [46, 58, 62], [41, 57, 60], [41, 57, 60], [43, 59, 65], [43, 59, 65], [36, 58, 64], [36, 58, 64]];
let etage = 0, seq; export const ambiance = n => { etage = n; };
export function musique(on) {
  if (!on) { seq?.stop(); seq = null; return; } if (seq || !audio.ctx) return; const croche = 30 / TEMPO;
  seq = new Sequencer(TEMPO, 2, (n, t0) => {
    const k = n % 8, i = n % 64, mes = i >> 3, partie = (n >> 6) % 4, pont = partie === 2, air = pont ? B1 : A1, a = (pont ? ACB : ACA)[mes], t = t0 + (k % 2 ? croche * BALANCE : 0), m = air[i], arret = pont && mes === 7;
    const long = !air[(i + 1) % 64] && !air[(i + 2) % 64], d = long ? croche * 1.5 : croche * .72;
    if (!arret) { if (k === 0) tuba(a[0], t); if (k === 4) tuba(a[0] + (a[0] > 40 ? -5 : 7), t, .45); if (k === 7 && mes % 2) tuba((pont ? ACB : ACA)[(mes + 1) % 8][0] - 1, t, .32, .12); if (k === 2 || k === 6) for (const q of a.slice(1)) bois(q, { t, vol: .13, dur: .16 }); if (k % 2 === 0) balai(t, k % 4 ? .07 : .035); }
    if (etage && !arret && k % 4 === 0) caisse(t); if (k === 3 || (k === 6 && mes % 4 === 3)) toc(t, k === 3 ? 430 : 340);
    if (m) { if (pont) { basson(m, t, d); if (etage) bois(m + 12, { t, vol: .1 }); } else if (etage < 2) { clarinette(m, t, d); if (partie) bois(m, { t, vol: .16 }); } else if (etage === 2) { bois(m, { t, vol: .3, dur: .5, salle: .4 }); clarinette(m - 12, t, d, .1); } else { scie(m, t, long ? croche * 2.4 : croche * .95); bois(m, { t, vol: .12, dur: .5, salle: .4 }); } }
    if (!pont && mes === 7 && k === 2) wah(60, t, croche * 1.3); if (!pont && mes === 7 && k === 4) wah(partie === 1 ? 55 : 53, t, croche * 2.6); if (!pont && mes % 4 === 1 && k === 5) { bois(65, { t, vol: .14 }); bois(60, { t: t + croche * .8, vol: .14 }); } // le trombone et le marimba répondent
    if (etage > 2 && k === 0) for (const q of a.slice(1)) souffle(q + 12, { t, dur: croche * 8, vol: .025, type: 'sine', a: 1200, attaque: .5, salle: .3 });
  }); seq.start();
}
