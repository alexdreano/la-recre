// « Hop » : une gerboise court, saute et rebondit à travers cinq mondes.
import { audio, midi, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { creerScene, MONDES } from './scene.js';
import { CHAMPIS } from './objets.js';
import { PAS, REG, nouveau, reprise, pas } from './physique.js';
import { creerMusique } from './musique.js';

const { min, max, abs, sin, exp, sign } = Math, borne = (v, a, b) => max(a, min(b, v)), GRANDE = 10; // une grande étoile vaut dix petites
const ETOILE = '<svg viewBox="0 0 24 24"><path d="M12 2.500l2.800 6 6.500.800-4.800 4.500 1.300 6.500L12 17l-5.800 3.300 1.300-6.500L2.700 9.300l6.500-.800z"/></svg>', COEUR = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.500 2.500 12 2.500 8.300A5 5 0 0 1 12 6a5 5 0 0 1 9.500 2.300C21.500 12 19 15.500 12 21z"/></svg>', CADENAS = '<svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3M5.500 11h13v9h-13z"/></svg>';
const s1 = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;

export function start(root, { best = 0, garder, tactile, done }) {
  const ui = E('jeu hop', `<div class="h-tab"><span class="h-et">${ETOILE}<b>0</b></span><span class="h-gr"></span><span class="h-co"></span></div><div class="h-pop"></div><div class="h-iris"></div><div class="panneau"></div><div class="charge">Un instant…</div>`);
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), popEl = $('.h-pop'), iris = $('.h-iris'), nEl = $('.h-et b'), etEl = $('.h-et'), grEl = $('.h-gr'), coEl = $('.h-co'), Q = new URLSearchParams(location.search);
  let sc, st = 'load', raf = 0, last = 0, dead = false, over = false, T = 0, avg = .016, lent = 0, M, J, W, choix = 0, reste = 0, x0 = 0, y0 = 0, G = {}, record = best; const held = new Set(), vis = {}, mus = creerMusique(), cmd = { dir: 0, saut: false, bas: false };
  const setSt = s => { st = s; ui.dataset.st = s; };
  /* ── Progression gardée ── */
  let P = { f: 0, e: [], g: [] }; try { P = { ...P, ...JSON.parse(lire('hop:mondes') || '{}') }; } catch { } MONDES.forEach((m, i) => { P.e[i] ||= 0; P.g[i] = Array.isArray(P.g[i]) ? P.g[i] : [0, 0, 0]; });
  const total = () => P.e.reduce((a, b) => a + b, 0) + GRANDE * P.g.flat().filter(Boolean).length, sauver = () => { ecrire('hop:mondes', JSON.stringify(P)); record = max(record, total()); garder(record); }, ouvert = i => i <= P.f || Q.has('test');
  choix = Q.has('monde') ? borne(+Q.get('monde') - 1 || 0, 0, 4) : min(P.f, 4);

  creerScene(root, tactile).then(s => { if (dead) return s.destroy(); sc = s; charger(choix); intro(); $('.charge').remove(); last = performance.now(); raf = requestAnimationFrame(loop); })
    .catch(e => { console.error(e); $('.charge').textContent = "Impossible d'afficher la 3D sur cet appareil."; });

  function charger(i) { choix = i; W = sc.monter(i); M = W.M; mus.air(W.id); remettre(); ui.style.setProperty('--vif', MONDES[i].teinte); document.documentElement.style.setProperty('--vif', MONDES[i].teinte); G.cam = null; }
  function remettre() { J = nouveau(M); J.sol = true; J.avantSaut = true; reste = 0; x0 = J.x; y0 = J.y; W.obj.remettre(); W.obj.deja(P.g[choix]); W.bet.remettre(); G = { cam: G.cam, serie: 0, tSerie: 0, chutes: 0, fete: 0, mort: 0, regard: 0, cy: J.y, av: 0, arret: 0, secrets: new Set(), pasT: 0, tuto: 0, cx: J.x, vitre: 0 }; iris.className = 'h-iris'; sc.hero.g.visible = true; dessineTab(); }
  const nPris = () => M.etoiles.reduce((n, e, i) => n + (!e.g && J.pris[i] ? 1 : 0), 0), nTot = () => M.etoiles.filter(e => !e.g).length;
  const grandes = (pris, vu) => M.etoiles.filter(e => e.g).map(e => `<i class="${pris(e.n) ? 'on' : vu?.(e.n) ? 'vu' : ''}">${ETOILE}</i>`).join('');
  function dessineTab() { nEl.textContent = nPris(); grEl.innerHTML = grandes(n => M.etoiles.some((e, i) => e.g && e.n === n && J.pris[i]), n => P.g[choix][n]); coEl.innerHTML = Array.from({ length: REG.coeurs }, (_, i) => `<i class="${i < J.coeurs ? '' : 'non'}">${COEUR}</i>`).join(''); }

  /* ── Fiches ── */
  const boutons = (a, ...l) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${l.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R'), CARTE = bouton('KeyC', 'Mondes', 'C');
  const mondes = () => `<div class="h-mondes">${MONDES.map((m, i) => `<button type="button" ${ouvert(i) ? `data-touche="Digit${i + 1}"` : 'disabled'} class="${i === choix ? 'on' : ''}" style="--c:${m.teinte}" aria-label="${m.nom}">${ouvert(i) ? i + 1 : CADENAS}</button>`).join('')}</div>`;
  function intro() { setSt('intro'); const c = E('carte', `<h2>Hop</h2>${mondes()}<p class="h-nom">${MONDES[choix].nom}</p><p class="h-bilan">${ETOILE}<span>${P.e[choix]} / ${nTot()}</span><span class="h-gr">${grandes(n => P.g[choix][n])}</span></p><dl class="cmd">${tactile ? '<dt>Pouce gauche</dt><dd>courir</dd><dt>Pouce droit</dt><dd>sauter (appui long : plus haut)</dd>' : '<dt><kbd>←</kbd><kbd>→</kbd></dt><dd>courir</dd><dt><kbd>Espace</kbd></dt><dd>sauter (appui long : plus haut)</dd>'}</dl>${record ? `<p class="record">Ton record : ${s1(record, 'étoile')}</p>` : ''}${boutons('Jouer')}`); if (panel.firstChild) c.style.animation = 'none'; panel.replaceChildren(c); }
  function begin() { audio.unlock(); held.clear(); remettre(); mus.caler(); setSt('play'); panel.replaceChildren(); last = performance.now(); pop(MONDES[choix].nom, 'gros'); }
  function pause() { if (st !== 'play') return; setSt('pause'); held.clear(); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, CARTE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); panel.replaceChildren(); last = performance.now(); mus.caler(); J.avantSaut = true; }
  function mondesCarte() { remettre(); G.cam = null; intro(); }
  function choisir(i) { if (i < 0 || i > 4 || i === choix || !ouvert(i)) return; audio.unlock(); audio.select(); charger(i); intro(); }
  function fin() {
    const n = nPris(), av = record, dernier = choix === 4; P.e[choix] = max(P.e[choix], n); P.f = max(P.f, min(4, choix + 1)); sauver(); setSt('end'); const tout = n === nTot() && P.g[choix].every(Boolean);
    panel.replaceChildren(E('carte', `<h2 class="phrase">${dernier ? 'Tous les mondes sont en fête !' : tout ? 'Tout trouvé, bravo !' : 'Monde réussi !'}</h2><p class="h-bilan">${ETOILE}<span>${n} / ${nTot()}</span><span class="h-gr">${grandes(k => P.g[choix][k])}</span></p><p class="record">${record > av ? `Nouveau record : ${s1(record, 'étoile')} !` : `Ton record : ${s1(record, 'étoile')}`}</p>${dernier ? boutons('Rejouer', CARTE, QUITTER) : boutons('Monde suivant', bouton('KeyR', 'Rejouer', 'R'), QUITTER)}`));
  }
  const pop = (t, c = '') => { const e = E('p ' + c, t); popEl.replaceChildren(e); setTimeout(() => e.remove(), 1500); };

  /* ── Bruitages ── */
  const GAM = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93], POUSS = { clairiere: '#fff6d8', vent: '#ffe6ea', glace: '#ffffff', grotte: '#9fe8e0', fete: '#fff1dc' };
  const son = {
    saut() { audio.tone({ f: 330, to: 720, type: 'triangle', dur: .16, vol: .2 }); audio.tone({ f: 660, to: 1200, type: 'sine', dur: .1, vol: .05, at: .02 }); }, pose(v) { audio.noise({ dur: .07, vol: min(.22, v * .012), type: 'lowpass', f: 620 }); },
    boing(f) { audio.tone({ f: 190, to: f ? 980 : 700, type: 'sine', dur: .34, vol: .32 }); audio.tone({ f: 380, to: f ? 1500 : 1100, type: 'triangle', dur: .22, vol: .1, at: .03 }); }, pouic() { audio.tone({ f: 900, to: 260, type: 'square', dur: .11, vol: .1 }); audio.tone({ f: 420, to: 1150, type: 'sine', dur: .18, vol: .22, at: .07 }); audio.noise({ dur: .08, vol: .15, type: 'bandpass', f: 1200 }); },
    etoile(n) { const f = midi(GAM[min(9, n)]); audio.tone({ f, type: 'triangle', dur: .16, vol: .15 }); audio.tone({ f: f * 1.5, type: 'sine', dur: .26, vol: .1, at: .05, verb: true }); }, grande() { [72, 76, 79, 84, 88, 91].forEach((n, i) => { audio.tone({ f: midi(n), type: 'triangle', dur: .3, vol: .16, at: i * .07, verb: true }); audio.pluck(midi(n - 12), { vol: .25, at: i * .07 }); }); },
    aie() { audio.tone({ f: 520, to: 150, type: 'sawtooth', dur: .22, vol: .13 }); audio.noise({ dur: .12, vol: .2, type: 'lowpass', f: 900 }); }, reprise() { [67, 72, 76, 79].forEach((n, i) => audio.pluck(midi(n), { vol: .34, at: i * .06, bright: .65 })); }, lampe() { [60, 67, 72, 76, 83].forEach((n, i) => audio.tone({ f: midi(n), type: 'sine', dur: .7, vol: .12, at: i * .09, verb: true, attack: .02 })); }, craque() { for (let i = 0; i < 4; i++) audio.noise({ dur: .03, vol: .16, type: 'bandpass', f: 1800 + 500 * i, at: i * .07 }); }, tombe() { audio.tone({ f: 620, to: 110, type: 'sine', dur: .45, vol: .18 }); audio.noise({ dur: .4, vol: .22, type: 'lowpass', f: 1400, to: 240, at: .12 }); }, secret() { [79, 78, 75, 69, 68, 76, 80, 84].forEach((n, i) => audio.tone({ f: midi(n), type: 'triangle', dur: .14, vol: .1, at: i * .06, verb: true })); }, ding() { for (let k = 0; k < 4; k++) for (const [m, v] of [[1, .26], [2.01, .13], [2.76, .09], [5.4, .04]]) audio.tone({ f: 523 * m, type: 'sine', dur: 1.5, vol: v * (1 - k * .15), at: k * .48, verb: true }); [72, 76, 79, 84, 79, 84, 88, 91].forEach((n, i) => { audio.tone({ f: midi(n), type: 'square', dur: .2, vol: .07, at: .1 + i * .12 }); audio.pluck(midi(n - 12), { vol: .3, at: .1 + i * .12 }); }); },
  };
  const JAUNE = ['#ffd23f', '#fff3b0', '#ffffff'];
  function evenement([n, a, b]) {
    const fx = sc.fx, H = sc.hero, pc = POUSS[W.id];
    if (n === 'saut') { son.saut(); H.ecrase(-3.2); fx.poussiere(a, b, .8, pc, 6); }
    else if (n === 'pose') { H.ecrase(min(7, b * .42)); if (b > 5) { son.pose(b); fx.poussiere(a, J.y, min(1.4, b * .08), pc, b > 14 ? 11 : 6); } }
    else if (n === 'boing') { W.obj.boing(a); son.boing(b); H.ecrase(-6); H.joie(.6); if (b) H.tourne(); fx.eclats(M.champis[a].x, M.champis[a].y + .9, [CHAMPIS[W.id], '#fff6e6'], 12, 1.1, 0); }
    else if (n === 'pouic') { son.pouic(); H.ecrase(-5); H.joie(.5); G.arret = .045; fx.eclats(b, M.betes[a].y + .6, ['#fff', '#ffd23f', '#ff8fb8'], 14, 1.2, 1); }
    else if (n === 'etoile') { G.serie = G.tSerie > 0 ? G.serie + 1 : 0; G.tSerie = .9; son.etoile(G.serie); const e = M.etoiles[a]; fx.eclats(e.x, e.y, JAUNE, 8, .8, 1); etEl.classList.remove('hop'); void etEl.offsetWidth; etEl.classList.add('hop'); dessineTab(); }
    else if (n === 'grande') { const e = M.etoiles[a]; son.grande(); P.g[choix][e.n] = 1; sauver(); H.joie(1.5); G.arret = .09; fx.eclats(e.x, e.y, ['#ff8fd0', '#fff', '#ffd23f', '#8fd8ff'], 34, 1.7, 1); pop('Grande étoile !', 'gros'); dessineTab(); }
    else if (n === 'aie') { son.aie(); H.ecrase(5); G.arret = .06; G.secousse = .3; fx.eclats(a, b + .5, ['#ff5f7f', '#fff'], 12, 1.1, 1); dessineTab(); }
    else if (n === 'reprise') { son.reprise(); const r = M.reps[a]; fx.eclats(r.x, r.y + 1.75, ['#ff5f7f', '#ffcf4a', '#4fc8f0', '#7fe07a'], 16, 1, 2); dessineTab(); }
    else if (n === 'lampe') { son.lampe(); const f = M.fleurs.find(q => q.n === a); fx.eclats(f.x, f.y + .7, ['#fff0b0', '#ff9fe8', '#8ffff0'], 26, 1.4, 0); H.joie(.8); G.vise = { x: M.plates.find(p => p.id2 === a).x, t: 1.5 }; }
    else if (n === 'craque') { son.craque(); const p = M.plates[a]; fx.eclats(p.x, p.y - .2, ['#e8fbff', '#a8f0fa'], 7, .5, 0); }
    else if (n === 'plouf') { son.tombe(); G.chutes++; }
    else if (n === 'cloche') { G.fete = .001; G.arret = .08; W.obj.sonne = 1.6; son.ding(); held.clear(); H.tourne(); }
  }

  /* ── Une image de jeu ── */
  function avancer(dt) {
    if (G.fete) return feter(dt);
    if (J.fin === 'chute' || J.fin === 'aie') { // l'iris se ferme, on repart du dernier moulinet
      G.mort += dt; J.t += dt; if (J.fin === 'chute') { J.vy -= 40 * dt; J.y = max(J.y + J.vy * dt, W.dec.eauY - 2); if (!G.plouf && J.y < W.dec.eauY + .3) { G.plouf = 1; sc.fx.eclats(J.x, W.dec.eauY + .2, W.id === 'vent' ? ['#fff', '#ffd8e0'] : ['#fff', '#8fe8f0'], 22, 1.7, 0); } } else { J.vy -= 40 * dt; J.y += J.vy * dt; J.x += J.vx * dt; }
      x0 = J.x; y0 = J.y; if (G.mort > .18) iris.className = 'h-iris ferme'; if (G.mort > .62) { reprise(M, J); J.avantSaut = true; x0 = J.x; y0 = J.y; G.mort = 0; G.plouf = 0; G.cy = J.y; G.cam = null; G.av = 0; reste = 0; iris.className = 'h-iris ouvre'; dessineTab(); } return;
    }
    if (G.arret > 0) { G.arret -= dt; return; } G.tSerie -= dt;
    cmd.dir = (held.has('R') ? 1 : 0) - (held.has('L') ? 1 : 0); cmd.saut = held.has('S'); cmd.bas = held.has('D');
    reste += dt; while (reste >= PAS) { x0 = J.x; y0 = J.y; pas(M, J, cmd); reste -= PAS; if (J.ev.length) { const l = J.ev.splice(0); l.forEach(evenement); if (G.fete || J.fin || G.arret > 0) { reste = 0; x0 = J.x; y0 = J.y; break; } } }
    if (J.sol && abs(J.vx) > 5) { G.pasT -= dt; if (G.pasT < 0) { G.pasT = .15; sc.fx.poussiere(J.x - sign(J.vx) * .25, J.y, .35, POUSS[W.id], 2); if (!J.surGlace) audio.step(); } }
    for (const v of W.ter.voiles) if (v.vu && !G.secrets.has(v)) { G.secrets.add(v); son.secret(); pop('Passage secret !'); }
  }
  function feter(dt) { const a = G.fete; G.fete += dt; J.t += dt; x0 = J.x; J.vx *= exp(-dt * 6); if (!J.sol || J.y > M.cloche.y) { J.vy -= 42 * dt; J.y += J.vy * dt; if (J.y <= M.cloche.y) { J.y = M.cloche.y; J.vy = 0; J.sol = true; sc.hero.ecrase(4); } } else if (G.fete % .8 < dt) { J.vy = 10; J.sol = false; if (G.fete > 1.4) sc.hero.tourne(); } y0 = J.y;
    if ((a * 3 | 0) !== (G.fete * 3 | 0)) { sc.fx.confettis(M.cloche.x, M.cloche.y + 5, tactile ? 20 : 34, 7); if (W.id === 'fete' || choix === 4) feu(); } if (G.fete > 3) fin(); }
  const feu = () => { const c = ['#ff6f8f', '#ffd86b', '#6fe0ff', '#b48fff', '#8ff0a0'][Math.random() * 5 | 0]; sc.fx.bouquet(J.x + (Math.random() - .5) * 22, J.y + 7 + Math.random() * 7, -9, c); };

  function animer(dt) {
    T += dt; const jeu = st === 'play' || st === 'pause' || st === 'end', k = v => 1 - exp(-dt * v), u = st === 'play' && !G.fete && !J.fin ? reste / PAS : 1, x = x0 + (J.x - x0) * u, y = y0 + (J.y - y0) * u; if (st === 'intro') { J.t += dt; } else if (st === 'end') { J.t += dt; if (W.id === 'fete' && Math.random() < dt * 1.2) feu(); if (Math.random() < dt * 2) sc.fx.confettis(J.x, J.y + 6, 8, 7); }
    if (W.id === 'fete' && st === 'play' && !G.fete && Math.random() < dt * .22) sc.fx.bouquet(J.x + (Math.random() - .5) * 24, J.y + 9 + Math.random() * 5, -24, ['#ff6f8f', '#ffd86b', '#6fe0ff'][Math.random() * 3 | 0]);
    const fete = G.fete > 0 || st === 'end'; if (st !== 'pause') sc.hero.anime(dt, T, { x, y, vx: jeu ? J.vx : 0, vy: J.vy, sol: J.sol, dir: J.dir, inv: J.inv, pente: J.sol ? J.pente * J.dir : 0, vent: J.vent, porte: J.porte > .5, cache: G.plouf, fete, face: st === 'intro' ? .15 + sin(T * .6) * .25 : undefined });
    if (st === 'intro' && T % 4.2 < dt) sc.hero.tourne();
    /* caméra : elle regarde devant, suit le sol plutôt que chaque saut, et s'écarte pour garder la vue sur un écran debout */
    const c = sc.cam, debout = c.aspect < 1, fov = 30, tg = Math.tan(fov * Math.PI / 360), av = debout ? 1.5 : 3; let b;
    if (jeu) {
      const larg = debout ? 10.6 : 0, haut = debout ? larg / c.aspect : tactile ? 9.8 : 10.8, d = haut / 2 / tg; const vise = G.vise?.t > 0 ? borne((G.vise.x - J.x) * .5, -4, 4) : borne(J.vx / REG.vmax, -1.25, 1.25) * av; if (G.vise) G.vise.t -= dt; G.av += (vise - G.av) * k(abs(vise) < abs(G.av) ? 1.1 : 2.1);
      if (J.sol || J.porte) G.cy += (y - G.cy) * k(J.porte ? 4 : 6); else if (y > G.cy + haut * .2) G.cy += (y - haut * .2 - G.cy) * k(8); else if (y < G.cy - .4) G.cy += (y + .4 - G.cy) * k(12);
      const dw = tg * d * c.aspect, bas = W.dec.eauY - .6 + haut * (debout ? .32 : .42); b = { x: borne(x + G.av, dw + .5, max(dw + .5, M.L - dw - .5)), y: max(bas, G.cy + haut * (debout ? .08 : .19)), d }; if (fete) { b.x = M.cloche.x - (debout ? 0 : st === 'end' ? dw * .32 : 0); b.y = M.cloche.y + (debout && st === 'end' ? -1.6 : 2.4); b.d = d * (debout ? .9 : .78); }
    } else b = debout ? { x: x + .1, y: y - .55, d: 10.5 } : { x: x - 1.5 * min(1.6, c.aspect) * .72, y: y + 1.25, d: 7.8 };
    const q = G.cam ||= { ...b }; const vx = jeu && !fete ? 14 : 3.2; q.x += (b.x - q.x) * k(vx); q.y += (b.y - q.y) * k(jeu && !fete ? 9 : 3.2); q.d += (b.d - q.d) * k(3); G.secousse = max(0, (G.secousse || 0) - dt); const se = G.secousse * .5; c.fov = fov; c.position.set(q.x + sin(T * 70) * se * .3, q.y + q.d * (jeu ? .15 : .09), q.d); c.lookAt(q.x, q.y + sin(T * 57) * se * .3, 0); c.updateProjectionMatrix(); sc.S.fog.near = q.d + 9; sc.S.fog.far = q.d + 125 / (W.A.brume || 1) * (W.A.noir ? .5 : 1);
    if (J.vent && st === 'play' && Math.random() < dt * 14) sc.fx.un({ x: q.x - sign(J.vent) * 12, y: y + (Math.random() - .3) * 7, z: Math.random() * 2 - 1, vx: J.vent * 4, vy: Math.random() - .5, f: 0, v: 1.6, t: .22, k: 2, va: 6, c: ['#ffb8c8', '#8ff0c4', '#fff3e0'][Math.random() * 3 | 0] });
    if (J.porte && st === 'play' && Math.random() < dt * 20) sc.fx.un({ x: x + (Math.random() - .5) * 2.4, y: y - 1, z: Math.random() - .5, vy: 11, f: .3, v: .8, t: .16, k: 2, va: 6, c: ['#ffb8c8', '#fff3e0'][Math.random() * 2 | 0] });
    sc.tick(T, dt, J, q.x, q.y);
  }
  function step(dt) { if (st === 'pause') return; if (st === 'play') { avancer(dt); if (st === 'play' && !G.fete && !J.fin) mus.suivre(J.t); } animer(dt); }
  function loop(t) { raf = requestAnimationFrame(loop); const raw = min(.05, max(0, (t - last) / 1000)); last = t; step(raw); sc.R.render(sc.S, sc.cam);
    if (raw > .005 && raw < .05) { avg += (raw - avg) * .02; if (avg > .024 && ++lent > 90 && sc.R.getPixelRatio() > .8) { sc.R.setPixelRatio(max(.75, sc.R.getPixelRatio() * .78)); dispatchEvent(new Event('resize')); lent = 0; } } }

  /* ── Commandes ── */
  const MAP = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowDown: 'D', KeyS: 'D', ArrowUp: 'S', KeyW: 'S', Space: 'S' }, quitter = () => { if (over) return; over = true; sauver(); done({ score: record }); };
  const kd = e => {
    const c = e.code; if (MAP[c]) e.preventDefault(); if (st === 'play') { if (MAP[c]) { held.add(MAP[c]); return; } if (e.repeat) return; if (c === 'KeyP' || c === 'Escape') pause(); return; } if (e.repeat || st === 'load') return;
    if (c === 'Space' || c === 'Enter') { e.preventDefault(); if (st === 'intro') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } else if (st === 'end') { if (choix < 4) charger(choix + 1); begin(); } }
    else if (c === 'KeyR' && st !== 'intro') { G.cam = null; begin(); } else if (c === 'KeyC' && st !== 'intro') mondesCarte(); else if (c === 'KeyP' && st === 'pause') reprendre(); else if (c === 'Escape') quitter();
    else if (st === 'intro' && /^(Digit|Numpad)[1-5]$/.test(c)) choisir(+c.at(-1) - 1); else if (st === 'intro' && c === 'ArrowRight') choisir(choix + 1); else if (st === 'intro' && c === 'ArrowLeft') choisir(choix - 1);
  }, ku = e => MAP[e.code] && held.delete(MAP[e.code]); addEventListener('keydown', kd); addEventListener('keyup', ku);
  return {
    etat: () => st, pause, reprendre, sonNeuf() { mus.caler(); },
    destroy() { dead = true; cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); sc?.destroy(); },
    dbg: {
      vis, held, begin, charger, choisir, evenement, get st() { return st; }, get sc() { return sc; }, get J() { return J; }, get M() { return M; }, get G() { return G; }, get W() { return W; }, get P() { return P; }, stop() { cancelAnimationFrame(raf); }, go() { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
      va(x, y) { J.x = x0 = x; J.y = y0 = y; J.vx = J.vy = 0; J.sol = false; J.pf = -1; G.cam = null; G.cy = y; G.av = 0; },
      sim(s, bot) { cancelAnimationFrame(raf); const cx = audio.ctx; audio.ctx = null; for (let i = 0; i < s * 60 && st === 'play'; i++) { bot?.(J, held); step(1 / 60); } audio.ctx = cx; sc.R.render(sc.S, sc.cam); return { st, t: +J.t.toFixed(1), x: +J.x.toFixed(1), y: +J.y.toFixed(1), coeurs: J.coeurs, etoiles: nPris(), chutes: G.chutes }; },
      // rejoue un trajet trouvé par parcours.mjs, à travers les vraies commandes du jeu
      trajet(plan, N = 10) { cancelAnimationFrame(raf); const cx = audio.ctx, ACT = [[1, 1], [1, 0], [0, 1], [0, 0], [-1, 1], [-1, 0]], ta = (n, on, c) => { if (on !== held.has(n)) dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c })); }; audio.ctx = null; begin(); J.sol = false; J.avantSaut = false; for (const a of plan) { ta('R', ACT[a][0] > 0, 'ArrowRight'); ta('L', ACT[a][0] < 0, 'ArrowLeft'); ta('S', !!ACT[a][1], 'Space'); for (let i = 0; i < N && st === 'play' && !G.fete; i++) { G.arret = 0; reste = 0; avancer(PAS + 1e-9); } if (G.fete) break; } const r = { x: +J.x.toFixed(1), t: +J.t.toFixed(1), fini: G.fete > 0, chutes: G.chutes, coeurs: J.coeurs }; for (let i = 0; i < 240 && st === 'play'; i++) step(1 / 60); audio.ctx = cx; held.clear(); sc.R.render(sc.S, sc.cam); return { ...r, st }; },
    },
  };
}
