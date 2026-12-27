// « Patatras » : ride libre. Physique, figures, caméra, interface et son.
import { audio, midi, Sequencer, lire, ecrire } from './son.js';
import { THREE, buildPark, H, normal, trans, obstacle, LIM, RAILS } from './parc.js';
import { buildBoard, Skater, tirage } from './perso.js';
import { Chute } from './chute.js';
import { E, bouton } from './cadre.js';

/* ── Réglages faciles à retoucher ── */
const G = 11, VMAX = 8.8;              // gravité, vitesse de pointe en poussant
const SPIN = 7.4, POP = 4.1;           // vitesse de rotation en l'air (rad/s), force du ollie
const START = { x: -22, z: 9, yaw: Math.PI / 2 };
const FLIPS = { L: { n: 'Kickflip', z: 1, y: 0, pts: 300 }, R: { n: 'Heelflip', z: -1, y: 0, pts: 300 }, U: { n: '360 Flip', z: 1, y: 1, pts: 600 }, D: { n: 'Pop Shove-it', z: 0, y: 1, pts: 250 } };
const GRINDS = { '': '50-50', U: 'Nosegrind', D: '5-0', L: 'Boardslide', R: 'Boardslide' };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), damp = (dt, k) => 1 - Math.exp(-dt * k);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), nf = v => Math.round(v).toLocaleString('fr-FR');
const basis = (() => { const m = new THREE.Matrix4(), X = V3(), Z = V3(); return (u, f, o) => { X.crossVectors(u, f).normalize(); Z.crossVectors(X, u); return o.setFromRotationMatrix(m.makeBasis(X, u, Z)); }; })();

