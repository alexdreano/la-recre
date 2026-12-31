// « Ding » : un flipper dont le plateau est une fête foraine. On allume les quatre attractions, puis la grande roue offre trois billes.
import { brancherBruit } from '../../commun/rendu/bruit.js';
import { audio } from './son.js';
import { E, bouton } from './cadre.js';
import { THREE, PI, TON, ARC, V, C, U, rnd, borne, mou, UA, GR, lueur, toile, greffe, LISERE } from './formes.js';
import { monter, ciel, reflets } from './decor.js';
import { creerImage } from './image.js';
import { creerAttractions } from './attractions.js';
import { creerEffets, creerTrainee } from './effets.js';
import { creerPhysique, robot } from './physique.js';
import { RB, LETTRES, ROUE, BUMPERS, TRAMPO, ENTREES } from './plateau.js';
import { musique, bruit } from './musique.js';
import { creerFinesse } from '../../commun/rendu/finesse.js';

/* ── Réglages faciles à retoucher ── */
const BILLES = 3, PROTEGE = 13, TOURS = n => 10 + n * 5; // billes par partie, secondes de protection au départ, chocs pour lancer le manège
const PTS = { bumper: 100, fronde: 50, cible: 250, stand: 1500, rampe: 2000, roue: 3000, lettre: 500, ding: 5000, adresse: 2500, attraction: 5000, jackpot: 10000 };
const nf = v => Math.round(v).toLocaleString('fr-FR'), BUTS = ['manege', 'canards', 'boites', 'rampe'];
const DESSIN = {
  manege: ['#ff86c8', '<path d="M11.300 1.500v3C9.500 7 5.500 8.600 2 9.500c0 1.700 1 2.900 2.500 2.900S7 11.600 7 11.600s.9 1.300 2.500 1.300 2.500-1.300 2.500-1.300.9 1.300 2.500 1.300 2.500-1.300 2.500-1.300 1 .8 2.500.8 2.500-1.200 2.500-2.900c-3.500-.9-7.200-2.300-9.200-4.700l3.600-1.500z"/><path d="M11.200 13.500h1.600v4.700h-1.600zM5 13.800h1.400v4.400H5zM17.600 13.800H19v4.400h-1.400zM2.500 18.600h19c-.6 1.900-2 2.900-4 2.900h-11c-2 0-3.400-1-4-2.900z"/>'],
  canards: ['#ffd257', '<path d="M14.500 4a4 4 0 0 0-4 4c0 1 .4 1.900 1 2.700C8 11 5.500 9.800 3 9c0 6 3 10.500 9 10.500 5 0 8-2.700 8-6 0-1.800-1-3-2-4 .3-.4.5-1 .5-1.500l3-.7-3-1.500A4 4 0 0 0 14.500 4z"/>'],
  boites: ['#4db4ff', '<path d="M8.500 3h7v8h-7zM4 12.500h7v8H4zM13 12.500h7v8h-7z"/>'],
  rampe: ['#3fe0bd', '<path fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" d="M2.500 19.500c6 0 13-3 13-10a4.500 4.500 0 1 0-9 0c0 7 9 10 15 10"/>'],
  roue: ['#ff9540', '<path fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" d="M12 3.500a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 3.500v14M5 10.500h14M12 10.500 7.500 21.500M12 10.500l4.500 11"/><circle cx="12" cy="3.500" r="2"/><circle cx="12" cy="17.500" r="2"/><circle cx="5" cy="10.500" r="2"/><circle cx="19" cy="10.500" r="2"/>'],
};

