// Le thème : système (d'origine), clair ou sombre. Le choix reste dans l'appareil (recre:theme). Le petit script en tête de chaque page l'applique avant l'affichage, celui-ci s'occupe des boutons.
const H = document.documentElement, nuit = matchMedia('(prefers-color-scheme: dark)'), NOMS = { systeme: 'système', clair: 'clair', sombre: 'sombre' }, SUITE = ['systeme', 'clair', 'sombre'];
export const choix = () => H.dataset.choix || 'systeme', sombre = () => H.dataset.theme === 'sombre';
export const nomTheme = () => NOMS[choix()];
const lire = () => { try { return localStorage.getItem('recre:theme'); } catch { return null; } };
function dire() { document.querySelectorAll('.theme').forEach(b => { b.setAttribute('aria-label', `Thème ${nomTheme()}. Changer de thème`); b.title = 'Thème ' + nomTheme(); const s = b.querySelector('span'); if (s) s.textContent = 'Thème ' + nomTheme(); }); }
function poser(c) { H.dataset.choix = c; H.dataset.theme = c === 'sombre' || c !== 'clair' && nuit.matches ? 'sombre' : 'clair'; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = sombre() ? '#10262d' : '#ffffff'; dire(); dispatchEvent(new Event('theme')); }
export function basculer() {
  const c = SUITE[(SUITE.indexOf(choix()) + 1) % 3]; try { c === 'systeme' ? localStorage.removeItem('recre:theme') : localStorage.setItem('recre:theme', c); } catch { /* stockage indisponible */ }
  if (H.dataset.mode !== 'cubes' && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const t = document.startViewTransition(() => poser(c)); t.ready.catch(() => { }); t.finished.catch(() => { }); } else poser(c);
}
nuit.addEventListener('change', () => poser(choix())); addEventListener('storage', e => { if (e.key === 'recre:theme') poser(NOMS[e.newValue] ? e.newValue : 'systeme'); });
document.addEventListener('click', e => { if (e.target.closest?.('.theme')) basculer(); }); addEventListener('pageshow', e => { if (e.persisted) poser(NOMS[lire()] ? lire() : 'systeme'); });
poser(choix());
