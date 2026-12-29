// La musique de « Plouf » : chaque bond joue une note de marimba, tout de suite, et dirige l'orchestre jusqu'au bond suivant.
// Les musiciens sont enregistrés note par note (musique/*.m4a, voir orchestre.js) : ils suivent donc exactement le rythme du jeu, même quand il accélère.
import { audio, midi } from './son.js';
import { AIRS } from './airs.js';

const suite = (a, b, p) => Array.from({ length: Math.floor((b - a) / p) + 1 }, (_, i) => a + i * p);
// notes enregistrées, durée d'une case, durée tenue, part de salle, niveau (et gain rendu à la lecture)
export const BANQUE = {
  cordes: { notes: suite(38, 82, 4), pas: 6.5, tenue: 5, salle: .55, niv: .075, gain: 1.6 }, piano: { notes: suite(36, 88, 4), pas: 2.6, tenue: 1, salle: .4, niv: .07 }, basse: { notes: suite(29, 53, 4), pas: 4, tenue: 2.9, salle: .2, niv: .16 },
  flute: { notes: suite(62, 90, 4), pas: 2.8, tenue: 1.8, salle: .6, niv: .12 }, cor: { notes: suite(46, 70, 4), pas: 4, tenue: 2.8, salle: .75, niv: .12 }, choeur: { notes: suite(50, 78, 4), pas: 6.5, tenue: 5, salle: .85, niv: .085, gain: 1.4 },
};

/* ── Marimba et cloches douces, calculés ici pour partir sans aucun retard ── */
const TIMBRES = { // partiels : [rapport, force, durée]
  marimba: { T: 1.7, L: n => [[1, 1, .62 - (n - 60) * .008], [3.93, .2, .11], [9.6, .035, .035], [2, .05, .3]], coup: .1 },
  cloche: { T: 2.6, L: () => [[1, 1, .85], [2, .28, .55], [3.01, .09, .3], [4.2, .03, .14]], coup: .0 },
}, frappes = new Map();
function frappe(quoi, n) {
  const k = quoi + n; let b = frappes.get(k); if (b) return b; const { T, L, coup } = TIMBRES[quoi], sr = 44100, N = T * sr | 0, f = midi(n), d = new Float32Array(N); let bruit = 0;
  for (const [r, v, tau] of L(n)) { const w = 2 * Math.PI * f * r / sr; if (f * r > 7000) continue; const c = 2 * Math.cos(w), e = Math.exp(-1 / (tau * .42 * sr)); let y1 = 0, y2 = -Math.sin(w), g = v; for (let i = 0; i < N; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; d[i] += y * g; g *= e; } }
  for (let i = 0; i < 900; i++) { bruit += (Math.random() * 2 - 1 - bruit) * .08; d[i] += bruit * coup * 3 * (1 - i / 900) ** 2; } for (let i = 0; i < 110; i++) d[i] *= i / 110; for (let i = N - 4000; i < N; i++) d[i] *= (N - i) / 4000;
  b = new AudioBuffer({ length: N, numberOfChannels: 1, sampleRate: sr }); b.copyToChannel(d, 0); frappes.set(k, b); return b;
}

