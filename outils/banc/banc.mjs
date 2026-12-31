// Banc d'essai du rendu 3D : la même scène, au même instant, avec le même hasard, avant et après un changement.
//   node outils/banc/banc.mjs photos <site> <dossier> [jeux] [format]    photographie l'accueil et la partie de chaque jeu
//   node outils/banc/banc.mjs compare <dossier avant> <dossier après>     écart entre les photos, pixel par pixel (0 attendu pour une optimisation)
//   node outils/banc/banc.mjs temps <site avant> <site après> [jeux] [format]   millisecondes par image, les deux sites en alternance
//   node outils/banc/banc.mjs parts <site> [jeux] [format]                ce que coûtent ombres, effets, scène et pixels
//   node outils/banc/banc.mjs matieres <site> [jeux] [format]             les matières les plus chères de chaque jeu, l'une après l'autre laissées de côté
//   node outils/banc/banc.mjs accrocs <site> [jeux] [format]              en temps réel : durée du chargement, puis images de plus de 50 ms pendant les 12 premières secondes de partie
//   node outils/banc/banc.mjs bride <site> [jeux] [format]                sur un appareil limité à 30 images par seconde (économie d'énergie) : part des pixels gardée, seconde après seconde
// ESSAI=… avec `temps` (deuxième site seulement) : oublie (bords lissés rendus aussitôt à la mémoire), sansprof (profondeur non recopiée), brut (sans lissage), vide, sanseffets, sansombres ou rien (scène, effets, ombres ou tout, non dessinés), lampes ou couches (sans cette optimisation)
// MOTEUR=js : le jeu en JavaScript ; `photos` ne sait pas lire l'image du moteur Rust
// <site> est un dossier du dépôt : « git worktree add ../avant dev » donne l'avant. [jeux] : hop,gloups ou tout. [format] : pc, couche, debout, ou petit (rapide, sans carte graphique).
// Demande playwright-core et Google Chrome (CHROME=canal ou chemin, PW=chemin du module). FILS=3 photographie trois jeux à la fois. Les temps ne valent que sur une vraie carte graphique, ordinateur au repos.
import { createRequire } from 'node:module'; import { createServer } from 'node:http';
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname, normalize, resolve } from 'node:path'; import { fileURLToPath } from 'node:url';

const ici = dirname(fileURLToPath(import.meta.url)), [ordre, ...A] = process.argv.slice(2), dors = ms => new Promise(r => setTimeout(r, ms)); let chromium;
for (const m of [process.env.PW, 'playwright-core', 'playwright'].filter(Boolean)) for (const d of [process.cwd(), ici]) try { chromium ||= createRequire(d + '/')(m).chromium; } catch { /* essayer le suivant */ }
if (!chromium || !['photos', 'compare', 'temps', 'parts', 'accrocs', 'matieres', 'bride'].includes(ordre)) { console.log(readFileSync(join(ici, 'banc.mjs'), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n') + (chromium ? '' : '\n✗ playwright-core introuvable')); process.exit(1); }
const mac = process.platform === 'darwin', canal = process.env.CHROME || (mac ? 'chrome' : ''), lance = () => chromium.launch({ ...(canal ? canal.includes('/') ? { executablePath: canal } : { channel: canal } : {}), args: ['--mute-audio', '--ignore-gpu-blocklist', ...(mac ? ['--use-angle=metal', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])] }), nav = await lance();
const FORMATS = { petit: { viewport: { width: 480, height: 272 }, deviceScaleFactor: 1 }, pc: { viewport: { width: 1512, height: 860 }, deviceScaleFactor: 2 }, couche: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }, debout: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true } };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.wasm': 'application/wasm', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
// Three.js tire au hasard un nom pour chaque objet : on lui donne son propre hasard, sinon un objet de plus changerait toute la scène
const neutre = t => t.replace(/Math\.random\(\)\s*\*\s*(0xffffffff|4294967295)/g, '((globalThis.nomme=(globalThis.nomme||1)*16807%2147483647)/2147483647)*$1').replace(/4294967295\*Math\.random\(\)/g, '4294967295*((globalThis.nomme=(globalThis.nomme||1)*16807%2147483647)/2147483647)');
// TRI=z : essai du dessin de l'avant vers l'arrière, toutes matières confondues, au lieu de matière par matière (deuxième site seulement)
const trie = t => process.env.TRI === 'z' ? t.replace(/t\.material\.id!==e\.material\.id\?t\.material\.id-e\.material\.id:t\.z!==e\.z\?t\.z-e\.z:/, 't.z!==e.z?t.z-e.z:') : t;
// ESSAI=lampes ou couches : le deuxième site se passe de cette optimisation, pour savoir ce qu'elle rapporte dans chaque jeu
const defait = f => process.env.ESSAI === 'lampes' && f.endsWith('rendu/lumieres.js') ? 'export {};' : process.env.ESSAI === 'couches' && f.endsWith('rendu/couches.js') ? readFileSync(f, 'utf8').replace('(n - i) / sur', '(i + 1) / sur') : null;
const sert = (site, essai) => new Promise(ok => { const s = createServer((q, r) => { try { let f = normalize(join(resolve(site), decodeURIComponent(q.url.split('?')[0]))); if (statSync(f).isDirectory()) f = join(f, 'index.html'); r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }).end(/three\.(module|core|min)[\w.]*js$/.test(f) ? (essai ? trie : t => t)(neutre(readFileSync(f, 'utf8'))) : essai && defait(f) || readFileSync(f)); } catch { r.writeHead(404).end(); } }); s.listen(0, '127.0.0.1', () => ok({ port: s.address().port, fin: () => s.close() })); });
const jeuxDe = (site, l) => !l || l === 'tout' ? readdirSync(join(site, 'games')).filter(j => existsSync(join(site, 'games', j, 'index.html'))) : l.split(',');

