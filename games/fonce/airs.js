// « Fonce » : les cinq airs originaux, un par lieu. Accords (un par mesure de quatre temps) et chants (note:durée en temps, r = silence).
// orchestre.js les enregistre ; pendant la course, musique.js relit les accords pour que les fruits ramassés sonnent toujours juste.
const TEMPO = { marche: 126, port: 116, vignes: 108, neige: 104, fete: 132 }; // battements par minute, les mêmes dans parcours.rs : les fruits tombent en croches
const m = s => s.replace(/\s*\|\s*/g, ' ').trim();
const MA = m('F#5:.5 A5:.5 D5:1 F#5:.5 E5:.5 D5:1 | A4:.5 D5:.5 F#5:1 A5:1.5 F#5:.5 | G5:1 B5:.5 A5:.5 G5:.5 F#5:.5 E5:1 | E5:.5 F#5:.5 G5:.5 E5:.5 C#5:2 | D5:.5 F#5:.5 B5:1 A5:.5 G5:.5 F#5:1 | G5:.5 F#5:.5 E5:1 B4:1 E5:1 | ');
const PA = m('C5:1.5 F5:.5 A5:2 | G5:1.5 E5:.5 C5:2 | D5:1.5 F5:.5 A#5:1 A5:1 | G5:3 E5:.5 G5:.5 | A5:1.5 G5:.5 F5:1 D5:1 | F5:1.5 D5:.5 A#4:1 D5:1 | ');
const VA = m('E5:1 B5:1.5 A5:.5 G5:1 | E5:1 G5:1.5 F#5:.5 E5:1 | D5:1 G5:1 B5:1.5 A5:.5 | A5:2 F#5:1 D5:1 | C5:1 E5:1 A5:1.5 G5:.5 | G5:1.5 F#5:.5 E5:1 B4:1 | ');
const NA = m('C#5:1 E5:1 A5:1.5 G#5:.5 | G#5:1 E5:1 B4:2 | A5:1 F#5:1 C#5:1 F#5:1 | E5:3 C#5:.5 D5:.5 | D5:1 F#5:1 B5:1.5 A5:.5 | G#5:1 B5:1 E5:2 | ');
const FA = m('G5:.5 E5:.5 C5:1 G5:.5 A5:.5 G5:1 | D5:.5 G5:.5 B5:1 A5:.5 G5:.5 D5:1 | C5:.5 E5:.5 A5:1 C6:1 A5:1 | G5:1.5 B5:.5 E5:2 | F5:.5 A5:.5 C6:1 A5:.5 G5:.5 F5:1 | E5:.5 G5:.5 C6:1 G5:1 E5:1 | ');
const MAc = 'D D/F# G6 A7 Bm7 Em7 ', PAc = 'F Am7 A#maj7 C Dm7 A#maj7 ', VAc = 'Em C G D Am7 Em ', NAc = 'A C#m7 Dmaj7 A/C# Bm7 E7 ', FAc = 'C G/B Am7 Em7 F C/E ';
// qui : qui chante ; cordes, choeur, cor, basse, marimba, piano, tambour, balai : niveaux ; dit : réponses dans les silences ; contre : contrechant
export const AIRS = {
  marche: { bpm: TEMPO.marche, gros: 'x..x..x.', parties: [
    { ac: MAc + 'G>A7 D', ch: MA + ' D5:.5 E5:.5 F#5:.5 G5:.5 A5:1 C#5:1 D5:2 r:1 A4:1', qui: { clarinette: 1 }, cordes: .35, basson: .9, marimba: .8, balai: .5, tambour: .4 },
    { ac: MAc + 'A7sus4>A7 D', ch: MA + ' E5:.5 F#5:.5 G5:.5 A5:.5 B5:1 C#5:1 D5:3 r:1', qui: { flute: .8, clarinette: .7 }, cordes: .7, basson: .9, marimba: .9, balai: .8, tambour: .8, cor: .4, dit: .6 },
    { ac: 'G A/G F#m7 Bm7 Em7 A7 Dmaj7 D7', ch: m('B5:2 A5:.5 G5:.5 B5:1 | A5:3 E5:1 | A5:1.5 G5:.5 F#5:1 C#5:1 | D5:3 F#5:1 | G5:2 F#5:.5 E5:.5 B4:1 | C#5:1 E5:1 A5:1 G5:1 | F#5:3 D5:1 | F#5:2 E5:1 D5:1'), qui: { violons: 1, celli: .6 }, cordes: .9, basse: 1, marimba: .6, balai: .6, tambour: .7, cor: .7, piano: .5, dit: .7, contre: .7 },
    { ac: 'Bm F#m G D/F# Em7 Bm G A7', ch: m('B4:1 D5:.5 F#5:.5 B5:1 A5:1 | A5:1 F#5:1 C#5:2 | B4:.5 D5:.5 G5:1.5 F#5:.5 E5:1 | F#5:1.5 E5:.5 D5:2 | E5:.5 G5:.5 B5:1 A5:.5 G5:.5 E5:1 | D5:1 F#5:1 B4:2 | B4:1 D5:1 G5:1 B5:1 | A5:2 G5:1 E5:1'), qui: { celli: 1, lames: .35 }, cordes: .55, basson: .8, marimba: 1, tambour: .5, choeur: .35, dit: .4 },
    { ac: MAc + 'G>A7 D', ch: MA + ' D5:.5 E5:.5 F#5:.5 G5:.5 A5:1 C#5:1 D5:3 r:1', qui: { violons: .8, flute: .6, clarinette: .5 }, cordes: 1, basse: 1, basson: .7, marimba: .9, balai: 1, tambour: 1, cor: .9, choeur: .4, timbale: .7, contre: .8 }] },
  port: { bpm: TEMPO.port, gros: 'x...x.x.', parties: [
    { ac: PAc + 'Gm7 C7sus4>C7', ch: PA + ' A#5:1 A5:1 G5:1 F5:1 F5:1 G5:1 E5:2', qui: { flute: 1 }, cordes: .55, basse: .8, marimba: .6, balai: .4, piano: .5 },
    { ac: PAc + 'Gm7>C7 F', ch: PA + ' A#5:1 A5:.5 G5:.5 E5:1 G5:1 F5:3 r:1', qui: { flute: .7, celli: .7 }, cordes: .8, basse: 1, marimba: .8, balai: .8, tambour: .7, cor: .6, piano: .4, dit: .6 },
    { ac: 'A#maj7 C/A# Am7 Dm7 Gm7 C7 Fmaj7 F7', ch: m('D5:1 F5:1 A5:1.5 F5:.5 | G5:2 E5:1 C5:1 | E5:1 G5:1 C6:1.5 A5:.5 | A5:2 F5:2 | D5:1 G5:1 A#5:1.5 A5:.5 | G5:1 E5:1 C5:1 E5:1 | A5:3 G5:.5 F5:.5 | A5:2 D#5:1 F5:1'), qui: { violons: 1, cors: .5 }, cordes: 1, basse: 1, marimba: .6, balai: .7, tambour: .8, cor: .6, choeur: .5, piano: .5, dit: .6, contre: .7 },
    { ac: 'Dm Am A#maj7 F Gm Dm A#maj7 C7', ch: m('F5:1 E5:.5 D5:.5 A4:2 | C5:1 E5:1 A5:2 | D5:1 F5:1 A#5:1.5 A5:.5 | A5:2 C5:1 F5:1 | G5:1.5 A5:.5 A#5:1 D5:1 | F5:1.5 E5:.5 D5:2 | D5:1 F5:1 A5:1 F5:1 | G5:2 E5:1 G5:1'), qui: { cors: 1, piano: .4 }, cordes: .6, basse: .7, marimba: .8, tambour: .35, choeur: .6, dit: .6 },
    { ac: PAc + 'Gm7>C7 F', ch: PA + ' A#5:1 A5:.5 G5:.5 E5:1 G5:1 F5:3 r:1', qui: { violons: .9, flute: .6, celli: .4 }, cordes: 1.05, basse: 1, marimba: .8, balai: .9, tambour: 1, cor: .9, choeur: .5, timbale: .7, contre: .8 }] },
  vignes: { bpm: TEMPO.vignes, gros: 'x..xx...', parties: [
    { ac: VAc + 'C B7', ch: VA + ' C5:1 E5:1 G5:1 E5:1 F#5:1.5 E5:.5 D#5:2', qui: { celli: 1 }, cordes: .5, basse: .7, piano: .7, tambour: .3 },
    { ac: VAc + 'Am7>B7 Em', ch: VA + ' A5:1 G5:1 F#5:1 D#5:1 E5:3 r:1', qui: { clarinette: .8, violons: .5 }, cordes: .8, basse: 1, piano: .55, marimba: .6, balai: .7, tambour: .8, cor: .5, dit: .6 },
    { ac: 'G D/F# Em7 Bm7 C G/B Am7 D7', ch: m('B5:2 G5:1 D5:1 | A5:2 F#5:1.5 D5:.5 | G5:1 B5:1 D6:1.5 B5:.5 | A5:1 F#5:1 D5:2 | E5:1 G5:1 C6:1.5 B5:.5 | B5:1 A5:.5 G5:.5 D5:2 | E5:1 A5:1 C6:1 B5:1 | A5:2 F#5:1 A5:1'), qui: { violons: 1, cors: .5 }, cordes: 1, basse: 1, piano: .5, marimba: .6, balai: .8, tambour: .9, cor: .7, choeur: .5, dit: .5, contre: .8 },
    { ac: 'Am Em D G C G/B Am7 B7', ch: m('A4:1 C5:1 E5:1.5 A5:.5 | G5:1.5 F#5:.5 E5:2 | F#5:1 A5:1 D5:1 F#5:1 | G5:2 B4:1 D5:1 | E5:1 G5:1 C6:1 B5:1 | B5:1.5 A5:.5 G5:2 | A5:1 G5:1 E5:1 C5:1 | B4:1 D#5:1 F#5:1 A5:1'), qui: { flute: 1 }, cordes: .6, choeur: .7, piano: .8, basse: .6, dit: .5 },
    { ac: VAc + 'Am7>B7 Em', ch: VA + ' A5:1 G5:1 F#5:1 D#5:1 E5:3 r:1', qui: { violons: .8, celli: .8, clarinette: .4 }, cordes: 1.05, basse: 1, piano: .5, marimba: .7, balai: .9, tambour: 1, cor: .9, choeur: .6, timbale: .8, contre: .8 }] },
  neige: { bpm: TEMPO.neige, gros: 'x...x...', parties: [
    { ac: NAc + 'F#m7 Dmaj7>E', ch: NA + ' A5:1 G#5:.5 F#5:.5 C#5:1 F#5:1 F#5:1 A5:1 G#5:1 B5:1', qui: { piano: 1, lames: .5 }, cordes: .4, choeur: .5, piano: .5, grelots: .5 },
    { ac: NAc + 'Bm7>E7 A', ch: NA + ' D5:1 F#5:1 G#5:1 B5:1 A5:3 r:1', qui: { flute: .8, lames: .4 }, cordes: .75, basse: .9, piano: .55, marimba: .5, grelots: .8, cor: .5, choeur: .4, tambour: .5, dit: .6 },
    { ac: 'F#m D A E F#m D Bm7 E7sus4>E7', ch: m('C#5:2 F#5:1 A5:1 | A5:1.5 F#5:.5 D5:2 | E5:1 A5:1 C#6:1.5 B5:.5 | B5:2 G#5:1 E5:1 | A5:1 C#6:1 A5:1 F#5:1 | F#5:1 A5:1 D6:1.5 C#6:.5 | B5:1 F#5:1 D5:1 F#5:1 | A5:2 G#5:2'), qui: { violons: .9, celli: .7 }, cordes: 1, basse: 1, piano: .5, marimba: .5, grelots: .7, tambour: .7, cor: .7, choeur: .6, dit: .6, contre: .7 },
    { ac: 'D E/D C#m7 F#m7 Bm7 E7 A E7', ch: m('F#5:3 A5:1 | G#5:2 B5:1 G#5:1 | E5:1.5 G#5:.5 B5:1 G#5:1 | A5:2 E5:1 C#5:1 | D5:1 F#5:1 A5:1 F#5:1 | G#5:1.5 F#5:.5 E5:1 D5:1 | C#5:1 E5:1 A5:2 | G#5:2 B5:1 D5:1'), qui: { choeurs: .8, piano: .6 }, cordes: .6, basse: .6, choeur: .4, piano: .6, grelots: .4, dit: .7 },
    { ac: NAc + 'Bm7>E7 A', ch: NA + ' D5:1 F#5:1 G#5:1 B5:1 A5:3 r:1', qui: { violons: .8, flute: .6, lames: .4 }, cordes: 1.05, basse: 1, piano: .5, marimba: .6, grelots: .9, tambour: .9, cor: .9, choeur: .6, timbale: .8, contre: .8 }] },
  fete: { bpm: TEMPO.fete, gros: 'x..x..x.', parties: [
    { ac: FAc + 'Dm7 G7', ch: FA + ' D5:.5 F5:.5 A5:1 C6:.5 B5:.5 A5:1 G5:1 B5:1 D5:1 F5:1', qui: { clarinette: 1, lames: .3 }, cordes: .4, basson: 1, marimba: .9, balai: .7, tambour: .6 },
    { ac: FAc + 'Dm7>G7 C', ch: FA + ' D5:.5 F5:.5 A5:1 B5:.5 A5:.5 G5:1 C6:2 C5:1 r:1', qui: { flute: .8, clarinette: .7 }, cordes: .7, basson: .8, basse: .6, marimba: .9, balai: 1, tambour: .9, cor: .5, dit: .5 },
    { ac: 'Fmaj7 G Em7 Am7 Dm7 G7 C C7', ch: m('A5:2 C6:1 A5:1 | B5:2 G5:1 D5:1 | G5:1 B5:1 D6:1.5 B5:.5 | C6:2 A5:1 E5:1 | F5:1 A5:1 D6:1.5 C6:.5 | B5:1 A5:1 G5:1 F5:1 | E5:1 G5:1 C6:2 | A#5:2 G5:1 E5:1'), qui: { violons: 1, celli: .7 }, cordes: 1, basse: 1, marimba: .7, balai: .8, tambour: .9, cor: .8, choeur: .5, piano: .4, dit: .6, contre: .8 },
    { ac: 'Am E7/G# Am/G D/F# F C/E Dm7 G7', ch: m('A5:1 E5:.5 A5:.5 C6:1 B5:1 | B5:1 G#5:1 E5:2 | C6:1 B5:.5 A5:.5 E5:2 | F#5:1 A5:1 D6:1 A5:1 | C6:1.5 A5:.5 F5:1 A5:1 | G5:1.5 E5:.5 C5:2 | D5:1 F5:1 A5:1 D5:1 | B5:2 G5:1 F5:1'), qui: { celli: .9, lames: .5 }, cordes: .6, basson: .9, marimba: 1, balai: .5, tambour: .6, choeur: .5, dit: .5 },
    { ac: FAc + 'Dm7>G7 C', ch: FA + ' D5:.5 F5:.5 A5:1 B5:.5 A5:.5 G5:1 C6:2 C5:1 r:1', qui: { violons: .8, flute: .6, clarinette: .6 }, cordes: 1.05, basse: 1, basson: .7, marimba: .9, balai: 1, tambour: 1.05, cor: 1, choeur: .5, timbale: .8, contre: .9 }] },
};
const NOMS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }; export const cl = s => (NOMS[s[0]] + (s[1] === '#' ? 1 : 0)) % 12, haut = s => cl(s) + 12 * (+s.at(-1) + 1);
const GENRES = { '': [0, 4, 7], m: [0, 3, 7], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], 6: [0, 4, 7, 9], '7sus4': [0, 5, 7, 10] };
export function notes(s) { const [n, b] = s.split('/'), r = n.match(/^[A-G]#?/)[0], g = GENRES[n.slice(r.length)]; if (!g) throw new Error('accord inconnu : ' + s); return { pc: g.map(i => (cl(r) + i) % 12), b: cl(b || r) }; }
// tous les accords d'un air, à la suite : [début en temps, classes de notes]
export const suite = id => { let t = 0; const S = []; for (const p of AIRS[id].parties) for (const c of p.ac.trim().split(/\s+/)) { const l = c.split('>'); l.forEach((a, j) => S.push([t + j * 4 / l.length, notes(a).pc])); t += 4; } return { S, temps: t, duree: t * 60 / AIRS[id].bpm }; };
