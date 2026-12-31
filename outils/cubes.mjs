// Photographie les héros des jeux pour les cubes de l'accueil : node outils/cubes.mjs [jeu…]
// Prend aussi le héros seul, détouré, pour l'écran de chargement : portail/img/heros/ (HEROS=1 : lui seulement).
// Sans nom, seulement les images absentes ; « tout » les refait toutes. Demande Google Chrome et cwebp (brew install webp).
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, rm, mkdtemp } from 'node:fs/promises';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'));
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', DOSSIER = 'portail/img/cubes', HEROS = 'portail/img/heros', seul = process.env.HEROS;
const jeux = JSON.parse(readFileSync('projets.json', 'utf8')).map(p => ({ jeu: p.lien.replace(/^games\/|\/$/g, ''), sortie: p.image.replace('/img/', '/img/cubes/').replace(/\.jpg$/, '.webp') }));
const source = readFileSync('outils/studio-cubes.js', 'utf8'), voulus = process.argv.slice(2), decoupes = [], liste = jeux.filter(j => voulus.includes('tout') || (voulus.length ? voulus.includes(j.jeu) : !existsSync(seul ? `${HEROS}/${j.jeu}.webp` : j.sortie))).filter(j => new RegExp(`async ${j.jeu}\\(`).test(source) || (existsSync(j.sortie) ? decoupes.push(j) : console.log(`- ${j.jeu} : pas de pose dans studio-cubes.js, sa miniature servira`), false));
if (!liste.length && !decoupes.length) { console.log('✓ rien à photographier'); process.exit(); }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json' };
const site = createServer(async (q, r) => { try { const f = normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^[/\\]+/, ''), d = await readFile(f); r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise(ok => site.listen(0, '127.0.0.1', ok));
const profil = await mkdtemp(join(tmpdir(), 'cubes-')), chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profil}`, '--no-first-run', '--use-angle=metal', '--mute-audio', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const adresse = await new Promise((ok, non) => { let t = ''; chrome.stderr.on('data', d => { t += d; const m = t.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); chrome.on('exit', () => non(new Error('Chrome ne démarre pas\n' + t))); });
const ws = new WebSocket(adresse), attente = new Map(); let n = 0, page; await new Promise(ok => ws.onopen = ok);
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { attente.get(m.id)?.(m); attente.delete(m.id); } else if (process.env.BAVARD && m.method === 'Runtime.consoleAPICalled') console.log('  ', m.params.args.map(a => a.value ?? a.description).join(' ')); };
const cdp = (method, params = {}, sessionId = page) => new Promise(ok => { attente.set(++n, m => ok(m.error ? Promise.reject(new Error(m.error.message)) : m.result)); ws.send(JSON.stringify({ id: n, method, params, sessionId: sessionId || undefined })); });
const js = async expression => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
async function decouper(url) { // dans la page
  const i = new Image(); i.src = url; await i.decode(); const L = i.width, H = i.height, t = document.createElement('canvas'); t.width = L; t.height = H; const g = t.getContext('2d'); g.drawImage(i, 0, 0); const D = g.getImageData(0, 0, L, H), d = D.data, lit = (x, y) => [0, 1, 2].map(k => d[(y * L + x) * 4 + k]), a = lit(4, 4), b = lit(L >> 1, 30), ab = b.map((v, k) => v - a[k]), n = ab.reduce((s, v) => s + v * v, 0);
  // tout ce qui va d'une couleur du fond à l'autre, bord adouci du disque compris, en partant des bords
  const fond = p => { const c = [0, 1, 2].map(k => d[p * 4 + k]), u = Math.max(0, Math.min(1, c.reduce((s, v, k) => s + (v - a[k]) * ab[k], 0) / n)); return Math.hypot(...c.map((v, k) => v - a[k] - u * ab[k])) < 17; }, M = new Uint8Array(L * H), F = [0]; M[0] = 1;
  while (F.length) { const p = F.pop(), x = p % L; for (const [q, ok] of [[p - 1, x > 0], [p + 1, x < L - 1], [p - L, p >= L], [p + L, p < L * (H - 1)]]) if (ok && !M[q] && fond(q)) { M[q] = 1; F.push(q); } }
  // les miettes laissées au bord du disque : on ne garde que ce qui touche au héros
  const G = new Uint8Array(L * H), C = [(H >> 1) * L + (L >> 1)]; G[C[0]] = 1; while (C.length) { const p = C.pop(); for (const q of [p - 1, p + 1, p - L, p + L]) if (!M[q] && !G[q]) { G[q] = 1; C.push(q); } } for (let p = 0; p < M.length; p++) if (!G[p]) M[p] = 1;
  let x0 = L, x1 = 0, y0 = H, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) { let s = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) s += M[Math.max(0, Math.min(H - 1, y + v)) * L + Math.max(0, Math.min(L - 1, x + u))]; const p = (y * L + x) * 4, o = M[y * L + x] ? 0 : 1 - s / 9; d[p + 3] = 255 * Math.min(1, o * 1.15); if (o > .5) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  g.putImageData(D, 0, 0); const s = document.createElement('canvas'); s.width = x1 - x0 + 5; s.height = y1 - y0 + 5; s.getContext('2d').drawImage(t, 2 - x0, 2 - y0); return s.toDataURL();
}
let rate = 0;
try {
  for (const d of [DOSSIER, HEROS]) await mkdir(d, { recursive: true });
  for (const { jeu, sortie } of liste) try {
    const { targetId } = await cdp('Target.createTarget', { url: `http://127.0.0.1:${site.address().port}/outils/studio-cubes.html` }, null); page = (await cdp('Target.attachToTarget', { targetId, flatten: true }, null)).sessionId; if (process.env.BAVARD) await cdp('Runtime.enable');
    for (let i = 0; i < 200 && !await js('!!window.photo'); i++) await new Promise(ok => setTimeout(ok, 100));
    const { png, heros, cadre } = await js(`photo(${JSON.stringify(jeu)})`), tmp = join(profil, jeu + '.png'); await writeFile(tmp, Buffer.from(png.split(',')[1], 'base64'));
    { const h = join(profil, jeu + '-heros.png'), f = `${HEROS}/${jeu}.webp`; await writeFile(h, Buffer.from(heros.split(',')[1], 'base64')); for (let q = 84; q > 56; q -= 4) { execFileSync('cwebp', ['-quiet', '-q', String(q), '-m', '6', '-sharp_yuv', h, '-o', f]); if (statSync(f).size < 45 * 1024) break; } console.log(`✓ ${f}  ${(statSync(f).size / 1024).toFixed(0)} Ko`); }
    if (!seul) for (let q = 88; q > 60; q -= 4) { execFileSync('cwebp', ['-quiet', '-q', String(q), '-m', '6', '-sharp_yuv', tmp, '-o', sortie]); if (statSync(sortie).size < 60 * 1024) break; } if (!seul) console.log(`✓ ${sortie}  ${(statSync(sortie).size / 1024).toFixed(0)} Ko  cadre ${cadre.join(' ')}`); await cdp('Target.closeTarget', { targetId }, null);
  } catch (e) { rate++; console.log(`✗ ${jeu} : ${e.message.split('\n').slice(0, 4).join('\n  ')}`); }
  // Un cube dessiné par le moteur Rust n'a pas de pose ici : son héros est découpé dans l'image, en ôtant le fond et le disque jusqu'au liseré
  if (decoupes.length) { const { targetId } = await cdp('Target.createTarget', { url: `http://127.0.0.1:${site.address().port}/outils/studio-cubes.html` }, null); page = (await cdp('Target.attachToTarget', { targetId, flatten: true }, null)).sessionId; await new Promise(ok => setTimeout(ok, 800)); }
  for (const { jeu, sortie } of decoupes) { const u = await js(`(${decouper})('/${sortie}')`), h = join(profil, jeu + '-heros.png'), f = `${HEROS}/${jeu}.webp`; await writeFile(h, Buffer.from(u.split(',')[1], 'base64')); execFileSync('cwebp', ['-quiet', '-q', '84', '-m', '6', '-sharp_yuv', h, '-o', f]); console.log(`✓ ${f}  ${(statSync(f).size / 1024).toFixed(0)} Ko  découpé dans ${sortie}`); }
} finally { chrome.removeAllListeners('exit'); const fini = new Promise(ok => chrome.once('exit', ok)); chrome.kill(); await fini; site.close(); await rm(profil, { recursive: true, force: true, maxRetries: 5 }); }
process.exit(rate ? 1 : 0);
