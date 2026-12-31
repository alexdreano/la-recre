import { etape } from '../../commun/rendu/attente.js';
import { lancer } from './cadre.js';
import { envoyer } from './mesure.js';
import { version, annoncer } from './version.js';
import { voulu } from '../../commun/rendu/choix.js';

// ?moteur=rust, le choix fait dans la liste des jeux, ou la page games/paf-rust/ : le même jeu dans le moteur Rust (rust/jeu.js), avec les quatre mêmes lieux. Sans WebGPU, ou à la moindre erreur, le jeu en JavaScript prend le relais
etape(.125); let start; if (voulu('js') === 'rust') try { start = await (await import('./rust/jeu.js')).preparer(document.querySelector('#scene')); document.documentElement.dataset.moteur = 'rust'; } catch (e) { document.documentElement.dataset.panne = String(e?.message || e).slice(0, 600); if (version === 'rust') envoyer('erreur'); console.warn('Paf : moteur Rust indisponible, jeu en JavaScript.', e); }
start ||= (await import('./jeu.js')).start;

annoncer();

// Commandes tactiles : renvoie une fonction appelée à chaque image (true : partie en cours).
lancer(start, 'padel', ({ pad, button, stick, dirs, follow }) => {
  const s = stick(pad), etat = {}; button(pad, 'b1', 'Frapper', 'Space'); button(pad, 'b2', 'Lob', 'KeyF');
  return on => follow(etat, on ? dirs(s, .25) : '');
});
