// Les règles des vingt énigmes, sans aucun affichage : elles se jouent aussi dans Node (voir resoudre.mjs).
// tirer(r) : des paramètres au hasard ; toutes() : toutes les variantes à vérifier ; debut(P) : l'état de départ ;
// jouer(E, [verbe, objet, valeur]) : change l'état et rend un événement { e }, ou null si rien ne bouge (« non… » : mauvaise idée, réaction drôle) ;
// temps(E, dt) : ce qui avance tout seul ; fini(E) ; conseil(E) : le prochain bon geste depuis n'importe quel état ; coups(E) : gestes possibles, pour le vérificateur.

export const graine = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ent = (r, n) => r() * n | 0, au = (r, L) => L[ent(r, L.length)], melange = (r, L) => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = ent(r, i + 1); [L[i], L[j]] = [L[j], L[i]]; } return L; };
const range = n => Array.from({ length: n }, (_, i) => i), mod = (a, n) => (a % n + n) % n, perms = L => L.length < 2 ? [L] : L.flatMap((x, i) => perms([...L.slice(0, i), ...L.slice(i + 1)]).map(p => [x, ...p]));
const semees = (tirer, n = 80) => range(n).map(i => tirer(graine(i * 7919 + 5)));
const vers = (a, b, n) => mod(b - a, n) <= n / 2 ? 1 : -1; // le plus court chemin sur un cadran
// parcours en largeur : rend la liste des coups jusqu'au but
function chemin(depart, cle, suites, but) {
  const vus = new Map([[cle(depart), null]]); let q = [depart]; const fin = s => { const L = []; let k = cle(s), v; while ((v = vus.get(k))) { L.unshift(v[1]); k = v[0]; } return L; };
  if (but(depart)) return []; while (q.length) { const n = []; for (const s of q) for (const [c, t] of suites(s)) { const k = cle(t); if (vus.has(k)) continue; vus.set(k, [cle(s), c]); if (but(t)) return fin(t); n.push(t); } q = n; } return null;
}

/* ── Labyrinthe : un mur entre deux cases est noté « a-b » avec a < b ── */
export const lien = (a, b) => a < b ? a + '-' + b : b + '-' + a;
export function voisins(P, c) { const { L, H, ouvert } = P, x = c % L, y = c / L | 0, o = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < L && Y < H && ouvert.has(lien(c, Y * L + X))) o.push(Y * L + X); } return o; }
function labyrinthe(r, L, H, trous) {
  const ouvert = new Set(), vu = new Set([0]), pile = [0], P = { L, H, ouvert }; while (pile.length) { const c = pile.at(-1), x = c % L, y = c / L | 0, o = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy, n = Y * L + X; if (X >= 0 && Y >= 0 && X < L && Y < H && !vu.has(n)) o.push(n); } if (!o.length) { pile.pop(); continue; } const n = au(r, o); vu.add(n); ouvert.add(lien(c, n)); pile.push(n); }
  for (let i = 0; i < trous; i++) { const c = ent(r, L * H), x = c % L, y = c / L | 0; if (r() < .5 ? x < L - 1 : y === H - 1) x < L - 1 && ouvert.add(lien(c, c + 1)); else if (y < H - 1) ouvert.add(lien(c, c + L)); } return P;
}

