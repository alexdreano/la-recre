// Les cartes et la liste des jeux (recherche, tris, filtres, favoris), pour le site simple et pour l'application.
import '../commun/rendu/doigt.js';
import '../commun/rendu/manette.js';
import { chercher } from './recherche.js';
import { idDe, joues, favoris, basculerFavori } from './carnet.js';
import { TRIS, FILTRES, MOTEURS, moteur, choisirMoteur, trier, filtrer, nombre, nouveautes } from './tris.js';
export const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
export const E = (t, c, ...d) => { const e = document.createElement(t); if (c) e.className = c; e.append(...d.filter(x => x != null && x !== '')); return e; };
// natif : l'application des magasins, où tout est embarqué (attribut posé par outils/embarquer.mjs). Une adresse de dossier n'y mène nulle part : il faut nommer la page.
export const natif = 'natif' in document.documentElement.dataset, page = lien => natif ? lien + 'index.html' : lien;
export const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = t => (t || '').replace(/ ([!?:;…])/g, '\u00a0$1');
// les images d'un jeu (outils/minis.mjs) : mini pour une carte, petit en dessous de 240 px de large, grand pour la fiche
export const mini = (p, racine = document.documentElement.dataset.racine, d = 'mini') => racine + p.image.replace(/\/img\/(\w+)\.jpg$/, `/img/${d}/$1.webp`), petit = p => mini(p, undefined, 'petit');
export async function lireJeux(racine) { return (await fetch(racine + 'projets.json', { cache: 'no-cache' }).then(r => r.json()).catch(() => [])).filter(p => !p.bientot); }
export const COEUR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500C5.500 16 3 12.700 3 9.200A4.900 4.900 0 0 1 12 6.500a4.900 4.900 0 0 1 9 2.700c0 3.500-2.500 6.800-9 11.300z"/></svg>';
export function coeur(p) { // le bouton des favoris, tenu à jour partout à la fois
  const id = idDe(p), b = E('button', 'coeur'); b.type = 'button'; b.innerHTML = COEUR; b.dataset.id = id; const dire = () => { const o = favoris().has(id); b.setAttribute('aria-pressed', o); b.setAttribute('aria-label', o ? `Retirer ${p.titre} des favoris` : `Ajouter ${p.titre} aux favoris`); };
  b.onclick = e => { e.preventDefault(); e.stopPropagation(); if (basculerFavori(id) && !calme) { b.classList.remove('bat'); void b.offsetWidth; b.classList.add('bat'); } }; b.dire = dire; dire(); return b;
}
addEventListener('favoris', () => $$('.coeur').forEach(b => b.dire?.()));

export function cartes(P, chiffres, racine) {
  function carte(p, rang) {
    const a = E('a', '', p.titre), im = E('img'), v = E('div', 'vue', im); a.href = racine + p.lien; im.alt = ''; im.width = 760; im.height = 475; im.loading = 'lazy'; im.sizes = 'auto, (max-width: 480px) 90vw, 400px'; im.srcset = `${mini(p, racine, 'petit')} 480w, ${mini(p, racine)} 760w`; im.src = mini(p, racine); if (rang) v.append(E('b', 'rang', String(rang)));
    const c = E('li', 'carte', v, E('h3', '', a), E('p', '', fine(p.texte)), E('div', 'infos')); c.dataset.id = idDe(p); c.style.setProperty('--c', p.couleur); return c;
  }
  function informer(d = document) {
    const J = joues(), N = new Set(nouveautes(P).map(idDe)), C = chiffres();
    for (const c of $$('.carte[data-id]', d)) { const p = P.find(p => idDe(p) === c.dataset.id); if (!p) continue; if (!$('.coeur', c)) c.append(coeur(p)); $('.infos', c).replaceChildren(...[nombre(C, p), J.has(c.dataset.id) && 'Déjà exploré'].filter(Boolean).map(t => E('span', '', t))); const v = $('.vue', c); if (N.has(c.dataset.id) && !$('.badge, .rang', v)) v.append(E('span', 'badge', 'Nouveau')); }
  }
  return { carte, informer };
}

