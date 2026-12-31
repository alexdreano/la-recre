// « Splatch » : un monde blanc, des boules de peinture, et tout s'éveille en couleur.
import { audio, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { THREE, PI, COUL, V, rnd, borne } from './formes.js';
import { creerScene } from './scene.js';
import { MONDES, construire } from './mondes.js';
import { creerMusique } from './musique.js';
import { creerFinesse } from '../../commun/rendu/finesse.js';
import { preparerMatieres } from '../../commun/rendu/preparer.js';

/* ── Réglages faciles à retoucher ── */
const CADENCE = .135, RAYON = [.82, 1.12], ASSEZ = .84; // temps entre deux boules, taille des taches, part du monde à éveiller pour gagner
const NM = MONDES.length, HEX = COUL.map(c => new THREE.Color().setHex(parseInt(c.slice(1), 16), THREE.LinearSRGBColorSpace)), RAY = new THREE.Raycaster(), P2 = new THREE.Vector2();
const temps = s => `${s / 60 | 0} min ${String(Math.floor(s % 60)).padStart(2, '0')}`, FL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

export function start(root, { best = 0, garder, tactile, done }) {
  const pot = (i, c) => `<button type="button" class="sp-pot${i > 6 ? ' arc' : ''}" data-c="${i}" style="--c:${c}" aria-label="${['Rouge', 'Orange', 'Jaune', 'Vert', 'Bleu', 'Violet', 'Rose', 'Arc-en-ciel'][i]}"><i></i></button>`;
  const ui = E('jeu splatch', `<div class="sp-haut"><div class="sp-jauge"><i></i></div><div class="sp-mondes">${'<i></i>'.repeat(NM)}</div></div><button type="button" class="sp-tour g" aria-label="Tourner à gauche">${FL}</button><button type="button" class="sp-tour d" aria-label="Tourner à droite">${FL}</button><div class="sp-palette">${[...COUL, '#fff'].map((c, i) => pot(i, c)).join('')}</div><button type="button" class="sp-suite" data-touche="Space" aria-label="Monde suivant">${FL}</button><div class="sp-mire"><i></i></div><div class="sp-blanc"><i></i></div><div class="panneau"></div><div class="charge">Un instant…</div>`);
  root.append(ui); const $ = s => ui.querySelector(s), $$ = s => [...ui.querySelectorAll(s)], panel = $('.panneau'), jauge = $('.sp-jauge'), ronds = [...$('.sp-mondes').children], pots = $$('.sp-pot'), mire = $('.sp-mire'), voile = $('.sp-blanc'), [bG, bD] = $$('.sp-tour');
  const mus = creerMusique(), vis = {}, held = new Set(), doigts = new Map();
  let sc, m, st = 'load', raf = 0, last = 0, dead = false, over = false, T = 0, img = 0, record = best, chrono = +lire('splatch:temps') || 0, G = {}, coulures = [], photos = [], cour = 7, change = 0;
  const vue = { a: 0, va: 0, d: 40, y: 1, p: .4, ox: 0, oy: 0, neuf: true }, vise = { x: innerWidth / 2, y: innerHeight * .48, vx: 0, vy: 0, clavier: false };
  const setSt = s => { st = s; ui.dataset.st = s; };

  creerScene(root, tactile).then(s => { if (dead) return s.destroy(); sc = s; charger(0); intro(); preparerMatieres(sc.R, sc.S, sc.cam); $('.charge').remove(); last = performance.now(); raf = requestAnimationFrame(loop); })
    .catch(e => { console.error(e); $('.charge').textContent = "Impossible d'afficher la 3D sur cet appareil."; });

  /* ── Mondes ── */
  function charger(i) {
    m?.detruire(); coulures = []; m = construire(i, sc.P, sc.S, tactile); sc.monde(m.d); mus.monde(i);
    Object.assign(G, { i, eveils: 0, fin: 0, depuis: 0, bot: 0, tour: 0, ciel: 0, cielV: 0, prochain: 0, appels: [], vers: 0, photo: false, n: 0 }); G.but = Math.ceil(m.els.length * ASSEZ); vue.a = -.25; vue.va = 0; vue.neuf = true;
    jauge.replaceChildren(...Array.from({ length: G.but }, () => document.createElement('i'))); ronds.forEach((r, k) => { r.className = k < i ? 'fait' : k === i ? 'ici' : ''; }); ui.classList.remove('gagne'); sc.lumiere(vue.a); G.lum = vue.a;
  }
  // d'un monde à l'autre : tout redevient blanc
  function passer(i) { if (change) return; change = 1; voile.classList.add('on'); doigts.clear(); setTimeout(() => { if (dead) return; charger(i); last = performance.now(); requestAnimationFrame(() => requestAnimationFrame(() => { voile.classList.remove('on'); change = 0; })); }, 380); }

  /* ── Fiches ── */
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  const marque = () => chrono ? `les ${NM} mondes en ${temps(chrono)}` : `${record} monde${record > 1 ? 's' : ''} sur ${NM}`;
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Splatch</h2><p>Le monde est tout blanc.<br>Lance ta peinture, et tout s'éveille !</p><dl class="cmd">${tactile ? '<dt>Touche</dt><dd>lancer la peinture</dd><dt>Garde le doigt posé</dt><dd>en lancer plein</dd>' : '<dt><kbd>Clic</kbd></dt><dd>lancer la peinture</dd><dt><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></dt><dd>viser, puis <kbd>Espace</kbd></dd><dt><kbd>C</kbd></dt><dd>changer de couleur</dd>'}</dl>${record ? `<p class="record">Ton record : ${marque()}</p>` : ''}${boutons('Jouer')}`)); }
  function begin() { audio.unlock(); G.t = 0; G.faits = 0; G.neuf = false; photos = []; held.clear(); doigts.clear(); panel.replaceChildren(); vise.x = innerWidth / 2; vise.y = innerHeight * .48; mus.start(); setSt('play'); if (G.i !== 0 || G.n || m.els.some(e => e.choc || e.eveille)) charger(0); choisir(cour); }
  function pause() { if (st !== 'play') return; setSt('pause'); held.clear(); doigts.clear(); mus.stop(); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); panel.replaceChildren(); mus.start(); last = performance.now(); }
  function fin() {
    setSt('end'); const rec = !chrono || G.t < chrono; if (rec) { chrono = Math.floor(G.t); ecrire('splatch:temps', String(chrono)); } audio.badge(); held.clear(); doigts.clear();
    panel.replaceChildren(E('carte', `<h2 class="phrase">Quel artiste !</h2><div class="sp-photos">${photos.map((p, i) => `<img src="${p}" alt="Ton monde ${i + 1}" style="--r:${[-4, 3, -2, 4][i % 4]}deg">`).join('')}</div><p>${NM} mondes coloriés en ${temps(G.t)}</p><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${marque()}`}</p>${boutons('Rejouer', QUITTER)}`));
  }

  /* ── Couleurs ── */
  function choisir(i) { cour = (i + 8) % 8; pots.forEach((p, k) => p.classList.toggle('on', k === cour)); mire.style.setProperty('--c', cour > 6 ? COUL[G.tour % 7] : COUL[cour]); mire.classList.toggle('arc', cour > 6); }
  const couleur = () => { if (cour < 7) return cour; const c = G.tour++ % 7; mire.style.setProperty('--c', COUL[G.tour % 7]); return c; };

  /* ── Lancer : la boule suit le point touché, même s'il bouge ── */
  function rayon(x, y) { P2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); RAY.setFromCamera(P2, sc.cam); return RAY.intersectObjects(m.meshes, false)[0]; }
  function lancerBoule(x, y, c = couleur()) {
    const h = rayon(x, y), dep = V((x / innerWidth - .5) * 1.6, -2.6, -7).applyMatrix4(sc.cam.matrixWorld), b = { p: dep.clone(), d: V(0, 0, 1), dep, t: 0, ci: c, c: COUL[c], r: .3 };
    if (h) { b.mesh = h.object; b.l = h.object.worldToLocal(h.point.clone()); b.nl = h.face.normal.clone(); b.dur = .2 + h.distance * .0062; } else { b.fin = RAY.ray.at(44, V()).add(V(0, -6, 0)); b.dur = .75; }
    sc.boules.push(b); G.n++; if (st === 'play') mus.lance();
  }
  const A = V(), B = V(), N = V(), TG = V(), BI = V();
  function vol(dt) {
    for (let i = sc.boules.length - 1; i >= 0; i--) {
      const b = sc.boules[i]; b.t += dt / b.dur; const u = Math.min(1, b.t); A.copy(b.p); B.copy(b.mesh ? b.mesh.localToWorld(b.p.copy(b.l)) : b.fin); b.p.lerpVectors(b.dep, B, u); b.p.y += 4 * u * (1 - u) * 1.35; b.d.copy(b.p).sub(A); if (b.d.lengthSq() < 1e-6) b.d.set(0, 0, -1); b.r = .2 + .1 * u;
      if (Math.random() < .55) sc.goutte(b.p, [rnd(-.4, .4), rnd(-.6, .2), rnd(-.4, .4)], b.c, .055, .35, -5);
      if (b.t >= 1) { sc.boules.splice(i, 1); if (b.mesh) toucher(b, B); }
    }
  }
  function toucher(b, p) {
    const el = b.mesh.el, n = N.copy(b.nl).transformDirection(b.mesh.matrixWorld).clone(), r = rnd(...RAYON) * (Math.random() < .12 ? 1.18 : 1), pt = p.clone(); sc.P.tache(pt, n, r, HEX[b.ci]); el.vc += 2.1 / Math.max(.8, el.rayon * .6); el.bouge = true; if (st === 'play') mus.tache(b.ci, el.eveille);
    TG.set(0, 1, 0); if (Math.abs(n.y) > .9) TG.set(1, 0, 0); TG.cross(n).normalize(); BI.crossVectors(n, TG);
    for (let i = 0; i < 11; i++) { const a = rnd(0, 6.28), s = rnd(1.2, 3.6), k = rnd(.6, 2.4); sc.goutte(pt, [n.x * k + (TG.x * Math.cos(a) + BI.x * Math.sin(a)) * s, n.y * k + (TG.y * Math.cos(a) + BI.y * Math.sin(a)) * s + 1.2, n.z * k + (TG.z * Math.cos(a) + BI.z * Math.sin(a)) * s], b.c, rnd(.04, .1), rnd(.35, .7), -11); }
    // coulures : sur ce qui penche, la peinture descend lentement
    if (n.y < .86 && n.y > -.75) for (let i = 0, k = 2 + (Math.random() * 3 | 0); i < k && coulures.length < 44; i++) { const x = rnd(-.62, .62) * r, q = pt.clone().addScaledVector(TG, x).addScaledVector(BI, rnd(-.1, .1) * r); coulures.push({ mesh: b.mesh, p: q, n: n.clone(), c: HEX[b.ci], r: rnd(.05, .095), v: rnd(.7, 1.5), reste: r * rnd(.55, .95) * Math.sqrt(1 - Math.min(.9, x * x / r / r)) + rnd(.1, 1.0), t: 0, neuf: true }); }
    if (el.sol) for (let i = 0; i < 3; i++) { A.copy(pt).addScaledVector(TG, rnd(-.75, .75)).addScaledVector(BI, rnd(-.75, .75)).addScaledVector(n, 1); RAY.set(A, B.copy(n).negate()); RAY.far = 2; const h = RAY.intersectObject(b.mesh, false)[0]; RAY.far = Infinity; if (h) { B.copy(h.face.normal).transformDirection(b.mesh.matrixWorld); if (B.y > .3 || m.d.rond) sc.pousser(h.point, B, COUL[(b.ci + 3) % 7]); } }
    couvrir(pt, n, r, b.ci);
  }
  // quels points de contrôle cette tache recouvre-t-elle ?
  function couvrir(p, n, r, ci) {
    for (const e of m.els) {
      if (!e.eveille && e.centre.distanceTo(p) > r + e.rayon + .5) continue; let neuf = 0;
      if (!e.eveille) for (const q of e.meshes) { A.copy(p); q.worldToLocal(A); const s = q.matrixWorld.getMaxScaleOnAxis(), l = (r * .8 / s) ** 2; B.copy(n).transformDirection(q.matrixWorld.clone().invert()); for (const o of q.pts) if (!o.ok && o.p.distanceToSquared(A) < l && (e.mince || o.n.dot(B) > -.1)) { o.ok = true; neuf++; } }
      if (!neuf) continue; e.coups.set(ci, (e.coups.get(ci) || 0) + neuf); e.fait = (e.fait || 0) + neuf; if (!e.eveille && e.fait / e.total >= e.seuil) eveiller(e, p);
    }
  }
  const lavis = (k, c, l) => { const h = {}; k.set(COUL[c]).getHSL(h, THREE.SRGBColorSpace); k.setHSL(h.h, .95, l, THREE.SRGBColorSpace); };
  function eveiller(e, p) {
    if (e.eveille) return; e.eveille = true; e.appel = 0; const l = [...e.coups].sort((a, b) => b[1] - a[1]).map(q => q[0]), c = l[0] ?? (Math.random() * 7 | 0), d = l[1] ?? (c + 1) % 7, u = e.mat.u; u.uAppel.value = 0; lavis(u.uLave.value, c, .74); lavis(u.uLave2.value, d, .8); u.uFO.value.copy(p); u.uFR.value = 0; e.vc -= 2.4; G.depuis = 0;
    const seg = jauge.children[G.eveils]; if (seg) { seg.style.setProperty('--c', COUL[c]); seg.className = 'on'; } G.eveils++; if (st === 'play') { mus.eveil(e.type, G.eveils); mus.niveau(G.eveils / G.but, !!G.fin); }
    for (let i = 0; i < (G.fin ? 10 : 26); i++) { const a = rnd(0, 6.28), h = rnd(-.2, 1), k = Math.sqrt(1 - h * h), s = rnd(2, 4.6); sc.goutte(A.copy(e.centre).add(B.set(Math.cos(a) * k, h, Math.sin(a) * k).multiplyScalar(e.rayon * (e.sol ? .3 : .6))), [Math.cos(a) * k * s, h * s + 2, Math.sin(a) * k * s], COUL[l.length > 1 && i % 2 ? d : c], rnd(.06, .13), rnd(.6, 1.2), -6); }
    if (!G.fin && G.eveils >= G.but) gagner();
  }
  // assez de couleur : ce qui restait blanc s'éveille en cascade, et tout le monde fait la fête
  function gagner() { G.fin = .001; if (st === 'play') { G.faits = G.i + 1; record = Math.max(record, G.faits); garder(record); mus.fin(); mus.niveau(1, true); doigts.clear(); held.clear(); } ronds[G.i].className = 'fait'; ui.classList.add('gagne'); G.reste = m.els.filter(e => !e.eveille); }

  function suivreCoulures(dt) {
    for (let i = coulures.length - 1; i >= 0; i--) {
      const c = coulures[i]; c.t += dt; let l = c.v * dt * borne(c.reste * 2.2, .12, 1); c.cum = (c.cum || 0) + l; if (c.cum < .055) continue; l = c.cum; c.cum = 0; c.reste -= l; if (c.reste <= 0) { coulures.splice(i, 1); continue; }
      A.set(0, -1, 0).addScaledVector(c.n, c.n.y); const pente = A.length(); if (pente < .25) { coulures.splice(i, 1); continue; } A.normalize(); B.copy(c.p).addScaledVector(A, l).addScaledVector(c.n, .22); RAY.set(B, TG.copy(c.n).negate()); RAY.far = .55; const h = RAY.intersectObject(c.mesh, false)[0]; RAY.far = Infinity; if (!h) { coulures.splice(i, 1); continue; }
      sc.P.trait(c.p, h.point, c.r * (c.reste < .12 ? 1.25 : 1) + .035, c.c, c.mesh); c.p.copy(h.point); c.n.lerp(BI.copy(h.face.normal).transformDirection(c.mesh.matrixWorld), .5).normalize();
    }
  }

  /* ── Robot : colorie tout seul derrière la fiche de départ, et sert aux essais ── */
  function robot() {
    const L = m.els.filter(e => !e.eveille); if (!L.length) return; for (let k = 0; k < 14; k++) {
      const e = L[Math.random() * L.length | 0], q = e.meshes[Math.random() * e.meshes.length | 0], o = q.pts[Math.random() * q.pts.length | 0]; if (!o || o.ok) continue; A.copy(o.n).transformDirection(q.matrixWorld); B.copy(o.p); q.localToWorld(B); if (A.dot(TG.copy(sc.cam.position).sub(B).normalize()) < .2) continue; B.project(sc.cam); if (Math.abs(B.x) > .97 || Math.abs(B.y) > .95) continue;
      const x = (B.x + 1) / 2 * innerWidth, y = (1 - B.y) / 2 * innerHeight; if (rayon(x, y)?.object.el !== e) continue; lancerBoule(x, y); return true;
    }
  }

  /* ── Une image ── */
  const DROITE = () => (held.has('R') ? 1 : 0) - (held.has('L') ? 1 : 0), BAS = () => (held.has('D') ? 1 : 0) - (held.has('U') ? 1 : 0);
  function update(dt) {
    let tv = G.tv || 0;
    if (!G.fin && !change) {
      G.t += dt; const dx = DROITE(), dy = BAS(), H = Math.min(innerWidth, innerHeight) * 1.05, k = 1 - Math.exp(-dt * 11); vise.vx += (dx * H - vise.vx) * k; vise.vy += (dy * H - vise.vy) * k;
      if (dx || dy) { vise.clavier = true; } if (vise.clavier) { vise.x += vise.vx * dt; vise.y += vise.vy * dt; const b = innerWidth * .12; if (vise.x > innerWidth - b) { vise.x = innerWidth - b; if (dx > 0) tv = 1; } if (vise.x < b) { vise.x = b; if (dx < 0) tv = -1; } vise.y = borne(vise.y, innerHeight * .1, innerHeight * .9); }
      G.prochain -= dt; if (held.has('F') && G.prochain <= 0) { lancerBoule(vise.x, vise.y); G.prochain = CADENCE; } for (const d of doigts.values()) { d.t -= dt; if (d.t <= 0) { lancerBoule(d.x, d.y); d.t = CADENCE; } }
      G.depuis += dt; appeler(dt);
    }
    vue.va += (tv * 1.55 - vue.va) * (1 - Math.exp(-dt * 7)); vue.a += vue.va * dt;
  }
  // les derniers coins blancs se signalent : l'objet frémit et ses parties blanches luisent ; hors de vue, la flèche du bon côté bat
  function appeler(dt) {
    G.scrute = (G.scrute || 0) - dt; if (G.scrute < 0) {
      G.scrute = .4; const reste = m.els.filter(e => !e.eveille && !e.sol), aide = G.depuis > 7 || G.eveils > G.but * .6, ec = e => { let d = e.angle - vue.a; return Math.atan2(Math.sin(d), Math.cos(d)); }; for (const e of m.els) e.sig = false; G.vers = 0;
      if (aide) { const vus = reste.filter(e => Math.abs(ec(e)) < 1.15 || Math.hypot(e.centre.x, e.centre.z) < 2); vus.sort((a, b) => (b.fait || 0) / b.total - (a.fait || 0) / a.total).slice(0, 3).forEach(e => { e.sig = true; }); if (!vus.length) { const g = reste.length ? reste : m.els.filter(e => !e.eveille); const p = g.sort((a, b) => Math.abs(ec(a)) - Math.abs(ec(b)))[0]; if (p && !p.sol) G.vers = Math.sign(ec(p)); else if (p) p.sig = true; } }
      bG.classList.toggle('la', G.vers < 0); bD.classList.toggle('la', G.vers > 0);
    }
  }
  function placer() { const c = sc.cam; c.position.set(Math.sin(vue.a) * Math.cos(vue.p) * vue.d, vue.y + Math.sin(vue.p) * vue.d, Math.cos(vue.a) * Math.cos(vue.p) * vue.d); c.lookAt(0, vue.y, 0); c.setViewOffset(innerWidth, innerHeight, vue.ox * innerWidth, vue.oy * innerHeight, innerWidth, innerHeight); c.updateMatrixWorld(); }
  function animate(dt) {
    T += dt; const attente = st === 'intro', c = sc.cam, debout = c.aspect < 1, k = v => 1 - Math.exp(-dt * v);
    if (attente) { vue.a += dt * .1; G.bot -= dt; if (G.bot < 0 && !G.fin) { G.bot = .42; robot(); } } if (st === 'end' || G.fin) vue.a += dt * .24 * borne(st === 'end' ? 1 : G.fin - 2.4);
    if (G.fin) { const a = G.fin; G.fin += dt; if (G.reste.length && Math.floor(a / .13) !== Math.floor(G.fin / .13)) { const e = G.reste.shift(); eveiller(e, e.sol ? A.set(0, 0, 0).clone() : e.centre); } if (G.fin < 7 || st === 'end') { if (Math.random() < dt * 5) { const a = rnd(0, 6.28), r = rnd(2, 8), q = V(Math.cos(a) * r, rnd(3, 8), Math.sin(a) * r), co = COUL[Math.random() * 7 | 0]; for (let i = 0; i < 16; i++) { const h = rnd(-1, 1), b = rnd(0, 6.28), s = 2.6 * Math.sqrt(1 - h * h); sc.goutte(q, [Math.cos(b) * s, h * 2.6 + 1, Math.sin(b) * s], co, .085, 1.1, -3); } } }
      if (st === 'play' && !G.photo && G.fin > 2.3) { G.photo = true; photographier(); } }
    let vif = false; for (const e of m.els) { const u = e.mat.u; if (e.eveille && u.uFR.value < 900) { u.uFR.value += dt * (e.sol ? 11 : 6.5); if (u.uFR.value > 26) u.uFR.value = 999; } const s = e.sig && !e.eveille ? Math.max(0, Math.sin(T * 5.2)) : 0; e.appel = (e.appel || 0) + ((s * .07) - (e.appel || 0)) * k(12); u.uAppel.value += ((e.sig && !e.eveille ? .35 + s * .65 : 0) - u.uAppel.value) * k(10); e.tick(dt, sc); if (e.eveille || e.bouge || e.appel > .002) vif = true; }
    sc.S.updateMatrixWorld(); vol(dt); suivreCoulures(dt);
    const but = borne(G.eveils / G.but); G.ciel += ((G.fin ? 1 : but * but * .62) - G.ciel) * k(1.6); sc.couleurCiel(G.ciel);
    // caméra : le monde tourne sur lui-même, la lumière reste avec nous
    const fiche = st !== 'play', fete = G.fin ? borne((G.fin - .8) / 2) : 0, dv = debout ? (fiche ? 48 : 41 + 6 * fete) : (fiche ? 33 : 28.5 + 2.5 * fete), pv = m.d.plonge ?? (debout ? .56 : .42 - .06 * fete), loin = m.d.loin || 1, yv = (m.d.vise ?? 1.15) - (fiche || debout ? 0 : .35), ox = fiche && !debout ? -.2 : 0, oy = fiche ? (debout ? st === 'end' ? .29 : .2 : 0) : debout ? .01 : 0, q = vue.neuf ? 1 : k(3); if (vue.neuf) vue.neuf = false;
    vue.d += (dv * loin - vue.d) * q; vue.p += (pv - vue.p) * q; vue.y += (yv - vue.y) * q; vue.ox += (ox - vue.ox) * q; vue.oy += (oy - vue.oy) * q; placer();
    if (Math.abs(vue.a - G.lum) > .004) { G.lum = vue.a; sc.lumiere(vue.a); }
    sc.tick(dt, vif && (!tactile || ++img % 2 === 0));
    mire.style.transform = `translate(${vise.x}px,${vise.y}px)`; const d0 = doigts.values().next().value; if (d0) { vise.x = d0.x; vise.y = d0.y; }
  }
  // photo souvenir : le même cadrage pour tous, quel que soit l'écran
  function photographier() {
    const { R, cam } = sc, pr = R.getPixelRatio(), p = .34, d = 29 * (m.d.loin || 1), y = m.d.vise ?? 1.2; R.setPixelRatio(1); R.setSize(560, 420, false); cam.clearViewOffset(); cam.aspect = 4 / 3; cam.updateProjectionMatrix(); cam.position.set(Math.sin(vue.a) * Math.cos(p) * d, y + Math.sin(p) * d, Math.cos(vue.a) * Math.cos(p) * d); cam.lookAt(0, y, 0); sc.rendre();
    const c = document.createElement('canvas'); c.width = 560; c.height = 420; c.getContext('2d').drawImage(R.domElement, 0, 0, 560, 420); photos[G.i] = c.toDataURL('image/jpeg', .86); R.setPixelRatio(pr); sc.taille(); placer();
  }
  function step(dt) { if (st === 'pause') return; if (st === 'play') update(dt); animate(dt); }
  const finesse = creerFinesse(k => sc.affiner(k));
  function loop(t) { raf = requestAnimationFrame(loop); const raw = Math.min(.04, Math.max(0, (t - last) / 1000)); last = t; step(raw); sc.rendre();
    finesse.image(t, st !== 'load' && st !== 'pause'); }
  function suivant() { if (!G.fin || G.fin < 1.6 || change) return; if (!G.photo) { G.photo = true; photographier(); } if (G.i + 1 < NM) passer(G.i + 1); else fin(); }

  /* ── Viser : souris et doigts, chacun lance là où il est ── */
  const libre = e => st === 'play' && !G.fin && !change && !e.target.closest?.('button, a, .carte');
  const pd = e => { if (!libre(e) || e.button > 0) return; audio.unlock(); mus.start(); vise.clavier = false; ui.classList.toggle('doigt', e.pointerType !== 'mouse'); vise.x = e.clientX; vise.y = e.clientY; if (e.isPrimary) doigts.clear(); doigts.set(e.pointerId, { x: e.clientX, y: e.clientY, t: CADENCE * 1.5 }); lancerBoule(e.clientX, e.clientY); };
  const pm = e => { const d = doigts.get(e.pointerId); if (d) { d.x = e.clientX; d.y = e.clientY; } if (e.pointerType === 'mouse') { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0) vise.clavier = false; if (!vise.clavier) { vise.x = e.clientX; vise.y = e.clientY; } mire.classList.toggle('non', !!e.target.closest?.('button, a')); } }, pu = e => doigts.delete(e.pointerId), perdu = () => { doigts.clear(); held.clear(); G.tv = 0; };
  root.addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu); addEventListener('pointercancel', pu); addEventListener('blur', perdu);
  for (const [b, s] of [[bG, -1], [bD, 1]]) { b.addEventListener('pointerdown', e => { e.preventDefault(); G.tv = s; try { b.setPointerCapture(e.pointerId); } catch { } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) b.addEventListener(n, () => { G.tv = 0; }); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') G.tv = s * .6; }); b.addEventListener('click', () => b.blur()); }
  pots.forEach((p, i) => { const f = e => { e.preventDefault(); if (st !== 'play') return; audio.unlock(); if (cour !== i) audio.select(); choisir(i); p.blur(); }; p.addEventListener('pointerdown', f); p.addEventListener('click', f); });
  const roul = e => { if (st !== 'play' || Math.abs(e.deltaY) < 4 || T - (G.roue || 0) < .12) return; G.roue = T; choisir(cour + Math.sign(e.deltaY)); }; root.addEventListener('wheel', roul, { passive: true });

  const MAP = { ArrowLeft: 'L', KeyA: 'L', KeyQ: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', KeyZ: 'U', ArrowDown: 'D', KeyS: 'D' }, quitter = () => { if (over) return; over = true; done({ score: record }); };
  const kd = e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; if (MAP[e.code]) { e.preventDefault(); held.add(MAP[e.code]); return; } if (e.code === 'Space') e.preventDefault(); if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } else if (st === 'play') { if (G.fin) suivant(); else { audio.unlock(); mus.start(); ui.classList.remove('doigt'); mire.classList.remove('non'); vise.clavier = true; held.add('F'); } } }
    else if (e.code === 'KeyC' && st === 'play') { choisir(cour + 1); audio.select(); } else if (/^Digit[1-8]$/.test(e.code) && st === 'play') { choisir(+e.code[5] - 1); audio.select(); }
    else if (e.code === 'KeyR' && st === 'pause') { G.n = 1; begin(); } else if (e.code === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (e.code === 'Escape') { if (st === 'play') pause(); else if (st !== 'load') quitter(); }
  }, ku = e => { if (MAP[e.code]) held.delete(MAP[e.code]); if (e.code === 'Space' || e.code === 'Enter') held.delete('F'); }; addEventListener('keydown', kd); addEventListener('keyup', ku);
  return {
    bilan: () => ({ score: G.faits }), etat: () => st, pause, reprendre, sonNeuf() { if (st === 'play') { mus.stop(); mus.start(); } },
    destroy() { dead = true; cancelAnimationFrame(raf); mus.stop(); for (const [n, f] of [['keydown', kd], ['keyup', ku], ['pointermove', pm], ['pointerup', pu], ['pointercancel', pu], ['blur', perdu]]) removeEventListener(n, f); root.removeEventListener('pointerdown', pd); root.removeEventListener('wheel', roul); m?.detruire(); sc?.destroy(); },
    dbg: { async releve() { // pour la version Rust (outils/scene-test/vivant/relever.mjs) : les quatre mondes côte à côte, un seul visible, tous peints dans le même atlas
        const { creerPeinture } = await import('./peinture.js'), noms = { ...sc.noms, mondes: [] }, plus = []; m.detruire(); sc.sansPousse(); const S = sc.S, faits = [];
        for (let i = 0; i < NM; i++) {
          const P = i ? creerPeinture(sc.R, tactile, sc.P.atlas) : sc.P; for (const f of faits) { f.G.visible = false; } const w = construire(i, P, S, tactile), pousse = sc.pousse(w.d); faits.push(w);
          noms.mondes.push({ G: w.G, pousse, els: w.els.map(e => ({ g: e.g, corps: e.corps, pivots: e.pivots, meshes: e.meshes, yeux: e.yeux, details: e.details.map(d => d.m), mat: e.mat, dmats: e.details.map(d => d.m.material), libre: e.libre || [] })) });
          plus.push({ ciel: w.d.ciel, rond: w.d.rond || 0, vise: w.d.vise ?? null, loin: w.d.loin || 1, plonge: w.d.plonge ?? null, ao: i, els: w.els.map(e => ({ type: e.type, v: e.variante || 0, seuil: e.seuil, sol: !!e.sol, mince: !!e.mince, vole: !!e.vole, centre: e.centre.toArray(), rayon: e.rayon, details: e.details.map(d => ({ c: d.c.toArray(), lueur: d.lueur, pousse: d.pousse })), yeux: e.yeux.map(o => o.r) })) });
        }
        faits.forEach((f, i) => { f.G.visible = !i; }); sc.rendre(); return { scenes: { lieu: S }, cameras: { cam: sc.cam }, noms, cibles: [sc.P.atlas.texture], textures: { atlas: [sc.P.atlas.texture], motif: [sc.P.motif], ao: faits.map(f => f.els[0].mat.u.uAO.value) }, plus: { mondes: plus } }; },
      vis, begin, charger, choisir, robot, lancerBoule, suivant, eveiller, vue, vise, held, doigts, get G() { return G; }, get m() { return m; }, get st() { return st; }, get sc() { return sc; }, get coulures() { return coulures; }, stop() { cancelAnimationFrame(raf); }, go() { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
      // sim(secondes, cadence) : avance sans attendre ; cadence = boules lancées par le robot chaque seconde
      sim(s, cad = 0) { cancelAnimationFrame(raf); const cx = audio.ctx; audio.ctx = null; let r = 0; for (let i = 0; i < s * 60 && st !== 'pause'; i++) { r += cad / 60; if (r >= 1 && !G.fin) { r -= 1; G.tv = robot() ? 0 : 1; } step(1 / 60); } G.tv = 0; audio.ctx = cx; sc.rendre(); return { st, monde: G.i, t: +(G.t || 0).toFixed(1), lancers: G.n, eveils: G.eveils, but: G.but, total: m.els.length, fin: +G.fin.toFixed(1) }; } },
  };
}