// Ouvre un jeu, le mène jusqu'à l'accueil. `densite` : la photo n'a pas besoin de la finesse d'un vrai écran, la mesure si.
async function ouvre(port, jeu, format, densite, n = nav, essai = '', fige = '&finesse=1') {
  const F = FORMATS[format], page = await n.newPage({ ...F, deviceScaleFactor: densite || F.deviceScaleFactor }), dits = []; page.on('pageerror', e => dits.push('' + e)); page.on('console', m => m.type() === 'error' && dits.push(m.text().slice(0, 300)));
  await page.addInitScript({ path: join(ici, 'horloge.js') }); await page.goto(`http://127.0.0.1:${port}/games/${jeu}/index.html?test${process.env.MOTEUR ? '&moteur=' + process.env.MOTEUR : ''}${fige}${F.isMobile ? '&tactile' : ''}${essai && '&essai=' + essai}`);
  for (let i = 0; ; i++) { if (i > 1500 || i > 200 && dits.length) throw new Error('ne se charge pas ' + (dits[0] || '')); if (await page.evaluate(() => { if (banc.pret()) { banc.depart(777); return true; } banc.pas(0); return false; })) break; await dors(30); } return { page, dits };
}
const pas = (page, n, dt) => page.evaluate(([n, dt]) => { for (let i = 0; i < n; i++) banc.pas(dt); }, [n, dt]);
async function joue(page, jeu) {
  if (jeu === 'froufrou') return; for (let i = 0; i < 5 && await page.evaluate(() => banc.etat() !== 'play'); i++) { await page.evaluate(() => banc.touche('Space')); for (let k = 0, v = 0; k < 400 && v < 12; k++) { await dors(50); v = await page.evaluate(() => banc.route) ? 0 : v + 1; } /* la musique se charge et se décode sans suivre l'horloge figée */ await pas(page, 2, 16); }
}

if (ordre === 'photos') {
  const [site, sortie, l, format = 'pc'] = A, s = await sert(site), file = jeuxDe(site, l); mkdirSync(sortie, { recursive: true });
  const un = async (jeu, n) => { const t = Date.now(); let o; try {
    o = await ouvre(s.port, jeu, format, 1, n); const { page } = o, garde = async nom => { const r = await page.evaluate(() => { banc.pas(); return banc.photo(); }); writeFileSync(join(sortie, `${jeu}-${format}-${nom}.png`), Buffer.from(r.url.split(',')[1], 'base64')); return `${r.st} ${r.l}×${r.h}`; };
    await pas(page, 6, 50); const dit = [await garde('accueil')];
    if (jeu === 'froufrou') for (const [i, v] of [{ m: 'f', decor: 'noel', vitrine: 1 }, { m: 'h', decor: 'balroyal', vitrine: 1, ry: .5 }].entries()) { await page.evaluate(v => { banc.seme(9); jeu.dbg.vue(v); }, v); await pas(page, 4, 50); dit.push(await garde('jeu' + (i + 1))); }
    else { await joue(page, jeu); await page.evaluate(() => banc.seme(999)); for (const [i, n] of [12, 40].entries()) { for (let k = 0; k < n; k += 4) await pas(page, 4, 50); dit.push(await garde('jeu' + (i + 1))); } }
    console.log(`${jeu.padEnd(9)} ${dit.join(' | ')} | ${(Date.now() - t) / 1000 | 0} s${o.dits.length ? ' | ✗ ' + o.dits[0] : ''}`);
  } catch (e) { process.exitCode = 1; console.log(`✗ ${jeu} : ${String(e).slice(0, 200)} ${o?.dits[0] || ''}`); } await o?.page.close(); };
  await Promise.all(Array.from({ length: +process.env.FILS || 1 }, async () => { const n = await lance(); while (file.length) await un(file.shift(), n); await n.close(); })); s.fin();
}

