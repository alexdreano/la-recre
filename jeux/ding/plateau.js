// Le plan du flipper : tout ce que la bille touche, sans aucun dessin. x : vers la droite, y : vers le fond, h : hauteur.
export const RB = .27, G = 15.5, VMAX = 35; // rayon de la bille, pente, vitesse maximale
export const COULOIR = 5.55, DEPART = { x: COULOIR, y: 1.27 }; // le couloir du lanceur, à droite
export const ARCHE = { x: .45, y: 12.4, r: 5.45 }, GAUCHE = -5, DROITE = 5.9;
export const LETTRES = [-1.95, -.65, .65, 1.95].map(x => ({ x, y: 15.35 }));
export const BUMPERS = [{ x: 0, y: 11.5, r: .88, nom: 'manege' }, { x: -1.5, y: 13.3, r: .6 }, { x: 1.5, y: 13.3, r: .6 }];
export const BATTEUR = { x: 2, y: 2.5, l: 1.72, r0: .26, r1: .15, bas: -.5, haut: .52, monte: 19, descend: 11 };
export const ENTREES = { rampe: { x: -3.02, y: 9.5 }, roue: { x: 3.02, y: 9.5 } };
export const TRAMPO = [-4.62, 4.62].map(x => ({ x, y: 3.2, l: .3 }));
export const ROUE = { x: 1.9, y: 19.7, h: 3.35, r: 2.35, penche: .3, nb: 8 };

/* ── Parois : des traits à bouts ronds ── */
const L = []; const trait = (x1, y1, x2, y2, r = .1, o = {}) => { const s = { x1, y1, x2, y2, r, e: .42, ...o }; L.push(s); return s; };
const deux = (x1, y1, x2, y2, r, o) => [-1, 1].map(s => trait(x1 * s, y1, x2 * s, y2, r, { ...o, cote: s }));
trait(5.1, 11, 5.1, 12, .1, { nom: 'couloir' }); // plus bas, la cloison est infranchissable par construction (voir physique.js)
trait(5.1, 12, 5.98, 12.8, .06, { sens: [-.67, .74], e: .3, nom: 'clapet' });     // on sort du couloir, on n'y revient pas
trait(5.1, .85, 6, .85, .15, { e: 0, nom: 'piston' });
deux(4.25, 5.2, 4.25, 3.9, .1, { nom: 'guide', e: .3 }); deux(4.25, 3.9, 2.2, 2.78, .1, { nom: 'guide', e: .15 });
deux(3.2, 5.9, 3.2, 4.53, .15, { nom: 'fronde' }); deux(3.2, 4.53, 2.25, 4, .15, { nom: 'fronde' });
deux(3.2, 5.9, 2.25, 4, .15, { nom: 'fronde', actif: 1 });
deux(4.75, 6.95, 4.25, 6.4, .1, { nom: 'rebord' }); deux(4.78, 7, 4.78, 9.45, .15, { nom: 'stand' }); deux(4.78, 9.45, 5.05, 10, .15, { nom: 'stand' });
deux(3.6, 9.5, 3.78, 11.6, .1, { nom: 'poche' }); deux(2.44, 9.5, 2.56, 11.6, .1, { nom: 'poche' });
deux(3.78, 11.6, 3.15, 12.1, .1, { nom: 'poche' }); deux(2.56, 11.6, 3.15, 12.1, .1, { nom: 'poche' });
for (const x of [-2.6, -1.3, 0, 1.3, 2.6]) trait(x, 15, x, 15.75, .1, { nom: 'borne', e: .5 });
export const PAROIS = L;
// les stands : trois canards à gauche, trois piles de boîtes à droite
export const CIBLES = [-1, 1].flatMap(s => [7.55, 8.25, 8.95].map((y, i) => ({ x1: 4.66 * s, y1: y - .22, x2: 4.66 * s, y2: y + .22, r: .11, e: .55, stand: s < 0 ? 'canards' : 'boites', i, y, x: 4.72 * s })));

/* ── Montagnes russes : une courbe lisse dans l'espace, échantillonnée régulièrement ── */
function courbe(P, pas = .12) {
  const f = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3), brut = [], pts = [];
  for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < 24; k++) brut.push([0, 1, 2].map(n => f(a[n], b[n], c[n], d[n], k / 24))); } brut.push(P.at(-1));
  let reste = 0; pts.push(brut[0]); for (let i = 1; i < brut.length; i++) { const a = brut[i - 1], b = brut[i], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let s = pas - reste; while (s <= d) { pts.push([0, 1, 2].map(n => a[n] + (b[n] - a[n]) * s / d)); s += pas; } reste = d - (s - pas); }
  return { pts, pas, long: (pts.length - 1) * pas };
}
const BOUCLE = { x: -2.55, y: 18.75, h: 1.75, r: 1.25 };
export const RAIL = courbe([[-3.02, 9.9, .28], [-3.08, 10.8, .5], [-3.35, 12, 1.15], [-4, 13.6, 1.95], [-4.75, 15.2, 2.5], [-5.1, 16.7, 2.75], [-4.75, 18, 2.4], [-3.7, 18.55, 1.9],
  ...Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 2 * Math.PI; return [BOUCLE.x + Math.sin(a) * BOUCLE.r + (i / 12 - .5) * .7, BOUCLE.y + (i / 12 - .5) * -.5, BOUCLE.h + (1 - Math.cos(a)) * BOUCLE.r]; }),
  [-1, 18.45, 2], [.6, 18.3, 2.3], [2.4, 18.15, 2.1], [4.1, 17.6, 2.35], [5.35, 16.3, 2.6], [5.75, 14.6, 2.3], [5.7, 12.8, 1.7], [5.9, 11, 1.7], [5.95, 9.2, 1.4], [5.75, 7.7, 1.05], [5.05, 6.65, .8], [4.15, 6, .5], [3.72, 5.3, .27]]);
export const surRail = s => { const k = Math.max(0, Math.min(RAIL.pts.length - 1.001, s / RAIL.pas)), i = k | 0, a = RAIL.pts[i], b = RAIL.pts[i + 1], t = k - i; return [0, 1, 2].map(n => a[n] + (b[n] - a[n]) * t); };
