import { lancer, tactile } from './cadre.js';
import { ouvrirJeu } from '../../commun/rendu/ouvrir.js';

const start = await ouvrirJeu(() => import('./jeu.js'), tactile);

// Au doigt, on touche directement la table : pas de boutons de commande.
lancer(start, 'scritch', ({ pad }) => { pad.style.display = 'none'; return () => { }; });
