// Le carnet du joueur : jeux ouverts, records et secrets. Tout reste dans son navigateur, rien n'est envoyé.
const lire = (k, d = null) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, ecrire = (k, v) => { try { localStorage.setItem(k, v); } catch { /* stockage indisponible */ } };
const objet = k => { try { return JSON.parse(lire(k, '{}')) || {}; } catch { return {}; } };
export const idDe = p => p.lien.replace(/^games\/|\/$/g, ''); // « games/hop/ » → « hop »
const ANCIENS = { paf: 'padel', patatras: 'skate' }; // préfixes d'avant leur changement de nom

export function vu(id) { const V = objet('recre:vus'); V[id] = { n: (V[id]?.n || 0) + 1, t: Date.now() }; ecrire('recre:vus', JSON.stringify(V)); }
export function record(id) { // le meilleur score gardé par le jeu, ou null
  const c = ANCIENS[id] || id; let v = +lire(c + ':record') || null;
  if (id === 'vroum') try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^vroum:record/.test(k)) { const t = +localStorage.getItem(k); if (t > 0 && (!v || t < v)) v = t; } } } catch { /* stockage indisponible */ }
  return v;
}
export function joues() { // les jeux déjà ouverts : d'ici, ou reconnus à la sauvegarde qu'ils ont laissée
  const V = objet('recre:vus'), S = new Set(Object.keys(V)), noms = { padel: 'paf', skate: 'patatras', girlz: 'froufrou', grenouille: 'plouf' };
  try { for (let i = 0; i < localStorage.length; i++) { const m = /^([a-z]+)[:-]/.exec(localStorage.key(i)); if (m && m[1] !== 'recre') S.add(noms[m[1]] || m[1]); } } catch { /* stockage indisponible */ }
  return S;
}
// Les favoris, dans l'ordre où ils ont été choisis
export const favoris = () => { try { const L = JSON.parse(lire('recre:favoris', '[]')); return new Set(Array.isArray(L) ? L : []); } catch { return new Set(); } };
export function basculerFavori(id) { const S = favoris(), oui = !S.delete(id); if (oui) S.add(id); ecrire('recre:favoris', JSON.stringify([...S])); dispatchEvent(new CustomEvent('favoris', { detail: { id, oui } })); return oui; }
addEventListener('storage', e => { if (e.key === 'recre:favoris') dispatchEvent(new CustomEvent('favoris', { detail: {} })); }); // un autre onglet
export const quand = id => objet('recre:vus')[id]?.t || 0;

// Les secrets : `ou` dit dans quelle version du site ils se cachent, `piste` ce que le carnet laisse deviner
export const SECRETS = {
  cloche: { nom: 'La cloche', ou: 'simple', piste: 'Les lettres du titre aiment qu\'on insiste, à l\'accueil.' },
  escargot: { nom: 'Le promeneur', ou: 'simple', piste: 'Cherche un animal qui porte sa maison.' },
  averse: { nom: 'L\'averse', ou: 'simple', piste: 'Tout en bas des pages, une phrase attend trois petits coups.' },
  perdu: { nom: 'Hors de la cour', ou: 'simple', piste: 'Va là où il n\'y a rien.' },
  fete: { nom: 'Le bon mot', ou: 'cubes', piste: 'Sept lettres à toucher, dans le bon ordre.' },
  tour: { nom: 'L\'architecte', ou: 'cubes', piste: 'Quatre cubes l\'un sur l\'autre.' },
  toupie: { nom: 'Le tournis', ou: 'cubes', piste: 'Une toupie peut toujours tourner plus vite.' },
  course: { nom: 'L\'escargot pressé', ou: 'cubes', piste: 'Il court quand on le chatouille. Cinq fois, il exagère.' },
  seisme: { nom: 'Le tremblement', ou: 'cubes', piste: 'Tape sur la table, encore et encore.' },
  artiste: { nom: 'L\'artiste', ou: 'cubes', piste: 'Un crayon posé sur une table, ça sert à quoi ?' },
  cachottier: { nom: 'Le cachottier', ou: 'cubes', piste: 'Appuie longtemps sur les cubes : ils ont un dos.' },
  nuit: { nom: 'Le noctambule', ou: 'cubes', piste: 'Fais passer une journée entière.' },
};
export const secrets = () => objet('recre:secrets');
let ferme = 0;
export function trouver(id) { // rend vrai la première fois
  const S = secrets(); if (!SECRETS[id] || S[id]) return false; S[id] = Date.now(); ecrire('recre:secrets', JSON.stringify(S));
  let a = document.querySelector('#annonce'); if (!a) { a = document.createElement('div'); a.id = 'annonce'; a.setAttribute('role', 'status'); a.innerHTML = '<i>★</i><span><b></b><span></span></span>'; document.body.append(a); void a.offsetWidth; }
  a.querySelector('b').textContent = SECRETS[id].nom; a.querySelector('span span').textContent = `Secret trouvé, ${Object.keys(S).filter(k => SECRETS[k]).length} sur ${Object.keys(SECRETS).length}`;
  requestAnimationFrame(() => a.classList.add('la')); clearTimeout(ferme); ferme = setTimeout(() => a.classList.remove('la'), 3800); dispatchEvent(new Event('secret')); return true;
}
export const mode = () => new URLSearchParams(location.search).get('mode') || lire('recre:mode', 'simple'), garderMode = m => ecrire('recre:mode', m);
// les jeux gardés par le site partent aussi (sw.js) ; pas ceux de l'application installée
export function toutEffacer() { try { localStorage.clear(); } catch { /* stockage indisponible */ } globalThis.caches?.open('recre-1').then(async C => { if (!(await C.keys()).some(r => r.url.endsWith('/reserve/actif.json'))) await caches.delete('recre-1'); }).catch(() => { }); }
