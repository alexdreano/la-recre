// Pour comparer les versions de Paf : dit, hors de l'échange, laquelle tourne vraiment, en combien de temps elle était prête et ses images par seconde. Les mêmes nombres que mesure.js, donc comptés pareil partout.
const NOMS = { ancien: 'Version actuelle', leger: 'JavaScript allégé', rust: 'Moteur Rust', unity: 'Moteur Unity' };
export const version = document.documentElement.dataset.version || '';
export function annoncer() {
  if (!NOMS[version]) return; const e = document.createElement('p'), dit = { nom: NOMS[version] }; e.className = 'version'; document.body.append(e);
  const ecrire = () => { const { moteur, panne } = document.documentElement.dataset; if (moteur === 'rust') dit.nom = NOMS.rust; else if (version === 'rust' && panne) { dit.nom = `Rust indisponible ici, JavaScript à la place. Raison : ${panne} (${/(?:iPhone )?OS [\d_]+|Version\/[\d.]+|Chrome\/\d+|CriOS\/\d+/g[Symbol.match](navigator.userAgent)?.join(', ') || ''})`; e.classList.add('raison'); } e.textContent = [dit.nom, dit.attente && `prêt en ${String(dit.attente).replace('.', ',')} s`, dit.ips && `${dit.ips} images/s`].filter(Boolean).join(' · '); };
  addEventListener('mesure', ({ detail: m }) => { if (m.type === 'pret') dit.attente = m.attente; if (m.ips) dit.ips = m.ips; ecrire(); }); ecrire();
}
