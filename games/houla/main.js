import { lancer } from './cadre.js';
import { journal } from '../../commun/rendu/moteur.js';

// Houla ! n'existe que dans le moteur Rust (rust/jeu.js) : il n'y a pas de version JavaScript. Là où il ne peut pas tourner, on le dit simplement
let start; const H = document.documentElement;
try { let minuteur; const trop = new Promise((_, non) => { minuteur = setTimeout(non, 90000, new Error('trop long')); }); try { start = await Promise.race([import('./rust/jeu.js').then(m => m.preparer()), trop]); } finally { clearTimeout(minuteur); } H.dataset.moteur = 'rust'; }
catch (e) { H.dataset.panne = `${e?.message || e} ${journal()}`.slice(0, 600); console.warn('Houla ! ne peut pas démarrer.', e); ({ start } = await import('./refus.js')); }

// Commande tactile : la manette se pose sous le pouce, partout sur l'écran, et penche le plateau
lancer(start, 'houla', ({ pad, jeu, stick }) => {
  if (!jeu.dbg.viser) return; const s = stick(pad); pad.querySelector('.t-zone').classList.add('t-full'); let avant = false;
  return on => { const oui = on && s.on; if (oui || avant) jeu.dbg.viser(oui ? s.x : 0, oui ? s.y : 0); avant = oui; };
});
