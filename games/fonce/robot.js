// « Fonce » : un coureur qui réfléchit. Il explore tous les états possibles ; il sert à prouver le parcours (essai.mjs) et à jouer tout seul (jeu.dbg.sim).
import { ordre, pas, copie, PAS } from './physique.js';
export const ACTES = ['', 'g', 'd', 'h', 'b'], toutVu = { has: () => true, add() { } };
const cle = J => `${J.l}|${Math.round(J.x * 3)}|${Math.round(J.y * 4)}|${Math.round(J.vy / 2.5)}|${J.gl > 0 ? Math.ceil(J.gl * 6) : 0}|${J.sonne > 0 ? 1 : 0}|${J.tamp}`;
export const proches = (P, S) => ({ obs: P.obs.filter(o => o.s < S + 46 && o.s + o.L > S - 4 && (o.s < S + 12 || o.t === 'boule')), fruits: [], objets: [] });
// tous les états atteignables après D secondes, chacun avec le premier ordre qui y mène
export function etend(P, F, D, premier) {
  const V = new Map(), Q = proches(P, F[0][0].S);
  for (const [J, a0] of F) for (const a of J.vol > 0 ? [''] : ACTES) { if (a === 'g' && J.l < 0 || a === 'd' && J.l > 0) continue; const K = copie(J); K.vus = toutVu; if (a) ordre(K, a); for (let t = 0; t < D - 1e-9 && !K.fin; t += PAS) pas(Q, K, PAS, false); K.ev.length = 0; if (K.fin) continue; const k = cle(K), p = premier ? a : a0, w = V.get(k); if (!w || w[1] && !p) V.set(k, [K, p]); }
  return [...V.values()];
}
// l'ordre à donner maintenant, ou '' ; vue : secondes d'avance
export function conseil(P, J, vue = 1.3) { let F = [[J, '']]; for (let t = 0; t < vue; t += .1) { const G = etend(P, F, .1, !t); if (!G.length) break; F = G; } return (F.find(f => !f[1]) || F[0])[1]; }
