// Ce que plusieurs lieux d'un jeu ont en commun (programmes et leurs lignes, images, suites de nombres) passe une fois pour toutes dans le relevé commun.
//   node outils/scene-test/vivant/partager.mjs froufrou        récrit games/froufrou/rust/{commun,<lieu>}.bin ; relever.mjs le fait tout seul quand il refait tous les lieux d'un jeu « unique »
// Peut se relancer : ce qui était prêté est d'abord rendu. Si le commun est relevé seul, ses lieux sont à refaire.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'; import { deflateRawSync, inflateRawSync } from 'node:zlib'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
export function lire(f) { const o = inflateRawSync(readFileSync(f)), n = o.readUInt32LE(0), t = JSON.parse(o.subarray(4, 4 + n)); return { f, t, b: t.blocs.map(([a, l]) => o.subarray(4 + n + a, 4 + n + a + l)) }; }
export function ecrire({ f, t, b }) { let o = 0; t.blocs = b.map(x => { const r = [o, x.length]; o += x.length; return r; }); const tete = Buffer.from(JSON.stringify(t)), l = Buffer.alloc(4); l.writeUInt32LE(tete.length); const z = deflateRawSync(Buffer.concat([l, tete, ...b]), { level: 9 }); writeFileSync(f, z); return z.length; }
const LISTES = ['vs', 'fs', 'trous'], empreinte = x => createHash('sha1').update(x).digest('hex');
export function partager(jeu) {
  const ou = fileURLToPath(new URL(`../../../games/${jeu}/rust/`, import.meta.url)), C = lire(ou + 'commun.bin'), L = readdirSync(ou).filter(f => f.endsWith('.bin') && f !== 'commun.bin').map(f => lire(ou + f)).filter(l => l.t.lieu);
  for (const { f, t, b } of L) { const e = t.emprunts; if (!e) continue; const p = C.t.prets; if (!p) throw new Error(`${f} emprunte à un commun qui n'est plus là : refaire tous les lieux`); for (const [i, k] of e.blocs) b[i] = C.b[p.blocs + k]; const siens = [...t.programmes]; t.programmes = e.programmes.map(k => structuredClone(k < 0 ? siens.shift() : p.programmes[k])); t.lignes = [...C.t.lignes, ...t.lignes]; delete t.emprunts; }
  if (C.t.prets) { C.b.length = C.t.prets.blocs; delete C.t.prets; }
  // chaque programme avec son texte, sans le nom que lui donne son relevé
  const dit = (t, p) => JSON.stringify({ ...p, nom: '', ...Object.fromEntries(LISTES.map(k => [k, p[k].map(i => t.lignes[i])])) }), compte = new Map(), plus = (k, x) => { const q = compte.get(k) || { n: 0, x }; q.n++; compte.set(k, q); };
  for (const p of C.t.programmes) plus(dit(C.t, p)); for (const { t, b } of L) { for (const k of new Set(t.programmes.map(p => dit(t, p)))) plus(k); for (const [k, x] of new Map(b.map(x => [empreinte(x), x]))) plus(k, x); }
  const lignes = [], rang = new Map(), ligne = l => { let i = rang.get(l); if (i === undefined) { rang.set(l, i = lignes.length); lignes.push(l); } return i; }, serre = (p, f) => ({ ...p, ...Object.fromEntries(LISTES.map(k => [k, p[k].map(f)])) });
  C.t.programmes = C.t.programmes.map(p => serre(p, i => ligne(C.t.lignes[i]))); const prets = { blocs: C.b.length, programmes: [] }, P = new Map(), B = new Map();
  for (const [k, { n, x }] of compte) if (n > 1) if (x) { if (deflateRawSync(x).length > 60) { B.set(k, B.size); C.b.push(x); } } else { const p = JSON.parse(k); P.set(k, prets.programmes.length); prets.programmes.push({ ...p, nom: `p${P.size}`, ...Object.fromEntries(LISTES.map(k => [k, p[k].map(ligne)])) }); }
  // puis les lignes que plusieurs lieux emploient dans leurs propres programmes
  const vues = new Map(); for (const { t } of L) for (const l of new Set(t.programmes.filter(p => !P.has(dit(t, p))).flatMap(p => LISTES.flatMap(k => p[k].map(i => t.lignes[i]))))) vues.set(l, (vues.get(l) || 0) + 1); for (const [l, n] of vues) if (n > 1) ligne(l);
  C.t.lignes = lignes; C.t.prets = prets; const n0 = lignes.length;
  for (const l of L) { const { t } = l, a = t.lignes, e = { programmes: [], blocs: [] }, reste = [], R = new Map(), siens = []; for (const p of t.programmes) { const k = P.get(dit(t, p)) ?? -1; e.programmes.push(k); if (k < 0) siens.push(serre(p, i => rang.get(a[i]) ?? (R.has(a[i]) || (R.set(a[i], n0 + reste.length), reste.push(a[i])), R.get(a[i])))); } t.programmes = siens; t.lignes = reste; l.b = l.b.map((x, i) => { const k = B.get(empreinte(x)); if (k === undefined) return x; e.blocs.push([i, k]); return Buffer.alloc(0); }); t.emprunts = e; }
  const s = L.map(ecrire).reduce((a, b) => a + b, 0), c = ecrire(C); console.log(`✓ ${jeu} : commun ${(c / 1e3).toFixed(0)} Ko, ${L.length} lieux ${(s / 1e6).toFixed(2)} Mo ; ${P.size} programmes, ${lignes.length} lignes et ${B.size} blocs partagés`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) partager(process.argv[2]);
