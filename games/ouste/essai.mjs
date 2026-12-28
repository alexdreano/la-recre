// node games/ouste/essai.mjs : des robots jouent le chapitre des milliers de fois, pour régler la difficulté.
import { equipe, grandir, Combat, RENCONTRES } from './regles.js';
const N = 3000, taux = (a) => a.map(x => (x * 100 / N).toFixed(0) + ' %').join('  ');
// adresse : chance de réussir l'anneau ; tete : chance de choisir le bon geste
for (const [nom, adresse, tete] of [['débutant', .15, .35], ['enfant à l’aise', .45, .75], ['habile', .8, 1]]) {
  const g = [0, 0, 0], tours = [0, 0, 0]; for (let p = 0; p < N; p++) { const E = equipe(); for (let n = 0; n < RENCONTRES.length; n++) { const C = new Combat(E, n); let t = 0; const an = () => Math.random() < adresse ? (Math.random() < .5 ? 2 : 1) : 0; while (!C.fini && t++ < 300) { const a = C.suivant(); if (a.heros) { const c = Math.random() < tete ? C.conseil(a) : { g: a.base, cible: C.grognons[Math.random() * C.grognons.length | 0] }; C.jouer(a, c.g, c.cible, an()); } else { const q = C.preparer(a); if (!q.repos) { C.subir(q, an()); C.changer(a); } } } tours[n] += t; if (C.fini === 'gagne') g[n]++; grandir(E); } }
  console.log(nom.padEnd(16), 'victoires :', taux(g), ' | tours :', tours.map(x => (x / N).toFixed(0)).join(' '));
}
