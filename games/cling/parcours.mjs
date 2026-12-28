// Preuve que chaque niveau se finit : node games/cling/parcours.mjs [numéro]. Rejoue sans affichage les montages enregistrés dans niveaux.js,
// avec la même physique que le jeu. Contrôle le stock, la place de chaque objet, les étoiles, et que deux essais identiques donnent le même résultat au bit près.
import { NIVEAUX } from './niveaux.js';
import { PIECES, Essai, etoiles, gene, obstacles } from './pieces.js';
const seul = +process.argv[2] || 0, fautes = []; let essais = 0;
const jouer = (N, S) => { const e = new Essai(N, S); e.jouer(); essais++; const b = e.M.billes; return { e, empreinte: b.map(b => [b.x, b.y, b.a].map(v => v.toString(36))).join() }; };
NIVEAUX.forEach((N, i) => {
  if (seul && seul !== i + 1) return; const nom = `${String(i + 1).padStart(2)} ${N.nom}`, dire = m => fautes.push(`${nom} : ${m}`), lignes = [];
  if (new Essai(N, []).jouer() === 'gagne') dire('se gagne sans rien poser');
  N.sols.forEach((S, j) => {
    const n = {}; for (const p of S) { n[p.k] = (n[p.k] || 0) + 1; if (!PIECES[p.k] || n[p.k] > (N.stock[p.k] || 0)) dire(`montage ${j + 1} : trop de « ${p.k} »`); const g = gene(p, obstacles(N, S, p)); if (g && g[2] > .03) dire(`montage ${j + 1} : « ${p.k} » touche un autre objet (${g[2].toFixed(2)})`); }
    const a = jouer(N, S), b = jouer(N, S); if (a.empreinte !== b.empreinte) dire(`montage ${j + 1} : deux essais différents`);
    const t = etoiles(N, a.e, S.length), nb = t.but + t.cloche + t.peu; if (!t.but) dire(`montage ${j + 1} : n'arrive pas`); else if (!j && nb < 3) dire(`le premier montage ne donne que ${nb} étoile(s)`);
    lignes.push(`${S.length} objet${S.length > 1 ? 's' : ''} ${'★'.repeat(nb)}${'☆'.repeat(3 - nb)} ${a.e.M.t.toFixed(1)} s`);
  });
  console.log(nom.padEnd(24), lignes.join('   ·   '));
});
if (fautes.length) { console.error('\n' + fautes.join('\n')); process.exit(1); } console.log(`\nTout se finit : ${seul ? 1 : NIVEAUX.length} niveaux, ${essais} essais.`);
