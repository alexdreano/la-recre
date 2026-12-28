// « Ouste » : la partition et l'orchestre de sept airs originaux, un par pays (val, plage, grotte, cimes, nuages), la dispute et les chefs. Le jeu ne charge pas ce fichier : il a servi à enregistrer musique/*.m4a.
// Pour refaire un morceau : dans la console du navigateur, (await import('/games/ouste/orchestre.js')).wav('val') rend un fichier WAV
// (une demi-seconde de marge de chaque côté de la boucle), puis : afconvert -f m4af -d aac -b 112000 val.wav games/ouste/musique/val.m4a
// Si la durée d'un morceau change, la recopier dans durees.js (partition('val').duree).
const midi = n => 440 * Math.pow(2, (n - 69) / 12), TAUX = 44100, PI = Math.PI;

/* ── Partitions : ac accords (un par mesure), ch chant et co contrechant (note:durée en temps, r = silence), qui les joue ; nu : nuance du début à la fin ── */
// le thème : trois amis qui marchent d'un bon pas (ré majeur) ; la dispute en est l'ombre, en ré mineur, qui sautille et finit par sourire
const SA = 'D5:1 F#5:.5 A5:.5 A5:1.5 F#5:.5 G5:1 E5:.5 G5:.5 B5:2 A5:1 F#5:.5 D5:.5 E5:1 F#5:.5 G5:.5 F#5:2 E5:2 D5:1 F#5:.5 A5:.5 A5:1.5 B5:.5 C6:1 B5:.5 A5:.5 G5:2 F#5:1 A5:.5 F#5:.5 E5:1 C#5:1 D5:3 r:1', SAc = 'D Em7 D/F# Bm7>A D D7>G D/A>A7 D', SAo = 'F#4:2 A4:2 B4:2 G4:2 A4:2 F#4:2 D4:2 C#4:2 F#4:2 A4:2 F#4:2 B4:2 A4:2 G4:2 F#4:4';
const DA = 'D5:.5 r:.5 D5:.5 F5:.5 A5:1 G5:.5 F5:.5 E5:.5 r:.5 E5:.5 G5:.5 A#5:1 A5:1 F5:.5 A5:.5 D5:1 G5:.5 F5:.5 E5:1 C#5:.5 E5:.5 A5:1 A4:2 D5:.5 r:.5 D5:.5 F5:.5 A5:1 G5:.5 F5:.5 G5:.5 A5:.5 A#5:1 D6:1 A#5:1 A5:.5 G5:.5 F5:1 E5:.5 D5:.5 C#5:1 D5:2 D5:1 r:1', DAc = 'Dm C7 Dm>Gm A7 Dm Gm7 Dm/A>A7 Dm', DAo = 'A4:2 F4:2 G4:2 E4:2 F4:2 A#4:2 G4:2 C#4:2 A4:2 F4:2 D4:2 G4:2 A4:2 G4:2 F4:4';
// la plage : une barcarolle en fa majeur, à trois temps, qui se balance
const PA = 'C5:1 F5:1 A5:1 G5:2 E5:1 F5:1 A5:1 D6:1 C6:3 A#5:1 D6:1 C6:1 A5:2 F5:1 G5:1 A5:1 A#5:1 G5:3 C5:1 F5:1 A5:1 C6:2 A#5:1 A5:1 F5:1 A5:1 C6:2 A5:1 D6:1 C6:1 A#5:1 A5:1 G5:1 E5:1 F5:3 r:3', PAc = 'F C7/E Dm Am A#maj7 F/A Gm7 C7 F C7/E Dm Am A#maj7 C7 F F', PAo = 'F4:3 G4:3 A4:3 E4:3 D4:3 C4:3 D4:3 E4:3 F4:3 E4:3 D4:3 C4:3 D4:3 E4:3 F4:3 F4:3';
// la grotte : une ronde lente en la mineur, des lames qui gouttent et un chœur au loin
const GA = 'E5:1 A5:1 B5:1 C6:1 A5:2 E5:1 F5:1 G5:1.5 E5:.5 C5:1 E5:1 D5:3 B4:1 C5:1 E5:1 A5:1 C6:1 B5:1 A5:1 F5:2 A5:1 B5:1 G#5:1 E5:1 A5:3 r:1', GAc = 'Am Fmaj7 C G/B Am F E7sus4>E7 Am', GAo = 'A4:4 C5:4 G4:4 G4:4 A4:4 A4:4 B4:2 G#4:2 A4:4';
// les cimes : une promenade en traîneau, sol majeur
const CA = 'G5:1 D5:.5 G5:.5 B5:1.5 A5:.5 A5:1 F#5:.5 A5:.5 D6:2 B5:1 G5:.5 B5:.5 E6:1 D6:1 C6:1.5 B5:.5 G5:2 D5:.5 G5:.5 B5:1 D6:1 B5:1 C6:1 B5:.5 A5:.5 E5:2 F#5:1 A5:1 C6:.5 B5:.5 A5:1 G5:3 r:1', CAc = 'G D/F# Em7 Cmaj7 G/B Am7 D7 G', CAo = 'B4:4 A4:4 G4:4 E4:4 D4:4 E4:4 F#4:4 G4:4';
// les nuages : une valse suspendue, ré majeur
const NA = 'F#5:2 A5:1 C#6:2 A5:1 B5:2 D6:1 A5:3 G5:2 B5:1 A5:1 G5:1 E5:1 F#5:3 D5:3 G5:1 F#5:1 G5:1 B5:2 D6:1 E6:2 D6:1 C#6:1 B5:1 A5:1 D6:3 B5:2 G5:1 A5:3 r:3', NAc = 'D F#m7 G D/F# Em7 A7 Dmaj7 Bm7 Em7 G A7sus4 A7 D G D D', NAo = 'A4:3 A4:3 B4:3 A4:3 G4:3 G4:3 F#4:3 F#4:3 E4:3 D4:3 E4:3 E4:3 F#4:3 G4:3 F#4:3 F#4:3';
// les chefs : un gros pas de géant en sol mineur, plus drôle que méchant
const BA = 'G4:1 A#4:.5 D5:.5 G5:1 D5:1 F#5:1.5 A5:.5 D5:2 G5:.5 F5:.5 D5:1 A#4:1 D5:1 D#5:1.5 G5:.5 A#5:2 C6:1 A#5:.5 G5:.5 D#5:1 G5:1 A#5:1 A5:.5 G5:.5 D5:2 E5:1 G5:.5 E5:.5 F#5:1 A5:1 G5:2 D5:1 G4:1', BAc = 'Gm D7/F# Gm/F D#maj7 Cm7 Gm/D A7>D7 Gm', BAo = 'D4:2 G4:2 A4:2 F#4:2 D4:2 F4:2 G4:2 D#4:2 D#4:2 G4:2 G4:2 D4:2 G4:2 F#4:2 D4:4';
const AIRS = {
  plage: { bpm: 138, tps: 3, parties: [
    { ac: PAc, ch: PA, qui: { clarinette: .85 }, cordes: .4, arpege: .45, basse: .7, nu: [.8, .95] },
    { ac: PAc, ch: PA, qui: { flute: .85, lames: .3 }, co: PAo, par: { celli: .5 }, cordes: .6, basse: .9, danse: .5 },
    { ac: 'Dm Gm7 C7 F A#maj7 Gm7 A7 Dm Gm7 C7 F Dm Gm7 C7 F C7', ch: 'D5:1.5 E5:.5 F5:1 G5:2 A#5:1 A5:1 G5:1 E5:1 F5:3 D5:1 F5:1 A#5:1 D6:2 A#5:1 A5:1 G5:1 E5:1 D5:3 A#5:1.5 A5:.5 G5:1 E5:1 G5:1 C6:1 A5:2 C6:1 D6:2 A5:1 A#5:1 A5:1 G5:1 E5:1 D5:1 E5:1 F5:3 r:3', qui: { violons: .85 }, co: 'A4:3 D4:3 E4:3 A4:3 F4:3 G4:3 C#4:3 F4:3 D4:3 E4:3 C4:3 D4:3 D4:3 C4:3 F4:3 E4:3', par: { cors: .5 }, cordes: .95, arpege: .5, basse: 1, nu: [.8, 1.1] },
    { ac: PAc, ch: PA, qui: { violons: .65, clarinette: .5, lames: .3 }, co: PAo, par: { cors: .5, celli: .45 }, cordes: .9, basse: 1, danse: .6, choeur: .3, nu: [1.05, .82] }] },
  grotte: { bpm: 88, tps: 4, parties: [
    { ac: GAc, ch: GA, qui: { lames: .75, flute: .3 }, cordes: .45, choeur: .3, basse: .7, nu: [.8, .95] },
    { ac: GAc, ch: GA, qui: { clarinette: .8 }, co: GAo, par: { celli: .55 }, cordes: .6, arpege: .45, basse: .85, perles: .35 },
    { ac: 'F G Em7 Am7 Dm7 G7 Cmaj7 E7', ch: 'C6:1.5 A5:.5 F5:2 B5:1.5 G5:.5 D5:2 G5:1 B5:1 D6:1 B5:1 C6:3 A5:1 F5:1 A5:1 C6:1 A5:1 B5:1 G5:1 D5:1 F5:1 E5:2 G5:2 G#5:2 B5:2', qui: { violons: .8 }, co: 'A4:4 B4:4 G4:4 E4:4 F4:4 D4:4 G4:4 E4:4', par: { cors: .5 }, cordes: 1, choeur: .45, basse: 1, arpege: .4, nu: [.8, 1.1] },
    { ac: GAc, ch: GA, qui: { violons: .55, lames: .5 }, co: GAo, par: { celli: .5, cors: .35 }, cordes: .85, choeur: .5, basse: .9, danse: .3, perles: .3, nu: [1.02, .8] }] },
  cimes: { bpm: 100, tps: 4, parties: [
    { ac: CAc, ch: CA, qui: { lames: .55, flute: .6 }, cordes: .4, basse: .8, danse: .4, nu: [.8, .95] },
    { ac: CAc, ch: CA, qui: { clarinette: .85, lames: .25 }, co: CAo, par: { celli: .5 }, cordes: .6, basse: .95, danse: .65, perles: .25 },
    { ac: 'Cmaj7 D Bm7 Em7 Am7 D7sus4 G D7', ch: 'E5:1 G5:1 B5:1 C6:1 A5:2 F#5:1 A5:1 D6:1.5 B5:.5 F#5:1 B5:1 G5:3 E5:1 A5:1 C6:1 E6:1 C6:1 D6:1 C6:1 A5:1 G5:1 B5:2 G5:2 A5:1 F#5:1 D5:2', qui: { violons: .85 }, co: 'G4:4 F#4:4 F#4:4 E4:4 E4:4 G4:4 D4:4 F#4:4', par: { cors: .55 }, cordes: 1, arpege: .45, basse: 1, nu: [.8, 1.1] },
    { ac: CAc, ch: CA, qui: { violons: .65, flute: .5, lames: .25 }, co: CAo, par: { cors: .55, celli: .45 }, cordes: .95, basse: 1, danse: .75, choeur: .3, timbale: .35, nu: [1.05, .85] }] },
  nuages: { bpm: 112, tps: 3, parties: [
    { ac: NAc, ch: NA, qui: { flute: .85 }, cordes: .5, arpege: .5, basse: .6, choeur: .25, nu: [.8, .95] },
    { ac: 'Bm7 G D A Bm7 G Em7 A7 F#m7 Bm7 G D/F# Em7 A7 D A7', ch: 'D6:2 C#6:1 B5:3 A5:2 F#5:1 E5:3 D5:1 F#5:1 B5:1 D6:2 B5:1 G5:2 B5:1 A5:3 A5:1 C#6:1 E6:1 D6:2 B5:1 G5:1 B5:1 D6:1 A5:2 F#5:1 G5:1 F#5:1 E5:1 C#5:1 E5:1 G5:1 F#5:3 E5:3', qui: { violons: .8 }, co: 'F#4:3 D4:3 F#4:3 E4:3 F#4:3 G4:3 G4:3 E4:3 C#4:3 D4:3 B4:3 A4:3 G4:3 E4:3 D4:3 C#4:3', par: { cors: .5 }, cordes: .95, arpege: .45, basse: .9, nu: [.85, 1.08] },
    { ac: NAc, ch: NA, qui: { violons: .6, flute: .45, lames: .3 }, co: NAo, par: { celli: .5, cors: .4 }, cordes: .95, choeur: .5, basse: 1, danse: .35, perles: .3, nu: [1.05, .8] }] },
  chef: { bpm: 118, tps: 4, parties: [
    { ac: BAc, ch: BA, qui: { celli: .85, bois: .5 }, cordes: .45, basse: 1, danse: .8, timbale: .6, nu: [.85, 1] },
    { ac: BAc, ch: BA, qui: { violons: .75, clarinette: .4 }, co: BAo, par: { cors: .55 }, cordes: .75, basse: 1, danse: .9, timbale: .65 },
    { ac: 'D#maj7 F A#maj7 Gm7 Cm7 F7 A#>D7 Gm>D7', ch: 'A#5:1.5 G5:.5 D#5:2 A5:1.5 F5:.5 C5:2 D5:1 F5:1 A5:1 A#5:1 G5:3 D5:1 D#5:1 G5:1 A#5:1 C6:1 A5:1 C6:1 F5:1 A5:1 A#5:2 A5:1 F#5:1 G5:2 F#5:2', qui: { flute: .75, celli: .5 }, co: 'G4:4 F4:4 F4:4 D4:4 G4:4 D#4:4 D4:4 D4:4', par: { cors: .5 }, cordes: 1, choeur: .4, basse: 1, danse: .6, nu: [.85, 1.1] },
    { ac: BAc, ch: BA, qui: { violons: .7, lames: .35, bois: .35 }, co: BAo, par: { cors: .6, celli: .5 }, cordes: .95, choeur: .35, basse: 1, danse: 1, timbale: .75, nu: [1.05, .95] }] },
  val: { bpm: 104, tps: 4, parties: [
    { ac: SAc, ch: SA, qui: { flute: .9 }, cordes: .4, arpege: .4, basse: .7, nu: [.8, .95] },
    { ac: SAc, ch: SA, qui: { clarinette: .85, lames: .3 }, co: SAo, par: { celli: .55 }, cordes: .65, basse: .95, danse: .5 },
    { ac: 'G A/G F#m7 Bm7 Em7 A7 F#7 Bm7>A7', ch: 'B5:2 G5:1 D5:1 C#5:1 E5:1 A5:2 A5:1.5 F#5:.5 C#5:1 E5:1 D5:3 F#5:1 G5:1.5 F#5:.5 E5:1 B4:1 C#5:1 E5:1 G5:1 B5:1 A#5:1.5 F#5:.5 C#5:1 E5:1 D5:1 F#5:1 E5:1 C#5:1', qui: { violons: .85 }, co: 'D4:2 B4:2 A4:2 C#5:2 C#5:2 A4:2 F#4:2 B4:2 B4:2 G4:2 G4:2 E4:2 F#4:2 A#4:2 F#4:2 G4:2', par: { cors: .5 }, cordes: 1, arpege: .45, basse: 1, nu: [.8, 1.1] },
    { ac: SAc, ch: SA, qui: { violons: .7, flute: .55, lames: .3 }, co: SAo, par: { cors: .55, celli: .5 }, cordes: .95, basse: 1, danse: .7, choeur: .35, timbale: .4, nu: [1.05, .85] }] },
  dispute: { bpm: 126, tps: 4, parties: [
    { ac: DAc, ch: DA, qui: { clarinette: .9, bois: .5 }, cordes: .4, basse: 1, danse: .75, nu: [.85, 1] },
    { ac: DAc, ch: DA, qui: { violons: .75, lames: .35 }, co: DAo, par: { cors: .5 }, cordes: .7, basse: 1, danse: .85, timbale: .5 },
    { ac: 'A#maj7 C7 Am7 Dm7 Gm7 C7 F A7', ch: 'F5:1.5 D5:.5 A5:2 G5:1.5 E5:.5 A#5:2 A5:1 G5:.5 E5:.5 C5:1 E5:1 F5:3 D5:1 A#4:.5 D5:.5 G5:1 F5:1 D5:1 E5:1 G5:.5 A#5:.5 C6:1 A#5:1 A5:2 F5:1 C5:1 C#5:1 E5:1 G5:1 E5:1', qui: { celli: .7, flute: .7 }, co: 'D4:2 F4:2 E4:2 G4:2 G4:2 E4:2 F4:2 A4:2 G4:2 A#4:2 G4:2 E4:2 F4:2 A4:2 G4:2 E4:2', par: { cors: .45 }, cordes: .95, basse: 1, danse: .7, nu: [.85, 1.1] },
    { ac: DAc, ch: DA, qui: { violons: .7, clarinette: .5, bois: .4 }, co: DAo, par: { cors: .55, celli: .5 }, cordes: .9, basse: 1, danse: .95, timbale: .6, nu: [1.05, .95] }] },
};

