// publie.sh et les décisions de publication.rb, sans réseau : le script tourne dans une copie, où fastlane,
// npx et les outils du site sont remplacés par des doublures qui notent leurs appels. npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, cpSync, writeFileSync, appendFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const NATIF = join(dirname(fileURLToPath(import.meta.url)), '..'), TEMOIN = 'temoin-secret-9c41e7';
const NOTES = 'fastlane/metadata/ios/fr-FR/release_notes.txt', XCODE = 'ios/App/App.xcodeproj/project.pbxproj', XCODE_TV = 'tvos/LaRecre.xcodeproj/project.pbxproj';
const NOMS = ['RECRE_ASC_KEY_ID', 'RECRE_ASC_ISSUER_ID', 'RECRE_ASC_KEY_PATH', 'RECRE_APPLE_TEAM_ID', 'RECRE_PLAY_JSON_PATH', 'RECRE_ANDROID_KEYSTORE_PATH', 'RECRE_ANDROID_KEYSTORE_PASSWORD', 'RECRE_ANDROID_KEY_ALIAS', 'RECRE_ANDROID_KEY_PASSWORD'];
const FASTLANE = `#!/bin/bash
echo "fastlane $*" >> "$JOURNAL"
if [ -n "\${ECHEC:-}" ] && [[ "$*" == "$ECHEC"* ]]; then exit 1; fi
case "$*" in "ios verifie"*) echo "\${DIT_IOS:-faire}" > "$PUBLIE_ETAT/ios" ;; "android verifie"*) echo "\${DIT_ANDROID:-faire}" > "$PUBLIE_ETAT/android" ;; esac
`;
const outil = nom => `import { appendFileSync } from 'node:fs';\nappendFileSync(process.env.JOURNAL, '${nom}\\n'); process.exit(process.env.ECHEC === '${nom}' ? 1 : 0);\n`;

// Joue publie.sh ; `avant` modifie la copie une fois validée, `pendant` avant de la valider.
function publie(args, { env = {}, sans = [], pendant, avant } = {}) {
  const base = mkdtempSync(join(tmpdir(), 'publie-')), depot = join(base, 'depot'), natif = join(depot, 'natif'), journal = join(base, 'journal');
  const git = (...a) => spawnSync('git', ['-c', 'user.name=essai', '-c', 'user.email=essai@example.invalid', '-c', 'commit.gpgsign=false', ...a], { cwd: depot, encoding: 'utf8' });
  try {
    for (const f of ['scripts', 'fastlane/metadata', 'package.json', XCODE, XCODE_TV]) { mkdirSync(dirname(join(natif, f)), { recursive: true }); cpSync(join(NATIF, f), join(natif, f), { recursive: true }); }
    writeFileSync(join(natif, 'scripts/fastlane.sh'), FASTLANE);
    mkdirSync(join(depot, 'outils')); for (const o of ['verifier', 'embarquer']) writeFileSync(join(depot, `outils/${o}.mjs`), outil(o));
    mkdirSync(join(base, 'bin')); writeFileSync(join(base, 'bin/npx'), '#!/bin/bash\necho "npx $*" >> "$JOURNAL"\nif [ "${ECHEC:-}" = sync ]; then echo change >> package.json; fi\n', { mode: 0o755 });
    writeFileSync(join(base, 'cle'), TEMOIN); pendant?.(natif);
    git('init', '-q'); git('add', '.'); assert.equal(git('commit', '-qm', 'copie').status, 0); avant?.(natif);
    // Les clés passent par le fichier, comme sur un Mac ; aucune variable de la vraie machine ne doit entrer.
    const e = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('RECRE_')));
    writeFileSync(join(base, 'cles.env'), NOMS.filter(n => !sans.includes(n)).map(n => `${n}=${n.endsWith('_PATH') ? join(base, 'cle') : TEMOIN}\n`).join(''));
    const r = spawnSync('bash', [join(natif, 'scripts/publie.sh'), ...args], { cwd: base, encoding: 'utf8', env: { ...e, CI: '1', PATH: `${join(base, 'bin')}:${e.PATH}`, JOURNAL: journal, RECRE_CLES: join(base, 'cles.env'), ...env } });
    assert.ok(!(r.stdout + r.stderr).includes(TEMOIN), 'une clé est affichée');
    return { ...r, appels: existsSync(journal) ? readFileSync(journal, 'utf8').trim().split('\n') : [] };
  } finally { rmSync(base, { recursive: true, force: true }); }
}
const envois = r => r.appels.filter(a => /^fastlane (ios (beta|production)|android (interne|production))/.test(a));
const refuse = (r, motif) => { assert.notEqual(r.status, 0, r.stdout); assert.match(r.stderr, motif); assert.deepEqual(envois(r), []); };

