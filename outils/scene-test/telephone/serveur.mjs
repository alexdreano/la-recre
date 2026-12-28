// Test sur téléphone : sert Paf actuel et Paf allégé sur le réseau local, et garde les mesures reçues dans resultats.jsonl.
//   PW=<dossier de meshoptimizer> node telephone/serveur.mjs [port]     puis ouvrir l'adresse affichée sur le téléphone, relié au même réseau
import { createServer } from 'node:http'; import { readFileSync, statSync, appendFileSync, writeFileSync } from 'node:fs'; import { networkInterfaces } from 'node:os';
import { join, dirname, extname, normalize, resolve, sep } from 'node:path'; import { fileURLToPath } from 'node:url';
const ICI = dirname(fileURLToPath(import.meta.url)), RACINE = resolve(ICI, '../../..'), MESHOPT = join(resolve(process.env.PW || ICI), 'node_modules/meshoptimizer'), port = +process.argv[2] || 8141;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.m4a': 'audio/mp4', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
createServer((q, r) => { try {
  const u = decodeURIComponent(q.url.split('?')[0]), non = () => r.writeHead(404).end();
  if (q.method === 'POST' && u === '/resultat') { let t = '', trop = false; q.on('data', d => { if ((t += d).length > 12e6) { trop = true; q.destroy(); } }); q.on('end', () => { if (trop) return; try { const { photo, ...m } = JSON.parse(t); if (photo && /^(actuel|leger)$/.test(m.version)) writeFileSync(join(ICI, `photo-${m.version}.jpg`), Buffer.from(photo.split(',')[1], 'base64')); appendFileSync(join(ICI, 'resultats.jsonl'), JSON.stringify(m) + '\n'); console.log(JSON.stringify(m).slice(0, 600)); r.writeHead(204).end(); } catch { r.writeHead(400).end(); } }); return; }
  if (u.split('/').some(p => p.startsWith('.'))) return non();
  const racine = u.startsWith('/meshopt/') ? MESHOPT : RACINE; let f = u === '/' ? join(ICI, 'index.html') : normalize(join(racine, u.startsWith('/meshopt/') ? u.slice(9) : u)); if (f !== racine && !f.startsWith(racine + sep)) return non();
  if (statSync(f).isDirectory()) f = join(f, 'index.html'); let b = readFileSync(f); if (q.url.includes('essai=') && f.endsWith('index.html')) b = String(b).replace('<head>', '<head><script src="/outils/scene-test/telephone/hasard.js"></script>').replace('</body>', '<script type="module" src="/outils/scene-test/telephone/mesure.js"></script></body>');
  r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b);
} catch { r.writeHead(404).end(); } }).listen(port, '0.0.0.0', () => { for (const l of Object.values(networkInterfaces()).flat()) if (l.family === 'IPv4' && !l.internal) console.log(`http://${l.address}:${port}/`); });
