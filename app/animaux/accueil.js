// L'accueil de la galerie : la troupe réunie, le mur des personnages, l'atelier d'images et les vedettes des jeux. C'est lui qui passe d'une page à l'autre, selon l'adresse :
//   galerie/   l'accueil      galerie/#panda   un personnage (galerie.js)      galerie/#image   l'atelier d'images (images.js)
// Sert à la page du site et à celle de l'application. Aucune 3D ici : des photos, faites avec le moteur (outils/scene-test/galerie/photos.mjs).
import { NOMS, nom } from './noms.js';
import { monde, feuilles } from './decors.js';
const ici = f => new URL(f, import.meta.url).href, calme = matchMedia('(prefers-reduced-motion: reduce)').matches, E = (b, c, h = '') => { const e = document.createElement(b); if (c) e.className = c; e.innerHTML = h; return e; };
const lignes = t => { const m = t.split(' '); return m.length < 2 ? [t] : m.length < 3 ? m : [m[0], m.slice(1).join(' ')]; }, QUI = Object.keys(NOMS);
// la photo de groupe : qui, où (part de la largeur), devant ou derrière ; `d` : sa place sur un écran debout
const GROUPE = [['koala', .14, 0, .1], ['raton', .325, 0, .3], ['neige', .5, 0, .5], ['roux', .675, 0, .7], ['cochon', .86, 0, .9], ['tamia', .225, 1, .13], ['renard', .41, 1, .37], ['panda', .59, 1, .63], ['lapin', .775, 1, .87]];

function accueil(racine, aller) {
  const F = feuilles('cochon').map(f => f.replaceAll('c-cochon', 'h-cochon')), G = E('div', 'a-page', `<section class="a-haut"><div class="a-ciel">${F.slice(0, 4).map(f => `<div>${f}</div>`).join('')}</div>
    <div class="a-mots"><h1>La galerie</h1><p>Rencontre les personnages, change leur allure, et repars avec une image.</p><p class="a-choix"><a href="#image" class="a-bouton">Créer une image</a><a href="#tous" class="a-bouton clair">Voir les personnages</a></p></div>
    <div class="a-groupe">${GROUPE.map(([e, x, d, y], i) => `<a href="#${e}" class="${d ? 'devant' : ''}" style="--x:${x};--d:${y};--i:${i}" aria-label="${nom(e)}"><img src="${ici(`img/${e}-debout.webp`)}" alt="" width="800" height="800"><span>${nom(e)}</span></a>`).join('')}</div><div class="a-ciel pres"><div>${F[4]}</div></div></section>
  <section class="g-mur" id="tous"><h2>Les personnages</h2><ul></ul></section>
  <section class="a-image"><div><h2>Ton image à toi</h2><p>Un fond d'écran, une image à partager : choisis le format, le décor, les personnages, et règle chaque détail.</p><a href="#image" class="a-bouton">Créer une image</a></div><a href="#image" class="a-exemples" aria-hidden="true" tabindex="-1">${[['ordi', 1200, 750], ['tel', 420, 910], ['carre', 600, 600]].map(([k, l, h]) => `<img class="${k}" src="${ici(`img/exemple-${k}.webp`)}" alt="" width="${l}" height="${h}" loading="lazy">`).join('')}</a></section>
  <section class="a-vedettes" hidden><h2>Les vedettes des jeux</h2><p>Chaque jeu a la sienne : va la rencontrer.</p><ul></ul></section>`);
  racine.append(G); const $ = s => G.querySelector(s);
  G.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); const k = a.hash.slice(1); if (k === 'tous') $('#tous').scrollIntoView({ behavior: calme ? 'auto' : 'smooth' }); else aller(k); });
  $('.g-mur ul').append(...QUI.map(e => { const li = E('li', '', `<a href="#${e}" aria-label="${nom(e)}" style="--nom:${monde(e).nom}"><b aria-hidden="true">${lignes(nom(e)).map(m => `<span>${m}</span>`).join('')}</b><img src="${ici(`img/${e}.webp`)}" alt="" width="720" height="720" loading="lazy"></a>`), a = li.firstChild; new IntersectionObserver(([x], o) => { if (!x.isIntersecting) return; o.disconnect(); a.insertAdjacentHTML('afterbegin', `<svg viewBox="400 0 800 1000" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${feuilles(e).slice(0, 5).map(f => f.replace(/<svg[^>]*>|<\/svg>/g, '')).join('').replaceAll('c-' + e, 'm-' + e)}</svg>`); }, { rootMargin: '500px' }).observe(li); return li; }));
  const tailler = () => { for (const b of G.querySelectorAll('.g-mur b')) { b.style.fontSize = '60px'; let w = 0; for (const s of b.children) { s.style.display = 'inline-block'; w = Math.max(w, s.offsetWidth); s.style.display = ''; } if (w) b.style.fontSize = Math.min(60 * b.offsetWidth * .84 / w, b.parentNode.offsetHeight * (b.children.length > 1 ? .13 : .19)) + 'px'; } };
  new ResizeObserver(tailler).observe(G); document.fonts?.ready.then(tailler);
  // sur le site, un lien vers un jeu ouvre sa fiche (portail/fiche.js) ; dans l'application, la fiche est sur la page d'à côté
  const site = document.documentElement.dataset.racine;
  fetch(ici('../../projets.json')).then(r => r.json()).then(P => { const L = P.filter(p => !p.bientot && p.lien && p.image); $('.a-vedettes ul').append(...L.map(p => { const li = E('li'), a = E('a'), im = E('img'), id = p.lien.split('/')[1]; a.href = site ? site + p.lien : `../index.html?jeu=${id}`; a.style.setProperty('--c', p.couleur); im.src = ici('../../' + p.image.replace(/\/img\/(\w+)\.jpg$/, '/img/cubes/$1.webp')); im.alt = ''; im.width = 780; im.height = 450; im.loading = 'lazy'; im.onerror = () => li.remove(); const t = E('span'); t.textContent = p.titre; a.append(im, t); li.append(a); return li; })); $('.a-vedettes').hidden = !L.length; }).catch(() => { });
  return G;
}

