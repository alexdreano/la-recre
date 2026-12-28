// Mettre La Récré dans l'appareil : le bouton qui l'installe quand le navigateur le permet, sinon la page qui montre comment faire.
let offre = null; const suivre = new Set(), prevenir = () => suivre.forEach(f => f());
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offre = e; prevenir(); }); addEventListener('appinstalled', () => { offre = null; document.documentElement.dataset.installee = '1'; prevenir(); });
export const installee = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches || navigator.standalone === true;
export function appareil(n = navigator) { // la façon de faire qui convient : iphone, android, mac-safari, ordi ou autre
  const a = n.userAgent; if (/iPhone|iPad|iPod/.test(a) || /Macintosh/.test(a) && n.maxTouchPoints > 1) return /FBAN|FBAV|Instagram|Snapchat|TikTok|musical_ly|Line\//.test(a) ? 'autre' : 'iphone'; if (/Android/.test(a)) return /FBAN|FBAV|Instagram|Snapchat|musical_ly|; wv\)/.test(a) ? 'autre' : 'android'; if (/Firefox\//.test(a)) return 'autre'; return /Macintosh/.test(a) && !/Chrome|Chromium|Edg/.test(a) ? 'mac' : 'ordi';
}
// Les boutons .installer : un seul geste si c'est possible, sinon la page d'explications
export function monterInstaller(racine) {
  document.addEventListener('click', async e => { const b = e.target.closest?.('.installer'); if (!b || !offre) return; e.preventDefault(); const o = offre; offre = null; o.prompt(); const { outcome } = await o.userChoice; if (outcome !== 'accepted') prevenir(); });
  if (installee()) document.documentElement.dataset.installee = '1'; const p = document.querySelector('.poser'); if (p) adapter(p);
}
export function adapter(boite) { // la page « installer » montre d'abord la marche à suivre pour cet appareil
  const moi = appareil(), D = [...boite.querySelectorAll('details[data-pour]')], d = D.find(x => x.dataset.pour === moi) || D[0]; for (const x of D) x.open = x === d; d.parentNode.prepend(d); d.classList.add('le-mien');
  const maj = () => { const b = boite.querySelector('.direct'); if (b) b.hidden = !offre; }; suivre.add(maj); maj();
}
