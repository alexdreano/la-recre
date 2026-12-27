// Joueurs : corps souples (membres et buste recalculés à chaque image), visage sculpté, tirage au hasard.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), gs = (v, s) => Math.exp(-v * v / (s * s)), pick = a => a[Math.random() * a.length | 0], lisse = t => t * t * (3 - 2 * t);
const tissu = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .82, sheen: .5, sheenRoughness: .5, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), .5) });
const peau = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .52, sheen: .35, sheenRoughness: .45, sheenColor: new THREE.Color(0xff9a7a) });
const std = (color, roughness = .6, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });

// surface fermée : nu points autour, nv anneaux ; f(u, v) renvoie [x, y, z]
function grille(nu, nv) { const ix = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * nu + i, b = j * nu + (i + 1) % nu, c = a + nu, d = b + nu; ix.push(a, b, c, b, d, c); } return ix; }
function surf(nu, nv, f, inv = false) { const p = []; for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) p.push(...f(i / nu * 2 * PI, j / nv)); const ix = grille(nu, nv); if (inv) ix.reverse(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
// adoucit une liste [[t, a, b…]] : trois points intermédiaires entre deux repères
function adoucir(L, k = 3) { const o = []; for (let i = 0; i < L.length - 1; i++) { const a = L[Math.max(0, i - 1)], b = L[i], c = L[i + 1], d = L[Math.min(L.length - 1, i + 2)]; for (let j = 0; j < k; j++) { const t = j / k; o.push(b.map((_, n) => n ? .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t) : b[0] + (c[0] - b[0]) * t)); } } o.push(L.at(-1)); return o; }

/* Gaine souple le long d'un membre plié : profil = [[position 0..1, rayon], …] */
const P0 = V(), P1 = V(), TT = V(), NN = V(), CC = V(), d1 = V(), d2 = V();
class Gaine {
  constructor(parent, mat, profil, seg = 14, k = 3) { this.L = adoucir(profil, k); this.seg = seg; const n = this.L.length, g = this.geo = new THREE.BufferGeometry(); this.p = new Float32Array(n * seg * 3); this.n = new Float32Array(n * seg * 3); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.n, 3)); g.setIndex(grille(seg, n - 1)); const m = this.mesh = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; parent.add(m); }
  maj(A, K, E, S) {
    d1.copy(K).sub(A); d2.copy(E).sub(K); const l1 = d1.length(), l2 = d2.length(), l = l1 + l2, c = Math.min(.085, l1 * .6, l2 * .6), { L, seg, p, n } = this; d1.divideScalar(l1 || 1); d2.divideScalar(l2 || 1); P0.copy(K).addScaledVector(d1, -c); P1.copy(K).addScaledVector(d2, c); let q = 0;
    for (let j = 0; j < L.length; j++) {
      const s = L[j][0] * l, r = L[j][1]; if (s <= l1 - c) { CC.copy(A).addScaledVector(d1, s); TT.copy(d1); } else if (s >= l1 + c) { CC.copy(K).addScaledVector(d2, s - l1); TT.copy(d2); } else { const u = (s - l1 + c) / (2 * c); CC.copy(P0).multiplyScalar((1 - u) * (1 - u)).addScaledVector(K, 2 * u * (1 - u)).addScaledVector(P1, u * u); TT.copy(d1).lerp(d2, u).normalize(); }
      NN.crossVectors(TT, S).normalize(); const a = L[Math.max(0, j - 1)], b = L[Math.min(L.length - 1, j + 1)], pe = clamp((b[1] - a[1]) / (((b[0] - a[0]) * l) || .001), -4, 4), k = 1 / Math.hypot(1, pe);
      for (let i = 0; i < seg; i++, q += 3) { const w = i / seg * 2 * PI, co = Math.cos(w), si = -Math.sin(w), x = NN.x * co + S.x * si, y = NN.y * co + S.y * si, z = NN.z * co + S.z * si; p[q] = CC.x + x * r; p[q + 1] = CC.y + y * r; p[q + 2] = CC.z + z * r; n[q] = (x - TT.x * pe) * k; n[q + 1] = (y - TT.y * pe) * k; n[q + 2] = (z - TT.z * pe) * k; }
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}
/* Buste : anneaux ovales [hauteur, avant, arrière, demi-largeur], qui suivent la torsion entre bassin et épaules */
const QQ = new THREE.Quaternion(), RR = V();
class Buste {
  constructor(parent, mat, L, seg = 28) { this.L = adoucir(L); this.seg = seg; const n = this.L.length; this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * seg * 3), 3)); this.geo.setIndex(grille(seg, n - 1).reverse()); const m = this.mesh = new THREE.Mesh(this.geo, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; parent.add(m); }
  maj(O, qa, qb) { const { L, seg } = this, p = this.geo.attributes.position; let q = 0; for (const [h, a, b, w] of L) { QQ.slerpQuaternions(qa, qb, lisse(clamp((h + .04) / .32, 0, 1))); for (let i = 0; i < seg; i++) { const t = i / seg * 2 * PI, c = Math.cos(t), s = Math.sin(t); RR.set(c * (c < 0 ? a : b), h, Math.sign(s) * Math.abs(s) ** .86 * w).applyQuaternion(QQ); p.setXYZ(q++, O.x + RR.x, O.y + RR.y, O.z + RR.z); } } p.needsUpdate = true; this.geo.computeVertexNormals(); }
}

