// Vérifie les textes des stores : présents, et pas plus longs que permis (en caractères, pas en octets).
import { readFileSync, existsSync } from 'node:fs';

const LIMITES = {
  ios: { 'fr-FR/release_notes.txt': 500, 'fr-FR/name.txt': 30, 'fr-FR/subtitle.txt': 30, 'fr-FR/keywords.txt': 100, 'fr-FR/promotional_text.txt': 170, 'fr-FR/description.txt': 4000 },
  android: { 'fr-FR/changelogs/default.txt': 500, 'fr-FR/title.txt': 30, 'fr-FR/short_description.txt': 80, 'fr-FR/full_description.txt': 4000 },
};
const erreurs = [];
for (const [store, L] of Object.entries(LIMITES)) for (const [f, max] of Object.entries(L)) {
  const chemin = `fastlane/metadata/${store}/${f}`, u = new URL('../' + chemin, import.meta.url), n = existsSync(u) ? [...readFileSync(u, 'utf8').trim()].length : 0;
  if (!n) erreurs.push(`${chemin} est absent ou vide`); else if (n > max) erreurs.push(`${chemin} fait ${n} caractères, ${max} au plus`);
}
if (erreurs.length) { console.error(erreurs.map(e => '✗ ' + e).join('\n')); process.exit(1); }
console.log('✓ textes des stores');