export function monterListe({ P, chiffres, racine, carte, informer, surprise = () => { } }) {
  const u = new URLSearchParams(location.search), et = { q: u.get('q') || '', tri: TRIS[u.get('tri')] ? u.get('tri') : 'choix', f: FILTRES[u.get('voir')] ? u.get('voir') : 'tous' }, ch = $('#champ'), vide = $('.champ:has(#champ) .vide'), g = $('.grille'), C = new Map($$('.carte', g).map(c => [c.dataset.id, c])); let ordre = null;
  for (const p of P) if (!C.has(idDe(p))) C.set(idDe(p), carte(p));
  const puces = (d, L, cle) => d.append(...Object.entries(L).map(([k, t]) => { const b = E('button', 'puce', t); b.type = 'button'; b.dataset.k = k; b.onclick = () => { if (cle === 'm') choisirMoteur(k); else et[cle] = k; if (cle === 'tri') ordre = null; montrer(true); }; return b; })); puces($('#tris'), natif ? Object.fromEntries(Object.entries(TRIS).filter(([k]) => k !== 'joues' && k !== 'relance')) : TRIS, 'tri'); puces($('#filtres'), FILTRES, 'f'); puces($('#moteurs'), MOTEURS, 'm');
  const VIDE = { favoris: ['Aucun favori pour l\'instant', 'Touche le cœur d\'un jeu pour le retrouver ici.'], deja: ['Rien d\'exploré pour l\'instant', 'Les jeux que tu ouvres se rangeront ici.'], pas: ['Tu as tout exploré !', 'Il ne reste plus qu\'à battre tes records.'] };
  function montrer(anime) {
    ordre ||= trier(P, et.tri, chiffres()); const F = filtrer(ordre, et.f), L = et.q.trim() ? chercher(et.q, F).map(r => r.p) : F, avant = anime && !calme ? new Map([...C].map(([k, c]) => [k, c.isConnected ? c.getBoundingClientRect() : null])) : null;
    for (const b of $$('#tris .puce')) b.setAttribute('aria-pressed', b.dataset.k === et.tri); for (const b of $$('#filtres .puce')) b.setAttribute('aria-pressed', b.dataset.k === et.f); for (const b of $$('#moteurs .puce')) b.setAttribute('aria-pressed', b.dataset.k === moteur()); vide.hidden = !et.q;
    const N = L.map(p => C.get(idDe(p))); if (N.length !== g.children.length || N.some((c, i) => g.children[i] !== c)) g.replaceChildren(...N); $('#compte').textContent = L.length === P.length ? `${P.length} jeux` : `${L.length} jeu${L.length > 1 ? 'x' : ''} sur ${P.length}`;
    $('.rien').hidden = !!L.length; if (!L.length) { const [a, b] = et.q ? [`Rien pour « ${et.q.trim()} »`, 'Essaie un autre mot : « balle », « chat », « musique »…'] : VIDE[et.f] || VIDE.deja; $('.rien h2').textContent = fine(a); $('.rien p').textContent = fine(b); }
    if (avant) { const H = innerHeight, M = N.map(c => [c, avant.get(c.dataset.id), c.getBoundingClientRect()]); for (const [c, a, b] of M) { if (b.top > H && (!a || a.top > H)) continue; if (!a) c.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }); else if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > 2) c.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' }); } }
    const n = new URLSearchParams(location.search); for (const [k, v, d] of [['q', et.q.trim(), ''], ['tri', et.tri, 'choix'], ['voir', et.f, 'tous']]) v === d ? n.delete(k) : n.set(k, v); history.replaceState(history.state, '', location.pathname + (n.size ? '?' + n : ''));
  }
  ch.value = et.q; ch.oninput = () => { et.q = ch.value; surprise(et.q); montrer(true); }; ch.form.onsubmit = e => { e.preventDefault(); ch.blur(); }; vide.onclick = () => { et.q = ch.value = ''; montrer(true); ch.focus(); }; $('.rien .bouton').onclick = () => { et.q = ch.value = ''; et.f = 'tous'; choisirMoteur(''); montrer(true); };
  addEventListener('favoris', () => { if (et.tri === 'choix') ordre = null; montrer(true); });
  montrer(false); surprise(et.q); informer(g);
  return () => { if (et.tri === 'joues' || et.tri === 'relance') { ordre = null; montrer(true); } informer(g); }; // les chiffres viennent d'arriver
}
