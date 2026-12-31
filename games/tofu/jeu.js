// « Couic » : règles, difficulté, interface et mise en scène.
import { audio, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { creerScene, Slash, ORDRE } from './scene.js';
import { creerMusique, bruit } from './musique.js';
import { creerFinesse } from '../../commun/rendu/finesse.js';

/* ── Réglages faciles à retoucher ── */
const EDGE = 5.35;          // demi-largeur jouable de la table
const ZK = -4.6, ZT = 4, ZE = 6.3; // couteau, tofu, bord de table
const MIN_W = .42;          // en dessous de cette largeur, le tofu est fini
const speedAt = t => 1.12 + Math.min(t, 40) * .024 + Math.max(0, t - 40) * .013;
const STAGES = [
  { t: 0, name: 'Émincé', moves: ['un'] },
  { t: 5, name: 'Julienne', moves: ['un', 'deux', 'deux'] },
  { t: 11, name: 'Biseau', moves: ['biais', 'biais', 'deux', 'un'] },
  { t: 18, name: 'Brunoise', moves: ['trio', 'biais', 'deux', 'trio'] },
  { t: 28, name: 'Deux couteaux', moves: ['rafale', 'trio', 'biais', 'deux'], twin: true },
  { t: 40, name: 'Chiffonnade', moves: ['mur', 'rafale', 'trio', 'biais', 'deux'], twin: true },
  { t: 58, name: 'Tourbillon', moves: ['mur', 'rafale', 'mur', 'trio', 'rafale'], twin: true },
];
const RANKS = [[0, 'Tofu soyeux', 'Tu as fondu au premier contact.'], [15, 'Tofu nature', 'Un peu fade, mais tu tiens debout.'], [30, 'Tofu ferme', 'Tu tiens bien ta forme.'], [50, 'Tofu fumé', 'Tu as du caractère. Et un arrière-goût.'], [75, 'Tofu acrobate', 'Le couteau te cherche encore.'], [110, 'Tofu légendaire', 'Insaisissable, du début à la fin.']];
const f1 = v => v.toFixed(1).replace('.', ',');

export function start(root, { best = 0, garder, tactile, done }) {
  const CHRONO = '<svg viewBox="0 0 32 32"><path d="M13 3h6v4h-6z" fill="#ffd98a"/><circle cx="16" cy="18" r="11.500" fill="#ffc24a"/><circle cx="16" cy="18" r="8.500" fill="#fff6e6"/><circle class="tf-tour" cx="16" cy="18" r="4.250" fill="none" stroke="#ff8a7c" stroke-width="8.500" stroke-dasharray="0 27" transform="rotate(-90 16 18)"/><path d="M16 12.500V18l3.500 2.500" fill="none" stroke="#5a2430" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const COUTEAU = '<svg viewBox="0 0 32 32"><path d="M3 20.500 19.500 4c4.500 1 7.500 4.500 7.500 9L14.500 25.500z" fill="#e6f0f8"/><path d="M3 20.500 19.500 4c1.300.3 2.500.8 3.500 1.500L7.500 22z" fill="#fff"/><path d="m18 22 4-4 6.500 6.500a2.800 2.800 0 0 1-4 4z" fill="#d9813f"/></svg>';
  const TOFU = '<span class="tf-ico"><i></i><i class="tf-cube"><u></u><u></u></i></span>';
  const ui = E('jeu tofu', `
    <div class="tf-tab"><span class="capsule tf-coupe"></span><span class="capsule tf-time">${CHRONO}<b>0,0</b></span><span class="capsule tf-weight">${TOFU}<b>400 g</b></span></div>
    <div class="tf-pop"></div><div class="tf-voile"></div><div class="panneau"></div><div class="charge">Un instant…</div>`);
  root.append(ui); const $ = s => ui.querySelector(s), tEl = $('.tf-time b'), tour = $('.tf-tour'), wEl = $('.tf-weight b'), wBar = $('.tf-cube'), stageEl = $('.tf-coupe'), panel = $('.panneau'), popEl = $('.tf-pop'), Q = new URLSearchParams(location.search);
  let sc, tofu, st = 'load', raf = 0, last = 0, dead = false, T = 0;
  const held = new Set(), mus = creerMusique(); let G = {}, result = { score: 0 }, record = best;
  let shake = 0, hit = 0, slow = 1, chunks = [], slashes = [];
  // le moment du jour : il avance avec la partie, et change à chaque nouvelle partie
  let jour = ORDRE.includes(Q.get('ambiance')) ? ORDRE.indexOf(Q.get('ambiance')) : (+lire('tofu:moment') || 0) % 3, parties = 0; const fixe = Q.has('ambiance');
  const moment = (i, tout) => { const n = ORDRE[i % 3]; if (tout || n !== sc.lum.nom) sc.ambiance(n, tout); mus.air(n); };

  creerScene(root, tactile).then(s => { if (dead) return s.destroy(); sc = s; tofu = s.tofu; tofu.g.position.z = ZT; moment(jour, true); reset(); intro(); const c = $('.charge'); c.classList.add('fini'); setTimeout(() => c.remove(), 700); last = performance.now(); raf = requestAnimationFrame(loop); })
    .catch(e => { console.error(e); $('.charge').textContent = "Impossible d'afficher la 3D sur cet appareil."; setTimeout(() => !dead && done({ error: true }), 2500); });

  const oter = k => { sc.S.remove(k.m); k.jeter(); };
  function reset() {
    for (const s of slashes) s.kill(); for (const s of G.act?.sl || []) s.kill(); chunks.forEach(oter); slashes = []; chunks = [];
    tofu.reset(); tofu.g.visible = true; tofu.g.position.set(0, 0, ZT); tofu.g.rotation.set(0, 0, 0); tofu.face('ok'); sc.neuve();
    G = { t: 0, x: 0, v: 0, y: 0, stage: -1, cx: 0, wait: 1.1, act: null, near: 0, inv: 0, arm: 0, pose: [0, 0], lean: 0, cuts: 0, vx: 0, content: 0, depit: 0, surpris: 0, danger: false, serie: 0, saut: 0 }; slow = 1; hit = 0; for (const a of sc.chef.arms) a.k.visible = a.s > 0;
  }
  function intro() {
    st = 'intro'; ui.dataset.st = st; panel.replaceChildren(E('carte', `<h2>Couic</h2><p>La <em>ligne rouge</em> montre où le couteau va tomber. Quand elle est pleine, il tombe&nbsp;!</p>
      <dl>${tactile ? '<dt>Glisse le doigt</dt><dd>se déplacer</dd>' : '<dt><kbd>←</kbd><kbd>→</kbd></dt><dd>glisser sur la planche</dd>'}</dl>
      ${record ? `<p class="record">Ton record : ${f1(record)} s</p>` : ''}<p class="go">${bouton('Space', 'Jouer', 'Espace', 1)}</p>`));
  }
  function begin() { if (parties++ && !fixe) jour = (jour + 1) % 3; if (!fixe) ecrire('tofu:moment', String((jour + 1) % 3)); moment(jour); reset(); st = 'play'; ui.dataset.st = st; panel.replaceChildren(); bruit.debut(); }
  function pause() { if (st !== 'play') return; st = 'pause'; ui.dataset.st = st; held.clear(); panel.replaceChildren(E('carte', `<h2>Pause</h2><p class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${bouton('KeyR', 'Recommencer', 'R')}${bouton('Escape', 'La Récré', 'Échap')}</p>`)); }
  function resume() { st = 'play'; ui.dataset.st = st; panel.replaceChildren(); last = performance.now(); }
  function end() {
    st = 'end'; ui.dataset.st = st; const t = G.t, r = [...RANKS].reverse().find(r => t >= r[0]), rec = t > record; record = Math.max(record, t); garder(record); result = { score: Math.max(result.score, t) }; rec && t > 3 ? bruit.record() : bruit.fin();
    panel.replaceChildren(E('carte', `<h2>${f1(t)} s</h2><p class="record">${rec && t > 3 ? 'Nouveau record !' : `Ton record : ${f1(record)} s`}</p><p><b>${r[1]}.</b> ${r[2]}</p><p class="go">${bouton('Space', 'Rejouer', 'Espace', 1)}${bouton('Escape', 'La Récré', 'Échap')}</p>`));
  }
  const pop = (t, c = '') => { const e = E('p ' + c, t); if (c !== 'gros') { const v = sc.cam.position.clone().set(G.x, 1.75, ZT).project(sc.cam); e.style.left = clamp2(50 + v.x * 50, 16, 84) + '%'; e.style.top = clamp2(50 - v.y * 50, 24, 90) + '%'; } popEl.append(e); setTimeout(() => e.remove(), 1000); };

  /* ── Le chef : enchaîne approche → levée → frappe ── */
  function plan() {
    const S = STAGES[G.stage], sp = speedAt(G.t), move = S.moves[Math.random() * S.moves.length | 0], aim = () => clamp(G.x + G.v * .16 * Math.random() + rnd(-.35, .35)), wind = .8 / sp, q = [];
    const line = (x0, x1) => ({ x0: clamp(x0), x1: clamp(x1) });
    if (move === 'un') q.push({ w: wind, l: () => { const a = aim(); return [line(a, a)]; } });
    if (move === 'deux') { q.push({ w: wind, l: () => { const a = aim(); return [line(a, a)]; } }, { w: wind * .62, l: () => { const a = aim(); return [line(a, a)]; } }); }
    if (move === 'biais') q.push({ w: wind, l: () => { const a = aim(), s = (Math.random() < .5 ? -1 : 1) * rnd(2.5, 5.5); return [line(a + s, a)]; } });
    if (move === 'trio') q.push({ w: wind * 1.12, l: () => { const a = aim(), g = rnd(2.3, 2.9); return [-1, 0, 1].map(i => ({ x0: clamp(a * .6), x1: a + i * g })).filter(l => Math.abs(l.x1) < 6.2); } });
    if (move === 'rafale') { const d = G.x > 0 ? -1 : 1, s = -d * 4.6; for (let i = 0; i < 5; i++) q.push({ w: i ? wind * .36 : wind, l: () => { const a = i === 4 ? aim() : clamp(s + d * i * 2.1 + rnd(-.3, .3)); return [line(a, a)]; } }); }
    if (move === 'mur') q.push({ w: wind * 1.5, big: true, l: () => { const n = 7, gap = clamp(G.x + (Math.random() < .5 ? -1 : 1) * rnd(1.6, 3.4)), a = []; for (let i = 0; i <= n; i++) { const x = -5.6 + i * 1.6; if (Math.abs(x - gap) > 1.25) a.push({ x0: x * .55, x1: x }); } return a; } });
    G.queue = q; next();
  }
  function next() {
    const a = G.queue.shift(); if (!a) { G.act = null; G.wait = .62 / Math.pow(speedAt(G.t), 1.5); return; }
    const L = a.l(), twin = STAGES[G.stage].twin; G.arm = twin ? 1 - G.arm : 0; const side = G.arm ? -1 : 1, kx = L.length > 1 ? L.reduce((s, l) => s + l.x0, 0) / L.length : L[0].x0;
    G.act = { ...a, t: 0, side, tx: kx - side * 1.77, sl: L.map(l => new Slash(sc.S, l.x0, ZK, l.x0 + (l.x1 - l.x0) * (ZE - ZK) / (ZT - ZK), ZE)) }; bruit.leve(a.w, a.big);
  }
  function slam() {
    const a = G.act, tr = 1.2 / speedAt(G.t); shake = Math.max(shake, a.big ? .55 : .3);
    for (const s of a.sl) { s.go(); s.p = 0; s.v = 1 / tr / ((ZT - ZK) / (ZE - ZK)); s.live = true; slashes.push(s); sc.burst(s.x0, .1, ZK + .8, a.sl.length > 3 ? 4 : 10); sc.fx.bouffee(s.x0, .15, ZK + .5, a.sl.length > 3 ? 2 : 5, 1.1, '#ffe2b8'); sc.entaille(s.x0, s.z0, s.x1, s.z1); }
    bruit.toc(a.big); bruit.file(tr);
    G.pose[a.side > 0 ? 0 : 1] = 1; next();
  }
  const tranche = (x, w, o) => { const k = Object.assign(tofu.tranche(w), { x, y: tofu.H / 2, z: ZT, e: 'vol', t: 0, ry: 0, rz: 0, rx: 0, ph: 0 }, o); k.m.position.set(x, k.y, ZT); sc.S.add(k.m); chunks.push(k); return k; };
  function cut(s, lx) {
    const p = tofu.cut(lx), old = G.x; G.cuts++; G.serie = 0; G.inv = .9; G.x += p.shift; hit = .09; slow = .3; shake = .7; tofu.face('aie'); G.fear = -.8; G.content = 1.1; G.depit = 0;
    tranche(old + p.cx, p.w, { dir: p.dir, vx: p.dir * rnd(2.5, 4), vy: rnd(4, 6), vz: rnd(.2, 1.4), wz: -p.dir * 2 * Math.PI / .85 }); // un beau salto, puis elle se sauve
    sc.burst(old + lx, .7, ZT, 22, 'tofu', 1.05); sc.fx.etoiles(old + lx, .9, ZT + .5, 8, ['#fff3dc', '#ffc24a', '#ff93ae']); sc.fx.bouffee(old + lx, .5, ZT + .5, 7, 1.2);
    const f = $('.tf-voile'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); bruit.coupe(); pop(`−${Math.max(10, Math.round(p.w / 1.6 * 40) * 10)} g`, 'bad'); wBar.parentNode.classList.remove('aie'); void wBar.offsetWidth; wBar.parentNode.classList.add('aie');
    if (tofu.w < MIN_W) die();
  }
  // plus assez large : il se partage en deux petits tofus, ravis d'être deux
  function die() {
    st = 'dying'; ui.dataset.st = st; for (const s of G.act?.sl || []) s.kill(); G.act = null; slow = .22; G.dt = 0; tofu.g.visible = false; G.content = 0; G.surpris = 9; for (const d of [-1, 1]) tranche(G.x + d * .2, .36, { dir: d, vx: d * 1.5, vy: 5.2, vz: .5, wz: -d * 2 * Math.PI / .85, reste: true }); sc.burst(G.x, .7, ZT, 34, 'tofu', 1.3); sc.fx.etoiles(G.x, 1, ZT + .5, 16, ['#fff3dc', '#ffc24a', '#ff93ae', '#8fd8c8'], 1.3);
    bruit.deux(); pop('Coupé en deux !', 'gros'); setTimeout(() => { if (!dead) end(); }, 1900);
  }

  function update(dt) {
    G.t += dt; const S0 = G.stage; while (STAGES[G.stage + 1] && G.t >= STAGES[G.stage + 1].t) G.stage++;
    if (G.stage !== S0) { const s = STAGES[G.stage]; stageEl.innerHTML = `<span class="tf-in">${COUTEAU.repeat(s.twin ? 2 : 1)}<b>${s.name}</b></span>`; if (G.stage) bruit.palier(G.stage); sc.chef.arms[1].k.visible = !!s.twin; if (s.twin && !STAGES[S0]?.twin) sc.fx.bouffee(G.cx - 1.8, 1.4, -5.6, 9, 1.5); }
    if (!fixe) moment(jour + (G.t >= 58 ? 2 : G.t >= 28 ? 1 : 0));
    // joueur
    const dir = (held.has('R') ? 1 : 0) - (held.has('L') ? 1 : 0), mx = 9.6; G.v += (dir * mx - G.v) * (1 - Math.exp(-dt * (dir ? 14 : 11))); G.x += G.v * dt; const lim = EDGE - tofu.w / 2 + .3; if (Math.abs(G.x) > lim) { G.x = Math.sign(G.x) * lim; G.v *= -.25; } G.inv -= dt;
    // chef
    if (G.act) { const a = G.act; a.t += dt; const k = Math.min(1, a.t / a.w); for (const s of a.sl) s.warn(k, T); if (k >= 1) slam(); } else if ((G.wait -= dt) <= 0) plan();
    // lignes
    let danger = false; const hw = tofu.w / 2;
    for (const s of slashes) {
      if (s.live) { s.p += s.v * dt; const z = ZK + (ZE - ZK) * s.p; const d = s.at(ZT) - G.x; if (z < ZT && z > -3 && Math.abs(d) < hw + .5) danger = true;
        if (z > ZT - .6 && z < ZT + .5) { const lx = s.at(Math.min(z, ZT + .5)) - G.x; s.min = Math.min(s.min ?? 9, Math.abs(lx) - hw); if (Math.abs(lx) < hw - .015 && G.inv <= 0) { s.live = true; s.min = 9; s.did = true; cut(s, lx); if (st !== 'play') return; } }
        else if (z >= ZT + .5 && !s.sc) { s.sc = true; if (!s.did && s.min < .17 && G.inv <= 0) { G.near++; G.serie++; G.depit = 1; G.content = 0; pop('Au poil&nbsp;!', 'near'); bruit.poil(G.serie); tofu.face('cool'); G.fear = -.5; sc.fx.etoiles(G.x, 1.3, ZT + .3, 6, ['#ffd98a', '#8fd8c8', '#fff']); const h = sc.chef.g.position; for (const q of [-1, 1]) sc.fx.bouffee(h.x + q * 1.5, 5.3, h.z + .6, 4, 1.4); } }
        if (s.p >= 1) { s.live = false; s.f = 1; sc.fx.bouffee(s.x1, .1, ZE, 2, .8, '#ffe2b8'); } s.set(Math.min(1.02, s.p), 1); }
      else { s.f -= dt * 1.6; s.set(1.02, Math.max(0, s.f)); if (s.f <= 0) { s.kill(); s.gone = true; } }
    }
    slashes = slashes.filter(s => !s.gone); G.fear = (G.fear || 0) + dt; G.danger = danger; if (G.fear > 0) tofu.face(danger ? 'peur' : 'ok');
    const tx = f1(G.t); if (tx !== G.tx) { G.tx = tx; tEl.textContent = tx; const a = STAGES[G.stage].t, z = STAGES[G.stage + 1]?.t; tour.setAttribute('stroke-dasharray', `${z ? (G.t - a) / (z - a) * 26.7 : 26.7} 27`); }
    const w = Math.max(0, Math.round(tofu.w / 1.6 * 40) * 10); if (w !== G.w) { G.w = w; wEl.textContent = w + ' g'; wBar.style.width = w / 4 + '%'; ui.classList.toggle('low', w < 180); }
  }
  function animate(dt, raw) {
    const c = sc.chef, a = G.act; T += dt; const sp = speedAt(G.t);
    const tx = a ? a.tx : st === 'intro' ? Math.sin(T * .6) * 1.6 : G.cx, av = G.cx; G.cx += (tx - G.cx) * (1 - Math.exp(-dt * 11 * sp)); c.g.position.x = G.cx; const vx = tx - G.cx; if (dt > 0) G.vx += ((G.cx - av) / dt - G.vx) * Math.min(1, dt * 20);
    c.arms.forEach((m, i) => {
      const act = a && (a.side > 0 ? 0 : 1) === i, k = act ? Math.min(1, a.t / a.w) : 0; G.pose[i] = Math.max(0, G.pose[i] - dt * 3.4 * sp); let phi, wr;
      if (act) { const up = Math.min(1, k * 1.9), e = up * up * (3 - 2 * up), dn = k > .87 ? (k - .87) / .13 : 0; phi = -.95 - e * 1.95 + dn * dn * 1.95; wr = .6 + e * .55 - dn * .2; }
      else if (G.pose[i] > 0) { phi = -.92 - (1 - G.pose[i]) * .1; wr = .92 - (1 - G.pose[i]) * .2; }
      else { phi = m.k.visible ? -1.15 : -.62; wr = .62; if (st === 'intro') phi += Math.sin(T * 5 + i) * .12; }
      const s = act || G.pose[i] > .5 ? 1 : 1 - Math.exp(-dt * 12), s2 = 1 - Math.exp(-dt * 30); m.phi += (phi - m.phi) * s; m.wr += (wr - m.wr) * s; m.a.rotation.set(m.phi, 0, m.k.visible ? 0 : m.s * .16); m.k.rotation.x = m.wr; m.bl.rotation.z += ((act && k < .87 ? m.s * .8 * Math.min(1, k * 3) : 0) - m.bl.rotation.z) * s2;
    });
    const wind = a ? Math.min(1, a.t / a.w) : 0, ln = Math.max(G.pose[0], G.pose[1]); G.lean += ((ln > .4 ? .14 : -wind * .12) - G.lean) * (1 - Math.exp(-dt * 22)); c.body.rotation.set(G.lean, 0, -vx * .03); c.body.position.y = -1.2 + Math.sin(T * 2.4) * .04 - ln * .12; c.poser();
    const fin = st === 'dying' || st === 'end', but = fin && chunks.length ? chunks.at(-1).x : st === 'intro' ? 0 : G.x; for (const k of ['content', 'depit', 'surpris']) G[k] = Math.max(0, G[k] - dt);
    c.head.rotation.set(-G.lean * .4 + .1 + (G.depit > 0 ? .1 : 0), Math.atan2(but - G.cx, 12) * 1.3, Math.sin(T * 1.3) * .03 + (G.depit > 0 ? Math.sin(T * 24) * .05 * G.depit : 0) + (G.surpris > 0 ? .16 : 0)); c.head.scale.setScalar(1 + Math.sin(T * 2.4 + .6) * .008);
    c.vivre(dt, T, { regard: (but - G.cx) / 6, arme: wind, coup: ln, rage: Math.min(1, G.t / 60), content: G.content || (st === 'intro' ? 0 : 0), depit: G.depit, surpris: G.surpris, vx: G.vx });
    // tofu
    const g = tofu.g; g.position.x = G.x; const idle = Math.sin(T * 5) * .02, sq = 1 + idle - Math.min(.1, Math.abs(G.v) * .008) - shake * .12 * Math.sin(T * 40); g.scale.set(1 + (1 - sq) * .5, sq, 1 + (1 - sq) * .5); g.visible = st !== 'dying' && st !== 'end' && !(G.inv > 0 && G.inv < .75 && Math.sin(T * 45) > .3); sc.ombre(G.x, tofu.w, g.visible);
    tofu.vivre(raw, T, { v: st === 'play' ? G.v : 0, choc: shake, regard: st === 'intro' ? Math.sin(T * .7) : a && a.sl[0] ? (a.sl[0].at(ZT) - G.x) * .4 : (G.cx - G.x) * .2, danger: G.danger && st === 'play' });
    for (const k of chunks) trotte(k, dt); chunks = chunks.filter(k => { if (k.fini) oter(k); return !k.fini; });
    if (fin) slashes = slashes.filter(s => { s.f = (s.live ? 1 : s.f) - dt * 1.6; s.live = false; s.set(1.02, Math.max(0, s.f)); if (s.f <= 0) s.kill(); return s.f > 0; }); // la fin efface les lignes
    // caméra
    shake *= Math.exp(-raw * 7); const cam = sc.cam, h = () => (Math.random() - .5) * shake * .5;
    let px, py, pz, lx, ly, lz; if (st === 'intro') { px = Math.sin(T * .22) * 2.6 - 1; py = 3.7; pz = 11.4; lx = -2.7; ly = 1.5; lz = -4; } else if (st === 'dying' || st === 'end') { px = G.x * .7 - 1; py = 3.3; pz = 11.6; lx = G.x * .9 - 2.5; ly = 1.5; lz = 1; } else { px = G.x * .34; py = 5.3; pz = 12.3; lx = G.x * .16; ly = 1.75; lz = -2.2; }
    if (cam.aspect < 1) { if (st === 'intro') { px *= .3; lx = 0; py = 5.6; pz = 14.6; ly = -3.4; } else if (st === 'dying' || st === 'end') { px = lx = G.x * .9; py = 5.6; pz = 14.6; ly = -3.4; lz = -4; } else { px = G.x * .62; lx = G.x * .5; py = 6.6; pz = 14; ly = .9; } } // écran debout : on suit le tofu de plus près
    cam.u ||= { px, py, pz, lx, ly, lz }; const kk = 1 - Math.exp(-raw * (st === 'play' ? 6 : 2.6)); for (const [n, v] of Object.entries({ px, py, pz, lx, ly, lz })) cam.u[n] += (v - cam.u[n]) * kk; const u = cam.u; cam.position.set(u.px + h(), u.py + h(), u.pz); cam.lookAt(u.lx + h() * .4, u.ly, u.lz); cam.rotation.z += h() * .02 - G.v * .0012;
    sc.tick(dt);
  }
  // une tranche : elle vole en salto, retombe sur ses pieds, s'étonne, puis file se cacher
  function trotte(k, dt) {
    k.t += dt; const b = tofu.H / 2, sol = Math.abs(k.x) < 6.8 ? 0 : -.7; let sq = 1;
    if (k.e === 'vol') { k.vy -= 15 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.z = Math.min(5.6, k.z + k.vz * dt); k.rz += k.wz * dt; if (Math.abs(k.rz) > 2 * Math.PI) { k.rz = 0; k.wz = 0; } if (k.y < sol + b && k.vy < 0) { k.y = sol + b; k.e = 'pose'; k.t = 0; k.rz = 0; k.f.dire('peur'); sc.fx.bouffee(k.x, sol + .1, k.z + .4, 5, .9); bruit.pouf(); } }
    else if (k.e === 'pose') { sq = 1 - .32 * Math.exp(-k.t * 9) * Math.cos(k.t * 26); if (k.t > .42) { k.e = k.reste ? 'joie' : 'fuit'; k.t = 0; k.f.dire(k.reste ? 'joie' : 'cool'); } }
    else if (k.e === 'fuit') { k.v = Math.min(6.5, (k.v || 0) + dt * 14); k.x += k.dir * k.v * dt; k.ph += dt * 15; const h = Math.abs(Math.sin(k.ph)); k.y = Math.max(sol + b, k.y - dt * 7) + 0; k.saut = h * .22; k.ry += (k.dir * .95 - k.ry) * Math.min(1, dt * 9); k.rz = -k.dir * .1 + Math.sin(k.ph) * .07; sq = .92 + h * .14; if (Math.abs(k.x) > 14) k.fini = true; }
    else { k.ph += dt * 7.5; const h = Math.abs(Math.sin(k.ph + (k.dir > 0 ? .9 : 0))); k.saut = h * .42; sq = .88 + h * .2; k.ry = -k.dir * .35; k.rz = Math.sin(k.ph) * .09; }
    k.m.position.set(k.x, k.y - b, k.z); k.c.position.y = b * sq + (k.saut || 0); k.c.scale.set(1 + (1 - sq) * .6, sq, 1 + (1 - sq) * .6); k.c.rotation.set(0, k.ry, k.rz); k.u.value.set(0, .02 + .05 * Math.exp(-k.t * 5), T * 20); k.p.forEach((q, i) => { q.position.z = tofu.D / 2 - .16 + (k.e === 'fuit' ? Math.sin(k.ph + i * Math.PI) * .16 : 0); }); k.f.tick(dt, T);
  }
  function step(raw) { if (st === 'pause') return; let dt = raw; if (hit > 0) { hit -= raw; dt = 0; } slow += ((st === 'dying' ? .3 : 1) - slow) * (1 - Math.exp(-raw * 5)); dt *= slow; if (st === 'play') update(dt); animate(dt, raw); }
  const finesse = creerFinesse(k => sc.affiner(k));
  function loop(t) { raf = requestAnimationFrame(loop); const raw = Math.min(.04, Math.max(0, (t - last) / 1000)); last = t; step(raw); sc.rendre(); mus.vivre(st);
    // machine lente : on baisse la définition plutôt que la fluidité
    finesse.image(t, st !== 'load' && st !== 'pause'); }

  const map = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R' };
  const kd = e => {
    if (map[e.code]) { e.preventDefault(); held.add(map[e.code]); return; } if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (st === 'intro' || st === 'end') { audio.ok(); begin(); } else if (st === 'pause') resume(); }
    else if (e.code === 'KeyR' && st === 'pause') { garder(G.t); audio.ok(); begin(); }
    else if (e.code === 'KeyP') st === 'pause' ? resume() : pause();
    else if (e.code === 'Escape') { if (st === 'play') pause(); else if (st === 'intro') quit({ quit: true }); else if (st === 'pause') { garder(G.t); quit({ score: Math.max(result.score, G.t) }); } else if (st === 'end') quit(result); }
  };
  const ku = e => map[e.code] && held.delete(map[e.code]); let over = false; const quit = r => { if (over) return; over = true; mus.arreter(); st = 'over'; done(r); };
  const vis = {}; addEventListener('keydown', kd); addEventListener('keyup', ku);
  return {
    bilan: () => ({ score: G.t }), etat: () => st, pause, reprendre: resume, sonNeuf() { },
    destroy() { dead = true; cancelAnimationFrame(raf); mus.arreter(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); sc?.destroy(); },
    dbg: { stop() { cancelAnimationFrame(raf); }, releve: () => sc.releve(), vis, get G() { return G; }, get st() { return st; }, held, begin, sim(s, bot) { cancelAnimationFrame(raf); const cx = audio.ctx; audio.ctx = null; for (let i = 0; i < s * 60 && st === 'play'; i++) { bot?.(G, slashes, tofu); step(1 / 60); } audio.ctx = cx; sc.rendre(); return { st, t: G.t, w: tofu.w, near: G.near, cuts: G.cuts }; }, go() { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }, get slashes() { return slashes; }, get tofu() { return tofu; }, get sc() { return sc; } },
  };
}
const clamp2 = (x, a, b) => Math.max(a, Math.min(b, x)), clamp = x => Math.max(-EDGE + .35, Math.min(EDGE - .35, x)), rnd = (a, b) => a + Math.random() * (b - a);
