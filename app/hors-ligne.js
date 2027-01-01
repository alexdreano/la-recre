// La réserve : télécharge tout ce que liste hors-ligne.json, vérifie, puis bascule d'un coup sur la nouvelle version. Seuls les fichiers changés sont repris.
// Ordre : l'application, le jeu dont la fiche est ouverte, ceux déjà joués ou aimés, puis les autres, la musique (sept dixièmes du poids) en dernier. sw.js range lui-même ce qu'un jeu demande avant son tour.
// Chaque fichier est rangé sous « chemin?v=empreinte » ; sw.js lit la liste active pour savoir lequel servir.
import { tactile } from '../commun/rendu/doigt.js';
// chaque jeu en Rust existe en deux tailles (téléphone ou ordinateur) et en deux dessins (WebGPU, ou WebGL 2 là où il manque) : on ne garde que ce que cet appareil ouvrira. La version le dit, pour refaire le tri si l'appareil change
const dessinateur = async () => { try { return await navigator.gpu?.requestAdapter() ? 'g' : 'l'; } catch { return 'l'; } };
export const trierPour = (M, doigt, dessin) => { const non = doigt ? /\/rust\/([\w-]+-)?complet\.bin$/ : /\/rust\/([\w-]+-)?leger\.bin$/, moteur = dessin === 'g' ? /\/rust\/secours(_bg\.wasm|\.js)$/ : /\/rust\/moteur(_bg\.wasm|\.js)$/; return { ...M, version: M.version + (doigt ? 't' : 'o') + dessin, jeux: Object.fromEntries(Object.entries(M.jeux).map(([k, L]) => { const N = new Set(L.map(f => f[0])); return [k, L.filter(([f]) => !(non.test(f) && N.has(doigt ? f.replace(/complet\.bin$/, 'leger.bin') : f.replace(/leger\.bin$/, 'complet.bin'))) && !(moteur.test(f) && N.has(dessin === 'g' ? f.replace('secours', 'moteur') : f.replace('moteur', 'secours'))))]; })) }; };
const NOM = 'recre-1', ACTIF = 'reserve/actif.json', COMPLET = 'recre:complet';
const note = v => { try { v === undefined ? localStorage.removeItem(COMPLET) : localStorage.setItem(COMPLET, v); } catch { /* stockage indisponible */ } }, notee = () => { try { return localStorage.getItem(COMPLET); } catch { return null; } };
// aimes() : les jeux à prendre d'abord
export async function creerReserve(racine, aimes = () => []) {
  const C = await caches.open(NOM), cle = ([f, v]) => /^https/.test(f) ? f : new URL(racine + f + '?v=' + v, location.origin).href, tout = M => [...M.app, ...M.commun, ...Object.values(M.jeux).flat()], lireActif = () => C.match(racine + ACTIF).then(r => r?.json()).catch(() => null);
  let la = null, actif = await lireActif(), devant = '', trier = null, coupe = null; const lister = async () => { la ||= new Set((await C.keys()).map(r => r.url)); }, O = { va: false, fini: false, part: 0, prets: new Set(), commence: !!actif };
  function compter(M) {
    const T = tout(M); let a = 0, b = 0; for (const f of T) { b += f[2]; if (la.has(cle(f))) a += f[2]; } const base = M.commun.every(f => la.has(cle(f)));
    O.prets = new Set(base ? Object.keys(M.jeux).filter(k => M.jeux[k].every(f => la.has(cle(f)))) : []); O.part = b ? a / b : 0; O.fini = a === b; return O;
  }
  // tout est là depuis la dernière fois : inutile de relire un millier de noms à chaque ouverture
  if (actif && notee() === actif.version) { O.fini = true; O.part = 1; O.prets = new Set(Object.keys(actif.jeux)); } else if (actif) { await lister(); compter(actif); }
  async function prendre(f) {
    const u = cle(f), dehors = /^https/.test(f[0]); for (let essai = 0; ; essai++) try {
      const r = await fetch(u, { cache: dehors ? 'default' : 'no-store', priority: 'low', signal: coupe.signal }); if (!r.ok) throw new Error(`${f[0]} : ${r.status}`); const b = await r.blob(); if (!dehors && b.size !== f[2]) throw new Error(`${f[0]} : taille inattendue`); // le site est en train d'être publié : on réessaiera
      await C.put(u, new Response(b, { headers: { 'content-type': r.headers.get('content-type') || b.type } })); la.add(u); return;
    } catch (e) { if (e.name === 'QuotaExceededError' || coupe.signal.aborted || essai === 2 || !navigator.onLine) throw e; await new Promise(r => setTimeout(r, 700 * (essai + 1))); }
  }
  const activer = async M => { await C.put(racine + ACTIF, new Response(JSON.stringify(M), { headers: { 'content-type': 'application/json' } })); actif = M; (await navigator.serviceWorker.ready).active?.postMessage('change'); };
  async function telecharger(dire) {
    O.va = true; coupe = new AbortController(); try {
      const M = await fetch(racine + 'hors-ligne.json', { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error('liste absente'); return r.json(); }).then(async M => trierPour(M, tactile, await dessinateur())), meme = actif?.version === M.version, premier = !actif || !O.fini; if (meme && O.fini) { O.va = false; dire(O); return null; } await lister(); if (meme && compter(M).fini) { note(M.version); O.va = false; dire(O); return null; }
      // l'ancienne version reste entière et jouable tant que la nouvelle ne l'est pas ; la première fois, on range au fur et à mesure
      if (premier) await activer(M); const vus = new Set(), file = [], ranger = (L, jeu) => { for (const f of L) if (!vus.has(cle(f)) && vus.add(cle(f)) && !la.has(cle(f))) file.push({ f, jeu }); }; ranger(M.app, ''); ranger(M.commun, ''); for (const k in M.jeux) ranger(M.jeux[k], k);
      trier = () => { const A = new Set(aimes()), rang = ({ f, jeu }) => !jeu ? 0 : jeu === devant ? 1 : A.has(jeu) ? 2 : /\.m4a$/.test(f[0]) ? 4 : 3; file.sort((a, b) => rang(a) - rang(b)); }; trier(); let t = 0; const montrer = () => { if (premier) compter(M); dire(O); }; montrer();
      let faute = null, stop = false; await Promise.all(Array.from({ length: 4 }, async () => { while (file.length && !stop) { try { await prendre(file.shift().f); } catch (e) { faute ||= e; stop = e.name === 'QuotaExceededError' || coupe.signal.aborted || !navigator.onLine; } // un fichier en défaut n'empêche pas les autres d'arriver
        if (performance.now() - t > 200) { t = performance.now(); montrer(); } } })); if (faute) { montrer(); throw faute; }
      if (!premier) await activer(M); const garder = new Set(tout(M).map(cle)); for (const r of await C.keys()) if (/\?v=|^https:\/\/(cdn\.jsdelivr\.net|fonts\.g)/.test(r.url) && !garder.has(r.url)) { await C.delete(r); la.delete(r.url); } // l'ancien ne sert plus
      compter(M); if (O.fini) note(M.version); O.va = false; dire(O); return premier ? 'premier' : 'maj';
    } finally { O.va = false; trier = null; }
  }
  return Object.defineProperties({ telecharger, dabord(jeu) { devant = jeu; trier?.(); }, arreter() { coupe?.abort(); } }, Object.fromEntries(Object.keys(O).map(k => [k, { get: () => O[k] }])));
}
