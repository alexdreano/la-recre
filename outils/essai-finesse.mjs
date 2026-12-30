// Éprouve commun/rendu/finesse.js sans navigateur, sur des appareils simulés : voit-il les à-coups, laisse-t-il tranquille ce qui va bien, se souvient-il ? À lancer après tout changement du fichier.
//   node outils/essai-finesse.mjs [autre-version.js]      avec un autre fichier : dit seulement ce qu'il ferait, pour comparer
import { join, dirname, resolve } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const autre = process.argv[2], { creerFinesse } = await import(pathToFileURL(autre ? resolve(autre) : join(dirname(fileURLToPath(import.meta.url)), '../commun/rendu/finesse.js'))), memoire = new Map(); let faux = 0;
globalThis.localStorage = { getItem: k => memoire.get(k) ?? null, setItem: (k, v) => memoire.set(k, String(v)), removeItem: k => memoire.delete(k) }; globalThis.devicePixelRatio = 2; globalThis.location = { search: '', pathname: '/la-recre/games/hop/' };
// un hasard rejouable, et un minuteur qui n'attend pas
let g = 1; const h = () => { g = g * 16807 % 2147483647; return g / 2147483647; }, file = []; globalThis.setTimeout = f => { file.push(f); };
/** `cout(k, t)` : travail d'une image, en ms ; elle s'affiche au battement d'écran suivant. Rend la finesse à la fin, puis la fluidité des dix dernières secondes et des dix premières */
function jouer(secondes, cout, ecran = 1000 / 60) {
  let k = 1, t = 0; const f = creerFinesse(q => { k = q; }), D = [], vus = []; while (t < secondes * 1000) { const d = Math.max(1, Math.ceil(cout(k, t / 1000) / ecran - 1e-6)) * ecran; t += d; f.image(t, true); while (file.length) file.shift()(); D.push([t, d]); vus.push(k); }
  const part = l => { const m = l.reduce((a, d) => a + d[1], 0) / l.length; return { ips: Math.round(1000 / m), tard: Math.round(l.filter(d => d[1] > ecran * 1.5).length / l.length * 100) }; }; return { k: +k.toFixed(2), mini: +Math.min(...vus).toFixed(2), fin: part(D.filter(d => d[0] > (secondes - 10) * 1000)), debut: part(D.filter(d => d[0] < 10000)) };
}
const dire = (nom, r, bon) => { const b = autre ? '·' : bon(r) ? '✓' : '✗'; if (b === '✗') faux++; console.log(`${b} ${nom} : finesse ${r.k} ; à la fin ${r.fin.ips} images par seconde, ${r.fin.tard} % en retard ; au début ${r.debut.ips}, ${r.debut.tard} %`); };
const neuf = () => { memoire.clear(); g = 7; }, saccade = k => 6 + 9.2 * k * k + (h() < .2 ? 4 * k * k : 0); // une image sur cinq rate son battement à pleine finesse
neuf(); dire('une image sur cinq en retard', jouer(60, saccade), r => r.k < 1 && r.fin.tard < 5);
dire('le même, à la visite suivante', jouer(20, saccade), r => r.k < 1 && r.debut.tard < 5);
dire('le même appareil, devenu rapide', jouer(120, () => 8), r => r.k === 1);
neuf(); dire('tout va bien', jouer(60, () => 9 + 5 * h()), r => r.k === 1 && r.mini === 1);
neuf(); dire('un à-coup isolé toutes les deux secondes', jouer(60, () => h() < 1 / 120 ? 45 : 10), r => r.k === 1 && r.mini === 1);
neuf(); dire('trop lent partout', jouer(60, k => 5 + 24 * k * k), r => r.k < .8 && r.fin.ips > 55);
neuf(); dire('écran bridé à 30', jouer(60, () => 8, 1000 / 30), r => r.k === 1);
// le hasard peut tromper un essai : vingt appareils, dont deux au plus peuvent s'y laisser prendre
{ let bas = 0; for (let n = 1; n <= 20; n++) { memoire.clear(); g = n * 7919; if (jouer(60, () => h() < .2 ? 24 : 9).k < 1) bas++; } const b = autre ? '·' : bas <= 2 ? '✓' : '✗'; if (b === '✗') faux++; console.log(`${b} à-coups qui ne viennent pas de l'image : ${20 - bas} appareils sur 20 gardent la belle image`); }
{ let bien = 0; for (let n = 1; n <= 20; n++) { memoire.clear(); g = n * 7919; const r = jouer(60, saccade); if (r.k < 1 && r.fin.tard < 5) bien++; } const b = autre ? '·' : bien >= 19 ? '✓' : '✗'; if (b === '✗') faux++; console.log(`${b} une image sur cinq en retard : ${bien} appareils sur 20 deviennent fluides`); }
neuf(); dire('écran à 120, quelques retards', jouer(60, () => h() < .2 ? 10 : 6, 1000 / 120), r => r.k === 1 && r.mini === 1);
neuf(); dire('chauffe au bout de trente secondes', jouer(90, (k, t) => (t > 30 ? 7 : 4) + 11 * k * k), r => r.k < 1 && r.fin.tard < 5);
if (faux) process.exitCode = 1;
