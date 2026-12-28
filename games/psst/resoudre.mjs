// Vérifie que chaque énigme se résout, avec toutes ses variantes, même après des gestes au hasard : node games/psst/resoudre.mjs
import { REGLES, graine, boite, NB } from './regles.js';
let erreurs = 0; const dire = m => { erreurs++; console.log('✗ ' + m); };
for (const [id, R] of Object.entries(REGLES)) {
  const V = R.toutes(); let max = 0, total = 0;
  const resoudre = (E, quand) => { let n = 0; while (!R.fini(E)) { if (n++ > 120) return dire(`${id} ${quand} : pas résolue en 120 gestes`), 0; const c = R.conseil(E); if (!c || c.includes(undefined)) return dire(`${id} ${quand} : conseil vide`), 0; if (c[0] === 'attend') { if (!R.temps) return dire(`${id} : rien à attendre`), 0; R.temps(E, .5); } else { const e = R.jouer(E, c); if (!e || e.e.startsWith('non')) return dire(`${id} ${quand} : le conseil ${c} ne marche pas`), 0; } } return n; };
  V.forEach((P, i) => {
    if (R.fini(R.debut(P))) dire(`${id} n° ${i} : déjà résolue au départ`); const n = resoudre(R.debut(P), `n° ${i}`); max = Math.max(max, n); total += n;
    const r = graine(i + 1); for (let k = 0; k < 4; k++) { const E = R.debut(P); for (let j = 0; j < 12 * (k + 1) && !R.fini(E); j++) { const L = R.coups(E), c = L[r() * L.length | 0]; if (c[0] !== 'attend') R.jouer(E, c); R.temps?.(E, r() * .6); } resoudre(E, `n° ${i} après des gestes au hasard`); }
  });
  for (let g = 0; g < 200; g++) if (R.fini(R.debut(R.tirer(graine(g))))) dire(`${id} : tirage ${g} déjà résolu`);
  console.log(`${id.padEnd(11)} ${String(V.length).padStart(4)} variantes, ${(total / V.length).toFixed(1)} gestes en moyenne, ${max} au plus`);
}
// le tirage : vingt énigmes en quatre boîtes sans une seule répétition, puis jamais la même dans deux boîtes de suite
for (let g = 0; g < 300; g++) { const r = graine(g), sac = {}, B = Array.from({ length: 12 }, () => boite(sac, r)); if (new Set(B.slice(0, 4).flat()).size !== Object.keys(REGLES).length) dire(`tirage ${g} : une énigme revient trop tôt`); B.forEach((b, i) => { if (new Set(b).size !== NB) dire(`tirage ${g} : doublon dans une boîte`); if (i && b.some(k => B[i - 1].includes(k))) dire(`tirage ${g} : répétition d'une boîte à l'autre`); }); }
console.log(erreurs ? `${erreurs} erreurs` : `✓ ${Object.keys(REGLES).length} énigmes, toutes résolues`); process.exit(erreurs ? 1 : 0);
