// Refait les miniatures de l'accueil d'après les vignettes : node outils/minis.mjs (demande cwebp : brew install webp)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'));
const S = 'portail/img/mini/sources.json', avant = existsSync(S) ? JSON.parse(readFileSync(S, 'utf8')) : {}, apres = {};
for (const { image } of JSON.parse(readFileSync('projets.json', 'utf8'))) {
  const mini = image.replace('/img/', '/img/mini/').replace(/\.jpg$/, '.webp'); apres[image] = createHash('sha1').update(readFileSync(image)).digest('hex');
  if (apres[image] === avant[image] && existsSync(mini)) continue;
  execFileSync('cwebp', ['-quiet', '-q', '80', '-resize', '760', '475', image, '-o', mini]); console.log('✓ ' + mini);
}
writeFileSync(S, JSON.stringify(apres, null, 1) + '\n');
const sans = Object.keys(apres).filter(i => !existsSync(i.replace('/img/', '/img/cubes/').replace(/\.jpg$/, '.webp')));
if (sans.length) console.log(`- sans image de cube, la miniature servira : ${sans.join(', ')} (node outils/cubes.mjs)`);