export async function lancer(racine) {
  const vues = {}, page = () => { const k = decodeURIComponent(location.hash.slice(1)); return k === 'image' || NOMS[k] ? k : ''; }; let hauteur = 0, ouvert = null, emporte = null;
  const aller = (k, donnees) => { emporte = donnees || null; if (page() === k) return montrer(); history.pushState(null, '', k ? '#' + k : location.pathname + location.search); return montrer(); };
  async function montrer() {
    const k = page(), v = k === 'image' ? 'images' : k ? 'perso' : 'accueil'; if (ouvert === 'accueil' && v !== 'accueil') hauteur = scrollY; const change = v !== ouvert; ouvert = v; racine.dataset.vue = v;
    const neuf = !vues[v]; vues[v] ||= { boite: racine.appendChild(E('div', 'g-vue')) }; for (const n in vues) vues[n].boite.hidden = n !== v; const V = vues[v];
    if (change) scrollTo(0, v === 'accueil' ? hauteur : 0);
    document.title = (k === 'image' ? 'Créer une image' : k ? nom(k) : 'La galerie') + ' · La Récré';
    if (v === 'accueil') { if (neuf) accueil(V.boite, aller); return; }
    if (v === 'perso') {
      if (neuf) V.api = import('./galerie.js').then(g => g.lancer(V.boite, k, { versAccueil: () => aller(''), versImage: (e, t) => aller('image', { espece: e, tenue: t }) }));
      const api = await V.api; if (!neuf && page() === k) { api.tailler(); api.choisir(k); } return;
    }
    if (neuf) V.api = import('./images.js').then(m => m.lancer(V.boite, { versAccueil: () => aller('') })); const api = await V.api; api.tailler(); if (emporte) { api.ajouter(emporte); emporte = null; }
  }
  addEventListener('popstate', () => montrer()); addEventListener('hashchange', () => montrer()); racine.replaceChildren(); await montrer();
}
