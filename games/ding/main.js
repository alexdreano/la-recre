import { lancer, touche } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
await choisirMoteur({ jeu: 'ding', poussieres: { loin: 38 } });
const { start } = await import('./jeu.js');

// Commandes tactiles : chaque moitié de l'écran est un batteur. Bille au départ : on appuie pour tendre le ressort, on relâche pour lancer.
lancer(start, 'ding', ({ pad, jeu, press }) => {
  for (const [cote, code] of [['g', 'ArrowLeft'], ['d', 'ArrowRight']]) {
    const z = document.createElement('div'); z.className = 'dg-moitie ' + cote; z.innerHTML = '<i></i>'; pad.append(z); const doigts = new Set(); let tire = false;
    press(z, e => { doigts.add(e.pointerId); if (doigts.size > 1) return; touche(code); if (jeu.dbg.attend()) { tire = true; touche('Space'); } }, e => { doigts.delete(e.pointerId); if (doigts.size) return; touche(code, 'keyup'); if (tire) { tire = false; touche('Space', 'keyup'); } });
  }
});
