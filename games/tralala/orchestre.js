// « Tralala » : l'orchestre des cinq morceaux. Le jeu ne charge pas ce fichier : il a servi à enregistrer musique/*.m4a.
// Chaque morceau a deux bandes de même longueur, sans la mélodie du marimba (c'est l'enfant qui la joue) :
//   ode.m4a, l'accompagnement ; ode-eclat.m4a, les instruments qui s'ajoutent quand on joue bien.
// Pour refaire un morceau : dans la console du navigateur, (await import('/games/tralala/orchestre.js')).wav('ode') rend les deux fichiers WAV, puis :
//   afconvert -f m4af -d aac -b 128000 ode.wav games/tralala/musique/ode.m4a   (96000 pour l'éclat)
// Un petit « top » est gravé à TOP secondes, avant la musique qui commence à DEBUT : le jeu le retrouve et se cale dessus à l'échantillon près.
import { MORCEAUX, mesures } from './morceaux.js';
export const TOP = .1, DEBUT = .5;
const midi = n => 440 * Math.pow(2, (n - 69) / 12), TAUX = 44100, PI = Math.PI;

/* ── Arrangements : une entrée par partie du morceau ──
   nappe : cordes tenues ; piano, bois (marimba grave), courtes (cordes brèves) : accompagnement ; basse : dessin de la basse ; bat : percussions douces
   ch : contrechants [instrument, mesures, force] ; ec : l'éclat (qui double la mélodie, chœur, clochettes) */