export const REGLES = {
  /* 1 ─ Une sculpture tourne devant une lampe : son ombre est un chiffre, puis un autre. */
  ombre: {
    titre: "L'ombre bavarde", dur: 2, tirer: r => { const [a, b] = melange(r, [3, 4, 6, 7, 9]); return { a, b, ang: au(r, [1, 3, 5, 7]) }; },
    toutes: () => [3, 4, 6, 7, 9].flatMap(a => [3, 4, 6, 7, 9].filter(b => b !== a).flatMap(b => [1, 3, 5, 7].map(ang => ({ a, b, ang })))),
    debut: P => ({ P, ang: P.ang, d: [0, 0], vu: [false, false] }),
    jouer(E, [v, id, n]) { n = n === -1 ? -1 : 1; if (id === 'plateau') { E.ang = mod(E.ang + n, 8); if (E.ang === 0) E.vu[0] = true; if (E.ang === 2) E.vu[1] = true; return { e: E.ang === 0 || E.ang === 2 ? 'net' : 'tourne' }; } const i = +id[1]; if (id[0] !== 'm') return null; E.d[i] = mod(E.d[i] + n, 10); return { e: 'molette', i }; },
    fini: E => E.d[0] === E.P.a && E.d[1] === E.P.b,
    conseil: E => { for (const i of [0, 1]) { const b = i ? E.P.b : E.P.a; if (E.d[i] === b) continue; if (!E.vu[i]) return ['tourne', 'plateau', vers(E.ang, i * 2, 8)]; return ['tourne', 'm' + i, vers(E.d[i], b, 10)]; } },
    coups: () => ['plateau', 'm0', 'm1'].flatMap(i => [['tourne', i, 1], ['tourne', i, -1]]), mots: ["Cette sculpture a une drôle d'ombre…", 'Fais-la tourner : le mur affiche un chiffre, puis un autre.'],
  },

  /* 2 ─ Une clé de fer enfermée sous une vitre : seul l'aimant la guide. */
  aimant: {
    titre: 'La clé sous la vitre', dur: 1, tirer: r => { const P = labyrinthe(r, 6, 5, 2), sortie = 5 + 6 * ent(r, 5); let cle, n = 0; do cle = ent(r, 5) * 6 + ent(r, 2); while ((chemin(cle, x => x, c => voisins(P, c).map(v => [v, v]), c => c === sortie).length < 8) && n++ < 40); return { ...P, cle, sortie, banane: r() < .5 }; },
    debut: P => ({ P, cle: P.cle, tenu: false }),
    jouer(E, [v, id, c]) { if (v !== 'mene') return null; if (id === 'banane') return { e: 'nonBanane' }; if (!voisins(E.P, E.cle).includes(c)) return c === E.cle && !E.tenu ? (E.tenu = true, { e: 'colle' }) : null; E.tenu = true; E.cle = c; return { e: 'glisse' }; },
    fini: E => E.cle === E.P.sortie, conseil: E => ['mene', 'aimant', chemin(E.cle, x => x, c => voisins(E.P, c).map(v => [v, v]), c => c === E.P.sortie)[0]],
    coups: E => [...voisins(E.P, E.cle).map(c => ['mene', 'aimant', c]), ['mene', 'banane', 3]], mots: ['La clé est en fer. Quel objet pourrait l\'attirer ?', "Pose l'aimant sur la vitre, au-dessus de la clé, et guide-la dans les couloirs."],
  },

  /* 3 ─ Une clé prise dans la glace, une bouilloire, trois boutons qui ne disent pas ce qu'ils font. */
  glace: {
    titre: 'La clé gelée', dur: 1, toutes: () => perms(['feu', 'vent', 'radio']).flatMap(b => [0, 1].map(cote => ({ b, cote }))), tirer: r => ({ b: melange(r, ['feu', 'vent', 'radio']), cote: ent(r, 2) }),
    debut: P => ({ P, on: { feu: false, vent: false, radio: false }, ou: { bouilloire: 'table', glacon: 'assiette', cle: 'glace' }, chaud: 0, fonte: 0, ouvert: false }),
    jouer(E, [v, id, c]) {
      if (v === 'touche' && id[0] === 'b' && id.length === 2) { const q = E.P.b[+id[1]]; E.on[q] = !E.on[q]; return { e: q, on: E.on[q] }; }
      if (v !== 'pose') return null; const fond = E.fonte >= 1;
      if (id === 'bouilloire') { if (c === 'feu') { if (E.ou.glacon === 'feu' && !fond) return { e: 'nonOccupe' }; E.ou.bouilloire = 'feu'; return { e: 'pose' }; } if (c === 'table') { E.ou.bouilloire = 'table'; return { e: 'pose' }; } if (c === 'plante') { E.ou.bouilloire = 'table'; return { e: E.chaud > .9 ? 'nonThe' : 'nonPlic' }; } if (c === 'glace') { E.ou.bouilloire = 'table'; if (fond) return null; if (E.chaud < 1) return { e: 'nonFroid' }; E.fonte = 1; E.ou.cle = 'table'; return { e: 'fond' }; } }
      if (id === 'glacon' && !fond) { if (c === 'feu') { if (E.ou.bouilloire === 'feu') return { e: 'nonOccupe' }; E.ou.glacon = 'feu'; return { e: 'pose' }; } if (c === 'serrure') return { e: 'nonGlacon' }; if (c === 'table' || c === 'assiette') { E.ou.glacon = c; return { e: 'pose' }; } }
      if (id === 'cle' && fond) { if (c === 'serrure') { E.ouvert = true; return { e: 'serrure' }; } if (c === 'table') return { e: 'pose' }; if (c === 'plante') return { e: 'nonPlic' }; } return null;
    },
    temps(E, dt) { if (E.on.feu && E.ou.bouilloire === 'feu' && E.chaud < 1) { E.chaud = Math.min(1, E.chaud + dt / 4); if (E.chaud === 1) return { e: 'siffle' }; } if (E.on.feu && E.ou.glacon === 'feu' && E.fonte < 1) { E.fonte = Math.min(1, E.fonte + dt / 4.5); if (E.fonte === 1) { E.ou.cle = 'table'; return { e: 'fond' }; } } },
    fini: E => E.ouvert,
    conseil: E => { if (E.fonte >= 1) return ['pose', 'cle', 'serrure']; if (E.chaud >= 1) return ['pose', 'bouilloire', 'glace']; const f = ['touche', 'b' + E.P.b.indexOf('feu')]; if (E.ou.glacon === 'feu') return E.on.feu ? ['attend'] : f; if (E.ou.bouilloire !== 'feu') return ['pose', 'bouilloire', 'feu']; return E.on.feu ? ['attend'] : f; },
    coups: E => [...[0, 1, 2].map(i => ['touche', 'b' + i]), ...['feu', 'table', 'plante', 'glace'].map(c => ['pose', 'bouilloire', c]), ...['feu', 'assiette', 'serrure', 'table'].map(c => ['pose', 'glacon', c]), ['attend']], mots: ['La clé est prise dans la glace. Il faudrait de la chaleur…', "Un des trois boutons allume le réchaud. Qu'est-ce qu'on pourrait y poser ?"],
  },

  /* 4 ─ Un rayon de lumière, des miroirs à tourner, un miroir à remettre à sa place. */
  miroirs: {
    titre: 'Le rayon perdu', dur: 2, L: 6, H: 4,
    tirer(r) {
      const { L, H } = this; for (; ;) {
        const s = ent(r, H), pris = new Set(), M = []; let x = -1, y = s, dx = 1, dy = 0, ok = true; const pas = n => { for (let i = 0; i < n; i++) { x += dx; y += dy; const c = y * L + x; if (x < 0 || y < 0 || x >= L || y >= H || pris.has(c)) return false; pris.add(c); } return true; };
        for (let k = 0, n = 3 + ent(r, 2); k < n && ok; k++) { ok = pas(1 + ent(r, 3) + (k ? 0 : 1)); if (!ok) break; const g = r() < .5, o = g ? 0 : 1; M.push({ c: y * L + x, bon: o }); [dx, dy] = o ? [dy, dx] : [-dy, -dx]; }
        if (!ok || !pas(1 + ent(r, 3))) continue; const but = y * L + x; let n = 0; while (M.length < 6 && n++ < 60) { const c = ent(r, L * H); if (pris.has(c)) continue; pris.add(c); M.push({ c, bon: -1 }); }
        const vrais = M.filter(m => m.bon >= 0).length, libre = ent(r, vrais), o = M.map((m, i) => i < vrais && r() < .7 ? 1 - m.bon : ent(r, 2)), P = { s, but, M, libre, o }, E = this.debut(P); if (vrais < 3 || rayon(E).touche || (E.ou = libre, rayon(E).touche)) continue; return P;
      }
    },
    debut: P => ({ P, o: [...P.o], ou: 'table' }),
    jouer(E, [v, id, c]) { const i = +id?.slice(1); if (v === 'touche' && id[0] === 'm') { E.o[i] = 1 - E.o[i]; return { e: 'pivote', i, touche: rayon(E).touche }; } if (v === 'pose' && i === E.P.libre && id[0] === 'm') { if (c === 'socle') { E.ou = i; return { e: 'pose' }; } if (c === 'table') { E.ou = 'table'; return { e: 'pose' }; } if (c === 'lueur') return { e: 'nonMiroir' }; } return null; },
    fini: E => rayon(E).touche,
    conseil: E => { const { M, libre } = E.P; if (E.ou === 'table') return ['pose', 'm' + libre, 'socle']; return ['touche', 'm' + M.findIndex((m, i) => m.bon >= 0 && m.bon !== E.o[i])]; },
    coups: E => [...E.P.M.map((_, i) => ['touche', 'm' + i]), ['pose', 'm' + E.P.libre, 'socle'], ['pose', 'm' + E.P.libre, 'table']], mots: ['Un socle est vide… et touche les miroirs, pour voir.', 'Suis le rayon depuis la lampe : chaque miroir le renvoie sur le côté, jusqu\'au cristal.'],
  },

  /* 5 ─ Un oiseau mécanique chante cinq notes ; les clochettes portent les mêmes signes. */
  melodie: {
    titre: "La chanson de l'oiseau", dur: 1, tirer: r => { const n = []; while (n.length < 5) { const x = ent(r, 5); if (x !== n.at(-1)) n.push(x); } return { n }; }, toutes: () => semees(REGLES.melodie.tirer, 300),
    debut: P => ({ P, joue: 0, chant: 0 }),
    jouer(E, [v, id]) { if (v !== 'touche') return null; if (id === 'oiseau') { E.chant++; E.joue = 0; return { e: 'chante' }; } const i = +id[1], N = E.P.n; if (N[E.joue] === i) { E.joue++; return { e: 'note', i, juste: true }; } const avant = E.joue; E.joue = N[0] === i ? 1 : 0; return { e: 'note', i, juste: false, rate: avant > 1 }; },
    fini: E => E.joue === 5, conseil: E => E.chant ? ['touche', 'c' + E.P.n[E.joue]] : ['touche', 'oiseau'], coups: () => [['touche', 'oiseau'], ...range(5).map(i => ['touche', 'c' + i])],
    mots: ["L'oiseau a une clé dans le dos. Remonte-le !", "Chaque signe qu'il chante est dessiné sur une clochette. Joue-les dans le même ordre."],
  },

  /* 6 ─ Une balance qui ne s'ouvre qu'en équilibre ; les animaux ne pèsent pas ce qu'on croit. */
  balance: {
    titre: 'Les poids plume', dur: 2, noms: ['escargot', 'souris', 'canard', 'chat', 'elephant'],
    tirer(r) { const poids = melange(r, [1, 2, 3, 5, 8]); if (poids[4] > poids[0]) [poids[0], poids[4]] = [poids[4], poids[0]]; return { poids, cible: au(r, [4, 6, 7, 9, 12, 14, 15]) }; },
    toutes: () => perms([1, 2, 3, 5, 8]).filter(p => p[4] < p[0]).flatMap(poids => [4, 6, 7, 9, 12, 14, 15].map(cible => ({ poids, cible }))),
    debut: P => ({ P, ou: P.poids.map(() => 'table') }), somme: E => E.P.poids.reduce((s, p, i) => s + (E.ou[i] === 'plateau' ? p : 0), 0),
    jouer(E, [v, id, c]) { const i = +id?.slice(1); if (v !== 'pose' || id[0] !== 'a' || (c !== 'plateau' && c !== 'table')) return c === 'pierre' ? { e: 'nonPierre' } : null; if (E.ou[i] === c) return c === 'table' ? { e: 'pose' } : null; const avant = this.somme(E); E.ou[i] = c; const s = this.somme(E); return { e: c === 'table' ? 'pose' : s > E.P.cible && avant <= E.P.cible ? 'trop' : 'pese', i }; },
    fini(E) { return this.somme(E) === E.P.cible; },
    conseil(E) { const { poids, cible } = E.P; let bon, m = 9; for (let k = 0; k < 32; k++) { const s = poids.reduce((a, p, i) => a + (k >> i & 1 ? p : 0), 0); if (s !== cible) continue; const d = poids.filter((_, i) => (k >> i & 1) !== +(E.ou[i] === 'plateau')).length; if (d < m) { m = d; bon = k; } } for (const i of range(5)) if (E.ou[i] === 'plateau' && !(bon >> i & 1)) return ['pose', 'a' + i, 'table']; for (const i of range(5)) if (E.ou[i] !== 'plateau' && bon >> i & 1) return ['pose', 'a' + i, 'plateau']; },
    coups: () => range(5).flatMap(i => [['pose', 'a' + i, 'plateau'], ['pose', 'a' + i, 'table']]), mots: ['Il faut que les deux plateaux soient à la même hauteur.', 'Pèse chaque animal, un par un : les plus lourds ne sont pas les plus gros !'],
  },

  /* 7 ─ Des engrenages à choisir selon la place entre les axes. */
  engrenages: {
    titre: 'La mécanique', dur: 2, dents: [10, 14, 18, 23], r: d => d * .05, tirer: r => ({ ordre: melange(r, [0, 1, 2, 3]).slice(0, 3) }), toutes: () => perms([0, 1, 2, 3]).map(p => ({ ordre: p.slice(0, 3) })),
    axes(P) { const R = [.7, ...P.ordre.map(i => this.r(this.dents[i])), .7], L = [[0, 0]]; let s = 1; for (let i = 1; i < 5; i++) { const d = R[i - 1] + R[i], a = .52 * s; L.push([L[i - 1][0] + d * Math.cos(a), L[i - 1][1] + d * Math.sin(a)]); s = -s; } const mx = (L[0][0] + L[4][0]) / 2, my = (Math.min(...L.map(p => p[1])) + Math.max(...L.map(p => p[1]))) / 2; return L.map(([x, y]) => [x - mx, y - my]); },
    debut: P => ({ P, axe: [null, null, null], tours: 0 }),
    rayons(E) { return [.7, ...E.axe.map(i => i === null ? 0 : this.r(this.dents[i])), .7]; },
    entraine(E) { const R = this.rayons(E), A = this.axes(E.P); let n = 0; while (n < 4 && R[n + 1] && Math.abs(Math.hypot(A[n + 1][0] - A[n][0], A[n + 1][1] - A[n][1]) - R[n] - R[n + 1]) < .02) n++; return n; }, // combien de roues suivent la manivelle
    jouer(E, [v, id, c]) {
      if (id === 'manivelle') { const n = this.entraine(E); if (n === 4) E.tours++; return { e: n === 4 ? 'marche' : 'tourne', n }; } if (v !== 'pose' || id[0] !== 'g') return null; const g = +id[1], de = E.axe.indexOf(g);
      if (c === 'table') { if (de >= 0) E.axe[de] = null; return { e: 'pose' }; } if (c[0] !== 'x') return null; const k = +c[1]; if (E.axe[k] === g) return null; const av = [...E.axe]; if (de >= 0) E.axe[de] = null; E.axe[k] = g; const R = this.rayons(E), A = this.axes(E.P);
      for (let i = 0; i < 5; i++) if (i !== k + 1 && R[i] && Math.hypot(A[i][0] - A[k + 1][0], A[i][1] - A[k + 1][1]) < R[i] + R[k + 1] - .02) { E.axe = av; if (de >= 0) E.axe[de] = null; return { e: 'nonGros' }; } return { e: 'axe', k };
    },
    fini: E => E.tours > 0, conseil: E => { const k = [0, 1, 2].findIndex(k => E.axe[k] !== E.P.ordre[k]); if (k < 0) return ['tourne', 'manivelle', 1]; for (const j of [0, 1, 2]) if (E.axe[j] !== null && E.axe[j] !== E.P.ordre[j]) return ['pose', 'g' + E.axe[j], 'table']; return ['pose', 'g' + E.P.ordre[k], 'x' + k]; },
    coups: () => [...range(4).flatMap(g => ['x0', 'x1', 'x2', 'table'].map(c => ['pose', 'g' + g, c])), ['tourne', 'manivelle', 1]], mots: ['Tourne la manivelle : le mouvement doit aller jusqu\'au bout.', 'Les dents doivent se toucher sans se serrer. Essaie chaque roue sur chaque axe : une seule est de trop.'],
  },

  /* 8 ─ Deux carafes et une quantité exacte. */
  verres: {
    titre: 'La fontaine', dur: 3, toutes: () => [[3, 5, 4], [3, 5, 1], [2, 5, 1], [3, 4, 2], [2, 5, 3], [3, 7, 4], [3, 7, 1], [4, 5, 3], [4, 5, 2], [2, 7, 5], [2, 7, 3]].map(([a, b, but]) => ({ max: [a, b], but })), tirer: r => au(r, REGLES.verres.toutes()), debut: P => ({ P, eau: [0, 0], bon: false }),
    suite(P, e, id, c) { const i = +id[1], j = 1 - i, n = [...e]; if (c === 'source') n[i] = P.max[i]; else if (c === 'plante') n[i] = 0; else if (c === 'v' + j) { const q = Math.min(e[i], P.max[j] - e[j]); n[i] -= q; n[j] += q; } return n; },
    jouer(E, [v, id, c]) { if (v !== 'pose' || id[0] !== 'v') return null; const i = +id[1]; if (c === 'table') return { e: 'pose' }; if (c === 'socle') { if (E.eau[i] === E.P.but) { E.bon = id; return { e: 'juste', i }; } return { e: E.eau[i] > E.P.but ? 'nonTrop' : 'nonPeu', i }; } const n = this.suite(E.P, E.eau, id, c); if (n + '' === E.eau + '') return { e: 'nonVide' }; E.eau = n; return { e: c === 'source' ? 'remplit' : c === 'plante' ? 'arrose' : 'verse', i }; },
    fini: E => !!E.bon, conseil(E) { const L = chemin(E.eau, String, e => ['v0', 'v1'].flatMap(id => ['source', 'plante', id === 'v0' ? 'v1' : 'v0'].map(c => [['pose', id, c], this.suite(E.P, e, id, c)])), e => e.includes(E.P.but)); return L.length ? L[0] : ['pose', 'v' + E.eau.indexOf(E.P.but), 'socle']; },
    coups: () => ['v0', 'v1'].flatMap(id => ['source', 'plante', 'socle', id === 'v0' ? 'v1' : 'v0'].map(c => ['pose', id, c])).filter(c => c[2] !== 'socle'), mots: ["La balance veut une carafe avec juste assez d'eau : regarde les traits.", 'Verse une carafe dans l\'autre : ce qui reste au fond est une nouvelle mesure. La plante boit ce qui est en trop.'],
  },

  /* 9 ─ Une photo déchirée montre dans quel ordre ranger quatre pots. */
  image: {
    titre: 'La photo déchirée', dur: 2, tirer(r) { const place = (() => { let p; do p = melange(r, range(6)); while (p.some((x, i) => x === i)); return p; })(); let pots; const ordre = melange(r, range(4)); do pots = melange(r, range(4)); while (pots.filter((x, i) => x === ordre[i]).length > 1); return { place, tour: range(6).map(() => ent(r, 4)), ordre, pots }; }, toutes: () => semees(r => REGLES.image.tirer(r), 200),
    debut: P => ({ P, t: [...P.place], r: [...P.tour], pots: [...P.pots] }), entiere: E => E.t.every((x, i) => x === i) && E.r.every(x => !x),
    jouer(E, [v, id, c]) { const i = +id?.[1]; if (v === 'touche' && id[0] === 't') { E.r[i] = mod(E.r[i] + 1, 4); return { e: this.entiere(E) ? 'entiere' : 'papier', i }; } if (v !== 'pose') return null; const L = id[0] === 't' ? E.t : id[0] === 'p' ? E.pots : null; if (!L || c?.[0] !== (id[0] === 't' ? 's' : 'q')) return null; const a = L.indexOf(i), b = +c[1]; if (a === b) return null; [L[a], L[b]] = [L[b], L[a]]; return { e: id[0] === 't' ? this.entiere(E) ? 'entiere' : 'papier' : 'pot', i }; },
    fini: E => E.pots.every((x, i) => x === E.P.ordre[i]), conseil: E => { for (const s of range(6)) { if (E.t[s] !== s) return ['pose', 't' + s, 's' + s]; if (E.r[s]) return ['touche', 't' + s]; } const q = E.pots.findIndex((x, i) => x !== E.P.ordre[i]); return ['pose', 'p' + E.P.ordre[q], 'q' + q]; },
    coups: () => [...range(6).flatMap(i => [['touche', 't' + i], ...range(6).map(s => ['pose', 't' + i, 's' + s])]), ...range(4).flatMap(i => range(4).map(q => ['pose', 'p' + i, 'q' + q]))], mots: ['Recolle la photo : glisse un morceau pour le déplacer, touche-le pour le tourner.', 'Les pots de la photo sont ceux de la table… mais pas dans le même ordre.'],
  },

  /* 10 ─ Dans le noir, la lampe révèle des empreintes qui mènent au bon chapeau. */
  empreintes: {
    titre: 'Qui marche là ?', dur: 1, tirer: r => ({ g: ent(r, 1e6), k: ent(r, 5) }), toutes: () => range(5).flatMap(k => range(8).map(g => ({ k, g: g * 131 }))), debut: P => ({ P, pile: false, k: P.k, n: 0, trouve: false }),
    jouer(E, [v, id, c]) { if (v === 'pose' && id === 'pile') return c === 'lampe' ? (E.pile = true, { e: 'allume' }) : c === 'table' ? { e: 'pose' } : null; if (v !== 'touche' || id[0] !== 'h') return null; const i = +id[1]; if (i === E.k) { E.trouve = true; return { e: 'trouve', i }; } E.n++; E.k = (E.k + 1 + (E.P.g + E.n) % 4) % 5; return { e: 'nonChapeau', i, n: E.n }; },
    fini: E => E.trouve, conseil: E => E.pile ? ['touche', 'h' + E.k] : ['pose', 'pile', 'lampe'], coups: E => E.pile ? range(5).map(i => ['touche', 'h' + i]) : [['pose', 'pile', 'lampe'], ['touche', 'h0']], mots: ['Il fait bien sombre. La lampe a perdu sa pile.', "Promène la lampe sur la table : quelqu'un a laissé des traces. Où s'arrêtent-elles ?"],
  },

  /* 11 ─ Une graine, de l'eau, un rayon de lune : laquelle montera assez haut ? */
  graine: {
    titre: 'La graine de lune', dur: 2, toutes: () => perms(['fleur', 'champi', 'haricot']).flatMap(sacs => [0, 1].map(cote => ({ sacs, cote }))), tirer: r => au(r, REGLES.graine.toutes()), debut: P => ({ P, graine: null, eau: false, plein: false, pot: 'table', pousse: 0 }),
    jouer(E, [v, id, c]) {
      if (v === 'touche' && id === 'pot') { if (!E.graine) return null; E.graine = null; E.eau = false; E.pousse = 0; return { e: 'vide' }; } if (v !== 'pose') return null;
      if (id === 'arrosoir') { if (c === 'fontaine') { if (E.plein) return { e: 'nonPlein' }; E.plein = true; return { e: 'remplit' }; } if (c === 'pot') { if (!E.plein) return { e: 'nonSec' }; E.plein = false; if (E.eau) return { e: 'nonTrempe' }; E.eau = true; return { e: 'arrose' }; } if (c === 'lueur') return { e: E.plein ? 'nonDouche' : 'nonSec' }; if (c === 'table') return { e: 'pose' }; }
      if (id === 'pot' && (c === 'rayon' || c === 'table')) { if (E.pot === c) return c === 'table' ? { e: 'pose' } : null; E.pot = c; return { e: 'pot' }; }
      if (id[0] === 's') { if (c === 'table') return { e: 'pose' }; if (c === 'lueur') return { e: 'nonGraine' }; if (c !== 'pot') return null; if (E.graine) return { e: 'nonDeja' }; E.graine = E.P.sacs[+id[1]]; return { e: 'seme' }; } return null;
    },
    temps(E, dt) { if (E.graine && E.eau && E.pot === 'rayon' && E.pousse < 1) { E.pousse = Math.min(1, E.pousse + dt / 4); if (E.pousse === 1) return { e: E.graine === 'haricot' ? 'haut' : 'nonPetit' }; } }, fini: E => E.graine === 'haricot' && E.pousse >= 1,
    conseil: E => { if (E.graine && E.graine !== 'haricot') return ['touche', 'pot']; if (!E.graine) return ['pose', 's' + E.P.sacs.indexOf('haricot'), 'pot']; if (!E.eau) return ['pose', 'arrosoir', E.plein ? 'pot' : 'fontaine']; return E.pot === 'rayon' ? ['attend'] : ['pose', 'pot', 'rayon']; },
    coups: () => [['touche', 'pot'], ['pose', 'pot', 'rayon'], ['pose', 'pot', 'table'], ['pose', 'arrosoir', 'fontaine'], ['pose', 'arrosoir', 'pot'], ['pose', 's0', 'pot'], ['pose', 's1', 'pot'], ['pose', 's2', 'pot'], ['attend']], mots: ["C'est haut… Il faudrait quelque chose qui pousse.", "Une graine a besoin d'eau et de lumière. Si la plante est trop petite, touche le pot et essaie une autre graine."],
  },

  /* 12 ─ Une bille descend de planche en planche ; certaines sont vissées. */
  toboggan: {
    titre: 'La bille qui descend', dur: 2, rangs: 4, num: (i, k) => i * (i + 1) / 2 + k, // rang i : i + 1 planches ; en k, la bille part à gauche (vers k) ou à droite (vers k + 1)
    trajet(o) { let k = 0; const L = []; for (let i = 0; i < 4; i++) { L.push([i, k]); k += o[this.num(i, k)]; } return { L, k }; },
    trouver(P, o) { let b = null, m = 99; for (let q = 0; q < 16; q++) { let k = 0, c = 0, ok = true; const F = []; for (let i = 0; i < 4; i++) { const p = this.num(i, k), d = q >> i & 1; if (o[p] !== d) { if (P.vis[p]) { ok = false; break; } c++; F.push(p); } k += d; } if (ok && k === P.but && c < m) { m = c; b = F; } } return b; },
    tirer(r) { for (; ;) { const P = { o: range(10).map(() => ent(r, 2)), vis: range(10).map(() => r() < .4), but: ent(r, 5) }, b = this.trouver(P, P.o); if (b && b.length >= 2 && this.trajet(P.o).k !== P.but) return P; } }, toutes: () => semees(r => REGLES.toboggan.tirer(r), 200),
    debut: P => ({ P, o: [...P.o], bille: 0, bon: false }),
    jouer(E, [v, id]) { if (v !== 'touche') return null; if (id === 'bille') { const t = this.trajet(E.o); E.bille++; E.bon = t.k === E.P.but; return { e: 'part', ...t, bon: E.bon }; } const i = +id.slice(1); if (id[0] !== 'p') return null; if (E.P.vis[i]) return { e: 'nonVis', i }; E.o[i] = 1 - E.o[i]; return { e: 'planche', i }; },
    fini: E => E.bon, conseil(E) { const b = this.trouver(E.P, E.o); return ['touche', b.length ? 'p' + b[0] : 'bille']; }, coups: () => range(10).map(i => ['touche', 'p' + i]), mots: ['Touche la bille pour la lâcher, et les planches pour les pencher.', 'Pars du panier et remonte : quelles planches y mènent ? Celles qui ont des vis ne bougent pas.'],
  },

  /* 13 ─ Un caméléon grognon se calme quand la bassine prend sa couleur. */
  cameleon: {
    titre: 'Le caméléon caché', dur: 2, toutes: () => [[1, 1, 0], [1, 0, 1], [0, 1, 1], [2, 1, 0], [2, 0, 1], [1, 2, 0], [0, 2, 1], [1, 0, 2], [0, 1, 2]].flatMap(but => perms([0, 1, 2]).map(ordre => ({ but, ordre }))), tirer: r => au(r, REGLES.cameleon.toutes()), debut: P => ({ P, mix: [0, 0, 0], vu: 0, pari: false }),
    jouer(E, [v, id, c]) { if (v === 'touche' && id === 'cameleon') { E.vu++; return { e: 'montre' }; } if (v === 'touche' && id === 'bonde') { if (!E.mix.some(Boolean)) return null; E.mix = [0, 0, 0]; return { e: 'vide' }; } if (v !== 'pose' || id[0] !== 'f') return null; const i = +id[1]; if (c === 'table') return { e: 'pose' }; if (c === 'cameleon') return { e: 'nonGoutte' }; if (c !== 'bassine') return null; const n = E.mix.reduce((a, b) => a + b, 0); if (n >= 3) return { e: 'nonDeborde' }; E.mix[i]++; return { e: 'goutte', i, rate: n === 2 && !this.fini(E) }; },
    fini: E => E.mix.every((x, i) => x === E.P.but[i]), conseil: E => { const { but } = E.P; if (!E.vu) return ['touche', 'cameleon']; if (E.mix.some((x, i) => x > but[i])) return ['touche', 'bonde']; return ['pose', 'f' + E.mix.findIndex((x, i) => x < but[i]), 'bassine']; },
    coups: () => [['touche', 'cameleon'], ['touche', 'bonde'], ...range(3).map(i => ['pose', 'f' + i, 'bassine'])], mots: ['Tiens, un coin de table qui cligne des yeux… Touche-le.', 'Verse les encres dans la bassine pour obtenir sa couleur. Les taches de son dos disent combien de gouttes.'],
  },

  /* 14 ─ On tourne l'horloge, le soleil suit, et l'ombre du cadran avec lui. */
  cadran: {
    titre: "L'heure de l'ombre", dur: 2, H: 12, tirer: r => { const but = ent(r, 7); return { but, h: but === 3 ? 6 : 4 }; }, toutes: () => range(7).map(but => ({ but, h: but === 3 ? 6 : 4 })), nuit: h => h < 1 || h > 7, debut: P => ({ P, h: P.h, vu: false, tient: 0 }),
    jouer(E, [v, id, n]) { if (id !== 'horloge') return null; E.h = mod(E.h + (n === -1 ? -1 : 1), 12); E.tient = 0; if (this.nuit(E.h)) E.vu = true; return { e: 'heure', h: E.h }; }, temps(E, dt) { if (E.h === E.P.but + 1) { E.tient += dt; if (E.tient > .9 && E.tient - dt <= .9) return { e: 'juste' }; } }, fini: E => E.tient > .9,
    conseil: E => { if (!E.vu) return ['tourne', 'horloge', vers(E.h, 0, 12)]; return E.h === E.P.but + 1 ? ['attend'] : ['tourne', 'horloge', vers(E.h, E.P.but + 1, 12)]; }, coups: () => [['tourne', 'horloge', 1], ['tourne', 'horloge', -1], ['touche', 'rien']], mots: ["Tourne l'aiguille de l'horloge : le temps passe !", 'La nuit, une pierre brille. Le jour, pose l\'ombre du bâton dessus.'],
  },

  /* 15 ─ Cinq ficelles emmêlées, deux loquets… et des surprises au bout des autres. */
  ficelles: {
    titre: 'Les ficelles', dur: 1, tirer: r => ({ p: melange(r, range(5)), g: ent(r, 1e6) }), toutes: () => perms(range(5)).map((p, g) => ({ p, g })), debut: P => ({ P, tire: [false, false, false, false, false], loquets: 0 }),
    jouer(E, [v, id]) { if (v !== 'touche' || id[0] !== 'f') return null; const i = +id[1], o = E.P.p[i]; if (o < 2) { if (E.tire[i]) return { e: 'mou', i, o }; E.tire[i] = true; E.loquets++; return { e: 'loquet', i, o }; } return { e: ['nonCanard', 'nonConfettis', 'nonGant'][o - 2], i, o }; },
    fini: E => E.loquets === 2, conseil: E => ['touche', 'f' + E.P.p.findIndex((o, i) => o < 2 && !E.tire[i])], coups: () => range(5).map(i => ['touche', 'f' + i]).filter(() => true), mots: ['Deux ficelles ouvrent la cage. Les autres… surprise !', 'Pars de la cage et suis la ficelle avec le doigt, jusqu\'à son anneau.'],
  },

  /* 16 ─ Des blocs de bois coincés dans une boîte. */
  blocs: {
    titre: 'Ça coince !', dur: 3, plans: ['1220 0421 0220 0123 0322 1023 0423', '1220 0222 1121 1320 0322 1432 0422', '1220 1423 0023 0320 0221 0421 0322', '1220 1430 1021 0422 0322 1423 0222', '1220 0120 0322 1321 1432 1022 0221', '1220 0221 0321 0421 0020 1431 1021', '1220 0221 0020 0321 1323 1320 1031', '1220 0223 1123 1320 0221 1423 0322', '1220 0221 0321 1423 1031 1321 0421', '1220 0322 1423 0421 0223 0120 1122', '1220 0023 1020 1022 0222 0322 1432', '1220 1423 0223 0221 0020 0321 1021', '1220 0323 0321 0221 0020 1031 0421', '1220 0120 0222 1432 0322 1022 0023', '1220 0020 0322 0023 1022 0222 1431', '1220 0222 0020 0421 1122 0123 1432'],
    // une pièce : couchée ou debout, sa ligne, sa longueur, sa position ; la première est celle qui doit sortir
    lire: (s, miroir) => s.split(' ').map(m => { let [h, f, n, p] = [...m].map(Number); if (miroir) h ? f = 4 - f : p = 5 - n - p; return { h: !!h, f, n, p }; }), toutes() { return this.plans.flatMap(s => [false, true].map(m => ({ B: this.lire(s, m) }))); }, tirer: r => au(r, REGLES.blocs.toutes()), debut: P => ({ P, p: P.B.map(b => b.p) }),
    libre(P, p, i) { const g = new Int8Array(25), { h, f, n } = P.B[i]; P.B.forEach((b, j) => { if (j !== i) for (let k = 0; k < b.n; k++) g[b.h ? b.f * 5 + p[j] + k : (p[j] + k) * 5 + b.f] = 1; }); const vide = t => t >= 0 && t < 5 && !g[h ? f * 5 + t : t * 5 + f]; let a = p[i], b = p[i]; while (vide(a - 1)) a--; while (vide(b + n)) b++; return [a, b]; },
    jouer(E, [v, id, n]) { const i = +id?.slice(1); if (v !== 'glisse' || id[0] !== 'b') return null; const [a, b] = this.libre(E.P, E.p, i), q = Math.max(a, Math.min(b, n)); if (q === E.p[i]) return n === q ? null : { e: 'nonBute', i }; E.p[i] = q; return { e: 'bloc', i }; }, fini: E => E.p[0] === 3,
    conseil(E) { return chemin(E.p, String, p => E.P.B.flatMap((_, i) => { const [a, b] = this.libre(E.P, p, i), o = []; for (let q = a; q <= b; q++) if (q !== p[i]) { const n = [...p]; n[i] = q; o.push([['glisse', 'b' + i, q], n]); } return o; }), p => p[0] === 3)[0]; },
    coups: E => E.P.B.flatMap((_, i) => range(4).map(q => ['glisse', 'b' + i, q])), mots: ['Fais glisser les blocs de bois. Le petit tiroir de la lueur doit sortir à droite.', 'Libère le passage à droite de la lueur, en commençant par le bloc le plus gênant.'],
  },

  /* 17 ─ Une lampe sans ampoule… et une ampoule dans l'interface du jeu. */
  ampoule: {
    titre: 'Il fait tout noir', dur: 2, page: true, toutes: () => [0, 1].flatMap(cote => [0, 1, 2].map(ordre => ({ cote, ordre }))), tirer: r => ({ cote: ent(r, 2), ordre: ent(r, 3) }), debut: P => ({ P, prise: false, ou: 'page' }),
    jouer(E, [v, id, c]) { if (v !== 'pose') return null; if (id === 'fiche') { if (c === 'mur' && !E.prise) { E.prise = true; return { e: E.ou === 'douille' ? 'lumiere' : 'clic' }; } if (c === 'table' && E.prise) { E.prise = false; return { e: 'pose' }; } return c === 'table' ? { e: 'pose' } : null; } if (id === 'ampoule') { if (c === 'douille') { if (E.ou === c) return null; E.ou = c; return { e: E.prise ? 'lumiere' : 'visse' }; } if (c === 'table') { E.ou = 'table'; return { e: 'pose' }; } if (c === 'page') { E.ou = 'page'; return { e: 'pose' }; } } if (['poire', 'oeuf', 'bouchon'].includes(id)) return c === 'douille' ? { e: 'nonLampe', id } : c === 'table' ? { e: 'pose' } : null; return null; },
    fini: E => E.prise && E.ou === 'douille', conseil: E => E.prise ? ['pose', 'ampoule', 'douille'] : ['pose', 'fiche', 'mur'], coups: () => [['pose', 'fiche', 'mur'], ['pose', 'fiche', 'table'], ['pose', 'ampoule', 'table'], ['pose', 'poire', 'douille'], ['pose', 'oeuf', 'douille']], mots: ["La lampe est débranchée. Et il lui manque quelque chose, non ?", "Une ampoule ? Tu en vois une depuis le début… mais pas sur la table. Regarde les bords de l'écran !"],
  },

  /* 18 ─ Un gramophone sans bouton : c'est le bouton du son de la page qui l'arrête (ou qui réveille le dormeur) ; « muet » veut dire sans musique. */
  silence: {
    titre: 'Quel boucan !', dur: 1, page: true, toutes: () => [{ muet: true }, { muet: false }], tirer: r => ({ muet: r() < .5 }), debut: P => ({ P, muet: !P.muet, tient: 0, bouton: false }), // P.muet : l'état voulu
    jouer(E, [v, id, c]) { if (v === 'son') { if (E.muet === c) return null; E.muet = c; E.tient = 0; return { e: c ? 'chut' : 'musique' }; } if (v === 'touche' && id === 'gramophone') { E.bouton = !E.bouton; return { e: 'nonBouton' }; } if (v === 'touche' && id === 'coquille') return { e: 'nonToc' }; if (v === 'pose' && id === 'coussin') return c === 'pavillon' ? { e: 'nonCoussin' } : { e: 'pose' }; return null; },
    temps(E, dt) { if (E.muet === E.P.muet) E.tient += dt; }, fini: E => E.tient > 2.2, conseil: E => E.muet === E.P.muet ? ['attend'] : ['son', 'page', E.P.muet], coups: () => [['son', 'page', true], ['son', 'page', false], ['touche', 'gramophone'], ['touche', 'coquille']], mots: E => E.P.muet ? ['Trop de bruit ! La lueur se cache dans sa coquille.', "Le gramophone n'a plus de bouton. Mais le même dessin se trouve en haut de l'écran…"] : ['Trop de silence : la lueur s\'est endormie.', "Le gramophone n'a plus de bouton. Mais le même dessin se trouve en haut de l'écran…"],
  },

  /* 19 ─ On retourne toute l'image pour faire tomber la bille. */
  penche: {
    titre: 'Sens dessus dessous', dur: 3, page: true, DIR: [[0, 1], [1, 0], [0, -1], [-1, 0]], // vers où tombe la bille, dans la boîte
    tombe(P, c, g) { const [dx, dy] = this.DIR[g]; for (let n = 0; n < 9; n++) { if (c === P.but) return c; const x = c % 5 + dx, y = (c / 5 | 0) + dy, d = y * 5 + x; if (x < 0 || y < 0 || x > 4 || y > 4 || !P.ouvert.has(lien(c, d))) return c; c = d; } return c; },
    route(P, s) { return chemin(s, e => e.join(), ([c, g]) => [1, -1].map(d => { const h = mod(g + d, 4); return [['penche', 'page', d], [this.tombe(P, c, h), h]]; }), e => e[0] === P.but); },
    tirer(r) { for (; ;) { const P = { ...labyrinthe(r, 5, 5, 7), but: ent(r, 25) }, b = ent(r, 25); if (b === P.but) continue; P.bille = this.tombe(P, b, 0); if (P.bille === P.but) continue; const L = this.route(P, [P.bille, 0]); if (!L || L.length < 4 || L.length > 8) continue; let ok = true; const vus = new Set(), pile = [[P.bille, 0]]; while (ok && pile.length) { const s = pile.pop(); if (vus.has(s + '') || s[0] === P.but) continue; vus.add(s + ''); if (!this.route(P, s)) ok = false; for (const d of [1, -1]) { const h = mod(s[1] + d, 4); pile.push([this.tombe(P, s[0], h), h]); } } if (ok) return P; } }, // jamais de cul-de-sac
    toutes: () => semees(r => REGLES.penche.tirer(r), 60), debut: P => ({ P, c: P.bille, g: 0, tours: 0 }), jouer(E, [v, , d]) { if (v !== 'penche') return null; d = d === -1 ? -1 : 1; E.tours += d; E.g = mod(E.g + d, 4); const a = E.c; E.c = this.tombe(E.P, a, E.g); return { e: 'penche', d, roule: a !== E.c }; },
    fini: E => E.c === E.P.but, conseil(E) { return this.route(E.P, [E.c, E.g])[0]; }, coups: () => [['penche', 'page', 1], ['penche', 'page', -1]], mots: ["La bille ne veut pas bouger… et si c'était l'image qui bougeait ?", "Fais tourner toute l'image avec les flèches des coins. La bille tombe toujours vers le bas."],
  },

  /* 20 ─ Une lueur très timide : elle ne sort que si on ne touche à rien. */
  patience: {
    titre: 'Ne touche à rien', dur: 1, page: true, toutes: () => [0, 1, 2].map(ordre => ({ ordre })), tirer: r => ({ ordre: ent(r, 3) }), debut: P => ({ P, calme: 0, peurs: 0 }), jouer(E, [v, id]) { if (v !== 'touche') return null; const c = E.calme; E.calme = 0; if (c > 1.5) E.peurs++; return { e: ['nonBouton', 'nonCanard', 'nonCloche'][['bouton', 'canard', 'cloche'].indexOf(id)] || 'peur', sorti: c > 1.5 }; }, temps(E, dt) { E.calme += dt; }, fini: E => E.calme > 7.5,
    conseil: () => ['attend'], coups: () => [['touche', 'bouton'], ['touche', 'canard'], ['touche', 'cloche'], ['attend']], mots: ['Elle est très timide. Un geste, et hop, elle rentre !', 'Le gros bouton est tentant… mais le secret est de ne rien faire du tout.'],
  },
};
for (const id in REGLES) { const R = REGLES[id]; R.id = id; R.toutes ||= () => semees(r => R.tirer(r)); }

