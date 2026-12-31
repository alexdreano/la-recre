// Publie le site et sa mesure sur Cloudflare : voir LISEZMOI.md, dans ce dossier.
//   node outils/cloudflare/publier.mjs --preparer   écrit seulement la copie du site dans .publication/, sans compte ni réseau
//   node outils/cloudflare/publier.mjs              prépare, crée la base si elle manque, puis met en ligne
// Avec --dev, tout se fait sur le site de développement : son propre Worker, sa propre base, sa propre adresse.
// Le dépôt n'est jamais modifié : les adresses de GitHub Pages sont remplacées dans la copie, et le site publié sur GitHub reste tel quel.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const R = JSON.parse(readFileSync('outils/cloudflare/reglages.json', 'utf8')), E = process.env, preparer = process.argv.includes('--preparer');
const DEV = process.argv.includes('--dev'); if (DEV) { R.worker += '-dev'; R.base += '-dev'; }
const DOSSIER = '.publication', SITE = DOSSIER + '/site', CONFIG = DOSSIER + '/wrangler.json';
const GITHUB = 'https://alexdreano.github.io/la-recre/', HOTE = 'alexdreano.github.io', MESURE = 'https://recre-mesure.la-recre.workers.dev';
const arreter = m => { console.error('✗ ' + m); process.exit(1); };

/* ── Compte et adresse ── */
if (!preparer) for (const k of ['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN']) if (!E[k]) arreter(`${k} manque : voir outils/cloudflare/LISEZMOI.md`);
async function api(chemin) {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${E.CLOUDFLARE_ACCOUNT_ID}/${chemin}`, { headers: { authorization: 'Bearer ' + E.CLOUDFLARE_API_TOKEN } }), d = await r.json().catch(() => null);
  if (!d?.success) arreter(`Cloudflare refuse « ${chemin} » (${r.status}) : ${d?.errors?.map(e => e.message).join(', ') || 'réponse illisible'}`); return d.result;
}
async function adresse() {
  if (E.ADRESSE) { let u; try { u = new URL(E.ADRESSE); } catch { arreter('ADRESSE doit ressembler à https://exemple.fr'); } if (u.protocol !== 'https:' || u.pathname !== '/' || u.search || u.hash) arreter('ADRESSE doit ressembler à https://exemple.fr, sans chemin'); return u.origin; }
  if (preparer) return 'http://localhost:8787';
  const sous = (await api('workers/subdomain'))?.subdomain; if (!sous) arreter('Ce compte n\'a pas encore de sous-domaine workers.dev : ouvrir une fois « Workers & Pages » dans Cloudflare pour le choisir');
  return `https://${R.worker}.${sous}.workers.dev`;
}

