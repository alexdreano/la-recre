// « Dring » : tout ce qui se passe dans l'épicerie, sans affichage : marcher, porter, pousser, fabriquer, vendre, agrandir, clients, aides et imprévus.
// jeu.js dessine cet état ; parcours.mjs le fait jouer par un robot pour régler le rythme.
import { BIENS, SOURCES, BOUTIQUES, LIBRES } from './boutiques.js';
import { PRIX } from './prix.js';
import { creerChemins } from './chemins.js';

export const REG = {
  main: .11,        // secondes entre deux objets pris ou posés
  portee: .78,      // distance au bord d'un meuble pour s'en servir
  bras: [4, 6, 8, 10, 13], pas: [3.5, 4.0, 4.5], aideBras: [4, 6, 9], aidePas: [2.5, 3.2], // améliorations successives
  etal: [8, 11, 14], prixEtal: [1, 1.2, 1.4], atelier: [8, 8], pousse: [1, .72, .52], // étalages, engrais
  attente: 48,      // patience d'un client devant un étal vide
  evenement: [95, 60, 85], // premier imprévu, puis entre deux
};
export const CLIENTS = ['chat', 'ours', 'lapin', 'cochon', 'panda', 'renard', 'pingouin', 'raton', 'lion', 'koala', 'souris', 'loutre'];
const borne = (v, a, b) => Math.max(a, Math.min(b, v)), PROD = ['source', 'atelier'];