/* ── Tête ── direction (x, y, z) → point du visage, regard vers +Z */
function visage(x, y, z, f) {
  let X = x * .1, Y = y * .132, Z = z * .11; if (z < 0) Z *= 1.1;
  if (y < .2) { const k = Math.min(1, (.2 - y) / 1.2); X *= 1 - (f ? .46 : .34) * k ** 1.5; Z *= 1 - (z > 0 ? .1 : .34) * k * k; }
  if (z > 0) { X += Math.sign(x) * .006 * gs(y + .28, .28) * gs(Math.abs(x) - .6, .3); Z += .006 * gs(y + .28, .24) * gs(Math.abs(x) - .45, .22) - .009 * gs(Math.abs(x) - .37, .2) * gs(y - .06, .17) + (f ? .019 : .023) * gs(x, f ? .1 : .115) * gs(y + .2, .115) + .009 * gs(x, .1) * gs(y + .02, .17) + .006 * gs(x, .3) * gs(y + .54, .1) + .008 * gs(x, .3) * gs(y + .86, .16); }
  return [X, Y, Z];
}
function chevelure(c, f) { // calotte de cheveux : la limite suit le front, les tempes et la nuque
  return surf(72, 30, (t, v) => {
    const front = Math.cos(t), bord = .98 + .62 * lisse(clamp((.72 - front) / .5, 0, 1)) + (c === 'court' && !f ? .42 : .68) * lisse(clamp((-front + .05) / .9, 0, 1)), ph = v * bord, x = Math.sin(ph) * Math.sin(t), y = Math.cos(ph), z = Math.sin(ph) * front, b = visage(x, y, z, f), bas = lisse(clamp((1 - v) * 7, 0, 1)); let e;
    if (c === 'boucles') e = .034 + .012 * (Math.sin(x * 23 + 1) * Math.sin(y * 21) * Math.sin(z * 22 + 2)) + .007 * Math.sin(x * 41) * Math.sin(z * 43 + y * 30); else if (c === 'court') e = .013 + .034 * gs(z - .62, .5) * clamp(y, 0, 1) ** .8 + .012 * clamp(y, 0, 1) + .0034 * Math.sin(x * 46 + z * 9); else e = .013 + .008 * clamp(y, 0, 1) + .0017 * Math.sin(Math.atan2(x, y + .15) * 34);
    e = e * bas - .004 * (1 - bas); const l = Math.hypot(x, y, z) || 1; return [b[0] + x / l * e, b[1] + y / l * e, b[2] + z / l * e];
  }, true);
}
function chaussure(k, h0, plus) { // section ovale le long du pied
  return surf(24, 26, (t, v) => { const z = -.085 + .262 * v, bout = Math.sin(Math.min(1, v * 7) * PI / 2) * Math.sqrt(Math.max(0, 1 - ((v - .72) / .285) ** 2 * (v > .72 ? 1 : 0))), w = (.036 + .016 * gs(v - .72, .26) - .005 * gs(v - .42, .14)) * bout + plus * bout, h = h0 ? h0 : (.092 - .05 * lisse(clamp((v - .28) / .5, 0, 1))) * (.35 + .65 * bout), s = Math.sin(t); return [Math.cos(t) * w, (h0 ? 0 : .016) + (Math.sign(s) * Math.abs(s) ** .7 * .5 + .5) * h * (bout > .02 ? 1 : .5), z]; }, true);
}

