// Pour comparer les autres versions de Paf : dit, hors de l'échange, laquelle tourne vraiment, en combien de temps elle était prête et ses images par seconde. Les mêmes nombres que mesure.js, donc comptés pareil partout.
const NOMS = { leger: 'JavaScript allégé', rust: 'Moteur Rust', unity: 'Moteur Unity' }, H = document.documentElement;
export const version = H.dataset.version || '';
const raison = p => /WebGPU|gpu absent/.test(p) ? 'Rust demande un navigateur plus récent' : /aucune carte/.test(p) ? 'ce navigateur ne donne pas accès à la carte graphique' : /trop long/.test(p) ? 'Rust a mis trop de temps à démarrer, recharge la page' : 'Rust a rencontré une erreur, touche ici pour la lire';
export function annoncer() {
  if (!NOMS[version]) return; const e = document.createElement('p'); e.className = 'version'; document.body.append(e); let attente, ips, finesse, detail = false;
  const appareil = () => (navigator.userAgent.match(/(?:iPhone )?OS [\d_]+|Version\/[\d.]+|Chrome\/\d+|CriOS\/\d+/g) || []).join(', ');
  const ecrire = () => {
    const { moteur, panne } = H.dataset, secours = version === 'rust' && moteur !== 'rust' && panne; e.classList.toggle('raison', !!secours);
    e.textContent = secours && detail ? `Rust indisponible ici : ${panne} (${appareil()})` : [secours ? 'Version JavaScript : ' + raison(panne) : NOMS[version] + (H.dataset.direct ? ' natif' : ''), attente && `prêt en ${String(attente).replace('.', ',')} s`, ips && `${ips} images/s`, finesse && finesse < 100 && `finesse ${finesse} %`].filter(Boolean).join(' · ');
  };
  e.onclick = () => { detail = !detail; ecrire(); }; // la raison exacte, pour comprendre
  addEventListener('mesure', ({ detail: m }) => { attente ??= m.type === 'pret' ? m.attente : undefined; if (m.type === 'natif' || m.ips && !H.dataset.direct) ips = m.ips; if (m.finesse) finesse = m.finesse; ecrire(); }); ecrire();
}