if (ordre === 'compare') {
  const [a, b] = A, page = await nav.newPage(), png = d => readdirSync(d).filter(f => f.endsWith('.png')), manque = [...png(a).filter(f => !existsSync(join(b, f))), ...png(b).filter(f => !existsSync(join(a, f)))]; let n = 0, pire = 0;
  for (const f of readdirSync(b).filter(f => f.endsWith('.png') && existsSync(join(a, f))).sort()) { const [x, y] = [a, b].map(d => readFileSync(join(d, f))); n++; if (x.equals(y)) continue;
    const r = await page.evaluate(async L => { const [p, q] = await Promise.all(L.map(async u => { const i = new Image(); i.src = 'data:image/png;base64,' + u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height); })); if (p.width !== q.width || p.height !== q.height) return { taille: `${p.width}×${p.height} → ${q.width}×${q.height}` }; let nb = 0, max = 0, net = 0; for (let i = 0; i < p.data.length; i += 4) { const d = Math.max(Math.abs(p.data[i] - q.data[i]), Math.abs(p.data[i + 1] - q.data[i + 1]), Math.abs(p.data[i + 2] - q.data[i + 2])); if (d) nb++; if (d > 2) net++; if (d > max) max = d; } return { nb, net, max, sur: p.data.length / 4 }; }, [x.toString('base64'), y.toString('base64')]);
    if (r.taille || r.max) { pire = Math.max(pire, r.max ?? 255); console.log(`${r.taille || r.max > 2 ? '✗' : '~'} ${f} : ${r.taille || `${r.nb} pixels différents (${(r.nb / r.sur * 100).toFixed(2)} %), écart maximal ${r.max}, ${r.net} au-delà de 2`}`); } }
  console.log(`${n} photos comparées, ${pire ? 'écart maximal ' + pire : 'aucun pixel différent'}`); if (manque.length) console.log(`✗ ${manque.length} photos d'un seul côté, pas comparées : ${manque.slice(0, 6).join(', ')}${manque.length > 6 ? '…' : ''}`); process.exitCode = pire > 2 || manque.length || !n ? 1 : 0;
}

if (ordre === 'temps') { // avant, après, avant, après… : ce qui ralentit l'ordinateur un moment ralentit les deux
  const images = +process.env.IMAGES || 20, [avant, apres, l, format = 'pc'] = A, S = [await sert(avant), await sert(apres, true)];
  for (const jeu of jeuxDe(apres, l)) try { const P = []; for (const s of S) { const o = await ouvre(s.port, jeu, format, 0, nav, s === S[1] ? process.env.ESSAI : ''); await joue(o.page, jeu); await pas(o.page, 20); P.push(o); } const m = [1e9, 1e9], js = [], c = [];
    for (let t = 0; t < 5; t++) for (const i of t % 2 ? [1, 0] : [0, 1]) { const r = await P[i].page.evaluate(n => { banc.raz(); const ms = banc.mesure(n, 2); return { ms, js: banc.js / (2 * n), c: banc.c, t: banc.toile().width + '×' + banc.toile().height }; }, images); m[i] = Math.min(m[i], r.ms); js[i] = Math.min(js[i] ?? 1e9, r.js); c[i] = r; }
    console.log(`${jeu.padEnd(9)} ${format} ${c[1].t} | ${m[0].toFixed(2)} → ${m[1].toFixed(2)} ms (${((m[1] / m[0] - 1) * 100).toFixed(0)} %) | calcul ${js[0].toFixed(2)} → ${js[1].toFixed(2)} | dessins ${c[0].c.dessins / 2 / images | 0} → ${c[1].c.dessins / 2 / images | 0} | triangles ${c[0].c.triangles / 2e3 / images | 0}k → ${c[1].c.triangles / 2e3 / images | 0}k | envois ${c[0].c.octets / 2048 / images | 0} → ${c[1].c.octets / 2048 / images | 0} Ko${P[1].dits.length ? ' | ✗ ' + P[1].dits[0] : ''}`); for (const o of P) await o.page.close();
  } catch (e) { process.exitCode = 1; console.log(`✗ ${jeu} : ${String(e).slice(0, 200)}`); } S.forEach(s => s.fin());
}

