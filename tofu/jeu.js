// « Être le Tofu » : règles, difficulté, interface et son.
import { audio, midi, Sequencer } from './son.js';
import { E, bouton } from './cadre.js';
import { THREE, buildScene, buildTofu, Slash } from './scene.js';

/* ── Réglages faciles à retoucher ── */
const GOAL = 30;            // secondes à tenir pour impressionner le chef
const EDGE = 5.35;          // demi-largeur jouable de la table
const ZK = -4.6, ZT = 4, ZE = 6.3; // couteau, tofu, bord de table
const MIN_W = .42;          // en dessous de cette largeur, le tofu est fini
const speedAt = t => 1.12 + Math.min(t, 40) * .024 + Math.max(0, t - 40) * .013;
const STAGES = [
  { t: 0, k: '薄切', name: 'Émincé', moves: ['un'] },
  { t: 5, k: '二枚', name: 'Julienne', moves: ['un', 'deux', 'deux'] },
  { t: 11, k: '斜切', name: 'Biseau', moves: ['biais', 'biais', 'deux', 'un'] },
  { t: 18, k: '乱切', name: 'Brunoise', moves: ['trio', 'biais', 'deux', 'trio'] },
  { t: 28, k: '二刀流', name: 'Deux couteaux', moves: ['rafale', 'trio', 'biais', 'deux'], twin: true },
  { t: 40, k: '千切', name: 'Chiffonnade', moves: ['mur', 'rafale', 'trio', 'biais', 'deux'], twin: true },
  { t: 58, k: '無', name: 'Le Vide', moves: ['mur', 'rafale', 'mur', 'trio', 'rafale'], twin: true },
];
const RANKS = [[0, 'Tofu soyeux', 'Tu as fondu au premier contact.'], [15, 'Tofu nature', 'Un peu fade, mais tu tiens debout.'], [30, 'Tofu ferme', 'Le chef hausse un sourcil.'], [50, 'Tofu fumé', 'Tu as du caractère. Et un arrière-goût.'], [75, 'Tofu samouraï', 'Le chef te salue avant de te couper.'], [110, 'Tofu légendaire', 'On ne te mange pas. On te vénère.']];
const f1 = v => v.toFixed(1).replace('.', ',');

