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
export const role = r => svg(ROLE[r]).replace('<path', '<path fill-rule="evenodd"');
export const COEUR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.500C4 15.500 1.500 12 1.500 8a5.600 5.600 0 0 1 10.500-2.800A5.600 5.600 0 0 1 22.500 8c0 4-2.500 7.500-10.500 13.500z" fill="#ff5f7a"/><path d="M6.800 5.300c-1.500.2-2.500 1.400-2.500 3" fill="none" stroke="#ffd0d8" stroke-width="2" stroke-linecap="round"/></svg>';
export const PATTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="#ff9a2a"><ellipse cx="4.500" cy="11" rx="2.600" ry="3.300"/><ellipse cx="9.300" cy="5.800" rx="2.600" ry="3.500"/><ellipse cx="14.900" cy="5.800" rx="2.600" ry="3.500"/><ellipse cx="19.600" cy="11" rx="2.600" ry="3.300"/><path d="M12 11c3.500 0 6.800 4.300 6.800 7.300 0 2.300-1.800 3.200-3.500 3.200-1.300 0-2-.6-3.300-.6s-2 .6-3.300.6c-1.700 0-3.500-.9-3.500-3.200C5.200 15.300 8.500 11 12 11z"/></g></svg>';
export const ETOILE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.800l3.100 6.600 7.200.9-5.300 5 1.400 7.200L12 17.900l-6.400 3.600L7 14.300l-5.300-5 7.200-.9z" fill="#ffc93c" stroke="#d88a10" stroke-width="1.300" stroke-linejoin="round"/></svg>';
export const etoiles = n => ETOILE.repeat(n);

const arrondi = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const poseE = (g, f, x, y, s, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s / 24, s / 24); g.translate(-12, -12); g.fill(new Path2D(EMBLEMES[f])); g.restore(); };
const grain = (g, W, H) => { for (let i = 0; i < 700; i++) { g.fillStyle = i % 2 ? '#ffffff14' : '#5a30100c'; g.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 7, 1); } };
const memo = new Map(), garde = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
// la carte qu'on voit sous les pattes de l'animal ; un liseré doré par étoile gagnée
export const dessus = (id, et = 1) => garde(id.length + CARTES[id].fam + et, () => toile(256, 280, (g, W, H) => {
  const F = FAMILLES[CARTES[id].fam]; g.fillStyle = '#fff6e4'; g.fillRect(0, 0, W, H); const d = g.createLinearGradient(0, 0, 0, H); d.addColorStop(0, F.c); d.addColorStop(1, F.f); g.fillStyle = d; arrondi(g, 13, 13, W - 26, H - 26, 26); g.fill();
  g.globalAlpha = .16; g.fillStyle = '#fff'; for (let y = 0; y < 6; y++) for (let x = 0; x < 5; x++) poseE(g, CARTES[id].fam, 34 + x * 47 + (y % 2) * 23 - 10, 36 + y * 43, 26, (x + y) % 2 ? .3 : -.3); g.globalAlpha = 1;
  g.fillStyle = '#ffffff30'; g.beginPath(); g.ellipse(W / 2, H / 2, 84, 84, 0, 0, 7); g.fill(); if (et > 1) { g.strokeStyle = et > 2 ? '#ffd75a' : '#ffe9a8'; g.lineWidth = et > 2 ? 12 : 8; arrondi(g, 21, 21, W - 42, H - 42, 20); g.stroke(); } grain(g, W, H);
}));
export const dos = () => garde('dos', () => toile(256, 280, (g, W, H) => { g.fillStyle = '#fff6e4'; g.fillRect(0, 0, W, H); g.fillStyle = '#2c6e86'; arrondi(g, 13, 13, W - 26, H - 26, 26); g.fill(); g.save(); g.clip(); g.strokeStyle = '#ffffff30'; g.lineWidth = 7; for (let i = -12; i < 24; i++) { g.beginPath(); g.moveTo(i * 26, 0); g.lineTo(i * 26 + 280, 280); g.moveTo(i * 26, 280); g.lineTo(i * 26 + 280, 0); g.stroke(); } g.restore(); g.fillStyle = '#ffc93c'; g.beginPath(); g.arc(W / 2, H / 2, 58, 0, 7); g.fill(); g.fillStyle = '#fff6e4'; Object.keys(EMBLEMES).forEach((f, i) => poseE(g, f, W / 2 + (i % 2 ? 23 : -23), H / 2 + (i > 1 ? 23 : -23), 34)); grain(g, W, H); }));
// le tapis de jeu : deux camps, six places chacun, brodés au point avant
export const tapis = (c, clair, place, W = 1024, PX = W / 5.3) => toile(W, W, g => {
  g.fillStyle = c; g.fillRect(0, 0, W, W); for (let i = 0; i < 16000; i++) { g.fillStyle = i % 2 ? '#ffffff0b' : '#0000000d'; g.save(); g.translate(Math.random() * W, Math.random() * W); g.rotate(Math.random() * 7); g.fillRect(0, 0, 12, 1.6); g.restore(); }
  g.lineCap = 'round'; const fil = (l, p) => { g.strokeStyle = clair; g.lineWidth = l; g.setLineDash(p); }; fil(6, [22, 16]); arrondi(g, 26, 26, W - 52, W - 52, 70); g.stroke();
  for (const camp of [0, 1]) for (let ou = 0; ou < 6; ou++) { const [x, z] = place(camp, ou), X = W / 2 + x * PX, Y = W / 2 + z * PX, w = 1.06 * PX, h = 1.0 * PX; g.fillStyle = '#ffffff12'; arrondi(g, X - w / 2, Y - h / 2, w, h, 30); g.fill(); fil(4, [14, 12]); g.stroke(); }
  // frise du milieu : les quatre emblèmes
  g.setLineDash([]); fil(5, [2, 14]); g.beginPath(); g.moveTo(80, W / 2); g.lineTo(W - 80, W / 2); g.stroke(); g.fillStyle = clair; ['foret', 'eau', 'ferme', 'soleil'].forEach((f, i) => { const X = W / 2 + (i - 1.5) * W * .25; g.save(); g.fillStyle = c; g.beginPath(); g.arc(X, W / 2, 26, 0, 7); g.fill(); g.restore(); poseE(g, f, X, W / 2, 34); });
});
