// Les dessins des cartes : emblèmes des familles, icônes, et la carte posée sur la table (dessus et dos).
import { CARTES, FAMILLES } from './cartes.js';
import { toile } from './formes.js';
// tracés dans un carré de 24
export const EMBLEMES = {
  foret: 'M3.500 21C3 11 9 3.500 21 3c.6 11-5 17.500-13.500 17.200C9 15 11.500 11.500 15.500 8.500 10 11 7 15 5.500 21.500z',
  eau: 'M12 1.800c4.300 5.600 7.200 9 7.200 13.100a7.200 7.200 0 0 1-14.400 0C4.800 10.800 7.700 7.400 12 1.800zM8 14.500c0 2.600 1.600 4.400 4 4.800-1-1.300-2-2.600-2.200-5z',
  ferme: 'M12 7.300C9.500 5.300 3.800 5.600 3.800 12c0 5.800 3.700 10 6.200 10 1 0 1.300-.5 2-.5s1 .5 2 .5c2.500 0 6.200-4.200 6.200-10 0-6.400-5.700-6.700-8.200-4.700zM11.800 6.200C11.700 3.500 13.200 1.500 16.500 1.300c.1 3-1.700 4.900-4.700 4.900z',
  soleil: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM10.700.8h2.600v4.200h-2.600zM10.700 19h2.600v4.200h-2.600zM.8 10.700H5v2.600H.8zM19 10.700h4.200v2.600H19zM3.200 5l1.800-1.800 3 3-1.800 1.800zM16 17.800l1.800-1.800 3 3-1.800 1.800zM3.200 19l3-3L8 17.800l-3 3zM16 6.200l3-3L20.800 5l-3 3z',
};
const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true">${extra}<path d="${d}" fill="currentColor"/></svg>`;
export const embleme = f => svg(EMBLEMES[f]);
// les rôles : un choc, un bouclier, une croix, un sens interdit
const ROLE = {
  attaque: 'M12 .8l2.500 5.300 5.300-2.600-1.600 5.700 5.500 1.600-4.900 3 3.200 4.900-5.700-.5-.3 5.800L12 19.500 8 24l-.3-5.800-5.700.5 3.200-4.900-4.900-3 5.500-1.600L4.200 3.500l5.300 2.600z',
  defense: 'M12 1.200c3 2 6.200 3 9.500 3.100 0 8.700-2.600 14.900-9.500 18.500C5.100 19.200 2.500 13 2.500 4.300 5.800 4.200 9 3.200 12 1.200z',
  soutien: 'M8.300 4.200a2.200 2.200 0 0 1 2.200-2.200h3a2.200 2.200 0 0 1 2.200 2.200v4.100h4.100a2.200 2.200 0 0 1 2.200 2.200v3a2.200 2.200 0 0 1-2.200 2.200h-4.100v4.100a2.200 2.200 0 0 1-2.200 2.200h-3a2.200 2.200 0 0 1-2.200-2.200v-4.100H4.200A2.200 2.200 0 0 1 2 13.500v-3a2.200 2.200 0 0 1 2.200-2.200h4.100z',
  blocage: 'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zM7.500 9.700h9a2.300 2.300 0 0 1 0 4.600h-9a2.300 2.300 0 0 1 0-4.600z',
};
// la surprise de chaque table
const SURPRISE = {
  miettes: 'M12 2a10 10 0 1 0 10 10 4 4 0 0 1-4.500-4.500A4.500 4.500 0 0 1 12 2zM8 7.500a1.700 1.700 0 1 1 0 3.400 1.700 1.700 0 0 1 0-3.400zM8.500 14a1.700 1.700 0 1 1 0 3.400 1.700 1.700 0 0 1 0-3.400zM15 13a1.700 1.700 0 1 1 0 3.400 1.700 1.700 0 0 1 0-3.400z',
  noisettes: 'M12 1.500c1 1.600 1.300 2 3 2.500 4 1 6.500 3 6.500 5.500H2.500C2.500 7 5 5 9 4c1.700-.5 2-.9 3-2.500zM3.500 11.500h17c0 5.500-4.500 9-8.500 11-4-2-8.500-5.500-8.500-11z',
  manege: 'M12 3a9 9 0 0 1 8.600 6.300l2.400-.4-3.700 5.300-4.600-4 2.700-.4A6 6 0 0 0 7 8.700L4.600 6.900A9 9 0 0 1 12 3zM12 21a9 9 0 0 1-8.600-6.300l-2.400.4 3.700-5.300 4.600 4-2.700.4A6 6 0 0 0 17 15.300l2.400 1.800A9 9 0 0 1 12 21z',
  confiture: 'M6 1.500h12a1.500 1.500 0 0 1 1.500 1.500v2A1.500 1.500 0 0 1 18 6.500H6A1.500 1.500 0 0 1 4.500 5V3A1.500 1.500 0 0 1 6 1.500zM5.500 8h13c1.800 1.500 2 3 2 5v5.500a4 4 0 0 1-4 4h-9a4 4 0 0 1-4-4V13c0-2 .2-3.500 2-5zM12 19c3-2 4-3.200 4-4.800a2.100 2.100 0 0 0-4-1 2.100 2.100 0 0 0-4 1c0 1.600 1 2.800 4 4.800z',
  glace: 'M10.700 1h2.600v3.300L15.500 3l1.300 2.200-3.500 2v2.500l2.200-1.300v-4h2.600v2.600l2.800-1.700 1.300 2.300-2.800 1.600 2.200 1.300-1.300 2.200L16.800 12l3.500 1.300-1.300 2.200 2.200 1.300-1.300 2.300-2.800-1.700V20h-2.600v-4l-2.200-1.300v2.500l3.500 2-1.300 2.200-1.200-.7V23h-2.600v-3.300L8.500 21l-1.300-2.200 3.500-2v-2.500L8.500 15.600v4H5.900V17l-2.800 1.700-1.300-2.300 2.800-1.600-2.200-1.300 1.300-2.200L7.200 12l-3.500-1.300L5 8.500 2.800 7.200l1.300-2.300 2.800 1.700V4h2.600v4l2.200 1.300V6.800l-3.500-2L9.500 2.600l1.200.7z',
  cachette: 'M12 5.500c4 0 5.500-1.500 9-1.500 1.500 0 2.500 2 2 6-.5 5-3 8-6.500 8-2.500 0-3-2-4.500-2s-2 2-4.500 2C4 18 1.500 15 1 10c-.5-4 .5-6 2-6 3.500 0 5 1.500 9 1.500zM7.500 8.500C5.500 8.500 4 10 4 11s1.500 2.500 3.500 2.500S11 12.500 11 11.500s-1.500-3-3.500-3zM16.500 8.500c-2 0-3.500 2-3.500 3s1.500 2 3.500 2S20 12 20 11s-1.500-2.500-3.500-2.500z',
  dodo: 'M9.500 2A10.500 10.500 0 1 0 22 14.500 8.500 8.500 0 0 1 9.500 2zM14 2h7v2l-4 4.500h4v2.300h-7.500V8.600l4-4.300H14z',
  piment: 'M17 5.500c.2-2.300 1.500-4 4-4.500l.8 2.300c-1.500.4-2.200 1.300-2.400 2.700 2 1 2.800 3 2.100 5.500C20 17 12 22.500 1.500 22.800c5-2.300 8-5.300 9.500-10.300 1-3.500 3-6.500 6-7z',
  filou: 'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zM12 5.300c2.900 0 4.800 1.700 4.800 4.100 0 2-1.100 3-2.300 3.900-.9.700-1.200 1.100-1.200 2.100h-2.800c0-2 .8-3 2-3.900.9-.7 1.400-1.100 1.400-2 0-1-.7-1.700-1.900-1.700s-2 .7-2.100 2H7c.1-2.700 2-4.500 5-4.500zM11.900 16.700a1.700 1.700 0 1 1 0 3.400 1.700 1.700 0 0 1 0-3.400z',
};
export const surprise = q => svg(SURPRISE[q]).replace('<path', '<path fill-rule="evenodd"');
export const MAIN = svg('M9 10.500V4a2 2 0 0 1 4 0v5.200l5.800 1.300c1.500.3 2.300 1.500 2.100 3l-.9 5.700a4 4 0 0 1-4 3.400h-3.700a5 5 0 0 1-3.900-1.900L3.800 15c-1.200-1.600.7-3.600 2.400-2.500zM4 5.500 1.500 4.300l.9-1.800L5 3.700zM6.200 2 5.300-.2 7.200-1l.9 2.200zM18 5.500l2.600-1.200-.9-1.800-2.600 1.200z').replace('0 0 24 24', '0 -1.500 24 25');
export const COUPE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h12v2h4c.3 4.500-1.500 7.500-5 8-1 1.700-2.200 2.600-3.500 3v2.500c2 .3 3.500 1.200 3.500 3V22H7v-1.500c0-1.800 1.500-2.700 3.500-3V15C9.200 14.600 8 13.700 7 12 3.500 11.500 1.700 8.500 2 4h4zM6 6H4.200c.1 1.800.7 3 2 3.700C6 8.500 6 7.300 6 6zm12 0c0 1.300 0 2.500-.2 3.700 1.300-.7 1.900-1.900 2-3.700z" fill="#ffc93c" stroke="#d88a10" stroke-width=".8" stroke-linejoin="round"/></svg>';
export const role = r => svg(ROLE[r]).replace('<path', '<path fill-rule="evenodd"');
export const COEUR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.500C4 15.500 1.500 12 1.500 8a5.600 5.600 0 0 1 10.500-2.800A5.600 5.600 0 0 1 22.500 8c0 4-2.500 7.500-10.500 13.500z" fill="#ff5f7a"/><path d="M6.800 5.300c-1.500.2-2.500 1.400-2.500 3" fill="none" stroke="#ffd0d8" stroke-width="2" stroke-linecap="round"/></svg>';
export const PATTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="#ff9a2a"><ellipse cx="4.500" cy="11" rx="2.600" ry="3.300"/><ellipse cx="9.300" cy="5.800" rx="2.600" ry="3.500"/><ellipse cx="14.900" cy="5.800" rx="2.600" ry="3.500"/><ellipse cx="19.600" cy="11" rx="2.600" ry="3.300"/><path d="M12 11c3.500 0 6.800 4.300 6.800 7.300 0 2.300-1.800 3.200-3.500 3.200-1.300 0-2-.6-3.300-.6s-2 .6-3.300.6c-1.700 0-3.500-.9-3.500-3.200C5.200 15.300 8.500 11 12 11z"/></g></svg>';
export const ETOILE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.800l3.100 6.600 7.200.9-5.300 5 1.400 7.200L12 17.900l-6.400 3.600L7 14.300l-5.300-5 7.200-.9z" fill="#ffc93c" stroke="#d88a10" stroke-width="1.300" stroke-linejoin="round"/></svg>';
export const etoiles = n => ETOILE.repeat(n);