export function start(root, { best = 0, garder, tactile, done }) {
  const ui = E('jeu tofu', `
    <div class="tf-time"><b>0,0</b><span>s</span><i><em></em></i></div>
    <div class="tf-weight"><span>Tofu restant</span><b>400 g</b><i><em></em></i></div>
    <div class="tf-stage"></div><div class="tf-pop"></div><div class="tf-flash"></div><div class="tf-cut"></div>
    <div class="tf-panel"></div><div class="tf-load">Le chef affûte ses couteaux…</div>`);
  root.append(ui); const $ = s => ui.querySelector(s), tEl = $('.tf-time b'), tBar = $('.tf-time em'), wEl = $('.tf-weight b'), wBar = $('.tf-weight em'), stageEl = $('.tf-stage'), panel = $('.tf-panel'), popEl = $('.tf-pop');
  let sc, tofu, st = 'load', raf = 0, last = 0, dead = false, T = 0;
  const held = new Set(); let G = {}, result = { won: false, score: 0 }, record = best;
  let avg = .016, slowN = 0, shake = 0, hit = 0, slow = 1, chunks = [], slashes = [], seq;

  buildScene(root).then(s => { if (dead) return s.destroy(); sc = s; tofu = buildTofu(); sc.S.add(tofu.g); tofu.g.position.z = ZT; reset(); intro(); $('.tf-load').remove(); last = performance.now(); raf = requestAnimationFrame(loop); })
    .catch(e => { console.error(e); $('.tf-load').textContent = "Impossible d'afficher la 3D sur cet appareil."; setTimeout(() => !dead && done({ error: true }), 2500); });

  function reset() {
    for (const s of slashes) s.kill(); for (const c of chunks) sc.S.remove(c.m); slashes = []; chunks = [];
    tofu.reset(); tofu.g.visible = true; tofu.g.position.set(0, 0, ZT); tofu.g.rotation.set(0, 0, 0); tofu.face('ok'); sc.heal(); sc.mood(0);
    G = { t: 0, x: 0, v: 0, y: 0, stage: -1, cx: 0, wait: 1.1, act: null, near: 0, inv: 0, goal: false, arm: 0, pose: [0, 0], lean: 0, cuts: 0 }; slow = 1; hit = 0; ui.classList.remove('dead'); for (const a of sc.chef.arms) a.k.visible = a.s > 0;
  }
  function intro() {
    st = 'intro'; ui.dataset.st = st; panel.replaceChildren(E('carte tf-card', `<div class="kanji">豆腐</div><div class="body"><h2>Être le Tofu</h2><p>Le chef frappe la table, la découpe file droit sur toi. Esquive.</p>
      <ul><li>${tactile ? 'Fais glisser ton doigt pour déplacer le tofu.' : '<kbd>←</kbd><kbd>→</kbd> glisser sur la planche'}</li><li>La <em>ligne rouge</em> montre où le couteau va tomber.</li><li>Chaque touche te tranche un morceau. Plus petit, tu esquives mieux… jusqu'à la dernière bouchée.</li></ul>
      <p class="goal">Tiens <b>${GOAL} secondes</b> pour impressionner le chef.${best ? ` Ton record : ${f1(best)} s.` : ''}</p><p class="go">${bouton('Space', 'Commencer', 'Espace', 1)}${bouton('Escape', 'Quitter', 'Échap')}</p></div>`));
  }
  function begin() { reset(); st = 'play'; ui.dataset.st = st; panel.replaceChildren(); seq?.stop(); seq = music(); seq.start(); audio.taiko({ vol: .9 }); }
  function pause() { if (st !== 'play') return; st = 'pause'; ui.dataset.st = st; seq?.stop(); held.clear(); panel.replaceChildren(E('carte tf-card small', `<div class="body"><h2>Pause</h2><p class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${bouton('Escape', 'Quitter', 'Échap')}</p></div>`)); }
  function resume() { st = 'play'; ui.dataset.st = st; panel.replaceChildren(); last = performance.now(); seq?.start(); }
  function end() {
    st = 'end'; ui.dataset.st = st; const t = G.t, r = [...RANKS].reverse().find(r => t >= r[0]), rec = t > record; record = Math.max(record, t); garder(record); result = { won: result.won || t >= GOAL, score: Math.max(result.score, t) };
    panel.replaceChildren(E('carte tf-card', `<div class="kanji">${t >= GOAL ? '見事' : '無念'}</div><div class="body"><h2>${r[1]}</h2><p>${r[2]}</p><div class="score"><b>${f1(t)}</b> secondes${rec && t > 3 ? '<span>Nouveau record</span>' : ''}</div><p>Esquives au millimètre : ${G.near}. Record : ${f1(record)} s.</p><p class="goal">${t >= GOAL ? 'Le chef s\'incline.' : `Il te manquait ${f1(GOAL - t)} s pour impressionner le chef.`}</p><p class="go">${bouton('Space', 'Rejouer', 'Espace', 1)}${bouton('Escape', 'Quitter', 'Échap')}</p></div>`));
  }
  const pop = (t, c = '') => { const e = E('p ' + c, t); popEl.append(e); setTimeout(() => e.remove(), 1000); };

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
    G.act = { ...a, t: 0, side, tx: kx - side * 1.77, sl: L.map(l => new Slash(sc.S, l.x0, ZK, l.x0 + (l.x1 - l.x0) * (ZE - ZK) / (ZT - ZK), ZE)) }; if (a.big) audio.tone({ f: 90, to: 260, type: 'sawtooth', dur: a.w, vol: .06 });
  }
  function slam() {
    const a = G.act, tr = 1.2 / speedAt(G.t); shake = Math.max(shake, a.big ? .55 : .3);
    for (const s of a.sl) { s.go(); s.p = 0; s.v = 1 / tr / ((ZT - ZK) / (ZE - ZK)); s.live = true; slashes.push(s); sc.burst(s.x0, .1, ZK + .8, a.sl.length > 3 ? 4 : 11); sc.scar(s.x0, s.z0, s.x1, s.z1); }
    audio.taiko({ vol: a.big ? 1 : .75, f: a.big ? 70 : 100 }); audio.noise({ dur: .09, vol: .3, type: 'bandpass', f: 1800 }); audio.tone({ f: 2900, to: 2300, type: 'triangle', dur: .35, vol: .05, verb: true }); audio.noise({ dur: tr, vol: .1, type: 'bandpass', f: 500, to: 3800, q: 2, at: .02, attack: tr * .7 });
    G.pose[a.side > 0 ? 0 : 1] = 1; next();
  }
  function cut(s, lx) {
    const p = tofu.cut(lx), old = G.x; G.cuts++; G.inv = .9; G.x += p.shift; hit = .09; slow = .3; shake = .7; tofu.face('aie'); G.fear = -.8;
    const m = tofu.chunk(p.w); m.position.set(old + p.cx, tofu.H / 2, ZT); sc.S.add(m); chunks.push({ m, vx: p.dir * rnd(2.5, 4), vy: rnd(4, 6), vz: rnd(.5, 2.5), rx: rnd(-3, 3), rz: -p.dir * rnd(3, 7), t: 3 });
    sc.burst(old + lx, .7, ZT, 26, 'tofu', 1.1); sc.burst(old + lx, .7, ZT, 8, 'spark'); const f = $('.tf-flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
    audio.noise({ dur: .16, vol: .5, type: 'lowpass', f: 2600, to: 300 }); audio.tone({ f: 420, to: 90, type: 'sine', dur: .22, vol: .4 }); pop(`−${Math.max(10, Math.round(p.w / 1.6 * 40) * 10)} g`, 'bad');
    if (tofu.w < MIN_W) die();
  }
  function die() {
    st = 'dying'; ui.dataset.st = st; seq?.stop(); slow = .22; G.dt = 0; tofu.g.visible = false; for (const d of [-1, 1]) { const m = tofu.chunk(Math.max(.18, tofu.w / 2)); m.position.set(G.x + d * .12, tofu.H / 2, ZT); sc.S.add(m); chunks.push({ m, vx: d * 1.7, vy: 3.4, vz: .6, rx: d * .6, rz: -d * 2.4, t: 9 }); } sc.burst(G.x, .7, ZT, 40, 'tofu', 1.4);
    ui.classList.add('dead'); const c = $('.tf-cut'); c.innerHTML = '<i></i><b>一刀両断</b>'; audio.taiko({ vol: 1, f: 60 }); audio.tone({ f: 3200, to: 1400, type: 'sine', dur: 1.4, vol: .09, verb: true }); setTimeout(() => { if (!dead) { c.innerHTML = ''; end(); } }, 1900);
  }

  function update(dt) {
    G.t += dt; const S0 = G.stage; while (STAGES[G.stage + 1] && G.t >= STAGES[G.stage + 1].t) G.stage++;
    if (G.stage !== S0) { const s = STAGES[G.stage]; stageEl.replaceChildren(E('in', `<b>${s.k}</b><span>${s.name}</span>`)); if (G.stage) { audio.taiko({ vol: .9, f: 80 }); audio.taiko({ vol: .9, f: 110, at: .16 }); } sc.chef.arms[1].k.visible = !!s.twin; }
    if (!G.goal && G.t >= GOAL) { G.goal = true; result.won = true; pop('30 secondes ! Continue…', 'good'); audio.badge(); ui.classList.add('goal'); }
    // joueur
    const dir = (held.has('R') ? 1 : 0) - (held.has('L') ? 1 : 0), mx = 9.6; G.v += (dir * mx - G.v) * (1 - Math.exp(-dt * (dir ? 14 : 11))); G.x += G.v * dt; const lim = EDGE - tofu.w / 2 + .3; if (Math.abs(G.x) > lim) { G.x = Math.sign(G.x) * lim; G.v *= -.25; } G.inv -= dt;
    // chef
    if (G.act) { const a = G.act; a.t += dt; const k = Math.min(1, a.t / a.w); for (const s of a.sl) s.warn(k, T); if (k >= 1) slam(); } else if ((G.wait -= dt) <= 0) plan();
    // lignes
    let danger = false; const hw = tofu.w / 2;
    for (const s of slashes) {
      if (s.live) { s.p += s.v * dt; const z = ZK + (ZE - ZK) * s.p; const d = s.at(ZT) - G.x; if (z < ZT && z > -3 && Math.abs(d) < hw + .5) danger = true;
        if (z > ZT - .6 && z < ZT + .5) { const lx = s.at(Math.min(z, ZT + .5)) - G.x; s.min = Math.min(s.min ?? 9, Math.abs(lx) - hw); if (Math.abs(lx) < hw - .015 && G.inv <= 0) { s.live = true; s.min = 9; s.did = true; cut(s, lx); if (st !== 'play') return; } }
        else if (z >= ZT + .5 && !s.sc) { s.sc = true; if (!s.did && s.min < .17 && G.inv <= 0) { G.near++; pop('間一髪 Au poil !', 'near'); audio.pluck(midi(86), { vol: .3 }); tofu.face('cool'); G.fear = -.5; } }
        if (s.p >= 1) { s.live = false; s.f = 1; sc.burst(s.x1, 0, ZE, 3); } s.set(Math.min(1.02, s.p), 1); }
      else { s.f -= dt * 1.6; s.set(1.02, Math.max(0, s.f)); if (s.f <= 0) { s.kill(); s.gone = true; } }
    }
    slashes = slashes.filter(s => !s.gone); G.fear = (G.fear || 0) + dt; if (G.fear > 0) tofu.face(danger ? 'peur' : 'ok');
    tEl.textContent = f1(G.t); tBar.style.transform = `scaleX(${Math.min(1, G.t / GOAL)})`; const w = Math.max(0, Math.round(tofu.w / 1.6 * 40) * 10); if (w !== G.w) { G.w = w; wEl.textContent = w + ' g'; wBar.style.transform = `scaleX(${w / 400})`; ui.classList.toggle('low', w < 180); }
    sc.mood(Math.min(1, G.t / 80));
  }
  function animate(dt, raw) {
    const c = sc.chef, a = G.act; T += dt; const sp = speedAt(G.t);
    const tx = a ? a.tx : st === 'intro' ? Math.sin(T * .6) * 2 : G.cx; G.cx += (tx - G.cx) * (1 - Math.exp(-dt * 11 * sp)); c.g.position.x = G.cx; const vx = tx - G.cx;
    c.arms.forEach((m, i) => {
      const act = a && (a.side > 0 ? 0 : 1) === i, k = act ? Math.min(1, a.t / a.w) : 0; G.pose[i] = Math.max(0, G.pose[i] - dt * 3.4 * sp); let phi, wr;
      if (act) { const up = Math.min(1, k * 1.9), e = up * up * (3 - 2 * up), dn = k > .87 ? (k - .87) / .13 : 0; phi = -.95 - e * 1.95 + dn * dn * 1.95; wr = .6 + e * .55 - dn * .2; }
      else if (G.pose[i] > 0) { phi = -.92 - (1 - G.pose[i]) * .1; wr = .92 - (1 - G.pose[i]) * .2; }
      else { phi = m.k.visible ? -1.15 : -.62; wr = .62; if (st === 'intro') phi += Math.sin(T * 5 + i) * .12; }
      const s = act || G.pose[i] > .5 ? 1 : 1 - Math.exp(-dt * 12); m.phi += (phi - m.phi) * s; m.wr += (wr - m.wr) * s; m.a.rotation.set(m.phi, 0, m.k.visible ? 0 : m.s * .16); m.k.rotation.x = m.wr;
    });
    const wind = a ? Math.min(1, a.t / a.w) : 0, ln = Math.max(G.pose[0], G.pose[1]); G.lean += ((ln > .4 ? .2 : -wind * .12) - G.lean) * (1 - Math.exp(-dt * 22)); c.body.rotation.set(G.lean, 0, -vx * .03); c.body.position.y = -1.2 + Math.sin(T * 2.4) * .04 - ln * .12;
    c.head.rotation.set(-G.lean * .4 + .1, Math.atan2(G.x - G.cx, 12) * 1.3, Math.sin(T * 1.3) * .03); const rage = Math.min(1, G.t / 60); for (const e of c.eyes) { e.p.position.x = e.x + Math.max(-.08, Math.min(.08, (G.x - G.cx) * .02)); e.w.material.color.setRGB(1, 1 - rage * .35 * wind, 1 - rage * .6 * wind); } c.brows.forEach((b, i) => { b.position.y = .25 - wind * .05 - rage * .03; }); c.mouth.scale.y = 1 + wind * 1.6 + ln * 3; c.tails.forEach((t, i) => t.rotation.z = .8 + i * .3 + Math.sin(T * 6 + i) * .14 - vx * .1);
    // tofu
    const g = tofu.g; g.position.x = G.x; tofu.U.value += (-G.v * .016 - tofu.U.value) * (1 - Math.exp(-raw * 16)); const idle = Math.sin(T * 5) * .02, sq = 1 + idle - Math.min(.1, Math.abs(G.v) * .008) - shake * .12 * Math.sin(T * 40); g.scale.set(1 + (1 - sq) * .5, sq, 1 + (1 - sq) * .5); g.visible = st !== 'dying' && st !== 'end' && !(G.inv > 0 && G.inv < .75 && Math.sin(T * 45) > .3);
    for (const k of chunks) { k.t -= dt; k.vy -= 15 * dt; const p = k.m.position; p.x += k.vx * dt; p.y += k.vy * dt; p.z += k.vz * dt; k.m.rotation.x += k.rx * dt; k.m.rotation.z += k.rz * dt; if (p.y < .45 && Math.abs(p.x) < 6.7 && p.z < 6.4 && k.vy < 0) { p.y = .45; k.vy *= -.3; k.vx *= .7; k.vz *= .7; k.rx *= .4; k.rz *= .4; } if (k.t < 0) sc.S.remove(k.m); } chunks = chunks.filter(k => k.t > 0);
    // caméra
    shake *= Math.exp(-raw * 7); const cam = sc.cam, h = () => (Math.random() - .5) * shake * .5;
    let px, py, pz, lx, ly, lz; if (st === 'intro') { px = Math.sin(T * .22) * 5; py = 3.6; pz = 10.2; lx = 0; ly = 2; lz = -4; } else if (st === 'dying' || st === 'end') { px = G.x * .75 + 1.4; py = 2.6; pz = 9.4; lx = G.x * .9; ly = .7; lz = 2; } else { px = G.x * .34; py = 5.3; pz = 12.3; lx = G.x * .16; ly = 1.75; lz = -2.2; }
    cam.u ||= { px, py, pz, lx, ly, lz }; const kk = 1 - Math.exp(-raw * (st === 'play' ? 6 : 2.6)); for (const [n, v] of Object.entries({ px, py, pz, lx, ly, lz })) cam.u[n] += (v - cam.u[n]) * kk; const u = cam.u; cam.position.set(u.px + h(), u.py + h(), u.pz); cam.lookAt(u.lx + h() * .4, u.ly, u.lz); cam.rotation.z += h() * .02 - G.v * .0012;
    sc.tick(dt);
  }
  function step(raw) { if (st === 'pause') return; let dt = raw; if (hit > 0) { hit -= raw; dt = 0; } slow += ((st === 'dying' ? .3 : 1) - slow) * (1 - Math.exp(-raw * 5)); dt *= slow; if (st === 'play') update(dt); animate(dt, raw); }
  function loop(t) { raf = requestAnimationFrame(loop); const raw = Math.min(.04, Math.max(0, (t - last) / 1000)); last = t; step(raw); sc.R.render(sc.S, sc.cam);
    // machine lente : on baisse la définition plutôt que la fluidité
    if (raw > .005 && raw < .04) { avg += (raw - avg) * .02; if (avg > .024 && ++slowN > 90 && sc.R.getPixelRatio() > .8) { sc.R.setPixelRatio(Math.max(.75, sc.R.getPixelRatio() * .75)); slowN = 0; } } }

  /* ── Musique : koto et taiko, de plus en plus pressés ── */
  function music() {
    const SC = [50, 55, 57, 58, 62, 63, 67, 69, 70, 74, 75, 79]; let p = 5, bus = audio.ctx && audio.bus(.8, audio.music);
    const s = new Sequencer(92, 4, (n, t) => {
      const lv = Math.max(0, G.stage), k = n % 16; s.bpm = 92 + Math.min(80, G.t * .95);
      if (k === 0 || (k === 6 && lv > 0) || (k === 10 && lv > 1) || (k === 14 && lv > 2)) audio.taiko({ vol: k ? .3 : .5, f: k === 10 ? 125 : 85, t, bus }); if (lv > 2 && k % 2) audio.noise({ dur: .03, vol: .07, type: 'bandpass', f: 2600, t, bus });
      if (k === 0) audio.pluck(midi((n >> 4) % 4 === 3 ? 39 : 38), { vol: .6, t, bus, bright: .4 });
      const dens = [.5, .6, .7, .78, .85, .9, .95][lv]; if ((k % 2 === 0 || lv > 3) && Math.random() < (k % 4 === 0 ? dens + .1 : dens * .62)) { p = Math.max(1, Math.min(SC.length - 1, p + (Math.random() * 5 | 0) - 2)); audio.pluck(midi(SC[p]), { vol: k % 4 ? .32 : .46, t, bus, bright: .7 }); if (Math.random() < .12) audio.pluck(midi(SC[p]), { vol: .25, t: t + .07, bus, bright: .7 }); }
      if (k === 0 && (n >> 4) % 4 === 1 && audio.ctx) { const c = audio.ctx, o = c.createOscillator(), g = c.createGain(), v = c.createOscillator(), vg = c.createGain(), f = midi([74, 70, 69, 67][Math.random() * 4 | 0]); o.type = 'sine'; o.frequency.setValueAtTime(f * .94, t); o.frequency.exponentialRampToValueAtTime(f, t + .18); v.frequency.value = 5.4; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .013, t + .9); v.connect(vg).connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.13, t + .2); g.gain.linearRampToValueAtTime(0, t + 1.9); o.connect(g).connect(bus); g.connect(audio.verb); o.start(t); v.start(t); o.stop(t + 2); v.stop(t + 2); }
    }); return s;
  }

  const map = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R' };
  const kd = e => {
    if (map[e.code]) { e.preventDefault(); held.add(map[e.code]); return; } if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (st === 'intro' || st === 'end') { audio.ok(); begin(); } else if (st === 'pause') resume(); }
    else if (e.code === 'KeyP') st === 'pause' ? resume() : pause();
    else if (e.code === 'Escape') { if (st === 'play') pause(); else if (st === 'intro') quit({ quit: true }); else if (st === 'pause') { if (G.t >= GOAL || result.score) { result = { won: result.won || G.t >= GOAL, score: Math.max(result.score, G.t) }; quit(result); } else quit({ won: false, score: 0 }); } else if (st === 'end') quit(result); }
  };
  const ku = e => map[e.code] && held.delete(map[e.code]); let over = false; const quit = r => { if (over) return; over = true; seq?.stop(); st = 'over'; done(r); };
  const vis = () => !vis.off && (document.hidden || !document.hasFocus()) && pause(); addEventListener('keydown', kd); addEventListener('keyup', ku); document.addEventListener('visibilitychange', vis); addEventListener('blur', vis);
  return {
    destroy() { dead = true; cancelAnimationFrame(raf); seq?.stop(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', vis); removeEventListener('blur', vis); sc?.destroy(); },
    dbg: { vis, get G() { return G; }, get st() { return st; }, held, begin, sim(s, bot) { cancelAnimationFrame(raf); const cx = audio.ctx; audio.ctx = null; for (let i = 0; i < s * 60 && st === 'play'; i++) { bot?.(G, slashes, tofu); step(1 / 60); } audio.ctx = cx; sc.R.render(sc.S, sc.cam); return { st, t: G.t, w: tofu.w, near: G.near, cuts: G.cuts }; }, go() { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }, get slashes() { return slashes; }, get tofu() { return tofu; }, get sc() { return sc; } },
  };
}
const clamp = x => Math.max(-EDGE + .35, Math.min(EDGE - .35, x)), rnd = (a, b) => a + Math.random() * (b - a);
