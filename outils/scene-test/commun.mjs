// Outils de la scène test : ouvre Paf toujours au même instant, avec le même hasard, dans Chrome et sur la vraie carte graphique.
// Demande playwright-core (PW=dossier où il est installé, avec meshoptimizer) et Google Chrome. S'appuie sur l'horloge figée de ../banc/horloge.js.
// Hors du Mac : Chromium de Playwright et carte graphique imitée (SwiftShader). L'image y est juste, la vitesse n'y veut rien dire. CHROME=canal ou chemin, DENSITE=pixels par point (3 comme un téléphone).
import { createRequire } from 'node:module'; import { createServer } from 'node:http'; import { readFileSync, statSync } from 'node:fs';
import { join, dirname, extname, normalize, resolve } from 'node:path'; import { fileURLToPath } from 'node:url';
export const ICI = dirname(fileURLToPath(import.meta.url)), RACINE = resolve(ICI, '../..');
const PW = process.env.PW || ICI, req = createRequire(resolve(PW) + '/'); let chromium;
for (const m of ['playwright-core', 'playwright']) try { chromium ||= req(m).chromium; } catch { /* essayer le suivant */ } if (!chromium) throw new Error('playwright-core introuvable : PW=dossier où il est installé');
export const VRAIE = process.platform === 'darwin'; // une vraie carte graphique : les temps ont un sens
export const MESHOPT = join(resolve(PW), 'node_modules/meshoptimizer');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.m4a': 'audio/mp4', '.woff2': 'font/woff2', '.webp': 'image/webp' };
// le décor cuit saute des tirages au hasard que le décor complet fait : on resème aux mêmes endroits, pour comparer les mêmes feuilles, les mêmes mouettes et les mêmes animaux
const SEMIS = [['paf/formes.js', 'planche = () => toile(2048, 512, g => {', 333], ['paf/decor-mer.js', '  // mouettes\n', 444], ['paf/jeu.js', 'zik.air(sc.nom);', 555]], semer = (f, b) => { for (const [n, ici, g] of SEMIS) if (f.endsWith(n)) { const t = String(b); if (!t.includes(ici)) throw new Error('semis introuvable : ' + n); b = t.replace(ici, m => m + ` globalThis.banc?.seme(${g});`); } return b; };
export const serveur = (plus = {}, telQuel = false) => new Promise(ok => { const s = createServer((q, r) => { try {
  const u = decodeURIComponent(q.url.split('?')[0]), k = Object.keys(plus).find(k => u.startsWith(k)), racine = k ? plus[k] : RACINE; let f = normalize(join(racine, k ? u.slice(k.length) : u)); if (f !== racine && !f.startsWith(racine)) throw 0;
  if (statSync(f).isDirectory()) f = join(f, 'index.html'); let b = telQuel ? readFileSync(f) : semer(f, readFileSync(f)); if (!telQuel && /three\.module\.min\.js$/.test(f)) b = String(b).replace(/4294967295\*Math\.random\(\)/g, '4294967295*((globalThis.nomme=(globalThis.nomme||1)*16807%2147483647)/2147483647)');
  r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b); } catch { r.writeHead(404).end(); } }); s.listen(0, '127.0.0.1', () => ok({ port: s.address().port, fin: () => s.close() })); });
const canal = process.env.CHROME || (VRAIE ? 'chrome' : '');
// webgpu : pour le moteur Rust ; demande un écran (xvfb-run) hors du Mac, une toile WebGPU sans écran perd sa carte graphique
export const chrome = (webgpu = false) => chromium.launch({ headless: !webgpu || VRAIE, ...(canal ? canal.includes('/') ? { executablePath: canal } : { channel: canal } : {}), args: ['--mute-audio', '--ignore-gpu-blocklist', ...(webgpu ? ['--enable-unsafe-webgpu', ...(VRAIE ? [] : ['--use-webgpu-adapter=swiftshader', '--enable-unsafe-swiftshader'])] : VRAIE ? ['--use-angle=metal', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])] });
export const FORMATS = { pc: { viewport: { width: 1280, height: 720 } }, tablette: { viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, debout: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }, couche: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true } };
// brut : sans décor cuit. Ouvre Paf et le mène en plein échange, après `images` images d'une partie jouée par un robot
export async function ouvrirPaf(nav, port, { format = 'couche', images = 150, lieu = 'mer', brut = false, plus = '', avant } = {}) {
  const page = await nav.newPage({ ...FORMATS[format], deviceScaleFactor: +process.env.DENSITE || 3 }), dits = []; await avant?.(page); page.on('pageerror', e => dits.push(String(e))); page.on('console', m => m.type() === 'error' && dits.push(m.text().slice(0, 1500)));
  await page.addInitScript({ path: join(ICI, '../banc/horloge.js') }); await page.goto(`http://127.0.0.1:${port}/games/paf/index.html?test${format === 'pc' ? '' : '&tactile'}&decor=${lieu}&finesse=1${/leger=/.test(plus) ? '' : brut ? '&leger=0' : '&leger=1'}${plus}`);
  for (let i = 0; ; i++) { if (i > (VRAIE ? 400 : 4000)) throw new Error('Paf ne se charge pas : ' + dits[0]); if (await page.evaluate(() => { if (banc.pret()) { banc.depart(777); return true; } banc.pas(0); return false; })) break; await new Promise(r => setTimeout(r, 50)); }
  await page.evaluate(accueil => { const d = jeu.dbg; d.vis.off = true; banc.seme(999); if (!accueil) d.pick(1); window.unPas = () => { if (d.B?.hold === d.me || d.B?.last === 1) d.swing('drive'); banc.pas(1000 / 60); }; }, !images); images ||= 60; // 0 : l'écran d'accueil, au bout d'une seconde
  // sans vraie carte graphique, seules les 12 dernières images sont dessinées : la partie est la même, bien plus vite
  for (let i = 0; i < images; i += 6) await page.evaluate(([n, vite]) => { banc.sans = vite ? 'tout' : ''; for (let i = 0; i < n; i++) unPas(); banc.sans = ''; }, [Math.min(6, images - i), !VRAIE && i < images - 12]);
  return { page, dits };
}
