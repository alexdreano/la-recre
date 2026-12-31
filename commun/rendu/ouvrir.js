// Ouvre un jeu écrit en Rust, ou dit simplement pourquoi il ne peut pas s'ouvrir ici.
//   const start = await ouvrirJeu(module, tactile)      module : ce qui importe le jeu.js du jeu, qui offre `preparer(racine, tactile)`, qui rend la fonction `start` du jeu une fois sa première image dessinée
import { journal } from './moteur.js';
import { annoncer } from './version.js';
import { partir } from './attente.js';
const H = document.documentElement;
export async function ouvrirJeu(jeu, tactile, patience = 90000) {
  let minuteur; try { const trop = new Promise((_, non) => { minuteur = setTimeout(non, patience, new Error('trop long')); }); const start = await Promise.race([jeu().then(m => m.preparer(document.querySelector('#scene') || document.body, tactile)), trop]); H.dataset.moteur = 'rust'; annoncer(); return start; }
  catch (e) { H.dataset.panne = `${e?.message || e} ${journal()}`.slice(0, 600); console.warn('Le jeu ne peut pas démarrer.', e); return refuser; } finally { clearTimeout(minuteur); }
}
// l'écran montré quand le moteur ne tourne pas : même contrat que le jeu, sans partie à jouer
function refuser(root, { done }) {
  const panne = H.dataset.panne || '', vieux = /WebGPU|gpu absent|WebGL/i.test(panne), ui = document.createElement('div'), b = (code, t, p) => `<button type="button" data-touche="${code}"${p ? ' class="main"' : ''}>${t}</button>`; ui.className = 'jeu refus'; ui.dataset.st = 'load';
  ui.innerHTML = `<div class="panneau"><div class="carte"><h2>${vieux ? 'Pas sur cet appareil' : 'Oh, ça coince'}</h2><p>${vieux ? 'Ce jeu demande un appareil ou un navigateur plus récent. Mets-le à jour, ou essaie ailleurs.' : 'Le jeu n\'a pas réussi à démarrer. Recharge la page pour réessayer.'}</p><p class="go">${vieux ? '' : b('KeyR', 'Réessayer', 1)}${b('Escape', 'La Récré', vieux)}</p></div></div>`; root.append(ui); partir();
  const kd = e => { if (e.code === 'Escape') done({}); else if (e.code === 'KeyR') location.reload(); }; addEventListener('keydown', kd); return { bilan: () => ({}), etat: () => 'load', pause() { }, reprendre() { }, sonNeuf() { }, destroy() { removeEventListener('keydown', kd); ui.remove(); }, dbg: { vis: {} } };
}
