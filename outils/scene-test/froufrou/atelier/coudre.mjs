// Coupe toute la garde-robe : un petit fichier par vêtement, par coiffure et par barbe, que le jeu va chercher quand on le choisit, et la liste de ce qui existe.
//   node outils/scene-test/froufrou/atelier/coudre.mjs [1/3]      écrit games/froufrou/rust/habits/*.bin, en entier ou le premier tiers ; `coudre.mjs 0` : la liste seule, src/catalogue.json
import { mkdirSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
globalThis.matchMedia ??= () => ({ matches: false }); const { Codeur, ecrire, ecarts } = await import('./coupe.mjs');
const { ITEMS, va, ofCat, nom, teintes } = await import('./catalog.js'), { gabarit, buildBody, MOD } = await import('./body.js'), { HAIRS, FRINGES, BARBES, coiffures, coiffe, buildBarbe } = await import('./hair.js'), { THEMES } = await import('./themes.js');
const ICI = fileURLToPath(new URL('.', import.meta.url)), OU = ICI + '../../../../games/froufrou/rust/habits/', [part, parts] = (process.argv[2] || "1/1").replace(/^0$/, "0/1").split('/').map(Number); mkdirSync(OU, { recursive: true });
let n = 0, poids = 0, points = 0; const amoi = () => part && n++ % parts === part - 1;
const TETE = { tete: 'headfix', boucles: 'headfix', lunettes: 'headfix' };
function ecrit(fichier, tete, C) { const t = Buffer.from(JSON.stringify(tete)), l = Buffer.alloc(4); l.writeUInt32LE(t.length); const b = Buffer.concat([l, t, Buffer.from(C.fin())]); writeFileSync(OU + fichier + '.bin', b); poids += b.length; }
const morceaux = (it, o) => it.b({ over: .002, vol: 0, ...o }).filter(p => p.g.n), fiche = (it, p) => ({ f: p.f, c: p.c, pat: p.pat ? 1 : 0, uv: p.uv ? 1 : 0, k: p.kind || TETE[it.cat] || 'body', ...(p.taille ? { taille: 1 } : {}) });
const pareil = (a, b) => a.length === b.length && a.every((p, i) => p.g.n === b[i].g.n && p.g.pos.every((v, j) => Math.abs(v - b[i].g.pos[j]) < 1e-7));
const infos = {}; const listes = {};
for (const m of ['f', 'h']) {
  gabarit(m); const L = ITEMS.filter(va), haut = c => c === 'haut' || c === 'ensemble', O = [...new Set([.001, .0105, ...L.filter(i => haut(i.cat)).map(i => i.over || .0105)])].sort((a, b) => a - b); // les épaisseurs qu'un haut peut avoir
  for (const it of L) if (amoi()) {
    const C = new Codeur(), nom_ = `${m}-${it.cat}-${it.id}`, tete = { v: [] };
    if (it.cat === 'haut') { // rentré dans une jupe (t), dans un pantalon (p), ou par-dessus
      const V = [['', morceaux(it, {})]]; const t = morceaux(it, { tuck: true, jupe: true }); if (!it.noTuck) V.push(['t', t]); else { const p = morceaux(it, { tuck: true, jupe: false }); if (!pareil(t, V[0][1])) V.push(['t', t]); if (!pareil(p, V[0][1])) V.push([pareil(p, t) ? 't' : 'p', p]); if (pareil(p, t) && V.length > 2) V.pop(); }
      for (const [k, P] of V) { tete.v.push({ k, p: P.map(p => fiche(it, p)) }); for (const p of P) { ecrire(C, p.g); points += p.g.n; } }
    } else if (it.cat === 'collier' || it.cat === 'dos') {
      const G = O.map(o => morceaux(it, { over: o })), memes = G.every(P => P.length === G[0].length && P.every((p, i) => p.g.n === G[0][i].g.n));
      if (memes) { const fixe = G.every(P => pareil(P, G[0])), b = 1; tete.v.push({ k: '', p: G[b].map(p => fiche(it, p)) }); const ordres = G[b].map(p => { points += p.g.n; return ecrire(C, p.g); });
        if (!fixe) { tete.over = O; G[b].forEach((p, i) => { let a = null, z = null; O.forEach((o, q) => { const k = q > 1 ? (o - O[q - 1]) / (O[q - 1] - O[q - 2]) : 0, D = ecarts(C, ordres[i], p.g, G[q][i].g, [a, z], k); z = a; a = D; }); }); }
        const V = [1, 2, 3, 4].map(v => morceaux(it, { over: O[b], vol: v })); if (it.cat === 'dos' && !V.every(P => pareil(P, G[b]))) { tete.vol = 4; G[b].forEach((p, i) => { let a = null, z = null; V.forEach((P, q) => { const D = ecarts(C, ordres[i], p.g, P[i].g, [a, z], q > 1 ? 1 : 0); z = a; a = D; }); }); }
      } else O.forEach((o, q) => { if (q && q < O.length - 1 && O[q + 1] - O[q] < .0045 && o !== .0105) return; tete.v.push({ k: 'o' + o, p: G[q].map(p => fiche(it, p)) }); for (const p of G[q]) { ecrire(C, p.g); points += p.g.n; } });
    } else { const P = morceaux(it, {}); tete.v.push({ k: '', p: P.map(p => fiche(it, p)) }); for (const p of P) { ecrire(C, p.g); points += p.g.n; } }
    ecrit(nom_, tete, C);
  }
  // les coiffures : la chevelure pour chaque épaisseur de haut (elle tombe sur les épaules), les élastiques, puis les deux franges
  for (const id of coiffures(m)) if (amoi()) { const C = new Codeur(), tete = { v: [] }, vues = []; const pose = (k, g) => { tete.v.push({ k, n: g.n }); if (g.n) { ecrire(C, g); points += g.n; } };
    for (let o = 0; o < 4; o++) { const r = coiffe(id, 'sans', o), i = vues.findIndex(v => v.every((g, k) => g.n === r[k].n && g.pos.every((x, j) => Math.abs(x - r[k].pos[j]) < 1e-7))); if (i >= 0) { tete.v.push({ k: 'o' + o, comme: i }); vues.push(vues[i]); continue; } vues.push(r); pose('o' + o, r[0]); pose('b' + o, r[1]); }
    for (const f in FRINGES) pose(f, coiffe(id, f, 0)[2]); ecrit(`${m}-cheveux-${id}`, tete, C); }
  if (amoi()) { const C = new Codeur(), b = buildBody(); for (const k of ['skin', 'suit', 'head']) { if (k === 'head') b[k].uv.fill(0); ecrire(C, b[k]); points += b[k].n; } ecrit(`${m}-corps`, { v: ['skin', 'suit', 'head'].map(k => ({ k, n: b[k].n })) }, C); }
  if (m === 'h') for (const id in BARBES) if (!['sans', 'naissante'].includes(id) && amoi()) { const C = new Codeur(), g = buildBarbe(id).g; ecrire(C, g); points += g.n; ecrit(`h-barbe-${id}`, { v: [{ k: '', n: g.n }] }, C); }
  // ce que la page et les règles doivent savoir de chaque article
  if (part === 0) for (const c of ['haut', 'bas', 'ensemble', 'collants', 'chaussures', 'collier', 'boucles', 'tete', 'lunettes', 'dos', 'mains']) listes[m + c] = ofCat(c).map(it => { const P = morceaux(it, { over: .01 }), pat = P.some(p => p.pat), q = { id: it.id, nom: nom(it), th: it.th, col: teintes(it), pat: it.pat }; if (pat) q.motif = 1; if (pat || P.some(p => p.c === 2)) q.deux = 1; for (const k of ['over', 'vol', 'heel', 'lift', 'out', 'pas', 'rentre', 'noTuck']) if (it[k] !== undefined) q[k] = it[k]; return q; });
}
if (part === 0) writeFileSync(ICI + '../src/catalogue.json', JSON.stringify({ themes: Object.fromEntries(Object.entries(THEMES)), articles: listes, coiffures: { f: coiffures('f').map(k => [k, HAIRS[k][0]]), h: coiffures('h').map(k => [k, HAIRS[k][0]]) }, franges: Object.entries(FRINGES), barbes: Object.entries(BARBES) }));
console.log(part, 'fichiers', Math.ceil(n / parts), 'Ko', (poids / 1e3).toFixed(0), 'points', points);