/* ── Tirage au hasard ── */
const PEAUX = [0xf3c6a5, 0xe5ab82, 0xcf9166, 0xa9683f, 0x74432a], CHEVEUX = [0x2a1a14, 0x4a2c1c, 0x7d4a28, 0xb67a3e, 0xd9ae66, 0x9c4326], TENUES = [
  [{ haut: 0xffffff, bas: 0x24306e, accent: 0x18b8b0 }, { haut: 0x17a7a5, bas: 0xfffaf2, accent: 0xffffff }, { haut: 0xf4f0ff, bas: 0x4636a8, accent: 0xff7f6b }],
  [{ haut: 0xff6a55, bas: 0x2a2350, accent: 0xffd9c9 }, { haut: 0xffa928, bas: 0x3b2a5c, accent: 0xfff4dc }, { haut: 0xf0558c, bas: 0xfff3ee, accent: 0xffffff }]];
export function tirage(camp) { const femme = Math.random() < .5, i = Math.random() * PEAUX.length | 0; return { femme, peau: PEAUX[i], cheveux: i > 2 ? pick(CHEVEUX.slice(0, 2)) : pick(CHEVEUX), coupe: femme ? pick(['queue', 'queue', 'chignon']) : pick(['court', 'court', 'boucles']), tete: pick([null, 'bandeau', 'visiere']), yeux: pick(i > 2 ? [0x4a2a18] : [0x4a2a18, 0x3f7fae, 0x4c8a5e]), ...pick(TENUES[camp]) }; }

