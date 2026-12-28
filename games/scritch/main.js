import { lancer } from './cadre.js';
import { start } from './jeu.js';

// Au doigt, on touche directement la table : pas de boutons de commande.
lancer(start, 'scritch', ({ pad }) => { pad.style.display = 'none'; return () => { }; });
