// Sur le site : garder dans l'appareil les jeux ouverts (sw.js), et préparer le moteur commun à presque tous dès que l'accueil est tranquille. L'application embarquée a déjà tout.
import { natif } from './liste.js';
import { moteur } from './tris.js';
import { idDe, joues } from './carnet.js';
// ce que demandent au moins trente jeux ; contrôlé par outils/verifier.mjs
export const MOTEUR = ['rendu/theatre/moteur_bg.wasm', 'rendu/theatre/moteur.js', 'three-0.170.0/build/three.module.min.js', 'rendu/theatre/feuilles.bin', 'rendu/theatre.js', 'rendu/glsl.js', 'rendu/moteur.js', 'rendu/devancer.js', 'rendu/peintre.js', 'rendu/branche.js', 'rendu/three.js', 'rendu/version.js', 'rendu/choix.js', 'rendu/attente.js', 'rendu/doigt.js', 'rendu/manette.js', 'rendu/finesse.js'].map(f => 'commun/' + f);
// en développement, on garderait de vieux fichiers : seulement avec ?reserve
const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && !new URLSearchParams(location.search).has('reserve');
export async function preparer(racine) {
  if (natif || local) return; const calme = () => new Promise(r => (window.requestIdleCallback || (f => setTimeout(f, 300)))(r, { timeout: 4000 }));
  if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true })); await new Promise(r => setTimeout(r, 1200)); await calme();
  try { if (navigator.serviceWorker) { await navigator.serviceWorker.register(racine + 'sw.js', { scope: racine }); (await navigator.serviceWorker.ready).active?.postMessage('site'); if (!navigator.serviceWorker.controller) await Promise.race([new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })), new Promise(r => setTimeout(r, 2000))]); } } catch { /* navigation privée : le cache du navigateur suffira */ }
  const c = navigator.connection; if (!navigator.gpu || moteur() === 'js' || c?.saveData || /2g|3g/.test(c?.effectiveType || '')) return;
  try { for (const f of MOTEUR) { await calme(); await fetch(racine + f, { priority: 'low' }).then(r => r.arrayBuffer()); } } catch { /* le jeu prendra ce qui manque */ }
}

/* ── Les programmes graphiques des jeux ──
   À la toute première ouverture d'un jeu, un iPhone met un tiers de seconde à traduire chacun de ses programmes, même le plus petit, et un jeu en a de cinquante à cent. On s'y met pendant que la personne choisit : le système garde les traductions, et le jeu s'ouvre comme les fois suivantes. Seulement dans Safari et l'application iPhone ; ailleurs, la traduction ne prend presque rien.
   Une fois par version du jeu : commun/rendu/marques.json, écrit par outils/programmes.mjs. */
const lente = typeof globalThis.webkitConvertPointFromNodeToPage === 'function';
export async function preparerJeux(P, racine) {
  if (!lente || !navigator.gpu || moteur() === 'js' || !natif && navigator.connection?.saveData) return; const jeu = u => /games\/([\w-]+)\//.exec(u || '')?.[1], J = joues(), garde = j => 'recre:programmes:' + j; let presse = null;
  addEventListener('pointerdown', e => { presse = jeu(e.target.closest?.('a[href]')?.getAttribute('href')) || presse; }, { passive: true, capture: true });
  await new Promise(r => setTimeout(r, 2500)); // la page d'abord
  const M = await fetch(racine + 'commun/rendu/marques.json').then(r => r.json()).catch(() => ({})), { preparerJeu } = await import('../commun/rendu/devancer.js');
  let F = [...P].sort((a, b) => J.has(idDe(b)) - J.has(idDe(a))).map(p => jeu(p.lien)).filter(j => M[j] && lire(garde(j)) !== M[j]); if (!natif) F = F.slice(0, 8); // les jeux déjà joués d'abord ; sur le site, huit au plus : ce sont aussi des téléchargements
  while (F.length) {
    if (document.hidden) { await new Promise(r => document.addEventListener('visibilitychange', r, { once: true })); continue; }
    const i = F.indexOf(presse); if (i > 0) F.unshift(...F.splice(i, 1)); const j = F[0]; presse = null; // celui qu'on vient de toucher passe devant
    try { if (await preparerJeu(`${racine}games/${j}/programmes.json`, () => !document.hidden && !(presse && presse !== j && F.includes(presse)))) { F.shift(); ecrire(garde(j), M[j]); } } catch { F.shift(); }
    await new Promise(r => setTimeout(r, 150));
  }
}
const lire = k => { try { return localStorage.getItem(k); } catch { return null; } }, ecrire = (k, v) => { try { localStorage.setItem(k, v); } catch { /* navigation privée */ } };
