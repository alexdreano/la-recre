// Sert l'application et ses jeux depuis l'appareil. Le site lui-même passe toujours par le réseau, pour rester à jour.
// Les fichiers sont rangés par app/hors-ligne.js ; ici, on ne fait que les retrouver.
const NOM = 'recre-1', R = new URL(self.registration.scope).pathname; let table = null;
async function lire() { const r = await (await caches.open(NOM)).match(R + 'reserve/actif.json'); if (!r) return { L: new Map(), jeux: [] }; const M = await r.json(); return { L: new Map([...M.app, ...M.commun, ...Object.values(M.jeux).flat()].filter(f => !/^https/.test(f[0])).map(f => [f[0], f])), jeux: Object.keys(M.jeux) }; }
self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', e => e.waitUntil(self.clients.claim())); self.addEventListener('message', e => { if (e.data === 'change') table = null; });

const chemin = u => u.pathname.slice(R.length).replace(/(^|\/)index\.html$/, '$1');
// venir : un jeu ouvert avant la fin du téléchargement prend lui-même ce qui lui manque, et on le garde
async function garde(p, venir) {
  table ||= lire(); const f = (await table).L.get(p); if (!f) return null; const C = await caches.open(NOM), u = `${R}${p}?v=${f[1]}`, r = await C.match(u); if (r || !venir) return r;
  try { const n = await fetch(u, { cache: 'no-store' }), b = n.ok && await n.blob(); if (!b || b.size !== f[2]) return null; const neuf = new Response(b, { headers: { 'content-type': n.headers.get('content-type') || b.type } }); C.put(u, neuf.clone()).catch(() => {}); return neuf; } catch { return null; }
}
// Un morceau de musique demandé par petits bouts, comme le fait Safari
async function bout(r, plage) { const m = /^bytes=(\d*)-(\d*)$/.exec(plage || ''); if (!m || !(m[1] || m[2])) return r; const b = await r.blob(), a = m[1] ? +m[1] : Math.max(0, b.size - m[2]), z = m[1] && m[2] ? Math.min(+m[2], b.size - 1) : b.size - 1; return new Response(b.slice(a, z + 1), { status: 206, headers: { 'content-type': r.headers.get('content-type'), 'content-range': `bytes ${a}-${z}/${b.size}`, 'content-length': z - a + 1, 'accept-ranges': 'bytes' } }); }
async function deLApp(e, u) { // la page qui demande est-elle l'application ou un jeu ?
  if (e.request.mode === 'navigate') return true; const c = await self.clients.get(e.clientId); if (!c) return false; const [d, j] = chemin(new URL(c.url)).split('/'); if (d === 'app') return true; table ||= lire(); return (await table).jeux.includes(d === 'games' ? j : d); // sans games/ : une application pas encore mise à jour
}
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  // Three.js et les lettres étaient ailleurs : utile aux applications pas encore mises à jour
  if (/^(cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)$/.test(u.hostname)) { e.respondWith(caches.open(NOM).then(c => c.match(q.url)).then(r => r || fetch(q))); return; }
  if (u.origin !== location.origin || !u.pathname.startsWith(R) || u.searchParams.has('v') || u.pathname === R + 'hors-ligne.json' && q.cache === 'no-store') return; const p = chemin(u);
  e.respondWith((async () => {
    const r = await deLApp(e, u) ? await garde(p, true) : null; if (r) return bout(r, q.headers.get('range'));
    if (q.mode === 'navigate' && await garde('games/' + p)) return Response.redirect(R + 'games/' + p + u.search, 302); // ancienne adresse d'un jeu
    try { return await fetch(q); } catch (x) { const s = await garde(p); if (s) return bout(s, q.headers.get('range')); if (q.mode === 'navigate' && await garde('app/')) return Response.redirect(R + 'app/', 302); throw x; }
  })());
});
