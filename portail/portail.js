// Affiche une carte par projet décrit dans projets.json, puis ce qu'en disent les chiffres : jeu du moment, parties jouées, tris.
import { lireChiffres } from './donnees.js';

const grille = document.querySelector('#grille'), filtres = document.querySelector('#filtres');
const NOMS = { jeu: 'Jeux', outil: 'Outils', autre: 'Autres' };
const el = (tag, classe, texte) => { const e = document.createElement(tag); if (classe) e.className = classe; if (texte) e.textContent = texte; return e; };

function carte(p, i) {
  const c = el(p.bientot ? 'article' : 'a', 'carte' + (p.bientot ? ' bientot' : ''));
  if (!p.bientot) c.href = p.lien;
  const vue = el('span', 'vue'), img = el('img'), titre = el('h2', '', p.titre), mots = el('span', 'mots');
  if (p.couleur) c.style.setProperty('--c', p.couleur);
  img.src = p.image; img.alt = ''; img.width = 1100; img.height = 688; if (i > 7) img.loading = 'lazy';
  if (p.bientot) titre.append(el('small', '', 'Bientôt'));
  mots.append(titre); if (p.texte) mots.append(el('p', '', p.texte.replace(/ ([!?:;])/g, '\u00a0$1')));
  vue.append(img); c.append(vue, mots); c.style.viewTransitionName = 'jeu-' + p.lien.replace(/\W/g, '');
  const n = C?.jeux[idDe(p)]?.parties; if (n >= ASSEZ) vue.append(el('span', 'compte', `${nf(n)} parties`));
  if (p === vedette) vue.append(el('span', 'vedette', 'Jeu du moment'));
  return c;
}

/* ── Les chiffres : l'accueil s'affiche sans les attendre, et se passe d'eux s'ils manquent ── */
const ASSEZ = 10, nf = n => n.toLocaleString('fr-FR'), idDe = p => p.lien.replace(/\/$/, ''), tris = document.querySelector('#tris');
let C = null, vedette = null, tri = '', type = '', projets = [];
const semaine = p => C?.semaine[idDe(p)] || {}, relance = p => { const s = semaine(p); return s.premieres >= 5 ? s.suivies / s.premieres : 0; };
const TRIS = [['', 'Notre choix'], ['joues', 'Les plus joués', p => (semaine(p).parties || 0) * 1e6 + (C.jeux[idDe(p)]?.parties || 0)], ['relances', 'Ceux qu\'on relance', p => relance(p) * 1e6 + (semaine(p).parties || 0)], ['hasard', 'Au hasard']];
let ordre = [];
function ranger(k) {
  tri = k; const f = TRIS.find(t => t[0] === k)[2]; ordre = k === 'hasard' ? projets.map(p => [Math.random(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]) : f ? [...projets].sort((a, b) => f(b) - f(a)) : projets;
  for (const b of tris.children) b.setAttribute('aria-pressed', b.dataset.tri === k);
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(dessiner); else dessiner();
}
function dessiner() { grille.replaceChildren(...ordre.filter(p => !type || p.type === type).map(carte)); }
async function chiffrer() {
  try { C = await lireChiffres('/accueil'); } catch { return; }
  const jeux = projets.filter(p => p.type === 'jeu' && !p.bientot), total = jeux.reduce((n, p) => n + (C.jeux[idDe(p)]?.parties || 0), 0), tete = [...jeux].sort((a, b) => (semaine(b).parties || 0) - (semaine(a).parties || 0))[0];
  vedette = semaine(tete).parties >= ASSEZ ? tete : null;
  if (total >= ASSEZ) document.querySelector('#chiffres span').textContent = `${nf(total)} parties jouées : voir les chiffres`;
  if (!tris.children.length && total >= ASSEZ) { for (const [k, t] of TRIS) { if (k === 'relances' && !jeux.some(relance)) continue; const b = el('button', '', t); b.type = 'button'; b.dataset.tri = k; b.setAttribute('aria-pressed', k === tri); b.onclick = () => ranger(k); tris.append(b); } tris.hidden = false; }
  // on complète les cartes en place, sans les refaire, pour ne gêner personne en train de choisir
  const L = ordre.filter(p => !type || p.type === type); [...grille.children].forEach((c, i) => { if (!L[i]) return; const vue = c.querySelector('.vue'); vue.querySelectorAll('.compte, .vedette').forEach(e => e.remove()); vue.append(...carte(L[i], i).querySelectorAll('.compte, .vedette')); });
}

try {
  const r = await fetch('projets.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error(r.status);
  ordre = projets = await r.json();
  const montrer = t => {
    type = t; dessiner();
    for (const b of filtres.children) b.setAttribute('aria-pressed', b.dataset.type === type);
  };
  // Les filtres n'apparaissent que s'il y a plusieurs types de projets.
  const types = [...new Set(projets.map(p => p.type))];
  if (types.length > 1) {
    filtres.hidden = false;
    for (const t of ['', ...types]) { const b = el('button', '', t ? NOMS[t] || t : 'Tout'); b.type = 'button'; b.dataset.type = t; b.onclick = () => montrer(t); filtres.append(b); }
  }
  montrer(''); chiffrer(); setInterval(() => { if (!document.hidden) chiffrer(); }, 300000);
} catch (e) {
  console.error(e);
  grille.replaceChildren(el('p', 'note', 'La liste des jeux n\'a pas pu se charger. Recharge la page pour réessayer.'));
}
