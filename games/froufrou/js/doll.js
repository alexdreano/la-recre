// La poupée assemblée : corps, visage, cheveux, tenue, poses.
import * as THREE from '../vendor/three.min.js';
import { buildBody, paintFace, mix, BONES, PARENT, bonePos, J, MOD, gabarit } from './body.js';
import { rig } from './rig.js';
import { visageMat } from './visage.js';
import { skinMat, hairMat, fabric, pelage, FABRICS } from './materials.js';
import { buildHair, buildBarbe, squash } from './hair.js';
import { heelMeta } from './accessories.js';
import { byKey } from './catalog.js';
import { lerp, clamp } from './sdf.js';

const HEADKIND = { tete: 'headfix', boucles: 'headfix', lunettes: 'headfix' };
// ampleur des jupes, pour que capes et sacs tombent par-dessus
const VOL = { crinoline: 3, marquise: 3, bal: 3, cygne: 4, cupcake: 4, star: 2, barbapapa: 3, granvolants: 2, fiesta: 2, galaxie: 2, rubans: 2, longue: 2, toile: 2, tutu: 4, tutulong: 3, sorciere: 2, citrouille: 4, patineuse: 1, plissee: 1, jupecoeurs: 1, arcenciel: 1, jupepirate: 1, jupesucette: 1, egyptienne: 1, sirene: 1, ete: 1, cocktail: 1, manteau: 1, trench: 1, robecoeurs: 1, merenoel: 1, arlequin: 1, confettis: 1, magique: 1, fee: 1, petitenoire: 1, tablier: 1, heroine: 1 };
const geoCache = new Map(), GMAX = 140;
// parties géométriques d'un article (mises en cache)
export function itemParts(it, ctx = {}) {
  const k = MOD + it.key + (it.cat === 'haut' && ctx.tuck && !it.noTuck ? 't' : '') + (it.cat === 'haut' && it.noTuck && ctx.tuck ? ctx.jupe === false ? 'p' : 't' : '') + (it.cat === 'collier' || it.cat === 'dos' ? (ctx.over || 0).toFixed(3) : '') + (it.cat === 'dos' ? 'v' + (ctx.vol || 0) : '');
  let r = geoCache.get(k); if (r) { geoCache.delete(k); geoCache.set(k, r); return r; }
  r = it.b({ tuck: ctx.tuck, jupe: ctx.jupe, over: ctx.over || .002, vol: ctx.vol || 0 }).filter(p => p.g.n).map(p => ({ ...p, kind: p.kind || HEADKIND[it.cat] || 'body' })).map(p => ({ ...p, geo: rig(p.g, p.kind), g: null }));
  geoCache.set(k, r); if (geoCache.size > GMAX) { const o = geoCache.keys().next().value; geoCache.get(o).forEach(p => p.geo.dispose()); geoCache.delete(o); } // une pièce encore portée est renvoyée d'elle-même à la carte graphique
  return r;
}
const reglage = (p, w) => ({ f: p.f, c1: p.c === 1 ? w.c1 : p.c === 2 ? w.c2 : p.c, c2: w.c2, c3: '#fffaf2', pat: p.pat && w.pat ? w.pat : 'uni', uv: p.uv, double: true });
export const partMat = (p, w) => fabric(reglage(p, w));
export const partPoils = (p, w) => pelage(reglage(p, w));
const BODY = {};
// les peaux les plus foncées sont un peu éclaircies à l'image, pour que le visage garde son relief
const CLAIR = { '#3f2218': '#5b3323', '#57301f': '#68392a' }, teint = c => CLAIR[c] || c;
export const body = () => BODY[MOD] ||= (() => { const b = buildBody(); return { skin: rig(b.skin), head: rig(b.head, 'body'), suit: rig(b.suit) }; })();

