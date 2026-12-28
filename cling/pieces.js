// « Cling » : les objets à poser, ce qu'ils font aux billes, et le déroulement d'un essai. Sans affichage : le même fichier sert au jeu et à la preuve (parcours.mjs).
import { Monde, corps, placer, boite, arc, poly, bille, recouvre, cos, sin, rad, DT, G, R, LARG, HAUT } from './physique.js';
const abs = Math.abs, racine = Math.sqrt, borne = (v, a, b) => v < a ? a : v > b ? b : v;

/* pose : { k : genre, x, y, a : degrés, m : 1 ou -1 (retourné), w, h : tailles des éléments fixes }
   formes : ce que la bille touche ; bouts : extrémités qui s'aimantent, avec leur direction ; zone : place occupée si elle dépasse les formes */
export const PIECES = {
  rail: { nom: 'Rail', formes: [boite(3, .16, 'bois')], bouts: [[-1.5, .08], [1.5, .08]] },
  regle: { nom: 'Règle', formes: [boite(4.4, .1, 'regle')], bouts: [[-2.2, .05], [2.2, .05]] },
  livre: { nom: 'Livre', formes: [boite(2, .5, 'livre', 0, 0, 0, .04)], bouts: [[-1, .25], [1, .25]] },
  coude: { nom: 'Virage', flip: 1, formes: [arc(.45, .45, 1.25, 180, 270, 'bois', .07), boite(.14, .5, 'bois', -.8, .68), boite(.5, .14, 'bois', .68, -.8)], bouts: [[-.73, .9], [.9, -.73]] },
  tremplin: { nom: 'Tremplin', flip: 1, formes: [arc(0, 1.6, 1.95, 236, 318, 'peint', .07)], bouts: [[-1.05, .04], [1.4, .34]] },
  tube: { nom: 'Tube', formes: [boite(2.8, .08, 'carton', 0, .41), boite(2.8, .08, 'carton', 0, -.41)], zone: [[0, 0, 2.8, .9]], bouts: [[-1.4, -.37], [1.4, -.37]] },
  coussin: { nom: 'Coussin', formes: [boite(2, .62, 'coussin', 0, 0, 0, .24)] },
  tambour: { nom: 'Tambour', formes: [boite(1.6, .4, 'peint', 0, -.12, 0, .06), boite(1.5, .16, 'peau', 0, .12, 0, .06)] },
  ressort: { nom: 'Ressort', formes: [boite(1.2, .22, 'bois', 0, -.34), boite(1.1, .16, 'peint', 0, .02, 0, .06)], zone: [[0, -.17, 1.2, .56]],
    plus(M, p, B) { const c = -sin(B.a), s = cos(B.a); let libre = 0; B.ressort = 1; B.toucher = (M, b, q) => { if (!b.bille || M.t < libre || q.nx * c + q.ny * s < .8) return; libre = M.t + .2; const v = b.vx * s - b.vy * c, k = 12.6; b.vx = c * k + s * v * .7; b.vy = s * k - c * v * .7; b.w *= .5; M.dire('ressort', { b, p, B }); }; } },
  entonnoir: { nom: 'Entonnoir', droit: 1, formes: [boite(1.16, .1, 'metal', -.78, .12, -rad(48)), boite(1.16, .1, 'metal', .78, .12, rad(48)), boite(.1, .5, 'metal', -.38, -.52), boite(.1, .5, 'metal', .38, -.52)], zone: [[0, .3, 2.3, .5], [0, -.42, .9, .7]],
    plus(M, p, B) { // la bille tourne vraiment dans le cône, en trois dimensions
      const k = 1.02, haut = racine(1 + k * k) * R, y0 = p.y - .33;
      M.crochets.push((M, h) => { for (const b of M.billes) { if (b.dort || b.tenue) continue;
        if (!b.mode) { const dx = b.x - p.x, d = abs(dx); if (d < .95 && b.vy < 0 && b.y < y0 + k * d + haut && b.y > p.y - .1) { const v = racine(b.vx * b.vx + b.vy * b.vy); b.mode = 'cone'; b.cone = p; b.cx = dx; b.cz = .02; b.cv = borne(b.vx * .55, -4, 4); b.cw = borne(1.6 + v * .28, 0, 4.4); b.ct = 0; M.dire('cone', { b, p, v }); } }
        else if (b.mode === 'cone' && b.cone === p) { const d = racine(b.cx * b.cx + b.cz * b.cz) || 1e-6, g = G * k / (1 + k * k) * .714; b.ct += h; b.cv -= b.cx / d * g * h; b.cw -= b.cz / d * g * h; const q = 1 - (.62 + b.ct * .22) * h; b.cv *= q; b.cw *= q; b.cx += b.cv * h; b.cz += b.cw * h;
          for (const o of M.billes) if (o !== b && o.mode === 'cone' && o.cone === p) { const u = b.cx - o.cx, w = b.cz - o.cz, q = racine(u * u + w * w) || 1e-6, t = R * 1.7 - q; if (t > 0) { const x = u / q, z = w / q, n = (b.cv - o.cv) * x + (b.cw - o.cw) * z; b.cx += x * t * .5; b.cz += z * t * .5; o.cx -= x * t * .5; o.cz -= z * t * .5; if (n < 0) { b.cv -= n * x * .9; b.cw -= n * z * .9; o.cv += n * x * .9; o.cw += n * z * .9; } } }
          const e = racine(b.cx * b.cx + b.cz * b.cz); if (e > .95) { const u = b.cx / e, w = b.cz / e, n = b.cv * u + b.cw * w; b.cx = u * .95; b.cz = w * .95; if (n > 0) { b.cv -= 1.4 * n * u; b.cw -= 1.4 * n * w; } }
          const v = racine(b.cv * b.cv + b.cw * b.cw); b.vit = v; b.sur = 'metal'; b.x = p.x + b.cx; b.z = b.cz; b.y = y0 + k * e + haut; b.a -= b.cv / R * h; if (e < .16 && v < 2.1 || b.ct > 7) { b.mode = 'cou'; b.vx = b.vy = 0; } }
        else if (b.mode === 'cou' && b.cone === p) { b.vy -= G * h; b.y += b.vy * h; b.x += (p.x - b.x) * 14 * h; b.z += (0 - b.z) * 14 * h; b.vit = -b.vy; if (b.y < p.y - .72) { b.mode = null; b.x = p.x; b.z = 0; b.vx = 0; b.w = 0; } } } }); } },
  bascule: { nom: 'Bascule', flip: 1, droit: 1, formes: [poly([[-.32, -.62], [.32, -.62], [0, -.1]], 'peint', .03)], zone: [[0, 0, 3.7, 1.15]],
    plus(M, p) { const lim = rad(15), b = corps(p.x, p.y, p.m * lim, [boite(3.8, .12, 'bois')], { ii: .75, piece: p }); M.mobiles.push(b); M.crochets.push((M, h) => { b.w *= 1 - .5 * h; b.actif = b.w; if (b.a > lim && b.w > 0 || b.a < -lim && b.w < 0) { if (abs(b.w) > .8) M.dire('toc', { p, v: abs(b.w), x: p.x, y: p.y }); b.w *= -.12; } }); } },
  moulin: { nom: 'Moulin', formes: [], zone: [[0, 0, 2.5, 1.04], [0, 0, 1.04, 2.5], [0, 0, 1.8, 1.8, 45]],
    plus(M, p) { const f = [boite(2.44, .1, 'peint'), boite(.1, 2.44, 'peint'), boite(.36, .36, 'bois', 0, 0, 0, .12)], b = corps(p.x, p.y, rad(p.a), f, { ii: 1.5, piece: p }); M.mobiles.push(b); M.crochets.push((M, h) => { b.w *= 1 - 1.1 * h; if (abs(b.w) < .002) b.w = 0; const q = Math.floor(b.a / rad(45)); if (q !== b.cran) { if (b.cran !== undefined && abs(b.w) > .4) M.dire('cran', { p, v: abs(b.w), x: p.x, y: p.y }); b.cran = q; } }); } },
  cuillere: { nom: 'Cuillère', flip: 1, formes: [boite(.9, .24, 'bois', .55, -.52), boite(.22, .5, 'bois', .55, -.3)], zone: [[-.45, -.1, 2.9, .95]],
    plus(M, p) { const k = p.m, c = cos(rad(p.a)), s = sin(rad(p.a)), ar = rad(8), fin = rad(-46), b = corps(p.x + .55 * k * c + .06 * s, p.y + .55 * k * s - .06 * c, rad(p.a) + k * ar, [boite(1.75, .1, 'metal', -.72, 0), arc(-1.98, .4, .44, 196, 344, 'metal', .05)], { miroir: k, piece: p }); let th = ar, et = 0, t = 0; M.mobiles.push(b); b.etat = 0;
      M.crochets.push((M, h) => { const wc = b.c, ws = b.s, X = b.x - 1.98 * k * wc - .33 * ws, Y = b.y - 1.98 * k * ws + .33 * wc;
        if (et === 0) { let q = null; for (const o of M.billes) if (!o.mode && (o.x - X) ** 2 + (o.y - Y) ** 2 < .1 && o.vx * o.vx + o.vy * o.vy < 2.5) q = o; t = q ? t + h : 0; b.w = 0; if (t > .32) { et = 1; t = 0; M.dire('cuillere', { b: q, p }); } }
        else if (et === 1) { t += h; const w = Math.min(6.1, 45 * t); b.w = -w * k; th -= w * h; if (th < fin) { et = 2; t = 0; b.w = 0; } } else if (et === 2) { b.w = 0; t += h; if (t > .5) et = 3; } else { b.w = 1.3 * k; th += 1.3 * h; if (th >= ar) { th = ar; et = 0; t = 0; b.w = 0; b.a = rad(p.a) + k * ar; placer(b); } } b.etat = et; }); } },
  dominos: { nom: 'Dominos', droit: 1, formes: [boite(3.3, .14, 'bois', 0, -.57)], zone: [[0, -.04, 3.3, 1.1]], bouts: [[-1.65, -.5], [1.65, -.5]],
    plus(M, p) { p.corps = []; for (let i = 0; i < 5; i++) { const b = corps(p.x - 1.24 + i * .62, p.y, 0, [boite(.2, 1, 'domino', 0, 0, 0, .001)], { im: 1 / .3, ii: 12 / (.3 * 1.04), dort: true, piece: p, rang: i }); M.mobiles.push(b); p.corps.push(b); } } },
  aimant: { nom: 'Aimant', formes: [arc(0, 0, .42, 180, 360, 'metal', .17), boite(.34, .4, 'metal', -.42, .2), boite(.34, .4, 'metal', .42, .2)], zone: [[0, -.08, 1.2, 1]], portee: 3.4,
    plus(M, p) { const X = p.x - .3 * sin(rad(p.a)), Y = p.y + .3 * cos(rad(p.a)); M.crochets.push((M, h) => { for (const b of M.billes) { if (b.genre !== 'acier' || b.dort || b.mode || b.tenue) continue; const dx = X - b.x, dy = Y - b.y, q = dx * dx + dy * dy; if (q > 11.6) continue; const d = racine(q), f = 110 / (q + .5) * (1 - d / 3.4) * h; b.vx += dx / d * f; b.vy += dy / d * f; if (d < .95) { b.vx *= 1 - 3 * h; b.vy *= 1 - 3 * h; b.w *= 1 - 3 * h; } if (!b.attire && d < 2.6) { b.attire = p; M.dire('aimant', { b, p }); } } }); } },
  ventilo: { nom: 'Ventilateur', formes: [boite(.62, 1.3, 'peint', -.1, 0, 0, .28), boite(.3, .5, 'bois', -.1, -.8)], zone: [[-.1, -.2, .7, 1.6]], portee: 4.6,
    plus(M, p, B) { const c = cos(rad(p.a)) , s = sin(rad(p.a)), k = p.m || 1; let n = 0; const vu = new Map(); M.crochets.push((M, h) => { n++; for (const b of M.billes) { if (b.dort || b.mode || b.tenue) continue; const dx = b.x - p.x, dy = b.y - p.y, u = (dx * c + dy * s) * k, v = -dx * s + dy * c; if (u < .2 || u > 4.6 || abs(v) > .95) { vu.delete(b); continue; } if (n % 12 === 0 || !vu.has(b)) vu.set(b, M.libre(p.x + c * k * .4, p.y + s * k * .4, b.x, b.y, B)); if (!vu.get(b)) continue; const f = 33 * (1 - u / 4.9) * (1 - .55 * abs(v)) * b.im * h; b.vx += c * k * f; b.vy += s * k * f; } }); } , flip: 1 },
  tapis: { nom: 'Tapis roulant', flip: 1, formes: [Object.assign(boite(3, .52, 'velours', 0, 0, 0, .25), { surf: 3.6 })], bouts: [[-1.3, .26], [1.3, .26]] },
  aiguillage: { nom: 'Aiguillage', flip: 1, droit: 1, formes: [], zone: [[0, .15, 1.9, 1.5]],
    plus(M, p) { const lim = rad(33), b = corps(p.x, p.y - .3, p.m * lim, [boite(1.9, .11, 'bois'), boite(.11, 1.15, 'bois', 0, .58)], { ii: 2.2, piece: p }); M.mobiles.push(b); M.crochets.push((M, h) => { b.w *= 1 - 2.2 * h; if (b.a > lim && b.w > 0 || b.a < -lim && b.w < 0) { if (abs(b.w) > .5) M.dire('toc', { p, v: abs(b.w), x: p.x, y: p.y }); b.w *= -.1; } }); } },

  // éléments fixés au panneau par le niveau
  etagere: { fixe: 1, faire: p => [boite(p.w || 2, .18, 'peint')] },
  bloc: { fixe: 1, faire: p => [boite(p.w || 1, p.h || 1, 'peint', 0, 0, 0, .06)] },
  bouton: { fixe: 1, formes: [boite(.9, .16, 'peint', 0, -.02), boite(.6, .16, 'gomme', 0, .1, 0, .06)], plus(M, p, B) { B.toucher = (M, b) => { if (!M.ouvert) { M.ouvert = M.t || DT; M.dire('bouton', { p, b, x: p.x, y: p.y }); } }; } },
  porte: { fixe: 1, faire: p => [boite(.22, p.h || 1.6, 'metal')], mobile: 1, plus(M, p, B) { M.crochets.push(() => { B.vy = 0; if (M.ouvert && B.y < p.y + (p.h || 1.6) * .96) B.vy = 3.6; }); } },
};
export const GENRES = Object.keys(PIECES).filter(k => !PIECES[k].fixe);
const formesDe = p => { const P = PIECES[p.k]; return (P.faire ? P.faire(p) : P.formes).map(f => ({ ...f, p: undefined })); };
const angle = p => PIECES[p.k].droit || p.k === 'moulin' ? 0 : rad(p.a || 0);

