// « Pfiou » : les règles, sans affichage. Une petite flamme à porter de clairière en clairière jusqu'à la lune.
// Tout avance d'un pas quand le joueur avance d'un pas : rien ne presse, et chaque danger s'annonce un pas à l'avance.
const { min, max, abs, floor, round, hypot } = Math;
export const LARG = 7, PAR_MONDE = 3, MONDES = [{ id: 'foret', nom: 'La forêt' }, { id: 'grotte', nom: 'La grotte' }, { id: 'neige', nom: 'La montagne' }, { id: 'ciel', nom: 'Les nuages' }], TOUR = MONDES.length * PAR_MONDE;
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // haut, droite, bas, gauche

/* ── Les réglages ── */
export const REG = { depart: 22, braise: 7, lampion: [4, 2, 1, 1], froid: n => floor(max(0, n - 2) * 2.6 + max(0, n - 11) * 2), vue: 2.3, loin: 2, miroir: 4.2, reserve: 8, troc: 6, elan: 3, usure: nuit => nuit, fin: 7, gel: nuit => nuit ? max(1, 8 - 2 * nuit) : 0, // après la lune : un pas sur « gel » compte double, puis tous, puis triple…
 
  coup: { vent: 3, pluie: 2, goutte: 2, papillon: 2, regard: 3, ronfle: 2, boule: 3, vague: 3 }, merci: 4, elanLapin: 3,
  paliers: [6, 14, 24, 36, 50, 66, 84, 104, 126, 150, 176, 204, 234, 266, 300, 340, 385, 430, 480] }; // lampions allumés en tout, pour chaque découverte

/* ── Les cadeaux ── un cadeau change une façon de jouer, et se dit en pas : 1 de flamme = 1 pas.
   « f » : la famille ; « n » : combien de fois on peut le recevoir (1 sinon) ; « ou » : les mondes où il sert ; « sans » : inutile avec celui-là */
export const FAMILLES = { voir: 'Voir', bouger: 'Bouger', garde: 'Protéger', flamme: 'Flamme', chance: 'Chance' };
export const CADEAUX = {
  lunettes: { f: 'voir', nom: 'Grosses lunettes', dit: 'Tu vois deux cases plus loin dans la brume' }, carte: { f: 'voir', nom: 'Carte au trésor', dit: 'La brume s\'ouvre sur les lampions, les feux et les coffres' }, miroir: { f: 'voir', nom: 'Miroir de lune', dit: 'Chaque lampion allumé chasse la brume très loin autour de lui' },
  plume: { f: 'bouger', nom: 'Plume', dit: 'Tu sautes par-dessus les rochers et les arbres' }, nuage: { f: 'bouger', nom: 'Nuage de poche', dit: "Tu flottes au-dessus de l'eau et des trous", ou: [1, 3] }, pelote: { f: 'bouger', nom: 'Pelote de laine', dit: 'Repasser là où tu as déjà marché est gratuit' }, lieues: { f: 'bouger', nom: 'Bottes de sept lieues', dit: 'En ligne droite, un pas sur trois est gratuit' },
  coussin: { f: 'bouger', nom: 'Coussin', dit: 'Attendre est gratuit : laisse passer les dangers' }, bottes: { f: 'bouger', nom: 'Bottes de pluie', dit: 'Flaques et neige : un pas normal, au lieu de deux', ou: [0, 1, 2] }, patins: { f: 'bouger', nom: 'Patins', dit: 'Glisser sur la glace est gratuit', ou: [2] }, ressorts: { f: 'bouger', nom: 'Ressorts', dit: 'Rebondir sur un champignon est gratuit', ou: [1, 3] },
  cape: { f: 'garde', nom: 'Cape de mousse', dit: 'Le vent ne te fait plus rien', ou: [0, 2, 3], sans: 'moulin' }, parapluie: { f: 'garde', nom: 'Parapluie', dit: 'La pluie et les gouttes ne te font plus rien', ou: [0, 1, 3] }, moulin: { f: 'garde', nom: 'Moulin à vent', dit: "Le vent devient ton ami : s'il te touche, 4 pas gratuits", ou: [0, 2, 3] }, grelot: { f: 'garde', nom: 'Grelot', dit: "Les papillons deviennent tes amis : chacun t'offre 2 pas", ou: [1, 3] }, confiture: { f: 'garde', nom: 'Confiture de mûres', dit: "Les ronces ne piquent plus : chacune t'offre 3 pas", ou: [0, 1] },
  bougie: { f: 'flamme', nom: 'Bougie de miel', dit: 'Ta flamme devient plus grande : 4 pas de plus', n: 5 }, allumettes: { f: 'flamme', nom: 'Allumettes', dit: "Chaque lampion allumé t'offre 2 pas de plus", n: 2 }, gouter: { f: 'flamme', nom: 'Goûter', dit: '3 pas offerts au début de chaque clairière', n: 2 }, buche: { f: 'flamme', nom: 'Grosse bûche', dit: 'Un feu de camp remplit ta flamme en entier' }, soufflet: { f: 'flamme', nom: 'Soufflet', dit: 'Les feux de camp te réchauffent de loin, à deux cases' },
  luciole: { f: 'flamme', nom: 'Luciole amie', dit: 'Elle allume pour toi les lampions à deux cases' }, guirlande: { f: 'flamme', nom: 'Guirlande', dit: 'Allume les trois lampions : 6 pas offerts' }, bocal: { f: 'flamme', nom: 'Bocal à lueurs', dit: 'Il garde la flamme en trop : 8 pas en réserve', n: 2 }, veilleuse: { f: 'flamme', nom: 'Veilleuse', dit: 'Quand ta flamme est toute petite, un pas sur deux est gratuit' },
  secours: { f: 'chance', nom: 'Braise de secours', dit: "Ta flamme s'éteint ? Elle repart, une fois !", n: 2 }, trefle: { f: 'chance', nom: 'Trèfle', dit: 'Un cadeau de plus à choisir à chaque fois' },
};
export const DEPART = ['lunettes', 'carte', 'plume', 'nuage', 'coussin', 'bottes', 'cape', 'parapluie', 'bougie', 'allumettes', 'gouter', 'buche'];
// ce qui se découvre d'une partie à l'autre ; « flamme » : la flamme du départ grandit pour toujours
export const DECOUVERTES = ['miroir', 'guirlande', 'flamme', 'pelote', 'secours', 'confiture', 'flamme', 'trefle', 'moulin', 'luciole', 'flamme', 'grelot', 'lieues', 'bocal', 'flamme', 'patins', 'ressorts', 'veilleuse', 'soufflet'];
export const acquis = total => { const n = REG.paliers.filter(p => total >= p).length, L = DECOUVERTES.slice(0, n); return { n, cadeaux: [...DEPART, ...L.filter(c => c !== 'flamme')], flamme: REG.depart + 2 * L.filter(c => c === 'flamme').length, suivant: REG.paliers[n], avant: REG.paliers[n - 1] || 0 }; };

