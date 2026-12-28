// « Pop » : on lance des bulles vers la grappe qui descend de la glycine ; trois pareilles éclatent, le reste tombe dans le lac.
import { audio } from './son.js';
import { E, bouton } from './cadre.js';
import { Grille, H, BORD, COULEURS, BOMBE, ETOILE, borner } from './grille.js';
import { creerBulles, creerEclats, TEINTES } from './bulles.js';
import { THREE, EAU, creerDecor } from './decor.js';
import { creerMusique } from './musique.js';
import { creerFinesse } from '../../commun/rendu/finesse.js';
import { preparerMatieres } from '../../commun/rendu/preparer.js';

/* ── Réglages faciles à retoucher ── */
const LIGNE = 1.55, SURSIS = 6, VITESSE = 27, PALIER = n => 40 * n + 5 * n * n; // hauteur à ne pas dépasser, secondes pour se rattraper, vitesse d'un tir, bulles à éclater pour finir le niveau n
const DESCENTE = n => H / Math.max(1.3, 18 * .81 ** (n - 1)), NB = n => Math.min(COULEURS, 4 + (n > 1) + (n > 3)), CADEAU = n => 7 + Math.min(4, n); // vitesse de la grappe, nombre de couleurs, bulles d'un coup pour une surprise
const nf = v => Math.round(v).toLocaleString('fr-FR'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), PI = Math.PI;