export function start(root, { best = 0, garder, tactile, done }) {
  const ui = E('jeu skate', `<div class="sk-score"><b>0</b><span>points</span><em></em></div><div class="sk-combo"></div><div class="sk-pop"></div><div class="sk-tip"></div><div class="panneau"></div><div class="charge">On serre les trucks…</div>`);
  root.append(ui); const $ = s => ui.querySelector(s), scEl = $('.sk-score b'), recEl = $('.sk-score em'), comboEl = $('.sk-combo'), panel = $('.panneau'), popEl = $('.sk-pop'), tipEl = $('.sk-tip');
  let sc, st = 'load', raf = 0, last = 0, dead = false, T = 0, seq, snd, record = best, avg = .016, slowN = 0, lecon = lire('skate:lecon') ? 9 : 0;
  const keys = new Set(); let K, B, piv, perso, P, cam, parts;

  buildPark(root, tactile).then(s => { if (dead) return s.destroy(); sc = s; build(); reset(); intro(); $('.charge').remove(); last = performance.now(); raf = requestAnimationFrame(loop); })
    .catch(e => { console.error(e); if (dead) return; $('.charge').textContent = "Impossible d'afficher la 3D sur cet appareil."; setTimeout(() => !dead && done({ error: true }), 2500); });

  // un personnage tiré au hasard à chaque partie
  function tirer() { const s = new Skater(tirage()); K.add(s.g); return s; }
  function build() {
    K = new THREE.Group(); sc.S.add(K); B = buildBoard(); piv = new THREE.Group(); piv.position.y = .07; B.g.remove(B.inner); B.inner.position.y = -.07; piv.add(B.inner); B.g.add(piv); K.add(B.g); perso = tirer();
    // étincelles et poussière
    const n = 260, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-99), 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: .055, vertexColors: true, transparent: true, depthWrite: false })); pts.frustumCulled = false; sc.S.add(pts); parts = { geo, i: 0, a: Array.from({ length: n }, () => ({ l: 0, p: V3(0, -99, 0), v: V3() })) };
  }
  function burst(p, n, col, sp, up = 1.5, base = null) { const c = new THREE.Color(col), C = parts.geo.attributes.color; for (let i = 0; i < n; i++) { const k = parts.i = (parts.i + 1) % parts.a.length, q = parts.a[k]; q.l = rnd(.25, .7); q.p.copy(p); q.v.set(rnd(-1, 1) * sp, rnd(.1, 1) * up, rnd(-1, 1) * sp); if (base) q.v.addScaledVector(base, rnd(.1, .45)); C.setXYZ(k, c.r, c.g, c.b); } C.needsUpdate = true; }

  function reset() {
    P = { m: 'ground', p: V3(START.x, 0, START.z), V: V3(), F: V3(Math.sin(START.yaw), 0, Math.cos(START.yaw)), n: V3(0, 1, 0), q: new THREE.Quaternion(), off: 0, sw: false, steer: 0, crouch: 0, land: 0, push: 0, pushing: false, jump: -9, a: null, g: null, flip: null, bail: 0, safe: V3(START.x, 0, START.z), safeF: V3(1, 0, 0), roll: 0, noGrind: 0 };
    basis(P.n, P.F, P.q); cam = { yaw: START.yaw, p: V3(START.x - 5, 2, START.z), l: V3(START.x, 1, START.z), fov: 62 };
    G0 = { score: 0, combo: null }; hud(); comboEl.replaceChildren(); tipEl.replaceChildren(); P.tip = ''; for (const o of [perso.g, B.g]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); }
  }
  let G0 = {};
  const hud = () => { scEl.textContent = nf(G0.score); recEl.textContent = record ? `Meilleur enchaînement : ${nf(record)}` : ''; };
  const pop = (t, c = '') => { const e = E('p ' + c, t); popEl.replaceChildren(e); setTimeout(() => e.remove(), 1700); };

  /* ───────── Combo ───────── */
  function trick(n, pts) { const c = G0.combo ||= { it: [], pts: 0, t: 0 }; c.it.push(n); c.pts += pts; c.t = 0; showCombo(); }
  function showCombo() { const c = G0.combo; if (!c) return; comboEl.className = 'sk-combo'; comboEl.innerHTML = `<div>${c.it.slice(-5).join(' <i>+</i> ')}</div><b>${nf(c.pts)}${c.it.length > 1 ? ` × ${c.it.length}` : ''}</b>`; }
  function bank() { const c = G0.combo; if (!c) return; const v = c.pts * c.it.length; G0.score += v; G0.combo = null; if (v > record) { if (record && v >= 1000) { pop('Record !<small>Ton meilleur enchaînement</small>', 'good'); [523, 659, 784, 1046].forEach((f, i) => audio.tone({ f, dur: .14, vol: .13, at: i * .07, type: 'triangle' })); } record = Math.round(v); garder(record); } comboEl.innerHTML = `<div>${c.it.slice(-5).join(' <i>+</i> ')}</div><b>+${nf(v)}</b>`; comboEl.className = 'sk-combo bank'; hud(); audio.tone({ f: 660, dur: .07, vol: .09 }); audio.tone({ f: 990, dur: .12, vol: .09, at: .07 }); }

  /* ───────── Physique ───────── */
  const dirKey = () => keys.has('U') ? 'U' : keys.has('D') ? 'D' : keys.has('L') ? 'L' : keys.has('R') ? 'R' : '';
  const toAir = (o = {}) => { P.m = 'air'; P.g = null; P.a = { t: 0, spin: 0, w: 0, y0: P.p.y, top: P.p.y, from: null, flips: 0, grab: 0, up: P.n.clone(), ...o }; };
  function ollie() {
    const c = P.crouch; P.jump = -9; P.V.addScaledVector(V3().copy(P.n).lerp(UP, .6).normalize(), POP + c * 1.1); P.crouch = 0; toAir({ oll: 1 }); P.p.y += .02; P.noGrind = .12; if (lecon === 1) apprendre(2);
    audio.noise({ dur: .05, vol: .5, type: 'bandpass', f: 1500, q: 1.2 }); audio.tone({ f: 240, to: 110, type: 'triangle', dur: .08, vol: .4 }); burst(P.p, 5, 0xfff0dd, .6, .7);
  }
  function lip(tr) { // décollage au bord d'une courbe
    const jump = keys.has('J') || T - P.jump < .3, o = tr.o, al = V3(-o.z, 0, o.x), s = P.V.length(), va = P.V.dot(al); if (tr.k === 'bowl' && !jump) { P.V.copy(o).multiplyScalar(Math.max(3, s * .7)).addScaledVector(al, va * .7); P.V.y = 1.7; P.p.addScaledVector(o, .12); P.p.y = .1; toAir({ up: V3(0, 1, 0) }); P.noGrind = .3; return; }
    const F0 = P.F.clone(), n = P.n.clone(), vy = clamp(P.V.y + (jump ? 2.3 + P.crouch : .4), 2.4, 8.6); P.V.copy(al).multiplyScalar(clamp(va * .7, -3, 3)).addScaledVector(o, -.42); P.V.y = vy; P.crouch = 0; P.jump = -9; P.p.addScaledVector(o, -.05);
    toAir({ from: tr.k, vert: true, F0, up: n, T: 2 * vy / G + .06, turn: va > 0 ? -1 : 1, oll: jump ? 1 : 0 }); P.noGrind = .3; audio.noise({ dur: .07, vol: .35, type: 'bandpass', f: 1200 }); audio.tone({ f: 1900, to: 1500, type: 'triangle', dur: .12, vol: .08 });
  }
  function bail(why) {
    if (P.m === 'bail') return; const v = P.V.clone(); K.updateMatrixWorld(true); const J = {}; for (const [n, q] of Object.entries(perso.J)) J[n] = perso.g.localToWorld(q.clone());
    P.m = 'bail'; P.bail = 0; P.leve = 0; P.flip = null; P.g = null; P.corps = new Chute(J, v); P.q0 = B.g.getWorldQuaternion(new THREE.Quaternion()); P.bp = P.p.clone(); P.bv = v.clone().multiplyScalar(rnd(.75, 1.1)).add(V3(rnd(-.8, .8), 0, rnd(-.8, .8))); P.bv.y = Math.max(1.2, v.y * .3 + rnd(1, 2)); P.bs = rnd(2, 5) * (Math.random() < .5 ? -1 : 1); P.bl = 0; P.bt = Math.random() < .55 ? PI : 2 * PI; if (G0.combo) { comboEl.className = 'sk-combo lost'; G0.combo = null; } pop(why || ['Aïe !', 'Gamelle !', 'Ouille !', 'Ça pique !'][Math.random() * 4 | 0], 'bad');
    audio.noise({ dur: .25, vol: .5, type: 'lowpass', f: 700, to: 150 }); audio.tone({ f: 130, to: 45, type: 'sine', dur: .25, vol: .6 }); audio.noise({ dur: .3, vol: .2, type: 'bandpass', f: 1500, at: .18 }); burst(P.p, 14, 0xcdbdb0, 1.4, 1.6); snd?.set(0, 0);
  }
  function respawn() { P.m = 'ground'; P.p.copy(P.safe); P.p.y = H(P.p.x, P.p.z); P.V.set(0, 0, 0); P.F.copy(P.safeF).setY(0).normalize(); normal(P.p.x, P.p.z, P.n); basis(P.n, P.F, P.q); P.off = 0; P.sw = false; P.crouch = 0; perso.g.position.set(0, 0, 0); perso.g.rotation.set(0, 0, 0); B.g.position.set(0, 0, 0); B.g.rotation.set(0, 0, 0); }
  // choc contre un obstacle : on glisse le long s'il est doux, on tombe s'il est violent
  const mur = V3(), choc = (q, y, dt) => {
    let fort = 0; for (let i = 0; i < 2 && obstacle(q.x, y, q.z, P.V, mur); i++) { const v = P.V.x * mur.x + P.V.z * mur.z; fort = Math.max(fort, v); q.addScaledVector(mur, -v * dt); P.V.addScaledVector(mur, -v * 1.25); }
    q.x = clamp(q.x, -LIM.x, LIM.x); q.z = clamp(q.z, -LIM.z, LIM.z); if (fort > 1.2) audio.noise({ dur: .06, vol: Math.min(.35, fort * .07), type: 'lowpass', f: 800 }); return fort;
  };
  const np = V3(), tv = V3(), n2 = V3();
  function ground(dt) {
    const { p, V, F, n } = P; normal(p.x, p.z, n); let s = V.length(); const flat = n.y > .93, tr = trans(p.x, p.z);
    tv.set(0, -G, 0).addScaledVector(n, G * n.y); V.addScaledVector(tv, dt); const st0 = (keys.has('L') ? 1 : 0) - (keys.has('R') ? 1 : 0); P.steer += (st0 - P.steer) * damp(dt, 9);
    P.pushing = keys.has('U') && flat && !keys.has('J') && s < VMAX; if (keys.has('U') && flat && s < VMAX) V.addScaledVector(F, (keys.has('J') ? 2 : 6.6) * (1 - s / (VMAX + 2)) * dt); if (keys.has('D') && flat) V.multiplyScalar(Math.exp(-dt * 2.6)); else if (!tr) V.multiplyScalar(Math.exp(-dt * (keys.has('U') ? .04 : .16)));
    s = V.length(); const rate = P.steer * (3 - Math.min(1, s / 9) * 1.2) * (tr ? .7 : 1) * dt; if (s > .4) { V.applyAxisAngle(n, rate); const c = tv.copy(V).normalize().dot(F); if (c < -.2) P.off = wrap(P.off + PI); F.copy(tv); } else { F.applyAxisAngle(n, rate * .8); F.addScaledVector(n, -F.dot(n)).normalize(); if (flat && s < .12 && !keys.has('U')) V.set(0, 0, 0); }
    P.crouch = keys.has('J') ? Math.min(1, P.crouch + dt * 3) : Math.max(0, P.crouch - dt * 6); if (T - P.jump < .05 && !(tr && V.y > 2)) return ollie();
    np.copy(p).addScaledVector(V, dt); const fort = choc(np, p.y, dt); if (fort > 5) return bail(); if (fort) { s = V.length(); const c = V.dot(F); if (s > .4) { if (c < -.2 * s) P.off = wrap(P.off + PI); F.copy(V).normalize(); } } const h = H(np.x, np.z), rise = h - p.y, d = Math.hypot(np.x - p.x, np.z - p.z), tb = trans(np.x, np.z);
    if (tr && !tb && V.y > .2) { if (tr.hors(np.x, np.z)) return lip(tr); }
    if (rise > (tr || tb ? 4.6 : 1.3) * d + .06) { if (s > 5) return bail(); V.multiplyScalar(-.3); audio.noise({ dur: .06, vol: .3, type: 'lowpass', f: 900 }); return; }
    const by = p.y + V.y * dt - .5 * G * dt * dt; if (h < by - .012 && !tb) { p.copy(np); p.y = Math.max(by, h); return toAir(); }
    p.set(np.x, h, np.z); normal(p.x, p.z, n2); s = V.length(); V.addScaledVector(n2, -V.dot(n2)); if (s > .01 && V.lengthSq() > 1e-6) V.setLength(s); n.copy(n2);
    if (flat && !tr && Math.abs(p.x) < LIM.x - 6 && Math.abs(p.z) < LIM.z - 4 && s > 1.5 && H(p.x, p.z) === 0 && (P.safeT = (P.safeT || 0) + dt) > .7) { P.safeT = 0; P.safe.copy(p); P.safeF.copy(F); }
    const c = G0.combo; if (c && (c.t += dt) > .75) bank();
  }
  function startFlip(k) { if (lecon === 2) apprendre(3); const f = FLIPS[k] || FLIPS.L; P.flip = { ...f, t: 0, d: k === 'U' ? .56 : .46 }; P.a.queue = null; audio.noise({ dur: .12, vol: .14, type: 'bandpass', f: 2600, to: 900 }); }
  function air(dt) {
    const { p, V } = P, a = P.a; a.t += dt; V.y -= G * dt; np.copy(p).addScaledVector(V, dt); if (choc(np, np.y, dt) > 4) return bail(); P.crouch = 0; P.noGrind -= dt;
    // rotation : libre tant qu'on tient la flèche, aimantée vers le demi-tour le plus proche sinon
    const w = (keys.has('L') ? 1 : 0) - (keys.has('R') ? 1 : 0), hold = w && a.t > .05; if (hold) a.w += (w * SPIN - a.w) * damp(dt, 14); else { const tg = Math.round((a.spin + a.w * .06) / PI) * PI; a.w += (clamp((tg - a.spin) * 11, -SPIN, SPIN) - a.w) * damp(dt, 20); } a.spin += a.w * dt; a.top = Math.max(a.top, p.y);
    if (P.flip) { P.flip.t += dt / P.flip.d; if (P.flip.t >= 1) { trick(P.flip.n, P.flip.pts); a.flips++; P.flip = null; if (a.queue) startFlip(a.queue); } }
    if (keys.has('G') && !P.flip && a.t > .12) a.grab += dt;
    if (P.noGrind <= 0 && V.y < 1.2) for (const r of RAILS) { const x = np.x - r.a[0], z = np.z - r.a[2], t = x * r.ux + z * r.uz, y = r.a[1] + r.p * t; if (t > -.1 && t < r.l + .1 && Math.abs(x * r.uz - z * r.ux) < (r.larg || (r.box ? .4 : .62)) && Math.abs(np.y - y) < .3 && Math.abs(V.x * r.ux + V.z * r.uz) > 1.2) { if (P.flip && P.flip.t < .6) return bail(); return grind(r, t); } }
    const h = H(np.x, np.z); if (np.y > h) { p.copy(np); return; }
    const tb = trans(np.x, np.z); if (h - p.y > .3 && !tb) return bail(); land(h);
  }
  function endSpin() { const a = P.a, k = Math.round(a.spin / PI); if (k) { P.q.multiply(new THREE.Quaternion().setFromAxisAngle(UP, -k * PI)); P.off = wrap(a.spin - k * PI); if (k & 1) P.sw = !P.sw; } else P.off = a.spin; return Math.abs(k) * 180; }
  function scoreAir() { const a = P.a, deg = Math.abs(Math.round(a.spin / PI)) * 180; if (P.flip) { trick(P.flip.n, P.flip.pts); a.flips++; P.flip = null; } if (a.grab > .22) trick(a.from ? 'Method' : 'Indy', 150 + a.grab * 400); if (deg) trick(`${deg}`, deg * 1.6); const hi = a.top - a.y0; if (a.vert && hi > .7) trick(`Air ${hi.toFixed(1).replace('.', ',')} m`, hi * 160); else if (a.oll && !a.flips && !deg && !a.vert && a.t > .3) trick('Ollie', 60); return deg; }
  function land(h) {
    const a = P.a, { p, V, F, n } = P; const err = Math.abs(a.spin - Math.round(a.spin / PI) * PI); if (P.flip && P.flip.t < .62) { p.set(np.x, h, np.z); return bail('Flip pas fini !'); } if (err > 1.15) { p.set(np.x, h, np.z); return bail('Mal réceptionné !'); }
    const deg = scoreAir(); p.set(np.x, h, np.z); normal(p.x, p.z, n); const imp = -V.dot(n), s0 = Math.hypot(V.x, V.z); V.addScaledVector(n, -V.dot(n)); if (V.length() < s0 * .6) V.setLength(Math.max(.1, s0 * .6)); endSpin(); if (V.length() > .3) F.copy(V).normalize(); P.m = 'ground'; P.land = clamp(imp / 7, .25, 1); P.a = null; if (G0.combo) G0.combo.t = 0;
    audio.noise({ dur: .09, vol: .28 + P.land * .3, type: 'bandpass', f: 900 }); audio.tone({ f: 150, to: 60, type: 'sine', dur: .12, vol: .25 + P.land * .3 }); burst(p, 4 + P.land * 8, 0xd8c8b8, .9, .6);
  }
  const surRail = g => P.p.set(g.r.a[0] + g.r.ux * g.t, g.r.a[1] + g.r.p * g.t, g.r.a[2] + g.r.uz * g.t);
  function grind(r, t) {
    const { p, V } = P, d = Math.sign(V.x * r.ux + V.z * r.uz), n = GRINDS[dirKey()]; scoreAir(); endSpin(); P.off = wrap(P.off); P.m = 'grind'; P.g = { r, d, n, t: clamp(t, 0, r.l), s: clamp(Math.hypot(V.x, V.z), 4.6, 9), l: 0, slide: n === 'Boardslide' }; surRail(P.g); V.set(d * P.g.s * r.ux, 0, d * P.g.s * r.uz); P.F.set(d * r.ux, 0, d * r.uz); P.a = null; P.n.set(0, 1, 0); trick(n, 100); if (lecon === 3) apprendre(4); audio.tone({ f: 2100, to: 1700, type: 'triangle', dur: .18, vol: .14, verb: true }); audio.noise({ dur: .06, vol: .4, type: 'bandpass', f: 2500 });
  }
  function grinding(dt) {
    const g = P.g, { p, V } = P; g.s = clamp(g.s - dt * (.5 + g.d * g.r.p * 6), 4, 10); g.t += g.d * g.s * dt; surRail(g); g.l += g.s * dt; V.set(g.d * g.s * g.r.ux, 0, g.d * g.s * g.r.uz); if (G0.combo) { G0.combo.pts += g.s * dt * 110; G0.combo.t = 0; if (Math.random() < .2) showCombo(); } if (Math.random() < dt * 90) burst(p, 1, g.r.box ? 0xffc98a : 0xffd27a, 1, 1.6, V);
    P.crouch = keys.has('J') ? Math.min(1, P.crouch + dt * 3) : P.crouch; const end = g.t < 0 || g.t > g.r.l;
    if (end || T - P.jump < .05) { if (g.slide) P.off = wrap(P.off + PI / 2 * g.d * 0); const oll = !end; P.m = 'ground'; if (oll) ollie(); else { toAir(); P.V.y = 1.3; P.noGrind = .3; } }
  }
  // chute : le corps est simulé (chute.js), la planche part de son côté, puis on se relève sur place si le sol le permet
  function bailing(dt) {
    P.bail += dt; const c = P.corps, q = P.bp, v = P.bv; if (!P.leve) { const choc = c.pas(dt); if (choc > 1.6 && P.bail - (P.choc || -1) > .14) { P.choc = P.bail; audio.noise({ dur: .12, vol: Math.min(.5, choc * .09), type: 'lowpass', f: 600, to: 150 }); audio.tone({ f: 110, to: 45, type: 'sine', dur: .14, vol: Math.min(.5, choc * .09) }); burst(c.centre, 4, 0xfff0dd, .8, .7); } P.p.lerp(tv.copy(c.centre).setY(c.centre.y - .2), damp(dt, 9)); }
    v.y -= G * dt; q.addScaledVector(v, dt); const h = H(q.x, q.z); if (Math.abs(q.x) > LIM.x) { q.x = Math.sign(q.x) * LIM.x; v.x *= -.4; } if (Math.abs(q.z) > LIM.z) { q.z = Math.sign(q.z) * LIM.z; v.z *= -.4; } if (h - q.y > .35) { q.addScaledVector(v, -dt); v.x *= -.4; v.z *= -.4; } else if (q.y <= h) { if (v.y < -1.5) audio.noise({ dur: .05, vol: .2, type: 'bandpass', f: 1300 }); q.y = h; v.y = v.y < -1 ? -v.y * .32 : 0; const k = Math.exp(-dt * (P.bt > 4 ? .7 : 3.4)); v.x *= k; v.z *= k; P.bs *= Math.exp(-dt * 3); if (v.y === 0) { normal(q.x, q.z, n2); v.addScaledVector(n2, G * dt * n2.y * .8).setY(0); } } P.bl = Math.min(1, P.bl + dt * 1.9);
    if (!P.leve && P.bail > 1.25 && (c.calme > .35 || P.bail > 2.8)) relever();
    if (P.leve && (P.leve += dt / .8) >= 1) { P.leve = 0; P.corps = null; P.m = 'ground'; }
  }
  function relever() {
    const c = P.corps.centre, x = clamp(c.x, -LIM.x + 1, LIM.x - 1), z = clamp(c.z, -LIM.z + 1, LIM.z - 1), bon = (a, b) => !trans(a, b) && normal(a, b, n2).y > .92 && Math.abs(H(a, b) - H(x, z)) < .3; let f = P.F.clone().setY(0);
    if (bon(x, z) && bon(x + .5, z) && bon(x - .5, z) && bon(x, z + .5) && bon(x, z - .5)) P.p.set(x, H(x, z), z); else { P.p.copy(P.safe); P.p.y = H(P.p.x, P.p.z); f.copy(P.safeF).setY(0); const v = E('sk-voile'); ui.append(v); setTimeout(() => v.remove(), 700); P.corps.deplacer(P.p); P.bp.copy(P.p); }
    if (f.lengthSq() < .01) f.set(1, 0, 0); P.V.set(0, 0, 0); P.F.copy(f.normalize()); normal(P.p.x, P.p.z, P.n); basis(P.n, P.F, P.q); P.off = P.crouch = P.steer = P.land = 0; P.sw = false; P.pushing = false; P.leve = .001; P.g0 = P.corps.copie(); P.bp0 = P.bp.clone();
  }
  // premières minutes : une aide à la fois, puis plus rien
  const kb = (touche, doigt) => `<kbd>${tactile ? doigt : touche}</kbd>`, LECONS = [tactile ? 'Pose ton pouce à gauche pour avancer' : '<kbd>↑</kbd> pour pousser', `${kb('Espace', 'Sauter')} maintiens, puis lâche pour sauter`, `Saute, puis ${kb('F', 'Flip')} en l'air`, 'Saute sur une barre : la planche accroche toute seule'];
  function apprendre(n) { lecon = n; if (n >= LECONS.length) ecrire('skate:lecon', '1'); }
  function update(dt) {
    const N = Math.max(1, Math.ceil(dt * 120)), h = dt / N; for (let i = 0; i < N; i++) ({ ground, air, grind: grinding, bail: bailing })[P.m](h);
    if (lecon === 0 && P.V.length() > 3) apprendre(1); const tp = P.m === 'bail' ? '' : LECONS[lecon] || ''; if (tp !== P.tip) { P.tip = tp; tipEl.innerHTML = tp; }
  }

  /* ───────── Animation du personnage ───────── */
  const qt = new THREE.Quaternion(), qy = new THREE.Quaternion(), f2 = V3(), up2 = V3();
  function animate(dt) {
    const s = P.V.length(), a = P.a, sg = P.sw ? -1 : 1, feet = { F: V3(0, .105, .21), B: V3(0, .105, -.25), px: 0 }; let pose, pitch = 0, bz = 0, by = 0, lift = 0;
    P.land = Math.max(0, P.land - dt * 2.4); P.off -= clamp(P.off, -dt * 8, dt * 8);
    const A = (x, y, z) => V3(x, y, z);
    if (P.m === 'bail' && !P.leve) {
      K.position.set(0, 0, 0); K.quaternion.identity(); perso.g.position.set(0, 0, 0); perso.g.rotation.set(0, 0, 0); const e = P.bl * P.bl * (3 - 2 * P.bl); P.by = (P.by || 0) + P.bs * dt; basis(normal(P.bp.x, P.bp.z, up2), f2.set(0, 0, 1).applyQuaternion(P.q0).setY(0).normalize().applyAxisAngle(UP, P.by), qt); B.g.position.copy(P.bp); B.g.quaternion.copy(P.q0).slerp(qt, Math.min(1, P.bail * 3)); piv.rotation.set(0, 0, P.bt * e); piv.position.y = .07 + Math.sin(e * PI) * .06; for (const q of B.wheels) q.rotation.x += dt * 14; perso.articuler(dt, P.corps.J, { fly: clamp(1 - P.bail, 0, 1), aie: P.bail < .9 }); return;
    }
    if (P.m === 'bail') P.pushing = false;
    const debout = P.m === 'bail'; P.by = 0; perso.g.position.set(0, 0, 0); B.g.position.set(0, 0, 0); B.g.rotation.set(0, 0, 0);
    // orientation
    if (P.m === 'air') { if (a.vert) { const k = clamp(a.t / a.T, 0, 1), e = k * k * (3 - 2 * k); up2.copy(a.up); f2.copy(a.F0).applyAxisAngle(up2, a.turn * PI * e + a.spin); } else { if (P.V.y < 0) normal(P.p.x + P.V.x * .2, P.p.z + P.V.z * .2, up2); else up2.copy(UP); a.up.lerp(up2, damp(dt, 5)).normalize(); up2.copy(a.up); f2.set(P.V.x, 0, P.V.z); if (f2.lengthSq() < .05) f2.copy(P.F).setY(0); f2.normalize().addScaledVector(up2, -f2.dot(up2)).normalize().applyAxisAngle(up2, a.spin + P.off); } } else { up2.copy(P.n); f2.copy(P.F).applyAxisAngle(up2, P.off + (P.g?.slide ? PI / 2 : 0)); }
    basis(up2, f2, qt); P.q.slerp(qt, damp(dt, P.m === 'air' ? 26 : 20)); K.quaternion.copy(P.q); K.position.copy(P.p); const lean = P.m === 'ground' ? -P.steer * Math.min(1, s / 5) * .3 : 0; qy.setFromAxisAngle(V3(0, 0, 1), lean); K.quaternion.multiply(qy); perso.g.rotation.set(0, P.sw ? PI : 0, 0);
    // poses
    const wob = Math.sin(T * 7) * .012 * Math.min(1, s / 6), look = P.sw ? PI : 0, w = P.steer * sg;
    if (P.m === 'ground' || debout) {
      const steep = 1 - P.n.y, cr = Math.max(P.crouch, P.land * .85, steep * .55); pose = { hip: .86 - Math.min(1, s / 9) * .07 - cr * .32 + wob, lean: 0, twist: w * .35, aF: A(-.14 - cr * .12, .98 - cr * .28 + wob * 2, .46 + cr * .1), aB: A(-.08 - cr * .05, .98 - cr * .2, -.5 - cr * .12), look: look + P.steer * .4, wind: s };
      if (!P.pushing && s < .4) { pose.aF = A(-.12, .72, .24); pose.aB = A(-.1, .72, -.26); pose.hip = .89; }
      if (P.pushing) { P.push = (P.push + dt * 1.25) % 1; const q = P.push, fo = P.sw ? 'F' : 'B', o = P.sw ? -1 : 1; if (q < .72) { const k = q / .72, dn = Math.sin(k * PI), z = .2 - k * .75; feet[fo].set(-.21 * Math.min(1, dn * 2), .105 - .1 * Math.min(1, dn * 1.7), o * (k < .12 || k > .88 ? -.25 : z)); if (k > .75) feet[fo].y += (k - .75) * .5; pose.hip -= .09 * dn; pose.lean = .25 * dn * o; pose.twist += .5 * dn * o; pose.aF = A(-.2, .95, .35 - dn * .35 * o); pose.aB = A(-.05, .95, -.42 - dn * .12); } if (Math.abs(q - .22) < dt * .7) audio.noise({ dur: .09, vol: .1, type: 'bandpass', f: 600 }); } else P.push = .95;
    } else if (P.m === 'air') {
      const t = a.t, up = a.oll && !a.vert ? Math.max(0, 1 - Math.abs(t - .13) / .16) : 0; pitch = -up * .6; const tuck = clamp(1 - Math.abs(t - .34) / .42, .25, 1); pose = { hip: .84 - tuck * .26, lean: 0, twist: -a.w * .06 * sg, aF: A(-.2, 1.02 + tuck * .12, .62), aB: A(-.1, 1.12 + tuck * .12, -.62), look: look + (Math.abs(a.w) > 2 ? Math.sign(a.w) * .5 : 0), nod: .3, wind: 5, fly: clamp(-P.V.y / 8, -.3, .8) };
      if (P.flip) { const f = P.flip, e = f.t * f.t * (3 - 2 * f.t); bz = -f.z * PI * 2 * e * sg; by = f.y * PI * (f.z ? 2 : 1) * e; lift = Math.sin(Math.min(1, f.t) * PI); feet.F.y += lift * .2; feet.B.y += lift * .22; feet.F.x -= lift * .1; pose.hip -= lift * .06; pose.aF.y += lift * .15; }
      else if (keys.has('G') && a.t > .12) { pose.hip = .5; pose.aB = A(-.17, .16, .02); pose.aF = A(.15, 1.3, .55); pose.twist = -.3; bz = a.from ? .35 : 0; }
      if (P.V.y < -2) { const k = clamp((-P.V.y - 2) / 4, 0, 1) * (P.flip ? 0 : 1); pose.hip += k * .12; }
    } else { const g = P.g, n = g.n; pose = { hip: .68 + Math.sin(T * 9) * .015, lean: 0, twist: g.slide ? .7 * g.d * 0 : 0, aF: A(-.2, 1.12 + Math.sin(T * 8) * .05, .66), aB: A(-.1, 1.05 - Math.sin(T * 8) * .05, -.68), look: g.slide ? (P.sw ? PI + .9 : -PI / 2) : look, nod: .25, wind: g.s }; pitch = n === '5-0' ? -.3 : n === 'Nosegrind' ? .3 : 0; if (g.slide) pose.look = -PI / 2 + (P.sw ? PI : 0); }
    if (st === 'intro') { pose.look = -PI / 2; pose.nod = .02; pose.aF = A(-.16, .86, .3); pose.aB = A(-.06, .84, -.32); }
    piv.rotation.set(0, 0, 0); piv.rotation.order = 'YXZ'; piv.rotation.set(pitch, by, bz + P.steer * (P.m === 'ground' ? -.12 : 0)); piv.position.y = .07 + (P.flip ? Math.sin(P.flip.t * PI) * .04 : 0) - (P.m === 'grind' ? .045 : 0); const pf = -Math.tan(pitch) * sg; if (P.m === 'grind') { feet.F.y -= .045; feet.B.y -= .045; } feet.F.y += pf * feet.F.z; feet.B.y += pf * feet.B.z; if (P.m === 'air' && !P.flip) feet.px = pitch * sg;
    P.roll += s * dt / .028; for (const q of B.wheels) q.rotation.x = P.m === 'ground' ? P.roll : q.rotation.x + dt * 20; perso.pose(dt, pose, feet, P.m === 'air' ? 17 : 13);
    if (debout) { // entre la position au sol et la position debout
      const e = P.leve * P.leve * (3 - 2 * P.leve); K.updateMatrixWorld(true); const J = {}; for (const [n, q] of Object.entries(perso.J)) J[n] = P.g0[n].clone().lerp(perso.g.localToWorld(q.clone()), e); const pb = B.g.getWorldPosition(V3()), qb = B.g.getWorldQuaternion(new THREE.Quaternion()), k = Math.min(1, e * 1.7); K.position.set(0, 0, 0); K.quaternion.identity(); perso.g.rotation.set(0, 0, 0); B.g.position.copy(P.bp0).lerp(pb, k); B.g.quaternion.copy(P.q0).slerp(qb, k); piv.rotation.z = P.bt * (1 - k); perso.articuler(dt, J, {});
    }
  }
  const angLerp = (a, b, k) => a + wrap(b - a) * k;
  function camera(dt) {
    const c = sc.cam, p = P.p; let tx, ty, tz, lx, ly, lz, k = 7, fov = 58;
    if (st === 'intro' || st === 'load') { const a = Math.sin(T * .22) * .35, l = c.aspect > 1 ? 1.25 : 0; tx = p.x - l + Math.sin(a) * 3.6 + .5; tz = p.z + Math.cos(a) * 3.9; ty = 1.25; lx = p.x - l; ly = 1.12; lz = p.z; k = 3; fov = 46; if (c.aspect < 1) { ly = .35; tx += (p.x - tx) * .12; fov = 58; } if (T < .3) k = 99; }
    else {
      const s = P.V.length(), a = P.a, hx = P.m === 'bail' ? 0 : P.F.x, hz = P.m === 'bail' ? 0 : P.F.z, hl = Math.hypot(hx, hz); if (P.m !== 'air' && hl > .22) cam.yaw = angLerp(cam.yaw, Math.atan2(hx, hz), damp(dt, P.m === 'grind' ? 2 : 3.4)); const hi = a?.vert ? clamp((p.y - Math.max(0, a.y0)) / 3, 0, 1) : 0, dist = 3.7 + s * .09 + hi * 1.6, sx = Math.sin(cam.yaw), sz = Math.cos(cam.yaw);
      tx = p.x - sx * dist; tz = p.z - sz * dist; ty = p.y + 1.6 - hi * 1.2; if (P.m === 'grind') { tx += sz * 1.6; tz -= sx * 1.6; ty -= .35; } lx = p.x + sx * 1.4 * (1 - hi); lz = p.z + sz * 1.4 * (1 - hi); ly = p.y + .95; fov = (c.aspect < 1 ? 70 : 60) + s * 1.5;
      tx = clamp(tx, -LIM.x, LIM.x); tz = clamp(tz, -LIM.z, LIM.z); ty = Math.max(ty, H(tx, tz) + .7);
    }
    const e = damp(dt, k); cam.p.x += (tx - cam.p.x) * e; cam.p.z += (tz - cam.p.z) * e; cam.p.y += (ty - cam.p.y) * damp(dt, k * .75); cam.l.x += (lx - cam.l.x) * damp(dt, 14); cam.l.y += (ly - cam.l.y) * damp(dt, 10); cam.l.z += (lz - cam.l.z) * damp(dt, 14); cam.p.y = Math.max(cam.p.y, H(cam.p.x, cam.p.z) + .35); c.position.copy(cam.p); c.lookAt(cam.l); cam.fov += (fov - cam.fov) * damp(dt, 4); c.fov = cam.fov; c.updateProjectionMatrix();
  }
  function frame(raw) {
    if (st === 'pause') return; const dt = Math.min(.05, raw); T += dt; if (st === 'play') update(dt); animate(dt); camera(dt);
    const A = parts.geo.attributes.position; parts.a.forEach((q, i) => { if (q.l > 0) { q.l -= dt; q.v.y -= 7 * dt; q.p.addScaledVector(q.v, dt); if (q.l <= 0) q.p.y = -99; A.setXYZ(i, q.p.x, q.p.y, q.p.z); } }); A.needsUpdate = true;
    sc.follow(P.p); sc.dome.material.uniforms.t.value = T; const s = P.V.length(); snd?.set(st === 'play' && P.m === 'ground' ? Math.min(1, s / 8) : 0, st === 'play' && P.m === 'grind' ? 1 : 0, s);
  }
  function loop(t) { raf = requestAnimationFrame(loop); const raw = Math.max(0, (t - last) / 1000); last = t; frame(raw); sc.R.render(sc.S, sc.cam); if (raw > .005 && raw < .05) { avg += (raw - avg) * .02; if (avg > .023 && ++slowN > 80 && sc.R.getPixelRatio() > .8) { sc.R.setPixelRatio(Math.max(.75, sc.R.getPixelRatio() * .78)); slowN = 0; } } }

  /* ───────── Écrans ───────── */
  const setSt = s => { st = s; ui.dataset.st = s; };
  function intro() {
    seq?.stop(); snd?.set(0, 0); keys.clear(); setSt('intro'); const D = tactile
      ? [['Joystick', 'avancer, tourner, tournoyer en l\'air'], [`<kbd>Sauter</kbd>`, 'maintiens, puis lâche'], ['<kbd>Flip</kbd>', 'en l\'air, avec une direction'], ['<kbd>Grab</kbd>', 'en l\'air, maintiens']]
      : [['<kbd>↑</kbd><kbd>↓</kbd>', 'pousser, freiner'], ['<kbd>←</kbd><kbd>→</kbd>', 'tourner, et tournoyer en l\'air'], ['<kbd>Espace</kbd>', 'maintiens, puis lâche'], ['<kbd>F</kbd>', 'flip en l\'air, avec une flèche'], ['<kbd>G</kbd>', 'attraper la planche en l\'air'], ['<kbd>R</kbd>', 'revenir au départ']];
    const c = E('carte', `<h2>Patatras</h2><dl>${D.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${record ? `<p class="record">Meilleur enchaînement : ${nf(record)}</p>` : ''}<p class="go">${bouton('Space', 'Jouer', 'Espace', 1)}</p>`);
    panel.replaceChildren(c);
  }
  function begin() { audio.unlock(); reset(); keys.clear(); setSt('play'); panel.replaceChildren(); seq?.stop(); seq = music(); seq.start(); snd ||= rolling(); }
  function pause() { if (st !== 'play') return; setSt('pause'); seq?.stop(); keys.clear(); snd?.set(0, 0); panel.replaceChildren(E('carte', `<h2>Pause</h2><p>${nf(G0.score)} points</p>${record ? `<p class="record">Meilleur enchaînement : ${nf(record)}</p>` : ''}<p class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${bouton('KeyR', 'Revenir au départ', 'R')}${bouton('Escape', 'La Récré', 'Échap')}</p>`)); }
  function resume() { setSt('play'); panel.replaceChildren(); last = performance.now(); seq?.start(); }
  function depart() { G0.combo = null; comboEl.replaceChildren(); P.a = P.g = P.flip = null; P.safe.set(START.x, 0, START.z); P.safeF.set(1, 0, 0); respawn(); cam.yaw = START.yaw; }

  /* ───────── Son ───────── */
  function rolling() {
    if (!audio.ctx) return null; const c = audio.ctx, mk = (type, f, q) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = audio.noiseBuf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(audio.sfx); s.start(); return { s, b, g }; }, r = mk('bandpass', 420, .7), g = mk('bandpass', 3100, 2.4);
    return { set(a, b, v = 0) { const t = c.currentTime; r.g.gain.setTargetAtTime(a * .2, t, .04); r.b.frequency.setTargetAtTime(260 + v * 75, t, .05); g.g.gain.setTargetAtTime(b * .22, t, .02); }, stop() { r.s.stop(); g.s.stop(); r.g.disconnect(); g.g.disconnect(); } };
  }
  function music() { // surf-punk au médiator
    if (!audio.ctx) return { start() { }, stop() { } }; const c = audio.ctx, bus = audio.bus(.6, audio.music), ws = c.createWaveShaper(), lp = c.createBiquadFilter(), gg = c.createGain(), cu = new Float32Array(512); for (let i = 0; i < 512; i++) cu[i] = Math.tanh((i / 256 - 1) * 5); ws.curve = cu; lp.type = 'lowpass'; lp.frequency.value = 3000; gg.gain.value = .15; ws.connect(lp).connect(gg).connect(bus);
    const CH = [[40, 40, 43, 45], [40, 40, 47, 45], [45, 45, 43, 40], [36, 38, 40, 40]], LD = [76, 0, 79, 76, 0, 74, 71, 0, 74, 0, 76, 0, 71, 69, 67, 0, 76, 0, 79, 83, 0, 81, 79, 0, 76, 74, 71, 74, 76, 0, 0, 0], v = (f, t, d, vol) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ws); o.start(t); o.stop(t + d + .02); };
    return new Sequencer(172, 2, (n, t) => { const s = n % 8, bar = n >> 3, part = (bar >> 3) % 3, r = CH[(bar >> 2) % 4][bar % 4]; if (s % 4 === 0 || s === 3) audio.tone({ f: 130, to: 44, type: 'sine', dur: .14, vol: .5, t, bus }); if (s % 4 === 2) { audio.noise({ dur: .13, vol: .24, type: 'bandpass', f: 1900, t, bus }); audio.tone({ f: 210, to: 140, type: 'triangle', dur: .08, vol: .2, t, bus }); } audio.noise({ dur: part === 1 ? .09 : .03, vol: .06, f: 7500, t, bus }); audio.tone({ f: midi(r + (s === 6 ? 7 : 0)), type: 'triangle', dur: .16, vol: .34, t, bus }); const mute = part === 0 && s % 4 !== 0; for (const k of [0, 7, 12]) v(midi(r + k), t, mute ? .07 : .17, .3); if (part) { const m = LD[n % 32]; if (m) audio.pluck(midi(m), { vol: .3, t, bus, bright: .85, dur: 1 }); } });
  }

  /* ───────── Clavier ───────── */
  const MAP = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', ArrowDown: 'D', KeyS: 'D', Space: 'J', KeyG: 'G' };
  let over = false; const quit = r => { if (over) return; over = true; bank(); seq?.stop(); setSt('over'); done(r); };
  const kd = e => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault(); if (e.repeat) return;
    if (st === 'play') { if (e.code === 'KeyF' || e.code === 'KeyX') { if (P.m === 'air') P.flip ? P.a.queue = dirKey() || 'L' : startFlip(dirKey()); } else if (e.code === 'Escape' || e.code === 'KeyP') pause(); else if (e.code === 'KeyR') depart(); else if (MAP[e.code]) keys.add(MAP[e.code]); return; }
    if (e.code === 'Space' || e.code === 'Enter') { if (st === 'intro') { audio.ok(); begin(); } else if (st === 'pause') resume(); }
    else if (st === 'pause' && e.code === 'KeyP') resume(); else if (st === 'pause' && e.code === 'KeyR') { depart(); resume(); }
    else if (e.code === 'Escape' && (st === 'intro' || st === 'pause')) quit({});
  };
  const ku = e => { const k = MAP[e.code]; if (!k) return; if (k === 'J' && keys.has('J') && st === 'play') P.jump = T; keys.delete(k); };
  const vis = {}; addEventListener('keydown', kd); addEventListener('keyup', ku);
  return {
    bilan: () => ({ score: G0.score, libre: true }), etat: () => st, pause, reprendre: resume, sonNeuf() { seq?.stop(); snd = null; seq = music(); if (st === 'play') { seq.start(); snd = rolling(); } },
    destroy() { dead = true; cancelAnimationFrame(raf); seq?.stop(); snd?.stop(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); sc?.destroy(); },
    dbg: { vis, keys, begin, startFlip: k => P.m === 'air' && !P.flip && startFlip(k), jump() { P.jump = T; keys.delete('J'); }, get P() { return P; }, get G() { return G0; }, get st() { return st; }, get sc() { return sc; }, perso: () => perso, stop() { cancelAnimationFrame(raf); }, sim(sec, bot) { cancelAnimationFrame(raf); for (let i = 0; i < sec * 60 && st === 'play'; i++) { if (bot?.(P, keys) === true) break; frame(1 / 60); } sc.R.render(sc.S, sc.cam); return { st, m: P.m, p: P.p.toArray().map(v => +v.toFixed(2)), v: +P.V.length().toFixed(2), score: Math.round(G0.score), combo: G0.combo?.it }; }, go() { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); } },
  };
}
