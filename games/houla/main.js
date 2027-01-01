import { lancer } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./rust/jeu.js'));

// Commande tactile : la manette se pose sous le pouce, partout sur l'écran, et penche le plateau
lancer(start, 'houla', ({ pad, jeu, stick }) => {
  if (!jeu.dbg.viser) return; const s = stick(pad); pad.querySelector('.t-zone').classList.add('t-full'); let avant = false;
  return on => { const oui = on && s.on; if (oui || avant) jeu.dbg.viser(oui ? s.x : 0, oui ? s.y : 0); avant = oui; };
});
