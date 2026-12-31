// Les motifs des tissus, tels que les montrent les pastilles de couleur. Sur la poupée, ils viennent du relevé (rust/complet.bin).
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const TAU = Math.PI * 2, canvas = c => { const o = document.createElement('canvas'); o.width = o.height = c; return o; };
// ---------- motifs : rouge = couleur 2, vert = blanc/accent
const A = 'rgb(255,0,0)', Bc = 'rgb(0,255,0)';
const wrapDraw = (g, S, x, y, r, f) => { for (const a of [-S, 0, S]) for (const b of [-S, 0, S]) if (x + a > -r && x + a < S + r && y + b > -r && y + b < S + r) { g.save(); g.translate(x + a, y + b); f(g); g.restore(); } };
const shapes = {
  star: (g, r, n = 5, k = .45) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI - Math.PI / 2, q = i % 2 ? r * k : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); },
  heart: (g, r) => { g.beginPath(); g.moveTo(0, r * .9); g.bezierCurveTo(-r * 1.5, -r * .1, -r * .9, -r * 1.1, 0, -r * .4); g.bezierCurveTo(r * .9, -r * 1.1, r * 1.5, -r * .1, 0, r * .9); g.fill(); },
  flake: (g, r) => { g.lineWidth = r * .13; g.lineCap = 'round'; g.strokeStyle = g.fillStyle; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); for (const q of [.45, .72]) { g.moveTo(-r * .25, -r * (q + .2)); g.lineTo(0, -r * q); g.lineTo(r * .25, -r * (q + .2)); } g.stroke(); g.restore(); } },
  flower: (g, r, c2 = Bc) => { for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * TAU / 5); g.beginPath(); g.ellipse(0, -r * .58, r * .36, r * .46, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = c2; g.beginPath(); g.arc(0, 0, r * .28, 0, 7); g.fill(); },
  leaf: (g, r) => { g.beginPath(); g.moveTo(0, -r); g.bezierCurveTo(r * .9, -r * .5, r * .7, r * .5, 0, r * .8); g.bezierCurveTo(-r * .7, r * .5, -r * .9, -r * .5, 0, -r); g.fill(); g.fillRect(-r * .05, r * .7, r * .1, r * .4); },
  bat: (g, r) => { g.beginPath(); g.moveTo(0, -r * .28); g.lineTo(r * .12, -r * .45); g.lineTo(r * .2, -r * .2); g.quadraticCurveTo(r * .6, -r * .6, r * 1.1, -r * .35); g.quadraticCurveTo(r * .8, 0, r * .85, r * .25); g.quadraticCurveTo(r * .55, r * .02, r * .42, r * .3); g.quadraticCurveTo(r * .2, r * .1, 0, r * .5); for (const [a, b, c, d] of [[-.2, .1, -.42, .3], [-.55, .02, -.85, .25], [-.8, 0, -1.1, -.35], [-.6, -.6, -.2, -.2]]) g.quadraticCurveTo(a * r, b * r, c * r, d * r); g.lineTo(-r * .12, -r * .45); g.closePath(); g.fill(); },
  pumpkin: (g, r) => { for (const x of [-.5, .5, -.25, .25, 0]) { g.beginPath(); g.ellipse(x * r, 0, r * .42, r * .68, 0, 0, 7); g.fill(); } g.fillStyle = Bc; g.fillRect(-r * .09, -r * .98, r * .18, r * .34); },
};
const scatter = (n, r, seed, f) => (g, S) => { const R = rng(seed), P = []; let t = 0; while (P.length < n && t++ < 4000) { const x = R() * S, y = R() * S; if (P.every(p => { let dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy); return dx * dx + dy * dy > r * r * 4.8; })) P.push([x, y]); } P.forEach(([x, y], i) => wrapDraw(g, S, x, y, r * 1.6, g => { g.rotate((R() - .5) * 0 + (i * 2.4 % 1 - .5) * 1.1); f(g, r * (.8 + (i * .37 % 1) * .35), i); })); };
const PAT = {
  uni: [.2, () => { }],
  rayures: [.052, (g, S) => { g.fillStyle = A; g.fillRect(0, 0, S, S * .42); }],
  pois: [.05, (g, S) => { g.fillStyle = A; for (const [x, y] of [[.25, .25], [.75, .75]]) { g.beginPath(); g.arc(x * S, y * S, S * .13, 0, 7); g.fill(); } }],
  vichy: [.034, (g, S) => { g.fillStyle = 'rgba(255,0,0,.5)'; g.fillRect(0, 0, S / 2, S); g.fillRect(0, 0, S, S / 2); }],
  ecossais: [.11, (g, S) => { for (const r of [0, 1]) { g.save(); if (r) g.transform(0, 1, 1, 0, 0, 0); g.fillStyle = 'rgba(255,0,0,.5)'; g.fillRect(0, S * .1, S, S * .36); g.fillStyle = 'rgba(0,255,0,.65)'; g.fillRect(0, S * .7, S, S * .03); g.fillRect(0, S * .26, S, S * .02); g.fillStyle = 'rgba(255,0,0,.8)'; g.fillRect(0, S * .82, S, S * .05); g.restore(); } }],
  fleurs: [.15, scatter(15, 48, 5, (g, r) => { g.fillStyle = A; shapes.flower(g, r); })],
  etoiles: [.12, scatter(17, 38, 9, (g, r) => { g.fillStyle = A; shapes.star(g, r); })],
  coeurs: [.12, scatter(18, 36, 3, (g, r) => { g.fillStyle = A; shapes.heart(g, r); })],
  flocons: [.13, scatter(15, 46, 11, (g, r, i) => { g.fillStyle = i % 2 ? A : Bc; shapes.flake(g, r); })],
  feuilles: [.14, scatter(17, 42, 21, (g, r, i) => { g.fillStyle = i % 3 ? A : Bc; shapes.leaf(g, r); })],
  chauvesouris: [.15, scatter(12, 46, 31, (g, r) => { g.fillStyle = A; shapes.bat(g, r); })],
  citrouilles: [.14, scatter(13, 46, 41, (g, r) => { g.fillStyle = A; shapes.pumpkin(g, r); })],
  leopard: [.12, scatter(34, 27, 51, (g, r, i) => { g.fillStyle = 'rgba(255,0,0,.4)'; g.beginPath(); g.ellipse(0, 0, r * .8, r * .6, i, 0, 7); g.fill(); g.strokeStyle = A; g.lineWidth = r * .42; g.beginPath(); g.arc(0, 0, r * .85, i, i + 2.2); g.stroke(); g.beginPath(); g.arc(0, 0, r * .85, i + 3, i + 5); g.stroke(); })],
  ecailles: [.052, (g, S) => { const n = 2, w = S / n, h = w * .5; for (let j = 5; j >= -1; j--) for (let i = -1; i <= n; i++) { const x = (i + (j & 1) * .5 + .5) * w, y = j * h; g.beginPath(); g.arc(x, y, w * .54, 0, 7); const q = g.createRadialGradient(x, y, 0, x, y, w * .54); q.addColorStop(0, 'rgb(0,0,0)'); q.addColorStop(.62, 'rgb(50,0,0)'); q.addColorStop(.86, 'rgb(150,0,0)'); q.addColorStop(.93, A); q.addColorStop(1, 'rgb(230,90,0)'); g.fillStyle = q; g.fill(); } }],
  verticales: [.052, (g, S) => { g.fillStyle = A; g.fillRect(0, 0, S * .45, S); }],
  losanges: [.085, (g, S) => { for (const y of [0, S]) for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? 'rgb(255,0,0)' : 'rgb(190,0,0)'; g.beginPath(); g.moveTo(i * S / 2, y - S / 2); g.lineTo(i * S / 2 + S / 4, y); g.lineTo(i * S / 2, y + S / 2); g.lineTo(i * S / 2 - S / 4, y); g.fill(); } }],
  confettis: [.12, scatter(46, 15, 61, (g, r, i) => { g.fillStyle = [A, 'rgb(150,0,0)', 'rgb(200,120,0)'][i % 3]; if (i % 4 === 0) { g.beginPath(); g.arc(0, 0, r * .8, 0, 7); g.fill(); } else g.fillRect(-r, -r * .42, r * 2, r * .84); })],
  tourbillon: [.15, (g, S) => { for (const [x, y] of [[.25, .25], [.75, .75]]) wrapDraw(g, S, x * S, y * S, S * .3, g => { g.strokeStyle = A; g.lineCap = 'round'; for (let a = 0; a < 17; a += .14) { g.lineWidth = S * (.012 + a * .0012); g.beginPath(); g.moveTo(Math.cos(a) * a * S * .0125, Math.sin(a) * a * S * .0125); g.lineTo(Math.cos(a + .18) * (a + .18) * S * .0125, Math.sin(a + .18) * (a + .18) * S * .0125); g.stroke(); } }); }],
  vagues: [.075, (g, S) => { const n = 2, w = S / n; for (let j = 5; j >= -1; j--) for (let i = -1; i <= n; i++) { const x = (i + (j & 1) * .5 + .5) * w, y = S - j * w * .5; g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, w * .5, 0, 7); g.fill(); g.strokeStyle = A; g.lineWidth = S * .018; for (const r of [.47, .33, .19]) { g.beginPath(); g.arc(x, y, w * r, 0, 7); g.stroke(); } } }],
  galaxie: [.26, (g, S) => { const R = rng(71); for (let i = 0; i < 26; i++) { const r = S * (.08 + R() * .14), v = 40 + R() * 70 | 0; wrapDraw(g, S, R() * S, R() * S, r, g => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgba(0,${v},0,.8)`); q.addColorStop(1, `rgba(0,${v},0,0)`); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); }); } for (let i = 0; i < 210; i++) { g.fillStyle = i % 3 ? Bc : A; const x = R() * S, y = R() * S; if (i % 14) { g.beginPath(); g.arc(x, y, .7 + R() * 1.6, 0, 7); g.fill(); } else wrapDraw(g, S, x, y, 14, g => shapes.star(g, 6 + R() * 7, 4, .25)); } }],
  eclairs: [.12, scatter(16, 40, 81, (g, r, i) => { g.fillStyle = i % 3 ? A : Bc; g.beginPath(); for (const [x, y] of [[.25, -1.1], [-.6, .15], [-.05, .15], [-.25, 1.1], [.6, -.2], [.08, -.2]]) g.lineTo(x * r, y * r); g.fill(); })],
};
export const PATTERNS = Object.keys(PAT);
const cache = {};
function motif(n) { if (!cache[n]) { const c = canvas(n === 'uni' ? 4 : 512), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.width); PAT[n][1](g, c.width); cache[n] = c; } return cache[n]; }
export function patternSwatch(n, c1, c2, S = 72) {
  const c = canvas(S), g = c.getContext('2d'), t = canvas(S), h = t.getContext('2d'), H = n => [1, 3, 5].map(i => parseInt(n.slice(i, i + 2), 16)), a = H(c1), b = H(c2);
  const k = Math.min(1, .075 / PAT[n][0]) , src = motif(n); h.drawImage(src, 0, 0, src.width * k, src.width * k, 0, 0, S, S);
  const d = h.getImageData(0, 0, S, S); for (let i = 0; i < d.data.length; i += 4) { const r = d.data[i] / 255, q = d.data[i + 1] / 255; for (let j = 0; j < 3; j++) d.data[i + j] = (a[j] * (1 - r) + b[j] * r) * (1 - q) + 252 * q; } g.putImageData(d, 0, 0); return c;
}
