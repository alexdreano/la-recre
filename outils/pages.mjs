// Recopie dans chaque page du site ce qui leur est commun (en-tête, pied, liste des jeux) : node outils/pages.mjs
// À relancer après avoir changé projets.json ou ce fichier. `--verifier` dit seulement si une page n'est plus à jour. Le reste de chaque page s'écrit directement dans son HTML.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'));
const SITE = 'https://alexdreano.github.io/la-recre/', P = JSON.parse(readFileSync('projets.json', 'utf8')).filter(p => !p.bientot);
const PAGES = [ // fichier, clé, titre, description
  ['index.html', 'accueil', 'La Récré : des petits jeux à ouvrir et à jouer', 'Des petits jeux à découvrir et à jouer tout de suite, sur ordinateur ou téléphone.'],
  ['jeux/index.html', 'jeux', 'Tous les jeux · La Récré', `Les ${P.length} jeux de La Récré : cherche, trie, et choisis à quoi jouer.`],
  ['concept/index.html', 'concept', 'Le concept · La Récré', 'Comment marche La Récré, et comment ses jeux sont pensés.'],
  ['chiffres/index.html', 'chiffres', 'Les chiffres · La Récré', 'Tout ce qui se joue à La Récré.'],
  ['carnet/index.html', 'carnet', 'Mon carnet · La Récré', 'Tes jeux explorés, tes records et les secrets que tu as trouvés.'],
  ['galerie/index.html', 'galerie', 'La galerie · La Récré', 'Les personnages de La Récré : leur allure, leurs gestes, et des images à emporter.'],
  ['aide/index.html', 'aide', 'Aide · La Récré', 'Les touches, le son, le téléphone : les réponses aux petits soucis.'],
  ['installer/index.html', 'installer', 'Installer La Récré', 'Mettre La Récré dans son téléphone ou son ordinateur, et jouer sans réseau.'],
  ['vie-privee/index.html', 'vie-privee', 'Vie privée · La Récré', 'Ce que le site garde, et ce qu\'il compte.'],
  ['app/index.html', 'app', '', ''], // seulement la liste des jeux : elle s'affiche avant tout script
  ['404.html', 'perdu', 'Page introuvable · La Récré', 'Cette page n\'existe pas.'],
];
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), fine = t => esc(t).replace(/ ([!?:;…])/g, '&nbsp;$1'), id = p => p.lien.replace(/^games\/|\/$/g, ''), mini = (p, d = 'mini') => p.image.replace(/\/img\/(\w+)\.jpg$/, `/img/${d}/$1.webp`);
const LOUPE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500 21 21"/></svg>', CROIX = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const CUBE = '<svg viewBox="0 0 32 32" aria-hidden="true"><g stroke="#8a4a26" stroke-width="1.500"><rect x="4" y="17" width="11" height="10" rx="2.500" fill="#f3b562"/><rect x="17" y="17" width="11" height="10" rx="2.500" fill="#3f9fb0"/><rect x="10.500" y="5" width="11" height="10" rx="2.500" fill="#e87a9b"/></g></svg>', COUL = ['#dd4b3a', '#2f7fb5', '#2f9468', '#d2487f', '#b9680f', '#7a57c4', '#1c7f8a'];

const THEME = '<svg class="t-s" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.500" fill="none" stroke="currentColor" stroke-width="2.600"/><path d="M12 3.500a8.500 8.500 0 0 1 0 17z" fill="currentColor"/></svg><svg class="t-c" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.200" fill="currentColor"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400"/></svg><svg class="t-n" viewBox="0 0 24 24" aria-hidden="true"><path d="M15.500 3.200A9.200 9.200 0 1 0 21 15.800 8 8 0 0 1 15.500 3.200z" fill="currentColor"/></svg>';

