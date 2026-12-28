// « Pfiou » : les quatre gardiens géants, ce qu'ils envoient, et les héros des missions (poussin, nid, étoile filante). Personne n'est méchant : l'un surveille, l'autre ronfle.
import { THREE, PI, C, V, M, COTE, Tas, matiere, seul, borne, mou, mel, boule, tore, tour, fil, cone, plaque } from './formes.js';
import { LARG } from './regles.js';
import { etoile } from './decor.js';
import { creerBete } from './betes.js';
const { sin, cos, abs, max, min } = Math, NOIR = '#2a1a3e';
const yeux = (T, x, y, z, r) => { for (const s of [-1, 1]) { T.met(boule(14), M.email, NOIR, s * x, y, z, { s: [r * .85, r * 1.1, r * .6], ry: s * .3 }); T.met(boule(8), M.lueur, '#ffffff', s * x + r * .25, y + r * .42, z + r * .52, { s: r * .32 }); } };

/* ── Le poussin perdu, son nid, l'étoile filante ── */
export function poussin(T) {
  T.met(boule(24), M.nuage, '#ffd84a', 0, .27, 0, { s: [.27, .25, .27] }); T.met(boule(24), M.nuage, '#ffe268', 0, .56, .04, { s: .215 }); yeux(T, .085, .59, .225, .042); T.met(cone(.05, .1, 10), M.email, '#ff8f2e', 0, .53, .24, { rx: PI / 2, s: [1.1, 1, .7] }); for (const s of [-1, 1]) { T.met(boule(10), M.peint, '#ff9a8a', s * .15, .52, .185, { s: [.04, .028, .02], ry: s * .6 }); T.met(boule(12), M.nuage, '#ffc93a', s * .25, .29, -.01, { s: [.07, .13, .15], rz: s * .35 }); T.met(boule(10), M.email, '#ff8f2e', s * .1, .025, .07, { s: [.07, .03, .1] }); }
  for (const [a, h] of [[-.5, .1], [0, .15], [.5, .1]]) T.met(boule(8), M.nuage, '#ffe98a', a * .1, .78 + h * .2, .02, { s: [.022, h * .6, .022], rz: -a }); T.met(boule(10), M.nuage, '#ffc93a', 0, .31, -.27, { s: [.08, .07, .1], rx: .5 });
}
export function nid(T) { T.met(tour('nidP', [[.001, .02], [.4, .03], [.56, .2], [.5, .3], [.34, .17], [.001, .12]], 28), M.bois, '#b07a4a', 0, 0, 0); for (let k = 0; k < 26; k++) { const a = k * 2.4, r = .47 + (k % 3) * .035; T.met(fil([[cos(a) * r, .1 + (k % 5) * .045, sin(a) * r], [cos(a + .35) * (r + .03), .14 + (k % 4) * .05, sin(a + .35) * (r + .03)], [cos(a + .75) * r, .12 + (k % 3) * .06, sin(a + .75) * r]], .018, 6, 5), M.bois, k % 2 ? '#d8a468' : '#9a6540', 0, 0, 0); } for (let k = 0; k < 5; k++) T.met(boule(10), M.nuage, ['#fff4e0', '#ffd8e4', '#d8ecff'][k % 3], cos(k * 1.3) * .2, .19, sin(k * 1.3) * .2, { s: [.13, .05, .13] }); }
export function etoileAmie(T) { etoile(T, 0, .55, 0, .44, '#ffe27a'); yeux(T, .1, .58, .13, .045); T.met(fil([[-.05, .49, .155], [0, .46, .16], [.05, .49, .155]], .013, 10, 6), M.peint, NOIR, 0, 0, 0); for (const s of [-1, 1]) T.met(boule(10), M.peint, '#ff9a8a', s * .17, .52, .12, { s: [.04, .028, .015] }); }
export function creerPoussin() {
  const G = new THREE.Group(), g = new THREE.Group(), T = new Tas(), mat = matiere(); poussin(T); g.add(seul(T, mat)); G.add(g); let saut = 0; g.rotation.y = .35;
  return { g: G, feu: V(0, .4, .2), force: 0, vif: 0, tick(dt, t) { const v = this.vif ? 11 : 4, u = abs(sin(t * v)); saut += ((this.vif ? .17 : .035) - saut) * mou(dt, 8); g.position.y = u * saut; g.scale.set(1.12 - u * .06, 1.06 + u * .08, 1.12 - u * .06); g.rotation.z = sin(t * v) * .06; }, destroy() { mat.dispose(); } };
}
export function creerNid() {
  const G = new THREE.Group(), T = new Tas(), mat = matiere(); nid(T); G.add(seul(T, mat)); const p = creerPoussin(); p.g.visible = false; p.g.position.y = .14; G.add(p.g); let on = 0, f = 0;
  return { g: G, feu: V(0, .7, .2), allumer() { on = 1; p.g.visible = true; p.vif = 1; }, tick(dt, t) { f += (on - f) * mou(dt, 4); if (on) p.tick(dt, t); }, get force() { return .25 + f * .75; }, destroy() { mat.dispose(); p.destroy(); } };
}
export function creerEtoile() {
  const G = new THREE.Group(), g = new THREE.Group(), T = new Tas(), mat = matiere(); etoileAmie(T); g.add(seul(T, mat, false)); G.add(g);
  return { g: G, feu: V(0, .9, .2), force: 1.1, tick(dt, t) { g.position.y = .32 + sin(t * 3.1) * .08; g.rotation.y = sin(t * 1.9) * .55; g.rotation.z = sin(t * 2.6) * .16; }, destroy() { mat.dispose(); } };
}

