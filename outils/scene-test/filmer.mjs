// Filme Paf en Rust au ralenti, sans attendre l'horloge : un robot joue, chaque image avance d'un soixantième de seconde, et c'est bien l'écran qui est photographié (jamais une relecture de la carte graphique).
//   PW=… node filmer.mjs dossier [pc|debout|couche] [images à passer] [images à garder] [une sur n] [niveau 0 à 2] [graine]      REQUETE='&animal=renard&autre=renard' impose les animaux      écrit 0000.png, 0001.png… et images.json (score, phase, faits de chaque image)
import { serveur, chrome, FORMATS } from './commun.mjs'; import { mkdirSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
const [, , D = 'film-paf', format = 'pc', passe = 0, garde = 240, saut = 2, niveau = 1, graine = 7] = process.argv; mkdirSync(D, { recursive: true });
const s = await serveur({}, true), n = await chrome(true), p = await n.newPage({ ...FORMATS[format], deviceScaleFactor: +process.env.DENSITE || (format === 'pc' ? 2 : 3) }), dits = [];
p.on('pageerror', e => dits.push(String(e))); p.on('console', m => m.type() === 'error' && dits.push(m.text()));
await p.addInitScript(g => { let s = g; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; }, +graine);
await p.goto(`http://127.0.0.1:${s.port}/games/paf-rust/index.html?test&finesse=1${process.env.REQUETE || ''}${format === 'pc' ? '' : '&tactile'}`);
await p.waitForFunction(() => window.jeu && document.querySelector('.jeu')?.dataset.st === 'choix', null, { timeout: 90000 });
await p.evaluate(n => { const d = jeu.dbg; d.vis.off = true; d.pick(n); d.arret(); d.moteur.dessiner(); window.pas = k => { for (let i = 0; i < k; i++) { if (d.st !== 'play') return; d.robot(); d.image(1 / 60); } }; }, +niveau);
for (let i = 0; i < +passe; i += 60) await p.evaluate(k => pas(k), Math.min(60, passe - i));
const J = []; for (let i = 0; i < +garde / saut; i++) { const m = await p.evaluate(async k => { pas(k); jeu.dbg.moteur.dessiner(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const M = jeu.dbg.M; return { st: jeu.dbg.st, M, tableau: [...jeu.dbg.moteur.tableau()] }; }, +saut); J.push(m); await p.screenshot({ path: join(D, String(i).padStart(4, '0') + '.png') }); if (m.st !== 'play') break; }
writeFileSync(join(D, 'images.json'), JSON.stringify(J)); console.log(dits.length ? '✗' : '✓', J.length, 'images', await p.evaluate(() => document.querySelector('.version')?.textContent), dits.slice(0, 3)); await n.close(); s.fin();
