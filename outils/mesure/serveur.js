// Mesure anonyme et publique de La Récré. Ni cookie, ni adresse IP, ni identifiant : seulement ce qui est listé dans schema.sql.
// POST /partie reçoit un événement ; GET /accueil et GET /stats?jours=30 rendent les chiffres, ouverts à tous.
const PUBLIE = 'https://alexdreano.github.io', PAGE = PUBLIE + '/la-recre/chiffres/', TYPES = ['ouvert', 'pret', 'debut', 'fin', 'quitte', 'erreur'];
const RAME = 28; // images par seconde ; 30 est la limite d'un téléphone en économie d'énergie
const FRAIS = 60; // secondes entre deux mises à jour du résumé
const TRANCHES = [10, 30, 60, 120, 300]; // durées de partie, en secondes
const nombre = (v, min, max) => typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : null;

/* ── Réception ── */
// Seules des familles sont gardées, jamais le navigateur exact ni l'adresse d'où l'on vient.
const systeme = (ua, tactile) => /iPhone|iPod/.test(ua) ? 'iPhone' : /iPad/.test(ua) || /Macintosh/.test(ua) && tactile ? 'iPad' : /Android/.test(ua) ? 'Android' : /CrOS/.test(ua) ? 'Chromebook' : /Windows/.test(ua) ? 'Windows' : /Macintosh/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Autre';
const navigateur = ua => /Edg/.test(ua) ? 'Edge' : /OPR|Opera/.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Autre';
const SOURCES = [['Moteur de recherche', /(^|\.)(google|bing|duckduckgo|qwant|ecosia|yahoo|brave|lilo)\./], ['Réseau social', /(^|\.)(facebook|instagram|threads|tiktok|twitter|x|t|linkedin|lnkd|reddit|pinterest|youtube|bsky|snapchat)\.(com|co|net|in|app)$/], ['Messagerie', /(^|\.)(whatsapp|telegram|discord|messenger|slack|mail|outlook|teams)\./], ['GitHub', /(^|\.)github\.(com|io)$/], ['Assistant IA', /(^|\.)(claude|chatgpt|openai|perplexity|gemini)\./]];
const source = h => typeof h !== 'string' || !h ? 'Lien direct' : (SOURCES.find(([, r]) => r.test(h.slice(0, 100))) || ['Autre site'])[0];

async function recevoir(req, env) {
  const site = env.SITE || PUBLIE; // SITE : donné par outils/cloudflare/serveur.js, quand le site et la mesure sont à la même adresse
  if (req.headers.get('origin') !== site) return new Response(null, { status: 403 });
  const texte = await req.text(), ua = req.headers.get('user-agent') || ''; if (texte.length > 600) return new Response(null, { status: 413 });
  if (/bot|crawl|spider|headless|preview/i.test(ua)) return new Response(null, { status: 204 });
  // l'adresse ne sert qu'à freiner les envois en rafale, en mémoire ; elle n'est jamais enregistrée
  if (env.FREIN && !(await env.FREIN.limit({ key: req.headers.get('cf-connecting-ip') || '' })).success) return new Response(null, { status: 429 });
  let e; try { e = JSON.parse(texte); } catch { return new Response(null, { status: 400 }); }
  if (!e || !/^[a-z0-9-]{1,24}$/.test(e.jeu) || !TYPES.includes(e.type)) return new Response(null, { status: 400 });
  const choix = typeof e.choix === 'string' && /^[\p{L}\p{N} ,.'’-]{0,40}$/u.test(e.choix) ? e.choix : '', entree = e.type === 'ouvert' && e.entree === true;
  await env.DB.prepare('INSERT INTO parties (quand, jeu, type, choix, score, duree, gagne, pays, tactile, debout, rang, attente, ips, entree, source, systeme, navigateur) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(Math.floor(Date.now() / 1000), e.jeu, e.type, choix, nombre(e.score, -1e7, 1e7), nombre(e.duree, 0, 7200), typeof e.gagne === 'boolean' ? +e.gagne : null, req.cf?.country || '', +!!e.tactile, +!!e.debout, nombre(e.rang, 1, 1000), nombre(e.attente, 0, 120), nombre(e.ips, 1, 60),
      +entree, entree ? source(e.source) : null, entree ? systeme(ua, e.tactile) : null, entree ? navigateur(ua) : null).run();
  return new Response(null, { status: 204, headers: { 'access-control-allow-origin': site } });
}

/* ── Résumé : chaque ligne n'est lue qu'une fois, puis ajoutée au résumé de son jour (heure de Paris) ── */
const HORLOGE = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
const paris = s => { const p = Object.fromEntries(HORLOGE.formatToParts(s * 1000).map(x => [x.type, x.value])); return [`${p.year}-${p.month}-${p.day}`, +p.hour]; };
const avant = (jour, n) => new Date(Date.parse(jour) - n * 864e5).toISOString().slice(0, 10);
const plus = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };

export function ajouter(J, r, heure) {
  if (r.type === 'ouvert') { plus(J.pages ||= {}, r.jeu); if (r.entree) { plus(J, 'visites'); for (const [k, v] of [['pays', r.pays || 'XX'], ['sources', r.source], ['systemes', r.systeme], ['navigateurs', r.navigateur], ['ecrans', r.tactile ? r.debout ? 'debout' : 'couche' : 'ordinateur']]) if (v) plus(J[k] ||= {}, v); } }
  const G = (J.jeux ||= {})[r.jeu] ||= {}, A = (J.appareils ||= {})[r.tactile ? 'tactile' : 'ordinateur'] ||= {};
  if (r.type === 'ouvert') plus(G, 'ouvertures'); else if (r.type === 'erreur') plus(G, 'erreurs');
  else if (r.type === 'pret') { plus(G, 'pretes'); if (r.attente != null) for (const o of [G, A]) { plus(o, 'attente', r.attente); plus(o, 'attentes'); } }
  else if (r.type === 'debut') { plus(G, 'parties'); plus(A, 'parties'); if (r.rang) plus(G, 'suivies'); if (r.rang === 1) plus(G, 'premieres'); if (r.rang === 2) plus(G, 'rejouees'); (G.heures ||= Array(24).fill(0))[heure]++; }
  else {
    const fin = r.type === 'fin'; plus(G, fin ? 'fins' : 'abandons'); plus(G, 'duree', r.duree || 0); const i = TRANCHES.findIndex(t => (r.duree || 0) < t); (G[fin ? 'tFins' : 'tAbandons'] ||= Array(6).fill(0))[i < 0 ? 5 : i]++;
    if (r.ips) for (const o of [G, A]) { plus(o, 'ips', r.ips); plus(o, 'mesurees'); if (r.ips < RAME) plus(o, 'rament'); }
    if (fin && r.score != null) { plus(G, 'score', r.score); plus(G, 'scores'); G.haut = Math.max(G.haut ?? r.score, r.score); G.bas = Math.min(G.bas ?? r.score, r.score); }
    if (fin && r.gagne != null) { plus(G, 'jugees'); if (r.gagne) plus(G, 'gagnees'); }
  }
  if (r.choix) { const c = (G.choix ||= {})[r.choix] ||= {}; if (r.type === 'debut') plus(c, 'parties'); else if (r.type === 'fin' || r.type === 'quitte') { plus(c, r.type === 'fin' ? 'fins' : 'abandons'); plus(c, 'duree', r.duree || 0); if (r.type === 'fin' && r.score != null) { plus(c, 'score', r.score); plus(c, 'scores'); } } }
}