export class Joueur { // repère : le joueur regarde vers -X, +Z est à sa gauche ou à sa droite selon le camp
  constructor(o) {
    const f = this.f = o.femme, g = this.g = new THREE.Group(), m = this.m = {}, k = f ? .9 : 1.04, sk = peau(o.peau), haut = tissu(o.haut), bas = tissu(o.bas), acc = tissu(o.accent), blanc = tissu(0xffffff), ch = std(o.cheveux, .48), semelle = std(0xffffff, .5), pied = std(o.haut === 0xffffff ? 0xf7f4ff : 0xffffff, .55);
    this.ep = f ? .152 : .182; const add = (ge, ma, p = g) => { const e = new THREE.Mesh(ge, ma); e.castShadow = e.receiveShadow = true; p.add(e); return e; }, G = (ma, pr, seg) => new Gaine(g, ma, pr, seg);
    this.short = new Buste(g, bas, f ? [[-.19, .03, .03, .04], [-.17, .075, .085, .1], [-.11, .1, .125, .155], [-.04, .106, .122, .166], [.03, .1, .105, .15], [.09, .092, .092, .13]] : [[-.19, .03, .03, .04], [-.17, .08, .085, .11], [-.11, .108, .118, .156], [-.03, .112, .115, .162], [.05, .108, .105, .156]]);
    this.haut = new Buste(g, haut, f ? [[-.025, .09, .1, .14], [-.03, .112, .124, .167], [.04, .104, .108, .153], [.12, .096, .09, .131], [.19, .11, .09, .138], [.26, .137, .098, .152], [.33, .117, .102, .162], [.385, .09, .094, .16], [.42, .07, .078, .118], [.455, .053, .06, .066]] : [[-.055, .09, .1, .14], [-.06, .118, .122, .17], [.04, .114, .11, .163], [.14, .115, .106, .163], [.24, .13, .114, .18], [.32, .127, .12, .194], [.388, .1, .11, .192], [.428, .078, .09, .142], [.465, .059, .066, .075]]);
    const y = f ? .447 : .457, r = f ? .056 : .062; this.col = new Buste(g, acc, [[y, r * .8, r * .8, r * .9], [y, r, r * 1.1, r * 1.17], [y + .022, r * .93, r * 1.02, r * 1.04], [y + .024, r * .7, r * .7, r * .8]], 24);
    this.cou = G(sk, f ? [[-.4, .05], [.2, .041], [.6, .039], [1.2, .044]] : [[-.4, .06], [.2, .052], [.6, .05], [1.2, .052]]); this.mb = {};
    for (const c of ['F', 'B']) {
      const l = f ? .3 : .42, j = f ? .098 : .112;
      this.mb['J' + c] = [G(sk, [[.1, .078 * k], [.3, .073 * k], [.47, .053 * k], [.53, .05 * k], [.66, .06 * k], [.8, .044 * k], [.93, .034 * k], [1.03, .034 * k]], 16), G(bas, [[-.12, .02], [-.1, .07], [-.02, j * .97], [.12, j], [l * .8, j * .97], [l, j * .96], [l + .002, j * .84]], 18), G(acc, [[l - .035, j * .9], [l - .035, j * .985], [l - .006, j * .98], [l - .006, j * .88]], 18), G(blanc, [[.8, .03], [.8, .049 * k], [.83, .05 * k], [.9, .043 * k], [1.02, .041 * k]])];
      this.mb['B' + c] = [G(sk, [[.1, .046 * k], [.28, .044 * k], [.47, .036 * k], [.6, .04 * k], [.8, .031 * k], [.95, .024 * k], [1.03, .023 * k]]), G(haut, [[-.12, .004], [-.11, .022 * k], [-.05, .043 * k], [.05, .055 * k], [.18, .062 * k], [f ? .3 : .37, .069 * k], [f ? .302 : .372, .056 * k]], 16), G(acc, f ? [[.27, .06], [.27, .0645], [.296, .0645], [.296, .055]] : [[.335, .066], [.335, .0735], [.366, .0735], [.366, .06]], 16)];
      const p = m['ft' + c] = new THREE.Group(); g.add(p); add(chaussure(0, 0, .002), pied, p); add(chaussure(0, .026, .0075), semelle, p); const lg = add(chaussure(0, .012, .0088), acc, p); lg.position.y = .011; for (let i = 0; i < 3; i++) { const la = add(new THREE.CapsuleGeometry(.0042, .036, 3, 6), acc, p); la.rotation.z = PI / 2; la.position.set(0, .099 - i * .0105, .02 + i * .02); }
      const h = m['ha' + c] = new THREE.Group(); g.add(h); const paume = add(new THREE.SphereGeometry(.036, 16, 12), sk, h); if (c === 'B') { paume.scale.set(.85, 1.05, .8); paume.position.set(.012, .02, 0); for (let i = 0; i < 4; i++) { const d = add(new THREE.TorusGeometry(.0225, .0098, 8, 14, 4.4), sk, h); d.rotation.set(PI / 2, 0, 1.2); d.position.set(0, -.004 + i * .0175, 0); } const po = add(new THREE.CapsuleGeometry(.0105, .03, 4, 8), sk, h); po.position.set(-.012, .052, .022); po.rotation.set(.5, 0, .7); } else { paume.scale.set(.55, 1.12, .95); paume.position.y = .014; for (let i = 0; i < 4; i++) { const d = add(new THREE.CapsuleGeometry(.0092, .036 + (i === 1 || i === 2 ? .008 : 0), 4, 8), sk, h); d.position.set(-.006, .066, -.026 + i * .0172); d.rotation.set((i - 1.5) * .07, 0, .22); } const po = add(new THREE.CapsuleGeometry(.0105, .03, 4, 8), sk, h); po.position.set(-.012, .026, .037); po.rotation.x = .75; }
    }
    this.poignet = G(acc, [[.84, .02], [.84, .0345 * k], [.86, .0365 * k], [.92, .036 * k], [.94, .034 * k], [.94, .02]]);
    // tête
    const he = this.tete = new THREE.Group(); he.scale.setScalar(f ? 1.13 : 1.16); g.add(he); add(surf(72, 56, (t, v) => { const ph = v * PI; return visage(Math.sin(ph) * Math.sin(t), Math.cos(ph), Math.sin(ph) * Math.cos(t), f); }, true), sk, he); add(chevelure(o.coupe, f), ch, he); this.paup = [];
    const oeil = std(0xffffff, .22), iris = std(o.yeux, .3), noir = std(0x120d14, .25), lum = new THREE.MeshBasicMaterial({ color: 0xffffff }), levre = std(new THREE.Color(o.peau).lerp(new THREE.Color(f ? 0xc2324a : 0x8a3a30), f ? .5 : .38), .45);
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(s * .037, .009, .0815); e.rotation.y = s * .2; e.scale.set(1.06, 1.16, .82); he.add(e); const cal = (r, a, ma, z = 1) => { const c = add(new THREE.SphereGeometry(r, 24, 14, 0, 2 * PI, 0, a), ma, e); c.rotation.x = PI / 2; c.rotation.z = 0; return c; }; add(new THREE.SphereGeometry(.0205, 24, 18), oeil, e); const re = new THREE.Group(); re.rotation.y = -s * .2; e.add(re); re.add(cal(.02085, .62, iris), cal(.0211, .33, noir)); const br = add(new THREE.SphereGeometry(.0031, 8, 8), lum, re); br.position.set(-.0055, .0068, .0195); br.castShadow = false;
      const pa = new THREE.Group(); e.add(pa); const po = add(new THREE.SphereGeometry(.0222, 24, 12, 0, 2 * PI, 0, PI / 2), sk, pa); if (f) { const ci = add(new THREE.TorusGeometry(.0224, .0016, 6, 20, PI * .92), noir, pa); ci.rotation.set(PI / 2, 0, .12); } this.paup.push(pa);
      const so = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-s * .017, -.002, .002), V(0, .0045, .003), V(s * .02, -.0015, -.0065)]), 12, f ? .0027 : .0039, 6), ch, he); so.position.set(s * .038, .0435, .097); so.castShadow = false; const or = add(new THREE.SphereGeometry(.024, 14, 12), sk, he); or.position.set(s * .098, -.008, -.008); or.scale.set(.42, 1.18, .8); or.rotation.y = s * .3;
    }
    const bo = this.bouche = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.0235, .0055, -.0075), V(-.011, -.001, .001), V(0, -.0025, .0025), V(.011, -.001, .001), V(.0235, .0055, -.0075)]), 20, .0034, 8), levre, he); bo.position.set(0, -.068, .1005); const ri = this.rire = new THREE.Group(); ri.position.set(0, -.067, .0895); he.add(ri); const fo = add(new THREE.SphereGeometry(.021, 20, 12, 0, 2 * PI, PI / 2, PI / 2), std(0x7a2130, .6), ri); fo.scale.set(1.05, .95, .45); const de = add(new THREE.SphereGeometry(.0205, 20, 8, 0, 2 * PI, PI / 2, .36), lum, ri); de.scale.set(1.04, .95, .5); de.position.z = .0006; de.castShadow = fo.castShadow = false; ri.visible = false;
    if (o.coupe === 'queue') { this.mb.Q = [G(ch, [[-.02, .012], [.03, .02], [.18, .036], [.45, .042], [.75, .03], [.95, .012], [1, .001]], 14)]; he.add(this.mb.Q[0].mesh); const el = add(new THREE.TorusGeometry(.02, .0085, 8, 18), acc, he); el.position.set(0, .062, -.132); el.rotation.x = .5; }
    if (o.coupe === 'chignon') { const c = add(surf(30, 20, (t, v) => { const p = v * PI, r = .047 * (1 + .05 * Math.sin(t * 3 + v * 14)); return [Math.sin(p) * Math.cos(t) * r, Math.cos(p) * r * .9, Math.sin(p) * Math.sin(t) * r]; }), ch, he); c.material.side = THREE.DoubleSide; c.position.set(0, .105, -.112); const el = add(new THREE.TorusGeometry(.031, .009, 8, 20), acc, he); el.position.set(0, .084, -.094); el.rotation.x = .85; }
    if (o.tete) { // bandeau posé sur les cheveux, avec ou sans visière
      const vol = o.coupe === 'boucles' ? .047 : o.coupe === 'court' ? .021 : .0175, an = (y, e) => t => { const n = Math.sqrt(1 - y * y), b = visage(Math.sin(t) * n, y, Math.cos(t) * n, f); return [b[0] + Math.sin(t) * e, b[1], b[2] + Math.cos(t) * e]; }, inc = t => .05 * Math.cos(t), a = surf(60, 6, (t, v) => { const w = v * 2 * PI, y = .5 + inc(t) + .085 * Math.cos(w); return an(y, vol + .004 * Math.sin(w) - (Math.cos(t) > .5 ? .003 : 0))(t); }); const b = add(a, acc, he); b.material.side = THREE.DoubleSide;
      if (o.tete === 'visiere') { const s = surf(40, 10, (t, v) => { const a = -1.12 + (t / (2 * PI) < .5 ? t / PI : 2 - t / PI) * 2.24, dessus = t < PI ? 1 : 0, [x, y, z] = an(.545, vol)(a), k = v * .078 * Math.cos(a * 1.32) ** .6; return [x + Math.sin(a) * k * .25, y - v * v * .017 + dessus * .004 - Math.abs(a) * .006 * v, z + k]; }); const vi = add(s, acc, he); vi.castShadow = true; }
    }
    this.p = { hip: .9, lean: 0, twist: 0, side: 0, aF: V(-.3, 1, .2), aB: V(-.3, 1, -.2) }; this.qa = new THREE.Quaternion(); this.qb = new THREE.Quaternion(); this.eu = new THREE.Euler(0, 0, 0, 'YXZ'); this.clin = 1 + Math.random() * 3; this.look = -PI / 2; this.q = { x: 0, z: 0, vx: 0, vz: 0 };
  }
  plier(A, T, pole, l1, l2, parts) { const d = V().copy(T).sub(A), len = Math.min(d.length(), l1 + l2 - .003); d.normalize(); const a = (l1 * l1 - l2 * l2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), pp = V().copy(pole).addScaledVector(d, -pole.dot(d)).normalize(), K = V().copy(A).addScaledVector(d, a).addScaledVector(pp, h), E = V().copy(A).addScaledVector(d, len), S = V().crossVectors(d, pp).normalize(); for (const p of parts) p.maj(A, K, E, S); return { K, E, S }; }
  // feet : position des pieds ; P : pose voulue ; joie > 0 sourit
  pose(dt, P, feet, k = 14) {
    const p = this.p, s = 1 - Math.exp(-dt * k), { m, f } = this; for (const n of ['hip', 'lean', 'twist', 'side']) p[n] += ((P[n] ?? 0) - p[n]) * s; p.aF.lerp(P.aF, s); p.aB.lerp(P.aB, s);
    const base = (feet.F.y + feet.B.y) / 2, crouch = Math.max(0, .9 - p.hip), hip = V(p.side + crouch * .3, base + p.hip, (feet.F.z + feet.B.z) / 2 - .01); this.qa.setFromEuler(this.eu.set(0, p.twist * .4, crouch * .55 + .03)); this.qb.setFromEuler(this.eu.set(p.lean * .35, p.twist, crouch * 1.1 + .07 + p.lean * .3)); const O = V(0, .1, 0).applyQuaternion(this.qa).add(hip), at = (x, y, z) => V(x, y, z).applyQuaternion(this.qb).add(O);
    for (const b of [this.short, this.haut, this.col]) b.maj(O, this.qa, this.qb);
    for (const c of ['F', 'B']) { const sg = c === 'F' ? 1 : -1, A = V(0, -.05, sg * (f ? .082 : .086)).applyQuaternion(this.qa).add(hip), T = V().copy(feet[c]); T.y += .075; T.x += .012; this.plier(A, T, V(-1, .15, sg * .42), .435, .43, this.mb['J' + c]); const ft = m['ft' + c]; ft.position.copy(feet[c]); ft.rotation.set(feet['r' + c] || 0, -PI / 2 + sg * .3, 0, 'YXZ'); }
    for (const c of ['F', 'B']) { const sg = c === 'F' ? 1 : -1, A = at(.004, f ? .352 : .356, sg * this.ep), { K, E, S } = this.plier(A, c === 'F' ? p.aF : p.aB, V(.55, -.75, sg * .5), f ? .255 : .27, f ? .235 : .25, this.mb['B' + c]); const h = m['ha' + c]; h.position.copy(E); TT.copy(E).sub(K).normalize(); h.quaternion.setFromUnitVectors(V(0, 1, 0), TT); h.translateY(.012); if (c === 'B') this.poignet.maj(A, K, E, S); }
    const he = this.tete, hp = at(-.03, f ? .628 : .645, 0); he.position.copy(hp); this.look += ((P.look ?? -PI / 2) - this.look) * (1 - Math.exp(-dt * 12)); he.rotation.set(P.nod ?? .04, this.look, 0, 'YXZ'); const cb = at(.006, .43, 0), ct = V(0, -.055, -.03).applyQuaternion(he.quaternion).add(hp); this.cou.maj(cb, V().copy(cb).lerp(ct, .5), ct, V(0, 0, 1));
    // regard, sourire, queue de cheval
    this.clin -= dt; if (this.clin < -.16) this.clin = 1.5 + Math.random() * 3.5; const fe = this.clin < 0 ? Math.sin(-this.clin / .16 * PI) : 0; for (const e of this.paup) e.rotation.x = -.56 + fe * 1.25; const jo = (P.joie || 0) > 0; this.rire.visible = jo; this.bouche.visible = !jo;
    if (this.mb.Q) { const q = this.q, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, w = P.vent || [0, 0], c = Math.cos(this.look), si = Math.sin(this.look), wx = -(w[0] * c - w[1] * si) * .028, wz = -(w[0] * si + w[1] * c) * .028; for (let i = 0; i < n; i++) { q.vx += ((wx - q.x) * 90 - q.vx * 7) * h; q.vz += ((wz - q.z) * 90 - q.vz * 7) * h; q.x += q.vx * h; q.z += q.vz * h; } q.x = clamp(q.x, -.13, .13); q.z = clamp(q.z, -.13, .1); this.mb.Q[0].maj(V(0, .06, -.128), V(q.x * .4, .02, -.2 + q.z * .4), V(q.x, -.15 + Math.abs(q.x) * .3 - q.z * .5, -.185 + q.z), V(1, 0, 0)); }
  }
  libere() { this.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); this.g.removeFromParent(); }
}

