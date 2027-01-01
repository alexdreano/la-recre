#!/bin/sh
# La recherche de l'Apple TV (App/Recherche.swift) trouve-t-elle les mêmes jeux, dans le même ordre, que celle du site (portail/recherche.js) ? Sur un Mac, sans simulateur : natif/tvos/essai-recherche.sh
set -eu
R="$(cd "$(dirname "$0")/../.." && pwd)"; D="$(mktemp -d)"; trap 'rm -rf "$D"' EXIT
cat > "$D/js.mjs" <<'JS'
import { readFileSync, writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url'; const [R, D] = process.argv.slice(2);
const { chercher } = await import(pathToFileURL(`${R}/portail/recherche.js`)), js = readFileSync(`${R}/portail/recherche.js`, 'utf8'), P = JSON.parse(readFileSync(`${R}/projets.json`, 'utf8')), id = p => p.lien.replace(/^games\/|\/$/g, '');
const T = /const T = `([^`]*)`/.exec(readFileSync(`${R}/outils/essai-recherche.mjs`, 'utf8'))[1].split(/[\n|]/).map(l => l.slice(0, l.lastIndexOf(' '))), q = new Set(['', 'zzzzzz', 'ordinateur portable', 'jeu', 'jeux de chat', ...T, ...P.map(p => p.titre)]); for (const m of [...q]) for (let i = 1; i < m.length; i++) q.add(m.slice(0, i));
writeFileSync(`${D}/cas.json`, JSON.stringify({ familles: /const FAMILLES = `\n([\s\S]*?)\n`/.exec(js)[1].split('\n'), vides: /const VIDES = new Set\('(.*?)'/.exec(js)[1], jeux: P.map(p => ({ nom: id(p), titre: p.titre, mots: p.mots || '', tags: (p.tags || []).join(' '), texte: p.texte || '', detail: p.detail || '' })), cas: [...q].map(t => ({ t, r: chercher(t, P).map(r => id(r.p)) })) }));
JS
cat > "$D/main.swift" <<'SWIFT'
import Foundation
struct J: Decodable { let nom, titre, mots, tags, texte, detail: String }; struct C: Decodable { let t: String, r: [String] }; struct T: Decodable { let familles: [String], vides: String, jeux: [J], cas: [C] }
let t = try JSONDecoder().decode(T.self, from: Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1]))), r = Recherche(t.jeux.map { .init(nom: $0.nom, titre: $0.titre, mots: $0.mots, tags: $0.tags, texte: $0.texte, detail: $0.detail) }, familles: t.familles, vides: t.vides); var faux = 0; let debut = Date()
for c in t.cas { let n = r.chercher(c.t); if n != c.r { faux += 1; if faux < 12 { print("✗ « \(c.t) » : site \(c.r.prefix(6)), Apple TV \(n.prefix(6))") } } }
print(faux == 0 ? "✓ \(t.cas.count) recherches, pareilles des deux côtés (\(Int(Date().timeIntervalSince(debut) / Double(t.cas.count) * 1e3)) ms chacune)" : "✗ \(faux) sur \(t.cas.count)"); exit(faux == 0 ? 0 : 1)
SWIFT
node "$D/js.mjs" "$R" "$D"; swiftc -O "$D/main.swift" "$R/natif/tvos/App/Recherche.swift" -o "$D/essai"; "$D/essai" "$D/cas.json"
