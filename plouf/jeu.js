// « Plouf » : la grenouille bondit toute seule sur la rivière, on la guide de nénuphar en nénuphar.
import { audio, midi } from './son.js';
import { E, bouton } from './cadre.js';
import { THREE, creerScene, creerGrenouille, PAS, FLEURS } from './scene.js';

/* ── Réglages faciles à retoucher ── */
// Tout dépend du niveau n : une couronne terminée ou 34 rangs parcourus. Jusqu'à 6 on apprend, ensuite rien ne plafonne avant le presque impossible.
const BORD = 4.6, COEURS = 3, REBOND = n => n < 6.5 ? .86 - n * .045 : Math.max(.33, .5675 * .938 ** (n - 6.5)); // durée d'un saut
const ECART = n => Math.min(3.5, 1.5 + n * .32, 8.2 * (REBOND(n) - .07) + .55), RAYON = n => n < 5.5 ? 1.32 - n * .06 : Math.max(.7, .99 - (n - 5.5) * .035); // un rang reste toujours atteignable
const DES = { piege: 1, frelon: 2, derive: 3, brochet: 4, ferme: 5 }, CHANCE = (n, type, base, pente, max) => n < DES[type] ? 0 : Math.min(max, base + (n - DES[type]) * pente); // niveau où chaque danger apparaît
const ALERTE = { piege: 'Plante carnivore !', frelon: 'Frelon ! Tire la langue', brochet: 'Brochet !' };
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), nf = v => Math.round(v).toLocaleString('fr-FR'), PI = Math.PI;
const COEUR = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.5 2.5 12 2.5 8.3A5 5 0 0 1 12 6a5 5 0 0 1 9.5 2.3C21.5 12 19 15.5 12 21z"/></svg>';

