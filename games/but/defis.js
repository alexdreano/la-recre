// « But » : la coupe et la suite sans fin des défis, sans affichage.
import { L, H, alea, borne, mel, seau, SEAU } from './physique.js';
import { NOMS } from './gardiens.js';
export const LIEUX = ['pre', 'plage', 'neige', 'nuit'];
const melange = (o, l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = alea(o) * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };

/* ── La coupe : quatre rencontres, quatre terrains, des adversaires de plus en plus coriaces ── */
const PLATEAUX = [['canards', 'paresseux'], ['taupe', 'herisson'], ['girafe', 'crabe'], ['pelican', 'pieuvre']];
export const TOURS = [{ nom: 'Premier tour', tirs: 3, n: 0 }, { nom: 'Quart de finale', tirs: 3, n: 1.5 }, { nom: 'Demi-finale', tirs: 4, n: 3 }, { nom: 'Finale', tirs: 5, n: 4.5 }];
export function coupe(graine, avant = []) { const o = { g: graine % 2147483646 + 1 }; for (let i = 0; i < 4; i++) alea(o); const lieux = melange(o, LIEUX); return TOURS.map((t, i) => { const l = PLATEAUX[i], neuf = l.filter(x => !avant.includes(x)), gardien = (neuf.length ? neuf : l)[alea(o) * (neuf.length || l.length) | 0]; return { ...t, gardien, lieu: lieux[i] }; }); }
// tirs : deux listes de vrai / faux. Rend 1 si c'est gagné, -1 perdu, 0 tant que rien n'est joué
export function verdict(moi, eux, nb) { const a = moi.filter(Boolean).length, b = eux.filter(Boolean).length, ra = Math.max(0, nb - moi.length), rb = Math.max(0, nb - eux.length); if (ra || rb) return a > b + rb ? 1 : b > a + ra ? -1 : 0; return moi.length === eux.length && a !== b ? Math.sign(a - b) : 0; }