export function start(root, { best = 0, garder, tactile, done }) {
  const ui = E('jeu ding', `<div class="dg-tete"><div class="dg-score"><b>0</b><span></span></div><div class="dg-but">${Object.entries(DESSIN).map(([k, [c, d]]) => `<i data-k="${k}" class="${k === 'roue' ? 'but' : ''}" style="--c:${c}"><svg viewBox="0 0 24 24" style="color:currentColor">${d}</svg></i>`).join('')}</div><div class="dg-billes"></div></div><div class="dg-pts"></div><div class="dg-pop"></div><div class="dg-aide">${tactile ? 'Appuie, puis relâche !' : '<kbd>Espace</kbd>Appuie, puis relâche !'}</div><div class="panneau"></div><div class="charge">Un instant…</div>`);
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), popEl = $('.dg-pop'), ptsEl = $('.dg-pts'), scoreEl = $('.dg-score b'), recEl = $('.dg-score span'), billesEl = $('.dg-billes'), aideEl = $('.dg-aide'), butEl = Object.fromEntries([...$('.dg-but').children].map(e => [e.dataset.k, e]));
  let st = 'load', raf = 0, last = 0, dead = false, over = false, T = 0, record = best, R, S, cam, img, voute, hemi, sol, contre, foyer, N = 0, D, A, fx, P, G = {}, vues = [], rigole = [], muetFx = false; const vis = {}, mus = musique(), setSt = s => { st = s; ui.dataset.st = s; }, joue = () => st === 'play';
  const son = (k, ...a) => { if (joue() && !muetFx) bruit[k](...a); };

  const souffle = () => new Promise(r => { let ok = 0; const f = () => ok++ || r(); requestAnimationFrame(() => setTimeout(f)); setTimeout(f, 80); });
  (async () => {
    await Promise.race([document.fonts?.load('900 100px Grandstander', 'DING×') ?? 0, new Promise(r => setTimeout(r, 1500))]).catch(() => { });
    R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); brancherBruit(R); R.setPixelRatio(Math.min(devicePixelRatio, 1.5)); dpr0 = R.getPixelRatio(); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.02; img = creerImage(R, tactile); root.prepend(R.domElement);
    S = new THREE.Scene(); S.fog = new THREE.Fog('#fff', 70, 260); cam = new THREE.PerspectiveCamera(30, 1, 1, 700); voute = ciel(S); hemi = new THREE.HemisphereLight(); sol = new THREE.DirectionalLight(); contre = new THREE.DirectionalLight(); foyer = new THREE.PointLight('#ffb066', 0, 16, 1.5); foyer.position.copy(V(0, 11.5, 3.2)); heure(0); S.environment = reflets(R, voute); await souffle();
    sol.position.set(-15, 19, -4); sol.target.position.set(.5, 0, -10); contre.position.set(9, 8, 16); sol.castShadow = true; const c = sol.shadow.camera; c.left = -15; c.right = 15; c.top = 14; c.bottom = -14; c.far = 60; sol.shadow.mapSize.setScalar(tactile ? 1024 : 2048); sol.shadow.bias = -.0006; sol.shadow.normalBias = .03; sol.shadow.radius = 4; S.add(hemi, sol, sol.target, contre, foyer);
    D = monter(S, tactile); await souffle(); A = creerAttractions(S); fx = creerEffets(S, tactile); if (dead) return;
    const peau = toile(512, 256, (g, w, h) => { const b = (c, a, z) => { g.fillStyle = c; g.fillRect(0, h * a, w, h * (z - a)); }; b('#1d4fe0', 0, 1); b('#fffaf0', .41, .59); b('#ffc94a', .37, .41); b('#ffc94a', .59, .63); b('#fffaf0', 0, .13); b('#fffaf0', .87, 1); }), chrome = greffe(new THREE.MeshPhysicalMaterial({ map: peau, roughness: .22, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: .9, emissive: '#fff', emissiveMap: peau, emissiveIntensity: .1 }), { sortie: LISERE }), geo = new THREE.SphereGeometry(RB, 36, 26); vues = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(geo, chrome); m.castShadow = true; m.visible = false; S.add(m); const o = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: lueur(), color: '#04170f', transparent: true, depthWrite: false })); o.renderOrder = 2; S.add(o); return { m, sol: o, t: creerTrainee(S), o: new THREE.Vector3() }; });
    rigole = Array.from({ length: BILLES }, (_, i) => { const m = new THREE.Mesh(geo, chrome); m.position.copy(V(-.62 + i * .62, -.45, 1.02)); m.rotation.set(.5, i, 1); m.castShadow = true; S.add(m); return m; });
    flaques(); taille(); addEventListener('resize', taille); demo(); intro(); R.compile(S, cam); image(.016); tracer(); $('.charge').remove(); last = performance.now(); raf = requestAnimationFrame(loop);
  })().catch(e => { console.error(e); const c = $('.charge'); if (c) c.textContent = "Impossible d'afficher la 3D sur cet appareil."; });

  // du plein jour (0) au soir de fête (1)
  const JOUR = ['#2f7fe0', '#ffd6a8', '#2a8a9c', '#8cc8f5', '#ffd29a', '#6a7fcf', '#cfe2ff', '#c7b27a', 3.7, 1.0, .65], SOIR = ['#1b1f78', '#f58a7a', '#2b4a86', '#6a4fb8', '#ffa27a', '#43398f', '#8f8cf0', '#7a5aa8', 1.0, .8, .42], ME = JOUR.map((v, i) => typeof v === 'string' ? [C(v), C(SOIR[i])] : [v, SOIR[i]]);
  function heure(n) { N = n; const c = (i, o) => o.copy(ME[i][0]).lerp(ME[i][1], n), v = i => ME[i][0] + (ME[i][1] - ME[i][0]) * n; [U.uHaut, U.uBas, U.uProf, U.uClair, U.uSol].forEach((u, i) => c(i, u.value)); c(5, voute.uMont.value); U.uNuit.value = n; c(1, S.fog.color); c(4, sol.color); c(6, hemi.color); c(7, hemi.groundColor); c(6, contre.color); sol.intensity = v(8); hemi.intensity = v(9); contre.intensity = v(8) * .22; S.environmentIntensity = v(10); foyer.intensity = n * 16; }
  const tracer = () => img.rendre(S, cam, cam.position.distanceTo(vu.c), { net: 12, flou: 2.8, bas: joue() || st === 'pause' ? .62 : .3, eclat: .55 + N * .35, sat: 1.1, ombre: '#2a3d6e' });

  // halos de couleur posés sur le plateau, au pied de chaque attraction
  let halos = []; function flaques() { halos = [[BUMPERS[0], 4.2, TON.rose, GR.manege], [BUMPERS[1], 3.2, TON.ciel, GR.gauche], [BUMPERS[2], 3.2, TON.orange, GR.droite], [{ x: -4.2, y: 8.3 }, 3.2, TON.or, GR.canards], [{ x: 4.2, y: 8.3 }, 3.2, TON.rose, GR.boites], [ENTREES.rampe, 3.4, TON.menthe, GR.rampe], [ENTREES.roue, 3.4, TON.orange, GR.roue]].map(([p, t, c, g]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(t, t).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: lueur(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.copy(V(p.x, p.y, .03)); m.renderOrder = 2; S.add(m); return { m, g }; }); }

  /* ── Déroulement ── */
  function table() { P = creerPhysique(evenement); }
  const neuf = () => ({ score: 0, affiche: 0, mult: 1, restent: BILLES, niveau: 0, faits: 0, compte: { manege: 0, canards: 0, boites: 0, rampe: 0 }, lettres: [0, 0, 0, 0], pret: false, fete: false, protege: 0, charge: 0, tire: false, file: 0, tFile: 0, attente: 0, vise: 0, pause: 0, chocs: 0, eclat: new Float32Array(12), clin: 0, secoue: 0, fusees: 0, tFus: 0, t: 0, neuve: true, releve: {}, manege: 0, records: false });
  function demo() { table(); G = neuf(); G.demo = true; G.file = 1; } // derrière la fiche, une bille joue toute seule
  function nouvelle() { P.bille(); P.trampo = [true, true]; G.neuve = true; G.vise = Math.random() * 4 | 0; G.attente = 0; G.charge = 0; G.tire = false; dessine(); }
  function dessine() {
    recEl.textContent = record ? 'Record ' + nf(record) : ''; billesEl.innerHTML = Array.from({ length: BILLES }, (_, i) => `<i${i < G.restent ? '' : ' class="non"'}></i>`).join(''); rigole.forEach((m, i) => { m.visible = i < G.restent - (joue() || st === 'pause' ? 1 : 0); });
    for (const k of BUTS) { const max = k === 'manege' ? TOURS(G.niveau) : k === 'rampe' ? 1 : 3, v = Math.min(1, G.compte[k] / max); butEl[k].style.setProperty('--k', v); butEl[k].classList.toggle('ok', v >= 1); } butEl.roue.style.setProperty('--k', G.pret || G.fete ? 1 : G.faits / 4); butEl.roue.classList.toggle('pret', G.pret); butEl.roue.classList.toggle('ok', G.pret || G.fete);
  }
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Ding</h2><p>Allume les quatre attractions, puis vise la grande roue !</p><dl class="cmd">${tactile ? '<dt>Côté gauche, côté droit</dt><dd>les batteurs</dd><dt>Appuie, puis relâche</dt><dd>lancer la bille</dd>' : '<dt><kbd>←</kbd><kbd>→</kbd></dt><dd>les batteurs</dd><dt><kbd>Espace</kbd></dt><dd>lancer la bille</dd>'}</dl>${record ? `<p class="record">Ton record : ${nf(record)}</p>` : ''}${boutons('Jouer')}`)); }
  function begin() { audio.unlock(); table(); G = neuf(); ptsEl.replaceChildren(); popEl.replaceChildren(); scoreEl.textContent = '0'; setSt('play'); panel.replaceChildren(); nouvelle(); mus.regle(0, false); mus.neuve(); mus.start(); }
  const lache = () => { for (const f of P.bat) f.on = false; G.tire = false; G.charge = 0; };
  function pause() { if (st !== 'play') return; lache(); setSt('pause'); mus.stop(); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); panel.replaceChildren(); mus.start(); last = performance.now(); }
  function fin() { const rec = G.score > record; record = Math.max(record, G.score); garder(Math.round(record)); lache(); mus.stop(); setSt('end'); panel.replaceChildren(E('carte', `<h2>${nf(G.score)}</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${nf(record)}`}</p>${boutons('Rejouer', QUITTER)}`)); if (!muetFx) bruit[rec ? 'record' : 'fin'](); const n = rec ? 9 : 3; demo(); G.fusees = n; }
  const pop = (t, c) => { if (!joue()) return; const e = E('p', t); if (c) e.style.color = c; popEl.replaceChildren(e); setTimeout(() => e.remove(), 1500); };
  const W = new THREE.Vector3(); function points(n, o, gros, coul) { // le score monte, et le nombre s'envole de l'endroit touché
    if (!joue()) return; n *= G.mult; G.score += n; if (muetFx || ptsEl.childElementCount > 12) return; W.copy(o).project(cam); const e = document.createElement('b'); e.textContent = nf(n); if (gros) e.className = 'gros'; if (coul) e.style.color = coul; e.style.transform = `translate(${(W.x + 1) / 2 * ui.clientWidth}px,${(1 - W.y) / 2 * ui.clientHeight}px)`; ptsEl.append(e); setTimeout(() => e.remove(), gros ? 1300 : 800); }
  const eclaire = (g, v = 1.6) => { G.eclat[g] = v; }, tape = k => { const e = butEl[k]; e.classList.add('tape'); setTimeout(() => e.classList.remove('tape'), 130); };

  /* ── Missions : quatre attractions à allumer, puis la grande roue ── */
  function avance(k, o, n = 1) { if (G.fete || G.pret || G.demo) return; const max = k === 'manege' ? TOURS(G.niveau) : k === 'rampe' ? 1 : 3; if (G.compte[k] >= max) return; G.compte[k] += n; tape(k);
    if (G.compte[k] >= max) { G.faits++; points(PTS.attraction, o, true, DESSIN[k][0]); son('fini'); G.clin = 1; fx.etincelles(o, 40, 7, DESSIN[k][0]); G.fusees += 1; if (G.faits === 4) { G.pret = true; son('pret'); pop('La grande roue !', TON.orange); } mus.regle(G.faits, false); } dessine(); }
  function fete(b) { G.pret = false; G.fete = true; G.fusees += 7; G.protege = 14; pop('Trois billes !', TON.rose); son('fete'); mus.regle(4, true); for (const k of [1, 2]) { const q = P.bille(ROUE.x, ROUE.y); Object.assign(q, { mode: 'tenu', roue: { t: .5, n: (b.roue.n + k) % ROUE.nb, a: A.roue.a }, couloir: false }); } dessine(); }
  function finFete() { G.fete = false; G.niveau++; G.faits = 0; G.compte = { manege: 0, canards: 0, boites: 0, rampe: 0 }; mus.regle(0, false); dessine(); }

  const ou = b => V(b.x, b.y, b.h);
  function evenement(e, o) {
    const b = o.b; switch (e) {
      case 'bumper': { A.taper(o.i, o.a); eclaire([GR.manege, GR.gauche, GR.droite][o.i], 2); fx.etincelles(ou(b), 9, 4.5, [TON.rose, TON.ciel, TON.orange][o.i]); son('bumper', o.i); points(PTS.bumper, V(BUMPERS[o.i].x, BUMPERS[o.i].y, 1)); G.secoue = Math.min(1, G.secoue + .3); avance('manege', V(BUMPERS[0].x, BUMPERS[0].y, 1.5)); break; }
      case 'fronde': A.frondes[o.cote < 0 ? 0 : 1].v = 1; fx.etincelles(ou(b), 5, 3, TON.creme); son('fronde'); points(PTS.fronde, ou(b)); break;
      case 'cible': { const c = o.c, k = c.stand, l = P.cibles.filter(q => q.stand === k), p = V(c.x, c.y, .6), g = k === 'canards' ? GR.canards : GR.boites; A.tomber(P.cibles.indexOf(c)); eclaire(g, 1.8); fx.etincelles(p, 12, 4, k === 'canards' ? '#9fe8ff' : TON.creme); son(k, c.i); points(PTS.cible, p); if (l.every(q => q.bas)) { G.releve[k] = 1.3; points(PTS.stand, V(c.x * .85, 8.25, 1), true); if (G.compte[k] >= 3 || G.fete || G.pret) son('fini'); } if (l.filter(q => q.bas).length > G.compte[k]) avance(k, V(c.x * .9, 8.25, .8)); break; }
      case 'lettre': { const n = o.i, p = V(LETTRES[n].x, LETTRES[n].y, .3); if (!joue()) break; if (G.neuve && n === G.vise) { points(PTS.adresse, p, true, TON.menthe); son('gros'); fx.etincelles(p, 24, 5); } G.neuve = false; if (!G.lettres[n]) { G.lettres[n] = 1; points(PTS.lettre, p); son('lettre', n); if (G.lettres.every(Boolean)) { G.dingT = 1.2; points(PTS.ding, V(0, 14.6, .5), true, TON.rose); if (G.mult < 5) { G.mult++; pop('×' + G.mult, ARC[G.mult]); } else pop('Ding !', TON.or); son('gros'); eclaire(GR.lettres, 2.5); fx.etincelles(V(0, 15.3, .4), 40, 7); } } else son('borne'); break; }
      case 'rampe': eclaire(GR.rampe, 3); son('rampe'); G.fete ? (points(PTS.jackpot, ou(b), true, TON.menthe), son('gros'), G.fusees += 2) : points(PTS.rampe, ou(b), true); avance('rampe', ou(b)); break;
      case 'roue': b.roue = { t: 0, n: null }; eclaire(GR.roue, 3); son('roue'); G.fete ? (points(PTS.jackpot, ou(b), true, TON.orange), son('gros'), G.fusees += 2) : points(PTS.roue, ou(b), true); break;
      case 'trampo': A.trampo[o.i].v = 14; son('trampo'); fx.etincelles(V(TRAMPO[o.i].x, TRAMPO[o.i].y, .3), 18, 5, TON.menthe); break;
      case 'lance': son('lance', o.force); break;
      case 'batteur': if (o.f.w > 0) son('frappe', o.v); break;
      case 'mur': son('mur', o.v); break; case 'borne': son('borne'); break; case 'billes': son('billes'); break;
      case 'perdue': if (G.demo) { G.file++; break; } if (G.protege > 0) { G.file++; son('sauve'); pop('Encore !', TON.menthe); break; } if (P.billes.length + G.file > 1) break; if (G.fete) finFete(); if (P.billes.length + G.file) break; son('perdue'); G.restent--; G.pause = 1.1; dessine(); break;
      case 'coincee': case 'sortie': G[e] = (G[e] || 0) + 1; if (e === 'sortie') console.warn('Ding : bille replacée', b); G.file += 0; break;
      case 'relance': b.auto = true; break;
    }
  }

  function regles(dt) {
    G.t += dt; for (const k in G.releve) if ((G.releve[k] -= dt) <= 0) { delete G.releve[k]; for (const c of P.cibles) if (c.stand === k) c.leve = true; }
    if (G.dingT && (G.dingT -= dt) <= 0) { G.dingT = 0; G.lettres = [0, 0, 0, 0]; }
    if (G.pause > 0 && (G.pause -= dt) <= 0) { if (G.restent <= 0) return fin(); nouvelle(); }
    // la protection commence quand la bille arrive sur le plateau
    const w = P.attend(); if (!w && !P.billes.some(b => b.couloir)) G.protege = Math.max(0, G.protege - dt);
    if (G.file > 0 && (G.tFile -= dt) <= 0 && !P.billes.some(b => b.couloir)) { G.file--; G.tFile = .5; const b = P.bille(); b.auto = true; }
    if (w?.auto) { w.auto = false; P.lancer(w, rnd(.3, 1)); } else if (w && !G.demo) { G.attente += dt; if (G.tire) { const c0 = G.charge; G.charge = Math.min(1, G.charge + dt / .85); if ((c0 * 8 | 0) !== (G.charge * 8 | 0)) son('tend', G.charge); } }
    if (!w) { G.charge = Math.max(0, G.charge - dt * 14); G.attente = 0; }
    // voyage en grande roue
    let actif = false; for (const b of P.billes) if (b.mode === 'tenu' && b.roue) { const r = b.roue; r.t += dt; actif = true; if (r.t < .4) { b.h = RB - r.t * 1.8; b.y += dt * 1.2; } else { if (r.n === null) { r.n = A.basse(); r.a = A.roue.a; if (G.pret) { fete(b); break; } } A.nacelle(r.n, W); b.x = W.x; b.y = -W.z; b.h = W.y; const s = Math.sin(A.roue.a + r.n / ROUE.nb * 2 * PI); if (A.roue.a - r.a > 5 && s < -.93) { b.roue = null; b.couloir = false; P.vol(b, LETTRES[Math.random() * 4 | 0].x + rnd(-.2, .2), 16.5, .75, 1.1, rnd(-1, 1), -3); fx.etincelles(W, 12, 4); } } }
    A.roue.w += ((actif ? 2.5 : G.pret ? .9 : .25) - A.roue.w) * mou(dt, actif ? 5 : 1.5);
  }
  function tirer() { const b = P.attend(); if (!b || !G.tire) return; G.tire = false; P.lancer(b, G.charge); G.protege = PROTEGE; }

  function lumieres(dt) {
    const g = UA.uG.value, on = k => G.compte[k] >= (k === 'manege' ? TOURS(G.niveau) : k === 'rampe' ? 1 : 3), tout = !!(G.fete || G.demo), b = v => T * v % 1 < .5; G.clin = Math.max(0, G.clin - dt);
    const but = [tout ? 1 : .55 + G.clin, tout || on('manege') ? 1.15 : .15 + .5 * G.compte.manege / TOURS(G.niveau), tout || on('canards') ? 1.15 : .15, tout || on('boites') ? 1.15 : .15, tout || on('rampe') ? 1.15 : .15, tout ? 1.2 : G.pret ? (b(4) ? 1.7 : .5) : .12 + G.faits * .13, tout || on('manege') ? 1.1 : .3, tout || on('manege') ? 1.1 : .3, .75 + G.faits * .1, tout ? 1 : .5];
    for (let i = 0; i < 10; i++) { G.eclat[i] *= Math.exp(-dt * 4.5); g[i] += (but[i] + G.eclat[i] - g[i]) * mou(dt, 18); } G.manege += ((tout || on('manege') ? 1 : 0) - G.manege) * mou(dt, 2); UA.uT.value += dt; U.uT.value += dt; { const b = G.fete ? 1 : 0, n = N + borne(b - N, -dt * .5, dt * .6); if (n !== N) heure(n); } UA.uFete.value = G.fete ? 1 : 0;
    for (const h of halos) h.m.material.opacity = Math.min(.8, g[h.g] * (.04 + .34 * N));
    const l = D.voyants.l; LETTRES.forEach((_, i) => { l['L' + i].but = G.dingT ? +b(7) : G.lettres[i] ? 1 : G.neuve && !G.demo && i === G.vise ? +b(3) : tout ? +(((T * 4 | 0) + i) % 4 === 0) : 0; }); l.rampe.but = G.fete || !G.demo && !on('rampe') && !G.pret ? +b(2.4) : +tout; l.roue.but = G.fete ? +b(5) : G.pret ? +b(6) : +tout; for (const c of P.cibles) l[c.stand + c.i].but = c.bas ? 1 : 0; for (const n of [2, 3, 4, 5]) l['x' + n].but = G.mult >= n || G.demo && (T * 3 | 0) % 4 === n - 2 ? 1 : 0; l.coeur.but = G.demo ? 0 : P.attend() ? 1 : G.protege > 3 ? 1 : G.protege > 0 ? +b(5) : 0; D.voyants.tick(dt);
    if (G.fusees > 0 && (G.tFus -= dt) <= 0) { G.fusees--; G.tFus = rnd(.22, .5); { const s = Math.random() < .5 ? -1 : 1; if (!joue()) fx.fusee(rnd(-9, 6), rnd(6, 9), -rnd(22, 27)); else if (cam.aspect < 1) fx.fusee(rnd(-4.5, 5), rnd(1, 4), -rnd(22, 25)); else fx.fusee(.5 + s * rnd(9.5, 13), rnd(1, 4), -rnd(6, 19)); } if (!muetFx && (joue() || st === 'end')) bruit.fusee(); }
  }

  /* ── Images ── */
  function billes(dt) { vues.forEach((v, i) => { const b = P.billes[i]; v.m.visible = !!b && !(b.mode === 'tenu' && b.roue?.t < .4 && b.roue.t > .2); v.t.m.visible = v.m.visible; if (!b) { v.t.vide(); v.b = null; return; } if (v.b !== b) { v.t.vide(); v.b = b; } if (b.mode === 'rail') A.surRail(b, v.m.position); else v.m.position.copy(V(b.x, b.y, b.h)); const s = b.mode === 'rail' ? b.vs : b.mode === 'vol' ? 14 : b.mode === 'tenu' ? 0 : Math.hypot(b.vx, b.vy); v.t.tick(dt, v.m.position, borne((s - 5) / 20), G.fete ? ARC[(T * 8 | 0) % 6] : '#c8a878'); tourner(v, dt); });
    for (const v of vues) { const p = v.m.position, h = p.y - RB; v.sol.visible = v.m.visible && h < 1.2 && v.b?.mode !== 'rail'; v.sol.position.set(p.x + h * .3, .035, p.z + h * .1); v.sol.material.opacity = .85 * borne(1 - h / 1.2); } }

  // la bille roule vraiment : elle tourne autour de l'axe couché en travers de sa route
  const axe = new THREE.Vector3(), rot = new THREE.Quaternion(); function tourner(v) { const p = v.m.position, d = p.distanceTo(v.o); if (d > 1e-4 && d < 2) { axe.set(p.z - v.o.z, 0, v.o.x - p.x); if (axe.lengthSq() > 1e-9) v.m.quaternion.premultiply(rot.setFromAxisAngle(axe.normalize(), d / RB)); } v.o.copy(p); }

  // la caméra se place toute seule pour que tout le plateau tienne dans l'écran, debout comme couché
  const COINS = [[-5.45, -1, .6], [6.35, -1, .6], [-5.45, 12.4, .6], [6.35, 12.4, .6], [-4, 18.9, 3.6], [ROUE.x - 2.4, 20.8, 5.2], [ROUE.x + 2.5, 20.8, 5.2], [ROUE.x, 20.4, 6]].map(p => V(...p)), BAS = [[-5.45, -.5, .6], [6.35, -.5, .6], [-5.45, 12.4, .6], [6.35, 12.4, .6], [ROUE.x, 20, 4.4]].map(p => V(...p)), vJeu = {}, vPose = {}, vu = { p: new THREE.Vector3(), c: new THREE.Vector3(), x: 0, y: 0, n: 0 };
  function viser(o, x, y) { cam.position.copy(o.p); cam.lookAt(o.c); cam.updateMatrixWorld(); cam.projectionMatrix.elements[8] = -x; cam.projectionMatrix.elements[9] = -y; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
  function cadrer(o, inclin, [x0, x1, y0, y1], cote = 0, coins = COINS) { // rectangle disponible, de -1 à 1
    cam.fov = 26; cam.updateProjectionMatrix(); o.c = V(.45, 9.2, .5); const dir = new THREE.Vector3(Math.sin(cote) * Math.cos(inclin), Math.sin(inclin), Math.cos(cote) * Math.cos(inclin)); let a = 12, b = 160, B; const essai = d => { o.p = o.c.clone().addScaledVector(dir, d); viser(o, 0, 0); B = [9, -9, 9, -9]; for (const c of coins) { W.copy(c).project(cam); B[0] = Math.min(B[0], W.x); B[1] = Math.max(B[1], W.x); B[2] = Math.min(B[2], W.y); B[3] = Math.max(B[3], W.y); } return B[1] - B[0] <= x1 - x0 && B[3] - B[2] <= y1 - y0; };
    for (let i = 0; i < 26; i++) { const m = (a + b) / 2; essai(m) ? b = m : a = m; } essai(b); o.x = (x0 + x1) / 2 - (B[0] + B[1]) / 2; o.y = (y0 + y1) / 2 - (B[2] + B[3]) / 2; }
  function taille() { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight, r = w / h; R.setSize(w, h, false); const db = R.getDrawingBufferSize(new THREE.Vector2()); img.taille(db.x, db.y); cam.aspect = r; if (r < 1) { cadrer(vJeu, borne(1.04 - (r - .46) * .7, .84, 1.04), [-.97, .97, -.98, 1 - 2 * 128 / h]); cadrer(vPose, .3, [-1.1, 1.1, -.22, .7], .2); } else { h < 480 ? cadrer(vJeu, .78, [-.98, .98, -.99, .97], 0, BAS) : cadrer(vJeu, .84, [-.98, .98, -.97, .95]); cadrer(vPose, .27, [r > 1.5 ? -.3 : -.2, 1.03, -.98, .66], .24); } vu.n = 0; UA.uEch.value = R.domElement.height / (2 * Math.tan(cam.fov * PI / 360)); }
  function camera(dt) { const o = joue() || st === 'pause' ? vJeu : vPose, k = vu.n++ ? mou(dt, 3.6) : 1; vu.p.lerp(o.p, k); vu.c.lerp(o.c, k); vu.x += (o.x - vu.x) * k; vu.y += (o.y - vu.y) * k; G.secoue = Math.max(0, G.secoue - dt * 5); const s = G.secoue * .035; viser(vu, vu.x + Math.sin(T * 71) * s * .1, vu.y + Math.cos(T * 83) * s * .16); }

  function image(dt) { T += dt; A.tick(dt, T, P, G); lumieres(dt); fx.tick(dt); camera(dt); billes(dt); if (joue()) { G.affiche += (G.score - G.affiche) * mou(dt, 12); if (G.score - G.affiche < 6) G.affiche = G.score; const t = nf(G.affiche); if (scoreEl.textContent !== t) scoreEl.textContent = t; const a = G.attente > .7 && !G.tire; if (a !== G.aide) aideEl.classList.toggle('on', G.aide = a); } }
  function step(dt) { if (st === 'pause') return; if (G.demo) robot(P); P.pas(dt); regles(dt); image(dt); }
  let dpr0 = 1; const finesse = creerFinesse(k => { R.setPixelRatio(dpr0 * k); taille(); });
  function loop(t) { raf = requestAnimationFrame(loop); const raw = Math.min(.04, Math.max(0, (t - last) / 1000)); last = t; step(raw); tracer();
    finesse.image(t, st !== 'load' && st !== 'pause'); }

  const MAP = { ArrowLeft: 0, KeyA: 0, KeyQ: 0, ShiftLeft: 0, ArrowRight: 1, KeyD: 1, ShiftRight: 1 }, tenues = new Set(), quitter = () => { if (over) return; over = true; done({ score: Math.max(record, G.demo ? 0 : G.score) }); };
  const cote = i => [...tenues].some(c => MAP[c] === i), bat = i => { const f = P.bat[i], v = cote(i); if (v !== f.on) { f.on = v; son(v ? 'batteur' : 'lache'); if (v && !P.attend()) G.lettres.unshift(...(i ? [G.lettres.pop()] : [])), i || G.lettres.push(G.lettres.shift()); } };
  const kd = e => {
    if (MAP[e.code] !== undefined) { e.preventDefault(); if (e.repeat) return; tenues.add(e.code); if (joue()) bat(MAP[e.code]); return; } if (['ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; }
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowDown' && joue()) { e.preventDefault(); if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } else if (joue() && P.attend() && !P.attend().auto) { G.tire = true; G.charge = 0; } }
    else if (e.code === 'KeyR' && st === 'pause') begin(); else if (e.code === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (e.code === 'Escape') { if (joue()) pause(); else if (st !== 'load') quitter(); }
  }, ku = e => { if (MAP[e.code] !== undefined) { tenues.delete(e.code); if (joue()) bat(MAP[e.code]); } else if (['Space', 'Enter', 'ArrowDown'].includes(e.code) && joue()) tirer(); }, flou = () => { tenues.clear(); if (P && joue()) lache(); };
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', flou);
  return {
    bilan: () => ({ score: Math.round(G.score) }), etat: () => st, pause, reprendre, sonNeuf() { if (joue()) mus.start(); },
    destroy() { dead = true; cancelAnimationFrame(raf); mus.fin(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', flou); removeEventListener('resize', taille); S?.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) { m?.map?.dispose(); m?.dispose(); } }); img?.destroy(); R?.dispose(); R?.domElement.remove(); ui.remove(); },
    dbg: { releve() { // pour la version Rust (outils/scene-test/vivant/relever.mjs)
        return { scenes: { lieu: S }, cameras: { cam }, brutes: [fx.m.geometry, ...vues.map(v => v.t.m.geometry)], noms: { voute, uMont: voute.uMont, hemi, sol, contre, foyer, U, UA, bumpers: A.bumpers.map(b => ({ tourne: b.tourne, socle: b.socle })), chevaux: A.chevaux, cibles: A.cibles.map(c => ({ m: c.m, l: c.l })), frondes: A.frondes.map(f => f.m), bat: A.bat.map(b => b.g), trampo: A.trampo.map(t => ({ g: t.g, m: t.m })), lanceur: A.lanceur, roue: A.roue.roue, nacelles: A.nacelles, voyants: Object.fromEntries(Object.entries(D.voyants.l).map(([k, v]) => [k, { m: v.m, h: v.h }])), halos: halos.map(h => h.m), grains: fx.m, billes: vues.map(v => ({ m: v.m, sol: v.sol, t: v.t.m })), rigole } }; },
      vis, begin, attend: () => joue() && P.attend(), get G() { return G; }, get P() { return P; }, get A() { return A; }, get fx() { return fx; }, get sc() { return { S, cam, R, D }; }, heure, vJeu, vPose, rendre() { tracer(); }, stop() { cancelAnimationFrame(raf); }, go() { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
      // la partie avance sans attendre ; adresse : de 0 (personne ne joue) à 1
      sim(s, adresse = 1) { cancelAnimationFrame(raf); muetFx = true; let i = 0; for (; i < s * 60 && joue(); i++) { robot(P, adresse); const b = P.attend(); if (b && !b.auto) { G.tire = true; if (G.charge > .3 + (G.vise + G.restent) * .1) tirer(); } step(1 / 60); } muetFx = false; tracer(); return { st, t: Math.round(G.t), score: Math.round(G.score), restent: G.restent, mult: G.mult, faits: G.faits, niveau: G.niveau, fete: G.fete, billes: P.billes.length, coincee: G.coincee || 0, sortie: G.sortie || 0 }; } },
  };
}
