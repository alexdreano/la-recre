// Vérifie les plans des boutiques et le rythme du jeu avec un robot : node games/dring/parcours.mjs [boutique]
// « node games/dring/parcours.mjs regler » recalcule prix.js pour que chaque agrandissement tombe au bon moment.
import { writeFileSync } from 'node:fs';
import { BOUTIQUES, LIBRES } from './boutiques.js';
import { creerEpicerie, arrondi } from './economie.js';
import { PRIX } from './prix.js';
const arg = process.argv.slice(2), regler = arg.includes('regler'), voulue = arg.find(a => BOUTIQUES.some(b => b.id === a)); let fautes = 0; const faute = m => { fautes++; console.log('✗ ' + m); };
const graine = n => () => { n |= 0; n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const PASD = 1 / 30;

/* ── Les plans : rien ne se chevauche, tout s'atteint ── */
for (const B of BOUTIQUES) { if (voulue && B.id !== voulue) continue; const N = B.id, L = B.postes.filter(p => p.w || /deco[345]/.test(p.id)).map(p => ({ ...p, w: p.w || .8, d: p.d || .8 })); L.push({ id: 'porc', x: B.porc[0], z: B.porc[1], w: .8, d: .7 }, { id: 'livraison', x: B.livraison[0], z: B.livraison[1], w: 1, d: .9 });
  L.forEach((a, i) => { if (!Object.values(B.salles).some(r => a.x - a.w / 2 >= r[0] + .02 && a.x + a.w / 2 <= r[2] - .02 && a.z - a.d / 2 >= r[1] + .02 && a.z + a.d / 2 <= r[3] - .02)) faute(`${N} : ${a.id} déborde de sa salle`); for (const b of L.slice(i + 1)) if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.z - b.z) < (a.d + b.d) / 2) faute(`${N} : ${a.id} touche ${b.id}`); for (const [u, v, r] of [...B.passages, ['porte', '', B.porte]]) if (a.x + a.w / 2 + .3 > r[0] && a.x - a.w / 2 - .3 < r[2] && a.z + a.d / 2 + .1 > r[1] && a.z - a.d / 2 - .1 < r[3]) faute(`${N} : ${a.id} gêne le passage ${u}-${v}`); });
  const G = creerEpicerie(N, () => { }, { faits: B.postes.map(p => p.id) }, graine(1)); for (const m of G.M.values()) if (m.w) for (const c of m.g === 'atelier' ? ['e', 's'] : ['']) { const [x, z] = G.acces(m, c); if (Math.hypot(Math.max(Math.abs(x - m.x) - m.w / 2, 0), Math.max(Math.abs(z - m.z) - m.d / 2, 0)) > .7) faute(`${N} : ${m.id}${c} hors d'atteinte`); }
  for (const p of B.postes) { if (p.file) p.file.forEach(([x, z], i) => { if (!G.C.libre(x, z, .2, true)) faute(`${N} : ${p.id}, place ${i} de la file encombrée`); }); if (p.g === 'plus' && p.quoi !== 'deco' && !G.C.libre(p.x, p.z, .25)) faute(`${N} : ${p.id} mal placé`); } if (new Set(B.postes.map(p => p.id)).size !== B.postes.length) faute(`${N} : deux postes du même nom`); for (const p of B.postes) for (const a of p.apres) if (!B.postes.some(q => q.id === a)) faute(`${N} : ${p.id} attend ${a}`); }

