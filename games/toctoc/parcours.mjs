// Vérifie les règles de Toc Toc : node games/toctoc/parcours.mjs
import { Ile, ILES, ELEMENTS, HABITANTS, TOUS, FAMILLES, N, TEINTES, niv, habitantsDe } from './regles.js';
let g = 7; const h = n => { g = g * 16807 % 2147483647; return g % n; }, faux = [], dire = (ok, m) => { if (!ok && faux.length < 30) faux.push(m); }, K = Object.keys(ELEMENTS), etat = I => JSON.stringify(I.c);
dire(FAMILLES.flatMap(f => f[1]).sort().join() === [...K].sort().join(), 'une famille oublie un élément');
for (const k of K) dire(Object.values(HABITANTS).some(a => a.veut[k] || a.aime.includes(k)), `${k} ne sert à aucun animal`);
for (const a of TOUS) for (const k of HABITANTS[a].aime) dire(ELEMENTS[k], `${a} aime ${k}, inconnu`);

const coherent = (I, ou) => { for (let i = 0; i < N * N; i++) { const c = I.c[i], E = ELEMENTS[c.k]; dire(c.h >= 0 && c.h <= 3 && (!c.s || c.h), `${ou} : sol impossible`); if (!c.k) { dire(!c.n && !c.c, `${ou} : case vide mal rangée`); continue; } dire(c.n >= 1 && c.n <= (E.max || 1) && c.c >= 0 && c.c < TEINTES, `${ou} : ${c.k} de taille ${c.n}`); if (!E.eau) dire(c.h && !c.s, `${ou} : ${c.k} dans l'eau`); if (E.eau === 2) dire(I.mouille(i), `${ou} : bateau au sec`); if (c.k === 'maison' && I.porte(i) >= 0) { const v = I.c[I.voisin(i, I.porte(i))]; dire(!v || v.k !== 'maison' || niv(v) !== niv(c), `${ou} : porte dans un mur`); } } };

// 1. des milliers de gestes au hasard : tout reste cohérent, tout s'annule exactement, tout se relit
let gestes = 0;
for (let p = 0; p < 160; p++) {
  const id = Object.keys(ILES)[p % 4], I = Ile.neuve(id), pas = [etat(I)]; coherent(I, id);
  for (let q = 0; q < 220; q++) {
    const i = h(N * N), t = h(100); let ok; if (t < 72) ok = I.poser(i, K[h(K.length)], h(TEINTES)); else if (t < 84) ok = I.enlever(i); else if (t < 94) ok = I.deplacer(i, h(N * N)); else { I.debut(); for (let r = 0; r < 5; r++) I.poser((i + r) % (N * N), 'chemin'); I.fin(); ok = etat(I) !== pas.at(-1); }
    dire(ok === (etat(I) !== pas.at(-1)), `${id} : geste mal annoncé`); if (ok) { pas.push(etat(I)); gestes++; }
    if (q % 11 === 0) { const L = I.prets(); if (L.length) { const a = L[h(L.length)]; dire(I.accueillir(a), 'accueil refusé'); } I.loger(); const nb = new Map(); for (const g of I.gens) if (g.l >= 0) nb.set(g.l, (nb.get(g.l) || 0) + 1); for (const [i, n] of nb) dire(n <= (I.c[i].k === 'maison' ? I.c[i].n : I.c[i].k === 'phare' ? 2 : 1), `logis ${i} trop plein`); }
  } coherent(I, id);
  I.loger(); const L = Ile.lire(I.ecrire(), id); dire(L && etat(L) === etat(I) && L.gens.length === I.gens.length && L.ecrire() === I.ecrire(), `${id} : relecture différente`);
  const T = I.ecrire(); for (let q = 0; q < 12; q++) { const a = h(T.length), m = T.slice(0, a) + 'z0|9.'[h(5)] + T.slice(a + 1); if (m !== T) dire(Ile.lire(m, id) === null, 'une sauvegarde abîmée est acceptée'); } dire(Ile.lire(T.slice(0, h(T.length)), id) === null, 'une sauvegarde coupée est acceptée');
  while (pas.length > 1) { dire(etat(I) === pas.pop(), 'annulation inexacte'); I.annuler(); } dire(etat(I) === pas[0], 'retour au départ manqué');
}
for (const t of [null, undefined, '', '1|pre', '{}', '1|pre||||', 5]) dire(Ile.lire(t, 'pre') === null, `sauvegarde ${t} acceptée`);

// 2. sur chaque île, on peut accueillir tout le monde en suivant seulement les envies montrées
for (const id in ILES) {
  const I = Ile.neuve(id); let tours = 0, poses = 0; const libre = f => { for (let r = 0; r < 4000; r++) { const i = h(N * N); if (f(I.c[i], i)) return i; } return -1; };
  while (I.absents().length && tours++ < 400) {
    const P = I.prets(); if (P.length) { I.accueillir(P[0]); continue; } const e = I.espoir(); dire(e, `${id} : plus aucune envie`); if (!e) break; const m = I.manque(e)[0], k = { haut: 'maison', grand: 'arbre', pont: 'chemin', colline: 'terre', nids: 'arbre' }[m.k] || m.k; let i;
    if (m.k === 'haut' || m.k === 'grand') { const L = I.c.map((c, i) => [c.k === k && c.n < ELEMENTS[k].max ? c.n : -1, i]).sort((a, b) => b[0] - a[0])[0]; i = L[0] > 0 ? L[1] : libre(c => c.h && !c.k && !c.s); } else if (m.k === 'pont') i = libre(c => !c.h && !c.k); else if (m.k === 'colline') i = libre(c => c.h === 1 && !c.s); else if (k === 'maison') { i = libre((c, i) => c.k === 'maison' && c.n < 4 || c.h && !c.k && !c.s); } else if (k === 'bateau') i = libre(c => !c.h && !c.k); else i = libre(c => c.h && !c.k && !c.s); if (i < 0) i = libre(c => !c.k && !c.s); // plus de place : une nouvelle case de terre sur la mer
    dire(i >= 0 && I.poser(i, k), `${id} : ${k} ne se pose pas`); poses++;
  }
  dire(!I.absents().length, `${id} : ${I.absents()} ne viennent jamais`); I.loger(); console.log(`${ILES[id].nom} : ${I.gens.length} habitants sur ${habitantsDe(id).length} après ${poses} poses, ${I.gens.filter(g => g.l < 0).length} sans logis`);
}
console.log(faux.length ? faux.map(f => '✗ ' + f).join('\n') : `✓ ${gestes} gestes vérifiés, ${TOUS.length} animaux, tout s'annule et se relit`); process.exit(faux.length ? 1 : 0);
