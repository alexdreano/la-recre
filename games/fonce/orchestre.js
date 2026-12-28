// « Fonce » : la partition jouée par l'orchestre. Le jeu ne charge pas ce fichier : il a servi à enregistrer musique/*.m4a (les airs sont dans airs.js).
// Pour refaire un morceau : dans la console du navigateur, (await import('/games/fonce/orchestre.js')).wav('port') rend un fichier WAV
// (une demi-seconde de marge de chaque côté de la boucle), puis : afconvert -f m4af -d aac -b 112000 port.wav games/fonce/musique/port.m4a
import { AIRS, notes, haut } from './airs.js';
const midi = n => 440 * Math.pow(2, (n - 69) / 12), TAUX = 44100, PI = Math.PI;

/* ── Conduite des voix, puis qui joue quoi ── */
function accord(s, av) { // les voix bougent le moins possible d'un accord à l'autre
  const { pc, b } = notes(s), L = pc.map(p => { const o = []; for (let k = 50; k <= 71; k++) if (k % 12 === p) o.push(k); return o; }); let best = null, m = 1e9;
  const f = (i, q) => { if (i === L.length) { const t = [...q].sort((x, y) => x - y); let c = 0; for (let j = 0; j < t.length; j++) { c += Math.abs(t[j] - (av[Math.min(j, av.length - 1)])); if (j && t[j] - t[j - 1] < 2) c += 40; } if (t.at(-1) - t[0] > 15) c += 6; if (c < m) { m = c; best = t; } return; } for (const k of L[i]) f(i + 1, [...q, k]); }; f(0, []);
  let g = b + 36; if (g < 38) g += 12; return { v: best, b: g, pc };
}
const OSTI = [[0, 2, 1, 3, 2, 1, 3, 2], [0, 1, 2, 3, 1, 2, 3, 1], [2, 0, 3, 1, 2, 3, 1, 2]], ACC = [1, .5, .62, .9, .5, .66, .92, .55]; // le marimba court en croches, les appuis suivent le tambour
export function partition(id) {
  const P = AIRS[id], E = [], t1 = 60 / P.bpm, D = 4 * t1; let t = 0, av = [54, 57, 62, 66], g = 11; const h = a => { g = g * 16807 % 2147483647; return (g / 2147483647 - .5) * 2 * a; };
  P.parties.forEach((p, np) => {
    const ms = p.ac.trim().split(/\s+/), ac = ms.flatMap((m, k) => m.split('>').map((s, j, l) => { const a = accord(s, av); av = a.v; return { ...a, s: t + (k + j / l.length) * D, D: D / l.length, k, tete: !j }; })), fin = t + ms.length * D; let u = t; const enT = x => ac.findLast(a => a.s <= x + 1e-6) || ac[0];
    for (const m of p.ch.trim().split(/\s+/)) {
      const [n, d] = m.split(':'), l = +d * t1; if (n !== 'r') {
        const ar = .84 + .2 * Math.sin((u - t) / (fin - t) * PI), app = (u - t) / t1 % 4 < .01 ? 1.06 : (u - t) / t1 % 1 < .01 ? 1 : .9; // la phrase monte puis se pose
        for (const q in p.qui) { const k = haut(n) - (['celli', 'cors', 'choeurs'].includes(q) ? 12 : 0); E.push({ i: q, n: k, t: Math.max(0, u + h(.006)), d: l * (['clarinette', 'flute'].includes(q) && +d <= .5 ? .82 : .97), v: p.qui[q] * ar * app * (1 + h(.05)) }); }
        if (p.dit && +d >= 2) { const a = enT(u + t1), L = []; for (let q = 72; q < 90; q++) if (a.pc.includes(q % 12)) L.push(q); const N = Math.round((+d - 1) * 2); for (let q = 0; q < Math.min(4, N); q++) E.push({ i: q % 2 ? 'lames' : 'lames', n: L[[1, 2, 3, 2][q] % L.length], t: u + t1 * (1 + q / 2) + h(.006), d: t1, v: p.dit * (.62 - q * .07) }); }
      } u += l;
    }
    if (Math.abs(u - fin) > .01) throw new Error(`${id}, partie ${np + 1} : chant de ${(u - t) / t1} temps, accords de ${(fin - t) / t1}`);
    ac.forEach(({ v, b, s, D, k, tete }, i) => {
      if (p.cordes) v.forEach((n, j) => E.push({ i: 'nappe', n, t: s, d: D * 1.04, v: p.cordes * (.86 + .2 * Math.sin((k + .5) / ms.length * PI)), x: (j / (v.length - 1) - .5) * 1.3 }));
      if (p.choeur) for (const n of v.slice(-3)) E.push({ i: 'choeur', n, t: s, d: D, v: p.choeur });
      if (p.cor) E.push({ i: 'cor', n: v[1], t: s, d: D * .96, v: p.cor * .55 });
      // contrechant : deux blanches qui marchent vers l'accord suivant
      if (p.contre) { const w = ac[(i + 1) % ac.length].v, a = v[v.length - 2], but = w[w.length - 2], c = v.filter(n => n !== a).sort((x, y) => Math.abs(x - but) - Math.abs(y - but))[0]; if (D > 3 * t1) E.push({ i: 'cors', n: a, t: s, d: 2 * t1, v: p.contre * .5 }, { i: 'cors', n: c, t: s + 2 * t1, d: 2 * t1 * .95, v: p.contre * .42 }); else E.push({ i: 'cors', n: a, t: s, d: D * .95, v: p.contre * .5 }); }
      const T = Math.round(D / t1), b5 = b + 7 > 50 ? b - 5 : b + 7;
      for (let q = 0; q < T * 2; q++) {
        const c = (tete ? 0 : 4) + q, u = s + q * t1 / 2, x = P.gros[c % 8] === 'x';
        if (p.basse && x) E.push({ i: 'basse', n: c % 8 === 6 || c % 8 === 4 ? b5 : b, t: u, d: t1 * (c % 8 ? .85 : 1.3), v: p.basse * (c % 8 ? .8 : 1) }); if (p.basson && c % 2 === 0) E.push({ i: 'basson', n: (c % 4 ? b5 : b) + 12 - (b > 45 ? 12 : 0), t: u + h(.004), d: t1 * .42, v: p.basson * (c % 4 ? .72 : 1) });
        if (p.marimba) { const N = v.map(n => n + 12 > 79 ? n : n + 12); E.push({ i: 'bois', n: N[OSTI[(k + np) % 3][c % 8] % N.length], t: u + h(.004), d: t1 / 2, v: p.marimba * ACC[c % 8] * (1 + h(.08)) }); }
        if (p.piano) { const N = [b + 12, ...v]; if (c % 8 !== 7) E.push({ i: 'piano', n: N[Math.min([0, 2, 3, 4, 3, 2, 3, 1][c % 8], N.length - 1)], t: Math.max(0, u + h(.007)), d: t1 * 1.8, v: p.piano * (c % 8 ? .4 + h(.05) : .6) }); }
        if (p.tambour) { if (x) E.push({ i: 'tambour', n: c % 8 === 0 ? 0 : 3, t: u, d: .3, v: p.tambour * (c % 8 ? .62 : 1) }); if (c % 8 === 4 && !x || k % 4 === 3 && c % 8 > 5) E.push({ i: 'tambour', n: 7, t: u, d: .2, v: p.tambour * .4 }); }
        if (p.balai) { E.push({ i: 'balai', n: 0, t: u, d: .05, v: p.balai * (c % 4 === 2 ? 1 : c % 2 ? .42 : .55) }); if (c % 4 === 3) E.push({ i: 'balai', n: 0, t: u + t1 / 4, d: .05, v: p.balai * .3 }); }
        if (p.grelots) E.push({ i: 'grelots', n: 0, t: u, d: .05, v: p.grelots * (c % 2 ? .4 : c % 4 ? .7 : 1) });
      }
      if (p.timbale && tete && k % 4 === 0) E.push({ i: 'timbale', n: b, t: s, d: 1.6, v: p.timbale });
      if (np && !k && tete) E.push({ i: 'souffle', n: 0, t: Math.max(0, s - t1 * 2), d: t1 * 2, v: .5 * (p.cordes || .5) }); // on respire avant chaque nouvelle partie
    });
    t = fin;
  });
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
  const V = { piano: voie(-.12, .55, .3), flute: voie(.22, .75, .17), violons: voie(-.3, .75, .15), celli: voie(.28, .65, .2), cors: voie(.35, .9, .17), cor: voie(.4, .9, .13), clarinette: voie(.12, .6, .15), lames: voie(-.35, .8, .16), bois: voie(-.25, .45, .15), basse: voie(0, .25, .32), balai: voie(.3, .3, .05), timbale: voie(-.1, .8, .3), basson: voie(.16, .4, .17), tambour: voie(-.06, .4, .4), grelots: voie(.32, .5, .03), souffle: voie(0, .8, .05), choeur: voie(0, 1.1, .11), choeurs: voie(0, 1, .22), nappes: [-.65, -.2, .25, .7].map(x => voie(x, .8, .062)) };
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
    basson(e) { const f = midi(e.n), g = env(e.t, e.d, .03, .16, e.v), b = filtre('lowpass', 900, .7), n = filtre('peaking', 480, 1.4); n.gain.value = 5; b.frequency.setValueAtTime(1100, e.t); b.frequency.setTargetAtTime(520, e.t + .02, .12); osc(W.cor, f, e.t, e.t + e.d + .5).connect(b).connect(n).connect(g).connect(V.basson); },
    tambour(e) { const f = midi(38 + e.n), g = c.createGain(), o = osc('sine', f * 1.5, e.t, e.t + .9); g.gain.setValueAtTime(0, e.t); g.gain.linearRampToValueAtTime(e.v, e.t + .006); g.gain.setTargetAtTime(0, e.t + .012, .1); o.frequency.setTargetAtTime(f, e.t, .035); o.connect(g).connect(V.tambour); const s = c.createBufferSource(), b = filtre('lowpass', 700), k = env(e.t, .012, .004, .07, e.v * .35); s.buffer = bruit; s.start(e.t, (e.t * 3.7) % .8); s.stop(e.t + .15); s.connect(b).connect(k).connect(V.tambour); },
    grelots(e) { const s = c.createBufferSource(), b = filtre('bandpass', 4200, 2.2), g = env(e.t, .02, .012, .12, e.v); s.buffer = bruit; s.start(e.t, (e.t * 5.1) % .8); s.stop(e.t + .3); s.connect(b).connect(g).connect(V.grelots); },
    souffle(e) { const s = c.createBufferSource(), b = filtre('bandpass', 700, .7), g = c.createGain(); g.gain.setValueAtTime(0, e.t); g.gain.linearRampToValueAtTime(e.v, e.t + e.d * .96); g.gain.linearRampToValueAtTime(0, e.t + e.d + .25); b.frequency.setValueAtTime(500, e.t); b.frequency.linearRampToValueAtTime(1500, e.t + e.d); s.buffer = bruit; s.loop = true; s.start(e.t); s.stop(e.t + e.d + .3); s.connect(b).connect(g).connect(V.souffle); },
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