const ODE_THEME = ['F#4/4 F# G A', 'A4/4 G F# E', 'D4/4 D E F#', 'F#4/6 E/2 E/8'];
const LUNE_THEME = ['C4/4 C C D', 'E4/8 D', 'C4/4 E D D', 'C4/16'];
const CONTRE = {
  odeC: ['A3/8 B3', 'C#4/8 A3', 'B3/8 G#3', 'A3/8 C#4'], odeC2: ['A3/8 B3', 'C#4/8 A3', 'F#3/8 B3', 'C#4/4 E4 D4/8'],
  odeF: ['A5/8 G5/4 B5', 'E5/8 F#5/4 A5', 'F#5/8 B5', 'G5/4 E5 F#5/8'], odeH: ['D4/8 G4', 'E4/8 F#4', 'F#4/8 E4', 'G4/8 F#4'], odeH2: ['A4/8 B4', 'C#5/8 A4', 'F#4/8 G#4', 'A4/8 C#5'],
  odeB: ['C#4/8 A3/4 D4', 'E4/8 D4/4 B3', 'C#4/8 A#3', 'B3/8 C#4/4 E4'], odeBF: ['E5/8 F#5/4 A5', 'G5/8 F#5', 'E5/8 C#5/4 E5', 'D5/8 C#5'],
  canK: ['E4/8 F4', 'E4/8 F4/4 A4', 'A4/8 G4/4 F4', 'E4/8 F4/4 D4'], canH: ['G4/8 F4', 'E4/8 A4', 'F4/8 B4', 'C5/8 B4/4 G4'], canF: ['G5/4 E5 F5/2 E5 D5 B4', 'C5/4 E5 A5/2 G5 F5 A5', 'F5/4 A5 G5/2 A5 B5 G5', 'A5/4 E5 F5/2 E5 D5 B4'],
  canC: ['E4/8 F4', 'D4/8 E4', 'E4/8 D4', 'F#4/8 G4'], canCF: ['G5/8 B5/4 A5', 'G5/8 E5/4 G5', 'A5/8 G5/4 B5', 'A5/4 C6 B5/8'],
  roiH: ['E4/16', 'D#4/8 D4', 'E4/16', 'G4/16'], roiK: ['C5/8 A4', 'B4/8 A#4', 'C5/8 E5', 'E5/4 C5 G4/8'], roiB: ['B3/16', 'C4/8 B3', 'B3/16', 'C4/8 B3'], roiF: ['G#5/8 B5', 'C6/4 G#5 B5/8', 'G#5/8 B5', 'C6/4 G#5 E5/8'],
  luneC: ['G3/8 A3', 'G3/8 B3', 'C4/8 B3', 'A3/8 G3'], luneF: ['E5/8 A5', 'G5/8 F5', 'E5/8 F5', 'A5/8 G5'], luneB: ['B5/8 G5', 'E5/8 F#5', 'A5/8 D5', 'B5/8 F5'], luneBC: ['G3/8 B3', 'C4/8 A3', 'F#3/8 G3', 'D4/8 B3'],
  huitR: ['B3/16', 'D4/8 B3', 'B3/8 G3', 'C4/8 B3'], huitCo: ['B3/8 C4', 'D4/8 B3', 'B3/8 E4', 'D4/8 F#4', 'G4/8 E4', 'D4/8 B3', 'E4/8 D4', 'C4/8 B3'],
  huitRe: ['E4/8 C4', 'D4/8 G4', 'A4/8 F#4', 'G4/8 E4', 'E4/8 G4', 'G4/8 B4', 'A4/8 F#4', 'E4/16'], huitS: ['G4/16', 'E4/16', 'F#4/8 A4', 'G4/8 B4', 'G4/16', 'D5/8 B4', 'A4/8 F#4', 'G4/16'],
};
const c = CONTRE, FIN = { nappe: .9, basse: 'fin', final: 1, ec: { choeur: .9, cloches: .7 } };
const ARR = {
  ode: [
    { nappe: .55, piano: .55, basse: 'longue', ch: [['celli', c.odeC, .75]], ec: { flute: .7, choeur: .35 } },
    { nappe: .7, piano: .6, basse: 'longue', bois: .3, bat: 'leger', ch: [['celli', c.odeC2, .6], ['flute', c.odeF, .62]], ec: { violons: .75, choeur: .45 } },
    { nappe: .7, piano: .55, basse: 'marche', bois: .35, bat: 'leger', ch: [['celli', c.odeB, .85]], ec: { violons: .75, cloches: .35 } },
    { nappe: .8, piano: .55, basse: 'marche', bois: .35, bat: 'leger', ch: [['cor', c.odeH, 1], ['flute', c.odeF, .55]], ec: { violons: .8, choeur: .55, cloches: .35 } },
    { nappe: .85, courtes: .55, basse: 'marche', bois: .4, bat: 'grand', ch: [['cors', [...ODE_THEME, ...ODE_THEME.slice(0, 2), 'D4/8 C#4/4 E4', 'D4/16'], .95]], ec: { violons: .6, choeur: .7, cloches: .4 } },
    { nappe: .6, piano: .65, basse: 'longue', ch: [['clarinette', c.odeB, .8], ['flute', c.odeBF, .6]], ec: { celli: .8, choeur: .5 } },
    { nappe: .9, courtes: .55, basse: 'marche', bois: .4, bat: 'grand', ch: [['cors', c.odeH2, .95], ['celli', c.odeC, .7]], ec: { violons: .8, choeur: .85, cloches: .45 } },
    { nappe: 1, courtes: .6, basse: 'marche', bois: .4, bat: 'grand', ch: [['cors', c.odeH, 1], ['celli', c.odeC2, .75]], ec: { violons: .85, choeur: .95, cloches: .5 } }, FIN],
  cancan: [
    { nappe: .35, bois: .65, basse: 'marche', basson: .6, bat: 'leger', ec: { clarinette: .7, cloches: .25 } },
    { nappe: .45, bois: .65, basse: 'marche', basson: .6, bat: 'danse', ch: [['clarinette', c.canK, .75]], ec: { flute: .75, cloches: .3 } },
    { nappe: .75, piano: .6, basse: 'longue', ch: [['celli', c.canC, .85]], ec: { flute: .6, choeur: .4 } },
    { nappe: .7, piano: .45, bois: .5, basse: 'marche', basson: .5, bat: 'danse', ch: [['celli', c.canC, .7], ['flute', c.canCF, .55]], ec: { violons: .75, choeur: .4 } },
    { nappe: .6, courtes: .6, bois: .5, basse: 'marche', basson: .5, bat: 'grand', ch: [['cors', c.canH, .9]], ec: { violons: .8, cloches: .4 } },
    { nappe: .7, courtes: .65, bois: .5, basse: 'marche', basson: .5, bat: 'grand', ch: [['cors', c.canH, .9], ['flute', c.canF, .5]], ec: { violons: .8, choeur: .6, cloches: .4 } },
    { nappe: .8, piano: .65, basse: 'longue', ch: [['celli', c.canC, .9], ['clarinette', c.canCF.map(m => m.replace(/5/g, '4').replace('C6', 'C5')), .5]], ec: { flute: .6, choeur: .6 } },
    { nappe: .7, courtes: .65, bois: .5, basse: 'marche', basson: .5, bat: 'grand', ch: [['cors', c.canH, 1]], ec: { violons: .85, choeur: .6, cloches: .4 } },
    { nappe: .85, courtes: .7, bois: .5, basse: 'marche', basson: .5, bat: 'grand', ch: [['cors', c.canH, 1], ['flute', c.canF, .55], ['celli', c.canK, .6]], ec: { violons: .9, choeur: .8, cloches: .5 } }, FIN],
  roi: [
    { basse: 'pas', basson: .7, bois: .45, nappe: .18, ec: { clarinette: .6 } },
    { basse: 'pas', basson: .7, bois: .5, nappe: .3, bat: 'pas', ch: [['celli', c.roiB, .7]], ec: { clarinette: .65, cloches: .25 } },
    { basse: 'pas', basson: .6, bois: .55, nappe: .4, bat: 'pas', ch: [['clarinette', c.roiK, .65]], ec: { flute: .6, cloches: .3 } },
    { basse: 'marche', bois: .55, courtes: .4, nappe: .5, bat: 'danse', ch: [['celli', c.roiB, .9]], ec: { violons: .7, choeur: .4 } },
    { basse: 'marche', bois: .5, courtes: .5, nappe: .6, bat: 'danse', ch: [['cors', c.roiH, .9]], ec: { violons: .75, choeur: .5 } },
    { basse: 'marche', bois: .5, courtes: .6, nappe: .7, bat: 'grand', ch: [['cors', c.roiB, 1], ['flute', c.roiF, .45]], ec: { violons: .8, choeur: .7, cloches: .3 } },
    { basse: 'marche', bois: .5, courtes: .65, nappe: .8, bat: 'grand', ch: [['cors', c.roiH, 1], ['clarinette', c.roiK, .55]], ec: { violons: .8, choeur: .8, cloches: .35 } },
    { basse: 'marche', bois: .5, courtes: .7, nappe: .95, bat: 'grand', ch: [['cors', c.roiH, 1.1], ['celli', c.roiK.map(m => m.replace(/4/g, '3').replace(/5/g, '4')), .9]], ec: { violons: .85, choeur: 1, cloches: .4 } }, FIN],
  lune: [
    { nappe: .45, piano: .65, basse: 'longue', ec: { cloches: .5, choeur: .35 } },
    { nappe: .7, piano: .6, basse: 'longue', ch: [['celli', c.luneC, .85]], ec: { flute: .6, choeur: .45 } },
    { nappe: .75, piano: .6, basse: 'longue', ch: [['celli', c.luneBC, .7], ['flute', c.luneB, .6]], ec: { violons: .6, choeur: .5 } },
    { nappe: .85, piano: .6, basse: 'longue', bat: 'berce', ch: [['cor', c.luneC.map(m => m.replace(/4/g, '4')), 1.1], ['flute', c.luneF, .55]], ec: { violons: .7, choeur: .6, cloches: .35 } },
    { nappe: .7, piano: .5, bois: .35, basse: 'longue', bat: 'berce', ch: [['celli', LUNE_THEME, .95]], ec: { flute: .5, choeur: .5, cloches: .35 } },
    { nappe: .85, piano: .5, bois: .4, basse: 'longue', bat: 'leger', ch: [['cors', LUNE_THEME, .95]], ec: { violons: .55, choeur: .65, cloches: .4 } },
    { nappe: .8, piano: .65, basse: 'longue', ch: [['clarinette', c.luneB.map(m => m.replace(/5/g, '4')), .75], ['celli', c.luneBC, .75]], ec: { flute: .6, choeur: .7 } },
    { nappe: .95, piano: .5, bois: .4, basse: 'longue', bat: 'leger', ch: [['cors', LUNE_THEME, .9], ['celli', c.luneC, .7]], ec: { violons: .65, choeur: .85, cloches: .45 } }, FIN],
  huit: [
    { nappe: .5, bois: .6, basse: 'elan', bat: 'pas', ch: [['celli', c.huitR, .8]], ec: { clarinette: .7, cloches: .3 } },
    { nappe: .6, bois: .55, courtes: .4, basse: 'elan', bat: 'danse', ch: [['cor', c.huitCo, 1.2]], ec: { violons: .7, choeur: .4 } },
    { nappe: .95, courtes: .6, bois: .45, basse: 'elan', bat: 'grand', ch: [['cors', c.huitRe, 1.05]], ec: { violons: .85, choeur: .85, cloches: .4 } },
    { nappe: .7, piano: .55, bois: .5, basse: 'elan', bat: 'danse', ch: [['celli', c.huitS, .9]], ec: { flute: .6, choeur: .5, cloches: .3 } },
    { nappe: 1, courtes: .65, bois: .45, basse: 'elan', bat: 'grand', ch: [['cors', c.huitRe, 1.1], ['flute', c.huitRe.map(m => m.replace(/4/g, '5').replace(/\/8/g, '/8')), .4]], ec: { violons: .9, choeur: 1, cloches: .5 } }, FIN],
};