export function ajouter(M, p) { p.m ||= 1; const P = PIECES[p.k], b = corps(p.x, p.y, angle(p), formesDe(p), { miroir: p.m, piece: p }); if (b.formes.length) (P.mobile ? M.mobiles : M.fixes).push(b); P.plus?.(M, p, b); return b; }

/* ── Place occupée : sert à empêcher les objets de se traverser ── */
function ronger(l, x, y, a, m, marge) { const W = l[2] / 2 - marge, H = l[3] / 2 - marge, q = rad(l[4] || 0), cq = cos(q), sq = sin(q), c = cos(a), s = sin(a), o = []; for (const [u, v] of [[-W, -H], [W, -H], [W, H], [-W, H]]) { const X = (l[0] + u * cq - v * sq) * m, Y = l[1] + u * sq + v * cq; o.push(x + X * c - Y * s, y + X * s + Y * c); } if (m < 0) { const r = []; for (let i = 3; i >= 0; i--) r.push(o[i * 2], o[i * 2 + 1]); return r; } return o; }
const cache = {};
function rectangles(p) { // x, y, largeur, hauteur, angle
  const P = PIECES[p.k]; if (P.zone) return P.zone; if (P.faire) return [[0, 0, p.k === 'porte' ? .22 : p.w || (p.k === 'etagere' ? 2 : 1), p.k === 'etagere' ? .18 : p.h || (p.k === 'porte' ? 1.6 : 1)]]; if (cache[p.k]) return cache[p.k]; const L = [];
  for (const f of P.formes) if (f.t === 'p') { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y] of f.l) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } L.push([(a + b) / 2, (c + d) / 2, b - a + 2 * f.r, d - c + 2 * f.r]); }
    else { const n = 7, a0 = Math.atan2(f.uy, f.ux), h = Math.acos(f.ch); for (let i = 0; i < n; i++) { const t = a0 - h + 2 * h * (i + .5) / n; L.push([f.x + Math.cos(t) * f.R, f.y + Math.sin(t) * f.R, 2 * f.R * Math.sin(h / n), f.r * 2, t * 180 / Math.PI + 90]); } }
  return cache[p.k] = L;
}
export const emprise = (p, marge = .05) => rectangles(p).map(l => ronger(l, p.x, p.y, angle(p), p.m || 1, Math.min(marge, l[2] / 2 - .01, l[3] / 2 - .01)));
export const carre = (x, y, w, h) => [x - w / 2, y - h / 2, x + w / 2, y - h / 2, x + w / 2, y + h / 2, x - w / 2, y + h / 2];
// les places déjà prises d'un niveau : départ, arrivée, cloche, éléments fixes
export function occupe(N) { const L = [carre(N.depart[0], N.depart[1] + .2, 1, 1.3), carre(N.but[0], N.but[1] + .45, 2 * (N.large || .7) + .4, 1.1)]; if (N.cloche) L.push(carre(N.cloche[0], N.cloche[1], .7, .8)); for (const p of N.fixes || []) L.push(...emprise(p, .03)); for (const [x, y] of N.attente || []) L.push(carre(x, y, .56, .56)); return L; }
export function gene(p, L) { let pire = null; for (const e of emprise(p)) { for (const o of L) { const q = recouvre(o, e); if (q && (!pire || q[2] > pire[2])) pire = q; } for (let i = 0; i < e.length; i += 2) for (const [d, x, y] of [[-LARG / 2 - e[i], 1, 0], [e[i] - LARG / 2, -1, 0], [-e[i + 1], 0, 1], [e[i + 1] - HAUT, 0, -1]]) if (d > 0 && (!pire || d > pire[2])) pire = [x * d, y * d, d]; } return pire; }
// glisse un objet jusqu'à la place libre la plus proche ; rend null s'il n'y en a pas
export function caser(p, L, tours = 14) { const q = { ...p }; for (let i = 0; i < tours; i++) { const g = gene(q, L); if (!g) return q; q.x += g[0] * 1.02 + Math.sign(g[0]) * .001; q.y += g[1] * 1.02 + Math.sign(g[1]) * .001; } return gene(q, L) ? null : q; }
export const obstacles = (N, poses, sauf) => { const L = occupe(N); for (const p of poses) if (p !== sauf) L.push(...emprise(p)); return L; };
export const bouts = p => (PIECES[p.k].bouts || []).map(([u, v]) => { const a = angle(p), c = cos(a), s = sin(a), m = p.m || 1; return [p.x + u * m * c - v * s, p.y + u * m * s + v * c]; });

