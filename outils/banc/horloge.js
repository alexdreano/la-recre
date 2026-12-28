// Chargé avant le jeu par banc.mjs : hasard semé, temps et images avancés à la main, dessins comptés. Deux passages identiques donnent la même image.
(() => {
  let s = 12345; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const vrai = performance.now.bind(performance), D0 = 1798400000000; let T = 1000, n = 0, file = new Map(); performance.now = () => T; Date.now = () => D0 + T;
  requestAnimationFrame = f => { file.set(++n, f); return n; }; cancelAnimationFrame = i => { file.delete(i); }; document.hasFocus = () => true;
  // une fois le jeu prêt : toujours la même heure de départ, et des minuteries qui suivent l'horloge figée. Pendant le chargement, elles restent vraies
  const minuts = new Map(), vraies = {}; let joue = false, m0 = 1e9; for (const [k, ote, rep] of [['setTimeout', 'clearTimeout', 0], ['setInterval', 'clearInterval', 1]]) { const f = vraies[k] = window[k].bind(window), g = window[ote].bind(window); window[k] = (h, d = 0, ...a) => { if (!joue || typeof h !== 'function') return f(h, d, ...a); minuts.set(++m0, { f: h, a, t: T + (+d || 0), r: rep ? Math.max(1, +d || 0) : 0 }); return m0; }; window[ote] = i => { minuts.delete(i) || g(i); }; }
  { const d = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'currentTime'); Object.defineProperty(BaseAudioContext.prototype, 'currentTime', { ...d, get() { return joue ? T / 1000 : d.get.call(this); } }); } // la musique aussi suit l'horloge figée
  const B = window.banc = { depart(x) { T = 20000; s = x; joue = true; }, vrai, js: 0, c: {}, sans: '', seme(x) { s = x; }, raz() { B.c = {}; B.js = 0; }, pas(dt = 1000 / 60) { T += dt; for (const [i, m] of [...minuts].sort((a, b) => a[1].t - b[1].t || a[0] - b[0])) if (m.t <= T && minuts.has(i)) { if (m.r) m.t = T + m.r; else minuts.delete(i); m.f(...m.a); } const L = file; file = new Map(); const a = vrai(); for (const f of L.values()) f(T); B.js += vrai() - a; } };
  const P = WebGL2RenderingContext.prototype, { enable, disable, scissor } = P; let vp = [0, 0, 0, 0];
  const viewport = P.viewport; P.viewport = function (...a) { vp = a; return viewport.apply(this, a); };
  const plus = (k, x = 1) => { B.c[k] = (B.c[k] || 0) + x; };
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const f = P[k], e = k.startsWith('drawE'), inst = /Inst/.test(k); P[k] = function (...a) {
    const nb = a[e ? 1 : 2], ombre = vp[2] === vp[3] && vp[2] >= 256, effet = nb <= 6 && !ombre, sc = !ombre && !effet; plus('dessins'); plus('triangles', nb / 3 * (inst ? a[e ? 4 : 3] : 1));
    if (B.sans === 'ombres' && ombre || B.sans === 'effets' && effet || B.sans === 'scene' && sc) return;
    if (B.sans === 'pixels' && sc) { enable.call(this, 3089); scissor.call(this, 0, 0, 1, 1); f.apply(this, a); disable.call(this, 3089); return; } return f.apply(this, a); }; }
  for (const k of ['useProgram', 'bufferData', 'bufferSubData', 'texImage2D', 'texSubImage2D', 'bindFramebuffer']) { const f = P[k]; P[k] = function (...a) { plus(k); if (k.startsWith('buffer')) plus('octets', a[k === 'bufferData' ? 1 : 2]?.byteLength || 0); return f.apply(this, a); }; }
  const rendus = new Set(), ctx = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...a) { if (type === 'webgl2') rendus.add(this); return ctx.call(this, type, ...a); }; // un canevas à plat ne doit pas être touché
  B.toile = () => [...rendus].filter(c => c.isConnected).sort((a, b) => b.width * b.height - a.width * a.height)[0];
  B.etat = () => document.querySelector('.jeu')?.dataset.st || document.body?.dataset.screen || 'load'; // Froufrou a sa propre interface
  B.pret = () => !!window.jeu && B.etat() !== 'load' && ![...document.querySelectorAll('.charge:not(.parti)')].some(c => getComputedStyle(c).visibility !== 'hidden');
  B.photo = () => { const c = B.toile(); return { url: c.toDataURL('image/png'), l: c.width, h: c.height, st: B.etat() }; };
  B.touche = code => { for (const t of ['keydown', 'keyup']) { dispatchEvent(new KeyboardEvent(t, { code, key: code === 'Space' ? ' ' : code, bubbles: true })); B.pas(1); } };
  // temps moyen d'une image, attente de la carte graphique comprise : la meilleure de plusieurs séries, car tout le reste ne fait que ralentir
  B.mesure = (N = 30, series = 3) => { const g = B.toile().getContext('webgl2'), px = new Uint8Array(4), fin = () => { const t = g.getParameter(g.READ_FRAMEBUFFER_BINDING); g.bindFramebuffer(g.READ_FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); g.bindFramebuffer(g.READ_FRAMEBUFFER, t); }; let best = 1e9; for (let k = 0; k < series; k++) { fin(); const a = vrai(); for (let i = 0; i < N; i++) { B.pas(); g.flush(); } fin(); best = Math.min(best, (vrai() - a) / N); } return best; };
})();
