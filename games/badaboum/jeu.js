// « Badaboum » : la grue balance des objets, on les lâche pour bâtir la tour la plus haute. Trois objets par terre, et tout s'écroule.
import { audio } from './son.js';
import { E, bouton } from './cadre.js';
import { THREE, PI, rnd, borne } from './formes.js';
import { creerScene } from './decor.js';
import { creerGrue, estrade, plancher, guirlande } from './grue.js';
import { fabriquer, preparer } from './objets.js';
import { OBJETS, NOMS, SOCLE, PALIER, SEUILS, boite } from './catalogue.js';
import { Corps, Monde, REG } from './physique.js';
import * as bruit from './bruits.js';
import { creerFinesse } from '../../commun/rendu/finesse.js';
import { preparerMatieres } from '../../commun/rendu/preparer.js';

/* ── Réglages faciles à retoucher ── */
const COEURS = 3, CHUTE = 2.1; // hauteur de lâcher, au-dessus de la tour
const VITESSE = n => Math.min(2.7, 1.35 + n * .034), AMPLEUR = n => Math.min(3.5, 2.5 + n * .035); // balancement de la grue, selon le nombre d'objets posés
const PRECIS = .17, FROTTE = REG.frotte, seuil = i => SEUILS[i] ?? SEUILS.at(-1) + 15 * (i - SEUILS.length + 1), LIEUX = ['Les toits !', 'Les nuages !', 'Les étoiles !'], LARGES = ['canape', 'fromage', 'livres', 'tambour', 'laveuse'];
const COEUR = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.5 2.5 12 2.5 8.3A5 5 0 0 1 12 6a5 5 0 0 1 9.500 2.3C21.500 12 19 15.500 12 21z"/></svg>', metres = v => Math.max(0, Math.round(v));

