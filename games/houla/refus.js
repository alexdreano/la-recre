// L'écran montré quand le moteur ne peut pas tourner ici : navigateur sans WebGPU, le plus souvent. Même contrat que le jeu, sans partie à jouer.
import { E, bouton } from './cadre.js';
import { partir } from '../../commun/rendu/attente.js';
export function start(root, { done }) {
  const panne = document.documentElement.dataset.panne || '', vieux = /WebGPU|gpu absent/i.test(panne), ui = E('jeu houla refus', `<div class="panneau"><div class="carte"><h2 class="phrase">${vieux ? 'La bille ne roule pas ici' : 'La bille s\'est coincée'}</h2><p>${vieux ? 'Ce jeu demande un navigateur plus récent. Mets-le à jour, ou essaie sur un autre appareil.' : 'Le jeu n\'a pas réussi à démarrer. Recharge la page pour réessayer.'}</p><p class="go">${vieux ? '' : bouton('KeyR', 'Réessayer', 'R', 1)}${bouton('Escape', 'La Récré', 'Échap', vieux)}</p></div></div>`);
  ui.dataset.st = 'load'; root.append(ui); partir(); const kd = e => { if (e.code === 'Escape') done({}); else if (e.code === 'KeyR') location.reload(); }; addEventListener('keydown', kd);
  return { bilan: () => ({}), etat: () => 'load', pause() { }, reprendre() { }, sonNeuf() { }, destroy() { removeEventListener('keydown', kd); ui.remove(); }, dbg: { vis: {} } };
}