if (ordre === 'parts') {
  const [site, l, format = 'pc'] = A, s = await sert(site); for (const jeu of jeuxDe(site, l)) try { const { page } = await ouvre(s.port, jeu, format); await joue(page, jeu); await pas(page, 20);
    const r = await page.evaluate(() => { const o = {}; for (const m of ['', 'ombres', 'effets', 'scene', 'pixels']) { banc.sans = m; o[m] = banc.mesure(); } return o; }); console.log(`${jeu.padEnd(9)} ${format} ${r[''].toFixed(2)} ms | ` + ['ombres', 'effets', 'scene', 'pixels'].map(m => `sans ${m} ${r[m].toFixed(2)}`).join(' | ')); await page.close(); } catch (e) { console.log(`✗ ${jeu} : ${String(e).slice(0, 200)}`); } s.fin();
}
if (ordre === 'accrocs') {
  const [site, l, format = 'pc'] = A, s = await sert(site), F = FORMATS[format];
  for (const jeu of jeuxDe(site, l)) if (jeu !== 'froufrou') try { const page = await nav.newPage(F), t0 = Date.now(), etat = () => page.evaluate(() => document.querySelector('.jeu')?.dataset.st); await page.goto(`http://127.0.0.1:${s.port}/games/${jeu}/index.html?test${F.isMobile ? '&tactile' : ''}`);
    for (let i = 0; i < 1000 && ['load', undefined].includes(await etat()); i++) await dors(20); const charge = Date.now() - t0; await dors(1500);
    await page.evaluate(() => { let a = performance.now(); window.trous = []; const f = t => { trous.push([Math.round(performance.now() - window.t0), t - a]); a = t; requestAnimationFrame(f); }; window.t0 = a; requestAnimationFrame(f); }); for (let i = 0; i < 5 && await etat() !== 'play'; i++) { await page.keyboard.press('Space'); await dors(1200); } await dors(12000);
    const d = await page.evaluate(() => trous), g = d.filter(x => x[1] > 50); console.log(`${jeu.padEnd(9)} ${format} chargé en ${charge} ms | ${g.length} accroc(s), le pire ${Math.max(...d.map(x => x[1])) | 0} ms | ${g.slice(0, 8).map(x => `${(x[0] / 1000).toFixed(1)} s : ${x[1] | 0}`).join(', ')} | médiane ${d.map(x => x[1]).sort((a, b) => a - b)[d.length >> 1].toFixed(1)}`); await page.close(); } catch (e) { console.log(`✗ ${jeu} : ${String(e).slice(0, 200)}`); } s.fin();
}
if (ordre === 'matieres') {
  const [site, l, format = 'pc'] = A, s = await sert(site); for (const jeu of jeuxDe(site, l)) try { const { page } = await ouvre(s.port, jeu, format); await joue(page, jeu); await pas(page, 20);
    const { tout, L } = await page.evaluate(n => banc.matieres(n), mac ? 14 : 1); console.log(`${jeu} ${format} ${tout.toFixed(2)} ms`); for (const m of L) console.log(`   ${m.ms.toFixed(2).padStart(6)} ms | ${m.dessins} dessins, ${Math.round(m.triangles / 1000)}k triangles | ${m.type} ${m.nom.trim()}${m.rejet ? ' troué' : ''} | ${m.opt} | ${m.propres}`); await page.close(); } catch (e) { console.log(`✗ ${jeu} : ${String(e).slice(0, 200)}`); } s.fin();
}
if (ordre === 'bride') { // rien n'est dessiné : seule compte la taille d'image que le jeu choisit quand il se croit lent
  const [site, l, format = 'debout'] = A, s = await sert(site); for (const jeu of jeuxDe(site, l)) try { const { page } = await ouvre(s.port, jeu, format, 0, nav, '', ''), px = () => page.evaluate(() => banc.toile().width * banc.toile().height), dit = []; await page.evaluate(() => { banc.sans = 'tout'; }); await pas(page, 4, 16); await joue(page, jeu);
    const plein = await px(); for (let i = 0; i < 25; i++) { await pas(page, 30, 1000 / 30); dit.push(Math.round(await px() / plein * 100)); } console.log(`${jeu.padEnd(9)} ${format} | garde ${dit.at(-1)} % des pixels | ${dit.join(' ')}`); await page.close(); } catch (e) { console.log(`✗ ${jeu} : ${String(e).slice(0, 200)}`); } s.fin();
}
await nav.close();
