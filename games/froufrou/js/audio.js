// La musique (six airs originaux, musique/*.m4a, écrits et joués par orchestre.js) et les bruitages, boisés et accordés à l'air du moment.
const AIRS = { // durée exacte de la boucle, et cinq notes de l'air pour accorder les bruitages
  valse: [48 * 3 * 60 / 104, [65, 67, 69, 72, 74]], flanerie: [32 * 4 * 60 / 104, [67, 69, 71, 74, 76]], flocons: [24 * 4 * 60 / 76, [62, 64, 66, 69, 71]],
  mystere: [24 * 4 * 60 / 88, [62, 65, 67, 69, 72]], bal: [32 * 4 * 60 / 118, [60, 62, 64, 67, 69]], promenade: [24 * 4 * 60 / 84, [64, 67, 69, 71, 74]],
};
const LIEUX = { hiver: 'flocons', noel: 'flocons', espace: 'flocons', sirenes: 'flocons', soiree: 'valse', valentin: 'valse', conte: 'valse', ballet: 'valse', balroyal: 'valse', printemps: 'flanerie', ete: 'flanerie', france: 'flanerie', patissiere: 'flanerie', bonbons: 'flanerie',
  automne: 'promenade', japon: 'promenade', egypte: 'promenade', halloween: 'mystere', pirates: 'mystere', carnaval: 'bal', anniv: 'bal', manga: 'bal', popstar: 'bal', mexique: 'bal', heroine: 'bal', disco: 'bal' };
const MARGE = .25, FORT = .9; // la boucle commence un quart de seconde après le début du fichier
let ctx, master, music, salle, on = true, id = 'flanerie', src = null, pas = 0, rate = -1e9, sansAir = false;
const prets = new Map(), encours = new Set(), f = n => 440 * 2 ** ((n - 69) / 12);

function preparer(i) {
  if (prets.has(i) || encours.has(i)) return; encours.add(i);
  fetch(new URL(`../musique/${i}.m4a`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, non) => ctx.decodeAudioData(a, ok, non)))
    .then(b => { prets.set(i, b); for (const k of prets.keys()) if (prets.size > 2 && k !== id) prets.delete(k); }).catch(() => { rate = performance.now(); }).finally(() => { encours.delete(i); });
}
function couper(d) { if (!src) return; const { g, s } = src; src = null; g.gain.setTargetAtTime(0, ctx.currentTime, d / 4); s.stop(ctx.currentTime + d * 1.6); }
function vivre() { // le bon air, avec un fondu ; rien ne joue quand le son est coupé ou l'onglet caché
  if (!ctx) return; if (document.hidden) { if (ctx.state === 'running') ctx.suspend(); return; } if (ctx.state === 'suspended') ctx.resume();
  if (!on || sansAir || (src && src.id === id)) return; if (!prets.has(id)) { if (!encours.size && performance.now() - rate > 5000) preparer(id); return; }
  couper(1.6); const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = prets.get(id); s.loop = true; s.loopStart = MARGE; s.loopEnd = MARGE + AIRS[id][0]; g.gain.value = 0; g.gain.setTargetAtTime(FORT, ctx.currentTime, .6); s.connect(g).connect(music); s.start(0, MARGE * 2); src = { s, g, id };
}
// marimba : une lame de bois et son tube ; souffle : un froissement d'étoffe
function lame(n, t, v, d = .5) { const g = ctx.createGain(); g.connect(master); g.connect(salle); for (const [m, a, l] of [[1, 1, 1], [2, .10, .6], [3.93, .07, .16]]) { const o = ctx.createOscillator(), e = ctx.createGain(); o.frequency.value = f(n) * m; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v * a, t + .006); e.gain.setTargetAtTime(0, t + .008, d * l / 4); o.connect(e).connect(g); o.start(t); o.stop(t + d * 2); } }
let bruit; function souffle(t, d, v, a, b) { if (!bruit) { bruit = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const D = bruit.getChannelData(0); let l = 0; for (let i = 0; i < D.length; i++) D[i] = (l += (Math.random() * 2 - 1 - l) * .3) * 1.6; } const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = bruit; q.type = 'bandpass'; q.Q.value = .8; q.frequency.setValueAtTime(a, t); q.frequency.exponentialRampToValueAtTime(b, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .35); g.gain.linearRampToValueAtTime(0, t + d); s.connect(q).connect(g).connect(master); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
const note = k => { const G = AIRS[id][1], n = G.length; return G[((k % n) + n) % n] + 12 * Math.floor(k / n); };
const BRUITS = {
  tap: t => lame(note(2), t, .16, .22),
  wear: t => { souffle(t, .22, .13, 500, 1500); const k = pas++ % 5; lame(note(k), t + .05, .17); lame(note(k + 2), t + .12, .13); }, // les tenues essayées montent la gamme
  tick: t => lame(note(pas++ % 8), t, .11, .16),
  win: t => { [0, 2, 3, 5, 7].forEach((k, i) => lame(note(k), t + i * .1, .2, .9)); [5, 7, 8].forEach(k => lame(note(k), t + .56, .1, 1.4)); },
  star: t => { lame(note(5), t, .17, .8); lame(note(7), t + .09, .13, 1); },
  photo: t => { souffle(t, .05, .3, 1100, 600); lame(note(0), t + .01, .16, .12); souffle(t + .1, .07, .22, 700, 1200); lame(note(3), t + .11, .13, .3); },
};
export const Sound = {
  start() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A();
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 6; lim.connect(ctx.destination); master = ctx.createGain(); master.gain.value = on ? .8 : 0; master.connect(lim);
    music = ctx.createGain(); music.gain.value = .55; music.connect(master); salle = ctx.createGain(); salle.gain.value = .22; const d = ctx.createDelay(), r = ctx.createGain(), b = ctx.createBiquadFilter(); d.delayTime.value = .13; r.gain.value = .35; b.type = 'lowpass'; b.frequency.value = 1600; salle.connect(d).connect(b).connect(master); b.connect(r).connect(d);
    vivre(); setInterval(vivre, 250); document.addEventListener('visibilitychange', vivre);
  },
  theme(t) { id = LIEUX[t] || 'flanerie'; pas = 0; vivre(); },
  // 0 : musique et bruitages ; 1 : bruitages ; 2 : rien
  regler(n) { on = n < 2; sansAir = n > 0; if (!ctx) return; master.gain.setTargetAtTime(on ? .8 : 0, ctx.currentTime, .05); if (n) couper(.3); else vivre(); },
  play(n) { if (ctx && on && BRUITS[n]) BRUITS[n](ctx.currentTime + .005); },
  get etat() { return { id, joue: src?.id, prets: [...prets.keys()], ctx: ctx?.state }; },
};