/* ── La copie du site ── */
const PRIVE = /^(outils\/|natif\/|\.|[^/]+\.md$)|\/\.|\.mjs$/; // fabrication : rien de tout cela ne sert au site
function copier(base) {
  rmSync(DOSSIER, { recursive: true, force: true }); mkdirSync(SITE, { recursive: true });
  const hote = new URL(base).hostname, balise = E.BALISE_AUDIENCE || '';
  if (balise && !/^[0-9a-f]{32}$/.test(balise)) arreter('BALISE_AUDIENCE doit faire 32 caractères (0 à 9, a à f)');
  for (const f of execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(f => f && !PRIVE.test(f) && existsSync(f))) {
    const vers = join(SITE, f); mkdirSync(dirname(vers), { recursive: true });
    if (!/\.(html|js)$/.test(f)) { cpSync(f, vers); continue; }
    let t = readFileSync(f, 'utf8').replaceAll(GITHUB, base + '/').replaceAll(MESURE, '/mesure').replaceAll(HOTE, hote);
    // la balise d'audience appartient à un compte Cloudflare : celle de GitHub Pages ne doit pas compter ce site-ci
    t = balise ? t.replace(/("token": ")[0-9a-f]{32}"/, `$1${balise}"`) : t.replace(/<!-- Mesure d'audience sans cookie[^>]*-->\n<script type="module">[\s\S]*?<\/script>\n/, '');
    if (f === 'vie-privee/index.html') t = t.replace(/(Hébergement&nbsp;: )[^<]*/, '$1Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis.');
    if (/github\.io\/|cb599e74e04e4cffa384b8e5fe0692e4|recre-mesure\./.test(t) || f === 'vie-privee/index.html' && !t.includes('Cloudflare, Inc.')) arreter(`${f} garde une adresse de GitHub Pages : adapter copier() dans outils/cloudflare/publier.mjs`);
    writeFileSync(vers, t);
  }
  // installée à côté de la vraie, l'application de développement se reconnaît à son nom
  if (DEV) { const f = SITE + '/manifest.webmanifest', m = JSON.parse(readFileSync(f, 'utf8')); m.name += ' (dev)'; m.short_name += ' (dev)'; writeFileSync(f, JSON.stringify(m, null, 2) + '\n'); }
  // les jeux étaient à la racine avant d'aller dans games/ : ici, une vraie redirection remplace celle de la page 404
  const demenages = JSON.parse(/<script>\(\(r, J\)[^\n]*?, (\{[^\n]*?\})\);<\/script>/.exec(readFileSync('404.html', 'utf8'))?.[1] || arreter('404.html n\'a plus la liste des anciennes adresses'));
  writeFileSync(SITE + '/_redirects', Object.entries(demenages).map(([avant, apres]) => `/${avant} /${apres} 301\n/${avant}/* /${apres}:splat 301\n`).join(''));
  // ce qui porte sa version dans son nom ne change jamais ; les images et les lettres rarement. Tout le reste est revérifié à chaque fois, d'origine
  writeFileSync(SITE + '/_headers', [...['three-0.170.0', 'rapier-0.14.0'].map(d => [`/commun/${d}/*`, 'public, max-age=31536000, immutable']), ...['/commun/polices/*', '/portail/img/*'].map(d => [d, 'public, max-age=86400, stale-while-revalidate=2592000'])].map(([d, v]) => `${d}\n  Cache-Control: ${v}\n`).join(''));
  // les fichiers changés n'ont plus la même empreinte : la liste de l'application se refait dans la copie
  mkdirSync(SITE + '/outils'); cpSync('outils/hors-ligne.mjs', SITE + '/outils/hors-ligne.mjs');
  execFileSync(process.execPath, [SITE + '/outils/hors-ligne.mjs'], { stdio: 'inherit' }); rmSync(SITE + '/outils', { recursive: true });
}
const configurer = (base, id) => writeFileSync(CONFIG, JSON.stringify({
  name: R.worker, main: '../outils/cloudflare/serveur.js', compatibility_date: R.compatibilite,
  assets: { directory: './site', not_found_handling: '404-page', run_worker_first: ['/mesure/*'] },
  ...(/^http:|\.workers\.dev$/.test(base) ? { workers_dev: true } : { workers_dev: false, routes: [{ pattern: new URL(base).hostname, custom_domain: true }] }),
  preview_urls: false, observability: { enabled: false },
  ratelimits: [{ name: 'FREIN', namespace_id: DEV ? '8141' : '8140', simple: { limit: 60, period: 60 } }],
  d1_databases: [{ binding: 'DB', database_name: R.base, database_id: id }]
}, null, 2) + '\n');

const base = await adresse(); copier(base);
if (preparer) { configurer(base, '00000000-0000-0000-0000-000000000000'); console.log(`✓ Copie prête dans ${SITE}, pour ${base}`); process.exit(0); }

/* ── La mise en ligne ── */
const wrangler = (...a) => execFileSync('npx', ['--yes', 'wrangler@' + R.wrangler, ...a], { stdio: 'inherit', env: { ...E, WRANGLER_SEND_METRICS: 'false' } });
const trouver = async () => (await api('d1/database?per_page=100&name=' + R.base)).find(b => b.name === R.base)?.uuid;
let id = await trouver(); if (!id) { wrangler('d1', 'create', R.base, '--jurisdiction', R.juridiction); id = await trouver() || arreter('la base vient d\'être créée mais reste introuvable : relancer'); }
configurer(base, id);
wrangler('d1', 'execute', R.base, '--remote', '--yes', '--config', CONFIG, '--file', 'outils/mesure/schema.sql');
wrangler('deploy', '--config', CONFIG);
console.log('✓ En ligne : ' + base);
