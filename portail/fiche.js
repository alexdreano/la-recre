// La fiche d'un jeu : des images, quelques mots, et le choix de jouer ou de revenir exactement où l'on était. Commune au site, aux cubes et à l'application.
// Elle a sa propre adresse (?jeu=hop) : le bouton retour du navigateur la referme.
import { idDe, record, joues, vu } from './carnet.js';
import { $, $$, E, mini, fine, calme, coeur, natif, page } from './liste.js';
import { nombre, moteurDe } from './tris.js';
const DE = '<svg class="de" viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="4" width="24" height="24" rx="7" fill="currentColor"/><g fill="#fff"><circle cx="11" cy="11" r="2.600"/><circle cx="21" cy="11" r="2.600"/><circle cx="16" cy="16" r="2.600"/><circle cx="11" cy="21" r="2.600"/><circle cx="21" cy="21" r="2.600"/></g></svg>', CROIX = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>', FLECHE = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const temps = t => t >= 90 ? `${Math.round(t / 60)} min` : t >= 50 ? '1 min' : `${Math.max(10, Math.round(t / 10) * 10)} s`;
let UNITES = {}; import('../chiffres/noms.js').then(m => { UNITES = m.JEUX; }).catch(() => { });
export function direScore(id, v) { const u = UNITES[id]?.unite || 'points', n = v.toLocaleString('fr-FR', { maximumFractionDigits: 1 }); return u === 'temps' ? (v >= 60 ? `${Math.floor(v / 60)} min ${String(Math.floor(v % 60)).padStart(2, '0')}` : n + ' s') : `${n} ${v < 2 ? u.replace(/s$/, '') : u}`; }

