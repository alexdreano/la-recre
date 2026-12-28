// Le voyage : une suite de tronçons sans fin (maison, village, mer), avec ses contacts, ses courants et sa route d'anneaux.
import { THREE, V, borne, ecart, choix } from './formes.js';
import * as maison from './maison.js';
import * as toits from './toits.js';
import * as mer from './mer.js';
import { courant, rayons, vitres } from './air.js';
const LOIN = 330, melange = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
export const LIEUX = ['La maison', 'Le village', 'La mer'], BORDS = [99, 30, 34];

export async function creerMonde(sc, souffle) {
  const M = {}, S = sc.S; // les modèles, construits une fois puis reproduits
  for (const [k, f] of Object.entries({ ...maison, ...toits, ...mer })) if (['chambre', 'biblio', 'cuisine', 'bain', 'salon', 'toitsA', 'toitsB', 'toitsC', 'port', 'merA', 'merB', 'merC', 'falaise'].includes(k)) {
    const T = f(), g = new THREE.Group(); g.add(T.maille(sc.mats.decor, sc.mats.ombre)); const F = T.feuilles?.maille(sc.mats.feuilles, sc.mats.ombreF); if (F) g.add(F); const r = rayons(T.rayons), v = vitres(T.verres); if (r) g.add(r); if (v) g.add(v); M[k] = { T, g }; await souffle();
  }
  let suite = [], libres = {}, ici = [], bout = 0, tour = 0, etape = 0, rang = 0; const o = { x: 0, y: 0, z: 0 }, P = V();
  function prevoir() { // une étape de plus au programme ; « h » : l'heure du jour, déjà celle de l'étape suivante dans le dernier tronçon
    const e = etape % 3, h = etape, L = e === 0 ? ['chambre', ...(tour ? melange(['biblio', 'cuisine', 'bain']) : ['biblio', 'cuisine', 'bain']), 'salon'] : e === 1 ? [...melange(['toitsA', 'toitsB', 'toitsC']), ...melange(['toitsA', 'toitsB', 'toitsC']).slice(0, 2), 'port'] : [...melange(['merA', 'merB', 'merC']), choix(['merA', 'merB', 'merC']), 'falaise'];
    if (e === 1 && L[2] === L[3]) L.splice(3, 1, L[0]); if (e === 2 && L[3] === L[2]) L[3] = L[0]; L.forEach((nom, i) => suite.push({ nom, lieu: e, tour, etape, h: i === L.length - 1 ? h + 1 : h, mir: e && nom !== 'falaise' && Math.random() < .5 ? -1 : 1 })); etape++; if (e === 2) tour++;
  }
  function poser() {
    if (!suite.length) prevoir(); const q = suite.shift(), { T, g } = M[q.nom], c = { ...q, T, z0: bout, z1: bout - T.L, rang: rang++ }; c.g = libres[q.nom]?.pop() || g.clone(); c.g.position.z = bout; c.g.scale.x = q.mir; S.add(c.g);
    c.courants = T.courants.map(k => { const w = { ...k, x: k.x * q.mir, z: k.z + bout, dx: (k.dx || 0) * q.mir, dz: k.dz || 0, prise: 0 }; w.m = courant(w); S.add(w.m); return w; });
    // la route : une des propositions du tronçon ; les anneaux rapetissent un peu à chaque tour
    const R = Math.max(2, 2.75 - q.tour * .25), pts = choix(T.routes); c.route = pts.map(([x, y, z]) => [x * q.mir, y, z + bout]); c.anneaux = pts.filter(p => p[3]).map(([x, y, z]) => ({ x: x * q.mir, y, z: z + bout, r: R, t: 0, vu: false }));
    bout = c.z1; ici.push(c); trace = null; return c;
  }
  const oter = c => { S.remove(c.g); (libres[c.nom] ||= []).push(c.g); for (const w of c.courants) { S.remove(w.m); w.m.material.dispose(); } };
  /* la route, lissée, en fonction de l'avancée */
  let trace = null; const pts = () => trace ||= ici.flatMap(c => c.route).filter((p, i, l) => !i || l[i - 1][2] - p[2] > 1.5);
  function route(z, v = V()) { const l = pts(); let i = 0; while (i < l.length - 2 && l[i + 1][2] > z) i++; const a = l[Math.max(0, i - 1)], b = l[i], c = l[i + 1] || b, d = l[Math.min(l.length - 1, i + 2)], u = borne((b[2] - z) / Math.max(.01, b[2] - c[2])), H = b[2] - c[2], s = k => { const m0 = (c[k] - a[k]) / Math.max(1, a[2] - c[2]) * H, m1 = (d[k] - b[k]) / Math.max(1, b[2] - d[2]) * H, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * c[k] + (u3 - u2) * m1; }; return v.set(s(0), s(1), z); }
  const autour = (z, marge = 6) => ici.filter(c => z < c.z0 + marge && z > c.z1 - marge);
  return {
    M, get ici() { return ici; }, route, pts,
    neuf() { for (const c of ici) oter(c); ici = []; suite = []; bout = 0; tour = etape = rang = 0; trace = null; this.avancer(0); },
    avancer(z) { while (bout > z - LOIN) poser(); let vieux = false; while (ici[0].z1 > z + 26) { oter(ici.shift()); vieux = true; } if (vieux) trace = null; },
    lieu(z) { return ici.find(c => z <= c.z0 && z > c.z1) || ici[0]; },
    // premier contact d'une boule ; n reçoit la direction qui en éloigne
    touche(x, y, z, r, n) { let d = 1e3; for (const c of autour(z)) { const X = x * c.mir, Z = z - c.z0; for (const q of c.T.corps) { const e = ecart(q, X, y, Z, r, o); if (e < r && e < d) { d = e; n.set(o.x * c.mir, o.y, o.z); } } if (c.T.sol && Z <= 0 && Z >= -c.T.L) { const h = y - c.T.sol(X, Z); if (h < r && h < d) { d = h; const e = .5; n.set((c.T.sol(X - e, Z) - c.T.sol(X + e, Z)) * c.mir, 1, c.T.sol(X, Z - e) - c.T.sol(X, Z + e)).normalize(); } } } return d; },
    // hauteur de ce qui se trouve dessous, pour l'ombre
    dessous(x, y, z) { let h = -16; const n = P; for (const c of autour(z, 0)) { const X = x * c.mir, Z = z - c.z0; if (c.T.sol) h = Math.max(h, c.T.sol(X, Z)); for (const q of c.T.corps) { const b = q.a; if (X < b[0] || X > b[3] || Z < b[2] || Z > b[5] || b[1] > y) continue; if (!q.k) { let a = b[1], t = b[4]; for (const e of q.pl) { const v = e[3] - e[0] * X - e[2] * Z; if (e[1] > .01) t = Math.min(t, v / e[1]); else if (e[1] > -.01 && v < 0) t = -99; } if (t < y && t > h) h = t; } else if (q.k === 2) { if (Math.hypot(X - q.x, Z - q.z) < q.r && q.y1 < y && q.y1 > h) h = q.y1; } else { const l = q.r ** 2 - (X - q.x) ** 2 - (Z - q.z) ** 2; if (l > 0) { const t = q.y + Math.sqrt(l); if (t < y && t > h) h = t; } } } } return h; },
    iles(z, U) { const L = []; for (const c of ici) if (c.z1 < z + 40) for (const [x, Z, r] of c.T.iles) L.push([x * c.mir, Z + c.z0, r]); L.sort((a, b) => Math.abs(a[1] - z + 40) - Math.abs(b[1] - z + 40)); U.uIles.value.forEach((v, i) => L[i] ? v.set(...L[i]) : v.set(0, 0, 0)); const p = ici.filter(c => c.lieu === 1 && c.z1 < z + 40), t = p.filter(c => c.tour === p[0].tour); t.length ? sc.uCote.value.set(t[t.length - 1].z1 + 40, t[0].z0 + 60) : sc.uCote.value.set(9e4, 9e4); },
  };
}