/* ── Un essai : le panneau, les objets posés, les billes lâchées une par une ── */
export class Essai {
  constructor(N, poses) {
    const M = this.M = new Monde(); this.N = N; this.n = N.n || 1; this.faut = N.faut || this.n; this.lachees = 0; this.rentrees = 0; this.cloche = false; this.fin = null; this.fixes = (N.fixes || []).map(p => ({ ...p })); this.poses = poses.map(p => ({ m: 1, a: 0, ...p }));
    const W = LARG / 2, mur = (w, h, x, y, mat, o) => M.fixes.push(corps(x, y, 0, [boite(w, h, mat)], { cadre: 1, ...o })); mur(LARG + 2, 1, 0, -.5, 'feutre', { sol: 1 }); mur(1, HAUT + 2, -W - .5, HAUT / 2, 'peint'); mur(1, HAUT + 2, W + .5, HAUT / 2, 'peint'); mur(LARG + 2, 1, 0, HAUT + .5, 'peint');
    const [bx, by] = N.but, l = N.large || .7, i = rad(9); M.fixes.push(corps(bx, by, 0, [boite(2 * l - .1, .14, 'feutre', 0, .07), boite(.1, .95, 'feutre', -l + .02, .52, i), boite(.1, .95, 'feutre', l - .02, .52, -i)], { but: 1 })); this.l = l;
    for (const p of this.fixes) ajouter(M, p); for (const p of this.poses) ajouter(M, p);
    this.attente = (N.attente || []).map(([x, y, g]) => { const b = bille(x, y, g || N.bille || 'verre', { dort: true, attente: 1 }); M.billes.push(b); return b; }); this.prochain = .25;
  }
  lacher() { const N = this.N, M = this.M, g = N.suite ? N.suite[this.lachees % N.suite.length] : N.bille || 'verre', b = bille(N.depart[0], N.depart[1], g, { rang: this.lachees, ignore: null }); b.vy = -.2; M.billes.push(b); this.lachees++; this.prochain = M.t + (N.rythme || 1.5); M.dire('lache', { b }); return b; }
  pas() {
    const { M, N } = this; if (this.lachees < this.n && M.t >= this.prochain) this.lacher(); M.pas();
    const [bx, by] = N.but; for (const b of M.billes) { if (b.dort) continue;
      if (N.cloche && !this.cloche && (b.x - N.cloche[0]) ** 2 + (b.y - N.cloche[1]) ** 2 < .4) { this.cloche = true; M.dire('cloche', { b, x: N.cloche[0], y: N.cloche[1], v: b.vit }); }
      if (abs(b.x - bx) < this.l && b.y > by && b.y < by + .78) { b.but = (b.but || 0) + DT; if (b.but > .3 && !b.gagne) { b.gagne = true; b.finie = true; this.rentrees++; M.dire('but', { b, n: this.rentrees }); } } else if (!b.gagne) b.but = 0;
      if (!b.finie && (b.calme > 1.1 || b.sol > .25 && b.vit < .8 || b.sol > 1.6)) { b.finie = true; b.perdue = true; M.dire('perdue', { b }); } }
    if (!this.fin && !N.libre) { if (this.rentrees >= this.faut) { this.fin = 'gagne'; M.dire('gagne', {}); } else if (this.lachees >= this.n && M.billes.every(b => b.dort || b.finie) && !this.remue() || M.t > (N.temps || 30)) { this.fin = 'perdu'; M.dire('perdu', {}); } }
  }
  // un domino tombe encore, une bascule bouge : on attend avant de dire que c'est raté
  remue() { return this.M.mobiles.some(b => !b.dort && (b.im ? abs(b.w) > .25 || b.vx * b.vx + b.vy * b.vy > .05 : b.piece?.k === 'cuillere' && b.etat === 1)); }
  jouer(max = 32) { while (!this.fin && this.M.t < max) { this.pas(); this.M.evts.length = 0; } return this.fin; }
}
export const etoiles = (N, essai, nb) => ({ but: essai.fin === 'gagne', cloche: essai.cloche, peu: nb <= N.peu });
