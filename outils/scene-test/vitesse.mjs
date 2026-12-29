// Vitesse de Paf en Rust sur la vraie carte graphique de cet ordinateur : un robot joue, chaque image est calculée, dessinée puis attendue (`attendre`). Rien d'autre ne doit tourner en même temps.
//   PW=… node vitesse.mjs [pc|debout|couche] [images par série : 240] [séries : 3]      rend, par image : tout (carte graphique comprise) et le calcul seul (règles, gestes, ordres de dessin)
import { serveur, chrome, FORMATS } from './commun.mjs'; const [, , format = 'pc', N = 240, series = 3] = process.argv;
const s = await serveur({}, true), n = await chrome(true), p = await n.newPage({ ...FORMATS[format], deviceScaleFactor: format === 'pc' ? 2 : 3 }); await p.addInitScript(() => { let s = 7; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; });
await p.goto(`http://127.0.0.1:${s.port}/games/paf-rust/index.html?test${process.env.REQUETE || ''}&finesse=1${format === 'pc' ? '' : '&tactile'}`); await p.waitForFunction(() => window.jeu && document.querySelector('.jeu')?.dataset.st === 'choix', null, { timeout: 90000 });
const r = await p.evaluate(async ([N, series]) => {
  const d = jeu.dbg, m = d.moteur, R = []; d.vis.off = true; d.pick(1); d.arret(); const un = () => { if (d.st !== 'play') { d.pick(1); d.arret(); } d.robot(); d.image(1 / 60); };
  for (let i = 0; i < 90; i++) { un(); m.dessiner(); } await m.attendre();
  for (let k = 0; k < series; k++) { let calcul = 0; const L = []; for (let i = 0; i < N; i++) { const a = performance.now(); un(); m.dessiner(); const b = performance.now(); calcul += b - a; await m.attendre(); L.push(performance.now() - a); if (i % 30 === 29) await new Promise(requestAnimationFrame); } L.sort((a, b) => a - b); R.push({ tout: L.reduce((a, b) => a + b) / N, mediane: L[N >> 1], p95: L[N * .95 | 0], calcul: calcul / N }); }
  const i = (await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }))?.info; return { R, toile: d.toile.width + ' × ' + d.toile.height, carte: `${i?.vendor} ${i?.architecture}`, charge: document.querySelector('.version')?.textContent };
}, [+N, +series]); await n.close(); s.fin(); r.R.sort((a, b) => a.tout - b.tout); const f = v => v.toFixed(2).replace('.', ',');
console.log(`${format} ${r.toile}, ${r.carte} — ${r.charge}`); for (const x of r.R) console.log(`  ${f(x.tout)} ms par image (médiane ${f(x.mediane)}, 95 % sous ${f(x.p95)}), calcul ${f(x.calcul)} ms`);
