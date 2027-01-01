// Pour les essais seulement (?test ou ?moteur=…), il couvrirait le bouton Jouer d'un téléphone : dit, hors de la partie, en combien de temps le jeu était prêt et à combien d'images par seconde il tourne
const H = document.documentElement;
const raison = p => /WebGPU|gpu absent/.test(p) ? 'Rust demande un navigateur plus récent' : /trop long/.test(p) ? 'Rust a mis trop de temps à démarrer, recharge la page' : 'Rust a rencontré une erreur, touche ici pour la lire';
export function annoncer() {
  if (!/[?&](test|moteur)\b/.test(location.search)) return;
  const e = document.createElement('p'), { moteur, panne } = H.dataset; let attente, ips, finesse, detail = false; e.className = 'version'; e.style.cssText = 'position:fixed;inset:auto auto max(6px,env(safe-area-inset-bottom)) 50%;height:auto;translate:-50% 0;z-index:40;margin:0;padding:3px 11px;border-radius:99px;background:#0007;color:#fff;font:600 12px/1.5 Figtree,sans-serif;text-align:center;max-width:88vw;cursor:default'; document.body.append(e);
  const ecrire = () => { e.textContent = panne && detail ? `Rust indisponible ici : ${panne}` : [panne ? raison(panne) : document.documentElement.dataset.dessin === 'webgl' ? 'Moteur Rust, sans WebGPU' : 'Moteur Rust', attente && `prêt en ${String(attente).replace('.', ',')} s`, ips && `${ips} images/s`, finesse && finesse < 100 && `finesse ${finesse} %`].filter(Boolean).join(' · '); }; void moteur;
  e.onclick = () => { detail = !detail; ecrire(); }; addEventListener('mesure', ({ detail: m }) => { if (m.type === 'pret') attente ??= m.attente; if (m.ips) ips = m.ips; if (m.finesse) finesse = m.finesse; ecrire(); }); ecrire();
  // pendant une partie, elle s'efface : elle cacherait les cartes et les commandes
  setInterval(() => { const st = document.querySelector('.jeu[data-st]')?.dataset.st || document.body.dataset.screen; e.hidden = ['play', 'choix', 'studio', 'final'].includes(st); }, 400);
}
