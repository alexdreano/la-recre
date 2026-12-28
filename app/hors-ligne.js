// La réserve : télécharge tout ce que liste hors-ligne.json, vérifie, puis bascule d'un coup sur la nouvelle version. Seuls les fichiers changés sont repris.
// Chaque fichier est rangé sous « chemin?v=empreinte » ; sw.js lit la liste active pour savoir lequel servir.
const NOM = 'recre-1', ACTIF = 'reserve/actif.json';
export async function creerReserve(racine) {
  const C = await caches.open(NOM), cle = ([f, v]) => /^https/.test(f) ? f : new URL(racine + f + '?v=' + v, location.origin).href, tout = M => [...M.app, ...M.commun, ...Object.values(M.jeux).flat()], lireActif = () => C.match(racine + ACTIF).then(r => r?.json()).catch(() => null);
  let la = new Set((await C.keys()).map(r => r.url)), actif = await lireActif(); const O = { va: false, fini: false, part: 0, prets: new Set(), commence: la.size > 0 };
  function compter(M) {
    const T = tout(M); let a = 0, b = 0; for (const f of T) { b += f[2]; if (la.has(cle(f))) a += f[2]; } const base = M.commun.every(f => la.has(cle(f)));
    O.prets = new Set(base ? Object.keys(M.jeux).filter(k => M.jeux[k].every(f => la.has(cle(f)))) : []); O.part = b ? a / b : 0; O.fini = a === b; return O;
  }
  if (actif) compter(actif);
  async function polices(css) { for (const [, u] of css.matchAll(/url\((https:\/\/fonts\.gstatic\.com[^)]+)\)/g)) if (!la.has(u)) { const r = await fetch(u); if (r.ok) { await C.put(u, r); la.add(u); } } }
  async function prendre(f) {
    const u = cle(f), dehors = /^https/.test(f[0]); for (let essai = 0; ; essai++) try {
      const r = await fetch(u, { cache: dehors ? 'default' : 'no-store' }); if (!r.ok) throw new Error(`${f[0]} : ${r.status}`); const b = await r.blob(); if (!dehors && b.size !== f[2]) throw new Error(`${f[0]} : taille inattendue`); // le site est en train d'être publié : on réessaiera
      if (/fonts\.googleapis/.test(u)) await polices(await b.text()); await C.put(u, new Response(b, { headers: { 'content-type': r.headers.get('content-type') || b.type } })); la.add(u); return;
    } catch (e) { if (e.name === 'QuotaExceededError' || essai === 2 || !navigator.onLine) throw e; await new Promise(r => setTimeout(r, 700 * (essai + 1))); }
  }
  const activer = async M => { await C.put(racine + ACTIF, new Response(JSON.stringify(M), { headers: { 'content-type': 'application/json' } })); actif = M; (await navigator.serviceWorker.ready).active?.postMessage('change'); };
  async function telecharger(dire) {
    O.va = true; try {
      const M = await fetch(racine + 'hors-ligne.json', { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error('liste absente'); return r.json(); }), meme = actif?.version === M.version, premier = !actif || !O.fini; if (meme && compter(M).fini) { O.va = false; dire(O); return null; }
      // l'ancienne version reste entière et jouable tant que la nouvelle ne l'est pas ; la première fois, on range au fur et à mesure
      if (premier) await activer(M); const vus = new Set(), file = tout(M).filter(f => !vus.has(cle(f)) && vus.add(cle(f)) && !la.has(cle(f))); let t = 0; const montrer = () => { if (premier) compter(M); dire(O); }; montrer();
      let faute = null, stop = false; await Promise.all(Array.from({ length: 6 }, async () => { while (file.length && !stop) { try { await prendre(file.shift()); } catch (e) { faute ||= e; stop = e.name === 'QuotaExceededError' || !navigator.onLine; } // un fichier en défaut n'empêche pas les autres d'arriver
        if (performance.now() - t > 200) { t = performance.now(); montrer(); } } })); if (faute) { montrer(); throw faute; }
      if (!premier) await activer(M); const garder = new Set(tout(M).map(cle)); for (const r of await C.keys()) if (/\?v=/.test(r.url) && !garder.has(r.url)) { await C.delete(r); la.delete(r.url); } // l'ancien ne sert plus
      compter(M); O.va = false; dire(O); return premier ? 'premier' : 'maj';
    } finally { O.va = false; }
  }
  return Object.defineProperties({ telecharger }, Object.fromEntries(Object.keys(O).map(k => [k, { get: () => O[k] }])));
}
