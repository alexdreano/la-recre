// Écrit hors-ligne.json : tout ce que l'application garde pour marcher sans réseau, avec une empreinte par fichier. node outils/hors-ligne.mjs
// L'application compare ces empreintes et ne télécharge que ce qui a changé. `--verifier` dit seulement si la liste est à jour.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'));
const P = JSON.parse(readFileSync('projets.json', 'utf8')).filter(p => !p.bientot);
const NON = /(^|\/)(orchestre|parcours|atelier)\.m?js$|\.md$|\/\./; // outils de fabrication, gardés seulement si le jeu les importe
const lister = d => readdirSync(d, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => join(f.parentPath, f.name).replace(/\\/g, '/'));
const src = L => L.filter(f => /\.(js|html|css)$/.test(f)).map(f => readFileSync(f, 'utf8')).join('\n');
const marque = f => { const h = createHash('sha1').update(readFileSync(f)); return [f.replace(/(^|\/)index\.html$/, '$1'), h.digest('hex').slice(0, 10), readFileSync(f).length]; };
// Les morceaux de Three.js, de Rapier et les lettres (dossier commun/) demandés par ces fichiers, et ce qu'ils demandent eux-mêmes
const THREE = 'commun/three-0.170.0/', RAPIER = 'commun/rapier-0.14.0/rapier.es.js';
function suivre(f, S) {
  if (S.has(f)) return; S.add(f); const t = readFileSync(f, 'utf8'), ici = m => join(dirname(f), m).replace(/\\/g, '/');
  if (/\.css$/.test(f)) for (const [, u] of t.matchAll(/url\(([^)]+)\)/g)) S.add(ici(u));
  else if (f.startsWith(THREE + 'jsm/') || f.startsWith('commun/rendu/')) for (const [, m] of t.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) suivre(m === 'three' ? THREE + 'build/three.module.min.js' : m.startsWith('three/addons/') ? THREE + 'jsm/' + m.slice(13) : ici(m), S);
  if (f === 'commun/rendu/theatre.js') for (const x of lister('commun/rendu/theatre')) S.add(x); // le moteur Rust, ses feuillages et ses animaux
}
function externes(L) {
  const t = src(L), S = new Set(); if (/(from|import)\s*\(?\s*['"]three['"]/.test(t)) suivre(THREE + 'build/three.module.min.js', S); for (const [, a] of t.matchAll(/['"]three\/addons\/([^'"]+\.js)['"]/g)) suivre(THREE + 'jsm/' + a, S);
  for (const [, a] of t.matchAll(/['"](?:\.\.\/)+(commun\/rendu\/[^'"]+\.js)['"]/g)) suivre(a, S);
  if (/(from|import)\s*\(?\s*['"]rapier['"]/.test(t)) suivre(RAPIER, S); for (const [, a] of t.matchAll(/href="(?:\.\.\/)*(commun\/[^"]+\.css)"/g)) suivre(a, S); return [...S].map(marque);
}

const jeux = {}, vus = new Map(); for (const p of P) { const d = p.lien.replace(/\/$/, ''), T0 = lister(d), S0 = src(T0.filter(f => !NON.test(f))), L = T0.filter(f => !NON.test(f) || S0.includes(`'./${f.split('/').pop()}'`)), id = d.replace(/^games\//, ''); jeux[id] = [...L.map(marque), ...(p.scenes || []).map((_, i) => `portail/img/scenes/${id}-${i + 1}.webp`).filter(existsSync).map(marque), marque(p.image.replace(/\/img\/(\w+)\.jpg$/, '/img/grand/$1.webp')), ...[`portail/img/heros/${id}.webp`].filter(existsSync).map(marque), ...externes(L)]; for (const [f] of jeux[id]) vus.set(f, (vus.get(f) || 0) + 1); }
const app = ['app/index.html', 'app/app.js', 'app/hors-ligne.js', 'app/app.css', 'app/animaux/index.html', 'app/animaux/atelier.html', 'app/animaux/galerie.css', 'app/animaux/images.css', 'app/animaux/accueil.js', 'app/animaux/galerie.js', 'app/animaux/images.js', 'app/animaux/tenue.js', 'app/animaux/decors.js', 'app/animaux/noms.js', 'app/animaux/animaux.js', ...readdirSync('app/animaux/img').sort().map(f => 'app/animaux/img/' + f), 'manifest.webmanifest', 'projets.json', 'chiffres/noms.js', 'commun/rendu/marques.json', ...['avance.js', 'site.css', 'liste.js', 'fiche.js', 'tirage.js', 'carnet.js', 'tris.js', 'recherche.js', 'donnees.js', 'mesure.js', 'installer.js', 'theme.js', 'img/icone.svg', 'img/icone-192.png'].map(f => 'portail/' + f), ...['mini', 'petit', 'cubes'].flatMap(d => P.map(p => p.image.replace(/\/img\/(\w+)\.jpg$/, `/img/${d}/$1.webp`)))].filter(existsSync);
const communs = [...vus].filter(([, n]) => n > 1).map(([f]) => f), commun = communs.map(f => Object.values(jeux).flat().find(x => x[0] === f)); for (const k in jeux) jeux[k] = jeux[k].filter(([f]) => !communs.includes(f));
const O = { version: '', app: [...app.map(marque), ...externes(['app/index.html', 'app/animaux/index.html', 'app/animaux/atelier.html', 'app/animaux/animaux.js', 'app/animaux/galerie.js', 'app/animaux/images.js', 'portail/liste.js', 'portail/avance.js'].filter(existsSync))].filter(([f]) => !communs.includes(f)), commun, jeux }; O.version = createHash('sha1').update(JSON.stringify(O)).digest('hex').slice(0, 10);
// Tout fichier importé par un fichier gardé doit l'être aussi : sinon le jeu ne s'ouvrirait pas sans réseau
{ const tous = new Set([...O.app, ...commun, ...Object.values(jeux).flat()].map(x => x[0])), trous = []; for (const f of tous) if (/\.js$/.test(f) && !/^http/.test(f)) for (const [, v] of readFileSync(f, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g)) { const c = join(dirname(f), v).replace(/\\/g, '/').replace(/\?.*$/, ''); if (!tous.has(c)) trous.push(`${f} demande ${c}, absent de hors-ligne.json`); } if (trous.length) { console.log('✗ ' + trous.join('\n✗ ')); process.exit(1); } }
const texte = `{"version":"${O.version}",\n"app":${JSON.stringify(O.app)},\n"commun":${JSON.stringify(O.commun)},\n"jeux":{\n${Object.entries(jeux).map(([k, L]) => `"${k}":${JSON.stringify(L)}`).join(',\n')}\n}}\n`, avant = existsSync('hors-ligne.json') ? readFileSync('hors-ligne.json', 'utf8') : '';
if (process.argv.includes('--verifier')) { if (texte !== avant) { console.log('✗ hors-ligne.json n\'est plus à jour : node outils/hors-ligne.mjs'); process.exit(1); } process.exit(0); }
writeFileSync('hors-ligne.json', texte);
const poids = L => L.reduce((a, x) => a + x[2], 0) / 1e6; console.log(`✓ hors-ligne.json : application ${poids(O.app).toFixed(1)} Mo, commun ${poids(commun).toFixed(1)} Mo, jeux ${Object.values(jeux).reduce((a, L) => a + poids(L), 0).toFixed(1)} Mo`);