const arrondi = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const poseE = (g, f, x, y, s, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s / 24, s / 24); g.translate(-12, -12); g.fill(new Path2D(EMBLEMES[f])); g.restore(); };
const grain = () => { }; // sur la table, une carte fait 80 pixels : son grain ne se voyait pas, et pesait la moitié du relevé
const memo = new Map(), garde = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
// la carte qu'on voit sous les pattes de l'animal ; un liseré doré par étoile gagnée
export const dessus = (id, et = 1, or = 0) => garde(id.length + CARTES[id].fam + et + (or ? 'or' : ''), () => toile(256, 280, (g, W, H) => {
  const F = FAMILLES[CARTES[id].fam]; g.fillStyle = '#fff6e4'; g.fillRect(0, 0, W, H); const d = g.createLinearGradient(0, 0, 0, H); d.addColorStop(0, F.c); d.addColorStop(1, F.f); if (or) { const q = g.createLinearGradient(0, 0, W, H); ['#ffe88a', '#f0a818', '#fff0a8', '#e8960f', '#ffdf6a'].forEach((c, i) => q.addColorStop(i / 4, c)); g.fillStyle = q; g.fillRect(0, 0, W, H); } g.fillStyle = d; arrondi(g, 13, 13, W - 26, H - 26, 26); g.fill();
  g.globalAlpha = .16; g.fillStyle = '#fff'; for (let y = 0; y < 6; y++) for (let x = 0; x < 5; x++) poseE(g, CARTES[id].fam, 34 + x * 47 + (y % 2) * 23 - 10, 36 + y * 43, 26, (x + y) % 2 ? .3 : -.3); g.globalAlpha = 1;
  g.fillStyle = '#ffffff30'; g.beginPath(); g.ellipse(W / 2, H / 2, 84, 84, 0, 0, 7); g.fill(); if (et > 1) { g.strokeStyle = et > 2 ? '#ffd75a' : '#ffe9a8'; g.lineWidth = et > 2 ? 12 : 8; arrondi(g, 21, 21, W - 42, H - 42, 20); g.stroke(); } grain(g, W, H);
}));
export const dos = () => garde('dos', () => toile(256, 280, (g, W, H) => { g.fillStyle = '#fff6e4'; g.fillRect(0, 0, W, H); g.fillStyle = '#2c6e86'; arrondi(g, 13, 13, W - 26, H - 26, 26); g.fill(); g.save(); g.clip(); g.strokeStyle = '#ffffff30'; g.lineWidth = 7; for (let i = -12; i < 24; i++) { g.beginPath(); g.moveTo(i * 26, 0); g.lineTo(i * 26 + 280, 280); g.moveTo(i * 26, 280); g.lineTo(i * 26 + 280, 0); g.stroke(); } g.restore(); g.fillStyle = '#ffc93c'; g.beginPath(); g.arc(W / 2, H / 2, 58, 0, 7); g.fill(); g.fillStyle = '#fff6e4'; Object.keys(EMBLEMES).forEach((f, i) => poseE(g, f, W / 2 + (i % 2 ? 23 : -23), H / 2 + (i > 1 ? 23 : -23), 34)); grain(g, W, H); }));
// le tapis de jeu : deux camps, six places chacun, brodés au point avant
export const tapis = (c, clair, place, W = 1024, PX = W / 5.3) => toile(W, W, g => {
  g.fillStyle = c; g.fillRect(0, 0, W, W); { const n = 64, k = document.createElement('canvas'), q = k.getContext('2d'); k.width = n; k.height = W; for (let i = 0; i < 16000 * n / W; i++) { q.fillStyle = i % 2 ? '#ffffff0b' : '#0000000d'; const x = Math.random() * n, y = Math.random() * W, a = Math.random() * 7; for (const d of [-n, 0, n]) { q.save(); q.translate(x + d, y); q.rotate(a); q.fillRect(0, 0, 12, 1.6); q.restore(); } } g.fillStyle = g.createPattern(k, 'repeat'); g.fillRect(0, 0, W, W); } // un grain qui se répète : quatre fois moins lourd dans le relevé
  g.lineCap = 'round'; const fil = (l, p) => { g.strokeStyle = clair; g.lineWidth = l; g.setLineDash(p); }; fil(6, [22, 16]); arrondi(g, 26, 26, W - 52, W - 52, 70); g.stroke();
  for (const camp of [0, 1]) for (let ou = 0; ou < 6; ou++) { const [x, z] = place(camp, ou), X = W / 2 + x * PX, Y = W / 2 + z * PX, w = 1.06 * PX, h = 1.0 * PX; g.fillStyle = '#ffffff12'; arrondi(g, X - w / 2, Y - h / 2, w, h, 30); g.fill(); fil(4, [14, 12]); g.stroke(); }
  // frise du milieu : les quatre emblèmes
  g.setLineDash([]); fil(5, [2, 14]); g.beginPath(); g.moveTo(80, W / 2); g.lineTo(W - 80, W / 2); g.stroke(); g.fillStyle = clair; ['foret', 'eau', 'ferme', 'soleil'].forEach((f, i) => { const X = W / 2 + (i - 1.5) * W * .25; g.save(); g.fillStyle = c; g.beginPath(); g.arc(X, W / 2, 26, 0, 7); g.fill(); g.restore(); poseE(g, f, X, W / 2, 34); });
});