// Les jeux étaient à la racine avant d'être rangés dans games/ : la page 404 envoie leurs anciennes adresses au bon endroit
const DEMENAGES = { ...Object.fromEntries(P.map(p => [id(p), p.lien])), grenouille: 'games/plouf/', skate: 'games/patatras/', padel: 'games/paf/' };
const tete = ([f, cle, titre, desc], r) => `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#ffffff">
${cle === 'perdu' ? '<script>((r, J) => { document.write(\'<base href="\' + r + \'">\'); const [j, ...s] = location.pathname.slice(r.length).split(\'/\'); if (Object.hasOwn(J, j)) location.replace(r + J[j] + s.join(\'/\') + location.search + location.hash); })(/github\\.io$/.test(location.hostname) ? \'/la-recre/\' : \'/\', ' + JSON.stringify(DEMENAGES) + ');</script>\n' : ''}<title>${esc(titre)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${f.replace(/index\.html$/, '')}">
<meta property="og:type" content="website">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="La Récré">
<meta property="og:title" content="${esc(titre)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}portail/img/accueil.jpg">
<meta property="og:url" content="${SITE}${f.replace(/index\.html$/, '')}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${r}portail/img/icone.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${r}portail/img/icone-180.png">
<link rel="manifest" href="${r}manifest.webmanifest">
<script>(h => { let m; try { m = new URLSearchParams(location.search).get('mode') || localStorage.getItem('recre:mode'); } catch { /* stockage indisponible */ } h.dataset.mode = m === 'cubes' && h.dataset.page !== 'perdu' ? 'cubes' : 'simple'; })(document.documentElement);
(h => { let t; try { t = localStorage.getItem('recre:theme'); } catch { /* stockage indisponible */ } h.dataset.choix = t === 'clair' || t === 'sombre' ? t : 'systeme'; h.dataset.theme = t === 'sombre' || t !== 'clair' && matchMedia('(prefers-color-scheme: dark)').matches ? 'sombre' : 'clair'; if (h.dataset.theme === 'sombre') document.querySelector('meta[name=theme-color]').content = '#10262d'; })(document.documentElement);</script>
<link rel="stylesheet" href="${r}commun/polices/site.css">
<link rel="stylesheet" href="${r}portail/site.css">
<script type="importmap">
{ "imports": {
  "three": "./${r}commun/three-0.170.0/build/three.module.min.js",
  "three/addons/": "./${r}commun/three-0.170.0/jsm/",
  "rapier": "./${r}commun/rapier-0.14.0/rapier.es.js"
} }
</script>`;
const LETTRES = [...'LARÉCRÉ'].map((l, i) => `<i style="--k:${COUL[i]}">${l}</i>`);
const haut = ([, cle], r) => `<a class="evite" href="#contenu">Aller au contenu</a>
<header class="haut"><div class="cadre">
  <a class="logo" href="${r || './'}" aria-label="La Récré, accueil"><span aria-hidden="true">${LETTRES.slice(0, 2).join('')}</span><span aria-hidden="true">${LETTRES.slice(2).join('')}</span></a>
  <nav class="menu" id="menu" aria-label="Menu">${[['jeux', 'Les jeux'], ['concept', 'Le concept'], ['chiffres', 'Les chiffres'], ['carnet', 'Mon carnet'], ['galerie', 'La galerie']].map(([k, t]) => `<a href="${r}${k}/"${k === cle ? ' aria-current="page"' : ''}>${t}</a>`).join('')}<button type="button" class="outil theme">${THEME}<span>Thème</span></button></nav>
  <button type="button" class="outil ouvre-recherche" aria-label="Chercher un jeu">${LOUPE}<span>Chercher</span><kbd aria-hidden="true">/</kbd></button>
  <button type="button" class="outil vers-cubes" aria-label="Passer à la table de cubes">${CUBE}<span>Version cubes</span></button>
  <button type="button" class="outil theme" aria-label="Changer de thème">${THEME}</button>
  <button type="button" class="outil ouvre-menu" aria-label="Menu" aria-expanded="false" aria-controls="menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
</div></header>`;
const bas = (_, r) => `<footer class="bas"><div class="cadre">
  <p><button type="button" id="phrase">C'est la récré !</button></p>
  <ul><li><a href="${r}jeux/">Les jeux</a></li><li><a href="${r}concept/">Le concept</a></li><li><a href="${r}chiffres/">Les chiffres</a></li><li><a href="${r}carnet/">Mon carnet</a></li><li><a href="${r}galerie/">La galerie</a></li><li><a href="${r}aide/">Aide</a></li><li><a href="${r}installer/">Installer</a></li><li><a href="${r}vie-privee/">Vie privée</a></li></ul>
</div></footer>
<dialog id="recherche" aria-label="Chercher un jeu">
  <div class="champ">${LOUPE}<input type="search" placeholder="Un jeu, un animal, une envie…" aria-label="Chercher un jeu" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" role="combobox" aria-expanded="true" aria-controls="trouves"><button type="button" class="vide fermer" aria-label="Fermer">${CROIX}</button></div>
  <div class="trouves" id="trouves" role="listbox" aria-label="Jeux trouvés"></div><p class="lu" aria-live="polite"></p>
</dialog>`;
const scripts = (_, r) => `<script type="module" src="${r}portail/mesure.js"></script>
<script type="module" src="${r}portail/site.js"></script>
<!-- Mesure d'audience sans cookie (Cloudflare Web Analytics), seulement sur le site publié -->
<script type="module">
let moi; try { moi = localStorage.getItem('recre:moi'); } catch { /* stockage indisponible */ }
if (location.hostname === 'alexdreano.github.io' && !moi) {
  const s = document.createElement('script');
  s.type = 'module'; s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  s.dataset.cfBeacon = '{"token": "cb599e74e04e4cffa384b8e5fe0692e4"}';
  document.body.append(s);
}
</script>`;
// l'éventail recadre ses images en hauteur : il garde la plus grande (`net`)
const carte = (r, tot, net) => (p, i) => `  <li class="carte" data-id="${id(p)}" style="--c:${p.couleur}"><div class="vue"><img ${net ? '' : `srcset="${r}${mini(p, 'petit')} 480w, ${r}${mini(p)} 760w" sizes="${i < tot ? '' : 'auto, '}(max-width: 480px) 90vw, 400px" `}src="${r}${mini(p)}" alt="" width="760" height="475"${i < tot ? '' : ' loading="lazy"'}></div><h3><a href="${r}${p.lien}">${esc(p.titre)}</a></h3><p>${fine(p.texte)}</p><div class="infos"></div></li>`;
const neufs = P.map((p, i) => [p, i]).sort((a, b) => Date.parse(b[0].ajoute) - Date.parse(a[0].ajoute) || a[1] - b[1]).slice(0, 5).map(x => x[0]); // les mêmes que nouveautes() dans portail/tris.js
const BLOCS = { tete, haut, bas, scripts, jeux: (_, r) => P.map(carte(r, 6)).join('\n'), preferes: (_, r) => P.filter(p => !neufs.includes(p)).slice(0, 6).map(carte(r, 0)).join('\n'), nouveaux: (_, r) => neufs.map(carte(r, 5, true)).join('\n'), nombre: () => String(P.length), poids: () => { try { const M = JSON.parse(readFileSync('hors-ligne.json', 'utf8')); return `${Math.ceil([...M.app, ...M.commun, ...Object.values(M.jeux).flat()].filter(f => !/\.gzip$/.test(f[0])).reduce((a, f) => a + f[2], 0) / 1e7) * 10}&nbsp;Mo`; } catch { return '60&nbsp;Mo'; } } };

let retard = 0;
for (const page of PAGES) {
  const f = page[0], avant = readFileSync(f, 'utf8'), r = f.includes('/') ? '../' : '';
  const apres = avant.replace(/<!-- commun:(\w+) -->[\s\S]*?<!-- \/commun:\1 -->/g, (_, n) => { const t = BLOCS[n](page, r); return n === 'nombre' || n === 'poids' ? `<!-- commun:${n} -->${t}<!-- /commun:${n} -->` : `<!-- commun:${n} -->\n${t}\n<!-- /commun:${n} -->`; });
  if (apres === avant) continue; retard++; if (process.argv.includes('--verifier')) console.log(`✗ ${f} n'est plus à jour : node outils/pages.mjs`); else { writeFileSync(f, apres); console.log('✓ ' + f); }
}
process.exit(process.argv.includes('--verifier') && retard ? 1 : 0);
