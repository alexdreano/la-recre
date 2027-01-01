// Recopie la version de natif/package.json dans les projets Xcode, iPhone et Apple TV ; Gradle, lui, la lit directement.
// node scripts/version.mjs ; `--verifier` dit seulement si elle est à jour.
import { readFileSync, writeFileSync } from 'node:fs';

const lire = f => readFileSync(new URL(f, import.meta.url), 'utf8'), PROJETS = ['../ios/App/App.xcodeproj/project.pbxproj', '../tvos/LaRecre.xcodeproj/project.pbxproj'];
const { version } = JSON.parse(lire('../package.json'));
if (!/^\d+\.\d+\.\d+$/.test(version)) { console.error(`✗ natif/package.json : « ${version} » n'est pas une version comme 1.2.3`); process.exit(1); }
for (const X of PROJETS) {
  const avant = lire(X), apres = avant.replace(/MARKETING_VERSION = [^;]*;/g, `MARKETING_VERSION = ${version};`); if (apres === avant) continue;
  if (process.argv.includes('--verifier')) { console.error(`✗ la version du projet Xcode ${X.slice(3)} n'est pas celle de natif/package.json : node scripts/version.mjs, puis valider`); process.exit(1); }
  writeFileSync(new URL(X, import.meta.url), apres);
}
console.log(`✓ version ${version}`);
