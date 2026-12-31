// « Boing » : les joueurs. Des animaux en costume de balle de golf : coque blanche à petits creux, frimousse en fourrure, oreilles qui dépassent.
// Ils roulent pour de vrai, puis se remettent debout, clignent des yeux, s'écrasent quand on les pousse et se dandinent quand ils sont contents.
import { THREE, PI, C, V, borne, doux, mel, rnd, peint, pose, fusion, boule, nappe, tuyau, matiere, fourrure, semer, mergeVertices } from './formes.js';
import { R } from './physique.js';
const { sin, cos, exp, abs, max, min, hypot } = Math, noir = '#2a1626';
export const ESPECES = {
  lapin: { c: '#f2c9a6', m: '#fff8f0', o: 'longue', oi: '#ffb1c4', n: '#ff8fa6', acc: '#ff7f9c' },
  renard: { c: '#ef7a34', m: '#fff6ea', o: 'pointe', oi: '#5a2c30', n: '#2c1c28', acc: '#2fb39a', masque: 1 },
  chat: { c: '#6a70a0', m: '#f1eefc', o: 'pointe', oi: '#ffa9be', n: '#ff8fa6', acc: '#ffb03e', raies: '#474c78' },
  panda: { c: '#fffaf4', m: '#ffffff', o: 'ronde', co: '#38304a', oi: '#5a5070', n: '#2c1c28', acc: '#6fc25a', yeux: '#38304a' },
  grenouille: { c: '#7ccf4a', m: '#e6f7b0', o: 'yeux', n: null, acc: '#ff9a4a', lisse: 1 },
  koala: { c: '#a3a9c4', m: '#e6e8f6', o: 'touffe', oi: '#ffc4d2', n: '#33283f', gros: 1, acc: '#8a7cf0' },
  poussin: { c: '#ffd440', m: '#ffe98a', o: 'houppe', n: null, bec: '#ff8b2e', acc: '#3fb8e8' },
  cochon: { c: '#ffabc0', m: '#ffc6d4', o: 'pointe', oi: '#ff86a4', n: null, groin: '#ff86a4', acc: '#5a8be8', poil: .35 },
};
export const NOMS = Object.keys(ESPECES);
let coque = null, matC = null; // la coque est la même pour tous
function creerCoque(leger) {
  if (coque) return coque; const n = 190, P = []; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; P.push([cos(a) * r, y, sin(a) * r]); }
  let g = new THREE.IcosahedronGeometry(1, leger ? 22 : 34); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4); const p = g.attributes.position, c = new Float32Array(p.count * 3), q = C(0), A = C('#fffdf6'), B = C('#cfcfe8');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let m = -1; for (const e of P) { const d = x * e[0] + y * e[1] + z * e[2]; if (d > m) m = d; } const u = Math.acos(min(1, m)) / .112, k = u < 1 ? (1 - u * u) : 0, r = 1 - .042 * Math.sqrt(k); p.setXYZ(i, x * r, y * r, z * r); q.copy(A).lerp(B, k * .75).toArray(c, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return coque = g;
}
const CZ = .32, RF = .8, sur = (x, y, k = 1) => { const z = Math.sqrt(max(.01, 1 - x * x - y * y)); return [x * RF * k, y * RF * k + .02, CZ + z * RF * k]; }; // un point du visage
export function creerBoule(nom, leger) {
  const e = ESPECES[nom], g = new THREE.Group(), corps = new THREE.Group(), tourne = new THREE.Group(); g.add(corps); corps.add(tourne); corps.scale.setScalar(R);
  matC ||= matiere({ roughness: .42, envMapIntensity: .75 }); const lisse = matiere({ roughness: .55 }), vif = matiere({ roughness: .12, envMapIntensity: 1.2 }), mk = (geo, m = lisse, dans = tourne) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; dans.add(o); return o; };
  const cq = mk(creerCoque(leger), matC); mk(fusion([pose(peint(new THREE.TorusGeometry(.665, .085, 12, 48), e.acc), 0, .02, .745), pose(peint(new THREE.TorusGeometry(.68, .05, 8, 48), C(e.acc).multiplyScalar(.82)), 0, .02, .67)]));
  /* visage */
  const M = C(e.m), K = C(e.c), rose = C('#ff7f95'), G0 = semer(peint(new THREE.SphereGeometry(RF, 40, 30), '#fff', (q, x, y, z) => { q.copy(K); const X = x / RF, Y = y / RF, Z = z / RF;
    if (e.masque) q.lerp(M, doux(.12, -.06, Y - abs(X) * .55 + .02) * doux(-.2, .1, Z)); else q.lerp(M, doux(.42, .3, hypot(X * .85, (Y + .3) * 1.15)) * doux(.2, .4, Z)); if (e.raies && Z > 0) { if (Y > .42 && (abs(X) < .045 || abs(abs(X) - .16) < .04)) q.set(e.raies); if (abs(X) > .62 && abs(((Y * 6) % 1 + 1) % 1 - .5) < .16 && Y < .2 && Y > -.35) q.set(e.raies); } if (e.yeux) q.lerp(C(e.yeux), doux(.215, .175, hypot((abs(X) - .33) * 1.05 + (Y - .08) * .35, (Y - .06) * .85)));
    q.lerp(rose, .62 * doux(.2, .03, hypot(abs(X) - .6, Y + .2)) * (Z > 0 ? 1 : 0)); }), (x, y, z) => { const X = abs(x / RF), Y = y / RF; return z < .05 ? .3 : doux(.1, .28, hypot(X - .34, Y - .07)) * (.35 + .65 * doux(.05, .3, hypot(X, Y + .2))) * doux(.8, .6, hypot(X, Y)) * (e.poil ?? 1); });
  const face = mk(G0, matiere({ roughness: e.lisse ? .45 : .9 })); face.position.set(0, .02, CZ); if (!e.lisse) fourrure(face, { long: .1, dens: 62, couches: leger ? 9 : 14, peigne: [0, -.5, 0] });
  /* yeux : grands, brillants, avec deux reflets */
  const yx = e.o === 'yeux' ? [.4, .66] : [.34, .08], yeux = [-1, 1].map(s => { const o = new THREE.Group(), p = e.o === 'yeux' ? [s * .4, .74, .62] : sur(s * yx[0], yx[1], 1.0); o.position.set(...p); o.rotation.set(-yx[1] * .8, s * .3, 0, 'YXZ'); if (e.o === 'yeux') { mk(peint(boule(.25, 20), e.c), lisse, tourne).position.set(p[0], p[1], p[2] - .12); o.position.z += .13; } mk(pose(peint(boule(.15, 20), noir), 0, 0, 0, 0, [.92, 1.12, .55]), vif, o); mk(fusion([pose(peint(boule(.052, 10), '#ffffff'), -.035, .062, .075), pose(peint(boule(.026, 8), '#ffffff'), .05, -.05, .082)]), new THREE.MeshBasicMaterial({ vertexColors: true }), o); tourne.add(o); return o; });
  const paup = [-1, 1].map(s => { const p = yeux[s < 0 ? 0 : 1].position, o = mk(tuyau([[-.13, .02, -.02], [-.07, .075, .03], [0, .095, .045], [.07, .075, .03], [.13, .02, -.02]], .028, 14, 6).clone(), lisse); peindre(o, noir); o.position.copy(p); o.position.z += .06; o.rotation.copy(yeux[s < 0 ? 0 : 1].rotation); o.visible = false; return o; });
  /* museau et bouche */
  const [mx, my, mz] = sur(0, -.17, 1.0), F = []; if (e.n) F.push(pose(peint(boule(e.gros ? .15 : .075, 14), e.n), mx, my + (e.gros ? .04 : 0), mz + .05, 0, e.gros ? [.8, 1.15, .6] : [1.15, .8, .7])); if (e.groin) { F.push(pose(peint(boule(.2, 18), e.groin), mx, my, mz + .03, 0, [1, .78, .55])); for (const s of [-1, 1]) F.push(pose(peint(boule(.045, 8), '#c24a6e'), s * .075, my, mz + .135, 0, [.7, 1.2, .5])); } if (e.bec) F.push(pose(peint(new THREE.ConeGeometry(.15, .3, 16), e.bec), 0, my + .06, mz + .12, 0, [1, 1, .72], PI / 2)); if (e.o === 'yeux') for (const s of [-1, 1]) F.push(pose(peint(boule(.022, 6), '#4f9a34'), s * .06, my + .12, mz + .02));
  if (F.length) mk(fusion(F), vif); const [bx, by, bz] = sur(0, e.groin ? -.5 : e.gros ? -.47 : -.38, 1.01), sourire = mk(tuyau(e.o === 'yeux' ? [[-.3, .1, -.1], [-.14, 0, .02], [0, -.02, .04], [.14, 0, .02], [.3, .1, -.1]] : [[-.14, .05, -.02], [-.075, -.015, .02], [0, -.035, .03], [.075, -.015, .02], [.14, .05, -.02]], .021, 20, 6), lisse); peindre(sourire, noir); sourire.position.set(bx, by, bz + .02); const rire = mk(fusion([pose(peint(boule(.13, 16), '#8f2440'), 0, 0, 0, 0, [1, .95, .4]), pose(peint(boule(.085, 12), '#ff7f95'), 0, -.05, .03, 0, [1, .6, .4])]), lisse); rire.position.copy(sourire.position); rire.visible = false; if (e.bec) sourire.visible = false;
  /* oreilles */
  const ore = [-1, 1].map(s => { const o = new THREE.Group(); o.position.set(s * .4, .76, .2); tourne.add(o); const c = e.co || e.c; let q = null, dr = null;
    const feuille = (l, w, t, pli = 0) => peint(nappe((u, v) => { const k = v * 2 * PI, r = Math.sin(PI * borne(.12 + .88 * u ** .8)) ** .7; return [cos(k) * w * r + pli * u * u * s, u * l, sin(k) * t * r]; }, 14, 18), c, (Q, x, y, z) => { if (z > t * .25 && abs(x - pli * (y / l) ** 2 * s) < w * .62 && y > l * .1 && y < l * .9) Q.set(e.oi || c); });
    if (e.o === 'longue') { q = feuille(1.15, .19, .1, .2); o.rotation.z = -s * .14; } if (e.o === 'pointe') { q = peint(new THREE.ConeGeometry(.29, .62, 18, 6).scale(1, 1, .55).translate(0, .24, 0), c, (Q, x, y, z) => { if (z > .02 && abs(x) < .17 * (1 - y * 1.4) + .02 && y < .42) Q.set(e.oi); if (nom === 'renard' && y > .32) Q.set('#5a2c30'); }); o.rotation.z = -s * (nom === 'cochon' ? .5 : .32); } if (e.o === 'ronde') { q = pose(peint(boule(.28, 20), c, (Q, x, y, z) => { if (z > .16) Q.set(e.oi); }), 0, .12, 0, 0, [1, 1, .6]); o.rotation.z = -s * .3; } if (e.o === 'touffe') { q = pose(peint(boule(.42, 24), c, (Q, x, y, z) => { if (z > .22 && hypot(x, y) < .3) Q.set(e.oi); }), s * .22, .02, .05, 0, [1, .95, .5]); o.position.set(s * .6, .66, .2); } if (e.o === 'tombante') { q = peint(nappe((u, v) => { const k = v * 2 * PI, r = Math.sin(PI * (.2 + .8 * u)) ** .8; return [s * (u * .28) + cos(k) * .24 * r, .28 * u - .5 * u * u * .5, sin(k) * .09 * r + u * u * .42]; }, 12, 16), c); } if (e.o === 'houppe') { if (s > 0) { o.visible = false; return o; } o.position.set(0, .93, .22); q = fusion([-.5, 0, .5].map(a => pose(peint(boule(.1, 10), c), sin(a) * .16, .12 + cos(a) * .08, 0, 0, [.7, 1.9, .7], 0, -a))); }
    if (e.o === 'yeux') { o.visible = false; return o; } if (e.o === 'pointe' || e.o === 'ronde') o.scale.setScalar(1.25); const mo = mk(semer(q, (x, y, z) => .8), matiere({ roughness: .9, side: THREE.DoubleSide }), o); if (!leger || e.o === 'touffe') fourrure(mo, { long: e.o === 'touffe' ? .16 : .06, dens: 36, couches: 8 }); o.r0 = o.rotation.z; return o; });
  /* pattes, mains, queue */
  const patte = (c, sx, sy, sz) => { const o = mk(peint(boule(.2, 16).scale(sx, sy, sz), c), lisse); return o; }, pc = e.bec || e.co || e.c, pieds = [-1, 1].map(s => { const o = patte(pc, 1.05, .62, 1.45); o.position.set(s * .38, -.98, .28); return o; }), mains = [-1, 1].map(s => { const o = patte(pc, .8, 1, .8); o.position.set(s * .97, -.16, .36); return o; });
  mk(pose(peint(new THREE.IcosahedronGeometry(.2, 3), e.acc), 0, -.2, -1.08));
  const chute = new THREE.Vector3(), Q = new THREE.Quaternion(), Qc = new THREE.Quaternion(), ax = V(), E = new THREE.Euler(); let deb = 1, clin = rnd(1, 4), sq = 0, vq = 0, hx = 0, hz = 0, yaw = PI, tt = 0, rireT = 0, ouf = 0;
  const o = { g, nom, e, joie: 0, vise: 0, cache: false, regard: PI,
    tape(f = 1) { vq -= 5.5 * f; }, rit(t = .8) { rireT = t; }, tourne, yeux, vie: { g, corps, tourne, yeux, paup, rire, sourire, ore, pieds, mains },
    // b : la balle ; regard : l'angle où tourner la tête ; vise : à quel point on tire en arrière ; dir : vers où
    maj(b, dt, T, { regard = 0, vise = 0, dir = 0, roule = true, fixe = false } = {}) {
      tt += dt; const vx = b.v[0], vz = b.v[2], v = b.rel != null && b.sol ? b.rel : hypot(vx, vz), bouge = !fixe && (v > .55 || !b.sol) && roule; deb = mel(deb, bouge ? 0 : 1, 1 - exp(-dt * (bouge ? 16 : 6))); rireT = max(0, rireT - dt);
      const vh = hypot(vx, vz); if (bouge && vh > .1) { ax.set(vz / vh, 0, -vx / vh); Q.setFromAxisAngle(ax, vh * dt / R); tourne.quaternion.premultiply(Q); } else if (!bouge) { let d = regard - yaw; d = Math.atan2(sin(d), cos(d)); E.set(vise * -.22 + (o.joie ? .1 * sin(tt * 14) : .03 * sin(tt * 1.7)), regard, o.joie ? .28 * sin(tt * 9) : .035 * sin(tt * 1.1), 'YXZ'); Qc.setFromEuler(E); tourne.quaternion.slerp(Qc, 1 - exp(-dt * 7)); yaw = regard; }
      // ressort : l'animal s'écrase et rebondit ; en visant, il s'aplatit vers l'arrière
      vq += (-sq * 260 - vq * 13) * dt; sq += vq * dt; const s = borne(sq, -.42, .42), res = .02 * sin(tt * 2.4) * deb, hop = o.joie ? abs(sin(tt * 7)) * .5 : 0;
      corps.scale.set(R * (1 - s * .5 + vise * .1 - res * .5), R * (1 + s + res - vise * .16), R * (1 - s * .5 + vise * .1 - res * .5)); g.position.set(b.p[0] + sin(dir) * -vise * .1 + (vise > .75 ? sin(tt * 70) * .012 * vise : 0), b.p[1], b.p[2] + cos(dir) * vise * .1); corps.position.y = R * (1 + s - vise * .16) + deb * .045 + hop * R * 1.5;
      clin -= dt; if (clin < -.13) clin = rnd(1.6, 5); const ferme = clin < 0 || vise > .35 || v > 9 && bouge, gai = (o.joie > 0 || rireT > 0) && !ferme, rond = bouge || o.surprise; for (let i = 0; i < 2; i++) { const plein = !(ferme || o.joie && sin(tt * 3) > -.2); yeux[i].visible = plein; paup[i].visible = !plein; yeux[i].scale.setScalar(rond ? 1.18 : 1); paup[i].scale.y = o.joie ? 1 : -.7; }
      const ri = gai || rond || o.joie > 0; if (!e.bec) { rire.visible = ri; sourire.visible = !ri; rire.scale.setScalar(o.joie || gai ? 1.2 : .72); }
      for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; pieds[i].scale.setScalar(max(.001, deb)); pieds[i].position.y = -.98 + (o.joie ? max(0, sin(tt * 14 + i * PI)) * .15 : 0); mains[i].scale.setScalar(max(.001, deb)); mains[i].position.set(s * (.97 + (o.joie ? .1 : 0)), o.joie ? .45 + .2 * sin(tt * 14 + i) : -.16, .36); if (ore[i].r0 != null) { ore[i].rotation.x = mel(-1.1, vise * -.7 + .06 * sin(tt * 2 + i), deb); ore[i].rotation.z = ore[i].r0 + (o.joie ? .2 * sin(tt * 14 + i * 2) : .05 * sin(tt * 1.4 + i)); ore[i].scale.setScalar(mel(.72, 1, deb) * (e.o === 'pointe' || e.o === 'ronde' ? 1.28 : 1)); } }
      g.visible = !o.cache; },
    debout(a) { E.set(0, a, 0, 'YXZ'); tourne.quaternion.setFromEuler(E); yaw = a; deb = 1; sq = vq = 0; },
    jeter() { g.traverse(q => { if (q.geometry && q.geometry !== coque) q.geometry.dispose(); }); g.removeFromParent(); } }; return o;
}
function peindre(o, c) { o.geometry = peint(o.geometry, c); }
// portraits pour le tableau de bord, dans l'ordre de NOMS : voir img/betes.webp