export function creerEpicerie(id, dire = () => { }, garde = {}, alea = Math.random) {
  const B = BOUTIQUES.find(b => b.id === id), rnd = (a, b) => a + alea() * (b - a), tire = l => l[alea() * l.length | 0];
  const postes = B.postes.map((p, i) => ({ ...p, i, prix: PRIX[id]?.[i] ?? 10 })), par = Object.fromEntries(postes.map(p => [p.id, p])), faits = new Set(postes.slice(0, LIBRES).map(p => p.id));
  for (const f of garde.faits || []) if (par[f]) faits.add(f);
  const paye = { ...garde.paye }, stats = { ravis: 0, boudeurs: 0, vendus: 0, gagne: 0, temps: 0, ...garde.stats }, M = new Map();
  let T = 0, etoiles = garde.etoiles || 0, bourse = garde.bourse || 0, nid = 0, arrive = 2, heure = null, prochain = REG.evenement[0], dernier = '', souris = null, caisson = null, immobile = 0, main = 0;
  const niveau = k => [...faits].filter(f => par[f].quoi === k).length;
  const J = { x: B.depart[0], z: B.depart[1], vx: 0, vz: 0, pile: [], joueur: true, id: 'j' }, aides = [], clients = [], sols = [], G = { J, aides, clients, sols, B, postes, par, faits, M, paye, stats };

  /* ── Sol praticable ── */
  const C = creerChemins(B, () => obstacles()), dansObst = [];
  function obstacles() { dansObst.length = 0; for (const m of M.values()) if (m.w) dansObst.push([m.x, m.z, m.w / 2, m.d / 2, m]); dansObst.push([B.porc[0], B.porc[1], .38, .32]); if (caisson) dansObst.push([caisson.x, caisson.z, .5, .45]); return dansObst; }
  const ouvertes = () => [...B.ouvertes, ...[...faits].filter(f => par[f].g === 'salle')];
  const refaire = () => C.refaire(ouvertes());

  /* ── Mise en place d'un poste acheté ── */
  function poser(p, neuf) {
    if (p.g === 'plus' && !(p.quoi === 'deco') && p.quoi !== 'porteur' && p.quoi !== 'caissier') return;
    const m = { ...p, ne: neuf ? 0 : 1, t: 0 }; if (p.quoi === 'deco') { if (/[345]$/.test(p.id)) { m.w = p.w || .8; m.d = p.d || .8; } }
    if (p.g === 'source') { m.max = SOURCES[p.bien][3]; m.dt = SOURCES[p.bien][2]; m.n = neuf ? 1 : m.max; }
    if (p.g === 'etal') { m.n = neuf ? 0 : Math.min(4, 2 + (alea() * 3 | 0)); m.places = []; }
    if (p.g === 'atelier') { m.e = 0; m.n = neuf ? 0 : 2; m.actif = false; }
    if (p.g === 'caisse') { m.gens = []; m.tas = 0; m.pieces = []; const c = B.postes.find(q => q.caisse === p.id), dx = Math.sign(p.file[0][0] - p.x); m.poste = [c.x, c.z]; m.plateau = p.plateau || [p.x - dx * 1.15, p.z]; m.aide = null; m.sert = 0; }
    if (p.quoi === 'porteur' || p.quoi === 'caissier') { const a = { id: ++nid, x: p.x, z: p.z, quoi: p.quoi, pile: [], tache: null, pause: 0, main: 0, chemin: null, vx: 0, vz: 0, joie: 0, caisse: p.caisse, poste: p.id }; aides.push(a); if (p.caisse) { const k = M.get(p.caisse); a.x = k.poste[0]; a.z = k.poste[1]; k.aide = a; } return; }
    M.set(p.id, m);
  }
  for (const p of postes) if (faits.has(p.id) && p.quoi !== 'caissier') poser(p, false); for (const p of postes) if (faits.has(p.id) && p.quoi === 'caissier') poser(p, false); refaire();

  /* ── Agrandir ── */
  const etoile = () => ({ id: 'etoile', g: 'plus', quoi: 'etoile', x: B.depart[0], z: B.depart[1], prix: arrondi((PRIX[id]?.at(-1) || 100) * 1.12 ** etoiles), apres: [] });
  function zones() { // les trois prochains agrandissements, visibles sur place
    const L = []; for (const p of postes) { if (faits.has(p.id) || !p.apres.every(a => faits.has(a))) continue; L.push(p); if (L.length === 3) break; } if (!L.length) L.push(G.et ||= etoile()); return L; }
  let Z = zones(); const demiZone = p => p.w ? [Math.max(p.w / 2, .55) + .12, Math.max(p.d / 2, .5) + .12] : [.72, .72], surZone = (p, x, z) => { const [a, b] = demiZone(p); return Math.abs(x - p.x) < a && Math.abs(z - p.z) < b; };
  function acheter(p) {
    paye[p.id] = 0; delete paye[p.id]; if (p.id === 'etoile') { etoiles++; G.et = null; dire('agrandi', p); Z = zones(); return; }
    faits.add(p.id); poser(p, true); Z = zones(); refaire(); degager(J); aides.forEach(degager); dire('agrandi', p); dire('zones', Z);
  }
  const degager = a => { if (C.libre(a.x, a.z, .3)) return; const [x, z] = C.proche(a.x, a.z); a.x = x; a.z = z; };

  /* ── Portée : quel bord touche-t-on ? ── */
  const bord = (m, x, z, x0 = -m.w / 2, x1 = m.w / 2) => Math.hypot(Math.max(m.x + x0 - x, 0, x - m.x - x1), Math.max(Math.abs(z - m.z) - m.d / 2, 0));
  const capa = a => a.joueur ? REG.bras[niveau('bras')] : REG.aideBras[niveau('aideCap')], capEtal = () => REG.etal[niveau('etalage')], valeur = b => BIENS[b].p * REG.prixEtal[niveau('etalage')] * (1 + .03 * etoiles);
  // un geste : poser ou prendre un objet ; rend vrai s'il a eu lieu. cible limite un aide à sa tâche.
  function geste(a, cible) {
    let mieux = null, dm = 9; const vu = (m, f, d) => { if (d < dm) { dm = d; mieux = f; } }, plein = a.pile.length >= capa(a);
    const depose = (m, b, vers, f) => { a.pile.splice(a.pile.lastIndexOf(b), 1); f(); dire('pose', { a, m, b, vers }); }, prend = (m, b, f) => { f(); a.pile.push(b); dire('prend', { a, m, b }); };
    for (const m of M.values()) { if (cible && cible !== m) continue; if (Math.abs(m.x - a.x) > 3 || Math.abs(m.z - a.z) > 3) continue;
      if (m.g === 'etal' && m.n < capEtal() && a.pile.includes(m.bien)) { const d = bord(m, a.x, a.z); if (d < REG.portee) vu(m, () => depose(m, m.bien, 'n', () => m.n++), d - 2); }
      if (m.g === 'atelier') { if (m.e < REG.atelier[0] && a.pile.includes(m.de)) { const d = bord(m, a.x, a.z, -m.w / 2, 0); if (d < REG.portee) vu(m, () => depose(m, m.de, 'e', () => m.e++), d - 2); } if (m.n > 0 && !plein && (!cible || a.prendre)) { const d = bord(m, a.x, a.z, 0, m.w / 2); if (d < REG.portee) vu(m, () => prend(m, m.bien, () => m.n--), d); } }
      if (m.g === 'source' && m.n > 0 && !plein) { const d = bord(m, a.x, a.z); if (d < REG.portee) vu(m, () => prend(m, m.bien, () => { m.n--; }), d); } }
    if (caisson && !plein && (!cible || cible === caisson) && Math.hypot(caisson.x - a.x, caisson.z - a.z) < 1.35) vu(caisson, () => prend(caisson, caisson.bien, () => { if (!--caisson.n) { dire('caisson', null); caisson = null; refaire(); } }), .5);
    if (!mieux) return false; mieux(); return true;
  }

  /* ── Le joueur ── */
  function joueur(dt, mx, mz) {
    const l = Math.hypot(mx, mz), v = REG.pas[niveau('pas')]; if (l > 1) { mx /= l; mz /= l; } const k = 1 - Math.exp(-dt * 13); J.vx += (mx * v - J.vx) * k; J.vz += (mz * v - J.vz) * k;
    const n = Math.max(1, Math.ceil(Math.hypot(J.vx, J.vz) * dt / .12)); for (let i = 0; i < n; i++) C.glisser(J, J.vx * dt / n, J.vz * dt / n, .3);
    immobile = Math.hypot(J.vx, J.vz) < .5 ? immobile + dt : 0;
    main -= dt; if (main <= 0) main = geste(J) ? REG.main : .02;
    // le petit cochon mange ce dont on ne sait plus que faire
    if (J.pile.length && immobile > .45 && Math.hypot(J.x - B.porc[0], J.z - B.porc[1]) < 1.15 && !tpAutre()) { main = .22; const b = J.pile.pop(); immobile = .3; dire('miam', { b }); gagner(1, B.porc[0], B.porc[1]); }
    // l'argent des clients
    for (const m of M.values()) if (m.g === 'caisse' && m.tas > 0 && Math.min(Math.hypot(J.x - m.plateau[0], J.z - m.plateau[1]), bord(m, J.x, J.z) + .3) < 1.15) { const v = m.tas; m.tas = 0; bourse += v; stats.gagne += v; dire('ramasse', { v, x: m.plateau[0], z: m.plateau[1], m }); }
    for (let i = sols.length; i--;) { const s = sols[i]; if (s.t > .5 && Math.hypot(J.x - s.x, J.z - s.z) < .85) { sols.splice(i, 1); bourse += s.v; stats.gagne += s.v; dire('piece', s); } }
    // s'arrêter sur un emplacement : les pièces y coulent
    G.paie = null; if (immobile > .12 && bourse > 0) for (const p of Z) if (surZone(p, J.x, J.z)) { const d = paye[p.id] || 0, r = p.prix - d, q = Math.min(r, bourse, Math.max(1, Math.round(Math.max(p.prix, 12) * dt / 1.1 + alea() * .4))); paye[p.id] = d + q; bourse -= q; G.paie = p; dire('verse', { p, q }); if (q >= r) acheter(p); break; }
  }
  const tpAutre = () => false, gagner = (v, x, z) => { bourse += v; stats.gagne += v; dire('gagne', { v, x, z }); };

  /* ── Marcher en suivant un chemin ── */
  function aller(a, x, z, v, dt, fin = .12) {
    if (!a.chemin || a.but !== x * 1000 + z || a.cv !== C.version) { a.chemin = C.trouver(a.x, a.z, x, z, !!a.envies); a.but = x * 1000 + z; a.cv = C.version; }
    let r = v * dt, q = a.chemin; while (r > 0 && q.length) { const [px, pz] = q[0], dx = px - a.x, dz = pz - a.z, l = Math.hypot(dx, dz); if (l <= r + 1e-4) { a.x = px; a.z = pz; r -= l; q.shift(); } else { a.x += dx / l * r; a.z += dz / l * r; a.vx = dx / l * v; a.vz = dz / l * v; r = 0; } }
    if (!q.length) { a.vx = a.vz = 0; } return !q.length || Math.hypot(a.x - x, a.z - z) < fin;
  }

  /* ── Ce qu'il y a à porter : pour les aides, et pour le robot ── */
  const veut = b => clients.reduce((s, c) => s + (c.etat === 'attend' && c.envies[0]?.b === b ? 1 : 0), 0);
  function taches(a) { // [d'où, vers où, quoi, intérêt]
    const L = []; for (const v of M.values()) { const etal = v.g === 'etal', b = etal ? v.bien : v.g === 'atelier' ? v.de : null; if (!b) continue; const cap = etal ? capEtal() : REG.atelier[0], q = etal ? v.n : v.e, vient = aides.reduce((s, o) => s + (o !== a && o.tache?.vers === v ? REG.aideBras[niveau('aideCap')] * .7 : 0), 0), vide = 1 - (q + vient) / cap; if (vide < .15) continue;
      let u = vide * (etal ? 1 : .8) + (etal ? Math.min(3, veut(b)) * .45 * (q + vient ? .3 : 1) : 0); if (!etal) { const s = M.get('v-' + v.bien); if (s) u = vide * .45 + (1 - s.n / capEtal()) * .5 + Math.min(3, veut(v.bien)) * .42 * (vient ? .3 : 1) - v.n * .1; }
      for (const d of M.values()) if (PROD.includes(d.g) && d.bien === b && d.n >= 1) { const l = Math.hypot(d.x - a.x, d.z - a.z) + Math.hypot(d.x - v.x, d.z - v.z), pris = aides.some(o => o !== a && o.tache?.de === d) ? .35 : 0; L.push({ de: d, vers: v, b, u: u + Math.min(1, d.n / capa(a)) * .3 - l * .022 - pris }); }
      if (caisson?.bien === b) L.push({ de: caisson, vers: v, b, u: u + .3 }); }
    return L.filter(t => t.de !== a.evite?.m || T > a.evite.T).sort((x, y) => y.u - x.u);
  }
  const recoit = b => { let m = null, u = -1; for (const v of M.values()) { const k = v.g === 'etal' && v.bien === b ? 1 - v.n / capEtal() : v.g === 'atelier' && v.de === b ? (1 - v.e / REG.atelier[0]) * .9 : -1; if (k > .01 && k > u) { u = k; m = v; } } return m; };
  const dedans = (x, z) => { const r = B.salles.boutique; return x > r[0] && x < r[2] && z > r[1] && z < r[3]; }; // la caisse livrée se vide depuis la boutique, jamais par-dessus la clôture
  function acces(m, cote) { // un endroit où se tenir pour se servir d'un meuble
    const c = `acces${cote || ''}`; if (m[c]?.v === C.version) return m[c].p; const w = (m.w || 1) / 2, d = (m.d || 1) / 2, k = cote === 'e' ? -w * .55 : cote === 's' ? w * .55 : 0, L = [[k, d + .46], [k, -d - .46], [w + .46, 0], [-w - .46, 0]].filter(([a]) => !cote || (cote === 'e' ? a <= 0 : a >= 0)).filter(([a, b]) => m !== caisson || dedans(m.x + a, m.z + b)); let p = null;
    for (const [a, b] of L) if (C.libre(m.x + a, m.z + b, .31) && C.relie(m.x + a, m.z + b)) { p = [m.x + a, m.z + b]; break; } p ||= C.proche(m.x + k, m.z + d + .5); m[c] = { v: C.version, p }; return p; }
  function aide(a, dt) {
    a.main -= dt; a.vx = a.vz = 0; if (a.quoi === 'caissier') return;
    if (a.pause > 0) { a.pause -= dt; return; } const v = REG.aidePas[niveau('aideVit')];
    if (!a.tache) { if (a.pile.length) { const m = recoit(a.pile.at(-1)); a.tache = m ? { vers: m, b: a.pile.at(-1), phase: 1 } : { porc: true, phase: 1 }; } else { const t = taches(a)[0]; if (!t || t.u < .12) { a.pause = .4; return; } a.tache = { ...t, phase: 0 }; } a.chemin = null; a.long = 0; }
    const t = a.tache; a.long += dt; if (a.long > 25) { a.tache = null; return; }
    if (t.porc) { const [x, z] = C.proche(B.porc[0], B.porc[1] - .8); if (aller(a, x, z, v, dt) && a.main <= 0) { a.pile.pop(); a.main = .22; dire('miam', {}); if (!a.pile.length) a.tache = null; } return; }
    if (t.phase === 0) { const [x, z] = acces(t.de, t.de.g === 'atelier' ? 's' : ''); if (t.de === caisson || M.get(t.de.id)) { if (aller(a, x, z, v, dt)) { a.attente = (a.attente || 0) + dt; if (a.main <= 0) { a.prendre = true; const ok = geste(a, t.de); a.prendre = false; a.main = ok ? .13 : .1; if (ok) a.attente = 0; } if (a.pile.length >= capa(a) || a.attente > (a.pile.length ? .9 : 2.5)) { a.attente = 0; if (a.pile.length) { t.phase = 1; const m = recoit(t.b); if (m) t.vers = m; } else { a.evite = { m: t.de, T: T + 20 }; a.tache = null; } } } } else a.tache = a.pile.length ? { vers: recoit(t.b), b: t.b, phase: 1 } : null; if (a.tache && !a.tache.vers) a.tache = null; }
    else { if (!M.has(t.vers.id)) { a.tache = null; return; } const [x, z] = acces(t.vers, t.vers.g === 'atelier' ? 'e' : ''); if (aller(a, x, z, v, dt) && a.main <= 0) { if (geste(a, t.vers)) a.main = .13; else a.tache = null; if (!a.pile.length) { a.tache = null; a.pause = .15; } } }
  }

  /* ── Les clients ── */
  const etals = () => [...M.values()].filter(m => m.g === 'etal'), maxClients = () => Math.min(22, 3 + etals().length * 1.35 + niveau('deco') * .6), rythme = () => Math.max(1.9, 8.8 / (1 + etals().length * .2 + niveau('deco') * .12)) * (heure ? .45 : 1) * (1 + .22 * Math.max(0, clients.filter(c => c.etat === 'attend' && c.arrive).length - 1)); // moins de monde quand on ne suit plus
  function envies(n, qm) { const E = etals(), L = []; for (let i = 0; i < n && E.length; i++) { const P = E.map(e => (1 + e.i / 45) * (e.n > 2 ? 1.5 : e.n ? 1 : .45) * (veut(e.bien) > (e.n > 2 ? 1 : 0) ? .22 : 1)), s = P.reduce((a, b) => a + b, 0); let r = alea() * s, k = 0; while ((r -= P[k]) > 0 && k < E.length - 1) k++; const e = E.splice(k, 1)[0]; L.push({ b: e.bien, q: 1 + (alea() * qm | 0), a: 0 }); } return L; }
  function entrer(plus = {}) {
    const E = etals().length; if (!E) return; const s = tire(B.sorties), c = { id: ++nid, espece: tire(CLIENTS), x: s[0] + rnd(-.4, .4), z: s[1] + rnd(-.4, .4), t: rnd(.86, 1.12), envies: envies(1 + (alea() * Math.min(3, E * .55) | 0), E > 6 ? 3 : 2), sac: [], du: 0, etat: 'vient', patience: 1, v: rnd(1.75, 2.25), ph: rnd(0, 9), manie: alea() < .3 ? tire(['danse', 'dort', 'chante', 'tourne', 'saute']) : null, vx: 0, vz: 0, ...plus };
    if (plus.vedette) c.envies = envies(Math.min(3, E), 2).map(e => ({ ...e, q: e.q + 1 })); clients.push(c); dire('entre', c); return c;
  }
  function place(m, c) { if (c.place?.m === m && c.place.v === C.version) return c.place.p; const w = m.w / 2, d = m.d / 2, L = [[-.5, d + .5], [.5, d + .5], [0, d + .55], [w + .5, .1], [-w - .5, .1], [-.6, d + 1.05], [.6, d + 1.05], [-.5, -d - .5], [.5, -d - .5]].map(([a, b]) => [m.x + a, m.z + b]).filter(([x, z]) => C.libre(x, z, .25, true) && C.relie(x, z)); let p = null, best = 99; L.forEach((q, i) => { const n = clients.filter(o => o !== c && o.place?.m === m && o.place.p[0] === q[0] && o.place.p[1] === q[1]).length * 3 + i * .25; if (n < best) { best = n; p = q; } }); p ||= C.proche(m.x, m.z + d + .6); c.place = { m, p, v: C.version }; return p; }
  function client(c, dt) {
    c.vx = c.vz = 0; c.main = (c.main || 0) - dt; const e = c.envies[0];
    if (c.etat === 'vient') { if (aller(c, B.seuil[0] + (c.id % 3 - 1) * .3, B.seuil[1], c.v, dt, .25)) { c.etat = 'attend'; dire('dring', c); } }
    else if (c.etat === 'attend') {
      if (!e) { c.place = null; if (!c.sac.length) { partir(c, false); return; } const K = [...M.values()].filter(m => m.g === 'caisse').sort((a, b) => a.gens.length - (a.aide ? .5 : 0) - b.gens.length + (b.aide ? .5 : 0)); c.caisse = K[0]; c.caisse.gens.push(c); c.etat = 'file'; c.chemin = null; return; }
      const m = M.get('v-' + e.b), p = place(m, c); c.arrive = aller(c, p[0], p[1], c.v, dt);
      if (c.arrive) { c.regarde = m; if (m.n > 0 && c.main <= 0) { m.n--; e.a++; c.main = .28; c.sac.push(e.b); c.du += valeur(e.b); c.patience = Math.min(1, c.patience + .12); dire('achete', { c, m, b: e.b }); if (e.a >= e.q) { c.envies.shift(); c.chemin = null; } } else if (m.n <= 0) { c.patience -= dt / (REG.attente * (c.vedette ? .8 : 1)); if (c.patience < .45 && !c.rale) { c.rale = true; dire('rale', c); } if (c.patience <= 0) { c.envies.shift(); c.chemin = null; c.patience = .35; c.rate = (c.rate || 0) + 1; dire('renonce', c); } } }
    } else if (c.etat === 'file') { const m = c.caisse, r = m.gens.indexOf(c), f = m.file, p = f[Math.min(r, f.length - 1)], q = Math.max(0, r - f.length + 1), dx = f.length > 1 ? Math.sign(f.at(-1)[0] - f.at(-2)[0]) || 0 : 0; let x = p[0] + (q % 2 ? .3 : 0) * dx, z = p[1] - q * .5; if (!C.libre(x, z, .2, true)) [x, z] = p; c.arrive = aller(c, x, z, c.v, dt, .1); c.rang = r; c.regarde = m;
      if (r === 0 && c.arrive) { const present = m.aide || bord(m, J.x, J.z) < .95 || Math.hypot(J.x - m.poste[0], J.z - m.poste[1]) < .8; m.present = !!present; if (present) { m.sert += dt * (m.aide ? 1 : 1.35); if (m.sert > .35 + Math.min(1.1, c.sac.length * .13)) { m.sert = 0; m.gens.shift(); const v = Math.max(1, Math.round(c.du * (c.vedette && !c.rate ? 5 : heure ? 1.4 : 1) * (1 + (c.patience > .75 ? .15 : 0) + niveau('deco') * .02))); m.tas += v; stats.vendus += c.sac.length; dire('paie', { c, m, v }); partir(c, !c.rate); } } } }
    else if (c.etat === 'part') { c.danse = Math.max(0, (c.danse || 0) - dt); if (c.danse > 0) return; const s = c.sortie; if (aller(c, s[0], s[1], c.v * 1.1, dt, .4)) c.fini = true; }
  }
  function partir(c, ravi) { c.etat = 'part'; c.ravi = ravi; c.danse = ravi ? .7 : 0; c.sortie = tire(B.sorties); c.chemin = null; c.place = null; ravi ? stats.ravis++ : stats.boudeurs++; if (c.vedette) { dire('vedette', { c, ravi }); G.vedette = null; } dire(ravi ? 'ravi' : 'boude', c); }

  /* ── Imprévus ── */
  const IMPREVUS = {
    pointe() { if (etals().length < 3) return false; heure = { t: 26 }; dire('pointe', heure); return true; },
    livraison() { const L = etals().filter(e => e.bien !== 'tomate' || etals().length < 2); if (caisson || !L.length || Math.hypot(J.x - B.livraison[0], J.z - B.livraison[1]) < 1.5) return false; const e = L.sort((a, b) => a.n - b.n)[Math.min(L.length - 1, alea() * 2 | 0)]; caisson = { id: 'caisson', x: B.livraison[0], z: B.livraison[1], w: 1, d: .9, bien: e.bien, n: 14 + 2 * niveau('bras'), g: 'caisson' }; refaire(); degager(J); aides.forEach(degager); dire('caisson', caisson); return true; },
    souris() { const L = etals().filter(e => e.n > 1); if (souris || !L.length) return false; const m = tire(L), [x, z] = C.proche(B.trou[0], B.trou[1]); souris = { x, z, vx: 0, vz: 0, m, etat: 'vient', t: 0, butin: null, espece: 'souris', id: ++nid }; dire('souris', souris); return true; },
    vedette() { if (etals().length < 4 || G.vedette) return false; G.vedette = entrer({ vedette: true, t: 1.18, manie: null, v: 1.7 }); dire('celebre', G.vedette); return true; },
    pluie() { const n = 26, v = Math.max(1, Math.round(moyenne() * .22)); for (let i = 0; i < n; i++) { let x, z, k = 0; do { const s = B.salles[tire(ouvertes().slice(0, 3))]; x = rnd(s[0] + .5, s[2] - .5); z = rnd(s[1] + .5, s[3] - .5); } while (!C.libre(x, z, .3) && ++k < 20); sols.push({ x, z, v, t: -rnd(0, 1.6), id: ++nid }); } dire('pluie'); return true; },
  };
  const moyenne = () => { const E = etals(); return E.reduce((s, e) => s + valeur(e.bien), 0) / Math.max(1, E.length); };
  function imprevu(nom) { const L = nom ? [nom] : Object.keys(IMPREVUS).filter(k => k !== dernier).sort(() => alea() - .5); for (const k of L) if (IMPREVUS[k]()) { dernier = k; return k; } return null; }
  function vivreSouris(dt) { const s = souris; s.t += dt; s.vx = s.vz = 0; const pris = Math.hypot(J.x - s.x, J.z - s.z) < .85;
    if (pris && s.etat !== 'prise') { s.etat = 'prise'; s.t = 0; const v = Math.max(5, Math.round(moyenne() * 5)); for (let i = 0; i < 10; i++) { const a = i * .63, r = rnd(.5, 1.1); let x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r; if (!C.libre(x, z, .2)) { x = s.x; z = s.z; } sols.push({ x, z, v: Math.ceil(v / 10), t: -.1, id: ++nid }); } dire('attrape', s); }
    if (s.etat === 'prise') { if (s.t > 1.2) { const p = C.proche(...B.trou); if (aller(s, p[0], p[1], 3.4, dt)) { souris = null; dire('trou'); } } }
    else if (s.etat === 'vient') { const [x, z] = acces(s.m); if (aller(s, x, z, 2.0, dt)) { s.etat = 'grignote'; s.t = 0; } } else if (s.etat === 'grignote') { if (s.t > 1.5) { if (s.m.n > 0) { s.m.n--; s.butin = s.m.bien; dire('chipe', s); } s.etat = 'fuit'; s.chemin = null; } } else { const p = C.proche(...B.trou); if (aller(s, p[0], p[1], 2.3, dt)) { souris = null; dire('trou'); } } }

  /* ── Le temps ── */
  function avance(dt, mx = 0, mz = 0) {
    T += dt; stats.temps += dt; joueur(dt, mx, mz); const kp = REG.pousse[niveau('engrais')];
    for (const m of M.values()) { if (m.ne < 1) m.ne = Math.min(1, m.ne + dt * 1.6);
      if (m.g === 'source') { if (m.n < m.max) { m.t += dt / kp; if (m.t >= m.dt) { m.t = 0; m.n++; dire('mur', m); } } else m.t = 0; }
      if (m.g === 'atelier') { if (!m.actif && m.e > 0 && m.n < REG.atelier[1]) { m.actif = true; m.e--; m.fait = 0; dire('enfourne', m); } if (m.actif) { m.fait += dt / (m.dt0 || B.postes[m.i].t); if (m.fait >= 1) { m.actif = false; m.n++; dire('pret', m); } } }
      if (m.g === 'caisse' && !m.gens.length) m.sert = 0; }
    for (const a of aides) aide(a, dt); arrive -= dt; if (arrive <= 0) { arrive = rythme() * rnd(.7, 1.3) * (1 + .5 * clients.filter(c => c.etat === 'attend' && c.patience < .6).length); if (clients.length < maxClients() * (heure ? 1.35 : 1)) entrer(heure ? { fete: true } : {}); }
    for (let i = clients.length; i--;) { const c = clients[i]; client(c, dt); if (c.fini) { clients.splice(i, 1); dire('sorti', c); } }
    // on se pousse un peu pour ne pas se marcher dessus
    for (let i = 0; i < clients.length; i++) for (let j = i + 1; j < clients.length; j++) { const a = clients[i], b = clients[j], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l < .5 && l > .001 && a.chemin?.length && b.chemin?.length) { const f = (.5 - l) * dt * 2.5 / l; C.glisser(a, -dx * f, -dz * f, .2, true); C.glisser(b, dx * f, dz * f, .2, true); } }
    for (const s of sols) s.t += dt; if (souris) vivreSouris(dt); if (heure && (heure.t -= dt) <= 0) { heure = null; dire('calme'); }
    prochain -= dt; if (prochain <= 0) prochain = imprevu() ? rnd(REG.evenement[1], REG.evenement[2]) : 12;
  }

  /* ── Le robot : il joue comme un enfant (adresse 0) ou comme un habitué (1) ── */
  const bot = { t: null, pause: 0 };
  function conseil() { // le prochain bon geste, d'où qu'on parte : sert aussi à la flèche d'aide
    const caisses = [...M.values()].filter(m => m.g === 'caisse'); const z = Z.filter(p => p.prix - (paye[p.id] || 0) <= bourse).sort((a, b) => a.prix - b.prix)[0]; if (z) return { x: z.x, z: z.z, quoi: 'achat', p: z };
    for (const m of caisses) if (m.tas > 0 && (m.tas > 12 || !J.pile.length)) return { x: m.plateau[0], z: m.plateau[1], quoi: 'tas' };
    for (const m of caisses) if (!m.aide && m.gens.length > (J.pile.length ? 1 : 0) && m.gens[0].arrive) return { x: m.poste[0], z: m.poste[1], quoi: 'caisse' };
    if (J.pile.length) { const b = J.pile.at(-1), m = recoit(b) || J.pile.map(recoit).find(Boolean); if (bot.cueille && J.pile.length < Math.min(capa(J), (m?.g === 'etal' ? capEtal() - m.n : REG.atelier[0] - (m?.e || 0)) + 1) && M.get(bot.cueille.id)?.n > 0 && recoit(bot.cueille.bien)) { const [x, z] = acces(bot.cueille, bot.cueille.g === 'atelier' ? 's' : ''); return { x, z, quoi: 'cueillir', m: bot.cueille }; } bot.cueille = null; if (m) { const [x, z] = acces(m, m.g === 'atelier' ? 'e' : ''); return { x, z, quoi: 'poser', m }; } const [x, zz] = C.proche(B.porc[0], B.porc[1] - .8); return { x, z: zz, quoi: 'porc' }; }
    const t = taches(J)[0]; if (t) { bot.cueille = t.de; const [x, z] = acces(t.de, t.de.g === 'atelier' ? 's' : ''); return { x, z, quoi: 'cueillir', m: t.de }; } return null;
  }
  function robot(adresse, dt) { bot.pause -= dt; if (bot.pause > 0) return [0, 0]; const c = bot.c; bot.age = (bot.age || 0) + dt;
    if (!c || bot.age > 4 || Math.hypot(c.x - J.x, c.z - J.z) < .15 && bot.age > .35 && !(c.quoi === 'achat' && Z.includes(c.p) && bourse > 0 && bot.age < 2.5) && !(c.quoi === 'caisse' && [...M.values()].some(m => m.g === 'caisse' && !m.aide && m.gens.length && m.gens[0].arrive))) { bot.c = conseil(); bot.ch = null; bot.age = 0; bot.pause = (1 - adresse) * rnd(.2, 1.3); return [0, 0]; }
    if (!bot.ch || bot.v !== C.version) { bot.ch = C.trouver(J.x, J.z, c.x, c.z); bot.v = C.version; } while (bot.ch.length && Math.hypot(bot.ch[0][0] - J.x, bot.ch[0][1] - J.z) < .13) bot.ch.shift(); if (!bot.ch.length) return [0, 0]; const [x, z] = bot.ch[0], l = Math.hypot(x - J.x, z - J.z), f = Math.min(1, l * 3 + .15) * (.75 + .25 * adresse); return [(x - J.x) / l * f, (z - J.z) / l * f]; }

  return Object.defineProperties(G, Object.getOwnPropertyDescriptors({ avance, robot, conseil, imprevu, valeur, capa, capEtal, niveau, C, zones: () => Z, demiZone, etals, acheter, acces,
    get bourse() { return bourse; }, set bourse(v) { bourse = v; }, get etoiles() { return etoiles; }, get heure() { return heure; }, get souris() { return souris; }, get caisson() { return caisson; }, get T() { return T; }, get immobile() { return immobile; }, ouvertes,
    total: postes.length - LIBRES, get agrandis() { return faits.size - LIBRES + etoiles; },
    // ce qui est gardé : ce qu'on a construit, la bourse et ce qui restait sur les caisses. Rien ne se perd, rien ne se gâte en notre absence.
    sauver: () => ({ faits: [...faits], paye, etoiles, stats, bourse: bourse + [...M.values()].reduce((s, m) => s + (m.tas || 0), 0) + sols.reduce((s, m) => s + m.v, 0) }) }));
}
export const arrondi = v => { v = Math.max(5, v); const p = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return Math.round(v / p) * p; };
