// Sert l'application et ses jeux depuis l'appareil. Les pages du site passent toujours par le réseau, pour rester à jour.
// Dans l'application, app/hors-ligne.js range tout d'avance (liste : reserve/actif.json). Sur le site, on garde seulement ce que les jeux ouverts ont demandé (liste : reserve/site.json, relue toutes les dix minutes au plus) : rouvrir un jeu ne reprend que ses fichiers changés.
const NOM = 'recre-1', R = new URL(self.registration.scope).pathname; let table = null;
const SITE = R + 'reserve/site.json', AGE = 6e5, PATIENCE = 2500; let enCours = null; const enRoute = new Map();
async function lire() { const C = await caches.open(NOM), a = await C.match(R + 'reserve/actif.json'), r = a || await C.match(SITE); if (!r) return { L: new Map(), jeux: [] }; const M = await r.json(); return { app: !!a, L: new Map([...M.app, ...M.commun, ...Object.values(M.jeux).flat()].filter(f => !/^https/.test(f[0])).map(f => [f[0], f])), jeux: Object.keys(M.jeux) }; }
self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', e => e.waitUntil(self.clients.claim())); self.addEventListener('message', e => { if (e.data === 'change') table = null; if (e.data === 'site') e.waitUntil(suivre()); });
// La liste du site : reprise si elle a plus de dix minutes. Une nouvelle version remplace l'ancienne et jette ce qui ne sert plus. L'application a la sienne, on n'y touche pas
function suivre() {
  return enCours ||= (async () => { table ||= lire(); if ((await table).app) return; const C = await caches.open(NOM), a = await C.match(SITE); if (a && Date.now() - a.headers.get('x-vue') < AGE) return; const n = await fetch(R + 'hors-ligne.json', { cache: 'no-cache' }); if (!n.ok) return; const t = await n.text(), avant = a && await a.text();
    await C.put(SITE, new Response(t, { headers: { 'content-type': 'application/json', 'x-vue': Date.now() } })); if (avant === t) return; table = null; if (await C.match(R + 'reserve/actif.json')) return; table = lire(); const { L } = await table, bons = new Set([...L.values()].map(f => new URL(`${R}${f[0]}?v=${f[1]}`, location.origin).href)); for (const r of await C.keys()) if (/\?v=/.test(r.url) && !bons.has(r.url)) await C.delete(r);
  })().catch(() => { }).finally(() => { enCours = null; });
}

const chemin = u => u.pathname.slice(R.length).replace(/(^|\/)index\.html$/, '$1');
// venir : un jeu ouvert avant la fin du téléchargement prend lui-même ce qui lui manque, et on le garde
async function garde(p, venir) {
  table ||= lire(); if (enCours && !(await table).L.size) await enCours; table ||= lire(); const f = (await table).L.get(p); if (!f) return null; const C = await caches.open(NOM), u = `${R}${p}?v=${f[1]}`, r = await C.match(u); if (r || !venir) return r;
  // demandé deux fois à la fois (l'accueil prépare, le jeu s'ouvre) : un seul téléchargement
  let v = enRoute.get(u); if (!v) { v = (async () => { try { const n = await fetch(u, { cache: 'no-store' }), b = n.ok && await n.blob(); if (!b || b.size !== f[2]) return null; const type = n.headers.get('content-type') || b.type, faire = () => new Response(b, { headers: { 'content-type': type } }); C.put(u, faire()).catch(() => {}).finally(() => enRoute.delete(u)); /* pas avant : un gros fichier serait redemandé pendant qu'il s'écrit */ return faire; } catch { return null; } })(); enRoute.set(u, v); v.then(x => { if (!x) enRoute.delete(u); }); }
  return (await v)?.() || null;
}
// Un morceau de musique demandé par petits bouts, comme le fait Safari
async function bout(r, plage) { const m = /^bytes=(\d*)-(\d*)$/.exec(plage || ''); if (!m || !(m[1] || m[2])) return r; const b = await r.blob(), a = m[1] ? +m[1] : Math.max(0, b.size - m[2]), z = m[1] && m[2] ? Math.min(+m[2], b.size - 1) : b.size - 1; return new Response(b.slice(a, z + 1), { status: 206, headers: { 'content-type': r.headers.get('content-type'), 'content-range': `bytes ${a}-${z}/${b.size}`, 'content-length': z - a + 1, 'accept-ranges': 'bytes' } }); }
async function deLApp(e, u) { // la page qui demande est-elle l'application ou un jeu ?
  if (e.request.mode === 'navigate' || /^(games|commun)\//.test(chemin(u))) return true; /* le site prépare un jeu : même réserve que le jeu lui-même */ const c = await self.clients.get(e.clientId); if (!c) return false; const [d, j] = chemin(new URL(c.url)).split('/'); if (d === 'app') return true; table ||= lire(); return (await table).jeux.includes(d === 'games' ? j : d); // sans games/ : une application pas encore mise à jour
}
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  // Three.js et les lettres étaient ailleurs : utile aux applications pas encore mises à jour
  if (/^(cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)$/.test(u.hostname)) { e.respondWith(caches.open(NOM).then(c => c.match(q.url)).then(r => r || fetch(q))); return; }
  if (u.origin !== location.origin || !u.pathname.startsWith(R) || u.searchParams.has('v') || u.pathname === R + 'hors-ligne.json' && q.cache === 'no-store') return; const p = chemin(u);
  e.respondWith((async () => {
    if (q.mode === 'navigate' && /^(games|app)\//.test(p)) await Promise.race([suivre(), new Promise(r => setTimeout(r, PATIENCE))]); // jamais une vieille version d'un jeu, sauf sans réseau
    const r = await deLApp(e, u).then(o => o ? garde(p, true) : null).catch(() => null); /* réserve illisible (navigation privée) : le réseau */ if (r) return bout(r, q.headers.get('range'));
    if (q.mode === 'navigate' && await garde('games/' + p).catch(() => null)) return Response.redirect(R + 'games/' + p + u.search, 302); // ancienne adresse d'un jeu
    try { return await fetch(q); } catch (x) { const s = await garde(p).catch(() => null); if (s) return bout(s, q.headers.get('range')); if (q.mode === 'navigate' && await garde('app/')) return Response.redirect(R + 'app/', 302); throw x; }
  })());
});
