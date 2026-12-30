import { lancer } from './cadre.js';
import { choisirMoteur } from '../../commun/rendu/version.js';

// Dessiné par le moteur Rust (commun/rendu/theatre.js) ; ?moteur=js, ou le choix fait dans la liste des jeux, garde Three.js. Sans WebGPU, ou à la moindre erreur, Three.js dessine
await choisirMoteur({ jeu: 'clac', betes: { souris: 'biscotte', tamia: 'cacahuete', lapin: 'nougat', cochon: 'tartine', neige: 'flocon', raton: 'reglisse', koala: 'roupille', roux: 'paprika', renard: 'filou' }, attente: 'On mélange les cartes' });
const { start } = await import('./jeu.js');

// tout se joue du doigt sur les cartes et sur la table : pas de bouton de plus
lancer(start, 'clac', () => null);