/* ── La baleine des nuages ── */
export function baleine(T, Q) {
  const haut = '#7f8ff0', bas = '#fff2f8'; T.met(boule(44), M.nuage, haut, 0, 1.15, 0, { s: [1.75, 1.12, 1.25], fn: (q, x, y, z) => { if (y < -.12 + .12 * x * x) { q.set(bas); if (z > 0 && abs(sin(x * 17)) > .9) q.multiplyScalar(.86); } if (y > .35 && sin(x * 9 + 1) * sin(z * 8 + y * 5) > .78) q.set('#b4c0ff'); const j = Math.hypot(abs(x) - .56, (y - .0) * 1.2); if (z > .3 && j < .15) q.lerp(C('#ff8fb4'), .7 * (1 - j / .15)); } });
  for (const s of [-1, 1]) { T.met(boule(16), M.email, NOIR, s * .78, 1.36, 1.06, { s: [.1, .13, .06], ry: s * .5 }); T.met(boule(8), M.lueur, '#ffffff', s * .78 + .03, 1.42, 1.11, { s: .04 }); T.met(boule(20), M.nuage, haut, s * 1.72, .72, .35, { s: [.62, .13, .34], rz: s * -.5, ry: s * -.3 }); }
  T.met(fil([[-.52, 1.02, 1.17], [-.25, .92, 1.25], [0, .89, 1.27], [.25, .92, 1.25], [.52, 1.02, 1.17]], .03, 20, 7), M.peint, '#4a3a8a', 0, 0, 0); for (const s of [-1, 1]) Q.met(boule(20), M.nuage, haut, s * .48, .55, 0, { s: [.55, .12, .32], rz: s * .5, ry: s * .3 }); Q.met(boule(18), M.nuage, haut, 0, .12, .12, { s: [.26, .5, .26] });
}
/* ── Le gardien lui-même : il attend derrière la clairière, plus grand que les arbres ── */
export function creerGardien(k, leger) {
  const G = new THREE.Group(), mat = matiere(); let b = null, corps, queue, t0 = 0, vu = 0, enfle = 0, but = 0, coup = 0, pres = 0, joie = 0;
  if (k === 'baleine') { const T = new Tas(), Q = new Tas(); baleine(T, Q); corps = new THREE.Group(); corps.add(seul(T, mat)); queue = new THREE.Group(); queue.position.set(.75, 1.7, -1.1); queue.add(seul(Q, mat)); corps.add(queue); G.add(corps); }
  else { b = creerBete(k, leger); if (leger) b.couches(4); const e = { hibou: 5.4, ours: 5.2, mammouth: 5.4 }[k]; corps = new THREE.Group(); corps.scale.setScalar(e); corps.add(b.g); G.add(corps); b.geste = k === 'mammouth' ? 'repos' : 'dort'; }
  return { g: G, k, feu: V(0, 2, 1.4),
    // r : le temps du rythme ; danger : au prochain pas ; tire : il aspire au prochain pas
    annonce(danger, tire) { pres = danger ? 1 : 0; but = k === 'ours' ? (tire ? .5 : danger ? 1 : 0) : danger ? .35 : 0; }, agit() { coup = 1; vu = 1.1; }, content() { joie = 1; }, regarde: 0,
    tick(dt, t) {
      t0 += dt; vu = max(0, vu - dt); coup = max(0, coup - dt * 1.6); enfle += (but - enfle) * mou(dt, 5); const s = 1 + enfle * .1 - coup * (k === 'ours' ? .08 : 0);
      if (b) { b.geste = joie ? 'joie' : k === 'hibou' ? (vu > 0 ? 'joie' : pres ? 'repos' : 'dort') : k === 'ours' ? 'dort' : coup > .1 ? 'frappe' : 'repos'; b.regard = [borne(this.regarde, -.7, .7), .25]; if (k === 'hibou' && pres && !vu && !joie) b.S.clin = .06 + abs(sin(t * 3)) * .1; b.pose(dt, t); G.scale.set(s, s, s); G.position.y = k === 'hibou' && pres ? sin(t * 9) * .02 : 0; }
      else { corps.position.y = .55 + sin(t * 1.1) * .16 + coup * .4 + joie * abs(sin(t * 4)) * .3; corps.rotation.z = sin(t * .8) * .04; corps.rotation.x = -coup * .16; queue.rotation.x = sin(t * 1.6) * .22 - coup * .7; G.scale.setScalar(1.45); }
    }, destroy() { mat.dispose(); b?.destroy(); } };
}
/* ── Boules de neige et vagues de nuage : chacune suit sa ligne ── */
export function creerEnvois(S, xz) {
  const mat = matiere(), B = new Map(), O = new Map(); let gB = null; const bouleNeige = () => { if (!gB) { const T = new Tas(); T.met(boule(26), M.neige, '#f4f8ff', 0, 0, 0, { s: .52 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, u = i / 4.5 - 1, r = Math.sqrt(1 - u * u); T.met(boule(9), M.neige, i % 2 ? '#c4d6ff' : '#ffffff', cos(a) * r * .45, u * .45, sin(a) * r * .45, { s: .16 }); } gB = seul(T, mat).geometry; } const m = new THREE.Mesh(gB, mat); m.castShadow = m.receiveShadow = true; return m; };
  const vague = trou => { const T = new Tas(); for (let x = 0; x < LARG; x++) { if (x === trou || x === trou + 1) continue; const X = (x - (LARG - 1) / 2) * COTE; for (let j = 0; j < 5; j++) { const u = (j / 4 - .5) * COTE * .92, h = .3 + .12 * sin(j * 2.1 + x); T.met(boule(12), M.nuage, j % 2 ? '#ffffff' : '#ffd6ee', X + u, h, .1, { s: [.24, h * .95, .3] }); T.met(boule(9), M.nuage, '#ffffff', X + u, h * 1.75, .22, { s: [.15, .13, .16] }); } T.met(boule(12), M.nuage, '#c8b4ff', X, .16, -.16, { s: [COTE * .5, .24, .34] }); } return seul(T, mat); };
  const oter = (L, i, o) => { S.remove(o.m); if (o.vague) o.m.geometry.dispose(); L.delete(i); };
  return { // les listes viennent des règles ; ce qui n'y est plus s'efface
    suivre(boules, vagues, H, fin) { for (const b of boules) { const [x, z] = xz(b.z * LARG + b.x); let o = B.get(b.id); if (!o) { o = { m: bouleNeige(), x, z: z - COTE * 1.5, v: 0 }; S.add(o.m); B.set(b.id, o); } o.bx = x; o.bz = z; } for (const [i, o] of B) if (!boules.some(b => b.id === i) && !o.fin) { o.fin = .3; o.bz += COTE * .9; fin?.(o); }
      for (const v of vagues) { const z = xz(v.z * LARG)[1]; let o = O.get(v.id); if (!o) { o = { m: vague(v.trou), z: z - COTE, v: 0, vague: 1 }; S.add(o.m); O.set(v.id, o); } o.bz = z; } for (const [i, o] of O) if (!vagues.some(v => v.id === i) && !o.fin) { o.fin = .4; o.bz += COTE * .7; } },
    tick(dt, t) { for (const [i, o] of B) { const d = (o.bz - o.z) * mou(dt, 9); o.z += d; o.v += ((o.fin ? 0 : 1) - o.v) * mou(dt, 10); o.m.position.set(o.bx, .5 * o.v, o.z); o.m.rotation.x += d / .5; o.m.scale.setScalar(max(.01, o.v)); if (o.fin && (o.fin -= dt) <= 0) oter(B, i, o); } for (const [i, o] of O) { o.z += (o.bz - o.z) * mou(dt, 8); o.v += ((o.fin ? 0 : 1) - o.v) * mou(dt, 8); o.m.position.set(0, sin(t * 3) * .04, o.z); o.m.scale.set(1, max(.01, o.v * (1 + .08 * sin(t * 5))), 1); if (o.fin && (o.fin -= dt) <= 0) oter(O, i, o); } },
    vider() { for (const [i, o] of [...B]) oter(B, i, o); for (const [i, o] of [...O]) oter(O, i, o); }, destroy() { this.vider(); gB?.dispose(); mat.dispose(); },
  };
}
