// Remet dans des relevés déjà faits le texte à jour de la lumière commune (moteur/src/commun/lumiere.wgsl), sans rouvrir le jeu ni refaire le décor.
//   node outils/scene-test/vivant/reprendre.mjs ancienne-lumiere.wgsl games/tofu/rust/*.bin      ancienne : `git show <avant>:outils/scene-test/moteur/src/commun/lumiere.wgsl`
import { readFileSync, writeFileSync } from 'node:fs'; import { inflateRawSync, deflateRawSync } from 'node:zlib';
const [vieux, ...fichiers] = process.argv.slice(2), lire = f => readFileSync(f, 'utf8').split('\n'), A = lire(vieux), B = lire(new URL(`../moteur/src/commun/${/(lumiere|base)[^/]*$/.exec(vieux)[1]}.wgsl`, import.meta.url)); // le nom de l'ancienne dit laquelle : lumiere….wgsl ou base….wgsl
// ligne pour ligne, la plus proche : les programmes la portent telle quelle, ou avec l'ombre d'un second soleil à la place de l'ombre cuite
const cuite = 'if (OMBRE_CUITE) { c *= ombreCuite(m); } }', soleils = '} c *= soleil_(i, m, nOmbre);', code = l => l.filter(x => !x.startsWith('//')), a = code(A), b = code(B); if (a.length !== b.length) throw new Error('les deux textes n\'ont pas le même nombre de lignes');
const vers = new Map(); a.forEach((x, i) => { if (x === b[i]) return; vers.set(x, b[i]); vers.set(x.replace(cuite, soleils), b[i].replace(cuite, soleils)); });
for (const f of fichiers) {
  const o = inflateRawSync(readFileSync(f)), n = o.readUInt32LE(0), t = JSON.parse(o.subarray(4, 4 + n)); let k = 0; t.lignes = t.lignes.map(l => vers.has(l) ? (k++, vers.get(l)) : l);
  const reste = t.lignes.filter(l => vers.has(l)).length, tete = Buffer.from(JSON.stringify(t)), long = Buffer.alloc(4); long.writeUInt32LE(tete.length); if (k) writeFileSync(f, deflateRawSync(Buffer.concat([long, tete, o.subarray(4 + n)]), { level: 9 })); console.log(`${k ? '✓' : '·'} ${f} : ${k} lignes reprises${reste ? `, ${reste} restent` : ''}`);
}