/* ── Lecture : notes, accords, conduite des voix ── */
const NOMS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, cl = s => (NOMS[s[0]] + (s[1] === '#' ? 1 : 0)) % 12, haut = s => cl(s) + 12 * (+s.at(-1) + 1);
const GENRES = { '': [0, 4, 7], m: [0, 3, 7], maj7: [0, 4, 7, 11], maj9: [2, 4, 7, 11], m7: [0, 3, 7, 10], m9: [2, 3, 7, 10], m6: [0, 3, 7, 9], 7: [0, 4, 7, 10], 6: [0, 4, 7, 9], sus4: [0, 5, 7], '7sus4': [0, 5, 7, 10] };
function accord(s, av) { // les voix bougent le moins possible d'un accord à l'autre
  const [n, b] = s.split('/'), r = n.match(/^[A-G]#?/)[0], pc = GENRES[n.slice(r.length)].map(i => (cl(r) + i) % 12), L = pc.map(p => { const o = []; for (let k = 50; k <= 71; k++) if (k % 12 === p) o.push(k); return o; }); let best = null, m = 1e9;
  const f = (i, q) => { if (i === L.length) { const t = [...q].sort((x, y) => x - y); let c = 0; for (let j = 0; j < t.length; j++) { c += Math.abs(t[j] - (av[Math.min(j, av.length - 1)])); if (j && t[j] - t[j - 1] < 2) c += 40; } if (t.at(-1) - t[0] > 15) c += 6; if (c < m) { m = c; best = t; } return; } for (const k of L[i]) f(i + 1, [...q, k]); }; f(0, []);
  let g = cl(b || r) + 36; if (g < 38) g += 12; return { v: best, b: g };
}
export function partition(id) {
  const P = AIRS[id], E = [], t1 = 60 / P.bpm; let t = 0, av = [54, 57, 62, 66], g = 11; const h = a => { g = g * 16807 % 2147483647; return (g / 2147483647 - .5) * 2 * a; };
  for (const p of P.parties) {
    const D = P.tps * t1, ms = p.ac.trim().split(/\s+/), ac = ms.flatMap((m, k) => m.split('>').map((s, j, l) => { const a = accord(s, av); av = a.v; return { ...a, s: t + (k + j / l.length) * D, D: D / l.length, tete: !j }; })), fin = t + ms.length * D; 
    const [n0, n1] = p.nu || [1, 1], nu = x => n0 + (n1 - n0) * Math.min(1, Math.max(0, (x - t) / (fin - t)));
    // un chant : il gonfle au milieu de la phrase et respire toutes les quatre mesures
    const voix = (s, qui, octave) => { let u = t; for (const m of s.trim().split(/\s+/)) { const [n, d] = m.split(':'), l = +d * t1, ph = ((u - t) / (4 * D)) % 1, bout = Math.abs(((u + l - t) / (4 * D)) % 1) < .001; if (n !== 'r') for (const q in qui) { const k = haut(n) - (octave && (q === 'celli' || q === 'cors') ? 12 : 0); E.push({ i: q, n: k, t: Math.max(0, u + h(.007)), d: bout ? l * .84 : l, v: qui[q] * nu(u) * (.84 + .16 * Math.sin(ph * PI)) * (1 + h(.05)) }); } u += l; } if (Math.abs(u - fin) > .01) throw new Error(`${id} : voix de ${((u - t) / t1).toFixed(1)} temps, accords de ${((fin - t) / t1).toFixed(1)}`); };
    voix(p.ch, p.qui, true); if (p.co) voix(p.co, p.par, false);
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