export function start(root, { best = 0, garder, tactile, done }) {
  const ui = E('jeu badaboum', '<div class="ba-score"><b></b><span></span></div><div class="ba-vie"></div><div class="ba-pop"></div><div class="panneau"></div><div class="charge">Un instant…</div>'); root.append(ui);
  const $ = s => ui.querySelector(s), panel = $('.panneau'), popEl = $('.ba-pop'), scoreEl = $('.ba-score b'), recEl = $('.ba-score span'), vieEl = $('.ba-vie');
  let sc, grue, st = 'load', raf = 0, last = 0, dead = false, over = false, T = 0, record = best, M, G = {}, guir = null; const vis = {}, vue = {};
  const setSt = s => { st = s; ui.dataset.st = s; };
  creerScene(root, tactile).then(s => { if (dead) return s.destroy(); sc = s; grue = creerGrue(sc.S); sc.S.add(estrade()); reset(true); intro(); step(.001); for (const n of [1, 2, 3]) sc.env(n); preparerMatieres(sc.R, sc.S, sc.cam); $('.charge').remove(); last = performance.now(); raf = requestAnimationFrame(loop); const L = NOMS.slice(), suite = () => { if (dead || !L.length) return; preparer(L.pop()); setTimeout(suite, 60); }; setTimeout(suite, 300); })
    .catch(e => { console.error(e); $('.charge').textContent = "Impossible d'afficher la 3D sur cet appareil."; });

  /* ── La partie ── */
  // demo : la petite tour de l'écran d'accueil
  function reset(demo) {
    for (const t of G.tour || []) sc.S.remove(t.o.g); for (const p of G.planchers || []) sc.S.remove(p.g); if (G.tenu) sc.S.remove(G.tenu.o.g); if (guir) { sc.S.remove(guir); guir = null; }
    REG.frotte = FROTTE; M = new Monde(); M.ajouter(new Corps([boite(-SOCLE.l, 0, SOCLE.l, SOCLE.h)], { fixe: true })); const sol = M.ajouter(new Corps([boite(-90, -9, 90, 0)], { fixe: true }));
    G = { t: 0, sol, tour: [], planchers: [], n: 0, vie: COEURS, haut: SOCLE.h, hautS: SOCLE.h, base: SOCLE.h, m: 0, palier: 0, phase: 'balance', tp: 0, serie: 0, recents: [], tenu: null, phi: 0, Y: SOCLE.h + 7, chute: 0, xs: 0 };
    if (demo) { let y = SOCLE.h; for (const [n, x] of [['canape', 0], ['vache', -.1]]) { const t = objet(n, false); t.c = M.ajouter(new Corps(OBJETS[n].formes, { x, y, fixe: true })); t.pose = true; G.tour.push(t); y += OBJETS[n].h; } G.haut = G.hautS = y; G.tenu = objet('gateau', false); }
    else { if (record >= 3) { guir = guirlande('Record ' + metres(record) + ' m'); guir.position.set(0, SOCLE.h + record, -2.6); sc.S.add(guir); } suivant(); } dessine();
  }
  function objet(nom, miroir) { const o = fabriquer(nom, miroir), d = OBJETS[nom]; sc.S.add(o.g); return { nom, o, d, miroir, x: 0, y: 0, a: 0, sq: 0, vsq: 0, z: 0, vz: 0, l: Math.max(...d.formes.flat().filter(p => p[1] > d.h - .16).map(p => Math.abs(p[0]))) * .8 }; }
  function suivant() {
    const premier = !G.tour.some(t => !t.perdu && !t.c.fixe), L = premier ? LARGES : NOMS.filter(k => OBJETS[k].des <= G.n), R = L.filter(k => !G.recents.includes(k)), P = R.length ? R : L, nom = P[Math.random() * P.length | 0]; G.recents = [...G.recents, nom].slice(premier ? -4 : -Math.min(9, L.length - 2));
    G.tenu = objet(nom, Math.random() < .5); G.phi = Math.random() < .5 ? -PI / 2 : PI / 2; G.entree = 1; G.phase = 'balance'; G.tp = 0;
  }
  function lacher() {
    if (st !== 'play' || G.phase !== 'balance' || G.entree > .25) return; const t = G.tenu; G.tenu = null; t.c = M.ajouter(new Corps(t.d.formes, { x: t.x, y: t.y, a: t.a, densite: t.d.densite, bas: t.d.bas, miroir: t.miroir })); t.neuf = true; G.tour.push(t); G.dernier = t; G.phase = 'chute'; G.tp = 0; bruit.lacher();
  }
  const vivants = () => G.tour.filter(t => !t.perdu && !t.c.fixe && t.pose);
  function poser(t, choc) { // premier contact avec la tour
    t.neuf = false; t.pose = true; G.phase = 'repos'; G.tp = 0; const s = choc && (choc.a === t.c ? choc.b : choc.a); bruit.boum(choc?.v || 5); bruit.cri(t.nom); if (!s || s === G.sol) return; G.n++;
    const sommet = s.monde.reduce((a, b) => b.y1 > a.y1 ? b : a), mx = (sommet.x0 + sommet.x1) / 2, e = Math.abs((t.c.x0 + t.c.x1) / 2 - mx), y = t.c.y0; sc.poussiere(t.c.x0 + .2, y, 6); sc.poussiere(t.c.x1 - .2, y, 6);
    if (s.fixe) return dessine(); if (e < PRECIS) { G.serie++; bruit.parfait(G.serie); sc.etoiles(t.c.x, y + .2, 16); for (const v of vivants()) { v.c.vx *= .3; v.c.w *= .3; } if (G.serie % 3 === 0 && G.vie < COEURS) { G.vie++; pop('Un cœur !'); } else pop(G.serie > 1 ? `Parfait ×${G.serie}` : 'Parfait !'); } else G.serie = 0; dessine();
  }
  function perdre(t) {
    t.perdu = true; if (st !== 'play') return; G.vie--; G.serie = 0; bruit.perdu(); if (t.c.y0 < .4) { bruit.boum(8); sc.poussiere(t.c.x, .1, 16, 1.3); } if (!t.pose) { t.neuf = false; G.phase = 'repos'; G.tp = 0; } if (G.vie <= 0) return ecrouler(); if (G.vie > 0) pop('Oups !'); dessine();
  }
  function monter() { // tout est calme et assez haut : des ballons apportent un nouveau plancher
    for (const t of vivants()) { t.c.fixe = true; t.c.vx = t.c.vy = t.c.w = 0; } const p = plancher(Math.min(2, G.palier)); p.y = G.haut + .01; p.t = 0; sc.S.add(p.g); G.planchers.push(p); G.phase = 'palier'; G.tp = 0; bruit.fanfare();
  }
  function arrive(p) { p.c = M.ajouter(new Corps([boite(-PALIER.l, 0, PALIER.l, PALIER.h)], { y: p.y, fixe: true, densite: .6 })); G.base = G.haut = p.y + PALIER.h; pop(LIEUX[G.palier] || 'Encore plus haut !', 'gros'); G.palier++; G.vie = Math.min(COEURS, G.vie + 1); bruit.ambiance(Math.min(3, G.palier)); bruit.boum(5); sc.etoiles(0, G.haut + .4, 26, 1.3); for (const x of [-2, 0, 2]) sc.poussiere(x, p.y, 5); dessine(); suivant(); }
  function ecrouler() { // la partie est finie : la tour entière s'effondre
    setSt('dying'); G.phase = 'fin'; G.tp = 0; dessine(); if (G.tenu) { G.tenu.fuite = 1; } bruit.craque(); pop('Badaboum !', 'gros'); bruit.musique(false); REG.frotte = .3; // tout devient glissant
    for (const t of G.tour) { t.vz = rnd(-1, 1); t.c.fixe = false; if (t.perdu) continue; const s = Math.random() < .5 ? -1 : 1; t.c.vx += s * rnd(1.2, 3.4); t.c.vy += rnd(1, 4.5); t.c.w -= s * rnd(.6, 3.2); } for (const p of G.planchers) if (p.c) { p.c.fixe = false; p.c.w = rnd(-1, 1); p.c.vx = rnd(-1.5, 1.5); p.eclats = p.g.children.slice(1).map(b => ({ b, t: rnd(.05, .9) })); }
  }
  function fin() { const m = metres(G.m), rec = m > metres(record); record = Math.max(record, m); garder(m); setSt('end'); popEl.replaceChildren(); panel.replaceChildren(E('carte', `<h2>${m} m</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${metres(record)} m`}</p><p>${G.n} objet${G.n > 1 ? 's' : ''} posé${G.n > 1 ? 's' : ''}</p>${boutons('Rejouer', QUITTER)}`)); bruit.fanfare(rec); }

  /* ── Fiches ── */
  function dessine() { const m = metres(G.m), a = m + '<small>m</small>'; if (scoreEl.innerHTML !== a) { scoreEl.innerHTML = a; if (m) { scoreEl.classList.remove('saut'); void scoreEl.offsetWidth; scoreEl.classList.add('saut'); } } recEl.textContent = record ? `Record ${metres(record)} m` : ''; vieEl.innerHTML = Array.from({ length: COEURS }, (_, i) => `<i${i < G.vie ? '' : ' class="non"'}>${COEUR}</i>`).join(''); }
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Badaboum</h2><p>Empile tout, le plus haut possible.<br>Trois objets par terre, et badaboum !</p><dl class="cmd">${tactile ? '<dt>Touche l\'écran</dt>' : '<dt><kbd>Espace</kbd> ou clic</dt>'}<dd>lâcher l'objet</dd></dl>${record ? `<p class="record">Ton record : ${metres(record)} m</p>` : ''}${boutons('Jouer')}`)); }
  function begin() { audio.unlock(); reset(); setSt('play'); panel.replaceChildren(); popEl.replaceChildren(); bruit.ambiance(0); bruit.musique(false); bruit.musique(true); }
  function pause() { if (st !== 'play') return; setSt('pause'); bruit.musique(false); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); panel.replaceChildren(); last = performance.now(); bruit.musique(true); }
  const pop = (t, c = '') => { const e = E('p ' + c, t); popEl.replaceChildren(e); setTimeout(() => e.remove(), c ? 1800 : 1300); };

  /* ── Mouvement ── */
  function update(dt) {
    G.t += dt; G.tp += dt; const fini = st === 'dying', d = fini ? dt * (G.tp < .7 ? .35 : Math.min(1, .35 + (G.tp - .7) * 1.6)) : dt; for (let r = d; r > 1e-5; r -= 1 / 60) { M.pas(Math.min(r, 1 / 60)); chocs(); }
    if (fini) return effondre(d); const v = vivants();
    // hauteur de la tour, et objets tombés
    for (const t of [...G.tour]) { if (t.c.fixe) continue; if (!t.perdu && (G.palier ? t.c.y1 < G.base - .1 && t.c.y < G.base - .7 : t.c.y0 < SOCLE.h - .3)) { perdre(t); if (st !== 'play') return; } if (t.perdu) { t.tp = (t.tp || 0) + dt; if (G.palier ? t.c.y1 < G.hautS - 14 || t.tp > 4 : t.tp > 1.1) { if (!G.palier) sc.etoiles(t.c.x, t.c.y, 10, .8, ['#ffffff', '#ffe9c9']); M.oter(t.c); sc.S.remove(t.o.g); G.tour.splice(G.tour.indexOf(t), 1); } } }
    G.haut = Math.max(G.base, ...v.filter(t => !t.perdu).map(t => t.c.y1));
    if (G.phase === 'repos') {
      const calme = v.every(t => t.c.dort > .25), haut = G.haut > SOCLE.h + seuil(G.palier); if (G.tp > .45 && (calme || G.tp > 1.1)) { const m = G.haut - SOCLE.h; if (m > G.m && v.length) { const a = G.m; G.m = m; if (guir && a <= record && m > record) { pop('Record battu !'); sc.etoiles(0, G.haut + .5, 34, 1.5); bruit.fanfare(); } dessine(); } }
      if (haut ? calme || G.tp > 4 : G.tp > .55 && (calme || G.tp > 1.15)) haut ? monter() : suivant();
    } else if (G.phase === 'palier') { const p = G.planchers.at(-1); p.t += dt / 2.1; if (p.t >= 1 && !p.c) { p.t = 1; arrive(p); } }
  }
  function chocs() {
    for (const c of M.chocs) { const t = G.tour.find(t => t.neuf && (t.c === c.a || t.c === c.b)); if (t) { poser(t, c); } else if (c.v > 2.2) { G.son = G.son || 0; if (T - G.son > .05) { G.son = T; bruit.boum(c.v * .8); const q = G.tour.find(t => t.c === c.a || t.c === c.b); if (st === 'dying' && q && Math.random() < .55) bruit.cri(q.nom); } sc.poussiere(c.x, c.y, st === 'dying' ? 7 : 3, Math.min(1.8, c.v / 6)); }
      for (const t of G.tour) if (t.c === c.a || t.c === c.b) t.vsq -= Math.min(5, c.v * .5); }
  }
  function effondre(d) {
    for (const t of G.tour) { if (t.c.y0 > .1) t.z = borne(t.z + t.vz * d, -2, 2); } for (const p of G.planchers) for (const e of p.eclats || []) if (e.t > 0 && (e.t -= d) <= 0) { e.b.visible = false; e.b.getWorldPosition(W); sc.etoiles(W.x, W.y, 7, .8, [e.b.teinte, '#ffffff']); bruit.eclate(); }
    const lents = G.tour.every(t => Math.abs(t.c.vx) + Math.abs(t.c.vy) < .5); if (G.tp > 9 || (G.tp > 3 && lents)) { G.fini = (G.fini || 0) + d; if (G.fini > .5) fin(); } else G.fini = 0;
  }

  const W = new THREE.Vector3();
  function animate(dt) {
    T += dt; const k = v => 1 - Math.exp(-dt * v), jeu = st === 'play' || st === 'pause'; G.hautS += (G.haut - G.hautS) * k(G.haut > G.hautS ? 3.2 : 2);
    // la grue
    const pp = G.phase === 'palier' ? 1.4 : 0; G.Y += (G.hautS + 6.9 + pp - G.Y) * k(4); let x = 0, xc = 0, y, a = 0, prise = null; const t = G.tenu; if (jeu || st === 'intro') { const w = VITESSE(G.n), A = st === 'intro' ? 1.5 : AMPLEUR(G.n); G.phi += dt * (st === 'intro' ? 1.2 : w); const s = Math.sin(G.phi); G.xs = A * s; if (t) { G.entree = Math.max(0, (G.entree || 0) - dt / .55); const e = G.entree * G.entree; x = G.xs + Math.sign(s || 1) * e * 11; xc = G.xs * .8 + Math.sign(s || 1) * e * 11; a = (x - xc) / 3 * .8; } else { x = G.xc0 ?? 0; xc = x; } }
    if (t) { const yb = G.hautS + CHUTE + t.d.h; if (t.fuite) { t.fuite += dt; x = (G.xc0 ?? 0) + (t.fuite - 1) ** 2 * 9; xc = x; } y = yb + .75; const px = x, r = a * .5; t.a = r; t.x = px + Math.sin(r) * t.d.h; t.y = yb - Math.cos(r) * t.d.h; const g = t.o.g; g.position.set(t.x, t.y, 0); g.rotation.z = r; prise = { x: t.x, y: t.y, a: r, l: t.l, bas: t.d.h - .03 }; G.xc0 = x; G.yc = y; }
    else { G.xc0 = (G.xc0 ?? 0) * Math.exp(-dt * 1.5); x = xc = G.xc0; G.yc += (G.hautS + CHUTE + 2.6 - G.yc) * k(5); y = G.yc; a = Math.sin(T * 7) * .12 * Math.exp(-(G.tp || 0) * 2); }
    grue.maj(G.Y, xc, x, y, a, prise, vue.y ?? 4);
    if (t && G.phase === 'balance' && jeu) { let bas = G.base; for (const q of G.tour) if (!q.perdu) for (const m of q.c.monde) if (t.x > m.x0 && t.x < m.x1) bas = Math.max(bas, m.y1); if (Math.abs(t.x) > SOCLE.l && bas === G.base) bas = G.palier ? G.base - 5 : 0; grue.viser(t.x, bas, t.y - .1, (1 - G.entree) * (G.n < 5 ? .95 : Math.max(.3, .95 - (G.n - 5) * .06)), T); } else grue.viser(0, 0, 0, 0, 0);
    // les objets : place, rebond de gelée, regards
    const sous = new Set(); for (const c of M.contacts.values()) if (Math.abs(c.ny) > .7) sous.add(c.a.y < c.b.y ? c.a : c.b); const peur = st === 'dying' || G.tour.some(q => q.perdu && q.c && !q.c.fixe);
    for (const q of t ? [...G.tour, t] : G.tour) {
      if (q.c) { const [px, py] = q.c.pied(); q.o.g.position.set(px, py, q.z); q.o.g.rotation.set(0, st === 'dying' || st === 'end' ? q.z * .25 : 0, q.c.a); } const o = q.o; if (Math.abs(q.sq) + Math.abs(q.vsq) > .001) { q.vsq += (-q.sq * 420 - q.vsq * 13) * dt; q.sq = borne(q.sq + q.vsq * dt, -.16, .16); o.corps.scale.set((1 - q.sq * .5) * Math.sign(o.corps.scale.x), 1 + q.sq, 1 - q.sq * .5); }
      if (o.mous) for (const m of o.mous) m.scale.y += ((q.c && sous.has(q.c) ? .1 : 1) - m.scale.y) * k(18);
      if (o.yeux) { const f = peur || q.neuf ? 1.32 : 1, cl = (T + o.alea) % 3.4 < .12 && f === 1 ? .1 : 1, dx = t && q !== t ? borne((t.x - q.o.g.position.x) * .25, -1, 1) : 0, dy = t && q !== t ? .8 : q === t ? -.6 : 0; for (const e of o.yeux) { e.g.scale.x += (f - e.g.scale.x) * k(12); e.g.scale.y += (f * cl - e.g.scale.y) * k(cl < 1 ? 60 : 20); const r = .022; e.p.position.x += (dx * r * (q.miroir ? -1 : 1) - e.p.position.x) * k(8); e.p.position.y += (dy * r - e.p.position.y) * k(8); } o.tete.rotation.z = Math.sin(T * 1.7 + o.alea) * .05; o.tete.rotation.x = (t && q !== t ? -.12 : 0) + Math.sin(T * 1.1 + o.alea) * .03; }
    }
    for (const p of G.planchers) { if (p.c) { const [px, py] = p.c.pied(); p.g.position.set(px, py, 0); p.g.rotation.z = p.c.a; } else { const u = 1 - Math.min(1, p.t), e = u * u; p.g.position.set(e * 15, p.y + e * 1.5 + Math.sin(u * PI) * 1.1 + Math.sin(T * 3) * .1 * u, 0); p.g.rotation.z = -u * .12; } for (const b of p.ballons) { b.rotation.z = Math.sin(T * 1.4 + b.a) * .09; b.rotation.x = Math.sin(T * 1.1 + b.a * 2) * .07; } }
    if (guir) guir.children[0].rotation.x = Math.sin(T * 1.3) * .08;
    // la caméra suit le sommet ; elle recule quand tout tombe
    const c = sc.cam, as = c.aspect, debout = as < 1, fiche = st === 'intro' || st === 'end' || st === 'pause', D = 26, demi = Math.max(6.5, 5.3 / as); let cy = Math.max(demi * .52 + (debout ? .4 : 0), G.hautS + .75 - (demi - 6.5) * .5), dz = demi, vit = 4.2;
    if (st === 'dying' || st === 'end') { const L = [...G.tour, ...G.planchers].filter(q => q.c).map(q => q.c.y).sort((a, b) => b - a), h = L[Math.floor(L.length * .25)] || 1; cy = Math.max(debout ? 5.2 : 3.6, h - 1); dz = Math.max(7.2, 5.6 / as); vit = G.tp < .7 && st === 'dying' ? 1 : 5; } if (st === 'intro') { cy = debout ? 4.6 : 4.3; dz = Math.max(5.7, 3.9 / as); }
    const but = { y: cy, d: dz, ox: fiche && !debout ? -.19 : 0, oy: fiche && debout ? .17 : 0 }; for (const n in but) vue[n] = vue[n] === undefined ? but[n] : vue[n] + (but[n] - vue[n]) * k(n === 'y' ? vit : 3.4); G.sec = Math.max(0, (G.sec || 0) - dt); if (st === 'dying') { const m = G.tour.reduce((a, q) => a + (q.c.touche ? Math.abs(q.c.vy) : 0), 0); G.sec = Math.min(.25, G.sec + m * .0012); } const tr = G.sec * .5;
    c.position.set(Math.sin(T * .21) * .35 + rnd(-tr, tr), vue.y + 2.1 + rnd(-tr, tr), D); c.lookAt(0, vue.y, 0); c.fov = 2 * Math.atan(vue.d / D) * 180 / PI; const w = R0().clientWidth, h = R0().clientHeight; if (Math.abs(vue.ox) + Math.abs(vue.oy) > .002) c.setViewOffset(w, h, vue.ox * w, vue.oy * h, w, h); else if (c.view) c.clearViewOffset(); c.updateProjectionMatrix();
    if (!vis.vite) sc.tick(dt, vue.y);
  }
  const R0 = () => sc.R.domElement;
  function step(dt) { if (st === 'pause') return; if (st === 'play' || st === 'dying') update(dt); animate(dt); }
  const finesse = creerFinesse(k => sc.affiner(k));
  function loop(t) { raf = requestAnimationFrame(loop); const raw = Math.min(.05, Math.max(0, (t - last) / 1000)); last = t; step(raw); sc.rendu();
    finesse.image(t, st !== 'load' && st !== 'pause'); }

  const quitter = () => { if (over) return; over = true; bruit.musique(false); done({ score: Math.max(metres(record), metres(G.m)) }); };
  const kd = e => {
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowDown') { e.preventDefault(); if (e.repeat) return; if (st === 'play') lacher(); else if (e.code === 'ArrowDown') return; else if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } return; } if (e.repeat) return;
    if (e.code === 'KeyR' && st === 'pause') begin(); else if (e.code === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (e.code === 'Escape') { if (st === 'play') pause(); else if (st !== 'load' && st !== 'dying') quitter(); }
  }, clic = e => { if (e.pointerType === 'mouse' && e.button === 0 && st === 'play') { audio.unlock(); lacher(); } }; addEventListener('keydown', kd); ui.addEventListener('pointerdown', clic);
  return {
    bilan: () => ({ score: metres(G.m) }), etat: () => st, pause, reprendre, sonNeuf() { bruit.musique(false); if (st === 'play') bruit.musique(true); },
    destroy() { dead = true; cancelAnimationFrame(raf); removeEventListener('keydown', kd); bruit.musique(false); sc?.destroy(); },
    dbg: { releve() { // pour la version Rust (outils/scene-test/vivant/relever.mjs)
        const r = sc.releve(), obj = {}, cache = g => { g.visible = false; sc.S.add(g); return g; }; for (const q of G.tour) sc.S.remove(q.o.g); if (G.tenu) sc.S.remove(G.tenu.o.g); for (const n of NOMS) for (const m of [0, 1]) { const o = fabriquer(n, !!m); cache(o.g); obj[n + m] = { g: o.g, corps: o.corps, yeux: o.yeux, tete: o.tete, mous: o.mous }; }
        const planchers = [0, 1, 2].map(n => { const p = plancher(n); cache(p.g); return { g: p.g, ballons: p.ballons }; }), g = guirlande('Record 0 m'); cache(g); return { ...r, polices: { record: { css: '800 62px Grandstander, system-ui, sans-serif', signes: 'Record 0123456789m' } }, noms: { ...r.noms, grue: grue.noeuds, obj, planchers, guir: { g, mot: g.children.at(-1) }, tir: grue.noeuds.tir.material } }; },
      vis, begin, lacher, fabriquer, objet, OBJETS, get G() { return G; }, get M() { return M; }, get st() { return st; }, get sc() { return sc; }, get vue() { return vue; }, stop() { cancelAnimationFrame(raf); }, go() { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
      // sim(secondes, écart) : avance sans attendre ; avec « écart », un joueur automatique vise le sommet à cet écart près
      sim(s, ecart) { cancelAnimationFrame(raf); const cx = audio.ctx; audio.ctx = null; vis.vite = true; for (let i = 0; i < s * 60 && (st === 'play' || st === 'dying'); i++) { if (ecart !== undefined && G.phase === 'balance' && !G.entree) { const v = vivants(), h = v.reduce((a, b) => !a || b.c.y1 > a.c.y1 ? b : a, null), q = h?.c.monde.reduce((a, b) => b.y1 > a.y1 ? b : a), but = q ? (q.x0 + q.x1) / 2 : 0; G.err ??= rnd(-1, 1) * ecart; const dx = G.tenu.x - but - G.err; G.attend = (G.attend || 0) + 1; if (G.dx0 * dx < 0 || Math.abs(dx) < .03 || G.attend > 300) { lacher(); G.err = null; G.dx0 = G.attend = 0; } else G.dx0 = dx; } step(1 / 60); } audio.ctx = cx; vis.vite = false; sc.tick(1 / 60, vue.y); sc.rendu(); return { st, t: +G.t.toFixed(1), m: +G.m.toFixed(1), n: G.n, vie: G.vie, palier: G.palier, phase: G.phase }; } },
  };
}
