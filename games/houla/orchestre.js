// « Houla ! » : la partition et l'orchestre des six morceaux originaux (`air` dans rust/jeu.js dit quel plateau joue lequel). Le jeu ne charge pas ce fichier : il a servi à enregistrer musique/*.m4a. L'orchestre est celui de « Boing ».
// Pour refaire un morceau : dans la console du navigateur, (await import('/games/houla/orchestre.js')).wav('clairiere') rend un fichier WAV
// (une demi-seconde de marge de chaque côté de la boucle), puis : ffmpeg -i clairiere.wav -c:a aac -b:a 128k games/houla/musique/clairiere.m4a
// Si la durée d'un morceau change, la recopier dans DUREES de musique.js (partition('clairiere').duree).
const midi = n => 440 * Math.pow(2, (n - 69) / 12), TAUX = 44100, PI = Math.PI;

/* ── Partitions : accords (un par mesure, « > » en partage une), chant (note:durée en temps, r = silence), contre-chant (co, joué par qc), puis qui joue ── */
const C1c = 'F C/E Dm7 A#maj7 F/A Gm7 C7 F', C1 = 'C5:1 F5:.5 G5:.5 A5:1.5 F5:.5 G5:1 E5:.5 F5:.5 G5:2 F5:1 A5:.5 C6:.5 D6:1.5 C6:.5 A#5:1 A5:.5 G5:.5 F5:2 C5:1 F5:.5 G5:.5 A5:1 C6:1 D6:1 A#5:1 G5:1.5 A5:.5 G5:1 E5:1 C5:1 E5:1 F5:3 r:1', C1o = 'A4:2 C5:2 G4:4 F4:2 A4:2 D5:2 A#4:2 C5:4 A#4:2 D5:2 E4:2 G4:2 A4:4';
const P1c = 'Dmaj7 Bm7 Em7 A7 F#m7 Bm7 Em7>A7 D', P1 = 'F#5:1.5 E5:.5 D5:1 A4:1 B4:1.5 D5:.5 F#5:2 G5:1.5 F#5:.5 E5:1 B4:1 C#5:1.5 E5:.5 G5:2 A5:1.5 G5:.5 F#5:1 C#5:1 D5:1.5 F#5:.5 B5:2 G5:1 E5:1 C#5:1 E5:1 D5:3 r:1', P1o = 'A4:4 F#4:4 G4:4 E4:4 A4:4 B4:4 G4:2 A4:2 F#4:4';
const N1c = 'C Em7 Fmaj7 C/E Dm7 G7 Am7 G7 C Em7 Fmaj7 C/E Dm7 G7 C C', N1 = 'G5:2 E5:1 B5:2 G5:1 A5:1 C6:1 A5:1 G5:3 F5:1 A5:1 D6:1 B5:2 G5:1 C6:1 B5:1 A5:1 G5:3 G5:2 E5:1 B5:2 G5:1 A5:1 C6:1 E6:1 D6:2 C6:1 A5:1 F5:1 D5:1 B4:1 D5:1 G5:1 C5:3 C5:2 r:1', N1o = 'E4:3 G4:3 A4:3 C5:3 A4:3 B4:3 C5:3 B4:3 E4:3 G4:3 A4:3 C5:3 A4:3 B4:3 G4:3 E4:2 r:1';
const J1c = 'G D/F# Em7 C G/B Am7 D7 G', J1 = 'B5:.5 A5:.5 G5:1 D5:1 G5:1 A5:1 F#5:1 D5:2 G5:.5 F#5:.5 E5:1 B4:1 E5:1 G5:1 E5:1 C5:2 D5:1 G5:1 B5:1.5 A5:.5 C6:1 A5:1 E5:1 A5:1 F#5:1 A5:1 D6:1 C6:1 B5:3 r:1', J1o = 'D5:4 A4:4 B4:4 C5:2 E5:2 D5:4 C5:4 A4:2 F#4:2 G4:3 r:1';
const D1c = 'Dm C Dm A#maj7 Gm7 Dm/F A7sus4 A7', D1 = 'D5:1.5 E5:.5 F5:1 A5:1 G5:1.5 F5:.5 E5:2 F5:1 D5:1 A4:1 D5:1 F5:1.5 A5:.5 D6:2 A#5:1.5 A5:.5 G5:1 D5:1 F5:1 A5:1 D5:2 E5:1 G5:1 D5:1 E5:1 C#5:3 r:1', D1o = 'A4:4 G4:4 A4:4 F4:2 A4:2 D5:4 A4:4 A4:4 G4:3 r:1';
const S1c = 'Fmaj7 G/F Em7 Am7 Dm7 G7 C C', S1 = 'C6:2 A5:1 E5:1 D6:2 B5:1 G5:1 B5:1.5 G5:.5 E5:2 C6:1 A5:1 E5:2 F5:1 A5:1 D6:1.5 C6:.5 B5:1 G5:1 D5:1 F5:1 E5:3 G5:1 C5:3 r:1', S1o = 'A4:4 B4:4 G4:4 E4:2 A4:2 F4:4 G4:2 B4:2 G4:4 E4:3 r:1';
const AIRS = {
  // le potager : on trotte entre les choux
  potager: { bpm: 120, tps: 4, parties: [
    { ac: J1c, ch: J1, qui: { bois: .9, clarinette: .55 }, cordes: .35, basse: .8, danse: .5 },
    { ac: J1c, ch: J1, qui: { flute: .8, lames: .2 }, co: J1o, qc: { celli: .55 }, cordes: .55, basse: .9, danse: .55 },
    { ac: 'Em B7/D# Em7/D A7/C# C G/B Am7 D7', ch: 'E5:1 G5:1 B5:2 A5:1 F#5:1 D#5:2 G5:1.5 F#5:.5 E5:1 B4:1 C#5:1 E5:1 A5:2 G5:1 E5:1 C5:1 E5:1 D5:1 G5:1 B5:2 C6:1.5 B5:.5 A5:1 E5:1 F#5:1 A5:1 D6:2', qui: { violons: .65, celli: .55 }, cordes: .85, arpege: .5, basse: .95, cor: .5 },
    { ac: J1c, ch: J1, qui: { clarinette: .55, violons: .4, lames: .22 }, co: J1o, qc: { celli: .6 }, cordes: .75, basse: .95, danse: .55, cor: .4 }] },
  // le désert : une caravane, le vent sur les dunes
  desert: { bpm: 100, tps: 4, parties: [
    { ac: D1c, ch: D1, qui: { clarinette: .8 }, cordes: .45, basse: .8, danse: .45 },
    { ac: D1c, ch: D1, qui: { flute: .75, lames: .25 }, co: D1o, qc: { celli: .6 }, cordes: .6, basse: .9, danse: .5 },
    { ac: 'F C/E Dm7 A#maj7 F/A Gm7 C7 A7', ch: 'A5:1.5 G5:.5 F5:1 C5:1 G5:2 E5:2 F5:1 A5:1 D6:1.5 C6:.5 A#5:1 A5:1 F5:2 C6:1.5 A5:.5 F5:1 A5:1 A#5:1 G5:1 D5:2 E5:1 G5:1 A#5:1 G5:1 A5:1 E5:1 C#5:2', qui: { violons: .65, celli: .55 }, cordes: .85, arpege: .5, basse: .9, cor: .5 },
    { ac: D1c, ch: D1, qui: { clarinette: .5, violons: .45 }, co: D1o, qc: { celli: .65 }, cordes: .75, basse: .95, danse: .5, cor: .4 }] },
  // les étoiles : on flotte
  etoiles: { bpm: 84, tps: 4, parties: [
    { ac: S1c, ch: S1, qui: { lames: .5, piano: .6 }, cordes: .45, choeur: .45, basse: .6, perles: .12 },
    { ac: 'Am7 Em7 Fmaj7 C/E Dm7 A7/C# Dm7 G7', ch: 'A5:1 C6:1 E6:2 D6:1 B5:1 G5:2 A5:1.5 C6:.5 F5:2 G5:3 E5:1 F5:1 A5:1 D6:2 C#6:1 A5:1 E5:2 D5:1 F5:1 A5:1 C6:1 B5:2 G5:2', qui: { violons: .65, celli: .55 }, cordes: .9, arpege: .5, basse: .9, cor: .5, choeur: .4 },
    { ac: S1c, ch: S1, qui: { flute: .75, lames: .28 }, co: S1o, qc: { celli: .65 }, cordes: .75, arpege: .4, basse: .85, choeur: .5 }] },
  // la clairière au matin : la bille se promène, le nez au vent
  clairiere: { bpm: 112, tps: 4, parties: [
    { ac: C1c, ch: C1, qui: { clarinette: .8, lames: .22 }, cordes: .35, basse: .8, danse: .5 },
    { ac: C1c, ch: C1, qui: { flute: .85, lames: .15 }, co: C1o, qc: { celli: .55 }, cordes: .55, basse: .9, danse: .5 },
    { ac: 'Dm7 G7/B C Am7 A#maj7 C/A# Am7>D7 Gm7>C7', ch: 'D5:1 F5:1 A5:1.5 G5:.5 F5:1 D5:1 B4:2 C5:1 E5:1 G5:1.5 A5:.5 G5:1 E5:1 C5:2 D5:1 F5:1 A#5:1.5 A5:.5 G5:1 E5:1 C6:2 A5:1 C6:1 F#5:1 A5:1 G5:1 A#5:1 E5:1 G5:1', qui: { violons: .7, celli: .55 }, cordes: .85, arpege: .5, basse: .95, cor: .5 },
    { ac: C1c, ch: C1, qui: { clarinette: .55, violons: .45, lames: .25 }, co: C1o, qc: { celli: .6 }, cordes: .75, basse: .95, danse: .55, cor: .4 }] },
  // la plage au couchant : un balancement de hamac
  plage: { bpm: 96, tps: 4, parties: [
    { ac: P1c, ch: P1, qui: { lames: .75 }, cordes: .4, basse: .8, danse: .45 },
    { ac: P1c, ch: P1, qui: { flute: .75, lames: .3 }, co: P1o, qc: { celli: .5 }, cordes: .6, basse: .9, danse: .5 },
    { ac: 'Gmaj7 A/G F#m7 Bm7 Em7 A7 D D7', ch: 'B5:2 A5:1 G5:1 A5:1.5 G5:.5 E5:2 A5:2 F#5:1 E5:1 F#5:1.5 E5:.5 D5:2 G5:1 B5:1 D6:1.5 B5:.5 C#6:1 A5:1 E5:1 G5:1 F#5:3 r:1 F#5:1 A5:1 C6:2', qui: { violons: .65, clarinette: .4 }, cordes: .85, arpege: .5, basse: .9, cor: .45 },
    { ac: P1c, ch: P1, qui: { lames: .5, violons: .4 }, co: P1o, qc: { celli: .6 }, cordes: .75, basse: .95, danse: .5, cor: .4 }] },
  // la neige, le soir : une valse de boîte à musique
  neige: { bpm: 104, tps: 3, parties: [
    { ac: N1c, ch: N1, qui: { lames: .6, piano: .5 }, cordes: .4, choeur: .4, basse: .6, perles: .12 },
    { ac: 'Am Em/G Fmaj7 C/E Dm7 Am/C Fmaj7 G7', ch: 'C6:2 A5:1 B5:2 G5:1 A5:2 F5:1 G5:3 F5:1 E5:1 D5:1 E5:2 A5:1 C6:1 A5:1 F5:1 G5:3', qui: { violons: .65, celli: .55 }, cordes: .9, arpege: .45, basse: .9, cor: .45, choeur: .35 },
    { ac: N1c, ch: N1, qui: { flute: .75, lames: .35 }, co: N1o, qc: { celli: .6 }, cordes: .75, danse: .45, basse: .9, choeur: .5 }] },
};

