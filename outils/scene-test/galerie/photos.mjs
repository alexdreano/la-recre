// Refait les photos de la galerie (app/animaux/img/) avec le moteur : pour chaque espèce, l'affiche en pleine action, l'animal debout (montré le temps que la 3D arrive) et la tête. Lancé par web/construire.mjs.
//   PW=dossier CHROME=/opt/pw-browsers/chromium xvfb-run -a node galerie/photos.mjs [espèce…]
import { serveur, chrome, ICI } from '../commun.mjs'; import { mkdirSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
const V = join(ICI, '../../app/animaux/img'), s = await serveur({}, true), n = await chrome(true), veut = process.argv.slice(2); mkdirSync(V, { recursive: true }); let poids = 0;
// le moment du geste où la photo est la plus belle, en secondes
const MOMENT = { droit: .75, revers: .75, smash: .75, lob: .71, service: 1.75, joie: .7, depit: 1.2, course: .75, repos: 1 };
try {
  const p = await n.newPage(); p.on('pageerror', e => { throw e; }); await p.goto(`http://127.0.0.1:${s.port}/projets.json`);
  const L = await p.evaluate(async () => { const [{ charger }, D, G] = await Promise.all(['/games/paf/rust/charger.js', '/app/animaux/decors.js', '/app/animaux/galerie.js'].map(u => import(u))), c = document.createElement('canvas'); c.width = c.height = 64; globalThis.X = { j: await charger(c, 'animaux.bin'), D, G }; X.C = JSON.parse(X.j.catalogue()); return X.C.especes; });
  for (const e of L.filter(e => !veut.length || veut.includes(e))) {
    const R = await p.evaluate(async ([e, MOMENT]) => {
      const { j, C, D, G } = X, M = D.monde(e), i = C.especes.indexOf(e), g = C.gestes.map(x => x[0]), P = Math.tan(16 * Math.PI / 180), loin = m => m / 2 / P;
      const poser = async (geste, t) => { j.exposer(i, M.camp, false); for (let k = 0; k < Math.round(t * 24); k++) j.montrer(1 / 24, g.indexOf(geste), G.TOUR, G.MONTE, 5, 1, Math.sin(G.TOUR) * 2.4, 1.25, M.lumiere); await j.attendre(); };
      const prendre = async (tour, monte, m, vise, cote) => { const N = cote * 2, d = await j.photo(tour, monte, loin(m), vise, N, N, M.lumiere); for (let k = 0; k < d.length; k += 4) { const a = d[k + 3] / 255; if (a) for (let q = 0; q < 3; q++) d[k + q] = Math.min(255, d[k + q] / a); } const a = new OffscreenCanvas(N, N), b = new OffscreenCanvas(cote, cote); a.getContext('2d').putImageData(new ImageData(d, N, N), 0, 0); const x = b.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, cote, cote); return [...new Uint8Array(await (await b.convertToBlob({ type: 'image/webp', quality: .86 })).arrayBuffer())]; };
      await poser('repos', 1); const debout = await prendre(G.TOUR, G.MONTE, G.CADRE, G.VISE, 800), tete = await prendre(-.25, .05, e === 'lapin' ? 1.3 : .98, e === 'lapin' ? 1.36 : 1.2, 132); await poser(M.geste, MOMENT[M.geste] || 1); return { ['']: await prendre(M.tour ?? .5, .06, 2.35, M.vise ?? (M.geste === 'smash' ? 1.2 : 1.02), 720), '-debout': debout, '-tete': tete };
    }, [e, MOMENT]);
    for (const [k, v] of Object.entries(R)) { writeFileSync(join(V, e + k + '.webp'), Buffer.from(v)); poids += v.length; }
  } console.log(`✓ app/animaux/img : ${L.length} personnages, ${(poids / 1e3).toFixed(0)} ko`);
} finally { await n.close(); s.fin(); }
