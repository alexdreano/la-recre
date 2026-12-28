// Photographie les héros des jeux pour les cubes de l'accueil : node outils/cubes.mjs [jeu…]
// Sans nom, seulement les images absentes ; « tout » les refait toutes. Demande Google Chrome et cwebp (brew install webp).
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, rm, mkdtemp } from 'node:fs/promises';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'));
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', DOSSIER = 'portail/img/cubes';
const jeux = JSON.parse(readFileSync('projets.json', 'utf8')).map(p => ({ jeu: p.lien.replace(/^games\/|\/$/g, ''), sortie: p.image.replace('/img/', '/img/cubes/').replace(/\.jpg$/, '.webp') }));
const source = readFileSync('outils/studio-cubes.js', 'utf8'), voulus = process.argv.slice(2), liste = jeux.filter(j => voulus.includes('tout') || (voulus.length ? voulus.includes(j.jeu) : !existsSync(j.sortie))).filter(j => new RegExp(`async ${j.jeu}\\(`).test(source) || (console.log(`- ${j.jeu} : pas de pose dans studio-cubes.js, sa miniature servira`), false));
if (!liste.length) { console.log('✓ rien à photographier'); process.exit(); }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json' };
const site = createServer(async (q, r) => { try { const f = normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^[/\\]+/, ''), d = await readFile(f); r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(ok => site.listen(0, '127.0.0.1', ok));
const profil = await mkdtemp(join(tmpdir(), 'cubes-')), chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profil}`, '--no-first-run', '--use-angle=metal', '--mute-audio', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const adresse = await new Promise((ok, non) => { let t = ''; chrome.stderr.on('data', d => { t += d; const m = t.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); chrome.on('exit', () => non(new Error('Chrome ne démarre pas\n' + t))); });
const ws = new WebSocket(adresse), attente = new Map(); let n = 0, page; await new Promise(ok => ws.onopen = ok);
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { attente.get(m.id)?.(m); attente.delete(m.id); } else if (process.env.BAVARD && m.method === 'Runtime.consoleAPICalled') console.log('  ', m.params.args.map(a => a.value ?? a.description).join(' ')); };
const cdp = (method, params = {}, sessionId = page) => new Promise(ok => { attente.set(++n, m => ok(m.error ? Promise.reject(new Error(m.error.message)) : m.result)); ws.send(JSON.stringify({ id: n, method, params, sessionId: sessionId || undefined })); });
const js = async expression => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
let rate = 0;
try {
  await mkdir(DOSSIER, { recursive: true });
  for (const { jeu, sortie } of liste) try {
    const { targetId } = await cdp('Target.createTarget', { url: `http://127.0.0.1:${site.address().port}/outils/studio-cubes.html` }, null); page = (await cdp('Target.attachToTarget', { targetId, flatten: true }, null)).sessionId; if (process.env.BAVARD) await cdp('Runtime.enable');
    for (let i = 0; i < 200 && !await js('!!window.photo'); i++) await new Promise(ok => setTimeout(ok, 100));
    const { png, cadre } = await js(`photo(${JSON.stringify(jeu)})`), tmp = join(profil, jeu + '.png'); await writeFile(tmp, Buffer.from(png.split(',')[1], 'base64'));
    for (let q = 88; q > 60; q -= 4) { execFileSync('cwebp', ['-quiet', '-q', String(q), '-m', '6', '-sharp_yuv', tmp, '-o', sortie]); if (statSync(sortie).size < 60 * 1024) break; } console.log(`✓ ${sortie}  ${(statSync(sortie).size / 1024).toFixed(0)} Ko  cadre ${cadre.join(' ')}`); await cdp('Target.closeTarget', { targetId }, null);
  } catch (e) { rate++; console.log(`✗ ${jeu} : ${e.message.split('\n').slice(0, 4).join('\n  ')}`); }
} finally { chrome.removeAllListeners('exit'); const fini = new Promise(ok => chrome.once('exit', ok)); chrome.kill(); await fini; site.close(); await rm(profil, { recursive: true, force: true, maxRetries: 5 }); }
process.exit(rate ? 1 : 0);
