// Affiche une carte par projet décrit dans projets.json.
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
  vue.append(img); c.append(vue, mots);
  return c;
}

try {
  const r = await fetch('projets.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error(r.status);
  const projets = await r.json();
  const montrer = type => {
    grille.replaceChildren(...projets.filter(p => !type || p.type === type).map(carte));
    for (const b of filtres.children) b.setAttribute('aria-pressed', b.dataset.type === type);
  };
  // Les filtres n'apparaissent que s'il y a plusieurs types de projets.
  const types = [...new Set(projets.map(p => p.type))];
  if (types.length > 1) {
    filtres.hidden = false;
    for (const t of ['', ...types]) { const b = el('button', '', t ? NOMS[t] || t : 'Tout'); b.type = 'button'; b.dataset.type = t; b.onclick = () => montrer(t); filtres.append(b); }
  }
  montrer('');
} catch (e) {
  console.error(e);
  grille.replaceChildren(el('p', 'note', 'La liste des jeux n\'a pas pu se charger. Recharge la page pour réessayer.'));
}
