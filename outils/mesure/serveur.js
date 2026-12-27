// Mesure anonyme des parties de La Récré. Ni cookie, ni adresse IP, ni identifiant : seulement ce qui est listé dans schema.sql.
import PAGE from './page.html';

const SITE = 'https://alexdreano.github.io', TYPES = ['debut', 'fin', 'quitte', 'erreur'];
const nombre = (v, min, max) => typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : null;
const json = (o, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store' } });

// comparaison à durée constante, pour que la clé ne se devine pas au chronomètre
async function cleBonne(req, env) {
  const recu = (req.headers.get('authorization') || '').replace(/^Bearer /, ''); if (!env.CLE || !recu) return false;
  const h = s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)), [a, b] = (await Promise.all([h(recu), h(env.CLE)])).map(x => new Uint8Array(x));
  let ecart = 0; for (let i = 0; i < a.length; i++) ecart |= a[i] ^ b[i]; return ecart === 0;
}

async function recevoir(req, env) {
  if (req.headers.get('origin') !== SITE) return new Response(null, { status: 403 });
  const texte = await req.text(); if (texte.length > 600) return new Response(null, { status: 413 });
  let e; try { e = JSON.parse(texte); } catch { return new Response(null, { status: 400 }); }
  if (!e || !/^[a-z0-9-]{1,24}$/.test(e.jeu) || !TYPES.includes(e.type)) return new Response(null, { status: 400 });
  const choix = typeof e.choix === 'string' && /^[\p{L}\p{N} ,.'’-]{0,40}$/u.test(e.choix) ? e.choix : '';
  await env.DB.prepare('INSERT INTO parties (quand, jeu, type, choix, score, duree, gagne, pays, tactile, debout) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .bind(Math.floor(Date.now() / 1000), e.jeu, e.type, choix, nombre(e.score, -1e9, 1e9), nombre(e.duree, 0, 7200), typeof e.gagne === 'boolean' ? +e.gagne : null, req.cf?.country || '', +!!e.tactile, +!!e.debout).run();
  return new Response(null, { status: 204, headers: { 'access-control-allow-origin': SITE } });
}

async function donnees(url, env) {
  const jours = Math.min(3650, Math.max(1, +url.searchParams.get('jours') || 30)), dec = Math.round(Math.min(840, Math.max(-840, +url.searchParams.get('decalage') || 0))) * 60;
  const local = Math.floor(Date.now() / 1000) + dec, depuis = local - local % 86400 - (jours - 1) * 86400 - dec; // minuit, heure du lecteur
  const q = (sql, ...plus) => env.DB.prepare(sql).bind(depuis, ...plus), finies = "SUM(type IN ('fin','quitte'))";
  const [jeux, parJour, parHeure, choix, pays, appareils] = (await env.DB.batch([
    q(`SELECT jeu, SUM(type='debut') parties, SUM(type='fin') fins, SUM(type='quitte') quittees, SUM(type='erreur') erreurs, COALESCE(SUM(duree),0) duree, ${finies} closes,
       MAX(CASE WHEN type='fin' THEN score END) haut, MIN(CASE WHEN type='fin' THEN score END) bas, AVG(CASE WHEN type='fin' THEN score END) moyen, SUM(gagne=1 AND type='fin') gagnees
       FROM parties WHERE quand >= ? GROUP BY jeu ORDER BY parties DESC`),
    q("SELECT CAST((quand + ?2) / 86400 AS INTEGER) jour, COUNT(*) n FROM parties WHERE quand >= ?1 AND type='debut' GROUP BY jour ORDER BY jour", dec),
    q("SELECT CAST((quand + ?2) % 86400 / 3600 AS INTEGER) heure, COUNT(*) n FROM parties WHERE quand >= ?1 AND type='debut' GROUP BY heure", dec),
    q("SELECT jeu, choix, COUNT(*) n FROM parties WHERE quand >= ? AND type='debut' AND choix <> '' GROUP BY jeu, choix ORDER BY n DESC LIMIT 200"),
    q("SELECT pays, COUNT(*) n FROM parties WHERE quand >= ? AND type='debut' GROUP BY pays ORDER BY n DESC LIMIT 20"),
    q("SELECT tactile, debout, COUNT(*) n FROM parties WHERE quand >= ? AND type='debut' GROUP BY tactile, debout ORDER BY n DESC")
  ])).map(r => r.results);
  return { jours, premier: Math.floor((depuis + dec) / 86400), jeux, parJour, parHeure, choix, pays, appareils };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    try {
      if (req.method === 'POST' && url.pathname === '/partie') return await recevoir(req, env);
      if (req.method === 'GET' && url.pathname === '/donnees') return await cleBonne(req, env) ? json(await donnees(url, env)) : json({ erreur: 'cle' }, 401);
      if (req.method === 'GET' && url.pathname === '/') return new Response(PAGE, { headers: { 'content-type': 'text/html;charset=utf-8', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" } });
    } catch (e) { console.error(e); return json({ erreur: 'serveur' }, 500); }
    return new Response(null, { status: 404 });
  }
};