// les voix d'un accord bougent le moins possible
function voix(ac, av) {
  const L = ac.sons.map(p => { const o = []; for (let k = 50; k <= 71; k++) if (k % 12 === p) o.push(k); return o; }); let best = null, m = 1e9;
  const f = (i, q) => { if (i === L.length) { const t = [...q].sort((x, y) => x - y); let s = 0; for (let j = 0; j < t.length; j++) { s += Math.abs(t[j] - av[Math.min(j, av.length - 1)]); if (j && t[j] - t[j - 1] < 2) s += 40; } if (t.at(-1) - t[0] > 15) s += 6; if (s < m) { m = s; best = t; } return; } for (const k of L[i]) f(i + 1, [...q, k]); }; f(0, []); return best;
}
export function partitionOrchestre(id) {
  const m = MORCEAUX.find(q => q.id === id), E = [], X = [], T = p => { const i = Math.min(m.T.length - 2, p | 0); return m.T[i] + (m.T[i + 1] - m.T[i]) * (p - i); }; let g = 11; const h = a => { g = g * 16807 % 2147483647; return (g / 2147483647 - .5) * 2 * a; };
  let av = [54, 57, 62, 66];
  const put = (L, i, n, p, d, v, o = {}) => { const t = Math.max(0, T(p) + (o.net ? 0 : h(.004))); L.push({ i, n, t, d: T(p + d) - T(p), v, ...o }); };
  m.S.forEach((s, k) => {
    const A = ARR[id][k], P0 = s.debut * 16, nb = s.notes.length; if (!A) throw new Error(`${id} : arrangement ${k} manquant`);
    // accords fondus quand la mesure n'en a qu'un
    const acs = []; for (let b = 0; b < nb; b++) { const [x, y] = s.ch[b % s.ch.length], p = P0 + b * 16; if (x === y) acs.push({ a: x, p, d: 16 }); else acs.push({ a: x, p, d: 8 }, { a: y, p: p + 8, d: 8 }); }
    for (const q of acs) {
      const v = av = voix(q.a, av), n = v.length, b = q.a.b + (q.a.b < 4 ? 36 : 24) + (A.final ? 0 : 0), b1 = b < 36 ? b + 12 : b, qu = b1 + 7 > 47 ? b1 - 5 : b1 + 7, { p, d } = q;
      if (A.nappe) v.forEach((u, j) => put(E, 'nappe', u, p, d * 1.03, A.nappe, { x: (j / (n - 1) - .5) * 1.3 }));
      if (A.basse === 'longue') put(E, 'basse', b1, p, d * .96, .85); else if (A.basse === 'fin') put(E, 'basse', b1, p, 15, 1);
      else if (A.basse) for (let i = 0; i < d; i += 2) { if (A.basse === 'elan') { if (i % 8 !== 2) put(E, 'basse', i % 8 === 6 ? qu : b1, p + i, 1.7, i % 8 ? .62 : .92); } else if (i % 4 === 0) put(E, 'basse', i % 8 ? qu : b1, p + i, A.basse === 'pas' ? 1.6 : 3, i % 8 ? .72 : .92); }
      if (A.basson) for (let i = 0; i < d; i += 4) put(E, 'basson', (i % 8 ? qu : b1) + 12, p + i, 1.7, A.basson * (i % 8 ? .8 : 1));
      if (A.piano) { const N = [b1 + 12, ...v], mo = [0, 2, 3, 4, 3, 2, 3, 1]; for (let i = 0; i < d; i += 2) put(E, 'piano', N[Math.min(mo[i / 2 % 8], n)], p + i, 4.5, A.piano * (i % 8 ? .45 + h(.05) : .66)); }
      if (A.bois) for (let i = 0; i < d; i += 2) { if (id === 'huit') put(E, 'bois', v[[0, 2, 1, 2][i / 2 % 4] % n], p + i, 2, A.bois * (i % 4 ? .75 : 1)); else if (i % 4 === 2) v.forEach(u => put(E, 'bois', u, p + i, 2, A.bois * .72)); }
      if (A.courtes) for (let i = 0; i < d; i += 2) if (i % 4 || id === 'huit') v.slice(-3).forEach(u => put(E, 'courtes', u, p + i, 1.1, A.courtes * (i % 4 ? .8 : .55)));
      if (A.ec.choeur) v.slice(-3).forEach(u => put(X, 'choeur', u + (u < 57 ? 12 : 0), p, d, A.ec.choeur));
      if (A.ec.cloches && !A.final) { const N = v.map(u => u + 12); for (let i = 0; i < d; i += 2) put(X, 'lames', N[[0, 2, 1, 3, 2, 1, 3, 2][i / 2 % 8] % n] + (i % 8 === 6 ? 12 : 0), p + i, 2, A.ec.cloches * (i % 8 ? .5 : .75)); }
    }
    for (const [ins, L, v] of A.ch || []) mesures(L).forEach((b, i) => b.forEach(([p, n, d]) => put(E, ins, n, P0 + i * 16 + p, d * 1.02, v * (.92 + .1 * Math.sin((i + p / 16) / nb * PI)))));
    // l'éclat double la mélodie ; les notes brèves restent légères
    for (const ins of ['violons', 'flute', 'clarinette', 'celli']) if (A.ec[ins]) for (const q of m.L) if (q.k === k) put(X, ins, q.n + (q.n > 81 || ins === 'clarinette' && q.n > 76 || ins === 'celli' ? -12 : ins === 'flute' && q.n < 67 ? 12 : 0), q.pas, q.l * .98, A.ec[ins] * (q.l < 3 ? .8 : 1));
    if (A.bat) for (let b = 0; b < nb; b++) for (let i = 0; i < 16; i += 2) {
      const p = P0 + b * 16 + i, B = A.bat;
      if (B === 'berce') { if (i === 8) put(E, 'balai', 0, p, 1, .55); if (i % 8 === 0) put(E, 'grosse', 0, p, 1, i ? .2 : .32, { net: 1 }); continue; }
      if (B === 'pas') { if (i % 8 === 0) put(E, 'grosse', 0, p, 1, .4, { net: 1 }); if (i % 8 === 4) put(E, 'bloc', i === 4 ? 67 : 64, p, 1, .3); continue; }
      if (i % 8 === 0) put(E, 'grosse', 0, p, 1, B === 'leger' ? .42 : .7, { net: 1 }); if (B === 'grand' && i % 8 === 6) put(E, 'grosse', 0, p, 1, .3, { net: 1 });
      if (i % 8 === 4) put(E, 'balai', 0, p, 1, B === 'leger' ? .7 : 1.1); else if (i % 4 === 2) put(E, 'balai', 0, p, 1, B === 'leger' ? .35 : .55); if (B === 'danse' && i % 8 === 6) put(E, 'bloc', 67, p, 1, .22);
    }
    const bas0 = s.ch[0][0].b + 36, tim = bas0 > 43 ? bas0 - 0 : bas0;
    if (A.bat === 'grand' || A.final) { put(E, 'timbale', tim, P0, 4, A.final ? .8 : .6, { net: 1 }); if (k) put(E, 'vague', 0, P0 - 12, 12, .5); }
    if (A.final) { [0, 4, 7, 12, 16, 19, 24].forEach((_, i) => { const S3 = s.ch[0][0].sons; put(E, 'piano', S3[i % 3] + 48 + 12 * (i / 3 | 0) + (S3[i % 3] < S3[0] ? 12 : 0), P0 + i * .5, 14, .6); put(X, 'lames', S3[i % 3] + 60 + 12 * (i / 3 | 0) + (S3[i % 3] < S3[0] ? 12 : 0), P0 + 2 + i, 6, .5); }); put(E, 'cors', s.ch[0][0].pc + 48 + (s.ch[0][0].pc < 3 ? 12 : 0), P0, 14, .9); }
  });
  return { E, X, duree: m.duree, m };
}

