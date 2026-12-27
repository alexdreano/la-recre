// Les airs de « Plouf » : quatre mélodies originales de 32 mesures. Chaque bond en joue une note, quatre bonds font une mesure et un accord.
const A = {
  // matin en do majeur : claire, sautillante
  matin: [
    'C E5 G5 A5 G5', 'Am7 E5 D5 C5 D5', 'Fmaj7 C5 A4 C5 F5', 'G E5 D5 B4 D5', 'C/E E5 G5 A5 C6', 'Am7 B5 A5 G5 E5', 'Dm7 F5 A5 G5 F5', 'G7 E5 D5 B4 G4',
    'C E5 G5 A5 G5', 'Am7 E5 D5 C5 D5', 'Fmaj7 C5 A4 C5 F5', 'Em7 G5 E5 D5 B4', 'F A5 C6 B5 A5', 'Fm G#5 G5 F5 C5', 'C/G E5 G5 E5 D5', 'C B4 D5 C5 C5',
    'F A4 C5 F5 A5', 'G G5 F5 D5 B4', 'Em G4 B4 E5 G5', 'Am E5 D5 C5 A4', 'Dm7 D5 F5 A5 C6', 'G7 B5 A5 G5 F5', 'Cmaj7 E5 G5 B5 G5', 'A7 E5 C#5 E5 G5',
    'F A4 C5 F5 A5', 'G B5 A5 G5 D5', 'Em7 G5 E5 B4 E5', 'Am C6 B5 A5 E5', 'Dm7 F5 E5 D5 A4', 'Dm7/G C5 D5 F5 A5', 'C G5 E5 C5 D5', 'C E5 C5 G4 C5'],
  // soir en fa majeur : tendre, avec une ombre mineure
  soir: [
    'Fmaj7 C5 F5 A5 G5', 'C/E G5 E5 C5 E5', 'Dm7 F5 D5 A4 D5', 'A#maj7 D5 C5 A#4 C5', 'Gm7 A#4 D5 F5 G5', 'C7 E5 G5 A#5 G5', 'Fmaj7 A5 G5 F5 C5', 'C D5 E5 G5 E5',
    'Fmaj7 C5 F5 A5 G5', 'C/E G5 E5 C5 E5', 'Dm7 F5 D5 A4 D5', 'A#maj7 D5 C5 A#4 C5', 'Gm7 D5 G5 A#5 A5', 'C7 G5 E5 D5 C5', 'F F5 A5 C6 A5', 'F F5 C5 A4 C5',
    'A#maj7 D5 F5 A5 A#5', 'C G5 E5 C5 G5', 'Am7 A5 G5 E5 C5', 'Dm D5 F5 A5 F5', 'Gm7 A#4 D5 G5 A#5', 'C7 A5 G5 E5 D5', 'Fmaj7 C5 E5 A5 G5', 'D7 F#5 A5 C6 A5',
    'Gm7 A#5 A5 G5 D5', 'A#m6 C#5 F5 G5 F5', 'F/C A5 F5 C5 F5', 'Dm7 A4 D5 F5 A5', 'Gm7 G5 F5 D5 A#4', 'C7 E5 G5 D5 E5', 'F F5 A5 G5 F5', 'F C5 A4 F4 C5'],
  // nuit en mi mineur : une berceuse
  nuit: [
    'Em9 B4 E5 F#5 G5', 'Cmaj7 B5 G5 E5 D5', 'G D5 G5 B5 A5', 'D F#5 A5 F#5 E5', 'Em G5 F#5 E5 B4', 'Am7 C5 E5 G5 A5', 'Cmaj7 G5 E5 B4 C5', 'B7 D#5 F#5 B5 F#5',
    'Em9 B4 E5 F#5 G5', 'Cmaj7 B5 G5 E5 D5', 'G D5 G5 B5 A5', 'D/F# A5 F#5 D5 E5', 'C E5 G5 C6 B5', 'Am A5 E5 C5 E5', 'G/B B4 D5 G5 F#5', 'Em E5 B4 G4 B4',
    'Cmaj7 E5 G5 B5 C6', 'D A5 F#5 D5 A5', 'Bm7 B5 F#5 D5 F#5', 'Em G5 E5 B4 E5', 'Am7 A4 C5 E5 G5', 'D7 F#5 E5 D5 C5', 'Gmaj7 B4 D5 F#5 G5', 'E7 G#5 B5 G#5 E5',
    'Am C6 B5 A5 E5', 'Cm D#5 G5 C6 G5', 'G/D B5 G5 D5 G5', 'Em E5 G5 B5 G5', 'Am7 E5 C5 A4 C5', 'B7 B4 D#5 F#5 A5', 'Em G5 F#5 E5 B4', 'Em E5 G5 B4 E5'],
  // orage en la mineur : plus large, plus décidée
  orage: [
    'Am A4 C5 E5 A5', 'F A5 G5 F5 C5', 'C E5 G5 C6 B5', 'G B5 G5 D5 G5', 'Dm A5 F5 D5 F5', 'Am/C E5 C5 A4 C5', 'Dm7 D5 F5 E5 D5', 'E7 G#4 B4 E5 B4',
    'Am A4 C5 E5 A5', 'F A5 G5 F5 C5', 'C E5 G5 C6 B5', 'Em7 B5 G5 E5 D5', 'Fmaj7 C5 F5 A5 C6', 'G B5 A5 G5 D5', 'E7 E5 G#5 B5 G#5', 'Am A5 E5 C5 A4',
    'Fmaj7 F5 A5 C6 A5', 'G G5 B5 A5 G5', 'Am7 E5 A5 C6 A5', 'C G5 E5 C5 E5', 'Dm F5 A5 F5 D5', 'Am E5 C5 E5 A5', 'A#maj7 D5 F5 A#5 A5', 'E7 G#5 E5 B4 E5',
    'F A5 C6 A5 F5', 'G B5 G5 D5 G5', 'C/E G5 C6 B5 G5', 'Am A5 E5 C5 E5', 'Dm7 D5 F5 A5 C6', 'E7 B5 G#5 E5 D5', 'Am C5 E5 A5 E5', 'Am A4 E5 C5 A4'],
};
const NOMS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, cl = s => (NOMS[s[0]] + (s[1] === '#' ? 1 : 0)) % 12, haut = s => cl(s) + 12 * (+s.at(-1) + 1);
const GENRES = { '': [0, 4, 7], m: [0, 3, 7], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], m9: [2, 3, 7, 10], m6: [0, 3, 7, 9], 7: [0, 4, 7, 10] };
// les voix bougent le moins possible d'un accord à l'autre
function accord(s, av) {
  const [n, b] = s.split('/'), r = n.match(/^[A-G]#?/)[0], pc = GENRES[n.slice(r.length)].map(i => (cl(r) + i) % 12), L = pc.map(p => { const o = []; for (let k = 52; k <= 72; k++) if (k % 12 === p) o.push(k); return o; }); let best = null, m = 1e9;
  const f = (i, q) => { if (i === L.length) { const t = [...q].sort((x, y) => x - y); let c = 0; for (let j = 0; j < t.length; j++) { c += Math.abs(t[j] - av[Math.min(j, av.length - 1)]); if (j && t[j] - t[j - 1] < 2) c += 40; } if (t.at(-1) - t[0] > 14) c += 6; c += Math.abs((t[0] + t.at(-1)) / 2 - 62) * .4; if (c < m) { m = c; best = t; } return; } for (const k of L[i]) f(i + 1, [...q, k]); }; f(0, []);
  let g = cl(b || r) + 36; if (g > 44) g -= 12; return { v: best, b: g };
}
// pour chaque mesure : quatre notes de chant, l'accord, la basse, et un contrechant de deux notes (celui du violoncelle et du cor)
export const AIRS = Object.fromEntries(Object.entries(A).map(([id, L]) => {
  let av = [55, 60, 64, 67], c = 55; return [id, L.map(s => {
    const [n, ...ch] = s.split(' '), a = accord(n, av), chant = ch.map(haut); av = a.v; const contre = [0, 2].map(k => { let m = 1e9, r = c; for (let q = 48; q <= 64; q++) if (a.v.some(v => (v - q) % 12 === 0)) { const e = Math.abs(q - c - (k ? 2.5 : -1)) + (q === c ? 1.5 : 0) + ((q - chant[k]) % 12 === 0 ? 2.5 : 0); if (e < m) { m = e; r = q; } } return c = r; });
    return { chant, v: a.v, b: a.b, contre };
  })];
}));
