// « Vroum » : une course de karts, trois tours, sept adversaires.
import { audio, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { THREE, U, V, C, rnd, borne, PI } from './formes.js';
import * as P from './piste.js';
import { CIRCUITS } from './circuits.js';
import { monter } from './decor.js';
import { creerKart, portraits, PILOTES } from './kart.js';
import { REG, nouveau, poser, avancer, heurts, piloter, elan, angle } from './physique.js';
import { creerObjets, OBJETS } from './objets.js';
import { effets } from './effets.js';
import { musique, bruit } from './musique.js';
import { creerFinesse } from '../../commun/rendu/finesse.js';

/* ── Réglages faciles à retoucher ── */
const TOURS = 3, NB = 8, PLACE = 5; // place du joueur sur la grille (0 : devant)
const NIVEAUX = [{ nom: 'Doux', M: .8, talent: .87, aide: 1, malin: .3 }, { nom: 'Rapide', M: 1, talent: .945, aide: 0, malin: .65 }, { nom: 'Turbo', M: 1.17, talent: .985, aide: 0, malin: 1 }]; // vitesse, force des adversaires, aide au volant
const DE = '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="8" width="32" height="32" rx="9" fill="#fff" transform="rotate(-12 24 24)"/><g fill="#1c2a78" transform="rotate(-12 24 24)"><circle cx="16.500" cy="16.500" r="3.200"/><circle cx="31.500" cy="16.500" r="3.200"/><circle cx="24" cy="24" r="3.200"/><circle cx="16.500" cy="31.500" r="3.200"/><circle cx="31.500" cy="31.500" r="3.200"/></g></svg>';
const IDS = Object.keys(CIRCUITS), TONS = ['#ffffff', '#4ac3ff', '#ffa02e', '#ff5fd0'], mou = (dt, k) => 1 - Math.exp(-dt * k), rang = n => n === 1 ? '1<sup>er</sup>' : `${n}<sup>e</sup>`;
const chrono = t => { const c = Math.round(t * 10); return `${Math.floor(c / 600)}:${String(Math.floor(c / 10) % 60).padStart(2, '0')},${c % 10}`; };

export function start(root, { tactile, done }) {
  const ui = E('jeu vroum', `<div class="vr-voile"></div><div class="vr-vite"></div><div class="vr-rang"></div><div class="vr-tour"></div><div class="vr-objet"></div><canvas class="vr-carte"></canvas><div class="vr-pop"></div><div class="panneau"></div><div class="charge">Un instant…</div>`); root.append(ui);
  const $ = s => ui.querySelector(s), panel = $('.panneau'), popEl = $('.vr-pop'), rangEl = $('.vr-rang'), tourEl = $('.vr-tour'), viteEl = $('.vr-vite'), carteEl = $('.vr-carte'); let objEl = $('.vr-objet');
  let st = 'load', raf = 0, last = 0, dead = false, over = false, T = 0, R, S, cam, D, fx, obj, L = [], K = [], moi, faces, niv = 1, lieu = 'prairie', choisi = 'prairie', pret = false, travaux = false, fond = null, G = {}; const held = new Set(), vis = {}, tact = { x: 0, frein: false }, mus = musique();
  { const n = +(lire('vroum:choix') || 1); if (NIVEAUX[n]) niv = n; const c = new URLSearchParams(location.search).get('circuit') || lire('vroum:circuit'); if (CIRCUITS[c]) lieu = choisi = c; else if (c === 'hasard') { choisi = c; lieu = tirer(); } }
  const cle = () => `vroum:record:${lieu === 'prairie' ? '' : lieu + ':'}${niv}`, record = () => +lire(cle()) || 0, setSt = s => { st = s; ui.dataset.st = s; };

  // le chargement se fait en plusieurs images, pour que la page reste vivante
  const souffle = () => new Promise(r => { let ok = 0; const f = () => ok++ || r(); requestAnimationFrame(() => setTimeout(f)); setTimeout(f, 80); });
  (async () => {
    await Promise.race([document.fonts?.load('900 100px Grandstander', 'VROUM') ?? 0, new Promise(r => setTimeout(r, 1500))]).catch(() => { });
    R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio, tactile ? 1.6 : 2)); dpr0 = R.getPixelRatio(); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping; root.prepend(R.domElement);
    cam = new THREE.PerspectiveCamera(60, 1, .15, 1700); taille(); addEventListener('resize', taille); await souffle(); await batir(); if (dead) return; faces = portraits(R, S.environment); await souffle(); if (dead) return;
    const o = PILOTES.map((_, i) => i).sort(() => Math.random() - .5); for (const i of o) { K.push(null); L.push(nouveau(i)); } // les pilotes sont tirés au sort ; le premier est le joueur
    for (let n = 0; n < NB; n++) { K[n] = creerKart(PILOTES[o[n]], (n ? .55 : 1) * (tactile ? .72 : 1)); S.add(K[n].g); const k = L[n]; k.ev = (e, v) => evenement(k, e, v); k.vue = { ry: 0, rx: 0, rz: 0, rou: 0, vr: 0, tan: 0, vt: 0, h: 0, vh: 0, dy: 0, v0: 0 }; if (n) k.ia = { t: 0, malin: rnd(.4, 1), repos: 0, attend: 3 }; if (n % 3 === 0) await souffle(); }
    moi = L[0]; pret = true; carte(); ranger(); intro(); R.compile(S, cam); image(.016); $('.charge').remove(); last = performance.now(); raf = requestAnimationFrame(loop);
  })().catch(e => { console.error(e); const c = $('.charge'); if (c) c.textContent = "Impossible d'afficher la 3D sur cet appareil."; });
  // construit le monde du circuit choisi ; les karts passent de l'un à l'autre
  async function batir() {
    if (S) { K.forEach(o => S.remove(o.g)); S.traverse(o => { o.geometry?.dispose(); o.shadow?.map?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } o.dispose?.(); }); S.environment?.dispose(); }
    P.charger(CIRCUITS[lieu]); S = new THREE.Scene(); D = await monter(S, R, tactile); await souffle(); fx = effets(S, tactile); obj = creerObjets(S, fx, (e, o) => proche(o) && bruit(e)); K.forEach(o => o && S.add(o.g)); mus.morceau(lieu);
  }
  function tirer() { const L = IDS.filter(c => c !== lieu || st === 'load'); return L[Math.random() * L.length | 0]; } // un autre circuit que celui qu'on vient de voir
  async function voyager(id) { // change de circuit ; un choix fait pendant le voyage est suivi aussitôt après
    choisi = id; ecrire('vroum:circuit', id); if (id === 'hasard') id = tirer(); lieu = id; regler(niv); if (travaux || !pret || P.CIRCUIT.id === id) return; travaux = true; pret = false; ui.classList.add('voyage'); ui.style.setProperty('--ciel', CIRCUITS[id].ciel); popEl.replaceChildren(); await new Promise(r => setTimeout(r, 220));
    while (!dead && P.CIRCUIT.id !== lieu) { await batir(); await souffle(); } if (dead) return;
    carte(); ranger(); cam.net = 0; cam.q = null; pret = true; image(.016); R.compile(S, cam); R.render(S, cam); travaux = false; last = performance.now(); ui.classList.remove('voyage');
  }
  function taille() { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  const proche = o => moi && Math.hypot(o.x - moi.x, o.z - moi.z) < 26;

  /* ── Déroulement ── */
  function ranger() { // tout le monde sur la grille
    G = { t: -3.6, phase: 'feu', arrives: [], tour: 0, feu: -1, rang: PLACE + 1, fin: 0, cr: PI, cy: 0, elanDepart: 0, secoue: 0 }; obj.vider(); const F = NIVEAUX[niv], ordre = L.slice(1).sort(() => Math.random() - .5); ordre.splice(PLACE, 0, moi);
    ordre.forEach((k, n) => { const { i, d } = P.grille(n); poser(k, i, d); Object.assign(k, { prog: -P.en(5 + n * 3.1), fini: 0, objet: null, roulette: 0, bulle: 0, abri: 0, choc: 0, braq: 0, figure: 0, talent0: k === moi ? 1 : F.talent + (NB - 1 - n) * .007 }); k.talent = k.talent0; if (k.ia) Object.assign(k.ia, { d: undefined, ecart: d * .5, t: rnd(.5, 2), attend: rnd(2, 5), reflexe: rnd(.02, .3) }); if (k.ia && k.ia.malin0 === undefined) k.ia.malin0 = k.ia.malin; if (k.ia) k.ia.malin = k.ia.malin0 * F.malin; });
    moi.pilote = false; K.forEach((o, n) => { Object.assign(L[n].vue, { ry: L[n].cap, rx: 0, rz: 0 }); }); const d = V(-Math.sin(moi.cap), 0, -Math.cos(moi.cap)); G.dir = Math.atan2(-d.x, -d.z); D.feux.forEach(m => { m.emissive.set('#000'); m.color.set('#31304a'); }); rangEl.innerHTML = rang(PLACE + 1); tableau();
  }
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R'), AILLEURS = bouton('KeyC', 'Circuits', 'C');
  function intro() {
    setSt('choix'); const c = E('carte', `<h2>Vroum</h2><div class="vr-circuits"><button type="button" data-c="hasard"><i>${DE}</i><span>Au hasard</span></button>${IDS.map(c => `<button type="button" data-c="${c}" style="--c:${CIRCUITS[c].ciel}"><img alt="" src="img/${c}.jpg"><span>${CIRCUITS[c].nom}</span></button>`).join('')}</div><div class="choix">${NIVEAUX.map(n => `<button type="button">${n.nom}</button>`).join('')}</div>
      <dl class="cmd">${tactile ? '<dt>Pouce gauche</dt><dd>tourner</dd><dt><kbd>Déraper</kbd></dt><dd>garde appuyé, puis lâche\u00a0: élan\u00a0!</dd><dt>Surprise</dt><dd>touche son image</dd>' : '<dt><kbd>↑</kbd><kbd>←</kbd><kbd>→</kbd></dt><dd>rouler et tourner</dd><dt><kbd>Espace</kbd></dt><dd>déraper : garde appuyé, puis lâche\u00a0: élan\u00a0!</dd><dt><kbd>E</kbd></dt><dd>utiliser ta surprise</dd>'}</dl><p class="record"></p>${boutons('Jouer')}`);
    c.querySelectorAll('.choix button').forEach((b, i) => { b.onclick = () => { b.blur(); audio.unlock(); audio.select(); regler(i); }; }); c.querySelectorAll('.vr-circuits button').forEach(b => { b.onclick = () => { b.blur(); audio.unlock(); audio.select(); voyager(b.dataset.c); }; }); panel.replaceChildren(c); regler(niv);
  }
  function regler(i) { niv = i; ecrire('vroum:choix', String(i)); panel.querySelectorAll('.choix button').forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); }); panel.querySelectorAll('.vr-circuits button').forEach(b => { b.classList.toggle('on', b.dataset.c === choisi); b.setAttribute('aria-pressed', b.dataset.c === choisi); }); const r = panel.querySelector('.record'); if (!r) return; r.textContent = record() ? `Ton record : ${chrono(record())}` : ''; r.hidden = !record(); }
  function begin() { if (!pret) return; audio.unlock(); ranger(); held.clear(); popEl.replaceChildren(); setSt('play'); panel.replaceChildren(); mus.arreter(); }
  async function rejouer() { if (choisi === 'hasard') { panel.replaceChildren(); await voyager('hasard'); if (dead) return; } begin(); } // au hasard : un nouveau circuit à chaque course
  function pause() { if (st !== 'play') return; setSt('pause'); held.clear(); mus.silence(); mus.arreter(); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, AILLEURS, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); panel.replaceChildren(); last = performance.now(); if (G.phase !== 'feu') mus.lancer(G.tour >= TOURS - 1 && G.phase === 'course'); }
  function fin() {
    const t = moi.fini, vieux = record(), neuf = !vieux || t < vieux; if (neuf) ecrire(cle(), String(t)); const o = classement(), n = o.indexOf(moi) + 1; setSt('end'); mus.silence();
    panel.replaceChildren(E('carte', `<h2 class="vr-fin">${rang(n)}${n === 1 ? ' !' : ''}</h2><p class="vr-temps">${chrono(t)}</p><p class="record">${neuf ? 'Nouveau record !' : `Ton record : ${chrono(vieux)}`}</p><ol class="vr-ordre">${o.map(k => `<li${k === moi ? ' class="moi"' : ''} style="--k:${PILOTES[k.k].kart}"><img alt="" src="${faces[k.k].src}"></li>`).join('')}</ol>${boutons('Rejouer', AILLEURS, QUITTER)}`));
  }
  const pop = (t, c = '', d = 1300) => { const e = E('p ' + c, t); popEl.replaceChildren(e); setTimeout(() => e.remove(), d); };
  const classement = () => [...L].sort((a, b) => (a.fini && b.fini) ? a.fini - b.fini : a.fini ? -1 : b.fini ? 1 : b.prog - a.prog);
  function tableau() { tourEl.innerHTML = `Tour <b>${borne(G.tour + 1, 1, TOURS)}</b>/${TOURS}`; }
  let vuObj = '-'; function poche() { const o = moi.roulette ? Object.keys(OBJETS)[Math.floor(T * 14) % 4] : moi.objet || '', id = o + (moi.roulette ? '?' : ''); if (id === vuObj) return; if (moi.roulette) bruit('tic'); vuObj = id; objEl.innerHTML = o ? `<i>${OBJETS[o].dessin}</i>${tactile ? '' : '<kbd>E</kbd>'}` : ''; objEl.classList.toggle('plein', !!moi.objet && !moi.roulette); objEl.classList.toggle('vide', !o); }

  /* ── Ce qui arrive aux karts : sons, étincelles, messages ── */
  function evenement(k, e, v) {
    const m = k === moi, ici = m || proche(k), sourd = ['derive', 'envol', 'glisse', 'touche'].includes(e); if (ici && !sourd && (m || !['etage', 'bond', 'elan', 'accel', 'bulleprise', 'objet', 'sol', 'protege'].includes(e))) bruit(e, v);
    if (!ici) return; const f = (n, o) => { for (let j = 0; j < n; j++) fx.lancer(k.x + rnd(-.8, .8), k.y + .15, k.z + rnd(-.8, .8), typeof o === 'function' ? o(j) : o); };
    if (e === 'sol' && v > 3) { k.vue.vh -= v * .34; f(v > 7 ? 14 : 5, () => ({ c: k.herbe ? P.CIRCUIT.poussiere : '#e9e6f5', s: .5, s2: 1.5, vx: rnd(-3, 3), vz: rnd(-3, 3), vy: rnd(.3, 1.4), a: .6, d: rnd(.35, .7), fr: 2 })); if (m && v > 7) G.secoue = .22; }
    if (e === 'mur' || e === 'choc') { f(6, () => ({ c: '#fff1b8', f: 1, s: .4, s2: .1, vx: rnd(-6, 6), vy: rnd(1, 6), vz: rnd(-6, 6), g: 14, d: .35 })); k.vue.vr += rnd(-1, 1) * 2.4; if (m) G.secoue = Math.min(.3, v * .022); }
    if (e === 'bulleprise') for (let j = 0; j < 16; j++) fx.lancer(v.x, v.y, v.z, { c: ['#ff8fd0', '#8fe3ff', '#fff2a0', '#b9ffd9'][j % 4], f: 1, s: .55, s2: .1, vx: rnd(-5, 5) + k.vx * .5, vy: rnd(-1, 6), vz: rnd(-5, 5) + k.vz * .5, g: 6, d: .55 });
    if (e === 'figure') f(14, j => ({ c: ['#fff2a0', '#ff8fd0', '#8fe3ff'][j % 3], f: 1, s: .5, s2: .1, vx: k.vx * .8 + rnd(-3, 3), vy: rnd(0, 4), vz: k.vz * .8 + rnd(-3, 3), d: .6 }));
    if (m && e === 'toupie') { G.secoue = .3; } if (m && e === 'remis') pop('Hop !'); if (m && e === 'figure') pop('Joli saut !');
  }

  /* ── Une fraction de seconde de course ── */
  const cmd = { gaz: 0, frein: 0, dir: 0, saut: false };
  function commandes() {
    const g = (held.has('R') ? 1 : 0) - (held.has('L') ? 1 : 0); cmd.dir = g || (Math.abs(tact.x) < .1 ? 0 : Math.sign(tact.x) * Math.min(1, (Math.abs(tact.x) - .1) * 1.35)); cmd.frein = held.has('D') || tact.frein ? 1 : 0; cmd.gaz = (tactile || document.documentElement.classList.contains('touch')) && !cmd.frein || held.has('U') ? 1 : 0; cmd.saut = held.has('S');
    if (NIVEAUX[niv].aide && moi.v > 6 && !moi.derive) { const W = P.lire(P.LARG, moi.i), q = P.place(moi.i + P.en(6 + moi.v * .5), borne(moi.d, -W * .4, W * .4)), e = -angle(Math.atan2(q.x - moi.x, q.z - moi.z) - moi.cap); cmd.dir = borne(cmd.dir + borne(e * 1.6, -.75, .75) * (cmd.dir ? .35 : .8), -1, 1); } return cmd; // niveau doux : la route guide un peu le volant
  }
  function update(dt) {
    G.t += dt; const M = NIVEAUX[niv].M;
    if (G.phase === 'feu') {
      const f = Math.floor(G.t + 3); if (f !== G.feu && f >= 0 && f < 3) { G.feu = f; bruit('feu'); D.feux[f].color.set('#ff4a3d'); D.feux[f].emissive.set('#ff2a1f'); pop(String(3 - f), 'gros', 900); }
      for (const k of L) { k.pente = 0; const sf = (P.sol(k.i + 1, k.d) - P.sol(k.i - 1, k.d)) / (2 * P.PAS); k.pente = sf; }
      if (G.t >= 0) { G.phase = 'course'; bruit('partez'); pop('Partez !', 'gros'); D.feux.forEach(m => { m.color.set('#3be07a'); m.emissive.set('#12c455'); }); mus.lancer(); for (const k of L) if (k.ia && Math.random() < .3 * NIVEAUX[niv].malin) elan(k, .7); if (G.elanDepart > -.75 && G.elanDepart < -.02) { elan(moi, 1.1); bruit('elan', 2); pop('Départ canon !'); } }
      return;
    }
    G.gene = obj.flaques; const n = Math.max(1, Math.ceil(dt / (1 / 100))), h = dt / n;
    for (let s = 0; s < n; s++) {
      for (const k of L) { const auto = k !== moi || k.fini || vis.auto; if (auto) { const ia = k.ia ||= { t: 0, malin: .7, repos: 0, attend: 1 }; ia.gene = obj.flaques; if (k !== moi || !vis.auto) { const e = borne((moi.prog - k.prog) / P.en(70), -1, 1); k.talent = k.talent0 * (1 + (moi.fini || k.fini ? -.02 : e * (e > 0 ? .055 : .075))); } }
        const c = auto ? piloter(k, L, h, M) : commandes(); if (auto && k !== moi && G.t < (k.ia.reflexe || 0)) c.gaz = 0; avancer(k, c, h, M); }
      heurts(L); obj.avancer(h, L);
    }
    for (const k of L) { // surprises des adversaires, arrivées
      if (k.ia && k.objet && !k.fini && (k !== moi || vis.auto)) { k.ia.attend -= dt; if (k.ia.attend <= 0) { k.ia.attend = rnd(2, 6); const cible = L.filter(a => a.prog > k.prog).sort((a, b) => a.prog - b.prog)[0]; if (k.objet === 'ballon' && (!cible || cible === moi && !niv)) k.objet = 'confiture'; if (!(k.objet === 'piment' && Math.abs(P.lire(P.K, k.i + 20)) > .025)) obj.utiliser(k, L); } }
      if (!k.fini && k.prog >= TOURS * P.N) k.fini = G.t;
    }
    if (!moi.fini) { const t = borne(Math.floor(moi.prog / P.N), 0, TOURS - 1); if (t > G.tour) { G.tour = t; tableau(); bruit('tour'); if (t === TOURS - 1) { pop('Dernier tour !', 'gros'); mus.lancer(true); } else pop(`Tour ${t + 1}`, 'gros'); } if (moi.envers > 1) pop('Demi-tour !', 'gros', 400); }
    else if (G.phase === 'course') { G.phase = 'fini'; G.fin = G.t; const n = classement().indexOf(moi) + 1; pop(n <= 3 ? 'Bravo !' : 'Arrivée !', 'gros', 2200); audio.badge(); fx.confettis(moi.x, moi.y + 2, moi.z, 120); moi.objet = null; moi.derive = 0; }
    if (G.phase === 'fini' && st === 'play' && G.t - G.fin > 2.6) fin();
    const r = classement().indexOf(moi) + 1; if (r !== G.rang && G.phase === 'course') { G.rang = r; rangEl.innerHTML = rang(r); rangEl.classList.remove('bouge'); void rangEl.offsetWidth; rangEl.classList.add('bouge'); }
  }

  /* ── Les karts à l'écran : suspension, roues, regard, flammes, fumée ── */
  const VA = V(), VB = V(), HA = [{}, {}];
  function habiller(k, o, dt) {
    const v = k.vue, m = k === moi, g = o.g, feu = G.phase === 'feu' && st === 'play', acc = (k.v - v.v0) / Math.max(dt, .001); v.v0 = k.v; const vit = borne(Math.abs(k.v) / 26, 0, 1.3);
    let tour = 0; if (k.toupie > 0) { const u = 1 - k.toupie / 1.15; tour = k.sens * (1 - (1 - u) ** 2) * PI * 4; } if (k.figure) { k.figure = Math.min(2, k.figure + dt / .5); tour += k.sens * (k.figure - 1) * PI * 2; }
    v.dy += (-k.derive * .2 - v.dy) * mou(dt, 8); const a = angle(k.cap - v.ry); v.ry += a * mou(dt, 30); v.rx += (-k.pente - v.rx) * mou(dt, 15); v.rz += (-k.devers - v.rz) * mou(dt, 15); g.position.set(k.x, k.y + .04, k.z); g.rotation.set(v.rx, v.ry + v.dy + tour, v.rz, 'YXZ');
    // caisse sur ressorts : roulis, tangage, tassement
    const ro = borne(-k.wz * k.v * .0042 - k.derive * .05, -.17, .17), ta = borne(-acc * .0035, -.07, .09) - (k.turbo ? .05 : 0), res = (x, w, b, r, am) => { w += ((b - x) * r - w * am) * dt; return [x + w * dt, w]; }; [v.rou, v.vr] = res(v.rou, v.vr, ro, 170, 15); [v.tan, v.vt] = res(v.tan, v.vt, ta, 150, 14); [v.h, v.vh] = res(v.h, v.vh, (k.sol ? 0 : .06), 260, 17); v.h = borne(v.h, -.15, .14); const trem = (feu || Math.abs(k.v) < 1 ? .006 : .003) * Math.sin(T * 62 + k.k) + (k.vib ? .022 : k.herbe ? .03 : k.pont ? .008 : 0) * vit * Math.sin(T * 48 + k.k * 2);
    o.corps.position.y = v.h + trem; o.corps.rotation.set(v.tan, 0, v.rou);
    for (const r of o.roues) { r.tourne.rotation.x += k.v / r.r * dt * (k.toupie ? .3 : 1) + (feu && !r.avant && (!m || held.has('U')) ? dt * 16 : 0); if (r.avant) r.pivot.rotation.y = -k.braq * .5 + k.derive * .35; r.pivot.position.y = r.y0 - (k.sol ? 0 : .09) + (k.herbe || k.vib ? Math.sin(T * 40 + r.x * 3 + r.z) * .025 * vit : 0); }
    // pilote
    const br = k.braq + k.derive * .3, joie = k.fini && Math.sin(T * 7 + k.k) * .5 + .5; o.volant.rotation.z = br * 1.3; o.pil.rotation.z = br * .13 - v.rou * .6; o.pil.position.y = .5 + v.h * .5; o.sculptee?.anime(dt, { humeur: k.toupie ? 'sonne' : joie || k.figure ? 'joie' : feu ? 'effort' : '', vz: vit * 6 }); o.tete.rotation.set(-v.tan * .8 + (k.toupie ? Math.sin(T * 20) * .15 : 0), -br * .38 + (feu ? Math.sin(T * .8 + k.k * 2) * .12 : 0), -br * .1); for (const b of o.bras) { b.rotation.x = b.s * br * .22 - (joie ? 1.5 + joie * .4 : k.figure ? 1.4 : 0); b.rotation.z = joie || k.figure ? b.s * .25 : 0; } for (const q of o.oreilles) q.rotation.set(-vit * .28 + Math.sin(T * 15 + q.s) * .04 * vit - v.vh * .05, 0, q.r0 + v.vr * .04);
    const pres = m || Math.hypot(k.x - cam.position.x, k.z - cam.position.z) < 45; { const e = Math.hypot(k.x - cam.position.x, k.z - cam.position.z); g.visible = m || (e > 2.3 && e < 330); } if (pres) o.ecoule(T + k.k, vit * .9, -k.braq * .5 - k.derive * .4); o.feux.material.emissiveIntensity = (m && cmd.frein) || feu || k.toupie ? 2.2 : .35;
    // flammes
    const fl = k.turbo > 0 && !k.toupie; for (const f of o.flammes) { f.visible = fl; if (fl) f.scale.set(1.75, 1.75, (.7 + .25 * Math.sin(T * 50 + k.k)) * Math.min(1.3, .5 + k.turbo)); } if (fl) { o.mf.uniforms.uT.value = T; o.mf.uniforms.uC.value.set(k.force > 1 ? '#ff3d0f' : '#ff7a14'); }
    if (!pres || dt <= 0) return;
    // roues arrière : fumée, étincelles, herbe, traces
    for (const [n, s] of [[0, 1], [1, -1]]) { VA.set(s * .84, .03, -.86).applyMatrix4(g.matrixWorld); const glisse = k.sol && !k.pont && (k.derive || k.toupie > .2 || (feu && m && held.has('U')) || (Math.abs(k.lat) > 5)), A = k['tr' + n] ||= { x: 0, y: 0, z: 0, on: 0 }; if (glisse && !k.herbe) { if (A.on && Math.hypot(VA.x - A.x, VA.z - A.z) > .22) { if (Math.hypot(VA.x - A.x, VA.z - A.z) < 3) fx.trace(A, VA, .15, .5); A.x = VA.x; A.y = VA.y; A.z = VA.z; } else if (!A.on) { A.x = VA.x; A.y = VA.y; A.z = VA.z; } A.on = 1; } else A.on = 0;
      const p = (t, c) => Math.random() < t * dt && fx.lancer(VA.x, VA.y + .1, VA.z, c);
      if (glisse && !k.herbe) p(38, { c: '#f1eefb', s: .3, s2: 1.05, vx: k.vx * .25 + rnd(-1, 1), vy: rnd(.4, 1.3), vz: k.vz * .25 + rnd(-1, 1), a: .34, d: rnd(.35, .65), fr: 2 });
      if (k.derive && k.etage) for (let j = 0; j < 2; j++) p(70, { c: TONS[k.etage], f: 1, s: rnd(.25, .5), s2: .06, vx: k.vx * .55 + rnd(-3, 3), vy: rnd(1.5, 5), vz: k.vz * .55 + rnd(-3, 3), g: 13, d: rnd(.25, .5) });
      if (k.herbe && Math.abs(k.v) > 3) p(34, { c: P.CIRCUIT.terre[Math.random() * 2 | 0], s: .2, s2: .28, vx: k.vx * .3 + rnd(-2, 2), vy: rnd(2, 5), vz: k.vz * .3 + rnd(-2, 2), g: 13, d: .5 });
      if (fl) p(26, { c: k.force > 1 ? '#ff7a2f' : '#ffd27a', f: 1, s: .7, s2: .15, vx: k.vx * .4, vy: rnd(.5, 1.5), vz: k.vz * .4, d: .35 }); }
    if (Math.abs(k.v) < 8 && Math.random() < dt * 7) { VA.set(.34, .75, -1.7).applyMatrix4(g.matrixWorld); fx.lancer(VA.x, VA.y, VA.z, { c: '#ffffff', s: .1, s2: .4, vx: -Math.sin(k.cap) * 1.2, vy: .7, vz: -Math.cos(k.cap) * 1.2, a: .3, d: .8, fr: 1 }); }
  }

  /* ── Caméra ── */
  function camera(dt) {
    const debout = cam.aspect < 1, q = cam.q ||= { x: 0, y: 0, z: 0, ax: 0, ay: 0, az: 0, f: 60 }, k = moi, vue = st === 'choix' || st === 'end' || (st === 'pause' && G.phase === 'feu') || G.phase === 'fini'; let x, y, z, ax, ay, az, f, force = 1;
    if (vue && !(st === 'pause' && G.phase === 'course')) { // présentation : autour du kart, décalé pour laisser la place à la fiche
      const a = k.cap + (st === 'choix' || st === 'pause' ? -.62 + Math.sin(T * .22) * .34 : .5 + (T - (G.vueT ||= T)) * .22), r = debout ? 6.7 : 4.9, h = debout ? 1.9 : 1.55; x = k.x + Math.sin(a) * r; z = k.z + Math.cos(a) * r; y = k.y + h; const g = st === 'play' ? 0 : debout ? 0 : 1.25; ax = k.x - Math.cos(a) * g; az = k.z + Math.sin(a) * g; ay = k.y + (debout ? st === 'play' ? .8 : -.55 : .85); f = debout ? 52 : 40; force = st === 'choix' ? (cam.net ? 4 : 999) : G.phase === 'fini' ? 3.2 : 4; cam.net = 1; if (st !== 'choix' && G.phase === 'fini') force = 9 * borne((G.t - G.fin) * .8, .15, 1);
    } else {
      G.vueT = 0; const vit = borne(Math.abs(k.v) / 26, 0, 1.4), dv = Math.hypot(k.vx, k.vz) > 3 && k.v > 0 ? angle(Math.atan2(k.vx, k.vz) - k.cap) : 0, but = k.cap + borne(dv, -.6, .6) * .45; G.dir += angle(but - G.dir) * mou(dt, k.toupie ? 1.5 : k.derive ? 4.6 : 6.2); const s = Math.sin(G.dir), c = Math.cos(G.dir), r = (debout ? 6.6 : 5.2) + vit * .7 + (k.turbo ? .7 : 0), h = (debout ? 3.3 : 2.45) + vit * .15; G.y = G.y === undefined || G.phase === 'feu' ? k.y : G.y + (k.y - G.y) * mou(dt, k.sol ? 13 : 7); const pe = borne(k.pente, -.2, .2);
      x = k.x - s * r; z = k.z - c * r; y = G.y + h - pe * r * .8; ax = k.x + s * 5; az = k.z + c * 5; ay = G.y + 1.05 + pe * 4.5; f = (debout ? 74 : 60) + vit * 6 + (k.turbo ? 11 : 0); force = G.phase === 'feu' ? 1.8 + borne(G.t + 3.2, 0, 3) * 5 : 60;
    }
    if (vue && st !== 'choix') { const dx = k.x - (q.kx ?? k.x), dy = k.y - (q.ky ?? k.y), dz = k.z - (q.kz ?? k.z); q.x += dx; q.y += dy; q.z += dz; q.ax += dx; q.ay += dy; q.az += dz; } q.kx = k.x; q.ky = k.y; q.kz = k.z; // la caméra voyage avec le kart
    const e = mou(dt, force); for (const [n, b] of [['x', x], ['y', y], ['z', z], ['ax', ax], ['ay', ay], ['az', az]]) q[n] += (b - q[n]) * (force > 900 ? 1 : e); q.f += (f - q.f) * mou(dt, 5); G.secoue = Math.max(0, G.secoue - dt * .9); const sec = G.secoue * .5;
    cam.position.set(q.x + rnd(-sec, sec), q.y + rnd(-sec, sec), q.z); const p = P.projeter(q.x, q.z, k.i, 30), D0 = Math.min(P.lire(P.GAUCHE, p.i), P.lire(P.DROITE, p.i)); if (Math.abs(p.d) < D0 + 6) cam.position.y = Math.max(cam.position.y, P.sol(p.i, p.d) + .75); cam.up.set(0, 1, 0); cam.lookAt(q.ax, q.ay, q.az); if (!vue) cam.rotateZ(borne(k.wz * k.v * .0009, -.03, .03)); if (Math.abs(cam.fov - q.f) > .01) { cam.fov = q.f; cam.updateProjectionMatrix(); }
  }

  /* ── Petite carte ── */
  let CT; function carte() { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < P.N; i += 4) { a = Math.min(a, P.X[i]); b = Math.max(b, P.X[i]); c = Math.min(c, P.Z[i]); d = Math.max(d, P.Z[i]); } const t = 300, e = (t - 52) / Math.max(b - a, d - c); carteEl.width = t; carteEl.height = t; CT = { x: x => (x - (a + b) / 2) * e + t / 2, z: z => (z - (c + d) / 2) * e + t / 2, t }; fond = document.createElement('canvas'); fond.width = fond.height = t; const g = fond.getContext('2d'); const tr = (w, k) => { g.beginPath(); for (let i = 0; i < P.N; i += 4) g.lineTo(CT.x(P.X[i]), CT.z(P.Z[i])); g.closePath(); g.lineWidth = w; g.strokeStyle = k; g.lineJoin = 'round'; g.stroke(); }; tr(21, '#1c2a78cc'); tr(12, '#fff'); const i = P.DEPART; g.save(); g.translate(CT.x(P.X[i]), CT.z(P.Z[i])); g.fillStyle = '#1c2a78'; g.fillRect(-3, -9, 6, 18); g.restore(); }
  function dessinCarte() { const g = carteEl.getContext('2d'); g.clearRect(0, 0, CT.t, CT.t); g.drawImage(fond, 0, 0); for (const k of [...L].reverse()) { const m = k === moi, x = CT.x(k.x), y = CT.z(k.z), r = m ? 21 : 13; g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = PILOTES[k.k].kart; g.fill(); g.clip(); if (faces[k.k].complete) g.drawImage(faces[k.k], x - r, y - r, r * 2, r * 2); g.restore(); g.beginPath(); g.arc(x, y, r, 0, 7); g.lineWidth = m ? 5 : 3; g.strokeStyle = m ? '#fff' : PILOTES[k.k].kart; g.stroke(); } }

  let nImg = 0; function image(dt) {
    T += dt; L.forEach((k, n) => habiller(k, K[n], dt)); camera(dt); const av = st === 'play' || st === 'pause' ? 13 : 0; D.eclairer(moi.x + Math.sin(G.dir) * av, moi.y, moi.z + Math.cos(G.dir) * av); D.tick(dt, T); D.ciel.position.copy(cam.position); obj.dessiner(dt, T, L); fx.tick(dt, R.domElement.height);
    if (st === 'play') { poche(); if (nImg++ % 2 === 0) dessinCarte(); viteEl.style.opacity = moi.turbo && !moi.toupie ? .75 : 0; if (moi.turbo) viteEl.style.rotate = (nImg % 3) * 7 + 'deg'; if (!vis.muet) mus.moteur(G.phase === 'feu' ? (held.has('U') ? 14 : 2) : moi.v, cmd.gaz, moi.derive && moi.sol, moi.herbe, moi.turbo > 0); } else viteEl.style.opacity = 0;
  }
  function step(dt) { if (st === 'pause') { return; } if (st === 'play' || st === 'end') update(dt); image(dt); }
  let dpr0 = 1; const finesse = creerFinesse(k => { R.setPixelRatio(dpr0 * k); taille(); });
  function loop(t) { raf = requestAnimationFrame(loop); const raw = Math.min(.05, Math.max(0, (t - last) / 1000)); last = t; if (!pret) return; step(raw); if (st !== 'pause') R.render(S, cam);
    finesse.image(t, st !== 'load' && st !== 'pause'); }

  /* ── Clavier ── */
  const MAP = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', ArrowDown: 'D', KeyS: 'D' }, quitter = () => { if (over) return; over = true; mus.arreter(); done({}); };
  const kd = e => {
    if (st === 'choix' && MAP[e.code]) { e.preventDefault(); if (e.repeat) return; const m = MAP[e.code]; audio.select(); if (m === 'L' || m === 'R') { const C = ['hasard', ...IDS]; voyager(C[(C.indexOf(choisi) + (m === 'R' ? 1 : C.length - 1)) % C.length]); } else regler(borne(niv + (m === 'U' ? -1 : 1), 0, 2)); return; }
    if (MAP[e.code]) { e.preventDefault(); if (MAP[e.code] === 'U' && !held.has('U') && G.phase === 'feu') G.elanDepart = G.t; held.add(MAP[e.code]); return; } if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; }
    if (e.code === 'Space') { e.preventDefault(); if (st === 'choix') begin(); else if (st === 'end') { if (pret) rejouer(); } else if (st === 'pause') { audio.unlock(); reprendre(); } else if (st === 'play') { held.add('S'); if (tactile && G.phase === 'feu') G.elanDepart = G.t; } }
    else if (e.code === 'Enter' && st === 'choix') begin(); else if (e.code === 'Enter' && st === 'end') { if (pret) rejouer(); } else if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') { if (st === 'play' && G.phase === 'course' && !moi.roulette) obj.utiliser(moi, L); }
    else if (e.code === 'KeyR' && st === 'pause') begin(); else if (e.code === 'KeyC' && (st === 'pause' || st === 'end')) { mus.arreter(); mus.silence(); held.clear(); popEl.replaceChildren(); ranger(); cam.net = 0; intro(); } else if (e.code === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (e.code === 'Escape') { if (st === 'play') pause(); else if (st !== 'load') quitter(); }
  }, ku = e => { if (MAP[e.code]) held.delete(MAP[e.code]); if (e.code === 'Space') held.delete('S'); }; addEventListener('keydown', kd); addEventListener('keyup', ku);
  return {
    bilan: () => ({ score: moi?.fini || undefined, gagne: !!moi?.fini && classement()[0] === moi, choix: `${CIRCUITS[lieu].nom}, ${NIVEAUX[niv].nom}` }), etat: () => st, pause, reprendre, sonNeuf() { mus.neuf(); if (st === 'play' && G.phase !== 'feu') mus.lancer(mus.vite); },
    destroy() { dead = true; cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', taille); mus.arreter(); mus.couper(); R?.dispose(); R?.domElement.remove(); },
    dbg: { lieux: IDS, async releve(id) { // pour la version Rust (outils/scene-test/vivant/relever.mjs) : sans nom, les karts et les surprises ; sinon, un circuit
        const partages = { uT: U.uT, uAstre: U.uAstre }, ranger = () => { for (const o of [...K.map(o => o.g), ...Object.values(obj.noeuds).flat(), ...Object.values(fx.noeuds)]) o.removeFromParent(); };
        if (id) { await voyager(id); await new Promise(r => setTimeout(r, 300)); cancelAnimationFrame(raf); ranger(); return { scenes: { lieu: S }, cameras: { cam }, noms: { ...D.noms, ciel: D.ciel, feux: D.feux, U: partages }, plus: { ...D.plus, astre: U.uAstre.value.toArray() } }; }
        const C = new THREE.Scene(), q = tactile ? .72 : 1, fins = PILOTES.map(p => creerKart(p, q)), autres = PILOTES.map(p => creerKart(p, .55 * q)), m = obj.modeles(); C.environment = S.environment; C.environmentIntensity = S.environmentIntensity; C.fog = S.fog; ranger(); C.add(...[...fins, ...autres].map(o => o.g), ...Object.values(obj.noeuds).flat(), ...Object.values(fx.noeuds), m.ballon, m.flaque); m.ballon.visible = m.flaque.visible = false;
        return { scenes: { lieu: C }, cameras: { cam }, noms: { fins: fins.map(o => o.noms), autres: autres.map(o => o.noms), ...obj.noeuds, ...fx.noeuds, ...m, U: partages }, brutes: [...[...fins, ...autres].flatMap(o => o.pans), fx.noeuds.grains, fx.noeuds.traces].map(o => o.geometry) }; },
      portraits: () => faces.map(f => f.src), vis, held, tact, begin, regler, voyager, get pret() { return pret; }, P, REG, THREE, get G() { return G; }, get st() { return st; }, get L() { return L; }, get K() { return K; }, get moi() { return moi; }, get obj() { return obj; }, get fx() { return fx; }, get sc() { return { S, cam, R, D }; }, image, poche(b) { objEl.remove(); objEl = b.firstChild; objEl.classList.add('vr-objet'); vuObj = '-'; }, stop() { cancelAnimationFrame(raf); }, go() { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
      // avance de s secondes ; bot(moi, held, G) peut appuyer sur les touches, vis.auto = true laisse le pilote automatique conduire
      sim(s, bot) { cancelAnimationFrame(raf); const cx = audio.ctx; audio.ctx = null; vis.muet = true; for (let i = 0; i < s * 60 && (st === 'play' || st === 'end'); i++) { bot?.(moi, held, G); step(1 / 60); } audio.ctx = cx; vis.muet = false; R.render(S, cam); return { st, t: +G.t.toFixed(1), rang: G.rang, tour: G.tour, prog: +(moi.prog / P.N).toFixed(2), v: +moi.v.toFixed(1), d: +moi.d.toFixed(1), objet: moi.objet, fini: moi.fini }; } },
  };
}