/* ── Lecture : notes, accords, conduite des voix ── */
const NOMS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, cl = s => (NOMS[s[0]] + (s[1] === '#' ? 1 : 0)) % 12, haut = s => cl(s) + 12 * (+s.at(-1) + 1);
const GENRES = { '': [0, 4, 7], m: [0, 3, 7], maj7: [0, 4, 7, 11], maj9: [2, 4, 7, 11], m7: [0, 3, 7, 10], m9: [2, 3, 7, 10], 7: [0, 4, 7, 10], 6: [0, 4, 7, 9], sus4: [0, 5, 7], '7sus4': [0, 5, 7, 10] };
function accord(s, av) { // les voix bougent le moins possible d'un accord à l'autre
  const [n, b] = s.split('/'), r = n.match(/^[A-G]#?/)[0], pc = GENRES[n.slice(r.length)].map(i => (cl(r) + i) % 12), L = pc.map(p => { const o = []; for (let k = 50; k <= 71; k++) if (k % 12 === p) o.push(k); return o; }); let best = null, m = 1e9;
  const f = (i, q) => { if (i === L.length) { const t = [...q].sort((x, y) => x - y); let c = 0; for (let j = 0; j < t.length; j++) { c += Math.abs(t[j] - (av[Math.min(j, av.length - 1)])); if (j && t[j] - t[j - 1] < 2) c += 40; } if (t.at(-1) - t[0] > 15) c += 6; if (c < m) { m = c; best = t; } return; } for (const k of L[i]) f(i + 1, [...q, k]); }; f(0, []);
  let g = cl(b || r) + 36; if (g < 38) g += 12; return { v: best, b: g };
}
export function partition(id) {
  const P = AIRS[id], E = [], t1 = 60 / P.bpm; let t = 0, av = [54, 57, 62, 66], g = 11; const h = a => { g = g * 16807 % 2147483647; return (g / 2147483647 - .5) * 2 * a; };
  for (const p of P.parties) {
    const D = P.tps * t1, ms = p.ac.trim().split(/\s+/), ac = ms.flatMap((m, k) => m.split('>').map((s, j, l) => { const a = accord(s, av); av = a.v; return { ...a, s: t + (k + j / l.length) * D, D: D / l.length, tete: !j }; })), fin = t + ms.length * D;
    for (const [ligne, qui] of [[p.ch, p.qui], [p.co, p.qc]]) { if (!ligne) continue; let u = t; for (const m of ligne.trim().split(/\s+/)) { const [n, d] = m.split(':'), l = +d * t1; if (n !== 'r') for (const q in qui) { const k = haut(n) - (q === 'celli' || q === 'cors' || q === 'choeurs' ? 12 : 0); E.push({ i: q, n: k, t: Math.max(0, u + h(.007)), d: l, v: qui[q] * (.84 + .16 * Math.sin((u - t) / (fin - t) * PI)) * (1 + h(.05)) }); } u += l; }
      if (Math.abs(u - fin) > .01) throw new Error(`${id} : ligne de ${(u - t) / t1} temps, accords de ${(fin - t) / t1}`); }
    ac.forEach(({ v, b, s, D, tete }, k) => {
      if (p.cordes) v.forEach((n, j) => E.push({ i: 'nappe', n, t: s, d: D * 1.04, v: p.cordes, x: (j / (v.length - 1) - .5) * 1.3 }));
      if (p.choeur) for (const n of v.slice(-3)) E.push({ i: 'choeur', n, t: s, d: D, v: p.choeur });
      if (p.cor) E.push({ i: 'cor', n: v[1], t: s, d: D * .96, v: p.cor * .55 });
      if (p.basse && !p.danse) { E.push({ i: 'basse', n: b, t: s, d: D * .95, v: p.basse }); }
      if (p.arpege) { const N = [b + 12, ...v.map(n => n)], mo = P.tps === 3 ? [0, 2, 3, 4, 3, 2] : [0, 2, 3, 4, 3, 2, 3, 1]; mo.slice(0, Math.round(D / t1 * 2)).forEach((q, j) => { E.push({ i: 'piano', n: N[Math.min(q, N.length - 1)], t: Math.max(0, s + j * t1 / 2 + h(.008)), d: t1 * 2.2, v: p.arpege * (j ? .42 + h(.05) : .62) }); }); }
      if (p.danse) for (let q = 0; q < Math.round(D / t1); q++) { const fort = P.tps === 3 ? q === 0 : q % 2 === 0; E.push({ i: fort ? 'basse' : 'bois', n: fort ? (q ? (b + 7 > 48 ? b - 5 : b + 7) : b) : v[0], t: s + q * t1, d: t1 * .85, v: fort ? .9 : p.danse * .8 }); if (!fort) v.slice(1).forEach(n => E.push({ i: 'bois', n, t: s + q * t1, d: t1, v: p.danse * .7 })); if (P.tps === 4 && q % 2) E.push({ i: 'bois', n: v.at(-1), t: s + (q + .5) * t1, d: t1, v: p.danse * .5 }); E.push({ i: 'balai', n: 0, t: s + (q + .5) * t1, d: .1, v: p.danse * .35 }, { i: 'balai', n: 0, t: s + q * t1, d: .1, v: p.danse * (fort ? .25 : .7) }); }
      if (p.perles) [0, 1.5, 2.5].forEach((q, j) => { if (q * t1 < D) E.push({ i: 'lames', n: v[(j + k) % v.length] + 12, t: s + (q + .5) * t1, d: t1, v: p.perles * (j ? .7 : 1) }); });
      if (p.timbale && tete && k % 4 === 0) E.push({ i: 'timbale', n: b, t: s, d: 1.6, v: p.timbale }); });
    t = fin;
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
export async function enregistrer(id) {
  const { E, duree } = partition(id), n = Math.round(duree * TAUX), C = window.OfflineAudioContext || window.webkitOfflineAudioContext, b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: TAUX }), D = [b.getChannelData(0), b.getChannelData(1)], PAS = 4, k = Math.ceil(duree / PAS);
  for (let i = 0; i < k; i++) {
    const L = E.filter(e => e.t >= i * PAS && e.t < (i + 1) * PAS); if (!L.length) continue; const c = new C(2, Math.ceil((Math.max(...L.map(e => e.t + e.d)) - i * PAS + 4.4) * TAUX), TAUX), J = orchestre(c); for (const e of L) J[e.i]({ ...e, t: e.t - i * PAS });
    const r = await new Promise((ok, non) => { c.oncomplete = e => ok(e.renderedBuffer); c.startRendering()?.catch?.(non); }), o = Math.round(i * PAS * TAUX); for (let q = 0; q < 2; q++) { const s = r.getChannelData(q), d = D[q]; for (let j = 0, m = o; j < s.length; j++) { d[m] += s[j]; if (++m >= n) m = 0; } } await new Promise(ok => setTimeout(ok, 0));
  }
  let max = 0; for (const d of D) for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(d[i])); for (const d of D) for (let i = 0; i < n; i++) d[i] *= .82 / max; return b;
}

export async function wav(id) {
  const b = await enregistrer(id), n = b.length, m = TAUX / 2, T = n + 2 * m, v = new DataView(new ArrayBuffer(44 + T * 4)), D = [b.getChannelData(0), b.getChannelData(1)], mot = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); mot(0, 'RIFF'); v.setUint32(4, 36 + T * 4, true); mot(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, TAUX, true); v.setUint32(28, TAUX * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); mot(36, 'data'); v.setUint32(40, T * 4, true);
  for (let i = 0; i < T; i++) for (let k = 0; k < 2; k++) v.setInt16(44 + i * 4 + k * 2, Math.max(-1, Math.min(1, D[k][(i - m + n) % n])) * 32767, true); return new Blob([v], { type: 'audio/wav' });
}
