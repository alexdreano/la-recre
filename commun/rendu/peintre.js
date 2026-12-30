// Qui dessine ? WebGL par Three.js (version « JS allégé »), ou le moteur Rust s'il a été branché avant le jeu par `theatre.js`. Le jeu, lui, ne voit pas la différence : mêmes scènes, mêmes caméras.
//   peintre.rust      le moteur branché, ou rien
//   creerRendu(o)     ce que `new THREE.WebGLRenderer(o)` rendait
//   m.userData.rust   sur une matière à programme propre : le nom de son programme Rust et ses réglages (voir theatre.js)
import { WebGLRenderer } from 'three';
import { peintre } from './branche.js';
export { peintre };
export const creerRendu = o => peintre.rust ? peintre.rust.rendu() : new WebGLRenderer(o);
/** dit au moteur Rust comment dessiner une matière ; sans effet sur Three.js. Rend la matière */
export const enRust = (m, programme, o = {}) => { m.userData.rust = { programme, ...o }; return m; };
