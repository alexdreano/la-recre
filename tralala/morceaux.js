// Les cinq morceaux de « Tralala » : mélodies, accords, et la partition que l'on joue.
// Une mesure = 16 pas. Une note s'écrit nom + octave + /durée en pas ; octave et durée restent valables pour les suivantes. « - » : silence.
const DEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, hauteur = s => DEMI[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);
function mesures(L, trans = 0) { let o = 4, d = 4; return L.map(m => { let p = 0; const r = []; for (const t of m.trim().split(/\s+/)) { const [, n, oc, du] = t.match(/^(-|[A-G][#b]?)(\d)?(?:\/(\d+))?$/); if (oc) o = +oc; if (du) d = +du; if (n !== '-') r.push([p, 12 * (o + 1) + hauteur(n) + trans, d]); p += d; } return r; }); }
// « Am », « F#m », « B5 » ; deux accords dans la mesure : « C|G »
const accord = s => { const [, n, q] = s.match(/^([A-G][#b]?)(m|5)?$/); return { pc: (hauteur(n) + 12) % 12, tierce: q === '5' ? 0 : q === 'm' ? 3 : 4 }; }, accords = s => s.split(' ').map(m => { const a = m.split('|').map(accord); return [a[0], a[1] || a[0]]; });
const S = (style, ch, L, o = {}) => ({ style, ch: accords(ch), notes: mesures(L, o.trans), ecart: o.ecart || .29 });

/* Hymne à la joie (Beethoven) */
const ODE_A = ['F#4/4 F# G A', 'A4/4 G F# E', 'D4/4 D E F#', 'F#4/6 E/2 E/8'], ODE_A2 = [...ODE_A.slice(0, 3), 'E4/6 D/2 D/8'], ODE_B = ['E4/4 E F# D', 'E4/4 F#/2 G F#/4 D', 'E4/4 F#/2 G F#/4 E', 'D4/4 E A3/8'];
const ODE_V = ['F#5/2 A F# A G B A F#', 'A5/2 F# G E F# D E C#', 'D5/2 F# D F# E G F# A', 'F#5/6 E/2 E/8', 'F#5/2 A F# A G B A F#', 'A5/2 F# G E F# D E C#', 'D5/2 F# A F# G E C# E', 'D5/4 A4 D5/8'];
const cA = 'D A Bm A', cA2 = 'D A Bm|A D', cB = 'A D|A A|F#m Em|A';
/* Cancan (Offenbach) */
const CAN = ['C5/8 D/2 F E D', 'G5/4 G G/2 A E F', 'D5/4 D D/2 F E D', 'C5/2 C6 B5 A G F E D'], CAN_C = ['E5/4 E D/2 E F/4', 'D5/4 D C/2 D E/4', 'C5/4 C B4/2 C5 D/4', 'B4/2 C5 D B4 G/8'], cCAN = 'C|G C|F G C|G', cCAN_C = 'C G Am G';
/* Dans l'antre du roi de la montagne (Grieg) */
const ROI = ['A3/2 B C4 D E C E/4', 'D#4/2 B3 D#4/4 D/2 Bb3 D4/4', 'A3/2 B C4 D E C E A', 'G4/2 E C E G/8'], ROI_M = ['E4/2 F# G# A B G# B/4', 'C5/2 G#4 C5/4 B4/2 G# B/4', 'E4/2 F# G# A B G# B/4', 'C5/2 G#4 C5/4 B4/8'], cROI = 'Am B5|Bb5 Am C', cROI_M = 'E Am|E E Am|E';
/* Au clair de la lune (traditionnel) */
const LUNE = ['C5/4 C C D', 'E5/8 D', 'C5/4 E D D', 'C5/16'], LUNE_B = ['D5/4 D D D', 'A4/8 A', 'D5/4 C B4 A', 'G4/16'], LUNE_V = ['C5/2 G4 C5 G4 C5 E D/4', 'E5/2 G E/4 D/2 F D/4', 'C5/2 E G E D F D B4', 'C5/4 G4 C5/8'], cL = 'C C|G Am|G C', cLB = 'G Dm G G';
/* Grand Huit : rock original */
const RIFF = ['E4/3 G A/2 B/3 A G/2', 'E4/3 G A/2 D5/4 B4', 'E4/3 G A/2 B/3 A G/2', 'A4/2 G E/4 D/2 E/6'], COUPLET = ['E4/4 G/2 E A/4 G', 'B4/6 A/2 G E/4 -/2', 'E4/4 G/2 E A/4 B', 'D5/4 B4 A/8', 'E4/4 G/2 E A/4 G', 'B4/6 A/2 G E/4 -/2', 'G4/4 A/2 B D5/4 B4', 'E5/4 D/2 B4 A G E/4'];
const REFRAIN = ['G5/8 E/4 G', 'D5/8 B4/4 D5', 'F#5/6 E/2 D/4 A4', 'B4/4 D5 E/8', 'G5/8 E/2 G C6/4', 'B5/8 G/4 D', 'A5/4 F# A F#', 'E5/12'], SOLO = ['E5/2 G B G E G B G', 'C5/2 E G E C E G C6', 'D5/2 F# A F# D F# A D6', 'E6/6 D/2 B5/4 G', 'E5/2 G A G B A G F#', 'G5/2 B A G B C6 B5 A', 'A5/2 F# D F# A B C6 D', 'E6/12'];
const cREF = 'C G D Em C G D Em';

const M = (id, nom, bpm, son, S) => ({ id, nom, bpm, son, S });
export const MORCEAUX = [
  M('ode', 'Hymne à la joie', () => 128, 'clair', [S('doux', cA, ODE_A), S('pop', cA2, ODE_A2), S('pop', cB, ODE_B), S('pop', cA2, ODE_A2), S('fete', cA + ' ' + cA2, ODE_V), S('doux', cB, ODE_B), S('fete', cA, ODE_A, { trans: 12 }), S('fete', cA2, ODE_A2, { trans: 12 }), S('fin', 'D', ['D5/14'])]),
  M('cancan', 'Cancan', () => 138, 'synthe', [S('galop', cCAN, CAN), S('galop', cCAN, CAN), S('doux', cCAN_C, CAN_C), S('galop', cCAN_C, CAN_C), S('fete', cCAN, CAN), S('fete', cCAN, CAN, { ecart: .2 }), S('doux', cCAN_C, CAN_C), S('fete', cCAN, CAN), S('fete', cCAN, CAN, { ecart: .2 }), S('fin', 'C', ['C6/14'])]),
  M('roi', 'Le roi de la montagne', k => 98 + 64 * k, 'rock', [S('pas', cROI, ROI), S('pas', cROI_M, ROI_M), S('pas', cROI, ROI, { trans: 12 }), S('galop', cROI_M, ROI_M), S('galop', cROI, ROI, { trans: 12 }), S('fete', cROI_M, ROI_M), S('fete', cROI, ROI, { trans: 12 }), S('fete', cROI, ROI, { trans: 12 }), S('fin', 'Am', ['A5/14'])]),
  M('lune', 'Au clair de la lune', () => 106, 'cloche', [S('doux', cL, LUNE), S('nuage', cL, LUNE), S('nuage', cLB, LUNE_B), S('nuage', cL, LUNE), S('pop', cL, LUNE_V), S('pop', cL, LUNE_V), S('nuage', cLB, LUNE_B), S('pop', cL, LUNE_V), S('fin', 'C', ['C5/14'])]),
  M('huit', 'Grand Huit', () => 132, 'rock', [S('pas', 'Em Em Em D', RIFF), S('rock', 'Em G Em D Em G C Em', COUPLET), S('fete', cREF, REFRAIN), S('rock', 'Em C D Em Em G D Em', SOLO), S('fete', cREF, REFRAIN), S('fin', 'Em', ['E5/14'])]),
];
// prépare un morceau : mélodie à plat, mesures, instant de chaque pas (le tempo peut accélérer)
for (const m of MORCEAUX) {
  m.B = []; m.L = []; m.S.forEach((s, k) => { s.debut = m.B.length; s.notes.forEach((b, i) => { for (const [p, n, l] of b) m.L.push({ pas: m.B.length * 16 + p, n, l, k }); m.B.push({ s, k, i, ch: s.ch[i % s.ch.length], fin: i === s.notes.length - 1 }); }); });
  m.pas = m.B.length * 16; m.T = [0]; for (let i = 0; i < m.pas + 32; i++) m.T.push(m.T[i] + 15 / m.bpm(Math.min(1, i / m.pas))); m.duree = m.T[m.pas]; m.A = {}; for (const n of m.L) (m.A[n.pas] ||= []).push(n);
}
export const temps = (m, p) => p < 0 ? p * (m.T[1] - m.T[0]) : m.T[Math.min(m.T.length - 1, p)];
// position en temps (noires) à l'instant t, pour battre la mesure
export function battement(m, t) { if (t <= 0) return t / (m.T[1] * 4); let a = 0, b = m.T.length - 1; while (b - a > 1) { const c = a + b >> 1; m.T[c] <= t ? a = c : b = c; } return (a + Math.min(1, (t - m.T[a]) / (m.T[b] - m.T[a]))) / 4; }

/* Partition : la hauteur donne la piste, grave à gauche. On garde d'abord les temps forts, puis les autres notes s'il y a la place. */
export function partition(m) {
  const out = []; m.S.forEach((s, k) => {
    const L = m.L.filter(n => n.k === k), hs = [...new Set(L.map(n => n.n))].sort((a, b) => a - b), pris = [], t = n => m.T[n.pas], loin = n => pris.every(q => Math.abs(t(q) - t(n)) >= s.ecart - .001);
    for (const poids of [8, 4, 2, 1]) for (const n of L) if (n.pas % poids === 0 && !pris.includes(n) && loin(n) && (!out.length || t(n) - out.at(-1).t >= .27)) pris.push(n);
    pris.sort((a, b) => a.pas - b.pas); let av = null, vp = 1; for (const n of pris) {
      let v = hs.length < 4 ? Math.min(3, hs.indexOf(n.n) + (hs.length < 3 ? 1 : 0)) : Math.min(3, Math.floor(hs.indexOf(n.n) / hs.length * 4)); if (av && v === vp && av.n !== n.n) v += n.n > av.n ? v < 3 ? 1 : -1 : v > 0 ? -1 : 1;
      const suiv = pris[pris.indexOf(n) + 1], libre = (suiv ? t(suiv) : m.T[Math.min(m.pas, n.pas + n.l)]) - t(n) - .3, tenue = n.l >= 7 ? Math.min(m.T[Math.min(m.T.length - 1, n.pas + n.l - 1)] - t(n), libre) : 0, e = { t: t(n), v, tenue: tenue > .35 ? tenue : 0, k };
      out.push(e); if (s.style === 'fete' && n.pas % 32 === 0 || s.style === 'fin') out.push({ ...e, v: v > 1 ? v - 2 : v + 2 }); av = n; vp = v;
    }
  }); return out;
}