export function raquette(c1, c2) {
  const g = new THREE.Group(), s = new THREE.Shape(), n = 40, pt = (k, o = 0) => { const a = k / n * 2 * PI, r = .125 + o, y = Math.cos(a); return [Math.sin(a) * r * (y < 0 ? 1 - .24 * y * y : 1), .325 + y * (r + (y < 0 ? .02 : .006))]; }; for (let i = 0; i <= n; i++) s[i ? 'lineTo' : 'moveTo'](...pt(i));
  for (let i = 0; i < 24; i++) { const a = i * 2.4, r = .0185 * Math.sqrt(i + .3), h = new THREE.Path(); h.absarc(Math.sin(a) * r, .335 + Math.cos(a) * r, .0062, 0, 2 * PI, true); s.holes.push(h); }
  const face = new THREE.ExtrudeGeometry(s, { depth: .026, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2, curveSegments: 8 }); face.translate(0, 0, -.013); face.rotateY(PI / 2); const add = (ge, ma) => { const m = new THREE.Mesh(ge, ma); m.castShadow = true; g.add(m); return m; }; add(face, std(c1, .32)); const bord = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => { const [z, y] = pt(i, .004); return V(0, y, -z); }), true); add(new THREE.TubeGeometry(bord, 80, .0135, 10, true), std(c2, .28)); const noir = std(0x231d3a, .75);
  add(new THREE.CylinderGeometry(.0145, .0165, .15, 14), noir).position.y = .04; for (const z of [-1, 1]) { const b = add(new THREE.CylinderGeometry(.009, .011, .085, 10), std(c2, .28)); b.position.set(0, .15, z * .02); b.rotation.x = z * .3; } const f = add(new THREE.CylinderGeometry(.0195, .0195, .012, 14), std(c2, .4)); f.position.y = -.038; return g;
}
