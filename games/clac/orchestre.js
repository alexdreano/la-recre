// « Clac » : la partition et l'orchestre des quatre airs originaux, un par lieu. Le jeu ne charge pas ce fichier : il a servi à enregistrer musique/*.m4a.
// Chaque air a deux bandes de même durée, jouées ensemble : le calme (pre.m4a) et l'élan (pre-elan.m4a), qui monte quand les animaux se chamaillent.
// Pour refaire un air : dans la console du navigateur, (await import('/games/clac/orchestre.js')).wav('pre') rend les deux fichiers WAV
// (une demi-seconde de marge de chaque côté de la boucle), puis : ffmpeg -i pre.wav -c:a aac -b:a 80k musique/pre.m4a
// Si la durée d'un air change, la recopier dans DUREES de musique.js (partition('pre').duree).
const midi = n => 440 * Math.pow(2, (n - 69) / 12), TAUX = 44100, PI = Math.PI;

/* ── Partitions : ac accords (un par mesure), ch chant et co contrechant (note:durée en temps, r = silence), qui les joue ; nu : nuance du début à la fin ; e : ce qui change dans la bande de l'élan ── */
const PA = 'G4:.5 C5:.5 E5:1 D5:.5 C5:.5 G4:1 A4:.5 C5:.5 E5:1 G5:1.5 E5:.5 F5:1 A5:1 G5:.5 F5:.5 C5:1 D5:1 E5:.5 D5:.5 B4:1 G4:1 G4:.5 C5:.5 E5:1 G5:.5 A5:.5 G5:1 A5:1.5 G5:.5 F5:1 A4:1 D5:.5 E5:.5 F5:1 E5:.5 D5:.5 B4:1 C5:2 r:2', PAc = 'C Am7 F G C/E F Dm7>G7 C', PAo = 'E4:2 G4:2 C4:2 E4:2 A4:2 F4:2 G4:2 B4:2 C5:2 G4:2 F4:2 A4:2 A4:2 G4:2 E4:4';
const FA = 'C5:1 F5:1 A5:1 A5:1.5 G5:.5 F5:1 G5:1 A#5:1 G5:1 E5:2 C5:1 C5:1 F5:1 A5:1 A#5:1.5 A5:.5 G5:1 E5:1 G5:1 A#5:1 A5:2 C5:1 C5:1 F5:1 A5:1 C6:1.5 A5:.5 F5:1 G5:1 B5:1 D5:1 E5:1 G5:1 C5:1 C#5:1 E5:1 A5:1 F5:1.5 E5:.5 D5:1 A#4:1 D5:.5 E5:.5 G5:1 F5:2 r:1', FAc = 'F Dm7 Gm7 C7 F/A A# C7 F F Dm7 G7 C7 A7 Dm7 Gm7>C7 F', FAo = 'A4:3 F4:3 D4:3 E4:3 F4:3 D4:3 G4:3 F4:3 A4:3 F4:3 F4:3 G4:3 G4:3 A4:3 A#4:3 A4:3';
const NA = 'F#5:1.5 E5:.5 D5:1 A4:1 E5:1 C#5:1 A4:1 E5:1 D5:1.5 E5:.5 F#5:1 A5:1 E5:1 C#5:2 r:1 B4:.5 D5:.5 G5:1.5 F#5:.5 D5:1 F#5:1 A5:1.5 F#5:.5 D5:1 E5:1 G5:1 C#5:1 E5:1 D5:3 r:1', NAc = 'D A/C# Bm7 F#m7 G D/F# Em7>A7 D', NAo = 'A4:2 F#4:2 E4:2 A4:2 F#4:2 D4:2 A4:2 F#4:2 G4:2 B4:2 A4:2 F#4:2 G4:2 G4:2 F#4:4';
const LA = 'E5:.5 r:.5 G5:.5 r:.5 F#5:.5 E5:.5 B4:1 C5:1 E5:1 G5:1.5 E5:.5 A5:1 G5:.5 E5:.5 C5:1 E5:1 F#5:1 D#5:1 B4:2 E5:.5 r:.5 G5:.5 r:.5 B5:1 A5:.5 G5:.5 D5:1 G5:1.5 F#5:.5 D5:1 E5:1 C5:1 D#5:1 F#5:1 E5:3 r:1', LAc = 'Em C Am7 B7 Em G/D C>B7 Em', LAo = 'G4:2 B4:2 G4:2 E4:2 E4:2 G4:2 A4:2 F#4:2 G4:2 E4:2 B4:2 G4:2 G4:2 F#4:2 G4:4';
const AIRS = {
  // la prairie : un air qui sautille, avec un nuage qui passe au milieu
  pre: { bpm: 112, tps: 4, parties: [
    { ac: PAc, ch: PA, co: PAo, qui: { clarinette: .95 }, cordes: .45, arpege: .3, nu: [.85, .95], e: { qui: { bois: .5 }, par: { celli: .5 }, basse: 1, danse: .8 } },
    { ac: PAc, ch: PA, co: PAo, qui: { flute: .9 }, par: { clarinette: .35 }, cordes: .6, arpege: .35, e: { qui: { violons: .4 }, par: { celli: .55 }, basse: 1, danse: .85, timbale: .3 } },
    { ac: 'Am7 Em7 F C Dm7 A7 D7 G7', ch: 'E5:1 A5:2 G5:.5 E5:.5 B4:1 G5:2 E5:1 F5:.5 G5:.5 A5:1 C6:1 A5:1 G5:3 E5:1 F5:1 A5:1 D5:1 E5:.5 F5:.5 G5:1 E5:1 C#5:1 E5:1 F#5:1 A5:1 C5:1 D5:1 B4:1 D5:1 F5:1 G5:1', co: 'A4:2 C5:2 B4:2 G4:2 A4:2 F4:2 E4:2 G4:2 D4:2 F4:2 E4:2 G4:2 A4:2 F#4:2 G4:2 B4:2', qui: { violons: .8 }, cordes: .7, arpege: .45, nu: [.85, 1.05], e: { qui: { lames: .3 }, par: { cors: .55 }, cordes: .4, basse: 1, danse: .85, timbale: .4 } },
    { ac: 'F Fm6 C/E A7 Dm7 Dm7/C G7sus4 G7', ch: 'A4:1 C5:1 F5:1.5 E5:.5 D5:1 G#4:1 C5:2 G4:1 C5:1 E5:1.5 D5:.5 C#5:1 E5:1 G5:2 F5:1.5 E5:.5 D5:1 A4:1 C5:1 D5:1 F5:1 A5:1 G5:2 F5:1 D5:1 B4:1 D5:1 E5:1 D5:1', co: 'F4:2 A4:2 F4:2 D4:2 E4:2 G4:2 G4:2 E4:2 D4:2 F4:2 A4:2 F4:2 F4:2 C4:2 D4:2 F4:2', qui: { piano: .85 }, cordes: .75, choeur: .5, perles: .25, nu: [.75, 1], e: { par: { celli: .6 }, basse: .95, danse: .7, arpege: .3 } },
    { ac: PAc, ch: PA, co: PAo, qui: { flute: .7, clarinette: .5 }, par: { cors: .35 }, cordes: .7, arpege: .35, nu: [1.02, .85], e: { qui: { violons: .5, lames: .25 }, par: { celli: .55 }, basse: 1, danse: .9, timbale: .45 } }] },
  // la fête : la valse du manège, au couchant
  fete: { bpm: 156, tps: 3, parties: [
    { ac: FAc, ch: FA, co: FAo, qui: { clarinette: .9, lames: .25 }, cordes: .45, nu: [.85, .95], e: { par: { celli: .5 }, basse: 1, danse: .85 } },
    { ac: FAc, ch: FA, co: FAo, qui: { violons: .75 }, par: { cors: .35 }, cordes: .6, arpege: .3, e: { qui: { flute: .5 }, par: { celli: .5 }, basse: 1, danse: .9, timbale: .35 } },
    { ac: 'A# A#m6 F/A D7 Gm7 C7 F F7 A# A#m6 F/A D7 G7 G7 C7sus4 C7', ch: 'D5:2 F5:1 C#5:2 F5:1 C5:2 A5:1 F#5:2 A5:1 A#5:1 A5:1 G5:1 E5:2 G5:1 F5:1 A5:1 C5:1 D#5:2 C5:1 D5:1 F5:1 A#5:1 G5:2 F5:1 A5:1 F5:1 C5:1 D5:1 F#5:1 C5:1 B4:1 D5:1 F5:1 G5:2 B5:1 C6:2 A#5:1 G5:1 E5:1 C5:1', co: 'F4:3 F4:3 F4:3 A4:3 G4:3 A#4:3 A4:3 A4:3 F4:3 G4:3 F4:3 A4:3 D4:3 F4:3 F4:3 E4:3', qui: { flute: .85 }, cordes: .75, choeur: .4, arpege: .4, nu: [.8, 1.08], e: { qui: { bois: .4 }, par: { celli: .6 }, basse: 1, danse: .8, timbale: .4 } },
    { ac: FAc, ch: FA, co: FAo, qui: { clarinette: .6, violons: .45 }, par: { cors: .35 }, cordes: .7, arpege: .3, nu: [1.02, .85], e: { qui: { flute: .4, lames: .3 }, par: { celli: .55 }, basse: 1, danse: .95, timbale: .45 } }] },
  // la neige : une promenade douce, des flocons au piano
  neige: { bpm: 96, tps: 4, parties: [
    { ac: NAc, ch: NA, co: NAo, qui: { piano: .95 }, cordes: .45, perles: .25, nu: [.85, .95], e: { qui: { lames: .3 }, par: { celli: .5 }, basse: 1, danse: .8 } },
    { ac: NAc, ch: NA, co: NAo, qui: { flute: .85 }, par: { clarinette: .35 }, cordes: .6, arpege: .35, e: { qui: { violons: .4 }, par: { celli: .55 }, basse: 1, danse: .9, timbale: .3 } },
    { ac: 'Bm7 E7 Amaj7 F#m7 G Gm6 D/A A7', ch: 'F#5:1 B5:2 A5:1 G#5:1.5 F#5:.5 E5:1 D5:1 C#5:1 E5:1 G#5:1 A5:1 A5:1.5 F#5:.5 C#5:2 B4:1 D5:1 G5:1 B5:1 A#5:1.5 A5:.5 G5:1 E5:1 F#5:1 A5:1 D5:1 F#5:1 E5:1 G5:1 C#5:1 A4:1', co: 'D4:2 F#4:2 B4:2 G#4:2 E4:2 A4:2 A4:2 F#4:2 D4:2 G4:2 E4:2 D4:2 A4:2 F#4:2 G4:2 E4:2', qui: { violons: .8 }, cordes: .75, choeur: .5, arpege: .4, nu: [.8, 1.08], e: { par: { cors: .55 }, basse: 1, danse: .85, perles: .25, timbale: .35 } },
    { ac: NAc, ch: NA, co: NAo, qui: { piano: .6, flute: .6 }, par: { cors: .35 }, cordes: .7, choeur: .35, nu: [1.02, .85], e: { qui: { violons: .45, lames: .25 }, par: { celli: .55 }, basse: 1, danse: .95, timbale: .4 } }] },
  // la nuit : sur la pointe des pieds, au bord du lac
  nuit: { bpm: 104, tps: 4, parties: [
    { ac: LAc, ch: LA, co: LAo, qui: { clarinette: .95 }, cordes: .4, choeur: .3, nu: [.85, .95], e: { qui: { bois: .5 }, par: { celli: .5 }, basse: 1, danse: .85 } },
    { ac: LAc, ch: LA, co: LAo, qui: { piano: .9 }, par: { clarinette: .35 }, cordes: .6, perles: .2, e: { qui: { violons: .4 }, par: { celli: .55 }, basse: 1, danse: .9, timbale: .35 } },
    { ac: 'Cmaj7 D Bm7 Em7 Am7 D7 Gmaj7 B7', ch: 'G5:2 E5:1 G5:1 F#5:1.5 A5:.5 D5:2 D5:1 F#5:1 B5:1 A5:1 G5:2 E5:1 B4:1 C5:1 E5:1 A5:1 G5:1 F#5:1.5 E5:.5 D5:1 C5:1 B4:1 D5:1 G5:1 B5:1 A5:1 F#5:1 D#5:1 B4:1', co: 'E4:2 G4:2 A4:2 F#4:2 F#4:2 D4:2 E4:2 G4:2 G4:2 E4:2 A4:2 F#4:2 D4:2 F#4:2 D#4:2 F#4:2', qui: { flute: .85 }, cordes: .75, choeur: .5, arpege: .4, nu: [.8, 1.08], e: { par: { cors: .55 }, basse: 1, danse: .8, timbale: .35 } },
    { ac: LAc, ch: LA, co: LAo, qui: { violons: .6, clarinette: .45 }, par: { cors: .35 }, cordes: .7, choeur: .4, nu: [1.02, .85], e: { qui: { piano: .4, lames: .25 }, par: { celli: .55 }, basse: 1, danse: .95, timbale: .45 } }] },
};