export function creerMusique() {
  const sons = {}; let fini = false, demande = null, rate = -1e9, file = Object.keys(BANQUE), pas = 0, id = 'matin', ton = 0, suivant = null, tenues = [], bus = null, M = AIRS.matin[0], ailes = 0;
  const charger = async () => { while (file.length && !fini) { const k = file[0]; try { const r = await fetch(new URL(`musique/${k}.m4a`, import.meta.url)); if (!r.ok) throw new Error(r.status); const a = await r.arrayBuffer(); sons[k] = await new Promise((ok, non) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 24000).decodeAudioData(a, ok, non)); file.shift(); } catch { rate = performance.now(); break; } } demande = null; };
  const veiller = () => { if (file.length && !demande && !fini && performance.now() - rate > 5000) demande = charger(); }; veiller();
  // on prépare les notes du chant avant qu'elles servent
  let pre = [...new Set(Object.values(AIRS).flatMap(L => L.flatMap(m => m.chant)))].sort((a, b) => a - b); const preparer = () => { if (fini || !pre.length) return; frappe('marimba', pre.shift()); setTimeout(preparer, 12); }; setTimeout(preparer, 600);
  // le marimba et les cloches des bonds sont des bruitages (g, v) ; l'orchestre passe par la porte de la musique (o, w)
  const sortie = () => { const c = audio.ctx; if (bus?.c === c) return bus; const g = c.createGain(), v = c.createGain(), l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 5200; l.Q.value = .3; g.gain.value = .6; v.gain.value = .4; g.connect(l).connect(audio.master || c.destination); if (audio.verb) v.connect(audio.verb); const o = c.createGain(), w = c.createGain(), m = c.createBiquadFilter(); m.type = 'lowpass'; m.frequency.value = 5200; m.Q.value = .3; o.gain.value = .6; w.gain.value = .4; o.connect(m).connect(audio.porte); w.connect(audio.salle); tenues = []; return bus = { c, g, v, o, w }; };
  function frapper(quoi, n, vol, t = audio.ctx.currentTime, x = 0, zik = false) { if (!audio.ctx) return; const S = sortie(), { c } = S, g = zik ? S.o : S.g, v = zik ? S.w : S.v, s = c.createBufferSource(), k = c.createGain(); s.buffer = frappe(quoi, Math.max(33, Math.min(100, n))); k.gain.value = vol; s.connect(k); let o = k; if (x && c.createStereoPanner) { o = c.createStereoPanner(); o.pan.value = x; k.connect(o); } o.connect(g); o.connect(v); s.start(t); }
  function jouer(quoi, n, vol, t, d, lache = .25) { // une note tenue par un musicien, qu'on peut relâcher plus tôt
    const b = sons[quoi]; if (!b || !audio.ctx) return; const { c, o: g } = sortie(), B = BANQUE[quoi]; let i = 0; vol *= B.gain || 1; B.notes.forEach((m, j) => { if (Math.abs(m - n) < Math.abs(B.notes[i] - n)) i = j; }); const r = 2 ** ((n - B.notes[i]) / 12), s = c.createBufferSource(), k = c.createGain(), fin = Math.min(d, (B.pas - .35) / r); s.buffer = b; s.playbackRate.value = r; k.gain.setValueAtTime(vol, t); k.gain.setTargetAtTime(0, t + fin, lache); s.connect(k).connect(g); s.start(t, i * B.pas + .1 - .004, B.pas - .12); s.stop(t + fin + lache * 7); const v = { quoi, k, s, fin: t + fin }; tenues.push(v); return v;
  }
  const relacher = (t, lache, quoi) => { tenues = tenues.filter(v => { if (v.fin < t) return false; if (quoi && !quoi.includes(v.quoi)) return true; try { v.k.gain.cancelScheduledValues(t); v.k.gain.setTargetAtTime(0, t, lache); v.s.stop(t + lache * 7); } catch { } return false; }); };
  const avancer = () => { if (pas % 4 === 0 && suivant) { [id, ton] = suivant; suivant = null; pas = 0; } const L = AIRS[id]; M = L[(pas >> 2) % L.length]; return pas++ % (L.length * 4); };

  // l'orchestre pendant un bond de d secondes ; n : nombre de couronnes, chacune fait entrer un pupitre
  function orchestre(i, d, n, t, force = 1) {
    const q = i % 4, large = d > .44, B = i >= 64, dur = n > 4; veiller();
    if (q === 0) { relacher(t, .22, ['cordes', 'choeur']); const D = d * 4 + .5; M.v.forEach((v, k) => jouer('cordes', v + ton, (B ? .46 : .4) * force * (k ? 1 : 1.1), t, D, .3)); if (n > 0) jouer('cordes', M.v.at(-1) + 12 + ton, .13 * force, t, D, .3); if (n > 2) M.v.slice(-3).forEach(v => jouer('choeur', v + ton, .26 * force, t, D, .35)); if (dur) jouer('cordes', M.b + 12 + ton, .34 * force, t, D, .3); }
    if (q % 2 === 0) { relacher(t, .08, ['basse', 'cor']); jouer('basse', (q && !(i & 4) ? M.b + (M.b < 36 ? 7 : -5) : M.b) + ton + (M.b + ton < 29 ? 12 : 0), .16 * force, t, d * 1.85, .1); if (n > 1) jouer('cor', M.contre[q / 2] + ton, .3 * force, t, d * 1.95, .16); }
    // piano : l'accord s'égrène entre deux bonds
    const A = [M.b + 12, ...M.v], P = [[0, 2], [3, 1], [2, 4], [3, 2]][q]; jouer('piano', A[Math.min(P[0], A.length - 1)] + ton, .46 * force, t, d * 1.4, .3); if (large) jouer('piano', A[Math.min(P[1], A.length - 1)] + 12 + ton, .3 * force, t + d / 2, d, .3); else if (q % 2 === 0) jouer('piano', A[1] + 12 + ton, .24 * force, t + d / 2, d, .3);
    if (n > 3 && !dur) frapper('cloche', M.v[(i * 2) % M.v.length] + 12 + ton, .05 * force, t + d / 2, .4, true); if (dur && q === 0) tambour(t, .2 * force); if (dur && q === 3) tambour(t + d / 2, .1 * force);
  }
  const tambour = (t, vol) => { audio.tone({ f: midi(M.b + 12 + ton) * 1.05, to: midi(M.b + ton + 12) * .94, type: 'sine', dur: .7, vol, t, attack: .012, bus: sortie().o, verb: audio.salle }); };
  const vit = () => audio.ctx && audio.ctx.state !== 'closed';
  return {
    get pas() { return pas; }, get note() { return M.chant[Math.max(0, pas - 1) % 4] + ton; }, pret: () => !file.length,
    // l'air de l'heure qu'il est ; il commence à la mesure suivante
    air(nom, t = 0, net) { suivant = [nom, t]; if (net) { pas = 0; } },
    // un bond : sa note, puis l'accompagnement. Bien visé, une cloche double la note plus haut, et la série ajoute une tierce
    bond(d, n, parfait, serie, t = audio.ctx?.currentTime) {
      const i = avancer(), m = M.chant[i % 4] + ton; if (!vit()) return m; frapper('marimba', m, .52, t); frapper('marimba', m - 12, .17, t); if (parfait) frapper('cloche', m + 12 > 93 ? m : m + 12, .13, t, .2); if (serie > 1) { const h = M.v.map(v => v + 12 + ton).filter(v => v < m - 2).at(-1); if (h) frapper('marimba', h, .16 + Math.min(.08, serie * .015), t, -.25); }
      if (n > 0 && (i >= 64 || i % 32 >= 16)) jouer('flute', m, .34, t, d * .94, .09); if (n > 2 && i >= 64) jouer('cordes', m, .24, t, d, .12); orchestre(i, d, n, t); return m;
    },
    // en vol sous la libellule : l'orchestre seul porte la grenouille
    vol(d, n, t = audio.ctx?.currentTime) { const i = avancer(); if (vit()) { orchestre(i, d, Math.max(2, n), t, 1.05); frapper('marimba', M.chant[i % 4] + ton, .2, t); jouer('flute', M.chant[i % 4] + ton, .55, t, d * .95, .1); } },
    // à la fin d'une partie, l'air continue tout bas
    calme(n, t = audio.ctx?.currentTime) { const i = avancer(); if (!vit()) return; orchestre(i, .82, Math.min(n, 2), t, .62); jouer(i % 32 < 16 ? 'piano' : 'flute', M.chant[i % 4] + ton, i % 32 < 16 ? .5 : .16, t, .8, .2); },
    taire(l = .25) { if (vit() && bus) relacher(audio.ctx.currentTime, l); }, neuf() { bus = null; tenues = []; },

    /* ── Bruitages : ronds, boisés, pris dans l'accord du moment ── */
    feuille() { audio.noise({ dur: .07, vol: .1, type: 'lowpass', f: 620, attack: .006 }); },
    champignon() { audio.tone({ f: 150, to: 420, type: 'sine', dur: .34, vol: .2, attack: .02 }); if (vit()) M.v.forEach((v, k) => frapper('marimba', v + 12 + ton, .2, audio.ctx.currentTime + .05 + k * .06, k * .15 - .2)); },
    langue() { audio.tone({ f: 260, to: 620, type: 'sine', dur: .1, vol: .13, attack: .015 }); },
    gober(k) { audio.tone({ f: 380, to: 190, type: 'sine', dur: .09, vol: .16, attack: .006 }); if (vit()) { const N = [...M.v, ...M.v.map(v => v + 12)]; frapper('cloche', N[k % N.length] + 12 + ton, .17, audio.ctx.currentTime + .04); frapper('marimba', N[(k + 2) % N.length] + 12 + ton, .18, audio.ctx.currentTime + .11); } },
    frelon() { audio.tone({ f: 210, to: 95, type: 'sine', dur: .2, vol: .24, attack: .008 }); if (vit()) [0, 2, 3].forEach((k, j) => frapper('marimba', M.v[Math.min(k, M.v.length - 1)] + 12 + ton, .26, audio.ctx.currentTime + .05 + j * .07)); },
    fleur(k) { if (vit()) { const t = audio.ctx.currentTime, N = [...M.v, ...M.v.map(v => v + 12)]; for (let j = 0; j < 3; j++) frapper('cloche', N[Math.min(N.length - 1, k + j)] + 12 + ton, .16, t + j * .075, j * .2 - .2); } },
    couronne() { if (vit()) { const t = audio.ctx.currentTime, N = [M.b + 12, ...M.v, ...M.v.map(v => v + 12), M.v[0] + 24]; N.forEach((v, j) => { frapper('marimba', v + ton, .3, t + j * .07, j / N.length - .5); if (j > 2) frapper('cloche', v + ton, .1, t + j * .07 + .035, .5 - j / N.length); }); M.v.forEach(v => jouer('cor', v + ton, .22, t + .1, 1.6, .4)); } },
    libellule() { if (vit()) { const t = audio.ctx.currentTime; [...M.v, ...M.v.map(v => v + 12)].forEach((v, j) => frapper('marimba', v + ton, .26, t + j * .055, j * .12 - .4)); } audio.noise({ dur: .6, vol: .07, type: 'bandpass', f: 500, to: 1100, attack: .2 }); },
    lumiere() { if (vit()) { const N = [...M.v, ...M.v.map(v => v + 12)]; frapper('cloche', N[ailes++ % N.length] + 12 + ton, .16); } },
    croque() { audio.tone({ f: 170, to: 62, type: 'sine', dur: .18, vol: .4, attack: .004 }); if (vit()) for (const [n, k] of [[45, 0], [40, .09], [36, .2]]) frapper('marimba', n, .42, audio.ctx.currentTime + k); audio.noise({ dur: .08, vol: .2, type: 'lowpass', f: 900, attack: .004 }); },
    aie() { if (vit()) for (const [n, k] of [[52, 0], [48, .08], [43, .17], [36, .28]]) frapper('marimba', n, .36, audio.ctx.currentTime + k); },
    chute() { audio.tone({ f: 330, to: 120, type: 'sine', dur: .36, vol: .16, attack: .02 }); this.taire(.5); },
    plouf(f = 1) { audio.noise({ dur: .5, vol: .3 * f, type: 'lowpass', f: 1100, to: 200, attack: .012 }); audio.tone({ f: 170, to: 62, type: 'sine', dur: .32, vol: .3 * f, attack: .01 }); audio.tone({ f: 240, to: 520, type: 'sine', dur: .12, vol: .13 * f, at: .16, attack: .015 }); audio.tone({ f: 320, to: 690, type: 'sine', dur: .09, vol: .08 * f, at: .27, attack: .012 }); },
    remonte() { audio.tone({ f: 170, to: 440, type: 'sine', dur: .34, vol: .16, attack: .03 }); },
    tonnerre() { audio.noise({ dur: 1.9, vol: .24, type: 'lowpass', f: 190, to: 50, at: .35, attack: .12, verb: true }); },
    fin(rec) { if (!vit()) return; const t = audio.ctx.currentTime + .15, N = rec ? [0, 1, 2, 3, 4, 5, 6] : [4, 2, 1, 0], V = [...M.v, ...M.v.map(v => v + 12)]; N.forEach((k, j) => { frapper('marimba', V[Math.min(k, V.length - 1)] + ton, .32, t + j * .13); if (rec) frapper('cloche', V[Math.min(k, V.length - 1)] + 12 + ton, .1, t + j * .13); }); },
    arreter() { fini = true; this.taire(.3); },
    dbg: { frapper, sons, regler(p) { pas = p; } },
  };
}
