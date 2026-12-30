// Les tris et les filtres des jeux, partagés par la page simple et par la table de cubes.
import { idDe, joues, quand, favoris } from './carnet.js';
const ASSEZ = 10; // en dessous, un classement ne veut rien dire
export const TRIS = { choix: 'Notre choix', joues: 'Les plus joués', relance: 'Ceux qu\'on relance', nouveaux: 'Nouveautés', explores: 'Joués récemment', hasard: 'Au hasard' };
export const FILTRES = { tous: 'Tous', favoris: 'Favoris', deja: 'Déjà explorés', pas: 'Pas encore' };
// Le moteur : « Tous » ouvre chaque jeu dans celui qu'il préfère (le premier de `moteurs` dans projets.json ; rien : JavaScript). Choisir JavaScript ou Rust ne montre que les jeux qui l'ont, et les ouvre avec. Lu par commun/rendu/choix.js
export const MOTEURS = { '': 'Tous', js: 'JavaScript', rust: 'Rust' }, moteursDe = p => p.moteurs || ['js'];
export const moteur = () => { let m; try { m = localStorage.getItem('recre:moteur'); } catch { /* stockage indisponible */ } return MOTEURS[m] ? m : ''; };
export function choisirMoteur(m) { try { m ? localStorage.setItem('recre:moteur', m) : localStorage.removeItem('recre:moteur'); } catch { /* stockage indisponible */ } }
export const duMoteur = P => { const m = moteur(); return m ? P.filter(p => moteursDe(p).includes(m)) : P; }, moteurDe = p => { const L = moteursDe(p), m = moteur(); return L.includes(m) ? m : L[0]; };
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
export function filtrer(P, f) { P = duMoteur(P); if (f === 'favoris') { const F = favoris(); return P.filter(p => F.has(idDe(p))); } if (f !== 'deja' && f !== 'pas') return P; const J = joues(); return P.filter(p => J.has(idDe(p)) === (f === 'deja')); }
// Les cinq derniers arrivés, d'après la date « ajoute » de projets.json : un jeu publié prend la première place et le plus ancien sort.
export const NEUFS = 5, nouveautes = P => trier(P, 'nouveaux').slice(0, NEUFS);
// Notre sélection : l'ordre de projets.json, sans répéter les nouveautés
export function vitrine(P, n = 6) { const nouveaux = nouveautes(P); return { nouveaux, haut: P.filter(p => !nouveaux.includes(p)).slice(0, n) }; }
// Les chiffres, gardés le temps de la visite : la page suivante s'affiche sans attendre
let enCours = null;
export function chiffresGardes() { try { return JSON.parse(sessionStorage.getItem('recre:chiffres')); } catch { return null; } }
export function chiffres() { return enCours ||= import('./donnees.js').then(m => m.lireChiffres('/accueil')).then(C => { try { sessionStorage.setItem('recre:chiffres', JSON.stringify(C)); } catch { /* stockage indisponible */ } return C; }).catch(() => { enCours = null; return null; }); }