/* ── Les animaux : chacun son pouvoir ; « sans » : les cadeaux qui feraient double emploi ── */
export const POUVOIRS = {
  renard: { nom: 'Renard', dit: 'Il flaire les lampions, les feux et les coffres sous la brume', sans: ['carte'] }, raton: { nom: 'Raton laveur', dit: 'Il a toujours un cadeau dans son sac au départ' }, lapin: { nom: 'Lapin', dit: 'Ses 3 premiers pas sont gratuits dans chaque clairière' },
  panda: { nom: 'Panda', dit: 'Sa flamme est plus grande : 5 pas de plus' }, chat: { nom: 'Chat', dit: 'Les 2 premiers chocs de chaque clairière ne lui font rien' }, loutre: { nom: 'Loutre', dit: "Elle nage, et l'eau ne la gêne jamais", sans: ['nuage', 'bottes', 'parapluie'] },
  ecureuil: { nom: 'Écureuil', dit: 'Il saute par-dessus les rochers et les arbres, pour 2 pas', sans: ['plume'] }, herisson: { nom: 'Hérisson', dit: 'Les ronces et les papillons lui offrent 3 pas' }, souris: { nom: 'Souris', dit: 'Le vent passe au-dessus, et chaque feu lui offre 3 pas de plus', sans: ['cape', 'moulin'] } };

/* ── Les gardiens, un au bout de chaque monde. Derrière un arbre ou un rocher, on est toujours à l'abri ── */
export const GARDIENS = [
  { k: 'hibou', nom: 'Le grand hibou', dit: 'Quand il ouvre les yeux, ne bouge plus !' }, { k: 'ours', nom: "L'ours endormi", dit: "Il t'attire en inspirant et te repousse en soufflant." },
  { k: 'mammouth', nom: 'Le mammouth', dit: 'Laisse passer ses boules de neige.' }, { k: 'baleine', nom: 'La baleine des nuages', dit: 'Avance vers la vague pour sauter par-dessus !' }];
export const MISSIONS = { poussin: 'Ramène le poussin perdu dans son nid', etoile: "Attrape l'étoile filante", noir: 'Suis les lueurs dans le noir' };

