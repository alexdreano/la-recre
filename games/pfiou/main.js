import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// La page games/pfiou-rust/, ou ?moteur=rust : les mêmes règles, dessinées par le moteur Rust (commun/rendu/theatre.js). Sans WebGPU, ou à la moindre erreur, Three.js dessine
await choisirMoteur({ jeu: 'pfiou', betes: {}, attente: 'Pfiou' });
const { start } = await import('./jeu.js');

// Au doigt, on touche la case où aller ou on glisse dans une direction : aucun bouton de direction à ajouter.
lancer(start, 'pfiou', () => null);