// le rayon des miroirs, case par case
export function rayon(E) {
  const { L, H } = REGLES.miroirs, P = E.P, ou = new Map(P.M.map((m, i) => [m.c, i])); let x = -1, y = P.s, dx = 1, dy = 0; const pts = [[-1, P.s]];
  for (let n = 0; n < 60; n++) { x += dx; y += dy; const c = y * L + x; if (x < 0 || y < 0 || x >= L || y >= H) { pts.push([x - dx * .45, y - dy * .45]); return { pts, touche: false }; } if (c === P.but) { pts.push([x, y]); return { pts, touche: true }; } const i = ou.get(c); if (i === undefined || (i === P.libre && E.ou === 'table')) continue; pts.push([x, y]); [dx, dy] = E.o[i] ? [dy, dx] : [-dy, -dx]; } return { pts, touche: false };
}

/* ── Le tirage : chaque boîte a une énigme qui joue avec la page et quatre autres ; rien ne revient avant d'avoir tout vu ── */
export const NB = 5;
export function boite(sac, r = Math.random) {
  const page = Object.keys(REGLES).filter(k => REGLES[k].page), autres = Object.keys(REGLES).filter(k => !REGLES[k].page), prend = (nom, tous, n) => { let L = (sac[nom] || []).filter(k => tous.includes(k)); const o = []; while (o.length < n) { if (!L.length) L = melange(r, tous.filter(k => !o.includes(k))).sort((a, b) => (sac.vus || []).includes(a) - (sac.vus || []).includes(b)); o.push(L.shift()); } sac[nom] = L; return o; };
  const L = [...prend('autres', autres, NB - 1), ...prend('page', page, 1)].map(k => [k, REGLES[k].dur + r() * .8 + (REGLES[k].page ? .3 : 0)]).sort((a, b) => a[1] - b[1]).map(x => x[0]); sac.vus = L; return L;
}
