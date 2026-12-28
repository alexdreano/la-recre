// Outils de la scène test : ouvre Paf (bord de mer) toujours au même instant, avec le même hasard, dans Chrome et sur la vraie carte graphique.
// Demande playwright-core (PW=dossier où il est installé) et Google Chrome. S'appuie sur l'horloge figée de ../banc/horloge.js.
import { createRequire } from 'node:module'; import { createServer } from 'node:http'; import { readFileSync, statSync } from 'node:fs';
import { join, dirname, extname, normalize, resolve } from 'node:path'; import { fileURLToPath } from 'node:url';
export const ICI = dirname(fileURLToPath(import.meta.url)), RACINE = resolve(ICI, '../..');
const PW = process.env.PW || ICI, req = createRequire(resolve(PW) + '/'), { chromium } = req('playwright-core');
export const MESHOPT = join(resolve(PW), 'node_modules/meshoptimizer');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
export const serveur = (plus = {}) => new Promise(ok => { const s = createServer((q, r) => { try {
  const u = decodeURIComponent(q.url.split('?')[0]), k = Object.keys(plus).find(k => u.startsWith(k)), racine = k ? plus[k] : RACINE; let f = normalize(join(racine, k ? u.slice(k.length) : u)); if (f !== racine && !f.startsWith(racine)) throw 0;
  if (statSync(f).isDirectory()) f = join(f, 'index.html'); let b = readFileSync(f); if (/three\.module\.min\.js$/.test(f)) b = String(b).replace(/4294967295\*Math\.random\(\)/g, '4294967295*((globalThis.nomme=(globalThis.nomme||1)*16807%2147483647)/2147483647)');
  r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b); } catch { r.writeHead(404).end(); } }); s.listen(0, '127.0.0.1', () => ok({ port: s.address().port, fin: () => s.close() })); });
export const chrome = () => chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=metal', '--enable-gpu'] });
export const FORMATS = { debout: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }, couche: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true } };
// ouvre Paf et le mène en plein échange, après `images` images d'une partie jouée par un robot
export async function ouvrirPaf(nav, port, { format = 'couche', images = 150 } = {}) {
  const page = await nav.newPage(FORMATS[format]), dits = []; page.on('pageerror', e => dits.push(String(e))); page.on('console', m => m.type() === 'error' && dits.push(m.text().slice(0, 1500)));
  await page.addInitScript({ path: join(ICI, '../banc/horloge.js') }); await page.goto(`http://127.0.0.1:${port}/games/paf/index.html?test&tactile&decor=mer&finesse=1`);
  for (let i = 0; ; i++) { if (i > 400) throw new Error('Paf ne se charge pas : ' + dits[0]); if (await page.evaluate(() => { if (banc.pret()) { banc.depart(777); return true; } banc.pas(0); return false; })) break; await new Promise(r => setTimeout(r, 50)); }
  await page.evaluate(n => { const d = jeu.dbg; d.vis.off = true; banc.seme(999); d.pick(1); window.unPas = () => { if (d.B?.hold === d.me || d.B?.last === 1) d.swing('drive'); banc.pas(1000 / 60); }; for (let i = 0; i < n; i++) unPas(); }, images);
  return { page, dits };
}