async function tenir(env) {
  const lu = await env.DB.prepare("SELECT json FROM resume WHERE cle = 'etat'").first(), etat = lu ? JSON.parse(lu.json) : { dernier: 0, visites: 0, jeux: {} }, t = Math.floor(Date.now() / 1000);
  if (etat.maj > t - FRAIS && !etat.suite) return etat;
  const auj = paris(t)[0], LOT = 1000, [L, R] = (await env.DB.batch([
    env.DB.prepare('SELECT rowid id, * FROM parties WHERE rowid > ? ORDER BY rowid LIMIT ' + LOT).bind(etat.dernier),
    env.DB.prepare("SELECT cle, json FROM resume WHERE cle >= ? AND cle <> 'etat'").bind(avant(auj, 6))
  ])).map(x => x.results), jours = Object.fromEntries(R.map(r => [r.cle, JSON.parse(r.json)])), changes = new Set();
  for (const r of L) {
    const [j, h] = paris(r.quand); if (!jours[j]) { const x = j < avant(auj, 6) && await env.DB.prepare('SELECT json FROM resume WHERE cle = ?').bind(j).first(); jours[j] = x ? JSON.parse(x.json) : {}; }
    ajouter(jours[j], r, h); changes.add(j); etat.debut = etat.debut && etat.debut < j ? etat.debut : j; if (r.entree) etat.visites++;
    if (r.type !== 'ouvert' && r.type !== 'pret' && r.type !== 'erreur') { const g = etat.jeux[r.jeu] ||= { parties: 0, duree: 0 }; if (r.type === 'debut') g.parties++; g.duree += r.duree || 0; }
    etat.dernier = r.id;
  }
  // sur sept jours : ce qui fait le « jeu du moment » et les tris de l'accueil
  etat.semaine = {}; for (const [j, J] of Object.entries(jours)) if (j >= avant(auj, 6)) for (const [k, g] of Object.entries(J.jeux || {})) { const s = etat.semaine[k] ||= {}; for (const c of ['parties', 'suivies', 'premieres']) if (g[c]) plus(s, c, g[c]); }
  etat.maj = t; etat.suite = L.length === LOT;
  // écrit seulement si personne n'a mis à jour entre-temps : une ligne n'est jamais comptée deux fois
  const poser = (cle, o) => env.DB.prepare("INSERT INTO resume (cle, json) SELECT ?1, ?2 WHERE (SELECT json FROM resume WHERE cle = 'etat') IS ?3 ON CONFLICT (cle) DO UPDATE SET json = excluded.json").bind(cle, JSON.stringify(o), lu?.json ?? null);
  await env.DB.batch([...[...changes].map(j => poser(j, jours[j])), poser('etat', etat)]);
  return etat;
}

const ouvert = (corps, sec = 30) => new Response(corps, { headers: { 'content-type': 'application/json;charset=utf-8', 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=' + sec } });
async function stats(url, env) {
  const { maj, debut, visites } = await tenir(env), n = Math.min(3660, Math.max(1, Math.floor(+url.searchParams.get('jours')) || 30)), auj = paris(Date.now() / 1000)[0];
  const { results } = await env.DB.prepare("SELECT cle, json FROM resume WHERE cle >= ? AND cle <> 'etat' ORDER BY cle").bind(avant(auj, n - 1)).all();
  return ouvert(`{"maj":${maj},"debut":${JSON.stringify(debut || auj)},"aujourdhui":"${auj}","visites":${visites},"jours":{${results.map(r => `"${r.cle}":${r.json}`).join(',')}}}`);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    try {
      if (req.method === 'POST' && url.pathname === '/partie') return await recevoir(req, env);
      if (req.method === 'GET' && url.pathname === '/accueil') { const { maj, visites, jeux, semaine } = await tenir(env); return ouvert(JSON.stringify({ maj, visites, jeux, semaine })); }
      if (req.method === 'GET' && url.pathname === '/stats') return await stats(url, env);
      if (req.method === 'GET' && url.pathname === '/') return Response.redirect(PAGE, 302);
    } catch (e) { console.error(e); return new Response('{"erreur":"serveur"}', { status: 500, headers: { 'access-control-allow-origin': '*' } }); }
    return new Response(null, { status: 404 });
  }
};
