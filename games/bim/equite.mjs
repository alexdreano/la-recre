// L'équité des duels : des robots s'affrontent des centaines de fois. node games/bim/equite.mjs [parties] [duel]
// Vérifie que les deux côtés ont les mêmes chances, que les niveaux se suivent, qu'un duel dure ce qu'il faut et qu'aucun ne se bloque.
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { DUELS, creer, DT } from './regles.js';
const jouer = (id, g, n0, n1, muets = false) => { const d = creer(id, g * 7919 + 13), m = [{}, {}]; let k = 0; while (!d.fini && k++ < 120 * 130) { d.pas(DT, muets ? [{}, {}] : [d.robot(0, n0, m[0]), d.robot(1, n1, m[1])]); d.ev.length = 0; } return { g: d.fini ? d.gagnant : 'bloqué', k: k * DT }; };
const p = x => (x * 100).toFixed(1).padStart(5) + ' %';
function mesurer(id, N) {
  const c = { 0: 0, 1: 0, '-1': 0 }, T = []; let bloque = 0; for (let i = 0; i < N; i++) { const r = jouer(id, i, i % 3, i % 3); if (r.g === 'bloqué') { bloque++; continue; } c[r.g]++; T.push(r.k); } T.sort((a, b) => a - b);
  // mêmes chances : l'écart entre les deux côtés doit rester dans le hasard (3 écarts-types)
  const z = Math.abs(c[0] - c[1]) / Math.sqrt(c[0] + c[1] || 1), force = (a, b) => { let w = 0, n = 0; for (let i = 0; i < N / 2; i++) { const s = i % 2, r = jouer(id, i + 5e5, s ? b : a, s ? a : b); if (r.g < 0) continue; n++; if (r.g === s) w++; } return w / n; }, f1 = force(1, 0), f2 = force(2, 1), muet = jouer(id, 3, 0, 0, true);
  const ok = !bloque && z < 3 && f1 > .55 && f2 > .55 && muet.g !== 'bloqué';
  return { ok, t: `${ok ? '✓' : '✗'} ${id.padEnd(9)} ${p(c[0] / N)}   ${p(c[1] / N)}   ${p(c[-1] / N)}   ${(T.reduce((a, b) => a + b, 0) / T.length).toFixed(1).padStart(4)} s  (${T[T.length * .05 | 0].toFixed(0)}–${T[T.length * .95 | 0].toFixed(0)} s)          ${p(f1)}             ${p(f2)}${bloque ? `   ${bloque} bloqué(s)` : ''}` };
}
if (!isMainThread) parentPort.postMessage(mesurer(workerData.id, workerData.N));
else {
  const N = +process.argv[2] || 600, file = process.argv[3] ? [process.argv[3]] : Object.keys(DUELS); let rate = 0; console.log(`${N} rencontres par ligne\nduel        gauche    droite    égalité   durée (moy., 5–95 %)     moyen bat facile   difficile bat moyen`);
  await Promise.all(Array.from({ length: 4 }, async () => { while (file.length) { const id = file.shift(), r = await new Promise((ok, non) => { const w = new Worker(new URL(import.meta.url), { workerData: { id, N } }); w.on('message', ok); w.on('error', non); }); if (!r.ok) rate++; console.log(r.t); } }));
  console.log(rate ? `\n✗ ${rate} problème(s)` : '\n✓ les deux côtés ont les mêmes chances'); process.exit(rate ? 1 : 0);
}
