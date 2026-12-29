import { lancer } from './cadre.js';

// ?moteur=rust : le même jeu dans le moteur Rust (rust/jeu.js), au bord de mer. Sans WebGPU, ou à la moindre erreur, le jeu en JavaScript prend le relais
let start; if (/[?&]moteur=rust/.test(location.search)) try { start = await (await import('./rust/jeu.js')).preparer(document.querySelector('#scene')); document.documentElement.dataset.moteur = 'rust'; } catch (e) { document.documentElement.dataset.panne = String(e?.message || e).slice(0, 200); console.warn('Paf : moteur Rust indisponible, jeu en JavaScript.', e); }
start ||= (await import('./jeu.js')).start;

// Commandes tactiles : renvoie une fonction appelée à chaque image (true : partie en cours).
lancer(start, 'padel', ({ pad, button, stick, dirs, follow }) => {
  const s = stick(pad), etat = {}; button(pad, 'b1', 'Frapper', 'Space'); button(pad, 'b2', 'Lob', 'KeyF');
  return on => follow(etat, on ? dirs(s, .25) : '');
});
