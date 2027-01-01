// Prépare le paquet des applications Android et Apple : tout ce que liste hors-ligne.json, sans rien à télécharger. node outils/embarquer.mjs [dossier]
// Refuse un paquet qui irait chercher un fichier ailleurs ou auquel il en manquerait un.
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, cpSync, rmSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ou = process.argv[2] && resolve(process.argv[2]), base = join(dirname(fileURLToPath(import.meta.url)), '..'); process.chdir(base);
const S = ou || join(base, 'natif/www'), erreurs = [], dire = m => erreurs.push(m), MARQUE = '.paquet';
if (existsSync(S) && readdirSync(S).length && !existsSync(join(S, MARQUE))) { console.log(`✗ ${S} contient autre chose qu'un paquet : rien n'est effacé`); process.exit(1); }
try { execFileSync(process.execPath, ['outils/hors-ligne.mjs', '--verifier'], { stdio: 'pipe' }); } catch (e) { console.log(String(e.stdout || e.stderr).trim()); process.exit(1); }

rmSync(S, { recursive: true, force: true }); mkdirSync(S, { recursive: true }); writeFileSync(join(S, MARQUE), '');
const M = JSON.parse(readFileSync('hors-ligne.json', 'utf8')), HORS = ['manifest.webmanifest', 'app/hors-ligne.js']; // propres au site
const L = new Set([...M.app, ...M.commun, ...Object.values(M.jeux).flat()].map(([f]) => f === '' || f.endsWith('/') ? f + 'index.html' : f).filter(f => !/\/rust\/([\w-]+-)?complet\.bin$/.test(f) && !HORS.includes(f) && !/\/manifest\.webmanifest$/.test(f)));
for (const f of existsSync('commun') ? readdirSync('commun', { recursive: true }) : []) if (/LICEN[CS]E/.test(f) && [...L].some(x => x.startsWith(dirname('commun/' + f)))) L.add(('commun/' + f).replace(/\\/g, '/'));
for (const f of L) { mkdirSync(dirname(join(S, f)), { recursive: true }); cpSync(f, join(S, f)); }

cpSync('natif/pont.js', join(S, 'pont.js')); // partage, bouton retour et écran de lancement
for (const f of L) {
  if (!f.endsWith('.html')) continue; const t = readFileSync(join(S, f), 'utf8');
  writeFileSync(join(S, f), t.replace(/<html /, '<html data-natif ').replace(/<link rel="modulepreload" href="hors-ligne\.js">\n?/, '').replace(/(<a href="\.\.\/games\/[a-z-]+\/)"/g, '$1index.html"').replace(/<head>\n?/, `<head>\n<script src="${'../'.repeat(f.split('/').length - 1)}pont.js"></script>\n`).replace(/<!-- Mesure d'audience[\s\S]*?<\/script>\n?/, '').replace(/<link rel="(?:manifest|apple-touch-icon)"[^>]*>\n?/g, '').replace(/<meta (?:name="robots"|property="og:)[^>]*>\n?/g, ''));
}
{ const f = join(S, 'app/app.js'), t = readFileSync(f, 'utf8'), n = t.replace(/^import \{ creerReserve \}.*\n/m, 'const creerReserve = null; // tout est déjà là\n'); if (n === t) dire('app/app.js : la réserve hors ligne n\'a pas été retirée'); writeFileSync(f, n); }
// un seul décor par jeu dans l'application, le léger, même sur un Mac : les deux pèseraient cent mégaoctets de plus, près de la limite de Google Play
let legers = 0; for (const f of L) { if (!/\.(js|html)$/.test(f) || !f.startsWith('games/') && f !== 'commun/rendu/scene.js') continue; const c = join(S, f), t = readFileSync(c, 'utf8'), n = t.replaceAll("${tactile ? 'leger' : 'complet'}", 'leger').replace("lieu = '', unique = false }) {", "lieu = '', unique = false }) { tactile = true;").replace("doigt=matchMedia('(pointer: coarse)').matches", 'doigt=true'); if (n !== t) { legers++; writeFileSync(c, n); } if (f.endsWith('.js') && /complet['"}]/.test(n)) dire(`${f} : demande encore le grand décor`); if (f.endsWith('.html') && /PARTIR|,doigt=matchMedia/.test(n)) dire(`${f} : préchargerait le grand décor`); }
if (legers < 30) dire(`décor léger : ${legers} fichiers changés, trop peu`);
writeFileSync(join(S, 'index.html'), '<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<title>La Récré</title>\n<script>location.replace(\'app/index.html\');</script>\n</head>\n</html>\n');

// Contrôles : ni adresse extérieure chargée, ni import ou page absents
let poids = 0, n = 0; for (const f of readdirSync(S, { recursive: true }).map(x => x.replace(/\\/g, '/'))) {
  const c = join(S, f), s = statSync(c); if (!s.isFile() || f === MARQUE) continue; poids += s.size; n++; if (!/\.(html|js|css)$/.test(f) || /^commun\/(three|rapier)/.test(f)) continue; const t = readFileSync(c, 'utf8');
  for (const [, u] of t.matchAll(/(?:\b(?:src|href)=["']|url\(["']?|(?:from|import)\s*\(?\s*["']|"three[^"]*":\s*")(https?:\/\/[^"')\s]+)/g)) if (!/^http:\/\/www\.w3\.org|^https:\/\/bugzilla\.mozilla\.org/.test(u)) dire(`${f} charge ${u}`);
  for (const [, v] of t.matchAll(/(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g)) if (!existsSync(join(dirname(c), v.replace(/\?.*$/, '')))) dire(`${f} demande ${v}, absent du paquet`);
  if (f.endsWith('.html')) for (const [, v] of t.matchAll(/(?:src|href)="((?!https?:|data:|#)[^"]+)"/g)) { const d = join(dirname(c), v.replace(/[?#].*$/, '')); if (!existsSync(d)) dire(`${f} demande ${v}, absent du paquet`); }
}
for (const p of JSON.parse(readFileSync('projets.json', 'utf8')).filter(p => !p.bientot)) if (!existsSync(join(S, p.lien, 'index.html'))) dire(`${p.titre} n'est pas dans le paquet`);
console.log(erreurs.length ? erreurs.map(e => '✗ ' + e).join('\n') : `✓ paquet prêt : ${n} fichiers, ${(poids / 1e6).toFixed(1)} Mo`); process.exit(erreurs.length ? 1 : 0);