/* ── Les défis : n commence à 0 et ne s'arrête jamais ── */
const DEBUT = ['gardien', 'cibles', 'seaux', 'mur', 'garde', 'vent', 'cibles', 'gardien', 'seaux', 'garde'], SUITE = ['gardien', 'mur', 'cibles', 'vent', 'seaux'];
const FACILES = { gardien: 'Marque !', cibles: 'Touche une cible !', seaux: 'Renverse les seaux !', mur: 'Contourne le mur !', garde: 'À toi de garder !', vent: 'Attention au vent !' };
export function defi(n, graine) {
  const o = { g: (graine + n * 7919) % 2147483646 + 1 }; for (let i = 0; i < 5; i++) alea(o); const h = (a, b) => a + (b - a) * alea(o), cote = alea(o) < .5 ? -1 : 1, k = 1 - Math.exp(-n * .045), D = { n, vent: 0, balle: 'ballon', mur: null, cibles: null, seaux: null, gardien: null, niv: Math.max(0, n * .32 - .5) };
  const rang = n % 5; D.genre = n < 10 ? DEBUT[n] : rang === 4 ? 'garde' : SUITE[(alea(o) * SUITE.length) | 0]; D.lieu = LIEUX[((graine % 4) + Math.floor(n / 5)) % 4]; D.texte = FACILES[D.genre];
  // un ballon étrange de temps en temps, jamais quand on garde ; la boule de neige se plaît surtout dans la neige
  if (D.genre !== 'garde' && (n === 6 || n === 8 || n > 10 && alea(o) < .42)) { D.balle = n === 6 ? 'plage' : n === 8 ? 'pasteque' : D.lieu === 'neige' && alea(o) < .6 ? 'neige' : ['plage', 'pasteque', 'neige'][alea(o) * 3 | 0]; }
  const qui = () => { const m = n < 5 ? 2 : n < 12 ? 6 : 8; return n === 0 ? (cote > 0 ? 'canards' : 'paresseux') : NOMS[alea(o) * m | 0]; };
  if (D.genre === 'gardien' || D.genre === 'garde') D.gardien = qui();
  if (D.genre === 'cibles') { const nb = n < 12 ? 3 : n < 24 ? 2 : 1, r = mel(.46, .25, k); D.cibles = []; for (let i = 0; i < nb; i++) { const cx = nb > 1 ? mel(-1.8, 1.8, i / (nb - 1)) : h(-1.8, 1.8); D.cibles.push({ x: borne(cx + h(-.2, .2), -L + r, L - r), y: h(.55, 1.65), r, ax: n > 8 ? h(.2, .5) + k * .4 : 0, ay: n > 16 ? h(0, .3) : 0, f: h(1, 1.6) * (1 + k * .6), ph: h(0, 6), z: -.05, touche: 0 }); } if (n > 26 && alea(o) < .4) { D.gardien = NOMS[alea(o) * 6 | 0]; D.niv *= .3; } }
  if (D.genre === 'seaux') { const S = D.seaux = [], x0 = n < 3 ? 0 : h(-1.6, 1.6), pas = SEAU.r * 2 + .04, f = n < 3 ? 0 : n < 9 ? alea(o) * 2 | 0 : alea(o) * 4 | 0; const pile = (x, b) => { for (let e = 0; e < b; e++) for (let i = 0; i < b - e; i++) S.push(seau(x + (i - (b - e - 1) / 2) * pas, e * SEAU.h)); }; if (f === 0) pile(x0, 3); else if (f === 1) { pile(-1.7, 2); pile(1.7, 2); } else if (f === 2) for (let e = 0; e < 4; e++) S.push(seau(x0, e * SEAU.h)); else for (const x of [-1.5, 0, 1.5]) S.push(seau(x, H + .14, 0)); D.faut = f === 0 ? 3 : f === 1 ? 2 : f === 2 ? 2 : 1; if (f === 0 && n > 12) D.faut = 4; D.texte = D.faut > 1 ? `Renverse ${D.faut} seaux !` : 'Renverse un seau !'; }
  if (D.genre === 'mur' || (n > 14 && D.genre !== 'garde' && D.genre !== 'seaux' && alea(o) < .22)) { const nb = n < 8 ? 3 : 3 + (alea(o) * 2.4 | 0), haut = mel(.92, 1.5, k) + h(-.05, .1), mx = h(-.7, .7) * (n < 8 ? .4 : 1); D.mur = Array.from({ length: nb }, (_, i) => ({ x: mx + (i - (nb - 1) / 2) * .56, z: 5.4, h: haut * (1 - .06 * (i % 2)), r: .27, y: 0, saute: n > 18 ? h(.25, .55) : 0 })); if (D.genre === 'mur' && n > 9) { D.gardien = NOMS[alea(o) * 6 | 0]; D.niv *= .55; } }
  if (D.genre === 'vent' || (n > 11 && D.genre !== 'garde' && alea(o) < .25)) { D.vent = cote * (mel(3, 8.5, k) + h(-.5, .8)) * (D.genre === 'vent' ? 1 : .6); if (D.balle === 'plage') D.vent *= D.cibles ? 0 : .6; if (D.genre === 'vent') { D.gardien = n > 6 ? qui() : 'canards'; D.niv *= .5; } }
  return D;
}
export const placeCible = (c, T) => [c.x + Math.sin(T * c.f + c.ph) * c.ax, borne(c.y + Math.cos(T * c.f * .8 + c.ph) * c.ay, c.r + .05, H - c.r - .02)];
export const corpsMur = (m, T, tir) => m.map(q => { const y = q.saute && tir > .06 ? Math.max(0, 3.1 * (tir - .06) - 4.9 * (tir - .06) ** 2) * q.saute * 1.6 : 0; q.y = y; return { id: 'mur', fixe: true, a: [q.x, y + q.r, q.z], b: [q.x, y + q.h - q.r, q.z], r: q.r, e: .35 }; });
export const reussi = (D, b) => D.genre === 'cibles' ? D.cibles.some(c => c.touche) : D.genre === 'seaux' ? D.seaux.filter(s => s.tombe).length >= D.faut : D.genre === 'garde' ? !b.but : b.but;
