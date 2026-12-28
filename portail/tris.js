// Les tris et les filtres des jeux, partagés par la page simple et par la table de cubes.
import { idDe, joues, quand, favoris } from './carnet.js';
const ASSEZ = 10; // en dessous, un classement ne veut rien dire
export const TRIS = { choix: 'Notre choix', joues: 'Les plus joués', relance: 'Ceux qu\'on relance', nouveaux: 'Nouveautés', explores: 'Joués récemment', hasard: 'Au hasard' };
export const FILTRES = { tous: 'Tous', favoris: 'Favoris', deja: 'Déjà explorés', pas: 'Pas encore' };
const parties = (C, p) => C?.jeux?.[idDe(p)]?.parties || 0, semaine = (C, p) => C?.semaine?.[idDe(p)] || {};
export const nombre = (C, p) => { const n = parties(C, p); return n >= ASSEZ ? n.toLocaleString('fr-FR') + ' parties' : ''; };
const range = (L, f) => L.map((p, i) => [p, f(p), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(x => x[0]);
export function trier(P, cle, C) {
  if (cle === 'joues') { const s = P.filter(p => (semaine(C, p).parties || 0) >= ASSEZ).length >= 3; return range(P, p => s ? (semaine(C, p).parties || 0) + parties(C, p) / 1e7 : parties(C, p)); }
  if (cle === 'relance') return range(P, p => { const s = semaine(C, p); return s.premieres >= 5 ? s.suivies / s.premieres : 0; });
  if (cle === 'nouveaux') return range(P, p => Date.parse(p.ajoute) || 0);
  if (cle === 'explores') { const J = joues(); return range(P, p => quand(idDe(p)) || (J.has(idDe(p)) ? 1 : 0)); }
  if (cle === 'hasard') { const L = [...P]; for (let i = L.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; }
  const F = favoris(); return [...P.filter(p => F.has(idDe(p))), ...P.filter(p => !F.has(idDe(p)))]; // d'origine, les favoris passent devant
}
export function filtrer(P, f) { if (f === 'favoris') { const F = favoris(); return P.filter(p => F.has(idDe(p))); } if (f !== 'deja' && f !== 'pas') return P; const J = joues(); return P.filter(p => J.has(idDe(p)) === (f === 'deja')); }
// Les cinq derniers arrivés, d'après la date « ajoute » de projets.json : un jeu publié prend la première place et le plus ancien sort. Puis les trois plus joués, ou trois idées tant que les chiffres ne disent rien de sûr.
export const NEUFS = 5, nouveautes = P => trier(P, 'nouveaux').slice(0, NEUFS);
export function vitrine(P, C) {
  const T = trier(P, 'joues', C).slice(0, 3), sur = T.every(p => parties(C, p) >= ASSEZ || (semaine(C, p).parties || 0) >= ASSEZ), nouveaux = nouveautes(P);
  return { sur, nouveaux, haut: sur ? T : P.filter(p => !nouveaux.includes(p)).slice(0, 3) };
}
// Les chiffres, gardés le temps de la visite : la page suivante s'affiche sans attendre
let enCours = null;
export function chiffresGardes() { try { return JSON.parse(sessionStorage.getItem('recre:chiffres')); } catch { return null; } }
export function chiffres() { return enCours ||= import('./donnees.js').then(m => m.lireChiffres('/accueil')).then(C => { try { sessionStorage.setItem('recre:chiffres', JSON.stringify(C)); } catch { /* stockage indisponible */ } return C; }).catch(() => { enCours = null; return null; }); }
