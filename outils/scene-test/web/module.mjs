// Compile un jeu du moteur (une « caisse » Rust à côté de moteur/) pour le navigateur : moteur.js et moteur_bg.wasm dans le dossier voulu. Paf garde construire.mjs.
//   PW=dossier où sont playwright et binaryen@124 node web/module.mjs temoin temoin/web      [CARGO_TARGET_DIR=…]
import { execFileSync } from 'node:child_process'; import { existsSync, readFileSync, statSync } from 'node:fs'; import { join, dirname, resolve } from 'node:path'; import { fileURLToPath } from 'node:url'; import { homedir } from 'node:os'; import { gzipSync } from 'node:zlib';
const S = join(dirname(fileURLToPath(import.meta.url)), '..'), [, , caisse, vers] = process.argv; if (!caisse || !vers) { console.log('node web/module.mjs <caisse> <dossier>'); process.exit(2); }
const C = join(S, caisse), V = resolve(S, vers), nom = /^name = "(.+)"/m.exec(readFileSync(join(C, 'Cargo.toml'), 'utf8'))[1].replaceAll('-', '_'), lancer = (c, a, d = S, env = {}) => execFileSync(c, a, { cwd: d, stdio: 'inherit', env: { ...process.env, ...env } });
// le dépôt est public : aucun chemin personnel dans le moteur compilé, même si le dépôt n'est pas dans le dossier personnel
// `secours` : le même jeu, dessiné par WebGL 2 là où WebGPU manque
const liens = readFileSync(join(C, 'Cargo.toml'), 'utf8'), gl = /^vivant\b/m.test(liens) ? 'vivant/webgl' : /^scene-paf\b/m.test(liens) ? 'scene-paf/webgl' : 'webgl';
const b = join(process.env.PW || S, 'node_modules/binaryen/bin/wasm-opt');
for (const [sortie, plus] of [['moteur', []], ['secours', ['--features', gl]]].filter(([n]) => process.env.SEUL ? n === process.env.SEUL : n === 'moteur' || !process.env.SANS_SECOURS)) { // SEUL=secours : lui seulement
lancer('cargo', ['build', '--release', '--lib', '--target', 'wasm32-unknown-unknown', ...plus], C, { CARGO_TARGET_WASM32_UNKNOWN_UNKNOWN_RUSTFLAGS: `--remap-path-prefix=${homedir()}=~ --remap-path-prefix=${resolve(S, '../..')}=la-recre` });
lancer('wasm-bindgen', ['--target', 'web', '--no-typescript', '--out-name', sortie, '--out-dir', V, join(process.env.CARGO_TARGET_DIR || join(C, 'target'), `wasm32-unknown-unknown/release/${nom}.wasm`)]); const w = join(V, sortie + '_bg.wasm'); if (readFileSync(w).includes(homedir())) throw new Error('un chemin personnel est resté dans le moteur');
if (existsSync(b)) lancer('node', [b, '-O3', '--enable-bulk-memory', '--enable-nontrapping-float-to-int', '--enable-sign-ext', '--enable-mutable-globals', '--enable-reference-types', '--enable-multivalue', w, '-o', w]); else console.log('binaryen absent (npm i binaryen@124 dans PW) : moteur un peu plus lourd');
console.log(`✓ ${vers} : ${sortie} ${(statSync(w).size / 1e6).toFixed(2)} Mo, ${(gzipSync(readFileSync(w)).length / 1e6).toFixed(2)} Mo compressé`);
}
