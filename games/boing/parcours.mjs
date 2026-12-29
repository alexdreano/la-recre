// Vérifie les dix-huit trous de « Boing » : node games/boing/parcours.mjs [nom du trou…]
// Un robot essaie des centaines de coups depuis chaque place, garde le meilleur, et recommence. On contrôle : chaque trou se finit dans le par, sans balle qui tourne sans fin ; un trou en un existe ; l'étoile s'attrape. Puis des joueurs plus ou moins adroits disent combien de coups il faut vraiment.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { TROUS } from './trous.js';
import { hasard, meilleur, joue, neuve } from './robot.js';
function verifie(T) {
  const h = hasard(7 + T.n), au = () => ({ a: (h() - .5) * 2.6, f: .08 + h() * .92, w: h() * 6 }), poses = []; let b = neuve(T), t = 0, n = 0, un = 0, etoile = 0, coince = 0, N = 700;
  for (let i = 0; i < N; i++) { const r = joue(T, b, 0, au(), h); un += r.b.finie === 'trou'; etoile += r.etoile; coince += r.long; if (!r.b.finie && !r.long && poses.length < 40) poses.push(r); }
  let e2 = 0; if (poses.length) for (let i = 0; i < 500; i++) { const p = poses[i % poses.length], r = joue(T, p.b, p.t, { ...au(), a: h() * 6.28 }, h); e2 += r.etoile; coince += r.long; }
  while (n < 9 && b.finie !== 'trou') { const r = joue(T, b, t, meilleur(T, b, t, h, 400), h); n++; t = r.t; b = r.b.finie === 'trou' || !r.b.finie ? r.b : b; }
  const moy = [.9, .5, .15].map(flou => { let S = 0; const N = 12; for (let k = 0; k < N; k++) { let b = neuve(T), t = h() * 5, m = 0; while (m < 9 && b.finie !== 'trou') { const c = meilleur(T, b, t, h, 60), r = joue(T, b, t, { a: c.a + (h() - .5) * flou * .5, f: Math.min(1, Math.max(.05, c.f * (1 + (h() - .5) * flou * .8))), w: c.w + (h() - .5) * flou, tir: c.tir }, h); m++; t = r.t; b = r.b.finie === 'trou' || !r.b.finie ? r.b : b; } S += m; } return S / N; });
  for (let i = 0; !un && n > 1 && i < 5000; i++) un += joue(T, neuve(T), 0, au(), h).b.finie === 'trou';
  const ok = b.finie === 'trou' && n <= T.par && (un || n === 1) && !coince && (etoile || e2);
  return { n: T.n, ok, texte: `${ok ? '✓' : '✗'} ${String(T.n + 1).padStart(2)} ${T.id.padEnd(11)} par ${T.par} · robot ${n} · trou en un ${(un / N * 100).toFixed(1)} % · étoile ${(etoile / N * 100).toFixed(1)} puis ${(e2 / 5).toFixed(1)} % · sans fin ${coince} · petit ${moy[0].toFixed(1)} moyen ${moy[1].toFixed(1)} habile ${moy[2].toFixed(1)}` };
}
if (isMainThread) {
  const noms = process.argv.slice(2), file = TROUS.filter(T => !noms.length || noms.includes(T.id)).map(T => T.n), R = [];
  await Promise.all(Array.from({ length: Math.min(file.length, availableParallelism()) }, () => new Promise((ok, non) => { const w = new Worker(new URL(import.meta.url)), suite = () => file.length ? w.postMessage(file.shift()) : w.terminate().then(ok); w.on('message', m => { R.push(m); suite(); }); w.on('error', non); suite(); })));
  R.sort((a, b) => a.n - b.n).forEach(r => console.log(r.texte)); const mal = R.filter(r => !r.ok).length; console.log(mal ? `✗ ${mal} trou(s) à revoir` : '✓ tous les trous se finissent'); process.exitCode = mal ? 1 : 0;
} else parentPort.on('message', n => parentPort.postMessage(verifie(TROUS[n])));
