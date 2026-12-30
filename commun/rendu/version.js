// Un jeu dessiné au choix par Three.js ou par le moteur Rust (voir choix.js) : ici, on branche le moteur, et on dit, hors de la partie, lequel tourne vraiment. Vient de games/paf/version.js.
import { voulu } from './choix.js';
const H = document.documentElement;
export async function choisirMoteur({ betes = {}, attente = 'Un instant', jeu } = {}) {
  if (voulu('rust') !== 'rust') return false; const racine = document.querySelector('#scene') || document.body, e = document.createElement('div'), tactile = matchMedia('(pointer: coarse)').matches; e.className = 'jeu'; e.innerHTML = `<div class="charge">${attente}…</div>`; if (racine !== document.body) racine.append(e); const t = performance.now(); let minuteur, voile;
  try { if (!navigator.gpu) throw new Error('pas de WebGPU'); const { brancher } = await import('./theatre.js'), trop = new Promise((_, non) => { minuteur = setTimeout(non, 60000, new Error('trop long')); }); await Promise.race([brancher(racine, { betes, tactile, jeu, attente: (f, n) => { if (performance.now() - t > 5000) e.firstChild.textContent = `Première visite : on installe le décor… ${f} sur ${n}`; } }), trop]); H.dataset.moteur = 'rust'; voile = true; }
  catch (x) { H.dataset.panne = String(x?.message || x).slice(0, 600); console.warn('Moteur Rust indisponible, jeu dessiné par Three.js.', x); } finally { clearTimeout(minuteur); if (voile) lever(e); else e.remove(); }
  annoncer(); return H.dataset.moteur === 'rust';
}
// l'écran de chargement reste devant le jeu tant que sa première image n'est pas entière, puis s'efface
async function lever(e) { const { color, fontFamily } = getComputedStyle(e); e.className = 'voile-chargement'; /* plus `jeu` : le cadre du site suivrait le voile au lieu du jeu */ Object.assign(e.style, { position: 'fixed', inset: 0, zIndex: 60, pointerEvents: 'none', transition: 'opacity .25s', color, fontFamily }); const { peintre } = await import('./branche.js'); if (!e.isConnected) document.body.append(e); await Promise.race([peintre.rust.ecran.prete, new Promise(r => setTimeout(r, 10000))]); requestAnimationFrame(() => { e.style.opacity = 0; setTimeout(() => e.remove(), 300); }); }
const raison = p => /WebGPU|gpu absent/.test(p) ? 'Rust demande un navigateur plus récent' : /trop long/.test(p) ? 'Rust a mis trop de temps à démarrer, recharge la page' : 'Rust a rencontré une erreur, touche ici pour la lire';
function annoncer() {
  const e = document.createElement('p'), { moteur, panne } = H.dataset; let attente, ips, finesse, detail = false; e.className = 'version'; e.style.cssText = 'position:fixed;left:50%;bottom:max(6px,env(safe-area-inset-bottom));translate:-50% 0;z-index:40;margin:0;padding:3px 11px;border-radius:99px;background:#0007;color:#fff;font:600 12px/1.5 Figtree,sans-serif;text-align:center;max-width:88vw;cursor:default'; document.body.append(e);
  const ecrire = () => { e.textContent = panne && detail ? `Rust indisponible ici : ${panne}` : [panne ? 'Version JavaScript : ' + raison(panne) : 'Moteur Rust', attente && `prêt en ${String(attente).replace('.', ',')} s`, ips && `${ips} images/s`, finesse && finesse < 100 && `finesse ${finesse} %`].filter(Boolean).join(' · '); }; void moteur;
  e.onclick = () => { detail = !detail; ecrire(); }; addEventListener('mesure', ({ detail: m }) => { if (m.type === 'pret') attente ??= m.attente; if (m.ips) ips = m.ips; if (m.finesse) finesse = m.finesse; ecrire(); }); ecrire();
  // pendant une partie, elle s'efface : elle cacherait les cartes et les commandes
  setInterval(() => { const st = document.querySelector('.jeu[data-st]')?.dataset.st || document.body.dataset.screen; e.hidden = ['play', 'choix', 'studio', 'final'].includes(st); }, 400);
}
