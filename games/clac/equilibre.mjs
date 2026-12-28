// « Clac » : des robots jouent des milliers de matchs. À lancer après tout changement de cartes.js ou de regles.js : node games/clac/equilibre.mjs
// Contrôle : chaque chamaillerie finit, aucune carte n'écrase les autres, les joueurs sont de plus en plus coriaces, et tout le jeu se termine.
import { CARTES, JOUEURS, DEPART, PAQUET, SURPRISES, MELANGE } from './cartes.js';
import { DOREES } from './dorees.js';
import { Match, REG, conseil, composer, hasard, muscle, muscleCoupe, tirerCoupe, ranger } from './regles.js';
import assert from 'node:assert';
const N = +process.argv[2] || 400, r = hasard(7), pc = v => Math.round(v * 100) + ' %';
assert.equal(DEPART.length + JOUEURS.length * 2, Object.keys(CARTES).length); assert.equal(new Set([...DEPART, ...JOUEURS.flatMap(j => j.prix)]).size, Object.keys(CARTES).length); for (const j of JOUEURS) { assert.equal(new Set(j.paquet).size, PAQUET); for (const id of [...j.paquet, ...j.prix]) assert(CARTES[id], id); }
const durees = []; let manches = 0;
function jouer(paquet, adv, m, ruse, graine, plus = {}) {
  const M = new Match({ paquet, adv, muscle: m, graine, ...plus }), ra = hasard(graine + 1); while (M.gagnant < 0) { M.ouvrir(); while (M.reste) M.prendre(M.main.indexOf(conseil(M.eq[0], M.main, ruse, ra))); if (ruse > .4 && M.surprise !== 'confiture') ranger(M.eq[0]); const C = M.combat(ruse); let n = 0; while (!C.fini) { C.pas(); if (++n > 60 / REG.pas) throw new Error('chamaillerie sans fin : ' + JSON.stringify(M.eq)); } for (const u of C.u) assert(Number.isFinite(u.pv) && u.pv <= u.max + .01); durees.push(C.t); M.finir(C.gagnant); manches++; } return M.gagnant === 0;
}
// 1. chaque carte, dans des paquets tirés au hasard des deux côtés
const g = {}, n = {}, T = Object.keys(CARTES); for (const id of T) g[id] = n[id] = 0;
for (let e = 0; e < N * 20; e++) { const a = [...T].sort(() => r() - .5).slice(0, PAQUET), b = [...T].sort(() => r() - .5).slice(0, PAQUET), w = jouer(a, { paquet: b, ruse: .9 }, 1, .9, r() * 1e9 | 0); for (const id of a) { n[id]++; g[id] += w; } for (const id of b) { n[id]++; g[id] += !w; } }
const L = T.map(id => [id, g[id] / n[id]]).sort((a, b) => b[1] - a[1]); console.log('Cartes :', L.map(([id, v]) => `${id} ${pc(v)}`).join(', '));
for (const [id, v] of L) if (v < .42 || v > .585) { console.error(`✗ ${id} déséquilibre le jeu (${pc(v)})`); process.exitCode = 1; }
// chaque carte dorée : un vrai plus, sans que ses deux pouvoirs soient trop différents
{ const M = 1600, faible = [], D = {}; for (const id of T) { D[id] = [0, 1, 2].map(o => { const q = hasard(id.length * 97 + id.charCodeAt(0)); let w = 0; for (let e = 0; e < M; e++) { const tir = () => { const L = [...T]; for (let i = L.length - 1; i; i--) { const j = q() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; }, a = [id, ...tir().filter(x => x !== id).slice(0, PAQUET - 1)], b = tir().slice(0, PAQUET); w += jouer(a, { paquet: b, ruse: .9 }, 1, .9, q() * 1e9 | 0, { dorees: o ? { [id]: o } : {} }); } return w / M; }); const [z, a, b] = D[id]; if (a - z < -.005 || b - z < -.005 || a - z > .16 || b - z > .16 || Math.abs(a - b) > .11) faible.push(id); }
  console.log('Dorées, gain de chacun des deux pouvoirs :', T.map(id => `${id} ${D[id].slice(1).map(v => ((v - D[id][0]) * 100).toFixed(0)).join('/')}`).join(', ')); for (const id of T) assert.equal(DOREES[id]?.length, 2, id); if (faible.length) { console.error('✗ cartes dorées à revoir : ' + faible.join(', ')); process.exitCode = 1; } }
// 2. chaque joueur, avec les cartes qu'on possède en arrivant chez lui ; un petit qui choisit presque au hasard, puis un malin
const avoir = j => [...DEPART, ...JOUEURS.slice(0, j).map((q, i) => q.prix[i % 2])], taux = (j, ruse, b = 0, p = 0) => { let w = 0; for (let e = 0; e < N; e++) w += jouer(j || ruse > .3 ? (ruse > .3 ? composer(avoir(j), r) : [...avoir(j)].sort(() => r() - .5).slice(0, PAQUET)) : DEPART, JOUEURS[j], muscle(j, b, p), ruse, r() * 1e9 | 0); return w / N; };
console.log('Joueur          petit   malin   malin, 3e revanche'); const pet = [], mal = []; JOUEURS.forEach((q, j) => { pet[j] = taux(j, .15); mal[j] = taux(j, .95); console.log(q.nom.padEnd(16), pc(pet[j]).padEnd(7), pc(mal[j]).padEnd(7), pc(taux(j, .95, 3))); });
if (pet[0] < .75) { console.error('✗ le premier joueur est trop dur pour un débutant'); process.exitCode = 1; } if (mal.some(v => v < .3)) { console.error('✗ un joueur est presque imbattable'); process.exitCode = 1; } if (mal[8] > mal[0]) { console.error('✗ le dernier joueur est plus facile que le premier'); process.exitCode = 1; }
// 3. tout le jeu : combien de matchs pour battre les neuf
const essais = ruse => { let s = 0; for (let e = 0; e < N / 8; e++) for (let j = 0; j < 9; j++) { let p = 0; while (!jouer(composer(avoir(j), r), JOUEURS[j], muscle(j, 0, p), ruse, r() * 1e9 | 0)) p++; s += p + 1; } return s / (N / 8); };
// 4. la Grande Coupe, avec les cartes gagnées, à différents moments du jeu
const coupe = (n, ruse, g) => { let w = 0; for (let e = 0; e < N; e++) { let ok = 1; tirerCoupe([...Array(n).keys()], r).forEach((j, k) => { ok &&= jouer(composer(avoir(n), r), JOUEURS[j], muscleCoupe(k, g), ruse, r() * 1e9 | 0); }); w += ok; } return w / N; };
console.log(`Gagner la coupe : ${pc(coupe(4, .4, 0))} au début pour un joueur moyen, ${pc(coupe(9, .4, 0))} avec toutes les cartes ; ${pc(coupe(9, .95, 0))} pour un malin, ${pc(coupe(9, .95, 10))} après dix coupes.`);
console.log(`Battre les neuf : ${essais(.95).toFixed(1)} matchs pour un malin, ${essais(.4).toFixed(1)} pour un joueur moyen.`); durees.sort((a, b) => a - b); console.log(`Chamailleries : ${durees[durees.length / 2 | 0].toFixed(1)} s d'ordinaire, ${durees[durees.length * .99 | 0].toFixed(1)} s au plus long (1 sur 100), sur ${manches} manches.`); if (!process.exitCode) console.log('✓ tout est équilibré');
for (const j of JOUEURS) assert(SURPRISES[j.table], j.id); for (const x of MELANGE) assert(SURPRISES[x], x);
