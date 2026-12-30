import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js prend le relais
await choisirMoteur({ jeu: 'fonce' });
const { start } = await import('./jeu.js');

// Commandes tactiles : on glisse le doigt n'importe où, à gauche, à droite, en haut ou en bas ; un petit appui fait sauter.
lancer(start, 'fonce', ({ pad, press }) => {
  const z = document.createElement('div'); z.className = 't-full'; pad.append(z); let x = 0, y = 0, t = 0, id = null, fait = '';
  const env = c => { for (const n of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(n, { code: c, key: '', cancelable: true })); };
  press(z, e => { id = e.pointerId; x = e.clientX; y = e.clientY; t = performance.now(); fait = ''; }, e => { if (e.pointerId !== id) return; id = null; if (!fait && e.type === 'pointerup' && performance.now() - t < 260) env('ArrowUp'); }, e => {
    if (e.pointerId !== id) return; const dx = e.clientX - x, dy = e.clientY - y, l = Math.max(Math.abs(dx), Math.abs(dy)); if (l < 22) return; const c = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : dy > 0 ? 'ArrowDown' : 'ArrowUp';
    if (c === fait && l < 90) return; fait = c; x = e.clientX; y = e.clientY; env(c); // un seul geste peut enchaîner deux mouvements
  });
});
