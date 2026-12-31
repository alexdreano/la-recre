// Retire raquettes et balle de games/paf/rust/animaux.bin, le fichier des animaux de la galerie : ils y sont marqués « absents » et leurs octets sont enlevés. Paf (paf.bin) n'est pas touché.
// À relancer après web/construire.mjs, tant que le moteur n'en fait pas lui-même un accessoire.   node outils/scene-test/galerie/sans-raquette.mjs
import { readFileSync, writeFileSync } from 'node:fs'; import { inflateRawSync, deflateRawSync } from 'node:zlib'; import { fileURLToPath } from 'node:url';
const F = fileURLToPath(new URL('../../../games/paf/rust/animaux.bin', import.meta.url)), o = readFileSync(F), n = o.readUInt32LE(4), j = JSON.parse(inflateRawSync(o.subarray(8, 8 + n))), S = j.scene, J = S.jeu;
if (o.toString('latin1', 0, 4) !== 'PAF1') throw new Error('ce n\'est pas un fichier de jeu');
const partent = new Set([...J.especes.flatMap(e => e.raquette), ...['balle', 'couture'].map(k => J.roles[k])]), octets = q => { const g = S.geometries[q.geometrie]; return [...Object.values(g.attributs), ...(g.indices ? [g.indices] : [])].map(a => a.donnees.octets); };
for (const i of partent) S.objets[i].absent = true;
// un morceau du fichier ne part que si plus aucun objet présent ne s'en sert
const garder = new Set(S.objets.filter(q => !q.absent).flatMap(octets)), enlever = new Set([...partent].flatMap(i => octets(S.objets[i])).filter(a => !garder.has(a))), blocs = []; let a = 8 + n;
for (const b of j.blocs) { const v = o.subarray(a, a + b.poids); a += b.poids; const dedans = k => k >= b.octets && k < b.octets + Math.max(1, b.taille); if ([...enlever].some(dedans) && ![...garder].some(dedans)) { b.code = 'vide'; b.poids = 0; b.deflate = null; } else blocs.push(v); }
const tete = deflateRawSync(Buffer.from(JSON.stringify(j)), { level: 9 }), t = Buffer.alloc(8); t.write('PAF1', 'latin1'); t.writeUInt32LE(tete.length, 4); const R = Buffer.concat([t, tete, ...blocs, o.subarray(a)]);
writeFileSync(F, R); console.log(`✓ ${partent.size} objets retirés, ${(o.length / 1e3).toFixed(0)} → ${(R.length / 1e3).toFixed(0)} ko`);