/* ── Lecture : notes, accords, conduite des voix ── */
const NOMS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, cl = s => (NOMS[s[0]] + (s[1] === '#' ? 1 : 0)) % 12, haut = s => cl(s) + 12 * (+s.at(-1) + 1);
const GENRES = { '': [0, 4, 7], m: [0, 3, 7], maj7: [0, 4, 7, 11], maj9: [2, 4, 7, 11], m7: [0, 3, 7, 10], m9: [2, 3, 7, 10], m6: [0, 3, 7, 9], 7: [0, 4, 7, 10], 6: [0, 4, 7, 9], sus4: [0, 5, 7], '7sus4': [0, 5, 7, 10] };
function accord(s, av) { // les voix bougent le moins possible d'un accord à l'autre
  const [n, b] = s.split('/'), r = n.match(/^[A-G]#?/)[0], pc = GENRES[n.slice(r.length)].map(i => (cl(r) + i) % 12), L = pc.map(p => { const o = []; for (let k = 50; k <= 71; k++) if (k % 12 === p) o.push(k); return o; }); let best = null, m = 1e9;
  const f = (i, q) => { if (i === L.length) { const t = [...q].sort((x, y) => x - y); let c = 0; for (let j = 0; j < t.length; j++) { c += Math.abs(t[j] - (av[Math.min(j, av.length - 1)])); if (j && t[j] - t[j - 1] < 2) c += 40; } if (t.at(-1) - t[0] > 15) c += 6; if (c < m) { m = c; best = t; } return; } for (const k of L[i]) f(i + 1, [...q, k]); }; f(0, []);
  let g = cl(b || r) + 36; if (g < 38) g += 12; return { v: best, b: g };
}
export function partition(id, elan) {
  const P = AIRS[id], E = [], t1 = 60 / P.bpm; let t = 0, av = [54, 57, 62, 66], g = 11; const h = a => { g = g * 16807 % 2147483647; return (g / 2147483647 - .5) * 2 * a; };
  for (const p0 of P.parties) {
    const p = elan ? { ac: p0.ac, ch: p0.ch, co: p0.co, nu: p0.nu, qui: {}, ...p0.e } : p0;
    const D = P.tps * t1, ms = p.ac.trim().split(/\s+/), ac = ms.flatMap((m, k) => m.split('>').map((s, j, l) => { const a = accord(s, av); av = a.v; return { ...a, s: t + (k + j / l.length) * D, D: D / l.length, tete: !j }; })), fin = t + ms.length * D; 
    const [n0, n1] = p.nu || [1, 1], nu = x => n0 + (n1 - n0) * Math.min(1, Math.max(0, (x - t) / (fin - t)));
    // un chant : il gonfle au milieu de la phrase et respire toutes les quatre mesures
    const voix = (s, qui, octave) => { let u = t; for (const m of s.trim().split(/\s+/)) { const [n, d] = m.split(':'), l = +d * t1, ph = ((u - t) / (4 * D)) % 1, bout = Math.abs(((u + l - t) / (4 * D)) % 1) < .001; if (n !== 'r') for (const q in qui) { const k = haut(n) - (octave && (q === 'celli' || q === 'cors') ? 12 : 0); E.push({ i: q, n: k, t: Math.max(0, u + h(.007)), d: bout ? l * .84 : l, v: qui[q] * nu(u) * (.84 + .16 * Math.sin(ph * PI)) * (1 + h(.05)) }); } u += l; } if (Math.abs(u - fin) > .01) throw new Error(`${id} : voix de ${((u - t) / t1).toFixed(1)} temps, accords de ${((fin - t) / t1).toFixed(1)}`); };
    voix(p.ch, p.qui, true); if (p.par) voix(p.co, p.par, false);
    ac.forEach(({ v, b, s, D, tete }, k) => {
      if (p.cordes) v.forEach((n, j) => E.push({ i: 'nappe', n, t: s, d: D * 1.04, v: p.cordes, x: (j / (v.length - 1) - .5) * 1.3 }));
      if (p.choeur) for (const n of v.slice(-3)) E.push({ i: 'choeur', n, t: s, d: D, v: p.choeur });
      if (p.cor) E.push({ i: 'cor', n: v[1], t: s, d: D * .96, v: p.cor * .55 });
      if (p.basse && !p.danse) { E.push({ i: 'basse', n: b, t: s, d: D * .95, v: p.basse }); }
      if (p.arpege) { const N = [b + 12, ...v.map(n => n)], mo = P.tps === 3 ? [0, 2, 3, 4, 3, 2] : [0, 2, 3, 4, 3, 2, 3, 1]; mo.slice(0, Math.round(D / t1 * 2)).forEach((q, j) => { E.push({ i: 'piano', n: N[Math.min(q, N.length - 1)], t: Math.max(0, s + j * t1 / 2 + h(.008)), d: t1 * 2.2, v: p.arpege * (j ? .42 + h(.05) : .62) }); }); }
      if (p.danse) for (let q = 0; q < Math.round(D / t1); q++) { const fort = P.tps === 3 ? q === 0 : q % 2 === 0; E.push({ i: fort ? 'basse' : 'bois', n: fort ? (q ? (b + 7 > 48 ? b - 5 : b + 7) : b) : v[0], t: s + q * t1, d: t1 * .85, v: fort ? .9 : p.danse * .8 }); if (!fort) v.slice(1).forEach(n => E.push({ i: 'bois', n, t: s + q * t1, d: t1, v: p.danse * .7 })); if (P.tps === 4 && q % 2) E.push({ i: 'bois', n: v.at(-1), t: s + (q + .5) * t1, d: t1, v: p.danse * .5 }); E.push({ i: 'balai', n: 0, t: s + (q + .5) * t1, d: .1, v: p.danse * .35 }, { i: 'balai', n: 0, t: s + q * t1, d: .1, v: p.danse * (fort ? .25 : .7) }); }
      if (p.perles) [0, 1.5, 2.5].forEach((q, j) => { if (q * t1 < D) E.push({ i: 'lames', n: v[(j + k) % v.length] + 12, t: s + (q + .5) * t1, d: t1, v: p.perles * (j ? .7 : 1) }); });
      if (p.timbale && tete && k % 4 === 0) E.push({ i: 'timbale', n: b, t: s, d: 1.6, v: p.timbale }); });
    for (const e of E) if (e.t >= t - .02 && !e.nu) { e.nu = 1; if (!(e.i in p.qui) && !(p.par && e.i in p.par)) e.v *= nu(e.t); } t = fin;
  }
  return { E, duree: t, temps: t1 };
}

/* ── L'orchestre : timbres sombres et ronds, attaques douces ── */
let ir = null; // la salle : une réverbération longue et sombre
function salle(c) {
  if (ir) return ir; ir = c.createBuffer(2, TAUX * 3.4, TAUX); for (let k = 0; k < 2; k++) { const a = ir.getChannelData(k); let l = 0, e = 0; for (let i = TAUX * .018 | 0; i < a.length; i++) { const u = i / a.length, q = .5 * (1 - u) ** 2 + .05; l += ((Math.random() * 2 - 1) - l) * q; a[i] = l * Math.exp(-5.2 * u) * Math.min(1, (i / TAUX - .018) * 40); e += a[i] * a[i]; } const g = 1 / Math.sqrt(e); for (let i = 0; i < a.length; i++) a[i] *= g; } return ir;
}
function orchestre(c) {
  const rev = c.createConvolver(); rev.normalize = false; rev.buffer = salle(c);
  const sortie = c.createGain(), doux = c.createBiquadFilter(), bas = c.createBiquadFilter(), haute = c.createGain(); doux.type = 'highshelf'; doux.frequency.value = 3200; doux.gain.value = -7; bas.type = 'highpass'; bas.frequency.value = 38; sortie.connect(doux).connect(bas).connect(c.destination); haute.gain.value = .55; rev.connect(haute).connect(sortie);
  const onde = L => c.createPeriodicWave(new Float32Array(L.length + 1), new Float32Array([0, ...L]), { disableNormalization: true });
  const W = { marteau: onde([1, .42, .2, .1, .05, .025]), flute: onde([1, .2, .07, .02]), cor: onde([1, .62, .4, .22, .12, .06, .03]), clar: onde([1, .06, .34, .04, .13, .02, .05]), corde: onde(Array.from({ length: 18 }, (_, i) => 1 / (i + 1) ** 1.25)), basse: onde([1, .35, .12, .04]) };
  const bruit = c.createBuffer(1, TAUX, TAUX); { const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const vib = (hz, ct) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.value = ct; o.connect(g); o.start(); return g; }, vibL = [vib(4.7, 5), vib(5.3, 5)];
  const voie = (x, env, niv = 1) => { const p = c.createStereoPanner?.(), g = c.createGain(), r = c.createGain(); g.gain.value = niv; r.gain.value = env; if (p) { p.pan.value = x; g.connect(p); p.connect(sortie); p.connect(r); } else { g.connect(sortie); g.connect(r); } r.connect(rev); return g; };
  const V = { piano: voie(-.12, .55, .3), flute: voie(.22, .75, .17), violons: voie(-.3, .75, .15), celli: voie(.28, .65, .2), cors: voie(.35, .9, .17), cor: voie(.4, .9, .13), clarinette: voie(.12, .6, .15), lames: voie(-.35, .8, .16), bois: voie(-.25, .45, .15), basse: voie(0, .25, .32), balai: voie(.3, .3, .05), timbale: voie(-.1, .8, .32), choeur: voie(0, 1.1, .11), choeurs: voie(0, 1, .22), nappes: [-.65, -.2, .25, .7].map(x => voie(x, .8, .062)) };
  // enveloppe : montée, tenue, chute
  const env = (t, d, a, r, v) => { const g = c.createGain(), p = g.gain; p.setValueAtTime(0, t); p.setTargetAtTime(v, t, a / 3); p.setTargetAtTime(0, Math.max(t + a, t + d), r / 3.5); return g; };
  const osc = (w, f, t, fin, dt = 0) => { const o = c.createOscillator(); typeof w === 'string' ? o.type = w : o.setPeriodicWave(w); o.frequency.value = f; o.detune.value = dt; o.start(t); o.stop(fin); return o; };
  const filtre = (type, f, q = .4) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const vibre = (o, t, hz, ct) => { const l = c.createOscillator(), g = c.createGain(); l.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(ct, t + .55); l.connect(g).connect(o.detune); l.start(t); l.stop(t + 14); };
  const archet = (bus, n, t, d, v, coupe) => { const f = midi(n), g = env(t, d, .2, .5, v), b = filtre('lowpass', coupe); b.frequency.setValueAtTime(coupe * .6, t); b.frequency.setTargetAtTime(coupe, t, .18); for (const dt of [-7, 1, 8]) { const o = osc(W.corde, f, t, t + d + 1, dt); vibre(o, t, 5.1 + dt * .03, 9); o.connect(b); } b.connect(g).connect(bus); };
  const vent = (bus, w, n, t, d, v, a, coupe, ct) => { const f = midi(n), g = env(t, d * .97, a, .28, v), b = filtre('lowpass', coupe), o = osc(w, f, t, t + d + .7); if (ct) vibre(o, t, 4.9, ct); b.frequency.setValueAtTime(f * 1.1, t); b.frequency.setTargetAtTime(coupe, t, a); o.connect(b).connect(g).connect(bus); };
  const J = {
    piano(e) { const f = midi(e.n), T = Math.min(5, Math.max(1.3, e.d * 1.3 + 1.1)), g = c.createGain(), b = filtre('lowpass', 1200), k = Math.min(3200, f * 5); g.gain.setValueAtTime(0, e.t); g.gain.linearRampToValueAtTime(e.v, e.t + .011); g.gain.setTargetAtTime(e.v * .42, e.t + .011, .22); g.gain.setTargetAtTime(0, e.t + Math.max(.35, e.d), .42); b.frequency.setValueAtTime(k, e.t); b.frequency.setTargetAtTime(Math.min(k, f * 1.9), e.t, .3); for (const dt of [-1.6, 1.7]) osc(W.marteau, f, e.t, e.t + T + 1, dt).connect(b); b.connect(g).connect(V.piano); },
    flute(e) { vent(V.flute, W.flute, e.n, e.t, e.d, e.v, .085, 2400, 11); const s = c.createBufferSource(), b = filtre('bandpass', midi(e.n) * 1.5, 1.2), g = env(e.t, e.d * .9, .06, .2, e.v * .045); s.buffer = bruit; s.loop = true; s.start(e.t); s.stop(e.t + e.d + .5); s.connect(b).connect(g).connect(V.flute); },
    clarinette(e) { vent(V.clarinette, W.clar, e.n, e.t, e.d * .9, e.v, .045, 1900, 4); }, cor(e) { vent(V.cor, W.cor, e.n, e.t, e.d, e.v, .3, 780, 3); }, cors(e) { for (const _ of [0]) vent(V.cors, W.cor, e.n, e.t, e.d, e.v, .12, 1150, 5); },
    violons(e) { archet(V.violons, e.n, e.t, e.d, e.v, 1900); }, celli(e) { archet(V.celli, e.n, e.t, e.d, e.v, 1350); },
    nappe(e) { const f = midi(e.n), g = env(e.t, e.d, .75, 1.5, e.v), b = filtre('lowpass', 820 + 340 * e.v); for (const dt of [-11, -4, 5, 12]) { const o = osc(W.corde, f, e.t, e.t + e.d + 2, dt); vibL[dt > 0 ? 1 : 0].connect(o.detune); o.connect(b); } b.connect(g).connect(V.nappes[Math.max(0, Math.min(3, Math.round((e.x + .65) / 1.3 * 3)))]); },
    choeur(e, bus = V.choeur, a = .9) { const f = midi(e.n), g = env(e.t, e.d, a, 1.6, e.v); for (const [F, q, v] of [[430, 2.2, 1], [820, 4, .55], [2300, 6, .06]]) { const b = filtre('bandpass', F, q), k = c.createGain(); k.gain.value = v; b.connect(k).connect(g); for (const dt of [-9, 8]) { const o = osc(W.corde, f, e.t, e.t + e.d + 2, dt); vibL[dt > 0 ? 0 : 1].connect(o.detune); o.connect(b); } } g.connect(bus); }, choeurs(e) { J.choeur(e, V.choeurs, .25); },
    lames(e) { const f = midi(e.n); for (const [m, v, T] of [[1, 1, .8], [4, .07, .12]]) { const g = c.createGain(); g.gain.setValueAtTime(0, e.t); g.gain.linearRampToValueAtTime(e.v * v, e.t + .008); g.gain.setTargetAtTime(0, e.t + .008, T); osc('sine', f * m, e.t, e.t + T * 6).connect(g).connect(V.lames); } },
    bois(e) { const f = midi(e.n), g = c.createGain(); g.gain.setValueAtTime(0, e.t); g.gain.linearRampToValueAtTime(e.v * .6, e.t + .009); g.gain.setTargetAtTime(0, e.t + .009, .12); osc(W.flute, f, e.t, e.t + .9).connect(g).connect(V.bois); },
    basse(e) { const g = env(e.t, e.d, .07, .3, e.v), b = filtre('lowpass', 420); osc(W.basse, midi(e.n), e.t, e.t + e.d + .8).connect(b).connect(g).connect(V.basse); },
    balai(e) { const s = c.createBufferSource(), b = filtre('bandpass', 1700, .5), g = env(e.t, .03, .02, .11, e.v); s.buffer = bruit; s.start(e.t, (e.t * 7.3) % .8); s.stop(e.t + .25); s.connect(b).connect(g).connect(V.balai); },
    timbale(e) { const g = c.createGain(), o = osc('sine', midi(e.n) * 1.06, e.t, e.t + 2.6); g.gain.setValueAtTime(0, e.t); g.gain.linearRampToValueAtTime(e.v, e.t + .012); g.gain.setTargetAtTime(0, e.t + .02, .42); o.frequency.setTargetAtTime(midi(e.n), e.t, .05); o.connect(g).connect(V.timbale); },
  };
  return J;
}
// joue le morceau hors du temps, tronçon par tronçon (bien plus rapide), puis replie la fin de la résonance sur le début : la boucle ne s'entend pas
export async function enregistrer(id, elan) {
  const { E, duree } = partition(id, elan), n = Math.round(duree * TAUX), C = window.OfflineAudioContext || window.webkitOfflineAudioContext, b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: TAUX }), D = [b.getChannelData(0), b.getChannelData(1)], PAS = 4, k = Math.ceil(duree / PAS);
  for (let i = 0; i < k; i++) {
    const L = E.filter(e => e.t >= i * PAS && e.t < (i + 1) * PAS); if (!L.length) continue; const c = new C(2, Math.ceil((Math.max(...L.map(e => e.t + e.d)) - i * PAS + 4.4) * TAUX), TAUX), J = orchestre(c); for (const e of L) J[e.i]({ ...e, t: e.t - i * PAS });
    const r = await new Promise((ok, non) => { c.oncomplete = e => ok(e.renderedBuffer); c.startRendering()?.catch?.(non); }), o = Math.round(i * PAS * TAUX); for (let q = 0; q < 2; q++) { const s = r.getChannelData(q), d = D[q]; for (let j = 0, m = o; j < s.length; j++) { d[m] += s[j]; if (++m >= n) m = 0; } } await new Promise(ok => setTimeout(ok, 0));
  }
  return b;
}