test('test : contrôles, puis les deux stores', () => {
  const r = publie(['test']); assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.appels, ['verifier', 'embarquer', 'npx --no-install cap sync ios', 'npx --no-install cap sync android', 'fastlane ios verifie remplace:false', 'fastlane android verifie', 'fastlane ios beta', 'fastlane android interne']);
});
test('production : rien n\'est reconstruit', () => {
  const r = publie(['production', 'remplace'], { sans: NOMS.filter(n => n.includes('ANDROID')) }); assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.appels, ['verifier', 'embarquer', 'fastlane ios verifie production:true remplace:true', 'fastlane android verifie production:true', 'fastlane ios production remplace:true', 'fastlane android production']);
});
test('un seul store : les clés de l\'autre ne sont pas demandées', () => {
  const r = publie(['test', '--android'], { sans: NOMS.filter(n => !/ANDROID|PLAY/.test(n)) }); assert.equal(r.status, 0, r.stderr); assert.deepEqual(envois(r), ['fastlane android interne']);
  const i = publie(['test', '--ios'], { sans: NOMS.filter(n => /ANDROID|PLAY/.test(n)) }); assert.equal(i.status, 0, i.stderr); assert.deepEqual(envois(i), ['fastlane ios beta']);
});
test('mode sec : rien n\'est envoyé, avec ou sans clés', () => {
  for (const mode of ['test', 'production']) for (const sans of [[], NOMS]) {
    const r = publie([mode, '--sec'], { sans }); assert.equal(r.status, 0, r.stderr); assert.deepEqual(envois(r), []); assert.match(r.stdout, /Mode sec : rien n'a été envoyé/);
    assert.equal(r.appels.some(a => a.startsWith('fastlane')), !sans.length);
  }
});
test('version déjà en ligne : store sauté, sans erreur', () => {
  const r = publie(['test'], { env: { DIT_IOS: 'sauter' } }); assert.equal(r.status, 0, r.stderr); assert.deepEqual(envois(r), ['fastlane android interne']);
  const d = publie(['production'], { env: { DIT_IOS: 'sauter', DIT_ANDROID: 'sauter' } }); assert.equal(d.status, 0, d.stderr); assert.deepEqual(envois(d), []);
});
test('refus avant tout envoi', () => {
  refuse(publie(['test'], { avant: n => appendFileSync(join(n, 'package.json'), '\n') }), /pas validés/);
  refuse(publie(['test'], { sans: ['RECRE_ASC_KEY_PATH'] }), /Clés absentes : RECRE_ASC_KEY_PATH/);
  refuse(publie(['test'], { pendant: n => writeFileSync(join(n, NOTES), 'é'.repeat(501)) }), /501 caractères/);
  refuse(publie(['test'], { pendant: n => writeFileSync(join(n, NOTES), ' \n') }), /absent ou vide/);
  refuse(publie(['test'], { pendant: n => writeFileSync(join(n, XCODE), 'MARKETING_VERSION = 0.0.1;') }), /projet Xcode/);
  refuse(publie(['test'], { env: { ECHEC: 'sync' } }), /cap sync/);
  refuse(publie(['test'], { env: { ECHEC: 'ios verifie' } }), /App Store Connect/);
  refuse(publie(['test'], { env: { ECHEC: 'android verifie' } }), /Google Play/);
  refuse(publie(['test'], { env: { DIT_ANDROID: 'peut-être' } }), /Google Play/);
  for (const o of ['verifier', 'embarquer']) refuse(publie(['test'], { env: { ECHEC: o } }), /^/);
});
test('500 caractères accentués passent', () => assert.equal(publie(['test'], { pendant: n => writeFileSync(join(n, NOTES), 'é'.repeat(500) + '\n') }).status, 0));
test('un envoi qui échoue arrête la suite', () => {
  const r = publie(['test'], { env: { ECHEC: 'ios beta' } }); assert.notEqual(r.status, 0); assert.deepEqual(envois(r), ['fastlane ios beta']);
});
test('arguments inconnus', () => { for (const a of [[], ['prod'], ['test', 'remplace'], ['test', 'production'], ['test', '--ios', '--android']]) refuse(publie(a), /Usage/); });

test('décisions de publication.rb', () => {
  const cas = [
    [['apple', '1.1.0', {}, false], 'faire'], [['apple', '1.1.0', { '1.1.0': 'PREPARE_FOR_SUBMISSION', '1.0.0': 'READY_FOR_DISTRIBUTION' }, false], 'faire'],
    [['apple', '1.1.0', { '1.1.0': 'IN_REVIEW' }, false], 'sauter'], [['apple', '1.1.0', { '1.1.0': 'READY_FOR_REVIEW' }, false], 'refus'],
    [['apple', '1.1.0', { '1.0.0': 'WAITING_FOR_REVIEW' }, false], 'refus'], [['apple', '1.1.0', { '1.0.0': 'WAITING_FOR_REVIEW' }, true], 'faire'],
    [['build_apple', '1.1.0', []], 'refus'], [['build_apple', '1.1.0', [['8', 'PROCESSING'], ['7', 'VALID']]], 'refus'], [['build_apple', '1.1.0', [['8', 'INVALID']]], 'refus'], [['build_apple', '1.1.0', [['8', 'VALID'], ['7', 'VALID']]], 'faire', '8'],
    [['play', '1.1.0', ['1.1.0'], []], 'sauter'], [['play', '1.1.0', ['4 (1.1.0)'], []], 'sauter'], [['play', '1.1.0', ['1.0.0'], [['1.0.0', [3]]]], 'refus'], [['play', '1.1.0', ['1.0.0'], [['1.1.0', [4, 5]], ['autre', [9]]]], 'faire', 5],
    [['test_apple', '1.1.0', '1.1.0'], 'sauter'], [['test_apple', '1.1.0', null], 'faire'], [['test_play', '1.1.0', ['1.1.0']], 'sauter'], [['test_play', '1.1.0', []], 'faire'],
  ];
  const r = spawnSync('ruby', ['-rjson', '-e', 'require ARGV[0]; puts JSON.generate(JSON.parse(ARGV[1]).map { |f, *a| Publication.send(f, *a) })', join(NATIF, 'fastlane/publication.rb'), JSON.stringify(cas.map(c => c[0]))], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  JSON.parse(r.stdout).forEach(([d, , n], i) => { assert.equal(d, cas[i][1], JSON.stringify(cas[i][0])); assert.equal(n ?? undefined, cas[i][2]); });
});