/* ── Hasard répétable ── */
export function hasard(g) { let s = g >>> 0; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return { r, ent: (a, b) => a + floor(r() * (b - a + 1)), un: L => L[floor(r() * L.length)], mele: L => { const o = [...L]; for (let i = o.length - 1; i > 0; i--) { const j = floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; } }; }

/* ── Une clairière ──
   sol : '.' herbe, '#' obstacle haut (arrête aussi le vent), '~' eau profonde, 'f' flaque ou neige, 'r' ronce, 'g' glace, 'c' champignon qui fait rebondir */
const PLAN = { // ce qu'on trouve dans chaque monde, à sa 1re, 2e et 3e clairière
  foret: [{ f: 3, mur: .15 }, { f: 4, r: 3, vent: 1, mur: .17 }, { f: 3, r: 3, vent: 1, pluie: 1, mur: .17 }],
  grotte: [{ eau: 3, goutte: 4, c: 1, mur: .16 }, { eau: 3, goutte: 4, papillon: 1, c: 2, mur: .16 }, { r: 2, eau: 4, goutte: 5, papillon: 1, c: 2, mur: .15 }],
  neige: [{ g: 9, f: 3, mur: .15 }, { g: 10, f: 4, vent: 1, mur: .15 }, { g: 11, f: 4, vent: 2, mur: .14 }],
  ciel: [{ eau: 6, c: 3, vent: 1, mur: .10 }, { eau: 6, c: 3, pluie: 1, papillon: 1, mur: .10 }, { eau: 6, c: 3, vent: 1, pluie: 1, papillon: 1, mur: .09 }],
};
export class Clairiere {
  constructor(n, type, graine) {
    this.n = n; this.type = type; this.monde = floor(n % TOUR / PAR_MONDE); this.nuit = floor(n / TOUR); this.lune = n % TOUR === TOUR - 1; this.gardien = n % PAR_MONDE === PAR_MONDE - 1 ? GARDIENS[this.monde].k : null; if (this.gardien && MISSIONS[type]) type = this.type = 'simple'; this.boules = []; this.vagues = []; this.H = n ? 9 + min(2, this.nuit) : 8; this.graine = graine;
    for (let e = 0; e < 400; e++) { this.h = hasard(graine * 7919 + n * 104729 + e * 131); if (this.tracer(e)) { this.essais = e; break; } if (e === 399) throw new Error('clairière impossible ' + n); }
    this.vu = new Uint8Array(LARG * this.H); this.t = 0;
  }
  i(x, z) { return x < 0 || z < 0 || x >= LARG || z >= this.H ? -1 : z * LARG + x; }
  libre(i) { return i >= 0 && this.sol[i] !== '#' && (this.flotte || this.sol[i] !== '~'); }
  equiper(dons, animal = this.animal) { this.animal = animal; this.saute = !!dons.plume || animal === 'ecureuil'; this.flotte = !!dons.nuage || animal === 'loutre'; this.trajets = []; this.sorties = null; } // ce que les cadeaux changent aux chemins
  // où l'on arrive en partant de i dans la direction d : { a: arrivée, par: cases traversées, glisse, bond }
  pas(i, d) { const k = i * 4 + d, T = this.trajets; if (!T) return this.trajet(i, d); return T[k] === undefined ? T[k] = this.trajet(i, d) : T[k]; }
  trajet(i, d) {
    const [dx, dz] = DIRS[d], va = (q, k = 1) => this.i(q % LARG + dx * k, floor(q / LARG) + dz * k); let a = va(i), saut = 0; if (!this.libre(a)) { const s = va(i, 2); if (!this.saute || this.sol[a] !== '#' || !this.libre(s)) return null; a = s; saut = 1; } const par = [a]; let glisse = 0, bond = 0;
    for (let k = 0; k < 20; k++) {
      if (this.sol[a] === 'g' && !this.objets.has(a)) { const s = va(a); if (!this.libre(s)) break; a = s; par.push(a); glisse++; if (this.sol[a] !== 'g') { if (this.sol[a] !== 'c') break; } }
      else if (this.sol[a] === 'c') { const s2 = va(a, 2), s1 = va(a); const s = this.libre(s2) ? s2 : this.libre(s1) ? s1 : -1; bond = 1; if (s < 0) break; a = s; par.push(a); break; } else break;
    }
    return { a, par, glisse, bond, saut };
  }
  // le cadeau qui rend un pas gratuit, s'il y en a un
  offert(p, dons) { return dons.pelote && this.foulees?.has(p.a) ? 'pelote' : dons.patins && p.glisse ? 'patins' : dons.ressorts && p.bond ? 'ressorts' : null; }
  prix(p, dons = {}) { if (this.offert(p, dons)) return 0; const s = this.sol[p.par[0]], f = this.sol[p.a]; return 1 + (p.saut && !dons.plume ? 1 : 0) + ((s === 'f' || f === 'f') && !dons.bottes && this.animal !== 'loutre' ? 1 : 0) + ((s === 'r' || f === 'r') && !dons.confiture && this.animal !== 'herisson' ? 2 : 0); }
  // les prix depuis une case, en passant seulement par les cases permises
  depuis(i0, { dons = {}, permis = () => true, evite = () => 0 } = {}) {
    const N = LARG * this.H, D = new Float64Array(N).fill(1e9), P = new Int16Array(N).fill(-1), F = new Uint8Array(N); D[i0] = 0;
    for (; ;) { let b = -1; for (let i = 0; i < N; i++) if (!F[i] && D[i] < 1e9 && (b < 0 || D[i] < D[b])) b = i; if (b < 0) break; F[b] = 1; if (b !== i0 && this.objets.get(b)?.k === 'arche') continue; for (let d = 0; d < 4; d++) { const p = this.pas(b, d); if (!p || p.a === b || !p.par.every(permis)) continue; const c = D[b] + this.prix(p, dons) + evite(p.a, b); if (c < D[p.a] - 1e-9) { D[p.a] = c; P[p.a] = b * 4 + d; } } }
    return { D, P, route(a) { const L = []; while (a !== i0 && P[a] >= 0) { L.unshift(P[a] % 4); a = P[a] >> 2; } return L; } };
  }
  tracer(essai) {
    const { h, H } = this, N = LARG * H, m = MONDES[this.monde].id, pl = PLAN[m][this.n % PAR_MONDE], dur = this.nuit, calme = this.type === 'calme', S = this.sol = Array(N).fill('.'), O = this.objets = new Map(); this.etres = []; this.trajets = null;
    const dep = this.depart = this.i(3, H - 1), arches = this.lune ? [this.i(3, 0)] : [this.i(h.ent(0, 2), 0), this.i(h.ent(4, 6), 0)]; for (const a of arches) O.set(a, { k: 'arche' });
    const garde = new Set([dep, dep - LARG, ...arches, ...arches.map(a => a + LARG)]), prendre = () => { for (let e = 0; e < 60; e++) { const i = h.ent(0, N - 1); if (S[i] === '.' && !garde.has(i) && !O.has(i)) return i; } return -1; };
    // l'eau et la glace viennent par plaques, le reste est éparpillé
    const plaque = (c, n, g) => { while (n > 0) { let i = prendre(); if (i < 0) return; let k = min(n, h.ent(2, g)); while (k-- > 0 && i >= 0) { S[i] = c; n--; const v = h.mele([0, 1, 2, 3]).map(d => this.i(i % LARG + DIRS[d][0], floor(i / LARG) + DIRS[d][1])).find(q => q >= 0 && S[q] === '.' && !garde.has(q)); i = v ?? -1; } } };
    plaque('~', pl.eau || 0, 3); plaque('g', pl.g || 0, 6); for (let k = round(N * max(.06, pl.mur + (this.type === 'noir' ? .03 : 0) - essai * .0002)); k > 0; k--) { const i = prendre(); if (i >= 0) S[i] = '#'; } for (const c of ['f', 'r', 'c']) for (let k = pl[c] || 0; k > 0; k--) { const i = prendre(); if (i >= 0) S[i] = c; }
    // tout doit s'atteindre, et l'on doit toujours pouvoir ressortir
    this.trajets = []; const A = this.depuis(dep), De = new Map(), dist = i => De.get(i) || De.set(i, this.depuis(i).D).get(i); if (arches.some(a => A.D[a] > H + 6)) return false; const bons = []; for (let i = 0; i < N; i++) if (S[i] === '.' && !O.has(i) && i !== dep && A.D[i] < 1e9) bons.push(i);
    const vise = 13 + (dur ? 11 : this.n) * .95 + min(8, dur * 2.5); let best = null; for (let e = 0; e < 40; e++) { const L = h.mele(bons).slice(0, 3); if (L.length < 3) return false; if (L.some((a, i) => A.D[a] < 3 || L.some((b, j) => j > i && this.ecart(a, b) < 3.5))) continue; const E = L.map(dist); let c = 1e9; for (const [a, b, d] of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) c = min(c, A.D[L[a]] + E[a][L[b]] + E[b][L[d]] + min(...arches.map(q => E[d][q]))); const q = abs(c - vise); if (!best || q < best.q) best = { q, L, c }; } if (!best || best.q > 3 + essai * .1) return false; this.tour = best.c;
    if (this.type === 'poussin') { const [a, b] = A.D[best.L[0]] > A.D[best.L[1]] ? best.L : [best.L[1], best.L[0]]; O.set(a, { k: 'poussin' }); O.set(b, { k: 'nid' }); }
    else if (this.type === 'etoile') { const L = []; best.L.forEach((a, k) => { const b = best.L[(k + 1) % 3], R = this.depuis(a); let i = a; for (const d of R.route(b)) { const p = this.pas(i, d); L.push(...p.par); i = p.a; } }); if (L.length < 9 || L.some(i => O.has(i) || i === dep || S[i] === 'c')) return false; const e = L.reduce((m, i, k) => this.ecart(i, dep) > this.ecart(L[m], dep) ? k : m, 0); this.etoile = { L, s: e, on: false }; }
    else for (const i of best.L) O.set(i, { k: 'lampion' }); this.trajets = null; const met = (k, loin = 2.5) => { const L = h.mele(bons).filter(i => !O.has(i) && this.ecart(i, dep) > loin && [...O].every(([q, o]) => o.k === 'arche' || this.ecart(q, i) > 1.2)); if (L.length) O.set(L[0], { k }); };
    for (let k = (this.type === 'feu' ? 3 : 2) - (this.monde > 1 || dur ? 1 : 0) + (this.n < 1 ? 1 : 0); k > 0; k--) met('braise'); if (this.type === 'coffre') met('coffre', 3.5); if (this.type === 'hibou') met('hibou', 3);
    // les dangers : moins dans une clairière calme, plus chaque nuit
    const nb = k => { const n = pl[k] || 0; if (!n || this.gardien || this.type === 'noir') return 0; return calme ? floor(n / 2) : n + (dur ? (k === 'goutte' ? dur : floor((dur + 1) / 2)) : 0); }, vide = i => i >= 0 && this.libre(i) && !O.has(i) && this.ecart(i, dep) > 2;
    for (let k = min(4, nb('vent')); k > 0; k--) for (let e = 0; e < 50; e++) { const c = h.un([0, 1]), z = h.ent(1, H - 3), x = c ? LARG - 1 : 0, i = this.i(x, z), d = c ? 3 : 1; if (!vide(i) || this.etres.some(q => q.i === i || q.k === 'vent' && floor(q.i / LARG) === z)) continue; const L = this.couloir(i, d); if (L.length < 4) continue; S[i] = '#'; if (!this.sain()) { S[i] = '.'; continue; } this.etres.push({ k: 'vent', i, d, per: dur > 1 ? 3 : 4, ph: h.ent(0, 3) }); break; }
    for (let k = min(4, nb('pluie')); k > 0; k--) for (let e = 0; e < 50; e++) { const i = this.i(h.ent(0, LARG - 1), h.ent(1, H - 3)); if (!vide(i)) continue; const d = h.ent(0, 3), L = this.couloir(i, d); if (L.length < 3) continue; this.etres.push({ k: 'pluie', i, d, bas: 0 }); break; }
    for (let k = min(4, nb('papillon')); k > 0; k--) for (let e = 0; e < 50; e++) { const i = this.i(h.ent(0, LARG - 1), h.ent(0, H - 5)); if (!vide(i) || this.etres.some(q => q.i === i)) continue; this.etres.push({ k: 'papillon', i, dort: 0, ph: k }); break; }
    this.gouttes = []; for (let k = nb('goutte'); k > 0; k--) { const i = prendre(); if (i >= 0 && !this.etres.some(q => q.i === i)) { this.gouttes.push({ i, ph: h.ent(0, 2) }); garde.add(i); } }
    this.trajets = []; return this.sain(true);
  }
  // tout s'atteint ; et, à la fin, aucune glissade n'enferme : de partout on peut ressortir
  sain(fin) { const { D } = this.depuis(this.depart), A = [...this.objets.keys()].filter(i => this.objets.get(i).k === 'arche'); if ([...this.objets.keys()].some(i => D[i] > 1e8)) return false; return !fin || !this.sol.some(s => s === 'g' || s === 'c') || this.sol.every((_, i) => { if (D[i] > 1e8 || A.includes(i)) return true; const E = this.depuis(i).D; return A.some(a => E[a] < 1e8); }); }
  ecart(a, b) { return hypot(a % LARG - b % LARG, floor(a / LARG) - floor(b / LARG)); }
  // les cases balayées depuis i vers d, jusqu'au premier obstacle haut
  couloir(i, d) { const L = []; let x = i % LARG, z = floor(i / LARG); for (; ;) { x += DIRS[d][0]; z += DIRS[d][1]; const q = this.i(x, z); if (q < 0 || this.sol[q] === '#') return L; L.push(q); } }
  /* ── Ce que fera chaque danger au prochain pas (rien n'est caché : l'affichage le montre) ── */
  souffle(e, t = this.t) { return (t + e.ph) % e.per === 0; }
  suite(e, heros) { // la prochaine case d'un nuage ou d'un papillon, et sa direction
    if (e.k === 'pluie') { let d = e.d; for (let k = 0; k < 2; k++) { const q = this.i(e.i % LARG + DIRS[d][0], floor(e.i / LARG) + DIRS[d][1]); if (q >= 0 && this.sol[q] !== '#' && this.objets.get(q)?.k !== 'arche') return { i: q, d }; d = (d + 2) % 4; } return { i: e.i, d }; }
    if (e.dort > 0 || (this.t + e.ph) % 2 === 0) return { i: e.i }; let but = heros, b = this.ecart(e.i, heros); if (b > 5) but = -1; for (const [q, o] of this.objets) if (o.k === 'lampion' && o.on) { const c = this.ecart(e.i, q); if (c < 5 && c <= b + .5) { b = c; but = q; } } if (but < 0 || but === e.i) return { i: e.i };
    let r = { i: e.i }, m = this.ecart(e.i, but); for (const [dx, dz] of DIRS) { const q = this.i(e.i % LARG + dx, floor(e.i / LARG) + dz); if (q < 0 || this.sol[q] === '#') continue; const c = this.ecart(q, but); if (c < m - .01) { m = c; r = { i: q }; } } return r;
  }
  /* ── Le gardien : ce qu'il fera au temps t. zone : les cases touchées ; tire : il aspire ── */
  abri(i) { return this.sol[i - LARG] === '#'; }
  get rythme() { return this.gardien === 'hibou' ? max(3, 4 - this.nuit) : this.gardien === 'mammouth' ? 3 : 6; }
  tour_(t) {
    const g = this.gardien, Z = new Map(), r = t % this.rythme, H = this.H; let boules = [], vagues = [], tire = false;
    if (g === 'hibou' && !r) for (let i = 0; i < this.sol.length; i++) if (this.sol[i] !== '#' && !this.abri(i) && this.objets.get(i)?.k !== 'arche') Z.set(i, 'regard');
    if (g === 'ours') { if (!r) { for (let i = 0; i < this.sol.length; i++) if (this.sol[i] !== '#' && !this.abri(i) && this.objets.get(i)?.k !== 'arche') Z.set(i, 'ronfle'); } else if (r === 3) tire = true; }
    if (g === 'mammouth') { const roule = (b, z) => { let fin = false; for (let q = b.z + 1; q <= z; q++) { const i = this.i(b.x, q); if (i < 0 || this.sol[i] === '#') { fin = true; break; } b.z = q; Z.set(i, 'boule'); } if (!fin) boules.push(b); }; for (const b of this.boules) roule({ ...b }, b.z + 2); if (r === 1) { const h = hasard(this.graine + this.n * 31 + t * 17), L = h.mele([0, 1, 2, 3, 4, 5, 6]).slice(0, 2 + min(2, this.nuit)); for (const x of L) roule({ id: t * 8 + x, x, z: 0 }, 1); } }
    if (g === 'baleine') { const passe = v => { if (v.z >= H) return; for (let x = 0; x < LARG; x++) { const i = this.i(x, v.z); if (x !== v.trou && x !== v.trou + 1 && this.sol[i] !== '#' && !this.abri(i) && this.objets.get(i)?.k !== 'arche') Z.set(i, 'vague'); } vagues.push(v); }; for (const v of this.vagues) passe({ ...v, z: v.z + 1 }); if (r === 1) passe({ id: t, z: 1, trou: hasard(this.graine + this.n * 31 + t * 17).ent(0, LARG - 2) }); }
    return { Z, boules, vagues, tire };
  }
  // la case où un souffle emporte celui qui est en i ; −1 : il ne bouge pas
  emporte(i, d) { if (this.abri(i)) return -1; const a = this.i(i % LARG, floor(i / LARG) + DIRS[d][1]); return a >= 0 && this.libre(a) && !'cgr'.includes(this.sol[a]) && this.objets.get(a)?.k !== 'arche' ? a : -1; }
  ouEtoile(k = 0) { const e = this.etoile; let s = e.s; for (let q = 1; q <= k; q++) if ((this.t + q) % 4) s++; return e.L[s % e.L.length]; }
  menaces(heros) { const M = new Map(), t = this.t + 1; for (const e of this.etres) { if (e.k === 'vent') { if (this.animal !== 'souris' && this.souffle(e, t)) for (const i of this.couloir(e.i, e.d)) M.set(i, 'vent'); } else { const s = this.suite(e, heros); if (e.k === 'pluie') M.set(s.i, 'pluie'); else if (this.animal !== 'herisson' && !(e.dort > 0) && !(this.objets.get(s.i)?.on)) M.set(s.i, 'papillon'); } } for (const g of this.gouttes) if ((t + g.ph) % 3 === 0) M.set(g.i, 'goutte'); if (this.gardien) for (const [i, k] of this.tour_(t).Z) if (!(k === 'regard' && i === heros) && !(k === 'ronfle' && this.animal === 'souris')) M.set(i, k); if (this.animal === 'loutre') for (const [i, k] of M) if (k === 'pluie' || k === 'goutte' || k === 'vague') M.delete(i); return M; }
}

/* ── Une partie : douze clairières jusqu'à la lune, puis une nouvelle nuit, plus difficile ── */
export class Partie {
  constructor({ graine = 1, animal = 'renard', total = 0, garde } = {}) {
    Object.assign(this, { graine, animal, n: 0, type: 'simple', dons: {}, max: acquis(total).flamme, lampions: 0, passees: 0, reserve: 0, connus: acquis(total).cadeaux }, garde ? { ...garde, dons: { ...garde.dons } } : {});
    for (const k in this.dons) if (!CADEAUX[k]) delete this.dons[k]; this.connus = this.connus.filter(k => CADEAUX[k]); if (!garde) { if (animal === 'panda') this.max += 5; if (animal === 'raton') { const L = this.connus.filter(k => k !== 'bougie'); this.dons[hasard(graine * 5 + 1).un(L)] = 1; } this.flamme = this.max; } this.entrer(); // une vieille sauvegarde peut nommer un cadeau disparu
  }
  don(k) { return this.dons[k] || 0; }
  resume() { const { graine, animal, n, type, dons, max, lampions, passees, reserve, connus, arrivee: flamme, max0 } = this; return { graine, animal, n, type, dons: { ...dons }, max: this.maxi === max ? max0 : max, lampions, passees, reserve, connus, flamme }; }
  entrer() { this.arrivee = this.flamme; this.max0 = this.max; this.c = new Clairiere(this.n, this.type, this.graine); this.max = this.maxi = max(REG.fin, this.max - REG.usure(this.c.nuit)); // après la lune, la flamme rapetisse de clairière en clairière
    this.flamme = min(this.flamme, this.max); this.i = this.c.depart; this.regard = 0; this.dPrec = -1; this.ev = []; this.allumes = 0; this.gratuits = 0; this.c.foulees = new Set([this.i]); this.c.equiper(this.dons, this.animal); this.pas = 0; this.esquive = 0; this.suit = false; this.droit = 0; this.fini = null; const f = min(REG.froid(this.n), this.flamme - max(3, 7 - 2 * this.c.nuit)); if (f > 0) { this.flamme -= f; this.ev.push(['froid', f]); } this.gagner(3 * this.don('gouter'), 'gouter'); this.voir(); this.lire(); const h = hasard(this.graine * 31 + this.n * 977 + 5); if (!this.c.lune) { const L = h.mele(['feu', 'coffre', 'hibou', 'calme', 'feu', 'coffre']), mis = (this.n + 1) % PAR_MONDE !== PAR_MONDE - 1 && h.r() < .8 ? h.un(Object.keys(MISSIONS).filter(m => m !== this.type)) : null, ou = h.ent(0, 1); let k = 0; for (const [i, o] of this.c.objets) if (o.k === 'arche') { o.vers = mis && k === ou ? mis : k ? L.find(t => t !== L[0]) : L[0]; k++; } } }
  get vue() { return (this.c.type === 'noir' ? 1.1 : REG.vue) + REG.loin * this.don('lunettes'); }
  lire() { const { c } = this, tout = this.don('carte') || this.animal === 'renard', L = [...c.objets].filter(([i, o]) => !c.vu[i] && (tout || o.k === 'nid' || o.k === 'lampion' && c.type === 'noir')).map(([i]) => i); for (const i of L) c.vu[i] = 1; if (L.length) this.ev.push(['vu', L]); } // la carte ouvre la brume sur ce qu'on cherche
  voir() { const { c } = this, neuf = [], v = (i0, r) => { for (let i = 0; i < c.vu.length; i++) if (!c.vu[i] && c.ecart(i, i0) <= r) { c.vu[i] = 1; neuf.push(i); } }; v(this.i, this.vue); for (const [i, o] of c.objets) if (o.on && o.k !== 'poussin') v(i, o.k === 'lampion' && (this.don('miroir') || c.type === 'noir') ? REG.miroir : REG.vue); if (c.etoile && !c.etoile.on) v(c.ouEtoile(), 1.1); if (neuf.length) this.ev.push(['vu', neuf]); }
  gagner(n, d, i = this.i) { if (n <= 0) return; const a = this.flamme; this.flamme = min(this.max, a + n); const trop = a + n - this.flamme, cap = REG.reserve * this.don('bocal'), r = min(cap - this.reserve, trop); if (r > 0) { this.reserve += r; this.ev.push(['bocal', this.reserve]); } if (this.flamme > a) this.ev.push(['plus', this.flamme - a, d, i]); }
  perdre(n) { this.flamme -= n; if (this.flamme <= 0 && this.reserve) { const r = min(this.reserve, 3 - this.flamme); this.reserve -= r; this.flamme += r; this.ev.push(['bocal', this.reserve]); } }
  coup(k) {
    const air = k === 'vent' || k === 'ronfle', eau = k === 'pluie' || k === 'goutte' || k === 'vague'; if (this.animal === 'souris' && air || this.animal === 'loutre' && eau) { this.ev.push(['pare', this.animal]); return; }
    if (air && this.don('moulin')) { this.gratuits = 4; this.ev.push(['pare', 'moulin']); return; } if (air && this.don('cape')) { this.ev.push(['pare', 'cape']); return; }
    if (eau && this.don('parapluie')) { this.ev.push(['pare', 'parapluie']); return; } if (k === 'papillon' && (this.don('grelot') || this.animal === 'herisson')) { this.gagner(2 * this.don('grelot'), 'grelot'); if (this.animal === 'herisson') this.gagner(3, 'herisson'); return; }
    if (this.animal === 'chat' && this.esquive < 2) { this.esquive++; this.ev.push(['pare', 'chat']); return; }
    if (k === 'ronfle') this.pousser(2); if (this.suit) { const i = [this.i, this.avant].find(q => !this.c.objets.has(q)); if (i != null) { this.suit = false; this.c.objets.set(i, { k: 'poussin' }); this.ev.push(['perdu', i]); } }
    const n = REG.coup[k] + floor(this.n / 5); this.ev.push(['coup', k, n]); this.perdre(n);
  }
  // un souffle emporte d'une case, sans rien coûter
  pousser(d) { const a = this.c.emporte(this.i, d); if (a < 0) return; const de = this.i; this.i = a; this.c.foulees.add(a); this.ev.push(['pousse', de, a, d]); this.ramasser(); }
  reussir(n, i, quoi) { const plus = n - this.allumes; if (plus > 0) { this.allumes = n; this.lampions += plus; } if (n === 3) { this.gagner(REG.merci, quoi, i); this.gagner(6 * this.don('guirlande'), 'guirlande', i); } }
  prendreEtoile() { const { c } = this; c.etoile.on = true; this.ev.push(['attrape', this.i]); this.reussir(3, this.i, 'etoile'); }
  // un pas dans la direction d, ou −1 pour attendre ; rend la liste de ce qui s'est passé
  jouer(d) {
    if (this.fini || this.pause) return []; const { c } = this; this.ev = []; let p = null; if (d >= 0) { this.regard = d; p = c.pas(this.i, d); if (!p) return [['bute', d]]; }
    let prix = p ? c.prix(p, this.dons) : 1; this.pas++; const gel = REG.gel(c.nuit); this.droit = p && d === this.dPrec ? this.droit + 1 : 1; this.dPrec = p ? d : -1;
    let offert = p ? c.offert(p, this.dons) : this.don('coussin') ? 'coussin' : null; if (!p && offert) prix = 0;
    if (prix > 0) { if (this.gratuits > 0) { this.gratuits--; offert = 'moulin'; } else if (this.animal === 'lapin' && this.pas <= REG.elanLapin) offert = 'lapin'; else if (this.don('lieues') && p && this.droit % REG.elan === 0) offert = 'lieues'; else if (this.don('veilleuse') && this.flamme < 6 && this.pas % 2) offert = 'veilleuse'; if (offert) prix--; }
    if (gel && p && this.pas % gel === 0) prix += max(1, c.nuit - 3); const de = this.avant = this.i; if (p) { this.i = p.a; for (const q of p.par) c.foulees.add(q); this.ev.push(['pas', de, p, prix, offert]); } else this.ev.push(['attend', prix, offert]); this.perdre(prix);
    if (p) { for (const i of [p.par[0], p.a]) if (c.sol[i] === 'r') { c.sol[i] = '.'; this.ev.push(['ronce', i]); this.gagner(3 * this.don('confiture'), 'confiture', i); if (this.animal === 'herisson') this.gagner(3, 'herisson', i); } }
    this.ramasser(); if (c.etoile && !c.etoile.on && (p ? p.par : [this.i]).includes(c.ouEtoile())) this.prendreEtoile();
    if (c.objets.get(this.i)?.k === 'arche') { this.voir(); return this.sortir(c.objets.get(this.i)); }
    // puis tout le reste avance d'un pas
    const S = c.etres.map(e => e.k === 'vent' ? null : c.suite(e, de)); c.t++;
    c.etres.forEach((e, k) => { if (!S[k]) { if (c.souffle(e)) this.ev.push(['souffle', e]); return; } const av = e.i; e.i = S[k].i; e.d = S[k].d ?? e.d; if (e.dort > 0) e.dort--; if (av !== e.i) this.ev.push(['bouge', e, av]); });
    const K = new Set(); for (const e of c.etres) { if (e.k === 'vent' && c.souffle(e) && c.couloir(e.i, e.d).includes(this.i)) K.add('vent'); if (e.k === 'pluie' && e.i === this.i) K.add('pluie'); if (e.k === 'papillon' && !(e.dort > 0) && e.i === this.i && !c.objets.get(e.i)?.on) { K.add('papillon'); e.dort = 6; const L = []; for (let i = 0; i < c.sol.length; i++) if (c.libre(i) && c.ecart(i, this.i) > 3.5 && !c.objets.has(i)) L.push(i); if (L.length) { const av = e.i; e.i = L[(c.t * 7 + this.i) % L.length]; this.ev.push(['envole', e, av]); } } }
    for (const g of c.gouttes) if ((c.t + g.ph) % 3 === 0) { this.ev.push(['goutte', g.i]); if (g.i === this.i) K.add('goutte'); }
    if (c.etoile && !c.etoile.on) { const e = c.etoile, av = e.L[e.s % e.L.length]; if (c.t % 4) e.s++; const i = e.L[e.s % e.L.length]; if (i !== av) this.ev.push(['file', av, i]); if (i === this.i || av === this.i && i === de) this.prendreEtoile(); }
    if (c.gardien) { const g = c.tour_(c.t), k = g.Z.get(this.i); Object.assign(c, { boules: g.boules, vagues: g.vagues }); this.ev.push(['gardien', c.t, g.Z.size ? [...g.Z.values()][0] : null, g.tire]); if (k && !(k === 'regard' && !p)) K.add(k); if (g.tire && this.animal !== 'souris' && !this.don('cape')) this.pousser(0); }
    for (const k of K) this.coup(k);
    this.voir(); if (this.flamme <= 0) { if (this.don('secours')) { this.dons.secours--; this.flamme = 0; this.gagner(10, 'secours'); this.ev.push(['secours']); } else { this.flamme = 0; this.pause = null; this.fini = 'eteinte'; this.ev.push(['eteinte']); } }
    return this.ev;
  }
  // ce que l'on trouve
  ramasser() {
    const { c } = this, loin = k => (k === 'lampion' && this.don('luciole')) || (k === 'braise' && this.don('soufflet')) ? 2 : 0; for (const [i, o] of c.objets) { const e = c.ecart(i, this.i); if (e > loin(o.k) || o.on || o.k === 'arche' || (e && !c.vu[i])) continue;
      if (o.k === 'lampion') { o.on = true; this.allumes++; this.lampions++; this.ev.push(['lampion', i, this.allumes]); this.gagner(max(0, REG.lampion[c.monde] - c.nuit) + 2 * this.don('allumettes'), 'lampion', i); if (this.allumes === 3) this.gagner(6 * this.don('guirlande'), 'guirlande', i); }
      else if (o.k === 'braise') { if (this.flamme >= this.max && !(this.don('bocal') && this.reserve < REG.reserve * this.don('bocal'))) continue; o.on = true; this.ev.push(['braise', i]); this.gagner(this.don('buche') ? this.max : max(1, REG.braise - 2 * c.nuit) + (this.animal === 'souris' ? 3 : 0), 'braise', i); }
      else if (o.k === 'poussin') { c.objets.delete(i); this.suit = true; this.ev.push(['poussin', i]); this.reussir(1, i); }
      else if (o.k === 'nid') { if (this.suit) { o.on = true; this.suit = false; this.ev.push(['nid', i]); this.reussir(3, i, 'nid'); } }
      else { o.on = true; this.pause = o.k; this.ev.push([o.k, i]); } }
  }
  sortir(o) { this.passees++; this.fini = this.c.lune ? 'lune' : 'sortie'; this.vers = o.vers || 'simple'; if (this.flamme <= 0) this.flamme = 1; if (this.c.gardien) this.gagner(REG.merci, 'gardien'); this.ev.push([this.fini, this.i]); return this.ev; }
  // de quoi choisir : autant de cadeaux que de lampions allumés
  get cartes() { return this.allumes + (this.c.gardien || this.c.type === 'noir' && this.allumes === 3 ? 1 : 0); }
  offre(nb = this.cartes, sel = 0) { const h = hasard(this.graine * 13 + this.n * 7177 + sel * 91 + 3), m = this.c.monde, k = this.n % PAR_MONDE === PAR_MONDE - 1 ? (m + 1) % 4 : m, L = this.connus.filter(c => CADEAUX[c] && this.don(c) < (CADEAUX[c].n || 1) && !this.don(CADEAUX[c].sans) && !POUVOIRS[this.animal]?.sans?.includes(c)), P = L.map(c => [c, h.r() ** (1 / ({ bougie: .9 }[c] || (!CADEAUX[c].ou ? 1 : CADEAUX[c].ou.includes(k) ? 1.1 : CADEAUX[c].ou.includes((k + 1) % 4) ? .45 : .12)))]).sort((a, b) => b[1] - a[1]); if (!nb) return []; const O = [], vues = new Set(), reste = P.map(p => p[0]); while (O.length < nb + this.don('trefle') && reste.length) { let q = reste.findIndex(c => !vues.has(CADEAUX[c].f)); if (q < 0) { vues.clear(); q = 0; } const [c] = reste.splice(q, 1); vues.add(CADEAUX[c].f); O.push(c); } return O; } // des familles différentes, pour un vrai choix
  prendre(c) { this.dons[c] = this.don(c) + 1; this.ev = []; if (c === 'bougie') { this.max += 4; this.gagner(4, 'bougie'); } this.c.equiper(this.dons); this.voir(); this.lire(); this.pause = null; return this.ev; }
  troquer(c) { this.flamme = max(1, this.flamme - REG.troc); return this.prendre(c); }
  suivante() { this.n++; this.type = this.vers || 'simple'; this.vers = null; this.pause = null; this.entrer(); return this.ev; }
}

/* ── Le joueur automatique : il ne sait que ce qui est éclairé. adresse de 0 à 1 : voit-il les dangers, compte-t-il ses pas ? ── */
export const VALEUR = ['secours', 'pelote', 'lieues', 'buche', 'plume', 'allumettes', 'bougie', 'gouter', 'guirlande', 'luciole', 'nuage', 'lunettes', 'miroir', 'trefle', 'veilleuse', 'moulin', 'bocal', 'parapluie', 'carte', 'soufflet', 'cape', 'bottes', 'grelot', 'ressorts', 'patins', 'confiture', 'coussin'];
export function robot(P, adresse, r = Math.random) {
  const { c } = P, connu = i => c.vu[i] || c.objets.get(i)?.k === 'arche', soin = r() < .35 + adresse * .65, M = c.menaces(P.i), R = c.depuis(P.i, { dons: P.dons, permis: connu, evite: (a, de) => (soin && de === P.i && M.has(a) ? 5 : 0) + (P.don('pelote') ? .2 : 0) }), arches = [...c.objets].filter(([, o]) => o.k === 'arche').map(([i]) => i);
  const S = c.sorties ||= new Map(), sortie = i => { if (!S.has(i)) { const D = c.depuis(i, { dons: P.dons }).D; S.set(i, min(...arches.map(a => D[a] < 1e8 ? D[a] : c.ecart(i, a) + 4))); } return S.get(i); }, marge = 1 + adresse * 2.5, L = [];
  for (let i = 0; i < c.vu.length; i++) { const d = R.D[i]; if (d > 1e8 || i === P.i) continue; const o = c.objets.get(i); let v = 0; if (o?.k === 'lampion' && !o.on) v = 14; else if (o?.k === 'braise' && !o.on) v = P.max - P.flamme >= 5 ? 13 : -9; else if (o?.k === 'coffre' && !o.on) v = 16; else if (o?.k === 'poussin') v = 15; else if (o?.k === 'nid' && P.suit) v = 18; else if (o?.k === 'hibou' && !o.on) v = P.flamme > 14 ? 10 : -9; else if (!o && P.allumes < 3) { let n = 0; for (let j = 0; j < c.vu.length; j++) if (!c.vu[j] && c.ecart(i, j) <= P.vue) n++; v = n * 1.3; } if (v <= 0) continue; const reste = P.flamme + P.reserve - d + (o?.k === 'braise' ? REG.braise : 0) - sortie(i); if (reste < marge && !(o?.k === 'braise' && d < P.flamme) && r() < .85 + adresse * .15) continue; L.push([v / (d + 2) * (c.but === i ? 1.5 : 1), i]); }
  if (c.etoile && !c.etoile.on && P.pas < 60) for (let k = 1; k < 40; k++) { const i = c.ouEtoile(k); if (i === P.i ? k < 6 : R.D[i] <= k) { if (P.flamme - k - sortie(i) < marge) break; if (i === P.i) return -1; L.push([99, i]); break; } }
  // passé 90 pas, il sort : un pas gratuit ne doit pas le faire tourner en rond, et il ne change plus d'arche
  L.sort((a, b) => b[0] - a[0]); let but = c.but = P.pas > 90 ? null : L[0]?.[1]; if (but == null) { but = arches.sort((a, b) => R.D[a] - R.D[b])[0]; } if (P.pas > 90 || R.D[but] > 1e8) { const T = c.depuis(P.i, { dons: P.dons }), a = arches.sort((a, b) => T.D[a] - T.D[b])[0]; return T.route(P.pas > 90 ? c.cible ??= a : a)[0] ?? -1; }
  const d = R.route(but)[0] ?? -1, p = d >= 0 && c.pas(P.i, d); if (soin && p && M.has(p.a) && !M.has(P.i) && c.objets.get(p.a)?.k !== 'arche') return -1; return d;
}
