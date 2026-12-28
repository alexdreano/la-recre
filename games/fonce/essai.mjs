// Prouve que le parcours de « Fonce » se franchit toujours : node games/fonce/essai.mjs [courses] [mètres]
// On suit tous les états possibles d'un coureur sans aucune aide, qui ne décide que cinq fois par seconde. Si l'ensemble se vide, le parcours est injuste.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { Parcours, vitesse, VUE, niveau, VOL, MELON, VOIE } from './parcours.js';
import { nouveau } from './physique.js';
import { etend } from './robot.js';

function course(g, M) {
  const P = new Parcours(g, g % 5), dit = []; let F = [[nouveau(), '']], S = 0, serre = 99, vols = 0, vu = 0;
  while (S < M) {
    P.jusque(S + VUE); P.oublier(S); const G = etend(P, F, .2);
    if (!G.length) { dit.push(`graine ${g} : bloqué à ${S.toFixed(0)} m (${vitesse(S).toFixed(1)} m/s)  ${P.obs.filter(o => o.s > S - 5 && o.s < S + 25).map(o => `${o.t}@${o.s.toFixed(1)}:${o.l}`).join(' ')}`); break; }
    F = G; S = F[0][0].S; if (S > 60) serre = Math.min(serre, F.length);
    // parapluie et pastèque géante : la sortie est-elle possible depuis les trois voies ?
    for (const o of P.objets) if (o.s > vu && o.s <= S && ['parapluie', 'melon'].includes(o.k)) { vols++; P.jusque(o.s + vitesse(o.s) * 12);
      for (const l of [-1, 0, 1]) { const vol = o.k === 'parapluie', v = vitesse(o.s); let E = [[{ ...nouveau(), S: o.s, l, de: l, x: l * VOIE, casse: new Set(), sol: !vol, y: vol ? 6 : 0, vol: vol ? v * VOL : 0, melon: vol ? 0 : v * MELON }, '']]; while (E.length && E[0][0].S < o.s + v * 9) E = etend(P, E, .2); if (!E.length) dit.push(`graine ${g} : ${o.k} pris à ${o.s.toFixed(0)} m, voie ${l} : pas de sortie`); } }
    vu = S;
  }
  return { S, serre, vols, dit };
}
if (!isMainThread) { parentPort.on('message', g => parentPort.postMessage(course(g, workerData))); }
else {
  const N = +process.argv[2] || 40, M = +process.argv[3] || 8000, t0 = Date.now(), R = []; let g = 1;
  await Promise.all(Array.from({ length: Math.min(N, Math.max(1, Math.min(6, availableParallelism() >> 1))) }, () => new Promise((ok, non) => { const w = new Worker(new URL(import.meta.url), { workerData: M }), suite = () => { if (g > N) { w.terminate(); ok(); } else w.postMessage(g++); }; w.on('message', r => { R.push(r); suite(); }); w.on('error', non); suite(); })));
  const dit = R.flatMap(r => r.dit); for (const d of dit) console.log('✗ ' + d);
  console.log(`${dit.length ? '✗' : '✓'} ${N} courses, ${(R.reduce((a, r) => a + r.S, 0) / 1000).toFixed(0)} km sans aide, jusqu'à ${vitesse(M).toFixed(1)} m/s (niveau ${niveau(M).toFixed(1)}) ; ${R.reduce((a, r) => a + r.vols, 0)} vols et pastèques géantes ; au plus serré, ${Math.min(...R.map(r => r.serre))} états possibles ; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  process.exit(dit.length ? 1 : 0);
}
