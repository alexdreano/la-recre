// Sur le site : garder dans l'appareil les jeux ouverts (sw.js), et préparer le moteur commun à presque tous dès que l'accueil est tranquille. L'application embarquée a déjà tout.
import { natif } from './liste.js';
import { moteur } from './tris.js';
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