const REST = { spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], armL: [.02, 0, -.40], armR: [.02, 0, .40], foreL: [-.16, 0, .05], foreR: [-.16, 0, -.05], handL: [0, 0, .06], handR: [0, 0, -.06], thighL: [0, 0, .035], thighR: [0, 0, -.035], shinL: [0, 0, 0], shinR: [0, 0, 0], hips: [0, 0, 0] };
export const POSES = {
  douce: { hips: [0, 0, .035], spine: [0, 0, -.04], chest: [0, 0, -.02], head: [.02, .06, .05], armL: [.10, 0, -.36], foreL: [-.34, 0, .10], armR: [-.03, 0, .38], foreR: [-.22, 0, -.10], thighL: [-.05, .05, .02], shinL: [.10, 0, 0], thighR: [0, 0, -.055] },
  hanche: { hips: [0, .05, -.06], spine: [0, 0, .06], chest: [0, .03, .03], head: [0, .08, -.06], armL: [.35, .1, .16], foreL: [-.35, .2, -1.72], handL: [.1, 0, .35], thighR: [-.12, -.05, .06], shinR: [.2, 0, 0], thighL: [0, 0, .08] },
  coucou: { hips: [0, 0, .04], spine: [0, 0, -.04], head: [0, -.05, .10], armR: [.1, 0, -1.28], foreR: [-.15, .1, -.95], handR: [0, 0, .1], thighL: [-.08, .06, 0], shinL: [.14, 0, 0] },
  joie: { hips: [0, 0, 0], head: [-.12, 0, 0], armL: [-.15, 0, 1.55], armR: [-.15, 0, -1.55], foreL: [-.2, 0, .35], foreR: [-.2, 0, -.35], thighL: [-.42, 0, 0], shinL: [.75, 0, 0] },
  reverence: { hips: [.05, 0, 0], spine: [.12, 0, 0], chest: [.05, 0, 0], head: [.16, 0, .05], armL: [.1, 0, .12], armR: [.1, 0, -.12], foreL: [-.35, 0, .25], foreR: [-.35, 0, -.25], thighL: [-.12, .12, 0], shinL: [.25, 0, 0] },
  star: { hips: [0, -.12, .07], spine: [0, .06, -.07], chest: [0, .05, -.05], head: [-.03, .12, .06], armR: [.35, -.1, -.16], foreR: [-.35, -.2, 1.72], handR: [.1, 0, -.35], armL: [0, 0, -.26], foreL: [-.1, 0, .22], thighL: [-.16, .14, .02], shinL: [.26, 0, 0] },
};

