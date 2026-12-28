// « Dring » : le sol où l'on peut marcher, les murs et les meubles qui arrêtent, et le chemin d'un point à un autre.
const PAS = .3;
export function creerChemins(B, obstacles) {
  let ouv = new Set(), dedans = [], dehors = [], Ob = [], grille = null, zone = null; const R = [...Object.values(B.salles), B.rue, B.allee], x0 = Math.min(...R.map(r => r[0])), z0 = Math.min(...R.map(r => r[1])), NX = Math.ceil((Math.max(...R.map(r => r[2])) - x0) / PAS), NZ = Math.ceil((Math.max(...R.map(r => r[3])) - z0) / PAS), G = { version: 0 };
  const dans = (r, x, z, m) => x > r[0] + m && x < r[2] - m && z > r[1] + m && z < r[3] - m;
  // les passages débordent des deux côtés du mur : dans leur sens, on ne garde pas de marge
  const passe = (r, x, z, m) => { const l = r[2] - r[0], p = r[3] - r[1], h = l > p; return h ? x > r[0] + m && x < r[2] - m && z >= r[1] - .3 && z <= r[3] + .3 : z > r[1] + m && z < r[3] - m && x >= r[0] - .3 && x <= r[2] + .3; };
  const sol = (x, z, m, client) => dedans.some(r => dans(r, x, z, m)) || dedans.p.some(r => passe(r, x, z, m)) || client && (dehors.some(r => dans(r, x, z, m * .5)) || passe(B.porte, x, z, m));
  const heurte = (x, z, m) => { for (const [ox, oz, w, d] of Ob) if (Math.hypot(Math.max(Math.abs(x - ox) - w, 0), Math.max(Math.abs(z - oz) - d, 0)) < m) return true; return false; };
  G.libre = (x, z, m, client = false) => sol(x, z, m, client) && !heurte(x, z, m);
  G.refaire = o => { ouv = new Set(o); dedans = o.map(k => B.salles[k]); dedans.p = B.passages.filter(([a, b]) => ouv.has(a) && ouv.has(b)).map(p => p[2]); dehors = [B.rue, B.allee]; Ob = [...obstacles()]; G.version++;
    grille = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = x0 + (i + .5) * PAS, z = z0 + (j + .5) * PAS; grille[j * NX + i] = G.libre(x, z, .32) ? 3 : G.libre(x, z, .24, true) ? 2 : 0; }
    // ce qui est relié au point de départ
    zone = new Uint8Array(NX * NZ); const d = proche(...B.depart, 1, true), P = [d]; zone[d] = 1; while (P.length) { const k = P.pop(); for (const v of [k - 1, k + 1, k - NX, k + NX]) if (grille[v] & 1 && !zone[v]) { zone[v] = 1; P.push(v); } } };
  const cell = (x, z) => Math.max(0, Math.min(NZ - 1, Math.floor((z - z0) / PAS))) * NX + Math.max(0, Math.min(NX - 1, Math.floor((x - x0) / PAS))), cx = k => x0 + (k % NX + .5) * PAS, cz = k => z0 + (Math.floor(k / NX) + .5) * PAS;
  function proche(x, z, bit = 1, brut) { let m = -1, b = 1e9; for (let k = 0; k < grille.length; k++) if (grille[k] & bit && (brut || bit === 2 || zone[k])) { const d = (cx(k) - x) ** 2 + (cz(k) - z) ** 2; if (d < b) { b = d; m = k; } } return m; }
  G.proche = (x, z) => { const k = proche(x, z); return [cx(k), cz(k)]; }; G.relie = (x, z) => { const k = cell(x, z); return !!(zone[k] || zone[k + 1] || zone[k - 1] || zone[k + NX] || zone[k - NX]); };
  // avancer en glissant le long de ce qui bloque
  G.glisser = (a, dx, dz, m, client = false) => {
    let x = a.x + dx, z = a.z + dz; for (const [ox, oz, w, d] of Ob) { const px = Math.max(-w, Math.min(w, x - ox)), pz = Math.max(-d, Math.min(d, z - oz)), ex = x - ox - px, ez = z - oz - pz, l = Math.hypot(ex, ez); if (l < m) { if (l > 1e-4) { x += ex / l * (m - l); z += ez / l * (m - l); } else { const s = [w + m - (x - ox), w + m + (x - ox), d + m - (z - oz), d + m + (z - oz)], i = s.indexOf(Math.min(...s)); if (i < 2) x += i ? -s[i] : s[i]; else z += i > 2 ? -s[i] : s[i]; } } }
    if (sol(x, z, m, client)) { a.x = x; a.z = z; } else if (sol(x, a.z, m, client)) a.x = x; else if (sol(a.x, z, m, client)) a.z = z; };
  const droit = (x, z, X, Z, bit) => { const l = Math.hypot(X - x, Z - z), n = Math.ceil(l / .14); for (let i = 1; i < n; i++) if (!(grille[cell(x + (X - x) * i / n, z + (Z - z) * i / n)] & bit)) return false; return true; };
  const g = new Float32Array(NX * NZ), de = new Int32Array(NX * NZ);
  G.trouver = (x, z, X, Z, client = false) => {
    const bit = client ? 2 : 1; if (droit(x, z, X, Z, bit)) return [[X, Z]]; let a = cell(x, z), b = cell(X, Z); if (!(grille[a] & bit)) a = proche(x, z, bit, true); if (!(grille[b] & bit)) b = proche(X, Z, bit, true); if (a < 0 || b < 0) return [[X, Z]];
    g.fill(1e9); g[a] = 0; de[a] = -1; const bx = b % NX, bz = b / NX | 0, h = k => { const u = Math.abs(k % NX - bx), v = Math.abs((k / NX | 0) - bz); return Math.max(u, v) + .414 * Math.min(u, v); }, T = [[h(a), a]]; let ok = false;
    const mettre = q => { let i = T.push(q) - 1; while (i) { const p = i - 1 >> 1; if (T[p][0] <= q[0]) break; T[i] = T[p]; i = p; } T[i] = q; }, sortir = () => { const r = T[0], q = T.pop(); if (T.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= T.length) break; if (c + 1 < T.length && T[c + 1][0] < T[c][0]) c++; if (T[c][0] >= q[0]) break; T[i] = T[c]; i = c; } T[i] = q; } return r; };
    while (T.length) { const [f, k] = sortir(); if (k === b) { ok = true; break; } if (f > g[k] + h(k) + 1e-3) continue; const i = k % NX; for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dz || i + dx < 0 || i + dx >= NX) continue; const v = k + dx + dz * NX; if (v < 0 || v >= grille.length || !(grille[v] & bit) || dx && dz && !(grille[k + dx] & bit && grille[k + dz * NX] & bit)) continue; const c = g[k] + (dx && dz ? 1.414 : 1); if (c < g[v] - 1e-4) { g[v] = c; de[v] = k; mettre([c + h(v), v]); } } }
    if (!ok) return [[X, Z]]; const L = [[X, Z]]; for (let k = de[b]; k > 0 && k !== a; k = de[k]) L.unshift([cx(k), cz(k)]); G.vain = !ok;
    const S = []; let px = x, pz = z; for (let i = 0; i < L.length;) { let j = L.length - 1; while (j > i && !droit(px, pz, L[j][0], L[j][1], bit)) j--; S.push(L[j]);[px, pz] = L[j]; i = j + 1; } return S; };
  return G;
}