export function start(root, { best = 0, garder, tactile, done }) {
  const ui = E('jeu plouf', `<div class="gr-score"><b>0</b><span></span></div><div class="gr-vie"></div><div class="gr-fleurs">${FLEURS.map(f => `<i style="--c:#${f.toString(16).padStart(6, '0')}"></i>`).join('')}</div><div class="gr-pop"></div><div class="panneau"></div><div class="charge">Un instant…</div>`);
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), popEl = $('.gr-pop'), scoreEl = $('.gr-score b'), recEl = $('.gr-score span'), vieEl = $('.gr-vie'), flEl = [...$('.gr-fleurs').children];
  let sc, gren, st = 'load', raf = 0, last = 0, dead = false, over = false, T = 0, record = best, avg = .016, lent = 0, rangs = [], G = {}; const held = new Set(), vis = {};
  const setSt = s => { st = s; ui.dataset.st = s; };

  creerScene(root, tactile).then(s => { if (dead) return s.destroy(); sc = s; gren = creerGrenouille(); sc.S.add(gren.g); reset(); intro(); $('.charge').remove(); last = performance.now(); raf = requestAnimationFrame(loop); })
    .catch(e => { console.error(e); $('.charge').textContent = "Impossible d'afficher la 3D sur cet appareil."; });

  /* ── Rivière : chaque rang a toujours une plateforme atteignable ── */
  const niveau = i => Math.max(G.couronnes, i / 34);
  function rang(i) {
    const n = niveau(i), prec = G.route, r = { i, z: -i * PAS, pads: [], fl: null }; rangs.push(r);
    if (G.vide === i) { r.vide = true; fleur(r, prec, 2.9); return r; }
    const d = i < 5 ? .9 : ECART(n), sens = Math.abs(prec) > 2.6 ? -Math.sign(prec) : Math.random() < .5 ? -1 : 1, saut = !rangs.at(-2)?.vide && i !== G.lib && i < G.prochaine, poisson = saut && Math.random() < CHANCE(n, 'brochet', .12, .03, .36), x = clamp(motif(i, prec, sens, d), prec - (poisson ? 1.5 : 9), prec + (poisson ? 1.5 : 9)), de = Math.random(), type = poisson ? 'feuille' : i > 8 && de < .1 && !G.dernier ? 'champi' : i > 12 && de < .1 + Math.min(.4, .12 + n * .07) ? 'barque' : 'feuille';
    const derive = !poisson && Math.random() < CHANCE(n, 'derive', .2, .06, .6), ferme = !derive && Math.random() < CHANCE(n, 'ferme', .2, .05, .4);
    const pad = (type, x, ray, seul) => { const mobile = type === 'barque' || seul && type === 'feuille' && derive, rose = seul && type === 'feuille' && ferme, p = { type, x, x0: x, r: ray, r0: ray, rose, dip: 0, v: 0, amp: mobile ? rnd(.7, 1.1 + Math.min(.7, n * .15)) * (type === 'barque' ? 1 : .8) : 0, w: rnd(1.3, 1.9) * (1 + Math.min(.6, Math.max(0, n - 4) * .06)), a: rnd(0, 6), m: sc.plateforme(type, ray, rose), h: type === 'piege' ? .3 : type === 'champi' ? .76 * ray : type === 'barque' ? .3 * ray : .12 }; if (p.amp) p.x0 = clamp(x, -3.4, 3.4); r.pads.push(p); return p; };
    const p0 = pad(type, x, type === 'champi' ? 1.12 : type === 'barque' ? 1.1 : RAYON(n) * rnd(.94, 1.06), true); G.dernier = type === 'champi'; if (type === 'champi') G.vide = i + 1;
    if (type !== 'champi' && Math.random() < CHANCE(n, 'piege', .22, .05, .6)) { const e = rnd(2.4, 3.2) + p0.amp, y = p0.x0 > 0 ? p0.x0 - e : p0.x0 + e; if (Math.abs(y) < 4.4) { pad('piege', y, .95); r.danger = 'piege'; } }
    else if (type !== 'champi' && i > 6 && Math.random() < (n > 6 ? .12 : .3)) { const y = x > 0 ? x - rnd(3, 4) : x + rnd(3, 4); if (Math.abs(y) < 4.2) pad('feuille', y, RAYON(n) * .85); }
    const libre = type !== 'champi' && saut, mi = (prec + x) / 2; // un seul danger entre deux rangs, jamais sur une fleur ; avec un brochet, la feuille reste fixe et proche : on peut toujours le contourner
    if (poisson) { const s = Math.random() < .5 ? -1 : 1, e = rnd(.65, 1.1), bx = Math.abs(mi + s * e) > 4.3 ? mi - s * e : mi + s * e; r.br = { x: bx, s: Math.random() < .5 ? -1 : 1, a: rnd(0, 6), m: sc.danger('brochet') }; r.danger = 'brochet'; }
    else if (libre && Math.random() < CHANCE(n, 'frelon', .25, .05, .65)) { const b = bete('frelon', mi, 1.95, r.z + PAS * .5); b.x0 = clamp(mi + rnd(-.5, .5), -4, 4); b.amp = Math.min(1.1, .2 + n * .09); r.danger = 'frelon'; }
    else if (i > 5 && i % 3 === 0) bete('luciole', clamp((prec + x) / 2 + (Math.random() < .5 ? -1 : 1) * rnd(1.4, 2.4), -4.4, 4.4), rnd(1.5, 2.3), r.z + PAS * .5, GAMC[i % 10]);
    if (i === G.lib) { bete('libellule', clamp((prec + x) / 2, -2.5, 2.5), 2.7, r.z + PAS * .5); G.lib = i + 30 + (Math.random() * 12 | 0); G.prochaine = Math.max(G.prochaine, i + 1); }
    if (i > 3 && i >= G.prochaine) { fleur(r, clamp((prec + x) / 2 + rnd(-1, 1) * Math.min(1.5, .5 + n * .1), -4, 4), 1.55); G.prochaine = i + 4 + (Math.random() * 3 | 0); }
    G.route = x; return r;
  }
  // les nénuphars dessinent des figures : serpent, escalier, zigzag, ou au hasard
  function motif(i, prec, sens, d) {
    const m = G.motif; if (i < 5 || !m || i >= m.fin) { G.motif = { k: ['serpent', 'escalier', 'zigzag', 'hasard'][Math.random() * 4 | 0], fin: i + 6 + (Math.random() * 5 | 0), s: sens, a: Math.asin(clamp(prec / 3.6, -1, 1)) }; }
    const q = G.motif, but = i < 5 ? prec + sens * rnd(i < 2 ? 0 : .35, 1) * d : q.k === 'serpent' ? 3.6 * Math.sin(q.a += .62) : q.k === 'escalier' ? prec + (Math.abs(prec + q.s * d) > 3.8 ? q.s = -q.s : q.s) * d * .85 : q.k === 'zigzag' ? prec + (q.s = -q.s) * d : prec + sens * rnd(.35, 1) * d; return clamp(clamp(but, prec - d, prec + d), -3.9, 3.9);
  }
  function bete(type, x, y, z, coul) { const m = type === 'frelon' ? sc.danger(type) : type === 'libellule' ? sc.libellule() : sc.luciole(coul); m.position.set(x, y, z); const b = { type, x, y, z, coul, m, a: rnd(0, 6) }; G.betes.push(b); return b; }
  const lacher = b => { sc.S.remove(b.m); G.betes.splice(G.betes.indexOf(b), 1); };
  function fleur(r, x, y) { r.fl = { x, y, k: G.semis % 5, m: sc.fleur(G.semis % 5) }; r.fl.m.position.set(x, y, r.z + PAS / 2); G.semis++; }
  const oter = r => { for (const p of r.pads) sc.S.remove(p.m); if (r.fl) sc.S.remove(r.fl.m); if (r.br) sc.S.remove(r.br.m); };

  function reset() {
    rangs.forEach(oter); rangs = []; for (const b of G.betes || []) sc.S.remove(b.m); G.betes = []; sc.langue(null, null, 0); G = { t: 0, n: 0, u: 0, span: 1, x: 0, v: 0, y: 0, z: 0, cible: null, score: 0, ha: .12, hb: .12, vie: COEURS, fleurs: 0, couronnes: 0, serie: 0, sauts: 0, route: 0, semis: 0, prochaine: 5, vide: -1, betes: G.betes, lib: 16, vol: null, langue: null, dy: 0, dp: 6, motif: null, lucioles: 0, D: REBOND(0), h: 1.5, plouf: 0, sauve: 0, regard: 0, tour: 0, sq: 0, note: 0, cx: 0, cz: 0, py: .1, abri: 0, gobee: null, vus: {}, orage: 3 };
    while (rangs.length < 15) rang(rangs.length); sc.ambiance(0, true); gren.couronne.forEach(c => c.scale.setScalar(0)); gren.g.rotation.set(0, 0, 0); gren.g.visible = true; gren.face('ok'); dessine();
  }
  function dessine() { scoreEl.textContent = nf(G.score); vieEl.innerHTML = Array.from({ length: COEURS }, (_, i) => `<i${i < G.vie ? '' : ' class="non"'}>${COEUR}</i>`).join(''); flEl.forEach((f, i) => f.classList.toggle('on', i < G.fleurs)); recEl.textContent = record ? 'Record ' + nf(record) : ''; }
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Plouf</h2><p>Chaque bond joue une note.<br>Cinq fleurs, et la mare change de musique.</p><dl class="cmd">${tactile ? '<dt>Glisse le doigt</dt><dd>se déplacer</dd><dt><kbd>Langue</kbd></dt><dd>gober lucioles, libellules et frelons</dd>' : '<dt><kbd>←</kbd><kbd>→</kbd></dt><dd>se déplacer</dd><dt><kbd>Espace</kbd></dt><dd>tirer la langue : lucioles, libellules, frelons</dd>'}</dl>${record ? `<p class="record">Ton record : ${nf(record)}</p>` : ''}${boutons('Jouer')}`)); }
  function begin() { audio.unlock(); const z0 = G?.z || 0, q = sc.cam.u; reset(); if (q) { q.z -= z0; q.c -= z0; } held.clear(); // la caméra revient au départ d'un coup, sans retraverser la vallée
    G.cx = 0; setSt('play'); panel.replaceChildren(); }
  function pause() { if (st !== 'play') return; setSt('pause'); held.clear(); G.cible = null; panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); panel.replaceChildren(); last = performance.now(); }
  function fin() { const rec = G.score > record; record = Math.max(record, G.score); garder(Math.round(record)); setSt('end'); panel.replaceChildren(E('carte', `<h2>${nf(G.score)}</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${nf(record)}`}</p><p>${G.sauts} saut${G.sauts > 1 ? 's' : ''}, ${G.couronnes} couronne${G.couronnes > 1 ? 's' : ''}</p>${boutons('Rejouer', QUITTER)}`)); audio.badge(); }
  const pop = (t, c = '') => { const e = E('p ' + c, t); popEl.replaceChildren(e); setTimeout(() => e.remove(), 1300); };

  /* ── Musique : chaque bond joue la mélodie et peint l'eau ; chaque couronne ajoute un instrument ── */
  const AIR = [4, 2, 4, 5, 7, 5, 4, 2, 0, 2, 4, 2, 5, 4, 2, 0, 4, 5, 7, 9, 7, 5, 4, 5, 2, 4, 5, 2, 0, 2, 4, 0], GAM = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81], ACC = [[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59]], SOMBRE = [[45, 52, 60], [41, 48, 57], [38, 45, 53], [40, 47, 55]], VA = new THREE.Vector3(), VB = new THREE.Vector3();
  const GAMC = ['#ff6b8b', '#ff8f5c', '#ffc94d', '#c9e265', '#6fe08f', '#4fdcc8', '#5bb8ff', '#8c8bff', '#c58bff', '#ff8be0'];
  function temps() { // l'accompagnement d'un bond
    const i = G.note, d = G.vol ? .56 : G.D * G.span ** .6, c = G.couronnes, a = (c > 4 ? SOMBRE : ACC)[(i >> 2) % 4]; audio.pluck(midi(a[0]), { vol: .3, bright: .35 }); audio.pluck(midi(a[1]), { vol: .16, at: d * .5, bright: .4 }); audio.pluck(midi(a[2]), { vol: .14, at: d * .75, bright: .4 });
    if (c > 0) { audio.tone({ f: midi(a[0] - 12), type: 'triangle', dur: d * .55, vol: .2, attack: .01 }); audio.tone({ f: midi(a[0] - 12), type: 'triangle', dur: d * .25, vol: .13, at: d * .62 }); }
    if (c > 1) { audio.tone({ f: 125, to: 48, type: 'sine', dur: .16, vol: .3 }); for (const u of [.25, .5, .75]) audio.noise({ dur: .03, vol: u === .5 ? .11 : .05, type: 'highpass', f: 6500, at: d * u }); if (i % 2) audio.noise({ dur: .1, vol: .13, type: 'bandpass', f: 1700, verb: true }); }
    if (c > 2 && i % 4 === 0) for (const n of a) audio.tone({ f: midi(n + 12), type: 'sine', dur: d * 4, vol: .045, attack: d, verb: true });
    if (c > 3) for (let k = 0; k < 4; k++) audio.tone({ f: midi(a[k % 3] + 24), type: 'triangle', dur: .1, vol: .035, at: d * k / 4, verb: true }); if (c > 4) for (const u of [0, .5]) audio.tone({ f: midi(a[0] - 12), type: 'sawtooth', dur: d * .3, vol: .045, at: d * u }); if (G.vol) G.note++;
  }
  function note(parfait) { const n = midi(GAM[AIR[G.note % 32]] + (parfait ? 12 : 0)); audio.pluck(n, { vol: .42, bright: .6 }); if (parfait) audio.tone({ f: n * 2, type: 'sine', dur: .35, vol: .06, verb: true }); temps(); G.note++; audio.noise({ dur: .05, vol: .1, type: 'lowpass', f: 700 }); }

  function atterrir() {
    G.n = Math.round(G.n + G.span); const r = rangs.find(q => q.i === G.n), p = r?.pads.filter(q => Math.abs(q.x - G.x) < q.r + .3).sort((a, b) => Math.abs(a.x - G.x) - Math.abs(b.x - G.x))[0]; if (!p && !G.sauve) return tomber(); if (p?.type === 'piege' && !G.sauve) return gobee(p);
    if (G.sauve) G.abri = G.t + .9;
    const e = p ? Math.abs(p.x - G.x) : 9, parfait = e < .34 && !G.sauve; G.sauve = 0; G.u = 0; G.sauts++; G.ha = p?.h ?? .12; G.serie = parfait ? G.serie + 1 : 0; G.score += 1 + Math.min(5, G.serie); if (p) p.v = -2.6; sc.rond(G.x, r.z, GAMC[AIR[G.note % 32]], parfait ? 1 : .7);
    G.D = REBOND(niveau(G.n)); G.h = 1.5; G.span = 1; G.sq = 1; note(parfait); if (parfait) { sc.gouttes(G.x, .4, r.z, 7, .7, '#fff2a0'); if (G.serie > 1) pop(`Parfait ×${Math.min(6, G.serie + 1)}`); if (G.serie % 3 === 0) { G.tour = 1; G.regard = .9; gren.face('joie'); } } else sc.gouttes(G.x, .15, r.z, 5, .6);
    if (p?.type === 'champi') { G.span = 2; G.D *= 1.6; G.h = 3.5; G.tour = 1; audio.tone({ f: 260, to: 900, type: 'sine', dur: .4, vol: .2 }); }
    avancer(); dessine(); const da = rangs.find(q => q.i === G.n + 3)?.danger; if (da && !G.vus[da]) { G.vus[da] = 1; pop(ALERTE[da]); }
  }
  function avancer() { while (rangs.at(-1).i < G.n + 15) rang(rangs.at(-1).i + 1); while (rangs[0].i < G.n - 3) oter(rangs.shift()); for (const b of [...G.betes]) if (b.z > G.z + 6 && b !== G.vol?.b) lacher(b); }
  /* ── La langue ── */
  const portee = () => G.betes.filter(b => !b.pris && !b.fuite && b.z < G.z + 1.2 && b.z > G.z - 5.6 && Math.abs(b.x - G.x) < 4.2).sort((a, b) => (b.type === 'frelon') - (a.type === 'frelon') || Math.hypot(a.x - G.x, a.z - G.z) - Math.hypot(b.x - G.x, b.z - G.z))[0];
  function tirer() { if (G.langue || G.plouf) return; const b = portee(); if (b) b.pris = true; G.langue = { t: 0, b, x: G.x, y: G.y + .9, z: G.z - 2.2 }; audio.tone({ f: 320, to: 980, type: 'sine', dur: .09, vol: .16 }); }
  function gober(b) {
    if (b.type === 'frelon') { lacher(b); G.score += 5; sc.gouttes(b.x, b.y, b.z, 12, .8, '#ffc21f'); audio.tone({ f: 240, to: 90, type: 'square', dur: .14, vol: .1 }); audio.tone({ f: 660, to: 990, type: 'triangle', dur: .16, vol: .15, at: .06 }); return dessine(); }
    const i = G.lucioles++ % 5; if (b.type === 'libellule') return envoler(b); lacher(b); G.score += 3; sc.gouttes(b.x, b.y, b.z, 6, .6, b.coul); audio.tone({ f: midi(GAM[i + 5]), type: 'triangle', dur: .3, vol: .16, verb: true }); audio.tone({ f: midi(GAM[i + 5] + 12), type: 'sine', dur: .4, vol: .07, at: .05, verb: true }); dessine();
  }
  /* ── Accrochée à la libellule, elle survole la rivière en suivant une traînée de lumières ── */
  function envoler(b) {
    G.vol = { b, t: 0 }; G.ha = G.hb = .12; G.sauve = 0; gren.face('joie'); pop('En vol !', 'gros'); const z0 = G.z - 7; let x = G.x; const s = rnd(0, 6); for (let i = 0; i < 20; i++) { x = 3.3 * Math.sin(s + i * .33); bete('note', x, 3.1, z0 - i * 1.9, GAMC[(i * 2) % 10]); } for (const [i, n] of [60, 64, 67, 72, 76].entries()) audio.pluck(midi(n), { vol: .3, at: i * .06, bright: .7 });
  }
  function voler(dt) {
    const w = G.vol; w.t += dt; const n0 = Math.floor(-G.z / PAS + 1e-6); G.z -= dt * PAS / .56; G.y += (2.35 + Math.sin(w.t * 3) * .15 - G.y) * (1 - Math.exp(-dt * 5)); G.u = 0; G.score += dt * 2; const n = Math.floor(-G.z / PAS + 1e-6);
    for (const b of [...G.betes]) if (b.type === 'note' && !b.pris && Math.abs(b.z - G.z) < .6 && Math.abs(b.x - G.x) < 1.15) { w.k = (w.k || 0) + 1; lacher(b); G.score += 2; sc.gouttes(b.x, b.y, b.z, 5, .6, b.coul); sc.rond(b.x, b.z, b.coul, .8); audio.pluck(midi(GAM[w.k % 10] + 12), { vol: .3, bright: .7 }); dessine(); }
    if (n !== n0) { G.n = n; avancer(); temps(); if (w.t > 5) { G.z = -n * PAS; const r = rangs.find(q => q.i > n && q.pads.length); w.b.fuite = 1; G.vol = null; G.span = r.i - n; G.sauve = 1; G.x1 = G.x; G.pad = r.pads[0]; G.D = .95; G.h = .5; G.dy = G.y - .12; G.dp = 2; for (const b of [...G.betes]) if (b.type === 'note') lacher(b); } }
  }
  function cueillir(f, r) {
    sc.S.remove(f.m); r.fl = null; sc.gouttes(f.x, f.y, r.z + PAS / 2, 12, .8, '#' + FLEURS[f.k].toString(16).padStart(6, '0')); G.score += 5; G.fleurs++; G.regard = Math.max(G.regard, .7); gren.face('joie'); for (const [i, n] of [76, 81, 88].entries()) audio.tone({ f: midi(n), type: 'triangle', dur: .22, vol: .12, at: i * .06, verb: true });
    if (G.fleurs === 5) { G.fete = 1.5; G.couronnes++; G.score += 25; G.vie = Math.min(COEURS, G.vie + 1); sc.ambiance(G.couronnes); G.regard = 1.8; pop('Couronne complète !', 'gros'); audio.badge(); for (let i = 0; i < 5; i++) sc.rond(G.x + (i - 2) * 1.7, G.z - 2 - Math.abs(i - 2), '#' + FLEURS[i].toString(16).padStart(6, '0'), 1.6); for (let i = 0; i < 5; i++) sc.gouttes(G.x, G.y + 1, G.z, 9, 1.3, '#' + FLEURS[i].toString(16).padStart(6, '0')); } dessine();
  }
  // mâchoires refermées, frelon ou brochet touché : un cœur de moins, puis on repart plus loin
  function gobee(p) { p.pris = G.t; G.gobee = p; tomber(); audio.noise({ dur: .12, vol: .35, type: 'bandpass', f: 900 }); audio.tone({ f: 160, to: 70, type: 'square', dur: .16, vol: .14 }); }
  function choc(par) { tomber(G.y); G.par = par; sc.gouttes(G.x, G.y + .5, G.z, 14, .9, '#fff2a0'); audio.tone({ f: 300, to: 110, type: 'sawtooth', dur: .2, vol: .13 }); }
  function dangers(dt) {
    for (const b of G.betes) if (b.x0 !== undefined && !b.pris && !b.fuite) b.x = clamp(b.x0 + Math.sin(b.a * 1.9) * b.amp, -4.4, 4.4);
    for (const r of rangs) { for (const p of r.pads) if (p.rose) p.r = p.r0 * (1.22 - .5 * clamp((3.2 + (r.z - G.z) / PAS) / 2.2, 0, 1)); // la feuille rose se referme à l'approche
      if (r.br) { const f = r.br, h = (G.z - r.z) / PAS; f.u = G.vol ? 0 : clamp(1 - h, 0, 1); // il bondit en même temps que la grenouille
         if (h < 3 && h > 1 && (f.b = (f.b || 0) - dt) <= 0) { f.b = .4; sc.rond(f.x, r.z + PAS / 2, '#ffffff', 0); sc.gouttes(f.x, .1, r.z + PAS / 2, 3, .45); } if (f.u > .12 && !f.o) { f.o = 1; sc.gouttes(f.x, .1, r.z + PAS / 2, 16, 1); audio.noise({ dur: .25, vol: .2, type: 'lowpass', f: 1300, to: 400 }); } } }
    if (sc.pluie > .6 && (G.orage -= dt) < 0) { G.orage = rnd(9, 16); sc.eclair(); audio.noise({ dur: 1.6, vol: .22, type: 'lowpass', f: 260, to: 60, at: .35, verb: true }); }
  }
  function touche() {
    if (G.sauve || G.vol || G.t < G.abri) return false; const pres = (x, y, z, l) => Math.abs(x - G.x) < l && Math.abs(y - G.y - .55) < .85 && Math.abs(z - G.z) < .5;
    for (const b of G.betes) if (b.type === 'frelon' && !b.pris && !b.fuite && pres(b.x, b.y, b.z, .7)) { b.fuite = .001; return 'frelon'; }
    return rangs.some(r => r.br && r.br.u > .3 && r.br.u < .7 && pres(r.br.x, 1.9, r.z + PAS / 2, .8)) && 'brochet';
  }
  function tomber(y = .1) { G.py = y; if (G.langue?.b && !G.langue.ok) G.langue.b.pris = false; G.langue = null; sc.rond(G.x, G.z, '#ffffff', .3); G.plouf = .001; G.ha = G.hb = .12; G.serie = 0; G.vie--; gren.face('oups'); dessine(); audio.tone({ f: 420, to: 140, type: 'sine', dur: .3, vol: .2 }); }

  function update(dt) {
    G.t += dt; for (const r of rangs) for (const p of r.pads) if (p.amp) p.x = clamp(p.x0 + Math.sin(G.t * p.w + p.a) * p.amp, -4.3, 4.3); dangers(dt);
    if (G.langue) { const l = G.langue; l.t += dt; if (l.b && l.t >= .1 && !l.ok) { l.ok = 1; gober(l.b); } if (l.t > .24) G.langue = null; }
    if (G.plouf) { // dans l'eau, puis retour sur le nénuphar suivant
      const a = G.plouf, eau = Math.sqrt((G.py + .17) / 14); G.plouf += dt; gren.g.visible = !G.gobee; G.z -= dt * 1.2; G.y = G.py - G.plouf * G.plouf * 14; if (a < eau && G.plouf >= eau) { sc.gouttes(G.x, .1, G.z, 34, 1.35); sc.rond(G.x, G.z); audio.noise({ dur: .45, vol: .35, type: 'lowpass', f: 1500, to: 250 }); audio.tone({ f: 190, to: 70, type: 'sine', dur: .3, vol: .3 }); }
      if (G.plouf > eau + .71) { G.plouf = 0; G.gobee = null; gren.g.visible = true; G.n = -G.z / PAS; if (G.vie <= 0) { gren.g.visible = false; return fin(); } const r = rangs.find(q => q.i > G.n && q.pads.length); G.span = r.i - G.n; G.sauve = 1; G.x1 = G.x; G.u = 0; G.D = 1.15; G.h = 2.6; G.dy = -.9; G.dp = 6; G.pad = r.pads[0]; G.v = 0; sc.gouttes(G.x, .1, G.z, 20, 1.1); audio.tone({ f: 200, to: 700, type: 'sine', dur: .35, vol: .18 }); gren.face('ok'); G.regard = .5; }
      return;
    }
    if (G.sauve) G.x = G.x1 + (G.pad.x - G.x1) * Math.min(1, G.u * 1.05); else {
      const d = (held.has('R') ? 1 : 0) - (held.has('L') ? 1 : 0), but = d ? d * 8.2 : G.cible !== null ? clamp((G.cible - G.x) * 13, -13, 13) : 0; G.v += (but - G.v) * (1 - Math.exp(-dt * (G.cible !== null && !d ? 26 : 15))); G.x += G.v * dt; if (Math.abs(G.x) > BORD) { G.x = Math.sign(G.x) * BORD; G.v = 0; }
    }
    if (G.vol) return voler(dt);
    const u0 = G.u; G.u += dt / G.D; const u = Math.min(1, G.u), vise = rangs.find(q => q.i === G.n + G.span)?.pads.find(p => Math.abs(p.x - G.x) < p.r + .3); G.hb += ((vise?.h ?? .12) - G.hb) * (1 - Math.exp(-dt * 14)); const h0 = G.ha + (G.hb - G.ha) * u; G.y = h0 + 4 * G.h * u * (1 - u) + (G.sauve ? G.dy * (1 - u) ** G.dp : 0); G.z = -(G.n + u * G.span) * PAS;
    for (const r of rangs) if (r.fl) { const f = r.fl, zf = r.z + PAS / 2, z0 = -(G.n + u0 * G.span) * PAS; if (z0 >= zf - .45 && G.z <= zf + .45 && Math.abs(G.x - f.x) < .95) cueillir(f, r); }
    const mal = touche(); if (mal) return choc(mal);
    if (G.u >= 1) atterrir();
  }

  function animate(dt) {
    T += dt; const jeu = st === 'play' || st === 'pause', k = v => 1 - Math.exp(-dt * v), g = gren.g; if (!jeu && st !== 'end') { const a = (T * 1.15) % 1; G.y = .12 + Math.max(0, Math.sin(a * PI)) * .55; G.x = 0; G.z = 0; G.sq = a < .1 ? 1 : G.sq; gren.face(T % 3.6 < .13 ? 'clin' : 'ok'); }
    for (const r of rangs) for (const p of r.pads) { p.v += (-p.dip * 90 - p.v * 7) * dt; p.dip += p.v * dt; p.m.position.set(p.x, Math.max(p.type === 'feuille' || p.type === 'piege' ? -.05 : -1, Math.sin(T * 1.6 + r.i) * .025 + p.dip * (p.type === 'feuille' ? .4 : 1)), r.z); p.m.rotation.x = Math.sin(T * 1.1 + r.i * 2) * .018; if (p.rose) p.m.scale.set(p.r, 1.05 + (p.r0 * 1.22 - p.r) * 2.4, p.r); if (p.m.mach) { p.f = (p.f ?? .5) + ((p.pris ? 1.5 : .55 + Math.sin(T * 2.6 + r.i) * .13) - (p.f ?? .5)) * k(p.pris ? 26 : 9); p.m.mach.forEach(q => { q.rotation.z = p.f; }); } if (p.m.pales) { const d = Math.cos(G.t * p.w + p.a); p.cap = (p.cap ?? 0) + ((d > 0 ? 0 : PI) - (p.cap ?? 0)) * k(4); p.m.rotation.y = p.cap; p.m.pales.forEach((q, i) => { q.rotation.y = Math.sin(T * 3.2 + (i > 1 ? 2 : 0)) * .45 * (i % 2 ? -1 : 1); }); p.m.tete.rotation.z = Math.sin(T * 1.7) * .08; } }
    for (const r of rangs) if (r.fl) { r.fl.m.rotation.y += dt * 1.6; r.fl.m.rotation.x = .5; if (G.z < r.z + PAS / 2 - 1) r.fl.m.scale.multiplyScalar(1 - k(14)); r.fl.m.position.y = r.fl.y + Math.sin(T * 2.4 + r.i) * .1; }
    for (const r of rangs) if (r.br) { const f = r.br, u = f.u || 0, saut = u > .02 && u < .98, a = u * PI, zb = r.z + PAS / 2; f.a += dt; f.m.position.set(f.x + (saut ? f.s * (u - .5) * 1.3 : -f.s * .65 * (u < .5 ? 1 : -1) + Math.sin(f.a * 1.4) * .12), saut ? -.55 + Math.sin(a) * 2.5 : -.5 - (u >= .98 ? .8 : 0), zb); f.m.rotation.set(0, f.s > 0 ? 0 : PI, saut ? Math.cos(a) * 1.05 : 0); f.m.rotation.x = saut ? 0 : Math.sin(f.a * 5) * .08; }
    // lucioles et libellules ; la prochaine à portée de langue palpite
    const pr = jeu && !G.langue && portee(); for (const b of [...G.betes]) { b.a += dt; if (b.fuite) { b.fuite += dt; b.y += dt * 4; b.z -= dt * 12; if (b.fuite > 3) { lacher(b); continue; } } if (G.vol?.b === b) { b.x = G.x; b.y = G.y + 1.42; b.z = G.z - .1; b.m.rotation.z = clamp(-G.v * .05, -.4, .4); } const dx = b.type === 'luciole' ? Math.sin(b.a * 1.3) * .22 : 0; b.m.position.set(b.x + dx, b.y + (G.vol?.b === b ? 0 : Math.sin(b.a * 2.2) * .13), b.z); if (b.m.halo) { b.m.halo.scale.setScalar((b === pr ? 1.9 : 1.2) + Math.sin(b.a * 6) * .18); b.m.scale.setScalar(b === pr ? 1.3 : 1); } if (b.type === 'frelon') { b.m.scale.setScalar(b === pr ? 1.12 : .95); b.m.rotation.z = Math.sin(b.a * 1.9 + 1.6) * -.25; } if (b.m.ailes) b.m.ailes.forEach((q, i) => { q.rotation.z = (i < 2 && b.type !== 'frelon' ? -1 : i % 2 ? 1 : -1) * Math.sin(b.a * 42 + (i % 2) * 1.5) * .42; }); }
    if (G.langue) { const l = G.langue, e = l.t < .1 ? l.t / .1 : Math.max(0, 1 - (l.t - .1) / .14); if (l.b && !l.ok) { l.x = l.b.x; l.y = l.b.y; l.z = l.b.z; } sc.langue(VA.set(G.x, G.y + .62, G.z - .3), VB.set(l.x, l.y, l.z), Math.max(.001, e)); } else sc.langue(null, null, 0);
    // écrasement et étirement
    G.sq = Math.max(0, (G.sq || 0) - dt * 7); const air = jeu && !G.plouf && !G.vol ? Math.cos(Math.min(1, G.u) * PI) ** 2 * .13 : 0, sy = 1 + air - Math.sin(G.sq * PI) * .3, sx = 1 / Math.sqrt(sy); gren.corps.scale.set(sx, sy, sx);
    g.position.set(G.x, G.y, G.z); G.regard -= dt; if (G.regard < 0 && ['joie'].includes(gren.ex)) gren.face('ok'); G.tour = Math.max(0, G.tour - dt / .62); const e = G.tour * G.tour * (3 - 2 * G.tour), cap = !jeu ? Math.sin(T * .7) * .22 + (st === 'intro' ? -.18 : 0) : G.vol ? PI : G.langue ? PI - .15 : G.regard > 0 || G.plouf ? 0 : PI - .75; G.cap = (G.cap ?? cap) + (cap - (G.cap ?? cap)) * k(9); g.rotation.set(jeu ? 0 : 0, G.cap + e * 2 * PI, jeu ? clamp(-G.v * .035, -.32, .32) : Math.sin(T * 3.6) * .03);
    // la pose suit le bond : détente, vol étiré, pattes ramenées pour amortir
    const vole = jeu && !G.vol && !G.plouf, u = Math.min(1, G.u), dou = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, l = G.vol ? .8 + Math.sin(T * 5) * .1 : clamp((G.y - .12) / 1.5, 0, 1), ph = vole ? { e: dou(0, .14, u) * (1 - dou(.5, .86, u)), m: dou(.42, .72, u) * (1 - dou(.9, 1, u)) + dou(.02, .16, u) * (1 - dou(.3, .55, u)) * .8, n: G.tour ? .7 * G.tour : 0 } : G.vol ? { e: .72, m: 0, n: 1, bat: Math.sin(T * 6) } : G.plouf ? { e: .5, n: .8 } : { e: clamp((G.y - .12) * 1.5, 0, .75), m: clamp((G.y - .12) * 1.6, 0, .6) }; G.po ||= { e: 0, m: 0, n: 0, r: 0 }; for (const c of ['e', 'm', 'n']) G.po[c] += ((ph[c] || 0) - G.po[c]) * k(26); const inc = vole && !G.langue ? .62 * Math.cos(u * PI) * Math.sin(Math.min(1, u * 5) * PI / 2) * (1 - dou(.86, 1, u)) : G.vol ? -.35 : !jeu ? -.3 * clamp((G.y - .12) * 2, 0, 1) : 0; G.po.r += (inc - G.po.r) * k(20); gren.pivot.rotation.x = -G.po.r; gren.poser({ ...G.po, bat: ph.bat || 0 }); gren.gorge(T);
    G.fete = Math.max(0, (G.fete || 0) - dt); if (G.fleurs === 5 && !G.fete) { G.fleurs = 0; dessine(); } gren.couronne.forEach((c, i) => { const b = i < G.fleurs ? .5 : 0; c.scale.setScalar(c.scale.x + (b - c.scale.x) * k(9)); });
    sc.ombre.position.set(G.x, (G.ha > .13 || G.hb > .2 ? Math.max(G.ha * (1 - G.u), G.hb * G.u) : .12) + .05, G.z); sc.ombre.scale.setScalar(.75 + l * .4); sc.ombre.material.opacity = gren.g.visible && G.y > -.2 ? .34 - l * .14 : 0;
    const c = sc.cam, debout = c.aspect < 1, but = jeu || st === 'end' ? debout ? { x: G.x * .7, y: 5.6, z: G.z + 9.2, a: G.x * .66, b: G.vol ? 1.2 : st === 'end' ? -3 : 0, c: G.z - 5.5, f: 72 } : { x: G.x * .42, y: 4.5, z: G.z + 8.3, a: G.x * .34, b: G.vol ? 1.7 : .7, c: G.z - 5.5, f: G.vol ? 60 : 50 } : debout ? { x: Math.sin(T * .3) * .25, y: 1.9, z: 6.2, a: 0, b: -.35, c: 0, f: 52 } : { x: -1.9 + Math.sin(T * .3) * .25, y: 1.75, z: 5.4, a: -1.35, b: .98, c: 0, f: 40 }; const q = c.u ||= { ...but }; for (const n in but) q[n] += (but[n] - q[n]) * k(n === 'z' || n === 'c' ? (jeu && T - (G.debut ||= T) > 1 ? 60 : 5) : 4.5); if (jeu && T - G.debut < 1) { q.z += (but.z - q.z) * (T - G.debut) ** 3; q.c += (but.c - q.c) * (T - G.debut) ** 3; } c.position.set(q.x, q.y, q.z); c.lookAt(q.a, q.b, q.c); if (Math.abs(c.fov - q.f) > .01) { c.fov = q.f; c.updateProjectionMatrix(); }
    sc.tick(dt, G.x, G.z);
  }
  function step(dt) { if (st === 'pause') return; if (st === 'play') update(dt); animate(dt); }
  function loop(t) { raf = requestAnimationFrame(loop); const raw = Math.min(.04, Math.max(0, (t - last) / 1000)); last = t; step(raw); sc.rendre();
    if (raw > .005 && raw < .04) { avg += (raw - avg) * .02; if (avg > .024 && ++lent > 90 && sc.R.getPixelRatio() > .8) { sc.R.setPixelRatio(Math.max(.75, sc.R.getPixelRatio() * .75)); sc.taille(); lent = 0; } } }

  const MAP = { ArrowLeft: 'L', KeyA: 'L', KeyQ: 'L', ArrowRight: 'R', KeyD: 'R' }, quitter = () => { if (over) return; over = true; done({ score: Math.max(record, G.score) }); };
  const kd = e => {
    if (MAP[e.code]) { e.preventDefault(); held.add(MAP[e.code]); return; } if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } else if (st === 'play') tirer(); }
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); if (st === 'play') tirer(); }
    else if (e.code === 'KeyR' && st === 'pause') begin(); else if (e.code === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (e.code === 'Escape') { if (st === 'play') pause(); else if (st !== 'load') quitter(); }
  }, ku = e => MAP[e.code] && held.delete(MAP[e.code]); addEventListener('keydown', kd); addEventListener('keyup', ku);
  return {
    bilan: () => ({ score: Math.round(G.score) }), etat: () => st, pause, reprendre, sonNeuf() { },
    destroy() { dead = true; cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); sc?.destroy(); },
    dbg: { vis, held, begin, avance(s) { cancelAnimationFrame(raf); for (let i = 0; i < s * 60; i++) step(1 / 60); sc.rendre(); }, get G() { return G; }, get st() { return st; }, get sc() { return sc; }, get gren() { return gren; }, get rangs() { return rangs; }, stop() { cancelAnimationFrame(raf); }, go() { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }, sim(s, bot) { cancelAnimationFrame(raf); const cx = audio.ctx; audio.ctx = null; for (let i = 0; i < s * 60 && st === 'play'; i++) { bot?.(G, rangs, held); step(1 / 60); } audio.ctx = cx; sc.rendre(); return { st, t: +G.t.toFixed(1), score: G.score, vie: G.vie, couronnes: G.couronnes, sauts: G.sauts }; } },
  };
}