export class Doll {
  constructor(m = 'f') {
    this.m = m; gabarit(m);
    this.root = new THREE.Group(); this.turn = new THREE.Group(); this.root.add(this.turn);
    this.bones = BONES.map(n => { const b = new THREE.Bone(); b.name = n; b.rotation.order = 'ZXY'; return b; });
    PARENT.forEach((p, i) => { const a = bonePos(i), b = p < 0 ? [0, 0, 0] : bonePos(p); this.bones[i].position.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (p >= 0) this.bones[p].add(this.bones[i]); });
    this.turn.add(this.bones[0]); this.root.updateMatrixWorld(true); this.skeleton = new THREE.Skeleton(this.bones); this.B = Object.fromEntries(BONES.map((n, i) => [n, this.bones[i]]));
    this.face = document.createElement('canvas'); this.face.width = this.face.height = 2048; this.tex = new THREE.CanvasTexture(this.face); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.mSkin = skinMat('#ffffff'); this.mHead = visageMat(this.tex); this.V = this.mHead.userData.U; this.V.uH.value = m === 'h' ? 1 : 0; const b = body();
    this.mesh = { skin: this.add(b.skin, this.mSkin), suit: this.add(b.suit, fabric({ f: 'jersey', c1: m === 'h' ? '#5f86b8' : '#fdf3f0' })), head: this.add(b.head, this.mHead) };
    this.slots = {}; this.hair = []; this.pose = 'douce'; this.cur = {}; this.lift = 0; this.footA = 0; this.t = 0; this.blink = 2; this.mood = 'calme'; this.fv = { ouv: 1, joie: 0, gx: 0, gy: 0, sou: .35, bou: 0, lev: 0, fro: 0, rx: 0, ry: 0 }; this.regard = null; this.envie = null; this.vx = {}; this.out = 0; this.spin = 0; this.hop = 0;
  }
  add(geo, mat) { const m = new THREE.SkinnedMesh(geo, mat); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.layers.enable(1); m.bind(this.skeleton, new THREE.Matrix4()); this.turn.add(m); if (this.look) m.morphTargetInfluences[0] = this.fat; return m; }
  drop(m) { this.turn.remove(m); m.material.dispose(); }
  get fat() { return lerp(-.38, 1.0, this.look?.girth ?? .28); }
  // look : apparence ; outfit : { cat: {id,c1,c2,pat} }
  setLook(L) {
    const o = this.look; this.look = { ...L }; const ch = (...k) => !o || k.some(n => o[n] !== L[n]);
    if (ch('skin')) this.mSkin.color.set(teint(L.skin));
    if (ch('skin', 'eyes', 'lips', 'hairColor', 'freckles', 'shadow', 'barbe')) this.paint();
    if (ch('barbe')) this.buildBarbe(); else if (this.poil && ch('hairColor')) { const U = this.poil.material.userData.U; U.uC1.value.set(L.hairColor); U.uC2.value.set(L.hairColor); }
    if (ch('hair', 'fringe')) this.buildHair(); else if (ch('hairColor', 'hairTip')) { const U = this.hair[0].material.userData.U; U.uC1.value.set(L.hairColor); U.uC2.value.set(L.hairTip); }
    if (ch('girth')) this.turn.traverse(m => { if (m.morphTargetInfluences) m.morphTargetInfluences[0] = this.fat; });
    const h = lerp(.90, 1.08, L.height) + (this.m === 'h' ? .045 : 0); this.root.scale.setScalar(h); this.B.head.scale.setScalar((this.m === 'h' ? 1.20 : 1.27) * Math.pow(1 / h, .55)); this.B.head.position.y = J.head[1] - J.neck[1] - (this.m === 'h' ? .010 : .020);
  }
  paint() {
    const L = this.look, V = this.V, H = this.m === 'h'; paintFace(this.face, { skin: teint(L.skin), freckles: L.freckles, m: this.m, ombre: L.barbe === 'naissante' ? mix(L.hairColor, '#2a1712', .3) : null }); this.tex.needsUpdate = true;
    V.uIris.value.set(L.eyes); V.uLev.value.set(H ? mix(L.lips, L.skin, .5) : mix(L.lips, L.skin, .12)); V.uSour.value.set(mix(L.hairColor, '#2a1712', .4)); V.uFa.value = L.shadow ? 1 : 0; if (L.shadow) V.uFard.value.set(L.shadow);
  }
  setMood(m) { this.mood = m; }
  // petite réaction : elle regarde ce qui change, saute de joie, sourit
  reagir(o = {}) { this.envie = { t: 0, d: 1.5, ...o }; if (o.saut) this.vsaut = Math.max(this.vsaut || 0, o.saut); }
  buildBarbe() { if (this.poil) { this.drop(this.poil); this.poil = null; } const L = this.look, g = L.barbe && buildBarbe(L.barbe); if (g) { this.poil = this.add(g.geo ||= rig(g.g, 'hair'), hairMat(L.hairColor, L.hairColor)); } }
  libere() { this.root.parent?.remove(this.root); this.hair.forEach(m => m.geometry.dispose()); this.turn.traverse(m => m.material?.dispose()); this.tex.dispose(); this.skeleton.dispose(); }
  buildHair() {
    const L = this.look, r = buildHair(L.hair, L.fringe, this.over), lim = this.hat?.lim, ear = !!this.slots.boucles && /^(lisse|ondule|boucle|carre|court|demi|afro|milong|locks)$/.test(L.hair), f = g => g.n ? rig(lim || ear ? squash(g, lim, ear) : g, 'hair') : null; this.hair.forEach(m => { this.drop(m); m.geometry.dispose(); }); this.hair = [];
    this.hair.push(this.add(f(r.hair), hairMat(L.hairColor, L.hairTip))); const b = f(r.bands); if (b) this.hair.push(this.add(b, fabric({ f: 'satin', c1: this.slots.haut?.w.c1 || '#ff8fb8' })));
  }
  setOutfit(O) {
    const top = O.haut && byKey['haut:' + O.haut.id], bot = O.bas && byKey['bas:' + O.bas.id], ens = O.ensemble && byKey['ensemble:' + O.ensemble.id], tuck = !!bot && (bot.rentre || /^(patineuse|plissee|jeanjupe|longue|tutu|crayon|toile|palazzo|jupecoeurs|arcenciel|sirene|tutulong|jupepirate|pattes|jupesucette|rubans)$/.test(bot.id)), over = (ens || top)?.over || (ens || top ? .0105 : .001), jupe = !(bot?.rentre && !bot.vol), vol = (ens || bot)?.vol ?? VOL[(ens || bot)?.id] ?? 0, back = O.dos && byKey['dos:' + O.dos.id];
    for (const c of ['haut', 'bas', 'ensemble', 'chaussures', 'collants', 'collier', 'boucles', 'tete', 'lunettes', 'dos', 'mains']) {
      const w = O[c], s = this.slots[c], sig = w ? [w.id, w.c1, w.c2, w.pat, c === 'haut' && tuck, c === 'haut' && jupe, c === 'bas' && !!top && !tuck, (c === 'collier' || c === 'dos') && over, c === 'dos' && vol].join() : ''; if ((s?.sig || '') === sig) continue;
      s?.meshes.forEach(m => this.drop(m)); delete this.slots[c]; if (!w) { if (c === 'tete') this.setHat(null); continue; }
      const it = byKey[c + ':' + w.id]; this.slots[c] = { sig, w, meshes: itemParts(it, { tuck, jupe, over, vol }).filter(p => !(p.taille && c === 'bas' && top && !tuck)).flatMap(p => { const m = this.add(p.geo, partMat(p, w)); if (FABRICS[p.f].alpha) m.castShadow = false; return [m, ...partPoils(p, w).map(q => { const c = this.add(p.geo, q); c.castShadow = false; return c; })]; }) }; if (c === 'tete') this.setHat(it);
    }
    const hv = Math.max(over, back?.over || 0), lv = hv > .04 ? 3 : over > .015 ? 2 : 1; if (lv !== this.ovl || !!O.boucles !== this.earOn) { this.ovl = lv; this.earOn = !!O.boucles; this.over = hv; if (this.look) this.buildHair(); }
    const sh = O.chaussures && byKey['chaussures:' + O.chaussures.id], hm = sh?.heel ? heelMeta(sh.heel) : null; this.liftT = hm ? hm.lift + .005 : sh?.lift || 0; this.footT = sh?.heel || 0;
    this.legK = (ens || bot)?.pas ?? (/^(crayon|star|longue|bal|sirene|kimono|yukata|egyptienne|crinoline|marquise|granvolants|galaxie|rubans|fiesta)$/.test((ens || bot)?.id) ? .25 : ens || tuck ? .6 : 1);
    this.outT = ens?.out ?? (bot?.id === 'tutu' ? .16 : bot && VOL[bot.id] === 2 ? .12 : ens && !['squelette', 'salopette', 'combiski', 'combistar', 'fluo', 'astronaute', 'egyptienne'].includes(ens.id) ? .09 : 0) + (top?.id === 'doudoune' ? .10 : top?.id === 'cape' ? .05 : 0);
  }
  setHat(it) { if (this.hat === it) return; this.hat = it; if (this.look) this.buildHair(); }
  update(dt) {
    this.t += dt; const t = this.t, k = 1 - Math.exp(-dt * 5), P = POSES[this.pose] || {}, B = this.B, sn = Math.sin, e = this.envie; if (e && (e.t += dt) > e.d) this.envie = null; const ev = e ? sn(Math.min(1, e.t / .3) * 1.571) * (1 - clamp((e.t - e.d + .5) / .5)) : 0;
    this.lift = lerp(this.lift, this.liftT || 0, k); this.footA = lerp(this.footA, this.footT || 0, k); this.out = lerp(this.out, (this.outT || 0) + Math.max(0, this.fat) * .13, k);
    // saut à ressort
    this.vsaut = (this.vsaut || 0) - (this.bond > 0 || this.vsaut > 0 ? dt * 5.2 : 0); this.bond = Math.max(0, (this.bond || 0) + this.vsaut * dt); if (this.bond === 0 && this.vsaut < 0) { this.tasse = Math.min(.05, -this.vsaut * .05); this.vsaut = 0; } this.tasse = lerp(this.tasse || 0, 0, 1 - Math.exp(-dt * 9));
    for (const n in REST) { const r = REST[n], p = P[n], c = this.cur[n] || (this.cur[n] = r.slice()), v = this.vx[n] || (this.vx[n] = [0, 0, 0]), arm = n.startsWith('arm'), w = n[0] === 'f' && n[2] === 'r' || n[0] === 'h' && n[2] === 'n' ? 62 : arm ? 48 : 38, h = Math.min(dt, .034); for (let i = 0; i < 3; i++) { v[i] += ((p ? p[i] : r[i]) - c[i]) * w * h; v[i] *= Math.exp(-h * 8.6); c[i] += v[i] * h; } let [x, y, z] = c; if (n[0] === 't' || n[0] === 's' && n[2] === 'i') x *= this.legK ?? 1; if (arm && !p) z += n === 'armL' ? this.out : -this.out; if (arm && p && abs1(z) < .5 && this.pose !== 'reverence') z += (n === 'armL' ? 1 : -1) * this.out * (this.pose === 'douce' ? 1 : .4);
      if (n === 'chest') { x += sn(t * 1.7) * .014; z += sn(t * .62 + 1) * .006; } if (n === 'spine') { z += sn(t * .8) * .013; y += sn(t * .37) * .018; } if (n === 'neck') x += -sn(t * 1.7) * .006; if (n === 'head') { x += sn(t * .7) * .018 + this.fv.ry * -.9 + ev * (e?.x || 0); y += sn(t * .43) * .05 + this.fv.rx * 1.1 + ev * (e?.y || 0); z += sn(t * .55) * .024 + ev * (e?.z || 0); } if (arm) z += sn(t * 1.7) * .012 * (n === 'armL' ? 1 : -1) + ev * (e?.bras || 0) * (n === 'armL' ? 1 : -1); if (n[0] === 'f' && n[2] === 'r') { z += sn(t * 1.1 + (n === 'foreL' ? 0 : 1.4)) * .016; } if (n === 'foreR' && this.pose === 'coucou') z += sn(t * 7) * .26; if (n === 'hips') { y += sn(t * .5) * .018; z += sn(t * .8 + .6) * .006; } if (n[0] === 't') x -= this.tasse * 3; if (n[0] === 's' && n[2] === 'i') x += this.tasse * 6; B[n].rotation.set(x, y, z); }
    for (const s of ['L', 'R']) { // pieds toujours à plat, compensés par la jambe
      const a = B['thigh' + s].rotation, b = B['shin' + s].rotation; B['foot' + s].rotation.set(this.footA - (a.x + b.x) * (this.pose === 'joie' ? 0 : 1), 0, this.pose === 'joie' ? 0 : -(a.z + B.hips.rotation.z)); B['toe' + s].rotation.x = -this.footA; }
    const drop = Math.max(0, 1 - Math.cos(B.thighR.rotation.x)) * .4; B.hips.position.y = J.hips[1] + this.lift - drop - (this.pose === 'hanche' ? .004 : 0) - this.tasse * .4; this.turn.position.y = this.hop + this.bond;
    this.expression(dt, t, ev, e); this.cheveux(dt);
  }
  cheveux(dt) { // les longueurs traînent derrière chaque mouvement
    const M = this.hair[0]?.material.userData.U; if (!M) return; const h = this.bal || (this.bal = { x: 0, vx: 0, y: 0, vy: 0, z: 0, vz: 0, r: this.turn.rotation.y, p: 0 }), d = Math.max(dt, .008), vr = clamp((this.turn.rotation.y - h.r) / d, -7, 7), vp = clamp((this.turn.position.y - h.p) / d, -2, 2); h.r = this.turn.rotation.y; h.p = this.turn.position.y; const s = Math.min(dt, .034), T = { x: -vr * .004, y: -vp * .014, z: Math.abs(vr) * .002 }; for (const k of ['x', 'y', 'z']) { const v = 'v' + k; h[v] += ((T[k] - h[k]) * 70) * s; h[v] *= Math.exp(-s * 5); h[k] = clamp(h[k] + h[v] * s, -.035, .035); } M.uBal.value.set(h.x, h.y, h.z);
  }
  expression(dt, t, ev, e) { // regard, paupières, sourire
    const f = this.fv, V = this.V, a = (n, v, w) => { f[n] = lerp(f[n], v, 1 - Math.exp(-dt * w)); }, joie = this.mood === 'joie';
    this.blink -= dt; if (this.blink < -.16) this.blink = Math.random() < .18 ? .12 : 1.8 + Math.random() * 3.4; let ouv = this.blink < 0 ? abs1(this.blink + .08) / .08 : 1; ouv = ouv * ouv * (3 - 2 * ouv);
    const plis = joie && t % 3.6 < 1.7; a('ouv', plis ? 0 : 1, 14); a('joie', plis ? 1 : joie ? .5 : .5 * ev * (e?.rire ?? 1), 10);
    if ((this.nr = (this.nr || 0) - dt) < 0) { this.nr = .7 + Math.random() * 2.6; this.er = Math.random() < .55 ? [0, 0] : [(Math.random() - .5) * .006, (Math.random() - .5) * .0026]; }
    const r = this.regard, gx = e?.gx ?? (r ? clamp(r[0], -1, 1) * .0062 : 0) + this.er[0], gy = e?.gy ?? (r ? clamp(r[1], -1, 1) * .0040 : 0) + this.er[1]; a('gx', gx, 22); a('gy', gy, 22); a('rx', clamp((r ? r[0] : 0) * .16, -.2, .2) + (e?.gx || 0) * 12, 3.5); a('ry', clamp((r ? r[1] : 0) * .10, -.12, .12) + (e?.gy || 0) * 14, 3.5);
    a('sou', joie ? 1 : .42 + ev * .58, 8); a('bou', joie ? .62 + .10 * Math.sin(t * 5) : ev * (e?.bouche ?? .5), 9); a('lev', joie ? .7 : ev * .9, 8);
    V.uOeil.value.set(Math.min(f.ouv, ouv), Math.min(f.ouv, ouv), f.joie, 0); V.uReg.value.set(f.gx, f.gy); V.uBou.value.set(f.sou, f.bou, f.lev, 0);
  }
}
const abs1 = Math.abs;
