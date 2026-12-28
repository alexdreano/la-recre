// « Patatras » : ride libre. Physique, figures, poses, caméra et interface.
import { audio, lire, ecrire } from './son.js';
import { THREE, H, normal, trans, obstacle, LIM, RAILS, ILOTS } from './plan.js';
import { creerScene, NOMS as MOMENTS } from './scene.js';
import { Animal } from './perso.js';
import { creerPlanche } from './planche.js';
import { Chute } from './chute.js';
import { creerMusique, creerBruits } from './musique.js';
import { E, bouton } from './cadre.js';
import { creerFinesse } from '../../commun/rendu/finesse.js';
import { preparerMatieres } from '../../commun/rendu/preparer.js';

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

const PL = '<svg viewBox="0 0 32 32"><g transform="rotate(-24 16 16)"><path d="M3 12.500q2.500 3.500 6 3.500h14q3.500 0 6-3.500" fill="none" stroke="#ffb36a" stroke-width="4.200" stroke-linecap="round"/><path d="M4.500 12.200q2 2 4.500 2h14q2.500 0 4.500-2" fill="none" stroke="#ffe0b0" stroke-width="1.300" stroke-linecap="round"/><circle cx="10" cy="21" r="3.300" fill="#5cd0b4"/><circle cx="22" cy="21" r="3.300" fill="#5cd0b4"/><circle cx="9.300" cy="20.200" r="1.100" fill="#fff"/><circle cx="21.300" cy="20.200" r="1.100" fill="#fff"/></g></svg>', ET = '<svg viewBox="0 0 32 32"><path d="M16 3.500l3.700 7.800 8.500 1.100-6.200 5.900 1.600 8.500L16 22.700l-7.600 4.100L10 18.300l-6.200-5.900 8.500-1.100z" fill="#ffc94f" stroke="#e8963c" stroke-width="1.500" stroke-linejoin="round"/><path d="M12.500 12.500l-3.800.600" stroke="#fff3cf" stroke-width="1.800" stroke-linecap="round"/></svg>';
const CIELS = { matin: ['Matin', '<circle cx="24" cy="25" r="8" fill="#fff3c4"/><path d="M7 37q3-9 11-6 4-6 11-1 9-2 12 7z" fill="#fff"/>'], couchant: ['Couchant', '<circle cx="24" cy="29" r="10" fill="#fff0c0"/><path d="M0 34q12-6 24-1t24-1v16H0z" fill="#7a4fa0"/>'], soir: ['Soir', '<path d="M29 10a11 11 0 1 0 8 17A12 12 0 0 1 29 10z" fill="#fff0c0"/><circle cx="12" cy="14" r="1.600" fill="#fff"/><circle cx="38" cy="38" r="1.400" fill="#fff"/><circle cx="14" cy="37" r="3" fill="#ff9f6a"/>'] };

