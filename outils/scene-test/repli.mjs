// Quand le décor cuit ou les animaux réunis échouent, Paf doit s'ouvrir quand même, avec son image complète. Chaque panne est provoquée exprès.
//   node repli.mjs [dossier des photos]
import { serveur, chrome, ouvrirPaf, RACINE } from './commun.mjs'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { join } from 'node:path';
const sortie = process.argv[2] || '.'; mkdirSync(sortie, { recursive: true }); process.env.DENSITE ||= '1'; const s = await serveur(), nav = await chrome(), lire = f => readFileSync(join(RACINE, 'games/paf', f), 'utf8');
const change = (f, a, b) => p => { const t = lire(f); if (!t.includes(a)) throw new Error('introuvable dans ' + f + ' : ' + a); return p.route('**/games/paf/' + f, r => r.fulfill({ contentType: 'text/javascript', body: t.replace(a, b) })); };
// [panne, comment la provoquer, décor cuit attendu, animaux réunis attendus]
const PANNES = [
  ['rien ne casse', null, true, true],
  ['fichier absent', p => p.route('**/leger/mer.bin', r => r.fulfill({ status: 404 })), false, false],
  ['fichier abîmé', p => p.route('**/leger/mer.bin', r => { const b = readFileSync(join(RACINE, 'games/paf/leger/mer.bin')); b.fill(7, 3000, 9000); return r.fulfill({ body: b }); }), false, false],
  ['image d\'ombre absente', p => p.route('**/leger/mer.webp', r => r.fulfill({ status: 404 })), false, false],
  ['matière cuite refusée', change('leger.js', 'diffuseColor.rgb*=vK;', 'diffuseColor.rgb*=pas_defini;'), false, false],
  ['animaux : erreur', change('animaux.js', 'export function regrouper(j) {', 'export function regrouper(j) { throw new Error("essai");'), true, false],
  ['animaux : matière refusée', change('animaux.js', 'vM=(modelMatrix*vec4(transformed,1.)).xyz;', 'vM=pas_defini;'), true, false],
];
const essai = async ([nom, avant, cuit, reunis], i) => { const { page, dits } = await ouvrirPaf(nav, s.port, { format: 'couche', images: 60, avant }), v = await page.evaluate(() => { banc.pas(0); const { sc, me } = jeu.dbg; let os = 0; me.g.traverse(o => { if (o.isSkinnedMesh) os++; }); return { cuit: sc.cuit, reunis: os > 0, toiles: document.querySelectorAll('#scene canvas').length, st: jeu.dbg.st, url: banc.photo().url }; });
  writeFileSync(`${sortie}/repli-${i}.png`, Buffer.from(v.url.split(',')[1], 'base64')); await page.close(); const graves = dits.filter(t => !/404|pas_defini/.test(t)), bon = v.cuit === cuit && v.reunis === reunis && v.st === 'play' && !graves.length; if (!bon) process.exitCode = 1; return `${bon ? '✓' : '✗'} ${nom} : décor ${v.cuit ? 'cuit' : 'complet'}, animaux ${v.reunis ? 'réunis' : 'en pièces'}, partie ${v.st}${graves.length ? ' — ' + graves[0].slice(0, 200) : ''}`; };
for (let i = 0; i < PANNES.length; i += 3) console.log((await Promise.all(PANNES.slice(i, i + 3).map((p, k) => essai(p, i + k).catch(e => { process.exitCode = 1; return `✗ ${p[0]} : ${String(e).slice(0, 300)}`; })))).join('\n')); await nav.close(); s.fin();