export function creerFiche({ P, racine, chiffres = () => null }) {
  const d = E('dialog'); d.id = 'fiche'; d.setAttribute('aria-labelledby', 'fiche-titre');
  d.innerHTML = `<div class="f-vues"><div class="f-bande" tabindex="-1"></div><button type="button" class="f-fl prec" aria-label="Image précédente">${FLECHE('M15 5l-7 7 7 7')}</button><button type="button" class="f-fl suiv" aria-label="Image suivante">${FLECHE('M9 5l7 7-7 7')}</button><div class="f-points" aria-hidden="true"></div></div>
<div class="f-mots"><h2 id="fiche-titre"></h2><ul class="f-tags"></ul><p class="f-texte"></p><ul class="f-infos"></ul></div>
<div class="f-choix"><a class="bouton f-jouer">Jouer</a><button type="button" class="bouton clair f-retour">Retour</button></div><button type="button" class="f-croix" aria-label="Revenir aux jeux">${CROIX}</button>`;
  document.body.append(d); const bande = $('.f-bande', d), points = $('.f-points', d); let p = null, pousse = false, depuis = null, suites = {}, coupe = null, lance = false, apres = null;
  const jeuDe = id => P.find(x => idDe(x) === id), adresse = id => { const u = new URL(location.href); id ? u.searchParams.set('jeu', id) : u.searchParams.delete('jeu'); return u.pathname + u.search + u.hash; };
  function remplir() {
    const id = idDe(p), C = chiffres(), g = C?.jeux?.[id], r = record(id); d.style.setProperty('--c', p.couleur); $('h2', d).textContent = p.titre; $('.f-texte', d).textContent = fine(p.detail || p.texte);
    $('.f-tags', d).replaceChildren(...[...(p.tags || []), moteurDe(p) === 'rust' && 'Moteur Rust'].filter(Boolean).map(t => E('li', '', t)));
    $('.f-infos', d).replaceChildren(...[r && ['Ton record', direScore(id, r)], g?.duree && g.parties >= 10 && ['Une partie', 'environ ' + temps(g.duree / g.parties)], nombre(C, p) && ['Déjà', nombre(C, p)], !r && !joues().has(id) && ['Pour toi', 'à découvrir']].filter(Boolean).slice(0, 3).map(([a, b]) => E('li', '', E('span', '', a), E('b', '', b))));
    const petite = depuis && (depuis.matches('img') ? depuis : $('img', depuis))?.currentSrc || mini(p, racine); // déjà à l'écran : rien à télécharger
    const V = [mini(p, racine, 'grand'), ...(p.scenes || []).map((_, i) => `${racine}portail/img/scenes/${id}-${i + 1}.webp`)];
    bande.replaceChildren(...V.map((u, i) => { const im = E('img'); im.alt = i ? p.scenes[i - 1] : `${p.titre}, l'image du jeu`; im.width = 1100; im.height = 688; im.decoding = 'async'; if (i) im.loading = 'lazy'; im.src = u; if (!i) im.style.backgroundImage = `url("${petite}")`; let essais = 0; im.onerror = () => { if (navigator.onLine && essais < 3) setTimeout(() => { im.src = u; }, 600 * ++essais); else { im.remove(); compter(); } }; return im; })); bande.scrollLeft = 0; compter();
    const j = $('.f-jouer', d); j.href = racine + page(p.lien); j.setAttribute('aria-label', 'Jouer à ' + p.titre); $('.coeur', d)?.remove(); d.append(coeur(p)); $('.f-retour', d).innerHTML = suites.relancer ? DE + 'Relancer' : 'Retour';
  }
  const rang = () => Math.round(bande.scrollLeft / Math.max(1, bande.clientWidth));
  function compter() { const n = bande.children.length; points.replaceChildren(...Array.from({ length: n }, () => E('i'))); d.classList.toggle('seule', n < 2); marquer(); }
  function marquer() { const r = rang(); [...points.children].forEach((x, i) => x.classList.toggle('ici', i === r)); $('.prec', d).disabled = r <= 0; $('.suiv', d).disabled = r >= bande.children.length - 1; }
  const defiler = s => bande.scrollTo({ left: (rang() + s) * bande.clientWidth, behavior: calme ? 'auto' : 'smooth' }); bande.addEventListener('scroll', () => requestAnimationFrame(marquer), { passive: true }); $('.prec', d).onclick = () => defiler(-1); $('.suiv', d).onclick = () => defiler(1);
  // La vignette touchée grandit jusqu'à devenir la fiche, et y retourne en fermant
  function passer(vers, f) {
    const v = depuis?.isConnected && depuis.checkVisibility?.() ? depuis : null, cubes = document.documentElement.dataset.mode === 'cubes';
    if (calme || cubes || !v || !document.startViewTransition) { d.classList.toggle('vient', vers); f(); return Promise.resolve(); } d.classList.remove('vient'); // une seule animation à la fois : sinon la fiche s'ouvre deux fois
    const noms = (a, b) => { a.style.viewTransitionName = 'jeu-vu'; b.style.viewTransitionName = ''; }, F = $('.f-vues', d); vers ? noms(v, F) : noms(F, v);
    const t = document.startViewTransition(() => { f(); vers ? noms(F, v) : noms(v, F); }); t.ready.catch(() => { }); t.updateCallbackDone.catch(() => { }); return t.finished.catch(() => { }).then(() => { v.style.viewTransitionName = F.style.viewTransitionName = ''; });
  }
  // pendant qu'on lit, le jeu arrive déjà : sa page dit elle-même ce qu'il lui faut (outils/chargement.mjs), selon le moteur choisi. Rien si l'on économise ses données ou si le réseau est trop lent
  function precharger() {
    if (natif) return; coupe?.abort(); coupe = new AbortController(); const s = coupe.signal, q = p, C = navigator.connection; if (C?.saveData || /2g/.test(C?.effectiveType || '')) return;
    setTimeout(async () => {
      try {
        if (s.aborted) return; const prendre = u => fetch(u, { signal: s, priority: 'low' }), u = new URL(racine + page(q.lien), location.href), D = new DOMParser().parseFromString(await (await prendre(u)).text(), 'text/html'), F = JSON.parse(D.getElementById('avance').textContent), heros = D.querySelector('#attente img')?.getAttribute('src');
        const L = [heros, ...[...D.querySelectorAll('link[rel=stylesheet]')].map(l => l.getAttribute('href')), ...F.tous, ...F[moteurDe(q) === 'rust' && navigator.gpu ? 'rust' : 'js']].filter(Boolean); await Promise.all(Array.from({ length: 4 }, async () => { while (L.length && !s.aborted) await prendre(new URL(L.shift(), u)).then(r => r.arrayBuffer()); }));
      } catch { /* rien de grave : le jeu chargera au lancement */ }
    }, 350);
  }
  function montrer(q, o = {}) { p = q; suites = o; depuis = o.depuis || null; lance = false; d.classList.remove('part'); remplir(); passer(true, () => { suites.avant?.(); if (!d.open) d.showModal(); d.scrollTop = 0; $('.f-jouer', d).focus({ preventScroll: true, focusVisible: false }); }); document.documentElement.classList.add('fige'); precharger(); dispatchEvent(new CustomEvent('fiche', { detail: idDe(q) })); }
  function cacher() { if (!d.open) return; coupe?.abort(); const s = suites; passer(false, () => d.close()); document.documentElement.classList.remove('fige'); s.ferme?.(); if (apres) { const f = apres; apres = null; setTimeout(f, 180); } }
  function ouvrir(q, o = {}) { if (d.open || !q) return; pousse = true; history.pushState({ ...history.state, fiche: idDe(q) }, '', adresse(idDe(q))); montrer(q, o); }
  function fermer() { if (!d.open || lance) return; if (pousse) history.back(); else { history.replaceState({ ...history.state, fiche: null }, '', adresse()); cacher(); } }
  addEventListener('popstate', () => { const id = new URLSearchParams(location.search).get('jeu'), q = jeuDe(id); if (q && !d.open) { pousse = false; montrer(q); } else if (!q && d.open) cacher(); });
  d.addEventListener('cancel', e => { e.preventDefault(); fermer(); }); d.addEventListener('click', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) fermer(); } }); $('.f-croix', d).onclick = fermer; $('.f-retour', d).onclick = () => { if (lance) return; apres = suites.relancer || null; fermer(); };
  d.addEventListener('keydown', e => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (s) { e.preventDefault(); defiler(s); } e.stopPropagation(); });
  // Jouer : on note d'où l'on part, pour que « La Récré » y ramène
  $('.f-jouer', d).onclick = e => { vu(idDe(p)); try { sessionStorage.setItem('recre:retour', JSON.stringify({ url: adresse(), y: scrollY })); } catch { /* stockage indisponible */ } if (e.metaKey || e.ctrlKey || e.shiftKey) return; if (calme) return; e.preventDefault(); if (lance) return; lance = true; coupe?.abort(); d.classList.add('part'); suites.joue?.(); setTimeout(() => { location.href = racine + page(p.lien); }, 120); /* la fiche finit de s'envoler pendant que la page du jeu répond */ };
  addEventListener('pageshow', e => { if (e.persisted) { lance = false; d.classList.remove('part'); if (d.open) remplir(); } });
  // Tout lien vers un jeu passe par sa fiche
  document.addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (!a || d.contains(a) || e.metaKey || e.ctrlKey || e.shiftKey || a.origin !== location.origin) return; const q = jeuDe(a.pathname.split('/').filter(Boolean).at(-1)); if (!q) return; e.preventDefault(); const r = a.closest('dialog'); r?.close(); const c = a.closest('.carte, li'); ouvrir(q, { depuis: r ? null : $('.vue, img', c || a) }); });
  try { const r = JSON.parse(sessionStorage.getItem('recre:retour')); if (r && new URL(r.url, location.href).href === location.href) { sessionStorage.removeItem('recre:retour'); if (r.y) requestAnimationFrame(() => scrollTo({ top: r.y, behavior: 'instant' })); } } catch { /* première visite */ }
  const direct = jeuDe(new URLSearchParams(location.search).get('jeu')); if (direct) setTimeout(() => montrer(direct), 0);
  return { ouvrir, fermer, get ouverte() { return d.open; } };
}
