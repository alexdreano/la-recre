// Vérification rapide avant de publier : node outils/verifier.mjs
import { readFileSync, existsSync, statSync, readdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'));
const erreurs = [], dire = m => erreurs.push(m), COMMUNS = ['cadre.js', 'son.js', 'tactile.js', 'mesure.js', 'cadre.css'];
const avecCadre = ou => readdirSync(ou, { withFileTypes: true }).filter(d => d.isDirectory() && existsSync(join(ou, d.name, 'cadre.js'))).map(d => d.name), jeux = avecCadre('games').map(j => 'games/' + j);
for (const j of avecCadre('.')) dire(`${j}/ est à la racine : ranger le jeu dans games/${j}/, et mettre ../../ devant commun/ et app/`);
const APART = ['games/froufrou']; // jeu sans les fichiers communs : il a sa propre interface, ses scripts sont dans js/

// 1. chaque script se lit sans erreur (copié en .mjs pour être lu comme un module)
const tmp = mkdtempSync(join(tmpdir(), 'recre-')), aLire = [];
for (const dossier of [...jeux, ...APART.map(j => j + '/js'), 'commun/rendu', 'portail', 'app', 'app/animaux', 'chiffres', 'outils', 'outils/banc', 'outils/fond']) for (const f of readdirSync(dossier).filter(f => /\.m?js$/.test(f))) {
  const src = readFileSync(join(dossier, f), 'utf8'), copie = join(tmp, aLire.length + '.mjs'); writeFileSync(copie, src); aLire.push([`${dossier}/${f}`, copie]);
  for (const [, chemin] of src.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) if (!existsSync(join(dossier, chemin))) dire(`${dossier}/${f} importe ${chemin}, qui n'existe pas`);
}
// quatre à la fois : bien plus vite qu'un par un, sans accaparer l'ordinateur
await Promise.all(Array.from({ length: 4 }, async () => { for (let q; (q = aLire.shift());) await new Promise(ok => execFile(process.execPath, ['--check', q[1]], (e, _, err) => { if (e) dire(`${q[0]} : ${String(err).split('\n').slice(0, 5).join('\n  ')}`); ok(); })); }));
rmSync(tmp, { recursive: true });

// 2. les fichiers communs sont identiques dans tous les jeux
for (const f of COMMUNS) { const ref = readFileSync(join(jeux[0], f), 'utf8'); for (const j of jeux) if (!existsSync(join(j, f)) || readFileSync(join(j, f), 'utf8') !== ref) dire(`${j}/${f} diffère de ${jeux[0]}/${f}`); }

for (const f of [...APART.map(j => j + '/js/mesure.js'), 'portail/mesure.js']) if (readFileSync(f, 'utf8') !== readFileSync(join(jeux[0], 'mesure.js'), 'utf8')) dire(`${f} diffère de ${jeux[0]}/mesure.js`);

// 3. la liste du portail pointe vers des dossiers et des images qui existent
const projets = JSON.parse(readFileSync('projets.json', 'utf8'));
for (const p of projets) { if (!existsSync(p.image)) dire(`${p.titre} : image absente (${p.image})`); if (!/^https:/.test(p.lien) && !p.bientot && !existsSync(join(p.lien, 'index.html'))) dire(`${p.titre} : ${p.lien}index.html absent`); }
const minis = JSON.parse(readFileSync('portail/img/mini/sources.json', 'utf8'));
for (const p of projets) if (existsSync(p.image) && (minis[p.image] !== createHash('sha1').update(readFileSync(p.image)).digest('hex') || ['mini', 'petit', 'grand'].some(d => !existsSync(p.image.replace(/\/img\/(\w+)\.jpg$/, `/img/${d}/$1.webp`))))) dire(`${p.titre} : miniature de l'accueil à refaire (node outils/minis.mjs)`);
// l'image du cube est facultative (la miniature la remplace), mais elle doit rester légère et servir à un jeu
const cubes = 'portail/img/cubes', attendues = projets.map(p => p.image.replace(/^.*\//, '').replace(/\.jpg$/, '.webp'));
if (existsSync(cubes)) for (const f of readdirSync(cubes).filter(f => f.endsWith('.webp'))) { if (!attendues.includes(f)) dire(`${cubes}/${f} ne sert à aucun jeu`); if (statSync(join(cubes, f)).size > 60 * 1024) dire(`${cubes}/${f} dépasse 60 Ko`); }
for (const j of [...jeux, ...APART]) if (!projets.some(p => p.lien === j + '/')) dire(`${j}/ n'est pas dans projets.json`);

// 4. (« essai » : une version à comparer, sans images de parties) la fiche et la recherche ont de quoi dire, et ce qui est calculé (pages, liste hors ligne) est à jour
for (const p of projets.filter(p => !p.bientot)) { for (const [k, ok] of [['mots', p.mots?.split(' ').length > 5], ['tags', p.tags?.length > 1], ['detail', p.detail?.length > 60], ['ajoute', Date.parse(p.ajoute)], ['scenes', p.essai || p.scenes?.length === 3]]) if (!ok) dire(`${p.titre} : « ${k} » absent ou trop court dans projets.json`); (p.scenes || []).forEach((_, i) => { const f = `portail/img/scenes/${p.lien.replace(/^games\/|\/$/g, '')}-${i + 1}.webp`; if (!existsSync(f)) dire(`${p.titre} : ${f} absent`); }); }
for (const o of [['pages.mjs', '--verifier'], ['chargement.mjs', '--verifier'], ['hors-ligne.mjs', '--verifier'], ['essai-recherche.mjs']]) try { execFileSync(process.execPath, [join('outils', o[0]), ...o.slice(1)], { stdio: 'pipe' }); } catch (e) { dire(String(e.stdout || e.stderr).trim()); }

// le moteur préparé dès l'accueil est bien celui que les jeux demandent
{ const A = jeux.map(j => /id="avance">(.*?)<\/script>/.exec(readFileSync(join(j, 'index.html'), 'utf8'))?.[1]).filter(Boolean).map(t => JSON.parse(t)).map(D => [...D.tous, ...D.rust]); for (const [, f] of readFileSync('portail/avance.js', 'utf8').matchAll(/'((?:rendu|three-)[^']+)'/g)) if (A.filter(L => L.includes('../../commun/' + f)).length < 20) dire(`portail/avance.js prépare commun/${f}, que peu de jeux demandent`); }

// 5. rien ne vient d'un autre site : bibliothèques et lettres sont dans commun/
for (const f of [...[...jeux, ...APART, 'app', 'app/animaux'].map(d => d + '/index.html'), 'index.html', '404.html']) if (/https:\/\/(cdn\.|fonts\.g|unpkg)/.test(readFileSync(f, 'utf8'))) dire(`${f} charge un fichier d'un autre site : le mettre dans commun/`);

// une simple avance prise au chargement : le jeu s'ouvre sans elle, un peu moins vite
try { const t = execFileSync(process.execPath, [join('outils', 'programmes.mjs'), '--verifier'], { encoding: 'utf8' }); if (t.startsWith('~')) console.log(t.trim()); } catch (e) { dire(String(e.stderr || e)); }

console.log(erreurs.length ? erreurs.map(e => '✗ ' + e).join('\n') : `✓ ${jeux.length + APART.length} jeux vérifiés : ${[...jeux, ...APART].map(j => j.slice(6)).join(', ')}`);
process.exit(erreurs.length ? 1 : 0);
