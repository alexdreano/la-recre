// Zou en JavaScript, piloté sans attendre : ce qu'il faut pour comparer avec le moteur Rust (zou/).
//   PW=dossier de playwright node zou-js.mjs robots [parties] [adresse]     les robots de zou/src/robot.rs dans le jeu JavaScript ; puis, dans zou/ : cargo run --profile rapide -- robots
//   … node zou-js.mjs plan fichier.json                    contacts, courants et routes de chaque tronçon ; puis, dans zou/ : cargo run --profile rapide -- pareil fichier.json
//   … node zou-js.mjs photos dossier [pc|debout|couche] [noms…]     un lieu à la fois, en plein vol
import { serveur } from './commun.mjs'; import { createRequire } from 'node:module'; import { resolve, join } from 'node:path'; import { writeFileSync, mkdirSync } from 'node:fs';
const [quoi, ...a] = process.argv.slice(2), { chromium } = createRequire(resolve(process.env.PW || '.') + '/')('playwright'), s = await serveur({}, true), n = await chromium.launch({ executablePath: process.env.CHROME, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const F = { pc: [1280, 720], debout: [390, 844], couche: [844, 390], petit: [160, 100] }, p = await n.newPage({ viewport: (([width, height]) => ({ width, height }))(F[quoi === 'photos' ? a[1] || 'pc' : 'petit']) }); p.on('pageerror', e => console.log('page : ' + e));
await p.goto(`http://127.0.0.1:${s.port}/games/zou/index.html?test&moteur=js${a[1] === 'debout' || a[1] === 'couche' ? '&tactile' : ''}`); for (let i = 0; i < 1200; i++) { if (await p.evaluate(() => document.querySelector('.jeu')?.dataset.st === 'intro')) break; await new Promise(r => setTimeout(r, 200)); }
await p.evaluate(() => { jeu.dbg.vis.off = true; jeu.dbg.stop(); });
if (quoi === 'plan') writeFileSync(a[0], await p.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(jeu.dbg.monde.M).map(([k, { T }]) => [k, { L: T.L, corps: T.corps, courants: T.courants, routes: T.routes, iles: T.iles, sol: T.sol ? [-90, -40, -20, -8, 0, 7, 30, 80].flatMap(x => [-1, -20, -35, -60, -80].map(z => T.sol(x, z))) : null }])))));
if (quoi === 'photos') {
  mkdirSync(a[0], { recursive: true }); const veut = a.slice(2), vus = new Set(), prise = async nom => { await p.evaluate(() => jeu.dbg.rendre()); await p.screenshot({ path: join(a[0], `${nom}-${a[1] || 'pc'}.jpg`), quality: 85 }); console.log(nom); }; if (!veut.length || veut.includes('accueil')) { await p.evaluate(() => { for (let i = 0; i < 60; i++) jeu.dbg.step(1 / 60); }); await prise('accueil'); }
  await p.evaluate(() => { const d = jeu.dbg; d.begin(); d.vis.auto = true; d.REG.vies = 99; d.G.vie = 99; d.sc.R.render = (r => (...x) => window.dessine && r(...x))(d.sc.R.render.bind(d.sc.R)); });
  for (let i = 0; i < 900 && vus.size < 26; i++) { const nom = await p.evaluate(() => { const d = jeu.dbg; window.dessine = false; d.sim(.5); d.G.vie = 99; window.dessine = true; const c = d.monde.lieu(d.G.z), u = (c.z0 - d.G.z) / c.T.L; return u > .3 && u < .75 && d.G.mode === 'vol' ? c.nom + (c.tour % 2 ? '-soir' : '') : ''; }); if (!nom || vus.has(nom)) continue; vus.add(nom); if (!veut.length || veut.includes(nom)) await prise(nom); }
}
if (quoi === 'robots') { const N = +a[0] || 40; await p.evaluate(() => { jeu.dbg.sc.R.render = () => { }; });
  for (const ad of a[1] ? [+a[1]] : [0, .5, 1]) { const L = []; for (let g = 0; g < N; g++) L.push(await p.evaluate(ad => {
      const d = jeu.dbg, R = Math.random; d.begin(); let ex = 0, ey = 0, vx = 0, vy = 0, prochain = 0, sx = 0, sy = 0; const V = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }, b = v => Math.max(-1, Math.min(1, v)), inv = v => Math.sign(v) * (Math.abs(v) ** .8 * .9 + .1);
      let G = d.G, k = 0; for (; k < 60 * 600 && d.st === 'play'; k++) { G = d.G; if (G.mode === 'vol') {
        // une main hésitante : la cible se décale, et le geste tarde
        if (G.t > prochain) { prochain = G.t + .5 + .5 * R(); vx = (R() + R() - 1) * (9 - 8.6 * ad); vy = (R() + R() - 1) * (6.4 - 6.1 * ad); } ex += (vx - ex) * .05; ey += (vy - ey) * .05;
        const l = Math.max(6, G.v * .62); d.monde.route(G.z - l, V); const X = b((Math.atan2(V.x + ex - G.x, l) - G.yaw) * 1.9 - G.vr * .06), t = Math.atan2(V.y + ey - G.y, l) - G.ey / Math.max(8, G.v), Y = b((t - d.REG.plane) / d.REG.monte), f = 1 - Math.exp(-(7 + 13 * ad) / 60); sx += (X - sx) * f; sy += (Y - sy) * f; d.manche.x = inv(sx); d.manche.y = -inv(sy); } d.step(1 / 60); }
      return [G.dist, Math.floor(G.dist) + G.bonus, G.anneaux, G.t]; }, ad));
    const q = k => { const v = L.map(x => x[k]).sort((a, b) => a - b); return [.25, .5, .75].map(f => Math.round(v[Math.min(v.length - 1, Math.floor(v.length * f))])).join(', '); }; console.log(`adresse ${ad} : mètres (${q(0)}), points (${q(1)}), anneaux (${q(2)}), secondes (${q(3)})`); } }
await n.close(); s.close?.(); process.exit(0);
