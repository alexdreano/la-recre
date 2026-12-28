// « Fonce » : la course, sans affichage. Trois voies, sauter, se baisser ; collisions indulgentes.
import { VOIE, TOIT, HV, VOL, MELON, vitesse, place } from './parcours.js';
export const PAS = 1 / 120, REG = { g: 30, saut: 9.5, grand: 13.2, rebond: 15.4, chute: 22, glisse: .6, vx: 14.5, haut: 1.5, bas: .7, demi: .34, tampon: .16, aimant: 10, ressort: 11, bulle: 1 };
const { min, max, abs, sign } = Math, q = { s: 0, x: 0 };
export const nouveau = () => ({ S: 0, t: 0, x: 0, l: 0, de: 0, y: 0, vy: 0, sol: true, gl: 0, tamp: '', tt: 0, fin: '', ev: [], vol: 0, volD: 1, melon: 0, melonD: 1, aimant: 0, ressort: 0, bulle: 0, grace: 0, sonne: 0, sous: null, pris: new Set(), casse: new Set(), vus: new Set(), n: 0 });

const pente = (o, S) => max(0, min(1, (S - o.s) / o.L)) * o.h;
// dir : 'g', 'd', 'h' (saut), 'b' (se baisser)
export function ordre(J, dir) { J.tamp = dir; J.tt = REG.tampon; }
function obeir(J) {
  const c = J.tamp; if (!c) return;
  if (c === 'g' || c === 'd') { const l = J.l + (c === 'g' ? -1 : 1); J.tamp = ''; if (abs(l) > 1) { J.ev.push(['bord', c === 'g' ? -1 : 1]); return; } J.de = J.l; J.l = l; J.ev.push(['voie', c === 'g' ? -1 : 1]); }
  else if (J.vol > 0) J.tamp = '';
  else if (c === 'h') { if (!J.sol && !(J.vy <= 0 && J.air < .07)) return; J.tamp = ''; J.vy = J.ressort > 0 ? REG.grand : REG.saut; J.sol = false; J.air = 1; J.gl = 0; J.sous = null; J.ev.push(['saut', J.ressort > 0]); }
  else { J.tamp = ''; if (!J.sol) { J.vy = -REG.chute; J.plonge = true; } else if (J.melon <= 0) { J.gl = REG.glisse; J.ev.push(['glisse']); } }
}
// objets : false pour le robot qui prouve qu'on peut passer sans aucune aide
export function pas(P, J, dt = PAS, objets = true) {
  if (J.fin) return; const v = vitesse(J.S), S0 = J.S; J.S += v * dt; J.t += dt; const S = J.S; if (J.tt > 0) { obeir(J); J.tt -= dt; if (J.tt <= 0) J.tamp = ''; }
  const but = J.l * VOIE, dx = but - J.x; J.x += sign(dx) * min(abs(dx), REG.vx * dt); if (J.gl > 0) J.gl -= dt; J.grace -= dt; J.sonne -= dt; if (J.aimant > 0) J.aimant -= dt; if (J.ressort > 0) J.ressort -= dt;
  /* vol sous le parapluie */
  if (J.vol > 0) { J.vol -= S - S0; const haut = J.vol > v * .75; J.vy = ((haut ? HV : 0) - J.y) * (haut ? 3.2 : 4.4); J.y += J.vy * dt; J.sol = false; if (J.vol <= 0) { J.vol = 0; J.vy = min(0, J.vy); J.grace = max(J.grace, .25); J.ev.push(['finvol']); } }
  else {
    J.vy -= REG.g * dt; let y = J.y + J.vy * dt, sol = 0, sous = null;
    for (const o of P.obs) { if (o.s > S + 40) break; if (o.t !== 'toit' && o.t !== 'rampe' && o.t !== 'plein' && o.t !== 'rebond') continue; if (J.casse.has(o.id) || S < o.s - .1 || S > o.s + o.L + .1 || abs(J.x - o.l * VOIE) > o.e + .12) continue; const h = o.t === 'rampe' ? pente(o, S) : o.h; if (h > sol && (J.y >= h - .5)) { sol = h; sous = o; } }
    if (y <= sol) { if (sous?.t === 'rebond' && J.melon <= 0) { J.y = sol; J.vy = REG.rebond; J.sol = false; J.air = 1; J.gl = 0; J.sous = null; J.ev.push(['rebond', sous]); return finir(P, J, S, v, dt, objets); } if (!J.sol) { J.ev.push(['pose', -J.vy, sous]); if (J.plonge && J.melon <= 0) { J.gl = REG.glisse; J.ev.push(['glisse']); } J.plonge = false; } y = sol; J.vy = 0; J.sol = true; J.air = 0; if (sous && sous !== J.sous && sous.t === 'toit') J.ev.push(['toit', sous]); J.sous = sous; }
    else if (J.sol) { if (J.sous && J.y - sol < .35 && J.sous.t !== 'rampe') { y = sol; J.vy = 0; } else { J.sol = false; J.air = 0; J.sous = null; } } else J.air += dt;
    J.y = y;
  }
  return finir(P, J, S, v, dt, objets);
}
function finir(P, J, S, v, dt, objets) {
  if (J.melon > 0) { J.melon -= v * dt; if (J.melon <= 0) { J.melon = 0; J.grace = .5; J.ev.push(['finmelon']); } }
  /* chocs */
  const ht = J.gl > 0 ? REG.bas : REG.haut;
  for (const o of P.obs) {
    if (o.s > S + 40) break; if (J.casse.has(o.id) || o.t === 'rebond') continue; place(o, S, q); if (S < q.s - .3 || S > q.s + o.L + .25) continue; const e = o.e + REG.demi - .12, ax = abs(J.x - q.x); if (ax > e) { if (S > q.s + o.L * .5 && ax < 2.6 && !J.vus.has(o.id) && J.y < 3) { J.vus.add(o.id); if (J.t - (J.chg || -9) < .35) J.ev.push(['frole', o]); } continue; }
    const h = o.t === 'rampe' ? pente(o, S) : o.h; if (J.y > h - (o.t === 'toit' || o.t === 'rampe' ? .5 : o.t === 'bas' || o.t === 'boule' ? .24 : .4) || J.y + ht < o.b + .06) { if (!J.vus.has(o.id) && S > q.s + o.L * .4 && o.t !== 'toit' && o.t !== 'rampe') { J.vus.add(o.id); J.ev.push([o.b > 1 ? 'dessous' : 'dessus', o]); } continue; }
    if (J.melon > 0) { J.casse.add(o.id); J.ev.push(['ecrase', o]); continue; } if (J.vol > 0 || J.grace > 0) continue;
    // de côté : on rebondit dans sa voie, un peu sonné ; deux fois de suite, on tombe
    const cote = S > q.s + .75 && abs(J.x - J.l * VOIE) > .05 && o.t !== 'boule' && o.t !== 'balance';
    if (cote && J.sonne <= 0) { const w = J.l; J.l = J.de; J.de = w; J.sonne = 2.6; J.ev.push(['cote', o]); continue; } if (cote && J.sonne > 2.1) continue;
    if (J.bulle > 0) { J.bulle = 0; J.grace = 1.1; J.casse.add(o.id); J.ev.push(['bulle', o]); continue; }
    J.fin = 'chute'; J.ev.push(['chute', o]); return;
  }
  if (!objets) return; const am = J.aimant > 0 || J.melon > 0;
  for (const f of P.fruits) { if (f.s > S + (am ? 9 : .9)) break; if (f.s < S - .9 || J.pris.has(f.id)) continue; if (am && !f.ciel === !(J.vol > 0) ? abs(f.y - J.y) < 4.5 : abs(f.x - J.x) < 1.05 && f.y - J.y > -.55 && f.y - J.y < 2.1 && f.s < S + .5) { J.pris.add(f.id); J.n++; J.ev.push(['fruit', f]); } }
  for (const o of P.objets) { if (o.s > S + 1) break; if (o.s < S - 1 || J.pris.has(o.id) || abs(o.l * VOIE - J.x) > 1.15 || J.y > 2.4) continue; J.pris.add(o.id); J.ev.push(['objet', o]);
    if (o.k === 'parapluie') { J.melon = 0; J.vol = J.volD = o.s + vitesse(o.s) * VOL - S; J.gl = 0; J.sol = false; J.sous = null; } else if (o.k === 'melon') { J.melon = J.melonD = o.s + vitesse(o.s) * MELON - S; J.gl = 0; } else if (o.k === 'aimant') J.aimant = REG.aimant; else if (o.k === 'ressort') J.ressort = REG.ressort; else J.bulle = 1; }
}
// copie légère, pour chercher un passage
export const copie = J => ({ ...J, ev: [], pris: J.pris, casse: J.casse, vus: J.vus });
export { TOIT };