export function start(root, { best = 0, garder, tactile, done }) {
  const ui = E('jeu pop', '<div class="pp-danger"></div><div class="pp-score"><b>0</b><span></span></div><div class="pp-plus"></div><div class="pp-mot"></div><div class="panneau"></div><div class="charge">Un instant…</div>');
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), motEl = $('.pp-mot'), plusEl = $('.pp-plus'), scoreEl = $('.pp-score b'), recEl = $('.pp-score span'), rouge = $('.pp-danger');
  let D, B, F, st = 'load', raf = 0, last = 0, dead = false, over = false, T = 0, record = best, G = null, haut = 10.71, rangs = 11; const held = new Set(), vis = {}, son = creerMusique();
  const setSt = s => { st = s; ui.dataset.st = s; }, V = new THREE.Vector3(), debout = () => D.cam.aspect < 1;

  setTimeout(() => { if (dead) return; try { D = creerDecor(root, tactile); B = creerBulles(); F = creerEclats(); D.S.add(B.m); D.dessus.add(F.m); reset(); garnir(); intro(); animate(0); D.rendre(); preparerMatieres(D.R, D.S, D.cam); $('.charge').remove(); last = performance.now(); raf = requestAnimationFrame(loop); } catch (e) { console.error(e); $('.charge').textContent = "Impossible d'afficher la 3D sur cet appareil."; } }, 30);

  /* ── Partie ── */
  function reset() {
    rangs = debout() ? 14 : 11; haut = LIGNE + .5 + (rangs - 1) * H; D.hauteur(haut + .3); // debout, l'écran est haut : trois rangs de plus
    const g = new Grille(); g.bas = haut + H; g.rang(4).forEach(naitre);
    G = { g, t: 0, score: 0, vu: 0, n: 0, tirs: 0, niveau: 1, a: 0, k: g.tirer(), suiv: 0, vol: null, saut: 1, saut2: 1, echange: 1, pops: [], dech: [], chutes: [], serie: 0, notes: 0, tnote: 0, alerte: 0, danger: 0, bip: 0, fete: 0, dg: null, meilleur: 0, fin: 0, tient: 0, recul: 0 }; G.suiv = g.tirer(G.k);
    D.ambiance(0, true); plusEl.replaceChildren(); motEl.replaceChildren(); if (F) F.L.length = 0; dessine();
  }
  const naitre = b => Object.assign(b, { ox: 0, oy: 0, vx: 0, vy: 0, s: Math.random(), ne: 1 });
  function garnir() { for (let i = 0; i < 260 && G.g.plusBas() > haut - 4.2 * H; i++) descendre(.05, .6); } // pour l'accueil
  function dessine() { recEl.textContent = record ? 'Record ' + nf(record) : ''; }
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Pop</h2><p>Trois bulles pareilles, et pop !<br>Les gros coups donnent une surprise.</p><dl>${tactile ? '<dt>Glisse le doigt</dt><dd>viser</dd><dt>Lâche</dt><dd>lancer</dd><dt><kbd>Changer</kbd></dt><dd>prendre l\'autre bulle</dd>' : '<dt>Souris</dt><dd>viser, cliquer pour lancer</dd><dt><kbd>←</kbd><kbd>→</kbd></dt><dd>viser, <kbd>Espace</kbd> pour lancer</dd><dt><kbd>↓</kbd></dt><dd>prendre l\'autre bulle</dd>'}</dl>${record ? `<p class="record">Ton record : ${nf(record)}</p>` : ''}${boutons('Jouer')}`)); }
  function begin() { audio.unlock(); reset(); held.clear(); setSt('play'); panel.replaceChildren(); son.regler(0, 1); son.taire(); son.jouer(); }
  function pause() { if (st !== 'play') return; setSt('pause'); held.clear(); G.dg = null; son.taire(); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); panel.replaceChildren(); son.jouer(); last = performance.now(); }
  function perdre() { // toute la grappe éclate, de bas en haut
    setSt('dying'); plusEl.replaceChildren(); son.taire(); son.fin(); garder(Math.round(G.score)); G.dg = null; G.fin = 2.1; const y0 = G.g.plusBas(); for (const b of G.g.bulles) { G.pops.push({ b, x: G.g.x(b.r, b.c), y: G.g.y(b.r), at: G.t + .25 + (G.g.y(b.r) - y0) * .13 + Math.random() * .12, muet: Math.random() > .35, i: 9 - (G.g.y(b.r) - y0 | 0) }); G.g.oter(b); }
  }
  function fin() { const rec = G.score > record; record = Math.max(record, G.score); garder(Math.round(record)); setSt('end'); panel.replaceChildren(E('carte', `<h2>${nf(G.score)}</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${nf(record)}`}</p><p>${nf(G.n)} bulle${G.n > 1 ? 's' : ''}, niveau ${G.niveau}</p>${boutons('Rejouer', QUITTER)}`)); son.bravo(); }
  const mot = (t, c = '') => { const e = E('p ' + c, t); motEl.replaceChildren(e); setTimeout(() => e.remove(), 1300); };
  function plus(x, y, t, gros, c = '') { V.set(x, y, 0).project(D.cam); const e = E('p' + (gros ? ' gros ' : ' ') + c, t); e.style.left = clamp(V.x * 50 + 50, 8, 92) + '%'; e.style.top = clamp(50 - V.y * 50, 12, 88) + '%'; plusEl.append(e); setTimeout(() => e.remove(), 1000); }

  /* ── Viser, lancer, échanger ── */
  const pret = () => st === 'play' && !G.vol && G.saut >= 1 && G.echange >= 1;
  function tirer() {
    if (!pret()) { if (st === 'play') G.file = .35; return; } G.file = 0; const t = G.g.trajet(G.a); if (!t.case) return; let L = 0; for (let i = 1; i < t.pts.length; i++) L += Math.hypot(t.pts[i][0] - t.pts[i - 1][0], t.pts[i][1] - t.pts[i - 1][1]);
    G.vol = { ...t, L, s: 0, k: G.k, seg: 1, x: 0, y: 0, g: Math.random() }; G.tirs++; G.k = G.suiv; G.saut = 0; G.suiv = G.g.tirer(G.k); G.saut2 = 0; G.recul = 1; son.tir();
  }
  function echanger() { if (st !== 'play' || G.echange < 1 || G.saut < 1) return; [G.k, G.suiv] = [G.suiv, G.k]; G.echange = 0; son.echange(); }
  // seules les couleurs encore présentes sont proposées
  function accorder() { const p = G.g.presentes(); if (!p.size) return; for (const n of ['k', 'suiv']) if (G[n] < COULEURS && !p.has(G[n])) { G[n] = G.g.tirer(); if (n === 'k') G.saut = Math.min(G.saut, .5); else G.saut2 = 0; } }

  function poser() {
    const v = G.vol, g = G.g; G.vol = null; const avant = g.m.size, { b, eclats, chutes } = g.poser(v.case.r, v.case.c, v.k); naitre(b); b.s = v.g; const X = g.x(b.r, b.c), Y = g.y(b.r); b.ox = v.x - X; b.oy = v.y - Y;
    const [px, py] = v.pts.at(-2), l = Math.hypot(v.x - px, v.y - py) || 1; for (const q of g.bulles) { const dx = g.x(q.r, q.c) - X, dy = g.y(q.r) - Y, d = Math.hypot(dx, dy); if (d < 3.2 && q !== b) { const f = 3.4 / (1 + d * d) * 1.6; q.vx += (v.x - px) / l * f + dx / (d || 1) * f * .5; q.vy += (v.y - py) / l * f + dy / (d || 1) * f * .5; } }
    if (!eclats.length) { G.serie = 0; son.pose(); return; }
    G.serie++; if (G.t > G.tnote) G.notes = Math.min(4, G.serie - 1); // une série monte la gamme
    const pas = clamp(.62 / eclats.length, .03, .07), t0 = G.t + .05; eclats.forEach((e, i) => { const q = e.b; G.pops.push({ b: q, x: g.x(q.r, q.c), y: g.y(q.r), at: v.k === BOMBE ? t0 + e.d * .06 : t0 + i * pas, i: G.notes + i, muet: v.k === BOMBE && i % 2 }); });
    const tp = t0 + eclats.length * pas; G.notes += eclats.length; G.tnote = tp + .5; chutes.forEach((q, i) => G.chutes.push({ b: q, x: g.x(q.r, q.c), y: g.y(q.r), vx: rnd(-1, 1), vy: rnd(.5, 1.6), at: tp - .12 + i * .035 }));
    if (v.k === BOMBE) { son.bombe(); F.jet({ x: X, y: Y, k: 4, c: '#ff8a3c', d: .5, t0: 2, t1: 4.4, al: 1 }); F.jet({ x: X, y: Y, k: 1, c: '#ffe2b0', d: .5, t0: .6, t1: 3, s: .2 }); }
    if (v.k === ETOILE) for (const e of eclats) F.jet({ x: g.x(e.b.r, e.b.c), y: g.y(e.b.r), k: 3, d: .6, t0: 1.3, t1: .1, vr: 3 });
    const n = eclats.length, c = chutes.length, tot = n + c, pts = n * 10 + Math.max(0, n - 3) * 5 + c * 20 + c * (c - 1) + Math.min(9, G.serie - 1) * 5; G.score += pts; G.n += tot; plus(X, Y, '+' + nf(pts), tot > 7); G.meilleur = Math.max(G.meilleur, tot);
    if (tot > 5) G.fete = Math.min(1.6, .5 + tot * .07); if (tot > 14) mot('Magnifique !', 'gros'); else if (tot > 9) mot('Splendide !');
    if (tot >= CADEAU(G.niveau) && v.k < COULEURS && G.suiv < COULEURS) { G.suiv = COULEURS + (Math.random() * 3 | 0); G.saut2 = -.6; son.cadeau(); G.cadeau = 1; }
    if (!g.m.size) { G.score += 1000; mot('Tout propre ! +1 000', 'gros'); son.cadeau(); }
    let nv = G.niveau; while (G.n >= PALIER(nv)) nv++; if (nv > G.niveau) { G.niveau = nv; D.ambiance(nv - 1); setTimeout(() => { if (st === 'play' && G.niveau === nv) { mot('Niveau ' + nv, 'gros'); son.niveau(); } }, 700); }
    accorder();
  }

  /* ── La grappe descend ; un rang neuf sort des fleurs quand il y a la place ── */
  function descendre(dt, v) { const g = G.g; g.bas -= v * dt; let neuf = 0; while (g.y(g.haut) < haut) { g.rang(NB(G.niveau)).forEach(naitre); neuf = 1; } if (neuf) accorder(); }
  function update(dt) {
    G.t += dt; const g = G.g, d = (held.has('R') ? 1 : 0) - (held.has('L') ? 1 : 0); G.tient = d ? G.tient + dt : 0; if (d) G.a = borner(G.a + d * dt * (.24 + Math.min(1, G.tient * 1.5) ** 2 * 1.7));
    G.saut = Math.min(1, G.saut + dt / .2); G.saut2 = Math.min(1, G.saut2 + dt / .32); G.echange = Math.min(1, G.echange + dt / .24); G.recul = Math.max(0, G.recul - dt * 5); if (G.file > 0) { G.file -= dt; if (pret()) tirer(); }
    if (G.vol) { const v = G.vol; v.s += VITESSE * dt; let s = v.s, i = 1, l = 0; for (; i < v.pts.length; i++) { l = Math.hypot(v.pts[i][0] - v.pts[i - 1][0], v.pts[i][1] - v.pts[i - 1][1]); if (s <= l || i === v.pts.length - 1) break; s -= l; }
      const u = l ? Math.min(1, s / l) : 1, [x0, y0] = v.pts[i - 1], [x1, y1] = v.pts[i]; v.x = x0 + (x1 - x0) * u; v.y = y0 + (y1 - y0) * u; if (i > v.seg) { v.seg = i; const c = Math.sign(x0); D.poteaux[c > 0 ? 1 : 0].choc = 1; v.choc = 1; son.rebond(); F.jet({ x: x0 + c * .45, y: y0, k: 1, c: '#fff1df', d: .35, t0: .15, t1: .8, s: .15 }); for (let j = 0; j < 5; j++) F.jet({ x: x0 + c * .45, y: y0, vx: -c * rnd(1, 4), vy: rnd(-2, 3), g: 6, d: .4, t0: .08, c: TEINTES[v.k] }); }
      if (Math.random() < dt * 50) F.jet({ x: v.x + rnd(-.2, .2), y: v.y + rnd(-.2, .2), k: 2, d: .45, t0: rnd(.05, .11), c: TEINTES[v.k], z: -.1, al: .8 }); if (v.s >= v.L) poser(); }
    const bas = g.plusBas(), marge = bas - .5 - LIGNE; G.danger += (clamp(1 - marge / (2.6 * H), 0, 1) - G.danger) * (1 - Math.exp(-dt * 6));
    if (marge < -.02) { if (!G.alerte) { son.coin(); G.bip = 0; } if (!G.vol) G.alerte += dt; const r = Math.ceil(SURSIS - G.alerte); if (r !== G.bip && r > 0) { G.bip = r; plus(3.15, .8, `Vite ! ${r}`, 0, 'alerte'); son.alerte(); } if (G.alerte >= SURSIS) return perdre(); }
    else { if (G.alerte) { G.alerte = 0; mot('Ouf !'); G.fete = .8; }
      if (!G.vol) descendre(dt, DESCENTE(G.niveau) * (rangs > 11 ? 1.4 : 1) + clamp((bas - (haut - (rangs > 11 ? 4.6 : 3.2) * H)) * 1.8, 0, 3.4)); } // grappe trop courte : elle s'allonge vite
    son.regler(G.danger, G.niveau);
  }

  /* ── Dessin ── */
  const bez = (a, b, c, u) => a + (b - a) * u + Math.sin(u * PI) * c, ress = u => 1 - Math.cos(u * PI * 2.4) * Math.exp(-u * 4.5) * (1 - u);
  function animate(dt) {
    T += dt; const g = G.g, joue = st === 'play' || st === 'pause' || st === 'dying', k = v => 1 - Math.exp(-dt * v); if (st !== 'play') G.t += st === 'dying' || st === 'end' ? dt : 0; B.debut(); F.debut(dt);
    if (st === 'intro') G.a = Math.sin(T * .7) * .5; if (st === 'dying' && (G.fin -= dt) <= 0) fin();
    G.vu += (G.score - G.vu) * k(9); if (G.score - G.vu < 1) G.vu = G.score; const s = nf(G.vu); if (scoreEl.textContent !== s) scoreEl.textContent = s; rouge.style.opacity = st === 'play' || st === 'pause' ? (G.alerte ? .65 + Math.sin(T * 9) * .2 : Math.max(0, G.danger - .3) * .7 * (.8 + .2 * Math.sin(T * 5))) : 0;
    // la ligne à ne pas dépasser : un fil de petites perles
    const da = G.danger, na = G.alerte ? 1 : da; if (joue || st === 'intro') for (let x = -4.86, i = 0; x < 4.9; x += .36, i++) { const o = Math.sin(T * (3 + na * 5) - Math.abs(x) * 1.4) * .5 + .5; F.poser(x, LIGNE + Math.sin(x * 1.6 + T * 2) * .03 * (1 + na * 2), -.3, .06 + na * (.035 + o * .04), 0, na > .3 && (G.alerte || o < na) ? '#ff2350' : '#ffffff', .55 + na * .45); }
    // la grappe
    for (const b of g.bulles) { b.vx += (-b.ox * 320 - b.vx * 15) * dt; b.vy += (-b.oy * 320 - b.vy * 15) * dt; b.ox += b.vx * dt; b.oy += b.vy * dt; const y = g.y(b.r), p = joue ? clamp(1 - (y - .5 - LIGNE) / 1.7, 0, 1) * (G.alerte || da > .3 ? 1 : 0) : 0, r = Math.sin(T * 1.4 + b.s * 20 + b.c) * .012; B.bulle(g.x(b.r, b.c) + b.ox + Math.sin(T * 41 + b.s * 50) * .035 * p, y + b.oy + r, 0, 1, b.k, b.s, 1 + b.vx * .008, 1 + b.vy * .008, 0, p * (.18 + .18 * Math.sin(T * 9))); }
    // celles qui éclatent, puis celles qui tombent
    for (let i = G.pops.length; i--;) { const p = G.pops[i], w = clamp(1 - (p.at - G.t) / .12, 0, 1); if (G.t < p.at) { B.bulle(p.x + (p.b.ox || 0), p.y + (p.b.oy || 0), .02, 1 + w * .1, p.b.k, p.b.s, 1, 1, 0, w * .4); continue; } G.pops.splice(i, 1); G.dech.push({ ...p, t: 0 }); F.eclat(p.x, p.y, TEINTES[p.b.k], 1); if (!p.muet) son.pop(Math.max(0, p.i)); for (const q of g.autour(p.b.r, p.b.c)) { const v = g.get(...q); if (v) { const dx = g.x(...q) - p.x, dy = g.y(q[0]) - p.y; v.vx += dx * 1.5; v.vy += dy * 1.5; } } }
    for (let i = G.dech.length; i--;) { const p = G.dech[i]; p.t += dt / .26; if (p.t >= 1) G.dech.splice(i, 1); else B.bulle(p.x, p.y, .03, 1.08, p.b.k, p.b.s, 1, 1, Math.max(.01, p.t)); }
    for (let i = G.chutes.length; i--;) { const c = G.chutes[i]; if (G.t >= c.at) { c.vy -= 25 * dt; c.x += c.vx * dt; c.y += c.vy * dt; if (Math.abs(c.x) > BORD) { c.x = Math.sign(c.x) * BORD; c.vx *= -.7; } } const e = clamp(-c.vy * .012, 0, .16); B.bulle(c.x, c.y, clamp((8 - c.y) * .1, 0, .8), 1, c.b.k, c.b.s, 1 - e, 1 + e); if (c.y < EAU + .1) { G.chutes.splice(i, 1); son.plouf(G.notes++); G.tnote = G.t + .4; F.plouf(c.x, EAU + .1, TEINTES[c.b.k]); D.rond(c.x, .8, TEINTES[c.b.k], 1); if (G.fete < .4) G.fete = .4; } }
    // la visée : perles jusqu'à la case d'arrivée, puis un anneau de la couleur de la bulle
    const teinte = TEINTES[G.k]; if ((st === 'play' || st === 'pause') && !G.vol) { const t = g.trajet(G.a); let r = .95 - (T * 1.3 % 1) * .52 + .52; for (let i = 1; i < t.pts.length; i++) { const [x0, y0] = t.pts[i - 1], [x1, y1] = t.pts[i], l = Math.hypot(x1 - x0, y1 - y0), der = i === t.pts.length - 1; for (; r < l - (der ? .45 : 0); r += .52) { const u = r / l; F.poser(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, .25, .125, 0, teinte, 1); } r -= l; if (r < 0) break; }
      if (t.case) { const X = g.x(t.case.r, t.case.c), Y = g.y(t.case.r), o = Math.sin(T * 7) * .03; F.poser(X, Y, .24, .5 + o, 1, '#ffffff', .95, 0, .2); F.poser(X, Y, .25, .47 + o, 1, teinte, 1, 0, .13); F.poser(X, Y, .2, .7, 4, teinte, .4); } }
    if (G.vol) { const v = G.vol; v.choc = Math.max(0, (v.choc || 0) - dt * 6); const e = .07; B.bulle(v.x, v.y, .1, 1, v.k, v.g, 1 + e * (v.choc ? -1.6 : -.4), 1 + e * (v.choc ? 1.4 : .6)); }
    // le lotus et le canard
    const c = D.canard, mal = st === 'dying' || G.alerte > 0 || da > .72, jo = G.fete > 0; G.fete = Math.max(0, G.fete - dt); D.coeur.rotation.z = -G.a * .16; D.coeur.position.set(0, Math.sin(T * 1.3) * .02 - G.recul * .12, 0); D.coeur.scale.set(1 + G.recul * .07, 1 - G.recul * .1, 1 + G.recul * .07); if ((T * .45 | 0) !== ((T - dt) * .45 | 0)) D.rond(-3.1, 1, '#ffffff', .35);
    const y0 = -.66 + Math.sin(T * 1.7) * .06 + (jo ? Math.abs(Math.sin(G.fete * 9)) * .4 : 0); c.position.y += (y0 - c.position.y) * Math.min(1, k(26) + (dt ? 0 : 1)); c.position.x = -3.25 + (mal ? Math.sin(T * 34) * .03 : 0); c.rotation.set(0, -.62, Math.sin(T * 1.3) * .05 + (jo ? Math.sin(G.fete * 18) * .1 : 0)); const cl = T % 4.1 < .12 || T % 7.3 < .1 ? .1 : mal ? 1.25 : jo ? .5 : 1; D.tete.yeux.forEach(e => { e.scale.y += (cl - e.scale.y) * k(30); }); D.tete.rotation.y += (-G.a * .28 - .05 - D.tete.rotation.y) * k(7); D.tete.rotation.z = -G.recul * .12; const be = mal ? .24 : jo ? .3 : 0; D.tete.bas.rotation.z += (-.1 - be - D.tete.bas.rotation.z) * k(16); D.tete.bas.position.y = -.17 - be * .22;
    c.updateMatrixWorld(); const n = D.tete.localToWorld(V.set(-.05, 1.02, 0)), nx = n.x, ny = n.y, nz = n.z, TS = .84; if (G.cadeau) { G.cadeau = 0; for (let i = 0; i < 9; i++) F.jet({ x: nx, y: ny, z: nz + .4, vx: Math.cos(i * .7) * 2.2, vy: Math.sin(i * .7) * 2.2, k: 3, d: .8, t: -.25, t0: .7, t1: .1, vr: 4 }); }
    if (st !== 'dying' && st !== 'end') { const u = G.saut, e = G.echange, uu = u * u * (3 - 2 * u), ee = e * e * (3 - 2 * e); if (e < 1) { B.bulle(bez(nx, 0, 0, ee), bez(ny, 0, 1, ee), nz * (1 - ee) + .1, TS + (1 - TS) * ee, G.k, .37); B.bulle(bez(0, nx, 0, ee), bez(0, ny, -.7, ee), nz * ee + .1, 1 - (1 - TS) * ee, G.suiv, .71); }
      else { if (u < 1) B.bulle(bez(nx, 0, 0, uu), bez(ny, 0, .9, uu), nz * (1 - uu) + .1, TS + (1 - TS) * uu, G.k, .37); else { const o = Math.sin(T * 2.6) * .012; B.bulle(0, 0, .05, 1, G.k, .37, 1 + o, 1 - o); } if (G.saut2 > 0) { const s = ress(G.saut2) * TS; B.bulle(nx, ny - (1 - Math.min(1, G.saut2 * 1.5)) * .4, nz, s, G.suiv, .71); } }
      if (G.k >= COULEURS && joue) F.poser(0, 0, -.2, 1.25 + Math.sin(T * 5) * .12, 4, TEINTES[G.k === BOMBE ? 1 : G.k], .6); if (G.suiv >= COULEURS && joue) F.poser(nx, ny, nz - .3, 1.1 + Math.sin(T * 5) * .12, 4, TEINTES[G.suiv === BOMBE ? 1 : G.suiv], .6); }
    B.uNuit.value = D.nuit; B.fin(T); F.fin(); cadrer(k); D.tick(dt, T);
  }
  /* ── Caméra : tout le terrain tient dans l'écran, debout comme couché ── */
  function cadrer(k) {
    const c = D.cam, a = c.aspect, tan = Math.tan(c.fov * PI / 360); let y0 = -1.95, y1 = haut + 1.45, h = Math.max(y1 - y0, 11.75 / a), r = h - (y1 - y0); y0 -= r * .56; let b = { x: 0, y: y0 + h / 2, z: h / 2 / tan, u: 0, v: y0 + h / 2 };
    if (st === 'intro') b = a < 1 ? { x: Math.sin(T * .25) * 1.2, y: y0 + h * .36, z: b.z * .98, u: 0, v: y0 + h * .3 } : { x: -1.4 + Math.sin(T * .25) * .8, y: 4.9, z: b.z * .95, u: -2.9 * Math.min(1.25, a / 1.6), v: 5.3 }; else if (st !== 'play') b.x = Math.sin(T * .3) * .4; else b.x = G.a * -.18;
    const q = c.q ||= { ...b }; for (const n in b) q[n] += (b[n] - q[n]) * (vis.cam ? 0 : k(st === 'intro' ? 3 : 5)); if (vis.cam) return; c.position.set(q.x, q.y, q.z); c.lookAt(q.u, q.v, 0);
  }
  function step(dt) { if (st === 'pause') return; if (st === 'play') update(dt); animate(dt); }
  const finesse = creerFinesse(k => D.affiner(k));
  function loop(t) { raf = requestAnimationFrame(loop); const raw = Math.min(.04, Math.max(0, (t - last) / 1000)); last = t; step(raw); D.rendre();
    finesse.image(t, st !== 'load' && st !== 'pause'); }

  /* ── Souris et doigt ── */
  const monde = (x, y) => { const r = ui.getBoundingClientRect(); V.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2, .5).unproject(D.cam).sub(D.cam.position); const t = -D.cam.position.z / V.z; return [D.cam.position.x + V.x * t, D.cam.position.y + V.y * t]; };
  const bulleTouchee = ([x, y]) => Math.hypot(x, y) < .7 || Math.hypot(x + 3.1, y - .1) < 1.35, viserVers = ([x, y]) => { G.a = borner(Math.atan2(x, Math.max(y, .02))); };
  // Le doigt pousse un viseur invisible placé loin devant : il peut rester en bas, sans cacher la cible, et rester précis. Un petit coup vise l'endroit touché.
  const doigt = {
    debut(e) { if (st !== 'play') return; G.dg = { x: e.clientX, y: e.clientY, d: 0, t: performance.now(), px: Math.sin(G.a) * 8, py: Math.cos(G.a) * 8 }; },
    bouge(e) { const d = G.dg; if (!d) return; const a = monde(d.x, d.y), b = monde(e.clientX, e.clientY); d.d += Math.hypot(e.clientX - d.x, e.clientY - d.y); d.x = e.clientX; d.y = e.clientY; if (d.d < 5) return; d.px = clamp(d.px + (b[0] - a[0]) * 1.2, -11, 11); d.py = clamp(d.py + (b[1] - a[1]) * .6, 2.3, 10); viserVers([d.px, d.py]); },
    fin(e) { const d = G.dg; G.dg = null; if (!d || st !== 'play' || e.type === 'pointercancel') return; if (d.d < 9 && performance.now() - d.t < 260) { const m = monde(d.x, d.y); if (bulleTouchee(m)) return echanger(); if (m[1] < 1.2) return; viserVers(m); } tirer(); },
  };
  let souris = false; const pd = e => { if (st !== 'play' || e.target.closest?.('button')) return; if (e.pointerType === 'touch') return doigt.debut(e); if (e.button === 2) return echanger(); if (e.button) return; const m = monde(e.clientX, e.clientY); if (bulleTouchee(m)) return echanger(); souris = true; viserVers(m); };
  const pm = e => { if (st !== 'play') return; if (e.pointerType === 'touch') doigt.bouge(e); else viserVers(monde(e.clientX, e.clientY)); }, pu = e => { if (e.pointerType === 'touch') return doigt.fin(e); if (e.button || !souris) return; souris = false; if (st === 'play') tirer(); }, menu = e => e.preventDefault();
  ui.addEventListener('pointerdown', pd); ui.addEventListener('pointermove', pm); addEventListener('pointerup', pu); ui.addEventListener('contextmenu', menu);

  const MAP = { ArrowLeft: 'L', KeyA: 'L', KeyQ: 'L', ArrowRight: 'R', KeyD: 'R' }, quitter = () => { if (over) return; over = true; done({ score: Math.round(Math.max(record, G.score)) }); };
  const kd = e => {
    if (MAP[e.code]) { e.preventDefault(); if (!e.repeat && st === 'play') G.a = borner(G.a + (MAP[e.code] === 'R' ? .01 : -.01)); held.add(MAP[e.code]); return; } if (['ArrowDown', 'ArrowUp', 'Space'].includes(e.code)) e.preventDefault(); if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'Enter') { if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } else if (st === 'play') tirer(); }
    else if (e.code === 'ArrowUp') { if (st === 'play') tirer(); } else if (e.code === 'ArrowDown' || e.code === 'KeyC') echanger();
    else if (e.code === 'KeyR' && st === 'pause') begin(); else if (e.code === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (e.code === 'Escape') { if (st === 'play') pause(); else if (st !== 'load' && st !== 'dying') quitter(); }
  }, ku = e => MAP[e.code] && held.delete(MAP[e.code]); addEventListener('keydown', kd); addEventListener('keyup', ku);
  return {
    bilan: () => ({ score: Math.round(G.score) }), etat: () => st, pause, reprendre, sonNeuf() { son.taire(); if (st === 'play') son.jouer(); },
    destroy() { dead = true; cancelAnimationFrame(raf); son.taire(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('pointerup', pu); B?.detruire(); F?.detruire(); D?.detruire(); ui.remove(); },
    dbg: { vis, held, begin, doigt, tirer, echanger, perdre, accorder, naitre, get G() { return G; }, get st() { return st; }, get sc() { return D; }, get B() { return B; }, get F() { return F; }, step, rendre() { D.rendre(); }, stop() { cancelAnimationFrame(raf); }, go() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); },
      // joue tout seul : part = proportion de bons tirs, rythme = secondes entre deux tirs
      sim(s, part = .8, rythme = 1.6) { cancelAnimationFrame(raf); const cx = audio.ctx; audio.ctx = null; let att = 0; for (let i = 0; i < s * 60 && (st === 'play' || st === 'dying'); i++) { att += 1 / 60; if (part >= 0 && att > rythme && pret()) { att = 0; G.a = Math.random() < part ? G.g.conseil(G.k).a : rnd(-1, 1); tirer(); } step(1 / 60); } audio.ctx = cx; D.rendre(); return { st, t: +G.t.toFixed(1), score: G.score, bulles: G.n, tirs: G.tirs, niveau: G.niveau, meilleur: G.meilleur, grille: G.g.m.size, danger: +G.danger.toFixed(2) }; } },
  };
}