// les deux bandes, au même niveau : ensemble, elles ne saturent jamais
export async function wav(id) {
  const L = await Promise.all([enregistrer(id), enregistrer(id, true)]), [a, b] = L.map(q => [q.getChannelData(0), q.getChannelData(1)]); let max = 0;
  for (let k = 0; k < 2; k++) for (let i = 0; i < a[k].length; i++) max = Math.max(max, Math.abs(a[k][i]), Math.abs(a[k][i] + b[k][i])); for (const D of [a, b]) for (const d of D) for (let i = 0; i < d.length; i++) d[i] *= .84 / max; return L.map(fichier);
}
function fichier(b) {
  const n = b.length, m = TAUX / 2, T = n + 2 * m, v = new DataView(new ArrayBuffer(44 + T * 4)), D = [b.getChannelData(0), b.getChannelData(1)], mot = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); mot(0, 'RIFF'); v.setUint32(4, 36 + T * 4, true); mot(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, TAUX, true); v.setUint32(28, TAUX * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); mot(36, 'data'); v.setUint32(40, T * 4, true);
  for (let i = 0; i < T; i++) for (let k = 0; k < 2; k++) v.setInt16(44 + i * 4 + k * 2, Math.max(-1, Math.min(1, D[k][(i - m + n) % n])) * 32767, true); return new Blob([v], { type: 'audio/wav' });
}