/* ── L'orchestre : timbres sombres et ronds, attaques douces ── */
let ir = null; // la salle : une réverbération longue et sombre
function salle(c) {
  if (ir) return ir; ir = c.createBuffer(2, TAUX * 2.6, TAUX); for (let k = 0; k < 2; k++) { const a = ir.getChannelData(k); let l = 0, e = 0; for (let i = TAUX * .016 | 0; i < a.length; i++) { const u = i / a.length, q = .5 * (1 - u) ** 2 + .05; l += ((Math.random() * 2 - 1) - l) * q; a[i] = l * Math.exp(-5.2 * u) * Math.min(1, (i / TAUX - .016) * 40); e += a[i] * a[i]; } const g = 1 / Math.sqrt(e); for (let i = 0; i < a.length; i++) a[i] *= g; } return ir;
}
function orchestre(c) {
  const rev = c.createConvolver(); rev.normalize = false; rev.buffer = salle(c);
  const sortie = c.createGain(), doux = c.createBiquadFilter(), bas = c.createBiquadFilter(), haute = c.createGain(); doux.type = 'highshelf'; doux.frequency.value = 3200; doux.gain.value = -7; bas.type = 'highpass'; bas.frequency.value = 38; sortie.connect(doux).connect(bas).connect(c.destination); haute.gain.value = .5; rev.connect(haute).connect(sortie);
  const onde = L => c.createPeriodicWave(new Float32Array(L.length + 1), new Float32Array([0, ...L]), { disableNormalization: true });
  const W = { marteau: onde([1, .42, .2, .1, .05, .025]), flute: onde([1, .2, .07, .02]), cor: onde([1, .62, .4, .22, .12, .06, .03]), clar: onde([1, .06, .34, .04, .13, .02, .05]), basson: onde([.55, .85, 1, .6, .3, .16, .08, .04]), corde: onde(Array.from({ length: 18 }, (_, i) => 1 / (i + 1) ** 1.25)), basse: onde([1, .35, .12, .04]) };
  const bruit = c.createBuffer(1, TAUX, TAUX); { const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const vib = (hz, ct) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.value = ct; o.connect(g); o.start(); return g; }, vibL = [vib(4.7, 5), vib(5.3, 5)];
  const voie = (x, env, niv = 1) => { const p = c.createStereoPanner(), g = c.createGain(), r = c.createGain(); g.gain.value = niv; r.gain.value = env; p.pan.value = x; g.connect(p); p.connect(sortie); p.connect(r); r.connect(rev); return g; };
  const V = { piano: voie(-.3, .5, .27), flute: voie(.32, .75, .15), violons: voie(-.25, .75, .15), courtes: voie(.18, .6, .09), celli: voie(.3, .65, .2), cors: voie(.4, .9, .17), cor: voie(.4, .9, .13), clarinette: voie(-.35, .6, .15), basson: voie(.22, .45, .12), lames: voie(-.4, .8, .13), bois: voie(.35, .4, .11), basse: voie(0, .2, .25), balai: voie(.25, .3, .05), bloc: voie(-.3, .45, .1), grosse: voie(0, .3, .35), vague: voie(0, .6, .05), timbale: voie(-.1, .8, .3), choeur: voie(0, 1.1, .12), nappes: [-.65, -.2, .25, .7].map(x => voie(x, .8, .062)) };
  const env = (t, d, a, r, v) => { const g = c.createGain(), p = g.gain; p.setValueAtTime(0, t); p.setTargetAtTime(v, t, a / 3); p.setTargetAtTime(0, Math.max(t + a, t + d), r / 3.5); return g; };
  const osc = (w, f, t, fin, dt = 0) => { const o = c.createOscillator(); typeof w === 'string' ? o.type = w : o.setPeriodicWave(w); o.frequency.value = f; o.detune.value = dt; o.start(t); o.stop(fin); return o; };
  const filtre = (type, f, q = .4) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const vibre = (o, t, hz, ct) => { const l = c.createOscillator(), g = c.createGain(); l.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(ct, t + .55); l.connect(g).connect(o.detune); l.start(t); l.stop(t + 14); };
  const archet = (bus, n, t, d, v, coupe, a0 = .2) => { const f = midi(n), a = Math.min(a0, .05 + d * .3), g = env(t, d, a, Math.min(.5, .12 + d * .5), v), b = filtre('lowpass', coupe); b.frequency.setValueAtTime(coupe * .6, t); b.frequency.setTargetAtTime(coupe, t, a); for (const dt of [-7, 1, 8]) { const o = osc(W.corde, f, t, t + d + 1, dt); if (d > .3) vibre(o, t, 5.1 + dt * .03, 9); o.connect(b); } b.connect(g).connect(bus); };
  const vent = (bus, w, n, t, d, v, a, coupe, ct) => { const f = midi(n), g = env(t, d * .97, a, .28, v), b = filtre('lowpass', coupe), o = osc(w, f, t, t + d + .7); if (ct && d > .3) vibre(o, t, 4.9, ct); b.frequency.setValueAtTime(f * 1.1, t); b.frequency.setTargetAtTime(coupe, t, a); o.connect(b).connect(g).connect(bus); };
  const souffle = (bus, t, d, a, r, v, type, f, q, dec = 0) => { const s = c.createBufferSource(), b = filtre(type, f, q), g = env(t, d, a, r, v); s.buffer = bruit; s.loop = true; s.start(t, dec); s.stop(t + d + r * 2); s.connect(b).connect(g).connect(bus); return b; };
  const J = {
    piano(e) { const f = midi(e.n), T = Math.min(5, Math.max(1.3, e.d * 1.3 + 1.1)), g = c.createGain(), b = filtre('lowpass', 1200), k = Math.min(3000, f * 5); g.gain.setValueAtTime(0, e.t); g.gain.linearRampToValueAtTime(e.v, e.t + .011); g.gain.setTargetAtTime(e.v * .42, e.t + .011, .22); g.gain.setTargetAtTime(0, e.t + Math.max(.35, e.d), .42); b.frequency.setValueAtTime(k, e.t); b.frequency.setTargetAtTime(Math.min(k, f * 1.9), e.t, .3); for (const dt of [-1.6, 1.7]) osc(W.marteau, f, e.t, e.t + T + 1, dt).connect(b); b.connect(g).connect(V.piano); },
    flute(e) { vent(V.flute, W.flute, e.n, e.t, e.d, e.v, Math.min(.085, .02 + e.d * .2), 2400, 11); souffle(V.flute, e.t, e.d * .9, .06, .2, e.v * .04, 'bandpass', midi(e.n) * 1.5, 1.2); },
    clarinette(e) { vent(V.clarinette, W.clar, e.n, e.t, e.d * .9, e.v, .045, 1900, 4); }, basson(e) { vent(V.basson, W.basson, e.n, e.t, e.d, e.v, .03, 1000, 3); }, cor(e) { vent(V.cor, W.cor, e.n, e.t, e.d, e.v, .2, 820, 3); }, cors(e) { vent(V.cors, W.cor, e.n, e.t, e.d, e.v, .1, 1150, 5); },
    violons(e) { archet(V.violons, e.n, e.t, e.d, e.v, 1900); }, celli(e) { archet(V.celli, e.n, e.t, e.d, e.v, 1350); }, courtes(e) { archet(V.courtes, e.n, e.t, e.d, e.v, 1500, .05); },
    nappe(e) { const f = midi(e.n), g = env(e.t, e.d, Math.min(.6, e.d * .5), 1.1, e.v), b = filtre('lowpass', 820 + 340 * e.v); for (const dt of [-11, -4, 5, 12]) { const o = osc(W.corde, f, e.t, e.t + e.d + 2, dt); vibL[dt > 0 ? 1 : 0].connect(o.detune); o.connect(b); } b.connect(g).connect(V.nappes[Math.max(0, Math.min(3, Math.round((e.x + .65) / 1.3 * 3)))]); },
    choeur(e) { const f = midi(e.n), g = env(e.t, e.d, Math.min(.7, e.d * .5), 1.2, e.v); for (const [F, q, v] of [[430, 2.2, 1], [820, 4, .55], [2300, 6, .05]]) { const b = filtre('bandpass', F, q), k = c.createGain(); k.gain.value = v; b.connect(k).connect(g); for (const dt of [-9, 8]) { const o = osc(W.corde, f, e.t, e.t + e.d + 2, dt); vibL[dt > 0 ? 0 : 1].connect(o.detune); o.connect(b); } } g.connect(V.choeur); },
    lames(e) { const f = midi(e.n); for (const [m, v, T] of [[1, 1, .6], [4, .05, .1]]) { if (f * m > 4500) continue; const g = c.createGain(); g.gain.setValueAtTime(0, e.t); g.gain.linearRampToValueAtTime(e.v * v, e.t + .008); g.gain.setTargetAtTime(0, e.t + .008, T); osc('sine', f * m, e.t, e.t + T * 6).connect(g).connect(V.lames); } },
    bois(e) { const f = midi(e.n), g = c.createGain(); g.gain.setValueAtTime(0, e.t); g.gain.linearRampToValueAtTime(e.v, e.t + .008); g.gain.setTargetAtTime(0, e.t + .008, .1); osc(W.flute, f, e.t, e.t + .8).connect(g).connect(V.bois); },
    bloc(e) { const g = c.createGain(), o = osc('sine', midi(e.n), e.t, e.t + .3); g.gain.setValueAtTime(0, e.t); g.gain.linearRampToValueAtTime(e.v, e.t + .003); g.gain.setTargetAtTime(0, e.t + .004, .03); o.connect(g).connect(V.bloc); },
    basse(e) { const g = env(e.t, e.d, .035, .25, e.v), b = filtre('lowpass', 420); osc(W.basse, midi(e.n), e.t, e.t + e.d + .8).connect(b).connect(g).connect(V.basse); },
    balai(e) { souffle(V.balai, e.t, .03, .012, .11, e.v, 'bandpass', 1500, .5, (e.t * 7.3) % .8); },
    grosse(e) { const g = c.createGain(), o = osc('sine', 96, e.t, e.t + .6); o.frequency.setTargetAtTime(47, e.t, .035); g.gain.setValueAtTime(0, e.t); g.gain.linearRampToValueAtTime(e.v, e.t + .006); g.gain.setTargetAtTime(0, e.t + .02, .09); o.connect(g).connect(V.grosse); },
    vague(e) { const b = souffle(V.vague, e.t, e.d, e.d * 2.2, .7, e.v, 'bandpass', 500, .6); b.frequency.linearRampToValueAtTime(1900, e.t + e.d); },
    timbale(e) { const g = c.createGain(), o = osc('sine', midi(e.n) * 1.06, e.t, e.t + 2.6); g.gain.setValueAtTime(0, e.t); g.gain.linearRampToValueAtTime(e.v, e.t + .01); g.gain.setTargetAtTime(0, e.t + .02, .4); o.frequency.setTargetAtTime(midi(e.n), e.t, .05); o.connect(g).connect(V.timbale); },
  };
  return J;
}
// joue une bande hors du temps, tronçon par tronçon (bien plus rapide)
async function bande(E, duree) {
  const n = Math.ceil((duree + DEBUT + 3.2) * TAUX), D = [new Float32Array(n), new Float32Array(n)], PAS = 4;
  for (let i = 0; i * PAS < duree; i++) {
    const L = E.filter(e => e.t >= i * PAS && e.t < (i + 1) * PAS); if (!L.length) continue; const c = new OfflineAudioContext(2, Math.ceil((Math.max(...L.map(e => e.t + e.d)) - i * PAS + 3.6) * TAUX), TAUX), J = orchestre(c); for (const e of L) J[e.i]({ ...e, t: e.t - i * PAS });
    const r = await c.startRendering(), o = Math.round((i * PAS + DEBUT) * TAUX); for (let q = 0; q < 2; q++) { const s = r.getChannelData(q), d = D[q]; for (let j = 0; j < s.length && o + j < n; j++) d[o + j] += s[j]; }
  }
  for (const d of D) for (let i = 1, N = TAUX * 1.2 | 0; i <= N; i++) d[n - i] *= i / N; return D;
}
export async function enregistrer(id) {
  const { E, X, duree } = partitionOrchestre(id), A = await bande(E, duree), B = await bande(X, duree); let max = 0; for (let q = 0; q < 2; q++) for (let i = 0; i < A[q].length; i++) max = Math.max(max, Math.abs(A[q][i]), Math.abs(A[q][i] + B[q][i]));
  for (const D of [A, B]) for (const d of D) { for (let i = 0; i < d.length; i++) d[i] *= .82 / max; const o = Math.round(TOP * TAUX); for (let i = -220; i <= 220; i++) d[o + i] = .9 * Math.cos(2 * PI * 2000 * i / TAUX) * Math.exp(-((i / 60) ** 2)); } return { A, B, duree };
}
function fichier(D) {
  const n = D[0].length, k = D.length, v = new DataView(new ArrayBuffer(44 + n * 2 * k)), mot = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); mot(0, 'RIFF'); v.setUint32(4, 36 + n * 2 * k, true); mot(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, k, true); v.setUint32(24, TAUX, true); v.setUint32(28, TAUX * 2 * k, true); v.setUint16(32, 2 * k, true); v.setUint16(34, 16, true); mot(36, 'data'); v.setUint32(40, n * 2 * k, true);
  for (let i = 0; i < n; i++) for (let q = 0; q < k; q++) v.setInt16(44 + (i * k + q) * 2, Math.max(-1, Math.min(1, D[q][i])) * 32767, true); return new Blob([v], { type: 'audio/wav' });
}
export async function wav(id) { const { A, B } = await enregistrer(id); return { base: fichier(A), eclat: fichier(B) }; }
