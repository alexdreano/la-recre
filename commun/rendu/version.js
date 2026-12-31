// Un jeu dessiné au choix par Three.js ou par le moteur Rust (voir choix.js) : ici, on branche le moteur, et on dit, hors de la partie, lequel tourne vraiment. Vient de games/paf/version.js.
import { voulu } from './choix.js';
import { tactile as doigt } from './doigt.js';
import { etape } from './attente.js';
const H = document.documentElement;
export async function choisirMoteur({ betes = {}, jeu, poussieres, lointains, tetes } = {}) {
  etape(.125); if (voulu('rust') !== 'rust') return false; const racine = document.querySelector('#scene') || document.body, tactile = doigt || matchMedia('(pointer: coarse)').matches; if (tetes) betes = { ...betes, ...Object.fromEntries(tetes.map(t => ['tete-' + t, 'tete-' + t])) }; let minuteur;
  try { if (!navigator.gpu) throw new Error('pas de WebGPU'); const { brancher } = await import('./theatre.js'), trop = new Promise((_, non) => { minuteur = setTimeout(non, 60000, new Error('trop long')); }); await Promise.race([brancher(racine, { betes, tactile, jeu }), trop]); await (await import('./devancer.js')).devances(); if (poussieres) { const [{ peintre }, { creerPoussieres }] = await Promise.all([import('./branche.js'), import('./poussieres.js')]); peintre.rust.grains = creerPoussieres(poussieres); } if (lointains) (await import('./branche.js')).peintre.rust.lointains = lointains; /* pour un jeu sans image finale à lui : { net, vite, fond, flou }, les distances où le flou commence, s'installe et finit ; avec le flou viennent les rayons du soleil */ H.dataset.moteur = 'rust'; }
  catch (x) { H.dataset.panne = String(x?.message || x).slice(0, 600); console.warn('Moteur Rust indisponible, jeu dessiné par Three.js.', x); } finally { clearTimeout(minuteur); }
  annoncer(); return H.dataset.moteur === 'rust';
}
const raison = p => /WebGPU|gpu absent/.test(p) ? 'Rust demande un navigateur plus récent' : /trop long/.test(p) ? 'Rust a mis trop de temps à démarrer, recharge la page' : 'Rust a rencontré une erreur, touche ici pour la lire';
export function annoncer() {
  const e = document.createElement('p'), { moteur, panne } = H.dataset; let attente, ips, finesse, detail = false; e.className = 'version'; e.style.cssText = 'position:fixed;left:50%;bottom:max(6px,env(safe-area-inset-bottom));translate:-50% 0;z-index:40;margin:0;padding:3px 11px;border-radius:99px;background:#0007;color:#fff;font:600 12px/1.5 Figtree,sans-serif;text-align:center;max-width:88vw;cursor:default'; document.body.append(e);
  const ecrire = () => { e.textContent = panne && detail ? `Rust indisponible ici : ${panne}` : [panne ? 'Version JavaScript : ' + raison(panne) : 'Moteur Rust', attente && `prêt en ${String(attente).replace('.', ',')} s`, ips && `${ips} images/s`, finesse && finesse < 100 && `finesse ${finesse} %`].filter(Boolean).join(' · '); }; void moteur;
  e.onclick = () => { detail = !detail; ecrire(); }; addEventListener('mesure', ({ detail: m }) => { if (m.type === 'pret') attente ??= m.attente; if (m.ips) ips = m.ips; if (m.finesse) finesse = m.finesse; ecrire(); }); ecrire();
  // pendant une partie, elle s'efface : elle cacherait les cartes et les commandes
  setInterval(() => { const st = document.querySelector('.jeu[data-st]')?.dataset.st || document.body.dataset.screen; e.hidden = ['play', 'choix', 'studio', 'final'].includes(st); }, 400);
}