/* ── Le rythme voulu, en secondes, du n-ième agrandissement ── */
const but = n => n < 2 ? 20 : n < 5 ? 32 : n < 12 ? 44 : n < 22 ? 60 : n < 34 ? 76 : 92;
function partie(id, adresse, seme, { max = 5400, prix } = {}) {
  let achats = [], n = 0, G; const g = creerEpicerie(id, (e, p) => { if (e === 'agrandi') { achats.push([p.id, G.T]); } }, {}, graine(seme)); G = g; let gele = 0, vend = 0, pireVide = 0;
  if (prix) for (const p of g.postes) p.prix = prix[p.i] ?? 1e9; const B = BOUTIQUES.find(b => b.id === id); let avant = 0, tg = 0, depuis = 0; const chrono = [], fige = {};
  for (let t = 0; t < max && g.faits.size < B.postes.length; t += PASD) { const m = g.robot(adresse, PASD); g.avance(PASD, m[0], m[1]); for (const v of g.M.values()) if (v.g === 'etal') { const s = [...g.M.values()].filter(q => q.bien === v.bien && q.g !== 'etal'); fige[v.id] = v.n === 0 && s.length && s.every(q => q.n >= 4) ? (fige[v.id] || 0) + PASD : 0; if (fige[v.id] > 240) { faute(`${id} (adresse ${adresse}) : ${v.id} reste vide depuis 4 min alors que la réserve est pleine, à ${g.T | 0} s`); fige[v.id] = -1e9; } } if (g.stats.gagne !== vend) { vend = g.stats.gagne; gele = 0; } else { gele += PASD; pireVide = Math.max(pireVide, gele); } if (achats.length > n) { n = achats.length; chrono.push(g.T - depuis); depuis = g.T; } if (gele > 120) { faute(`${id} (adresse ${adresse}, graine ${seme}) : plus rien ne se vend à ${g.T | 0} s, ${n} agrandissements ; pile ${g.J.pile}, bourse ${g.bourse}, conseil ${JSON.stringify(g.conseil()?.quoi)}, clients ${g.clients.map(c => c.etat + ':' + (c.envies[0]?.b || ''))}`); break; } }
  return { g, chrono, achats, pireVide };
}
if (regler && !voulue) { // une boutique par processus, en même temps
  const { execFile } = await import('node:child_process'), tout = {}; await Promise.all(BOUTIQUES.map(b => new Promise((ok, non) => execFile(process.execPath, [new URL(import.meta.url).pathname, 'regler', b.id], (e, sortie) => { if (e && !sortie) return non(e); tout[b.id] = sortie.trim().split('\n').at(-1).split(' ').slice(1).map(Number); console.log(sortie.trim()); ok(); }))));
  writeFileSync(new URL('./prix.js', import.meta.url), `// Prix des agrandissements, calculés par le robot : node games/dring/parcours.mjs regler. Ne pas modifier à la main.\nexport const PRIX = {\n${BOUTIQUES.map(b => `  ${b.id}: [${tout[b.id].join(', ')}],`).join('\n')}\n};\n`); process.exit(0);
}
if (regler) {
  const tout = {}; for (const B of BOUTIQUES) { if (voulue && B.id !== voulue) continue;
    // on joue avec un robot moyen ; chaque prix est ce qu'il gagne pendant le temps voulu. Trois passages, trois hasards, et la moyenne.
    let prix = B.postes.map(() => 0); const essais = []; for (const s of [3, 8, 21, 34]) { const P = B.postes.map(() => 0); let G, der = 0, gagne = 0, k = 0; const g = creerEpicerie(B.id, () => { }, {}, graine(s)); G = g; for (const p of g.postes) p.prix = 1e9;
      while (g.faits.size < B.postes.length) { const m = g.robot(.7, PASD); g.avance(PASD, m[0], m[1]); if (g.T - der > but(k)) { const p = g.zones()[0]; P[p.i] = Math.max(5, g.stats.gagne - gagne); gagne = g.stats.gagne; der = g.T; k++; g.paye[p.id] = 0; g.bourse = 0; g.acheter(p); } } essais.push(P); }
    prix = prix.map((_, i) => { const L = essais.map(P => P[i]); return i < LIBRES ? 0 : L.reduce((a, b) => a + b, 0) / L.length; }); // lissé : le prix ne redescend pas brutalement
    const li = prix.map((v, i) => i < LIBRES ? 0 : arrondi((prix.slice(Math.max(LIBRES, i - 2), i + 3).reduce((a, b) => a + b, 0) / prix.slice(Math.max(LIBRES, i - 2), i + 3).length * .6 + v * .4) * (/bras|pas/i.test(B.postes[i].id) ? .9 : B.postes[i].g === 'salle' ? 1.1 : 1))); tout[B.id] = li; console.log(B.id, li.join(' ')); }
  process.exit(fautes ? 1 : 0);
}
if (!voulue) { const { execFile } = await import('node:child_process'); await Promise.all(BOUTIQUES.map(b => new Promise(ok => execFile(process.execPath, [new URL(import.meta.url).pathname, b.id], (e, sortie) => { if (e) fautes++; console.log((sortie || String(e)).trim()); ok(); })))); process.exit(fautes ? 1 : 0); }
for (const B of BOUTIQUES) { if (B.id !== voulue) continue; for (const [a, s] of [[.3, 5], [.75, 6], [1, 7]]) { const { g, chrono, achats, pireVide } = partie(B.id, a, s, { max: 9000 }), m = (i, j) => { const L = chrono.slice(i, j); return L.length ? (L.reduce((x, y) => x + y, 0) / L.length).toFixed(0) + ' s (max ' + Math.max(...L).toFixed(0) + ')' : '-'; };
  const triste = g.stats.boudeurs / (g.stats.boudeurs + g.stats.ravis); if (triste > .14) faute(`${B.id}, adresse ${a} : ${(triste * 100).toFixed(0)} % de boudeurs, c'est trop`);
  if (process.env.DETAIL) console.log(chrono.map((c, i) => achats[i][0] + ' ' + c.toFixed(0)).join(', '));
  if (g.faits.size < B.postes.length) faute(`${B.id}, adresse ${a} : ${g.agrandis} agrandissements sur ${g.total}`); if (Math.max(...chrono.slice(0, 10)) > 130) faute(`${B.id}, adresse ${a} : trop d'attente au début`); console.log(`${B.id} · adresse ${a} : tout agrandi en ${(g.T / 60).toFixed(0)} min ; par agrandissement, au début ${m(0, 8)}, puis ${m(8, 25)}, puis ${m(25, 99)} ; ${g.stats.ravis} ravis, ${g.stats.boudeurs} boudeurs ; plus long temps sans vente ${pireVide.toFixed(0)} s`); } }
console.log(fautes ? `${fautes} problème(s)` : '✓ plans et rythme en ordre'); process.exit(fautes ? 1 : 0);
