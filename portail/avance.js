// Pendant qu'on choisit un jeu, l'appareil prépare ceux de la liste : au premier lancement, ils s'ouvrent comme les fois suivantes (voir commun/rendu/avance.js). Seulement dans Safari et l'application iPhone, où cette préparation est longue ; ailleurs, elle ne prend presque rien.
import { avancerTous, presser, lente } from '../commun/rendu/avance.js';
import { tactile } from '../commun/rendu/doigt.js';
import { idDe, joues } from './carnet.js';
export function preparerJeux(P, { natif = false } = {}) {
  if (!navigator.gpu || !lente) return; const jeu = u => /games\/([\w-]+)\//.exec(u || '')?.[1], J = joues(), L = [...P].sort((a, b) => J.has(idDe(b)) - J.has(idDe(a))).map(p => jeu(p.lien)).filter(Boolean); // ceux qu'on a déjà joués d'abord
  addEventListener('pointerdown', e => { const j = jeu(e.target.closest?.('a[href]')?.getAttribute('href')); if (j) presser(j); }, { passive: true, capture: true });
  setTimeout(() => avancerTous(natif ? L : L.slice(0, 8), tactile || matchMedia('(pointer: coarse)').matches), 2500); // la page d'abord
}
