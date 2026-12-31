// Refait, d'après les vignettes, les images que le site affiche : node outils/minis.mjs (demande cwebp : brew install webp)
//   mini/ (760 px) : les cartes ; petit/ (480 px) : les mêmes, sur un écran ordinaire ou en tout petit ; grand/ (1100 px) : la fiche. Le JPEG ne sert plus que de source, et d'image quand on partage un lien
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'));
const S = 'portail/img/mini/sources.json', avant = existsSync(S) ? JSON.parse(readFileSync(S, 'utf8')) : {}, apres = {};
for (const { image } of JSON.parse(readFileSync('projets.json', 'utf8'))) {
  const mini = image.replace('/img/', '/img/mini/').replace(/\.jpg$/, '.webp'); apres[image] = createHash('sha1').update(readFileSync(image)).digest('hex');
  const faire = (d, ...o) => { const f = mini.replace('/mini/', `/${d}/`); if (apres[image] === avant[image] && existsSync(f)) return; mkdirSync(dirname(f), { recursive: true }); execFileSync('cwebp', ['-quiet', '-m', '6', ...o, image, '-o', f]); console.log('✓ ' + f); };
  faire('mini', '-q', '80', '-resize', '760', '475'); faire('petit', '-q', '80', '-resize', '480', '300'); faire('grand', '-q', '82');
}
writeFileSync(S, JSON.stringify(apres, null, 1) + '\n');
const sans = Object.keys(apres).filter(i => !existsSync(i.replace('/img/', '/img/cubes/').replace(/\.jpg$/, '.webp')));
if (sans.length) console.log(`- sans image de cube, la miniature servira : ${sans.join(', ')} (node outils/cubes.mjs)`);