export function start(root, { best = 0, garder, tactile, done }) {
  const ui = E('jeu skate', `<div class="sk-tab"><div class="capsule sk-score">${PL}<b>0</b></div><div class="capsule sk-rec">${ET}<b></b></div></div><div class="sk-combo"><div class="sk-fig"></div><b class="capsule"></b></div><div class="sk-pop"></div><div class="sk-tip"></div><div class="panneau"></div><div class="charge">On sort la planche…</div>`);
  root.append(ui); const $ = s => ui.querySelector(s), scEl = $('.sk-score b'), recEl = $('.sk-rec'), comboEl = $('.sk-combo'), figEl = $('.sk-fig'), ptsEl = $('.sk-combo>b'), panel = $('.panneau'), popEl = $('.sk-pop'), tipEl = $('.sk-tip');
  let sc, fx, st = 'load', raf = 0, last = 0, dead = false, T = 0, record = best, lecon = lire('skate:lecon') ? 9 : 0, joie = 0, vu = 0, fin = 0;
  const keys = new Set(), mus = creerMusique(), bru = creerBruits(); let K, B, piv, perso, P, cam;
  let moment = MOMENTS[(1 + (+lire('skate:moment') || 0)) % 3]; ecrire('skate:moment', String(((+lire('skate:moment') || 0) + 1) % 3)); mus.air(moment); bru.ton(moment); // le couchant d'abord, puis chaque visite a son heure

  creerScene(root, tactile).then(s => { if (dead) return s.destroy(); sc = s; fx = s.fx; sc.moment_(moment, true); build(); reset(); intro(); fx.etincelles(V3(0, -9, 0), V3(), 1); preparerMatieres(sc.R, sc.S, sc.cam); $('.charge').classList.add('parti'); setTimeout(() => $('.charge')?.remove(), 600); last = performance.now(); raf = requestAnimationFrame(loop); })
    .catch(e => { console.error(e); if (dead) return; $('.charge').textContent = "Impossible d'afficher la 3D sur cet appareil."; setTimeout(() => !dead && done({ error: true }), 2500); });

  function build() { // un animal tiré au hasard à chaque visite
    K = new THREE.Group(); sc.S.add(K); B = creerPlanche(); piv = new THREE.Group(); piv.position.y = .07; B.g.remove(B.inner); B.inner.position.y = -.07; piv.add(B.inner); B.g.add(piv); K.add(B.g); perso = new Animal(undefined, sc.S); K.add(perso.g);
  }
  function reset() {
    P = { m: 'ground', p: V3(START.x, 0, START.z), V: V3(), F: V3(Math.sin(START.yaw), 0, Math.cos(START.yaw)), n: V3(0, 1, 0), q: new THREE.Quaternion(), off: 0, sw: false, steer: 0, crouch: 0, land: 0, push: 0, pushing: false, jump: -9, a: null, g: null, flip: null, bail: 0, safe: V3(START.x, 0, START.z), safeF: V3(1, 0, 0), roll: 0, noGrind: 0 };
    basis(P.n, P.F, P.q); cam = { yaw: START.yaw, p: V3(START.x - 5, 2, START.z), l: V3(START.x, 1, START.z), fov: 62 };
    G0 = { score: 0, combo: null }; vu = joie = 0; hud(); vider(); tipEl.replaceChildren(); P.tip = ''; for (const o of [perso.g, B.g]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); }
  }
  let G0 = {};
  const hud = () => { scEl.textContent = nf(vu); recEl.hidden = !record; recEl.lastChild.textContent = nf(record); };
  const pop = (t, c = '') => { const e = E('p ' + c, t); popEl.replaceChildren(e); setTimeout(() => e.remove(), 1700); };
  const rebond = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };

  /* ───────── Combo ───────── */
  const vider = () => { clearTimeout(fin); comboEl.className = 'sk-combo'; figEl.replaceChildren(); ptsEl.textContent = ''; };
  function compter() { const c = G0.combo; if (c) ptsEl.innerHTML = `${nf(c.pts)}${c.it.length > 1 ? `<i>× ${c.it.length}</i>` : ''}`; }
  function trick(n, pts) {
    if (!G0.combo) vider(); const c = G0.combo ||= { it: [], pts: 0, t: 0 }; c.it.push(n); c.pts += pts; c.t = 0; const e = E('fig', n, 'span'); e.style.setProperty('--n', c.it.length % 5); figEl.append(e); while (figEl.children.length > (innerWidth < 600 ? 3 : 5)) figEl.firstChild.remove(); comboEl.classList.add('on'); compter(); rebond(ptsEl, 'saute'); bru.figure(c.it.length);
  }
  function fermer(c) { comboEl.className = 'sk-combo on ' + c; clearTimeout(fin); fin = setTimeout(vider, c === 'perdu' ? 650 : 1250); }
  function bank() {
    const c = G0.combo; if (!c) return; const v = c.pts * c.it.length; G0.score += v; G0.combo = null; bru.gagne(c.it.length, v); if (st === 'play' && fx) { if (v >= 500) { joie = v >= 1500 ? 1.7 : 1.1; fx.etoiles(P.p, Math.min(16, 6 + v / 300 | 0)); } }
    if (v > record) { if (record && v >= 1000) { pop('Record !<small>Ton meilleur enchaînement</small>', 'good'); bru.record(); } record = Math.round(v); garder(record); rebond(recEl, 'saute'); } ptsEl.textContent = `+${nf(v)}`; fermer('gagne'); rebond(scEl.parentNode, 'saute'); hud();
  }

  /* ───────── Physique ───────── */
  const dirKey = () => keys.has('U') ? 'U' : keys.has('D') ? 'D' : keys.has('L') ? 'L' : keys.has('R') ? 'R' : '';
  const toAir = (o = {}) => { P.m = 'air'; P.g = null; P.a = { t: 0, spin: 0, w: 0, y0: P.p.y, top: P.p.y, from: null, flips: 0, grab: 0, up: P.n.clone(), ...o }; };
  function ollie() {
    const c = P.crouch; P.jump = -9; P.V.addScaledVector(V3().copy(P.n).lerp(UP, .6).normalize(), POP + c * 1.1); P.crouch = 0; toAir({ oll: 1 }); P.p.y += .02; P.noGrind = .12; if (lecon === 1) apprendre(2);
    bru.pop(c); fx.poussiere(P.p, .6, 5);
  }
  function lip(tr) { // décollage au bord d'une courbe
    const jump = keys.has('J') || T - P.jump < .3, o = tr.o, al = V3(-o.z, 0, o.x), s = P.V.length(), va = P.V.dot(al); if (tr.k === 'bowl' && !jump) { P.V.copy(o).multiplyScalar(Math.max(3, s * .7)).addScaledVector(al, va * .7); P.V.y = 1.7; P.p.addScaledVector(o, .12); P.p.y = .1; toAir({ up: V3(0, 1, 0) }); P.noGrind = .3; return; }
    const F0 = P.F.clone(), n = P.n.clone(), vy = clamp(P.V.y + (jump ? 2.3 + P.crouch : .4), 2.4, 8.6); P.V.copy(al).multiplyScalar(clamp(va * .7, -3, 3)).addScaledVector(o, -.42); P.V.y = vy; P.crouch = 0; P.jump = -9; P.p.addScaledVector(o, -.05);
    toAir({ from: tr.k, vert: true, F0, up: n, T: 2 * vy / G + .06, turn: va > 0 ? -1 : 1, oll: jump ? 1 : 0 }); P.noGrind = .3; bru.envol();
  }
  function bail(why) {
    if (P.m === 'bail') return; const v = P.V.clone(); K.updateMatrixWorld(true); const J = {}; for (const [n, q] of Object.entries(perso.J)) J[n] = perso.g.localToWorld(q.clone());
    P.m = 'bail'; P.bail = 0; P.leve = 0; P.flip = null; P.g = null; P.corps = new Chute(J, v); P.q0 = B.g.getWorldQuaternion(new THREE.Quaternion()); P.bp = P.p.clone(); P.bv = v.clone().multiplyScalar(rnd(.75, 1.1)).add(V3(rnd(-.8, .8), 0, rnd(-.8, .8))); P.bv.y = Math.max(1.2, v.y * .3 + rnd(1, 2)); P.bs = rnd(2, 5) * (Math.random() < .5 ? -1 : 1); P.bl = 0; P.bt = Math.random() < .55 ? PI : 2 * PI; if (G0.combo) { fermer('perdu'); G0.combo = null; } pop(why || ['Patatras !', 'Oups !', 'Badaboum !', 'Boing !'][Math.random() * 4 | 0], 'bad');
    bru.chute(); fx.poussiere(P.p, 1.3, 14, '#ffe9d8', v); fx.petales(P.p, v, 8);
  }
  function respawn() { P.m = 'ground'; P.p.copy(P.safe); P.p.y = H(P.p.x, P.p.z); P.V.set(0, 0, 0); P.F.copy(P.safeF).setY(0).normalize(); normal(P.p.x, P.p.z, P.n); basis(P.n, P.F, P.q); P.off = 0; P.sw = false; P.crouch = 0; perso.g.position.set(0, 0, 0); perso.g.rotation.set(0, 0, 0); B.g.position.set(0, 0, 0); B.g.rotation.set(0, 0, 0); }
  // choc contre un obstacle : on glisse le long s'il est doux, on tombe s'il est violent
  const mur = V3(), choc = (q, y, dt) => {
    let fort = 0; for (let i = 0; i < 2 && obstacle(q.x, y, q.z, P.V, mur); i++) { const v = P.V.x * mur.x + P.V.z * mur.z; fort = Math.max(fort, v); q.addScaledVector(mur, -v * dt); P.V.addScaledVector(mur, -v * 1.25); }
    q.x = clamp(q.x, -LIM.x, LIM.x); q.z = clamp(q.z, -LIM.z, LIM.z); if (fort > 1.2) bru.choc(fort); return fort;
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
    if (rise > (tr || tb ? 4.6 : 1.3) * d + .06) { if (s > 5) return bail(); V.multiplyScalar(-.3); bru.choc(3); return; }
    const by = p.y + V.y * dt - .5 * G * dt * dt; if (h < by - .012 && !tb) { p.copy(np); p.y = Math.max(by, h); return toAir(); }
    p.set(np.x, h, np.z); normal(p.x, p.z, n2); s = V.length(); V.addScaledVector(n2, -V.dot(n2)); if (s > .01 && V.lengthSq() > 1e-6) V.setLength(s); n.copy(n2);
    if (flat && !tr && Math.abs(p.x) < LIM.x - 6 && Math.abs(p.z) < LIM.z - 4 && s > 1.5 && H(p.x, p.z) === 0 && (P.safeT = (P.safeT || 0) + dt) > .7) { P.safeT = 0; P.safe.copy(p); P.safeF.copy(F); }
    const c = G0.combo; if (c && (c.t += dt) > .75) bank();
  }
  function startFlip(k) { if (lecon === 2) apprendre(3); const f = FLIPS[k] || FLIPS.L; P.flip = { ...f, t: 0, d: k === 'U' ? .56 : .46 }; P.a.queue = null; bru.flip(); }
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
    bru.pose(P.land); fx.poussiere(p, .6 + P.land * .7, 4 + P.land * 9 | 0);
  }
  const surRail = g => P.p.set(g.r.a[0] + g.r.ux * g.t, g.r.a[1] + g.r.p * g.t, g.r.a[2] + g.r.uz * g.t);
  function grind(r, t) {
    const { p, V } = P, d = Math.sign(V.x * r.ux + V.z * r.uz), n = GRINDS[dirKey()]; scoreAir(); endSpin(); P.off = wrap(P.off); P.m = 'grind'; P.g = { r, d, n, t: clamp(t, 0, r.l), s: clamp(Math.hypot(V.x, V.z), 4.6, 9), l: 0, slide: n === 'Boardslide' }; surRail(P.g); V.set(d * P.g.s * r.ux, 0, d * P.g.s * r.uz); P.F.set(d * r.ux, 0, d * r.uz); P.a = null; P.n.set(0, 1, 0); trick(n, 100); if (lecon === 3) apprendre(4); bru.accroche(r.box);
  }
  function grinding(dt) {
    const g = P.g, { p, V } = P; g.s = clamp(g.s - dt * (.5 + g.d * g.r.p * 6), 4, 10); g.t += g.d * g.s * dt; surRail(g); g.l += g.s * dt; V.set(g.d * g.s * g.r.ux, 0, g.d * g.s * g.r.uz); if (G0.combo) { G0.combo.pts += g.s * dt * 110; G0.combo.t = 0; if (Math.random() < .2) compter(); } if (Math.random() < dt * (g.r.box ? 40 : 80)) fx.etincelles(p, V);
    P.crouch = keys.has('J') ? Math.min(1, P.crouch + dt * 3) : P.crouch; const end = g.t < 0 || g.t > g.r.l;
    if (end || T - P.jump < .05) { if (g.slide) P.off = wrap(P.off + PI / 2 * g.d * 0); const oll = !end; P.m = 'ground'; if (oll) ollie(); else { toAir(); P.V.y = 1.3; P.noGrind = .3; } }
  }
  // chute : le corps est simulé (chute.js), la planche part de son côté, puis on se relève sur place si le sol le permet
  function bailing(dt) {
    P.bail += dt; const c = P.corps, q = P.bp, v = P.bv; if (!P.leve) { const choc = c.pas(dt); if (choc > 1.6 && P.bail - (P.choc || -1) > .14) { P.choc = P.bail; bru.rebond(choc); fx.poussiere(tv.copy(c.centre).setY(H(c.centre.x, c.centre.z)), .8, 5); } P.p.lerp(tv.copy(c.centre).setY(c.centre.y - .2), damp(dt, 9)); }
    v.y -= G * dt; q.addScaledVector(v, dt); const h = H(q.x, q.z); if (Math.abs(q.x) > LIM.x) { q.x = Math.sign(q.x) * LIM.x; v.x *= -.4; } if (Math.abs(q.z) > LIM.z) { q.z = Math.sign(q.z) * LIM.z; v.z *= -.4; } for (const i of ILOTS) { const x = q.x - i.x, z = q.z - i.z, l = Math.hypot(x, z) || 1; if (l < i.r + .2) { q.x = i.x + x / l * (i.r + .2); q.z = i.z + z / l * (i.r + .2); v.x *= -.4; v.z *= -.4; } } if (h - q.y > .35) { q.addScaledVector(v, -dt); v.x *= -.4; v.z *= -.4; } else if (q.y <= h) { if (v.y < -1.5) bru.joint(6, true); q.y = h; v.y = v.y < -1 ? -v.y * .32 : 0; const k = Math.exp(-dt * (P.bt > 4 ? .7 : 3.4)); v.x *= k; v.z *= k; P.bs *= Math.exp(-dt * 3); if (v.y === 0) { normal(q.x, q.z, n2); v.addScaledVector(n2, G * dt * n2.y * .8).setY(0); } } P.bl = Math.min(1, P.bl + dt * 1.9);
    if (!P.leve && P.bail > 1.25 && (c.calme > .35 || P.bail > 2.8)) relever();
    if (P.leve && (P.leve += dt / .8) >= 1) { P.leve = 0; P.corps = null; P.m = 'ground'; }
  }
  function relever() {
    const c = P.corps.centre, x = clamp(c.x, -LIM.x + 1, LIM.x - 1), z = clamp(c.z, -LIM.z + 1, LIM.z - 1), bon = (a, b) => !trans(a, b) && !ILOTS.some(i => Math.hypot(a - i.x, b - i.z) < i.r + .3) && normal(a, b, n2).y > .92 && Math.abs(H(a, b) - H(x, z)) < .3; let f = P.F.clone().setY(0);
    if (bon(x, z) && bon(x + .5, z) && bon(x - .5, z) && bon(x, z + .5) && bon(x, z - .5)) P.p.set(x, H(x, z), z); else { P.p.copy(P.safe); P.p.y = H(P.p.x, P.p.z); f.copy(P.safeF).setY(0); const v = E('sk-voile'); ui.append(v); setTimeout(() => v.remove(), 700); P.corps.deplacer(P.p); P.bp.copy(P.p); }
    if (f.lengthSq() < .01) f.set(1, 0, 0); P.V.set(0, 0, 0); P.F.copy(f.normalize()); normal(P.p.x, P.p.z, P.n); basis(P.n, P.F, P.q); P.off = P.crouch = P.steer = P.land = 0; P.sw = false; P.pushing = false; P.leve = .001; bru.debout(); P.g0 = P.corps.copie(); P.bp0 = P.bp.clone();
  }
  // premières minutes : une aide à la fois, puis plus rien
  const kb = (touche, doigt) => `<kbd>${tactile ? doigt : touche}</kbd>`, LECONS = [tactile ? 'Pose ton pouce à gauche pour avancer' : '<kbd>↑</kbd> pour pousser', `${kb('Espace', 'Sauter')} maintiens, puis lâche pour sauter`, `Saute, puis ${kb('F', 'Flip')} en l'air`, 'Saute sur une barre : la planche accroche toute seule'];
  function apprendre(n) { lecon = n; if (n >= LECONS.length) ecrire('skate:lecon', '1'); }
  function update(dt) {
    const N = Math.max(1, Math.ceil(dt * 120)), h = dt / N; for (let i = 0; i < N; i++) ({ ground, air, grind: grinding, bail: bailing })[P.m](h);
    if (lecon === 0 && P.V.length() > 3) apprendre(1); const tp = P.m === 'bail' ? '' : LECONS[lecon] || ''; if (tp !== P.tip) { P.tip = tp; tipEl.innerHTML = tp; }
  }

  /* ───────── Poses de l'animal ───────── */
  const qt = new THREE.Quaternion(), qy = new THREE.Quaternion(), f2 = V3(), up2 = V3(), A = V3;
  const orbite = dt => { if ((P.et = (P.et || 0) - dt) > 0) return; P.et = .13; const a = T * 6, t = perso.tete.getWorldPosition(tv); fx.un({ x: t.x + Math.cos(a) * .36, y: t.y + .3, z: t.z + Math.sin(a) * .36, vx: -Math.sin(a) * .8, vz: Math.cos(a) * .8, vy: .1, v: .5, t: .13, k: 1, va: 3, c: ['#ffd45e', '#ff9fc0', '#9fe8d8'][Math.random() * 3 | 0], f: .5 }); };
  function animate(dt) {
    const s = P.V.length(), a = P.a, sg = P.sw ? -1 : 1, feet = { F: A(0, .105, .21), B: A(0, .105, -.25), px: 0, rF: 0, rB: 0 }; let pose, pitch = 0, bz = 0, by = 0;
    P.land = Math.max(0, P.land - dt * 2.4); P.off -= clamp(P.off, -dt * 8, dt * 8); joie = Math.max(0, joie - dt);
    if (P.m === 'bail' && !P.leve) {
      K.position.set(0, 0, 0); K.quaternion.identity(); perso.g.position.set(0, 0, 0); perso.g.rotation.set(0, 0, 0); const e = P.bl * P.bl * (3 - 2 * P.bl); P.by = (P.by || 0) + P.bs * dt; basis(normal(P.bp.x, P.bp.z, up2), f2.set(0, 0, 1).applyQuaternion(P.q0).setY(0).normalize().applyAxisAngle(UP, P.by), qt); B.g.position.copy(P.bp); B.g.quaternion.copy(P.q0).slerp(qt, Math.min(1, P.bail * 3)); piv.rotation.set(0, 0, P.bt * e); piv.position.y = .07 + Math.sin(e * PI) * .06; for (const q of B.wheels) q.rotation.x += dt * 14;
      perso.articuler(dt, P.corps.J, { humeur: P.bail < .55 ? 'surpris' : 'etourdi' }); perso.suivre(dt); if (P.bail > .55) orbite(dt); return;
    }
    if (P.m === 'bail') P.pushing = false;
    const debout = P.m === 'bail'; P.by = 0; perso.g.position.set(0, 0, 0); B.g.position.set(0, 0, 0); B.g.rotation.set(0, 0, 0);
    // orientation
    if (P.m === 'air') { if (a.vert) { const k = clamp(a.t / a.T, 0, 1), e = k * k * (3 - 2 * k); up2.copy(a.up); f2.copy(a.F0).applyAxisAngle(up2, a.turn * PI * e + a.spin); } else { if (P.V.y < 0) normal(P.p.x + P.V.x * .2, P.p.z + P.V.z * .2, up2); else up2.copy(UP); a.up.lerp(up2, damp(dt, 5)).normalize(); up2.copy(a.up); f2.set(P.V.x, 0, P.V.z); if (f2.lengthSq() < .05) f2.copy(P.F).setY(0); f2.normalize().addScaledVector(up2, -f2.dot(up2)).normalize().applyAxisAngle(up2, a.spin + P.off); } } else { up2.copy(P.n); f2.copy(P.F).applyAxisAngle(up2, P.off + (P.g?.slide ? PI / 2 * sg : 0)); }
    basis(up2, f2, qt); P.q.slerp(qt, damp(dt, P.m === 'air' ? 26 : 20)); K.quaternion.copy(P.q); K.position.copy(P.p); const lean = P.m === 'ground' ? -P.steer * Math.min(1, s / 5) * .3 : 0; qy.setFromAxisAngle(V3(0, 0, 1), lean); K.quaternion.multiply(qy); perso.g.rotation.set(0, P.sw ? PI : 0, 0);
    // regard : 0 vers l'avant de la planche, -PI/2 droit devant le ventre, -PI vers l'arrière
    const wob = Math.sin(T * 7) * .008 * Math.min(1, s / 6), look = P.sw ? -PI + .25 : -.25, w = P.steer * sg, vite = Math.min(1, s / 9);
    if (P.m === 'ground' || debout) {
      const steep = 1 - P.n.y, cr = Math.max(P.crouch, P.land * .9, steep * .55); pose = { hip: .42 - vite * .05 - cr * .2 + wob, twist: w * .45 + .12 * sg * vite, pen: vite * .1, roul: -P.steer * .16, aF: A(-.05 - cr * .06, -.03 - cr * .02 + wob * 2 + Math.abs(w) * .06, .3), aB: A(.02 + vite * .05, .02 + cr * .05 - wob * 2 + Math.abs(w) * .06, -.31), look: look + P.steer * .45, nod: .03 + cr * .1, ecrase: P.land * P.land * .3 + P.crouch * .07, humeur: P.crouch > .6 ? 'effort' : 'calme' };
      if (!P.pushing && s < .4) { const m = Math.sin(T * .7); pose.aF = A(-.1, -.19, .2); pose.aB = A(-.07, -.19, -.22); pose.hip = .43 + Math.sin(T * 2.4) * .006 - cr * .2; pose.look = -PI / 2 + (Math.abs(m) > .5 ? Math.sign(m) * .7 : 0); pose.twist = 0; }
      if (P.pushing) { P.push = (P.push + dt * 1.25) % 1; const q = P.push, fo = P.sw ? 'F' : 'B', o = P.sw ? -1 : 1; if (q < .72) { const k = q / .72, dn = Math.sin(k * PI), z = .16 - k * .66; feet[fo].set(-.19 * Math.min(1, dn * 2), .105 - .1 * Math.min(1, dn * 1.7), o * (k < .12 || k > .88 ? -.25 : z)); if (k > .75) { feet[fo].y += (k - .75) * .5; feet['r' + fo] = (k - .75) * 2; } pose.hip -= .05 * dn; pose.lean = .5 * dn * o; pose.twist += .5 * dn * o; pose.pen += .1 * dn; pose.aF = A(-.12, -.02 + dn * .06, .27 - dn * .2 * o); pose.aB = A(.0, .02, -.27 - dn * .06 * o); } if (Math.abs(q - .22) < dt * .7) { bru.pousse(); fx.poussiere(tv.copy(P.p).addScaledVector(P.F, -.2), .35, 2); } } else P.push = .95;
      if (joie && !P.crouch && !debout) { pose.humeur = 'joie'; const h = Math.abs(Math.sin(T * 9)); pose.aB = A(-.08, .24 + h * .06, -.2); if (joie > .5) pose.look = P.sw ? -PI / 2 + .95 : -PI / 2 - .95; if (joie > .8 && s < 5) pose.aF = A(-.08, .24 + h * .06, .2); }
    } else if (P.m === 'air') {
      const t = a.t, up = a.oll && !a.vert ? Math.max(0, 1 - Math.abs(t - .13) / .16) : 0, vr = Math.abs(a.w) > 2.2; pitch = -up * .6; const tuck = clamp(1 - Math.abs(t - .34) / .42, .25, 1); pose = { hip: .41 - tuck * .16, twist: -a.w * .07 * sg, pen: .06, lean: -up * .2 * sg, aF: A(-.09, .1 + tuck * .13, .27), aB: A(-.03, .14 + tuck * .12, -.27), look: look + (vr ? Math.sign(a.w) * .5 : 0), nod: .22, ecrase: -up * .12, humeur: P.V.y < -5.5 ? 'surpris' : a.vert && P.V.y > -2 ? 'joie' : 'calme' };
      if (P.flip) { // chaque figure a son geste de pied
        const f = P.flip, e = f.t * f.t * (3 - 2 * f.t), l = Math.sin(Math.min(1, f.t) * PI), n = f.n; bz = -f.z * PI * 2 * e * sg; by = f.y * PI * (f.z ? 2 : 1) * e; feet.F.y += l * .17; feet.B.y += l * .18; pose.hip -= l * .05; pose.nod = .42; pose.humeur = 'effort'; pose.aF.y += l * .05; const av = P.sw ? 'B' : 'F', ar = P.sw ? 'F' : 'B', k = Math.sin(Math.min(1, f.t * 1.6) * PI);
        if (n === 'Kickflip') { feet[av].x -= Math.max(0, k) * .15; feet[av].z += sg * .06 * l; feet['r' + av] = -.5 * l; pose.pen += .14 * l; } else if (n === 'Heelflip') { feet[av].x += Math.max(0, k) * .13; feet['r' + av] = .5 * l; pose.pen -= .2 * l; pose.side = -.03 * l; } else if (n === '360 Flip') { feet[ar].x += Math.max(0, k) * .13; feet[av].x -= l * .07; pose.twist += .75 * l * sg; pose.hip -= l * .03; pose.aF = A(-.02, .24, .24); pose.aB = A(-.16, .06, -.18); } else { feet[ar].x += Math.max(0, k) * .16; pose.twist -= .5 * l * sg; pose.aF = A(-.18, .04, .2); pose.aB = A(.1, .12, -.24); }
      } else if (keys.has('G') && a.t > .12) { // la patte attrape la planche
        if (!a.pris) { a.pris = 1; bru.saisie(); } pose.hip = .17; pose.humeur = 'joie';
        if (a.from) { pose.gF = A(.13, .16, .06); pose.aB = A(-.06, .3, -.12); pose.pen = -.34; pose.twist = .35; bz = .42; pose.look = look - .3 * sg; feet.F.x += .05; feet.B.x += .05; } else { pose.gB = A(-.12, .13, -.02); pose.aF = A(.02, .31, .14); pose.pen = .22; pose.twist = -.3; bz = -.12; }
      } else if (vr) { pose.aF = A(-.17, .0, .1); pose.aB = A(-.17, .05, -.08); pose.hip += .02; }
      if (P.V.y < -2 && !(keys.has('G') && a.t > .12)) { const k = clamp((-P.V.y - 2) / 4, 0, 1) * (P.flip ? 0 : 1); pose.hip += k * .09; if (!vr) { pose.aF.y += k * (.06 + Math.sin(T * 22) * .03); pose.aB.y += k * (.06 - Math.sin(T * 22) * .03); } }
    } else { // glisse sur une barre : en équilibre, bras écartés
      const g = P.g, n = g.n, o = Math.sin(T * 8.5); pitch = n === '5-0' ? -.3 : n === 'Nosegrind' ? .3 : 0; pose = { hip: .33 + Math.sin(T * 9) * .008, lean: clamp(pitch * -1.1 * sg, -.4, .4), pen: o * .05, roul: o * .07, aF: A(-.04, .1 + o * .07, .3), aB: A(.0, .1 - o * .07, -.3), look: g.slide ? -PI / 2 : look, nod: .16, humeur: g.l > 4 ? 'joie' : 'effort' };
      if (g.slide) { pose.hip = .29; pose.twist = 0; pose.aF = A(-.07, .12 + o * .06, .29); pose.aB = A(-.07, .12 - o * .06, -.29); } else if (pitch) pose.hip = .28;
    }
    if (st === 'intro') { const c = T % 7; pose.look = -PI / 2; pose.nod = .0; pose.roul = Math.sin(T * 1.1) * .07; pose.twist = Math.sin(T * 1.1) * .08; if (c > .8 && c < 3) { pose.aF = A(-.1, .22 + .02 * Math.sin(T * 5), .17 + Math.sin(T * 11) * .07); pose.humeur = 'joie'; } }
    piv.rotation.order = 'YXZ'; piv.rotation.set(pitch, by, bz + P.steer * (P.m === 'ground' ? -.12 : 0)); piv.position.y = .07 + (P.flip ? Math.sin(P.flip.t * PI) * .04 : 0) - (P.m === 'grind' ? .045 : 0); const pf = -Math.tan(pitch) * sg; if (P.m === 'grind') { feet.F.y -= .045; feet.B.y -= .045; } feet.F.y += pf * feet.F.z; feet.B.y += pf * feet.B.z; if (P.m === 'air' && !P.flip) feet.px = pitch * sg;
    P.roll += s * dt / .031; for (const q of B.wheels) q.rotation.x = P.m === 'ground' ? P.roll : q.rotation.x + dt * 20; perso.pose(dt, pose, feet, P.m === 'air' ? 17 : 13);
    if (debout) { // d'un bond, entre la position au sol et la position debout
      const e = P.leve * P.leve * (3 - 2 * P.leve), haut = Math.sin(e * PI) * .3; K.updateMatrixWorld(true); const J = {}, qh = perso.tete.getWorldQuaternion(new THREE.Quaternion()); for (const [n, q] of Object.entries(perso.J)) { J[n] = P.g0[n].clone().lerp(perso.g.localToWorld(q.clone()), e); J[n].y += haut * (n[0] === 'a' ? .8 : 1); } const pb = B.g.getWorldPosition(V3()), qb = B.g.getWorldQuaternion(new THREE.Quaternion()), k = Math.min(1, e * 1.7); K.position.set(0, 0, 0); K.quaternion.identity(); perso.g.rotation.set(0, 0, 0); B.g.position.copy(P.bp0).lerp(pb, k); B.g.quaternion.copy(P.q0).slerp(qb, k); piv.rotation.z = P.bt * (1 - k); perso.articuler(dt, J, { humeur: P.leve < .5 ? 'etourdi' : 'calme', tete: qh, mix: e }); if (P.leve < .5) orbite(dt);
    }
    perso.suivre(dt);
  }
  const angLerp = (a, b, k) => a + wrap(b - a) * k;
  function camera(dt) {
    const c = sc.cam, p = P.p; let tx, ty, tz, lx, ly, lz, k = 7, fov = 58; const haut = c.aspect < 1;
    if (st === 'intro' || st === 'load') { const a = Math.sin(T * .2) * .32 + .12, l = haut ? 0 : Math.min(1.15, .62 * c.aspect); lx = p.x - l; lz = p.z; ly = haut ? .28 : .76; tx = lx + Math.sin(a) * 2.9 + .3; tz = p.z + Math.cos(a) * 3.1; ty = .95; k = 3; fov = haut ? 60 : 44; if (T < .3) k = 99; }
    else {
      const s = P.V.length(), a = P.a, hx = P.m === 'bail' ? 0 : P.F.x, hz = P.m === 'bail' ? 0 : P.F.z, hl = Math.hypot(hx, hz); if (P.m !== 'air' && hl > .22) cam.yaw = angLerp(cam.yaw, Math.atan2(hx, hz), damp(dt, P.m === 'grind' ? 2 : 3.4)); const hi = a?.vert ? clamp((p.y - Math.max(0, a.y0)) / 3, 0, 1) : 0, dist = 2.35 + (P.m === 'bail' ? 1.1 : s * .02) + hi * 1.9, cote = P.m === 'grind' ? 0 : .3 * dist * (1 - hi), sx = Math.sin(cam.yaw), sz = Math.cos(cam.yaw);
      tx = p.x - sx * dist - sz * cote; tz = p.z - sz * dist + sx * cote; ty = p.y + 1.2 - hi * .9; if (P.m === 'grind') { tx += sz * 1.6; tz -= sx * 1.6; ty -= .3; } const av = a?.vert ? 0 : P.m === 'air' || hl < .22 ? 1.4 : 1.4 * clamp((hx * sx + hz * sz) / hl, 0, 1); lx = p.x + sx * av; lz = p.z + sz * av; ly = p.y + .78; fov = (haut ? 70 : 58) + s * 1.2;
      tx = clamp(tx, -LIM.x, LIM.x); tz = clamp(tz, -LIM.z, LIM.z); ty = Math.max(ty, H(tx, tz) + .7);
    }
    const e = damp(dt, k); cam.p.x += (tx - cam.p.x) * e; cam.p.z += (tz - cam.p.z) * e; cam.p.y += (ty - cam.p.y) * damp(dt, k * .75);
    if (st === 'play') { const x = cam.p.x - p.x, z = cam.p.z - p.z, l = Math.hypot(x, z) || 1, m = 2.05; if (l < m) { cam.p.x = clamp(p.x + x / l * m, -LIM.x, LIM.x); cam.p.z = clamp(p.z + z / l * m, -LIM.z, LIM.z); } } // elle recule si l'animal revient vers elle
    for (const i of ILOTS) { const x = cam.p.x - i.x, z = cam.p.z - i.z, l = Math.hypot(x, z) || 1, m = i.r + .55; if (l < m) { cam.p.x = i.x + x / l * m; cam.p.z = i.z + z / l * m; } } // jamais dans un massif
    cam.l.x += (lx - cam.l.x) * damp(dt, 14); cam.l.y += (ly - cam.l.y) * damp(dt, 10); cam.l.z += (lz - cam.l.z) * damp(dt, 14); if (st === 'play') { cam.l.y = clamp(cam.l.y, ly - .45, ly + .6); cam.p.y = Math.min(cam.p.y, ty + .9); } cam.p.y = Math.max(cam.p.y, H(cam.p.x, cam.p.z) + .35); c.position.copy(cam.p); c.lookAt(cam.l); cam.fov += (fov - cam.fov) * damp(dt, 4); c.fov = cam.fov; c.updateProjectionMatrix();
  }
  let dalle = 0;
  function frame(raw) {
    if (st === 'pause') return; const dt = Math.min(.05, raw); T += dt; if (st === 'play') update(dt); animate(dt); camera(dt); sc.tick(T, dt, P.p);
    const s = P.V.length(), ici = st === 'play', sol = ici && P.m === 'ground', bois = P.n.y < .998 || H(P.p.x, P.p.z) > .02; bru.fond(sol ? Math.min(1, s / 8) : 0, ici && P.m === 'grind' ? 1 : 0, s, ici ? P.m === 'air' ? 1 : Math.max(0, s - 6) / 6 : 0, bois);
    if (sol) { const pas = bois ? .9 : 3, d = Math.floor(P.p.x / pas) * 97 + Math.floor(P.p.z / pas); if (d !== dalle && s > .8) bru.joint(s, bois); dalle = d; if (s > 5 && Math.random() < dt * 2.2) fx.petales(P.p, P.V, 2); if (keys.has('D') && s > 2 && Math.random() < dt * 30) fx.poussiere(P.p, .5, 1, '#ffe9d8', P.V); }
    if (vu !== G0.score) { vu += (G0.score - vu) * damp(dt, 7); if (G0.score - vu < 1) vu = G0.score; scEl.textContent = nf(vu); }
  }
  const finesse = creerFinesse(k => sc.affiner(k));
  function loop(t) { raf = requestAnimationFrame(loop); const raw = Math.max(0, (t - last) / 1000); last = t; mus.vivre(st); if (st === 'pause' && !peindre) return; peindre = false; frame(raw); sc.rendre(); finesse.image(t, st !== 'load' && st !== 'pause'); }
  let peindre = false; const repeindre = () => { peindre = true; }; addEventListener('resize', repeindre);

  /* ───────── Écrans ───────── */
  const setSt = s => { st = s; ui.dataset.st = s; };
  function heure(m, vite) { moment = m; sc.moment_(m, vite); mus.air(m); bru.ton(m); for (const b of panel.querySelectorAll('.sk-ciel button')) b.classList.toggle('on', b.dataset.m === m); ecrire('skate:moment', String(MOMENTS.indexOf(m))); }
  function intro() {
    keys.clear(); setSt('intro'); const D = tactile
      ? [['Joystick', 'avancer, tourner'], [`<kbd>Sauter</kbd>`, 'maintiens, puis lâche'], ['<kbd>Flip</kbd><kbd>Grab</kbd>', 'des figures en l\'air']]
      : [['<kbd>↑</kbd><kbd>↓</kbd>', 'pousser, freiner'], ['<kbd>←</kbd><kbd>→</kbd>', 'tourner, tournoyer en l\'air'], ['<kbd>Espace</kbd>', 'maintiens, puis lâche pour sauter'], ['<kbd>F</kbd><kbd>G</kbd>', 'en l\'air : flip, attraper la planche']];
    panel.replaceChildren(E('carte', `<h2>Patatras</h2><div class="sk-ciel">${MOMENTS.map((m, i) => `<button type="button" data-m="${m}" data-touche="Digit${i + 1}" class="${m === moment ? 'on' : ''}"><svg viewBox="0 0 48 48" aria-hidden="true">${CIELS[m][1]}</svg><span>${CIELS[m][0]}</span></button>`).join('')}</div><dl>${D.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${record ? `<p class="record">Meilleur enchaînement : ${nf(record)}</p>` : ''}<p class="go">${bouton('Space', 'Jouer', 'Espace', 1)}</p>`));
  }
  function begin() { audio.unlock(); reset(); keys.clear(); setSt('play'); panel.replaceChildren(); }
  function pause() { if (st !== 'play') return; setSt('pause'); keys.clear(); bru.fond(0, 0, 0, 0); panel.replaceChildren(E('carte', `<h2>Pause</h2><p>${nf(G0.score)} points</p>${record ? `<p class="record">Meilleur enchaînement : ${nf(record)}</p>` : ''}<p class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${bouton('KeyR', 'Revenir au départ', 'R')}${bouton('Escape', 'La Récré', 'Échap')}</p>`)); }
  function resume() { setSt('play'); panel.replaceChildren(); last = performance.now(); }
  function depart() { G0.combo = null; vider(); P.a = P.g = P.flip = P.corps = null; P.leve = 0; P.safe.set(START.x, 0, START.z); P.safeF.set(1, 0, 0); respawn(); cam.yaw = START.yaw; }

  /* ───────── Clavier ───────── */
  const MAP = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', ArrowDown: 'D', KeyS: 'D', Space: 'J', KeyG: 'G' };
  let over = false; const quit = r => { if (over) return; over = true; bank(); setSt('over'); mus.arreter(); bru.couper(); done(r); };
  const kd = e => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault(); if (e.repeat) return;
    if (st === 'play') { if (e.code === 'KeyF' || e.code === 'KeyX') { if (P.m === 'air') P.flip ? P.a.queue = dirKey() || 'L' : startFlip(dirKey()); } else if (e.code === 'Escape' || e.code === 'KeyP') pause(); else if (e.code === 'KeyR') depart(); else if (MAP[e.code]) keys.add(MAP[e.code]); return; }
    if (e.code === 'Space' || e.code === 'Enter') { if (st === 'intro') { audio.unlock(); bru.clic(); begin(); } else if (st === 'pause') resume(); }
    else if (st === 'intro' && /^(Digit|Numpad)[123]$/.test(e.code)) { heure(MOMENTS[e.code.slice(-1) - 1]); bru.choix(); }
    else if (st === 'pause' && e.code === 'KeyP') resume(); else if (st === 'pause' && e.code === 'KeyR') { depart(); resume(); }
    else if (e.code === 'Escape' && (st === 'intro' || st === 'pause')) quit({});
  };
  const ku = e => { const k = MAP[e.code]; if (!k) return; if (k === 'J' && keys.has('J') && st === 'play') P.jump = T; keys.delete(k); };
  const vis = {}; addEventListener('keydown', kd); addEventListener('keyup', ku);
  return {
    bilan: () => ({ score: Math.round(G0.score), choix: moment, libre: true }), etat: () => st, pause, reprendre: resume, sonNeuf() { bru.couper(); },
    destroy() { dead = true; cancelAnimationFrame(raf); mus.arreter(); bru.couper(); removeEventListener('resize', repeindre); removeEventListener('keydown', kd); removeEventListener('keyup', ku); sc?.destroy(); },
    dbg: { vis, keys, begin, startFlip: k => P.m === 'air' && !P.flip && startFlip(k), jump() { P.jump = T; keys.delete('J'); }, get P() { return P; }, get G() { return G0; }, get st() { return st; }, get sc() { return sc; }, perso: () => perso, animal(n) { perso.destroy(); perso = new Animal(n, sc.S); K.add(perso.g); }, heure, fx: () => fx, camera: () => cam, mus, bru, stop() { cancelAnimationFrame(raf); }, sim(sec, bot) { cancelAnimationFrame(raf); for (let i = 0; i < sec * 60 && st === 'play'; i++) { if (bot?.(P, keys) === true) break; frame(1 / 60); } vu = G0.score; scEl.textContent = nf(vu); sc.rendre(); return { st, m: P.m, p: P.p.toArray().map(v => +v.toFixed(2)), v: +P.V.length().toFixed(2), score: Math.round(G0.score), combo: G0.combo?.it }; }, go() { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); } },
  };
}
