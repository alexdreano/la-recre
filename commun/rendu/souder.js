// Souder les sommets confondus d'une forme : le même résultat que `mergeVertices` de Three.js, au sommet et à l'ordre près, bien plus vite. L'original fabrique un texte par sommet ; ici, on compare des nombres entiers.
//   À prendre à la place de celui de BufferGeometryUtils. Contrôle : node outils/essai-souder.mjs
import { BufferAttribute } from 'three';
import { mergeVertices as origine } from 'three/addons/utils/BufferGeometryUtils.js';
export function mergeVertices(g, tolerance = 1e-4) {
  const noms = Object.keys(g.attributes), A = noms.map(n => g.attributes[n]); if (!A.length || A.some(a => a.normalized || a.isInterleavedBufferAttribute || a.constructor.name === 'Float16BufferAttribute') || Object.keys(g.morphAttributes).length) return origine(g, tolerance);
  tolerance = Math.max(tolerance, Number.EPSILON); const mult = Math.pow(10, Math.log10(1 / tolerance)), plus = tolerance * .5 * mult, ix = g.index, n = ix ? ix.count : g.attributes.position.count, pas = A.reduce((s, a) => s + a.itemSize, 0);
  let bits = 4; while (1 << bits < n * 2) bits++; const masque = (1 << bits) - 1, table = new Int32Array(1 << bits).fill(-1), cles = new Int32Array(n * pas), source = new Uint32Array(n), I = new Uint32Array(n); let m = 0;
  for (let i = 0; i < n; i++) {
    const v = ix ? ix.array[i] : i, b = m * pas; let h = 0, o = b; for (let j = 0; j < A.length; j++) { const T = A[j].array, z = A[j].itemSize; for (let k = 0, q = v * z; k < z; k++, q++) { const c = ~~(T[q] * mult + plus); cles[o++] = c; h = Math.imul(h ^ c, 0x9e3779b1); h ^= h >>> 15; } }
    let p = h & masque, r; for (; (r = table[p]) >= 0; p = (p + 1) & masque) { let k = 0; const d = r * pas; while (k < pas && cles[d + k] === cles[b + k]) k++; if (k === pas) break; }
    if (r < 0) { table[p] = r = m; source[m++] = v; } I[i] = r;
  }
  const R = g.clone(); noms.forEach((nom, j) => { const a = A[j], z = a.itemSize, T = a.array, N = new T.constructor(m * z); for (let i = 0; i < m; i++) for (let k = 0, d = i * z, s = source[i] * z; k < z; k++) N[d + k] = T[s + k]; R.setAttribute(nom, new a.constructor(N, z, a.normalized)); });
  R.setIndex(new BufferAttribute(m > 65535 ? I : Uint16Array.from(I), 1)); return R;
}
