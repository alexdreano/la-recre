// Sert le site en local, page 404 comprise et sans rien garder en mémoire : node outils/servir.mjs [port]
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const base = join(dirname(fileURLToPath(import.meta.url)), '..'), port = +process.argv[2] || 8140;
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
http.createServer(async (q, r) => {
  let p; try { p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); } catch { r.writeHead(400).end(); return; }
  const dit = (code, corps, type, o = {}) => { r.writeHead(code, { 'content-type': type, 'cache-control': 'no-cache', ...o }); r.end(q.method === 'HEAD' ? undefined : corps); };
  try {
    if (p.split('/').some(m => m.startsWith('.'))) throw 0; const f = join(base, p); if ((await stat(f)).isDirectory()) { if (!p.endsWith('/')) return r.writeHead(301, { location: p + '/' }).end(); p += 'index.html'; }
    const b = await readFile(join(base, p)), m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || ''); // les morceaux : la musique en a besoin sur iPhone
    if (m && (m[1] || m[2])) { const a = m[1] ? +m[1] : b.length - m[2], z = m[1] && m[2] ? Math.min(+m[2], b.length - 1) : b.length - 1; return dit(206, b.subarray(a, z + 1), T[extname(p)] || 'application/octet-stream', { 'content-range': `bytes ${a}-${z}/${b.length}`, 'accept-ranges': 'bytes' }); }
    dit(200, b, T[extname(p)] || 'application/octet-stream', { 'accept-ranges': 'bytes' });
  } catch { try { dit(404, await readFile(join(base, '404.html')), T['.html']); } catch { r.writeHead(404).end(); } }
}).listen(port, () => console.log(`La Récré : http://localhost:${port}/`));
