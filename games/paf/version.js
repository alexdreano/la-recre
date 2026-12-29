// Pour comparer les autres versions de Paf : dit, hors de l'échange, laquelle tourne vraiment, en combien de temps elle était prête et ses images par seconde. Les mêmes nombres que mesure.js, donc comptés pareil partout.
const NOMS = { leger: 'JavaScript allégé', rust: 'Moteur Rust', unity: 'Moteur Unity' }, H = document.documentElement;
export const version = H.dataset.version || '';
export function annoncer() {
  if (!NOMS[version]) return; const e = document.createElement('p'); e.className = 'version'; document.body.append(e); let attente, ips, detail = false;
  const appareil = () => (navigator.userAgent.match(/(?:iPhone )?OS [\d_]+|Version\/[\d.]+|Chrome\/\d+|CriOS\/\d+/g) || []).join(', ');
  const ecrire = () => {
    const { moteur, panne } = H.dataset, secours = version === 'rust' && moteur !== 'rust' && panne; e.classList.toggle('raison', !!secours);
    e.textContent = secours && detail ? `Rust indisponible ici : ${panne} (${appareil()})` : [secours ? 'Version JavaScript : Rust demande un appareil plus récent' : NOMS[version], attente && `prêt en ${String(attente).replace('.', ',')} s`, ips && `${ips} images/s`].filter(Boolean).join(' · ');
  };
  e.onclick = () => { detail = !detail; ecrire(); }; // la raison exacte, pour comprendre
  addEventListener('mesure', ({ detail: m }) => { attente ??= m.type === 'pret' ? m.attente : undefined; ips = m.ips || ips; ecrire(); }); ecrire();
}
