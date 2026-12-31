// « Fonce » : une course sans fin, vue de dos. Règles et chemin sont dans parcours.js et physique.js ; ici, le déroulement, la mise en scène et l'interface.
import { audio, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { Parcours, LIEUX, LONG, VOIE, VUE, vitesse } from './parcours.js';
import { PAS, REG, nouveau, ordre, pas } from './physique.js';
import { conseil } from './robot.js';
import { creerMusique } from './musique.js';
import { creerDefis, GENRES } from './defis.js';
import { I } from './icones.js';
import { creerFinesse } from '../../commun/rendu/finesse.js';
const { min, max, abs, sin, PI } = Math, borne = (v, a, b) => max(a, min(b, v)), nb = n => String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g, ' ');
export const LIEU = { marche: 'Le marché', port: 'Le port', vignes: 'Les vignes', neige: 'Le village sous la neige', fete: 'La fête de nuit' };
const JUS = { marche: ['#ff8a1a', '#ffc24a'], port: ['#ffd92e', '#fff2a0'], vignes: ['#8f3fb8', '#c98aff'], neige: ['#ff4a5a', '#ffb0b8'], fete: ['#ff5fa8', '#ffd23f'] }, SOLP = { marche: '#ffdcb0', port: '#fff4e0', vignes: '#f0c48a', neige: '#ffffff', fete: '#c8b0ff' }, POUV = { aimant: '#ff6f7a', ressort: '#a8b4ff', bulle: '#8fe0ff', vol: '#ff8fb0', melon: '#6fd05a' };

export function start(scene, { best, garder, tactile, done }) {
  const opt = new URLSearchParams(location.search), ui = E('jeu'); ui.dataset.st = 'load'; ui.innerHTML = '<div class="charge"><div>Chargement…<div class="f-jauge"><i></i></div></div></div>'; scene.append(ui);
  let st = 'load', sc = null, cr = null, tous = {}, P = null, J = nouveau(), record = best, vis = {}, raf = 0, last = 0, T = 0, dead = false, over = false, depart = 0, vus = 0, panneau = null, arche = null;
  const G = { tombe: 0, dur: false, lieu: '', ph: new Map(), rec: false, dep: 0, vc: 0, pas: 0, note: [], fete: 0, w: 0, defi: 0, airs: 0, fini: false }, mus = creerMusique(), defis = creerDefis();
  const dest = opt.get('lieu') ? max(0, LIEUX.indexOf(opt.get('lieu'))) : +(lire('fonce:lieu') || 0) % 5;

  /* ── Interface ── */
  const tab = E('f-tab', `<div class="f-lg"><div class="capsule f-dist">${I.loin}<b>0</b><small>m</small></div><div class="capsule f-fr">${I.fruits}<b>0</b></div></div><div class="f-pouv"></div>`), pop = E('f-pop'), bD = tab.querySelector('.f-dist'), tD = bD.querySelector('b'), bF = tab.querySelector('.f-fr'), tF = bF.querySelector('b'), pv = tab.querySelector('.f-pouv'), ics = {};
  const etat = s => { st = s; ui.dataset.st = s; }, fermer = () => { panneau?.remove(); panneau = null; }, fiche = h => { fermer(); panneau = E('panneau', `<div class="carte">${h}</div>`); ui.append(panneau); };
  const mot = (t, c = '') => { const m = E('f-mot ' + c, t); pop.append(m); m.onanimationend = () => m.remove(); for (const v of [...pop.children]) if (v !== m) { v.onanimationend = null; v.classList.add('part'); setTimeout(() => v.remove(), 160); } };
  const noter = () => { if (ui.querySelector('.f-note') || !G.note.length) return; const [i, t] = G.note.shift(), n = E('f-note', `${I[i]}<span>${t}</span>`); ui.append(n); n.onanimationend = () => { n.remove(); noter(); }; };
  const listeDefis = () => `<ul class="f-defis">${defis.liste.map(d => `<li class="${d.ok ? 'ok' : ''}" style="--p:${d.v / d.n}">${I[d.k]}<span>${defis.texte(d)}</span><b>${d.ok ? '✓' : d.n > 1 && d.v ? `${nb(d.v)}/${nb(d.n)}` : ''}</b></li>`).join('')}</ul>${defis.reste ? `<div class="f-chap">${I.chapeau}<span>${defis.reste > 1 ? `Encore ${defis.reste} défis` : 'Encore un défi'} pour un chapeau</span></div>` : ''}`;
  const accueil = () => { etat('intro'); G.vueT = 0; fiche(`<h2>Fonce</h2><div class="f-gestes"><div>${I.gauche}<span>${tactile ? 'Glisse' : 'Change'}</span></div><div>${I.haut}<span>Saute</span></div><div>${I.bas}<span>Baisse-toi</span></div></div>${record ? `<p class="record">Record : ${nb(record)} mètres</p>` : ''}${listeDefis()}<div class="go">${bouton('Space', 'Jouer', 'Espace', 1)}${bouton('Escape', 'La Récré', 'Échap')}</div>`); };
  const pause = () => { if (st !== 'play' || G.tombe) return; etat('pause'); fiche(`<h2>Pause</h2><p>${LIEU[P.lieu(J.S)]}, ${nb(J.S)} mètres</p>${listeDefis()}<div class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${bouton('KeyR', 'Recommencer', 'R')}${bouton('Escape', 'La Récré', 'Échap')}</div>`); };
  const reprendre = () => { if (st !== 'pause') return; fermer(); etat('play'); last = performance.now(); };
  const fin = () => { const m = Math.floor(J.S), n = G.rec; etat('end'); P.fruits = P.fruits.filter(f => abs(f.s - J.S) > 14); P.objets = P.objets.filter(o => abs(o.s - J.S) > 14); P.obs = P.obs.filter(o => o === G.o || o === J.sous || o.s > J.S + .6); // rien entre la caméra et lui
    defis.fin(); fiche(`<h2 class="phrase">${n ? 'Record !' : borne(m / 300 | 0, 0, 4) === 0 ? 'Aïe, aïe, aïe' : ['', 'Belle course', 'Quelle course', 'Incroyable', 'Impossible à rattraper'][min(4, m / 300 | 0)]}</h2><div class="f-bilan"><div class="capsule">${I.loin}<b>${nb(m)}</b><small>m</small></div><div class="capsule">${I.fruits}<b>${J.n}</b></div>${G.airs ? `<div class="capsule">${I.air}<b>${G.airs}</b></div>` : ''}${n ? '' : `<p class="record">Record : ${nb(record)} mètres</p>`}</div>${G.liste}<div class="go">${bouton('Space', 'Rejouer', 'Espace', 1)}${bouton('Escape', 'La Récré', 'Échap')}</div>`); G.vueT = 0; };

  /* ── Course ── */
  const choisir = (nom, neuf) => { const l = Object.keys(tous); const k = nom || l.filter(n => n !== cr?.nom)[Math.random() * (l.length - (cr ? 1 : 0)) | 0]; if (cr) cr.G.visible = false; cr = tous[k]; cr.G.visible = true; const ch = defis.chapeaux; cr.chapeau(neuf || (ch.length && ch[Math.random() * ch.length | 0])); };
  function preparer(d, graine = 1 + Math.random() * 1e6 | 0) { depart = d; P = new Parcours(graine, d); J = nouveau(); sc.course(P, d); G.lieu = P.lieu(0); G.ph.clear(); mus.air(G.lieu); arche.visible = false; }
  function begin(d, graine) {
    fermer(); if (st === 'end' || st === 'play' || st === 'pause' || d !== undefined) { preparer(d ?? (vus % 5), graine); choisir(opt.get('coureur'), G.gagne); } vus = depart + 1; ecrire('fonce:lieu', String(vus % 5)); G.gagne = null;
    Object.assign(G, { tombe: 0, dur: false, rec: false, vc: 6, pas: 0, w: 0, airs: 0, liste: '', gros: 0, af: -1, an: -1 }); G.note.length = 0; ui.classList.remove('tombe'); ui.querySelector('.f-note')?.remove(); pop.textContent = ''; defis.debut(); etat('play'); last = performance.now(); mot(LIEU[P.lieu(0)], 'lieu'); mus.depart(); if (record > 80) { arche.visible = true; }
  }
  const defi = (k, v, q) => { const r = defis.note(k, v, q); if (!r) return; mus.defi(); G.note.push([r.d.k, defis.texte(r.d)]); if (r.chapeau) { G.note.push(['chapeau', 'Un nouveau chapeau !']); G.gagne = r.chapeau; } noter(); sc.fx.fete(J.x, J.y + 1.6, -4, 26, 4); };
  const SOL = () => SOLP[P.lieu(J.S)], jus = (k, x, y, z) => sc.fx.eclat(x, y, z, JUS[P.lieu(J.S)], 22);
  function evenement([k, a, b]) {
    const fx = sc.fx;
    if (k === 'voie') { J.chg = J.t; mus.voie(a); fx.pas(J.x, 0, SOL()); } else if (k === 'bord') { mus.bord(); cr.sursaut(); }
    else if (k === 'saut') { mus.saut(a); fx.pose(J.x, J.y, a ? 1.1 : .55, SOL()); if (a) fx.anneau(J.x, J.y + .1, 0, '#c8d0ff', 2.4); } else if (k === 'glisse') mus.glisse(); else if (k === 'pose') { cr.pose(a); if (a > 5) { mus.pose(a, b?.t === 'toit'); fx.pose(J.x, J.y, .5 + a * .03, SOL()); } }
    else if (k === 'toit') { mus.toit(); defi('toit'); } else if (k === 'rebond') { a.ti = T; mus.rebond(); fx.anneau(J.x, .7, 0, '#fff0c0', 4); fx.pose(J.x, .6, 1.4, '#fff4e0'); sc.coup(.5); cr.sursaut(); defi('rebond'); }
    else if (k === 'frole') { mus.frole(); fx.etoile(J.x + (a.l * VOIE > J.x ? .8 : -.8), J.y + 1.2, 0, '#fff2b0', .9); defi('frole'); } else if (k === 'dessus') { defi('dessus'); fx.etoile(J.x, max(.3, J.y - .1), .3, '#fff2b0', .5); } else if (k === 'dessous') { defi('dessous'); mus.dessous(); }
    else if (k === 'ecrase') { mus.ecrase(); sc.choc(.55); if (a.t === 'boule') jus(k, a.l * VOIE, .8, -1); else fx.bois(a.l * VOIE, .5, -1); fx.eclat(a.l * VOIE, .8, -1, ['#ffcf8a', '#fff2dc', ...JUS[P.lieu(J.S)]], 10); defi('ecrase'); }
    else if (k === 'cote') { mus.cote(); sc.choc(.6); fx.pose(J.x, J.y + .6, .8, '#fff'); cr.sursaut(); } else if (k === 'bulle') { mus.eclate(); sc.choc(.6); fx.anneau(J.x, J.y + .8, 0, '#bff0ff', 6); fx.eclat(J.x, J.y + .9, 0, ['#bff0ff', '#ffffff', '#ffc8ec'], 26); fx.bois(a.l * VOIE, .5, -1); }
    else if (k === 'fruit') { const l = a.lieu, loin = a.s - J.S > 1.2 || abs(a.x - J.x) > 1.2; if (loin) a.tv = T; else fx.fruit(a.x, a.y + .3, -(a.s - J.S), JUS[l][0]); mus.fruit(l, a.k, a.n, a.ph); bF.classList.remove('hop'); void bF.offsetWidth; bF.classList.add('hop'); defi('fruits', J.n); const n = (G.ph.get(a.ph) || 0) + 1; G.ph.set(a.ph, n); if (G.ph.size > 8) G.ph.delete(G.ph.keys().next().value); if (n === a.n && n >= 8 && !a.ciel) { G.airs++; mus.phrase(l); mot('Bien joué !'); fx.fete(J.x, J.y + 2, -5, 30, 5); defi('air'); } }
    else if (k === 'objet') { mus.objet(a.k); fx.anneau(J.x, J.y + 1, 0, POUV[a.k] || POUV.vol, 4); for (let i = 0; i < 9; i++) fx.etoile(J.x + (Math.random() - .5) * 1.8, J.y + Math.random() * 2, .2, ['#fff2b0', '#ffc8e0', '#c8f0ff'][i % 3], .5); if (a.k === 'parapluie') { sc.coup(.8); defi('vol'); } if (a.k === 'melon') sc.choc(.4); }
    else if (k === 'finvol') mus.finvol(); else if (k === 'finmelon') { fx.eclat(J.x, 1.2, 0, ['#ff4f5e', '#ff7a80', '#3f9a3f', '#fff0e0'], 46, 1.1); mus.ecrase(); sc.choc(.5); G.saute = .001; }
    else if (k === 'chute') tomber(a);
  }
  function tomber(o) {
    G.o = o; G.tombe = .0001; G.dur = o.t === 'plein' || o.t === 'toit'; ui.classList.add('tombe'); sc.choc(1); mus.chute(G.dur); const fx = sc.fx, z = -.6; if (!G.dur) { J.casse.add(o.id); if (o.t === 'boule') jus('', o.l * VOIE, .7, z); else fx.bois(J.x, .6, z); if (o.t === 'haut') fx.eclat(J.x, 1.2, z, ['#ff7f8f', '#fff2dc', '#6fd0d8'], 16); } fx.pose(J.x, .4, 1.6, SOL()); fx.plumes(J.x, .9, 0, { autruche: ['#4a3578', '#fff4e6', '#fff4e6'], lama: ['#fff2dc', '#f6dcb4'], pingouin: ['#2b4a9a', '#ffffff'], herisson: ['#8a5a40', '#ffe2b4'], kangourou: ['#e08a4a', '#ffe6c4'] }[cr.nom]);
    G.liste = listeDefis(); const m = Math.floor(J.S); if (m > record) { G.rec = true; record = m; garder(m); }
  }
  function avancer(dt) {
    if (G.tombe) { G.tombe += dt; J.y = max(J.sous?.t === 'toit' ? J.sous.h : 0, J.y - dt * 9); if (G.tombe > 1.55) fin(); return; }
    P.jusque(J.S + VUE); P.oublier(J.S); const n = max(1, Math.ceil(dt / PAS - 1e-6)), h = dt / n; for (let i = 0; i < n && !J.fin; i++) { pas(P, J, h); for (let e; e = J.ev.shift();) evenement(e); }
    if (J.gl > 0 && Math.random() < dt * 50) sc.fx.glisse(J.x, J.y, SOL()); if (J.sol && J.gl <= 0 && !J.fin && (G.pas -= dt * vitesse(J.S)) < 0) { G.pas = 2.7; sc.fx.pas(J.x, 0, SOL()); mus.pas(J.y > 1); }
    if (J.melon > 0 && Math.random() < dt * 40) sc.fx.glisse(J.x, 0, SOL()); if (J.ressort > 0 && Math.random() < dt * 14) sc.fx.etoile(J.x + (Math.random() - .5) * .7, J.y + .2, .3, '#c8d0ff', .5);
    const l = P.lieu(J.S); if (l !== G.lieu) { G.lieu = l; mus.air(l); mus.lieu(); mot(LIEU[l], 'lieu'); sc.fx.fete(0, 5, -6, 40, 9); defi('lieu', 1, l); } if (!J.fin) defi('loin', Math.floor(J.S));
    if (record && !G.rec && best0() && J.S > record) { G.rec = true; mot('Record !', 'lieu'); mus.record(); for (let i = 0; i < 3; i++) sc.fx.fete(0, 3 + i * 2, -3 - i * 5, 36, 9); bD.classList.add('or'); }
  }
  const best0 = () => record > 80;
  let af = '', ap = '', auto = 0;
  function tableau() {
    const d = nb(J.S), n = String(J.n); if (d !== af) tD.textContent = af = d; if (n !== ap) tF.textContent = ap = n; if (!G.rec) bD.classList.remove('or');
    const V = { vol: J.vol / J.volD, melon: J.melon / J.melonD, aimant: J.aimant / REG.aimant, ressort: J.ressort / REG.ressort, bulle: J.bulle }; for (const k in V) { const v = V[k]; if (v > 0) { const e = ics[k] ||= (i => (i.style.setProperty('--c', POUV[k]), pv.append(i), i))(E('', I[k], 'i')); e.style.setProperty('--p', v.toFixed(3)); e.classList.toggle('fin', k !== 'bulle' && v < .22); } else if (ics[k]) { ics[k].remove(); delete ics[k]; } }
  }
  const S0 = { x: 0, y: 0, vy: 0, v: 0, sol: true, gl: 0, vol: 0, melon: 0, mode: 'pret', f: 0, dur: false, regard: 0, grace: 0, joie: false };
  function animer(dt) {
    T += dt; const jeu = st === 'play' || st === 'pause' || st === 'end', court = jeu && !G.tombe && st !== 'end', vit = vitesse(J.S); G.vc += ((court ? vit : 0) - G.vc) * (1 - Math.exp(-dt * (court ? 3 : 14)));
    // la pastèque géante : il court dessus
    G.gros += ((J.melon > 0 ? 1 : 0) - G.gros) * (1 - Math.exp(-dt * (J.melon > 0 ? 7 : 22))); if (!(G.gros > .02)) G.gros = 0; const r = 1.12 * G.gros; gp.visible = r > .05; if (gp.visible) { gp.position.set(J.x, r * .98, 0); gp.scale.setScalar(r); gp.rotation.x -= dt * vit / 1.12; gp.rotation.z = 0; }
    Object.assign(S0, { x: J.x, y: J.y + r * 1.94, vy: J.vy, v: G.vc, sol: J.sol, gl: J.gl, vol: J.vol, melon: J.melon, mode: st === 'intro' ? 'pret' : G.tombe || st === 'end' ? 'tombe' : 'court', f: G.tombe, dur: G.dur, grace: J.grace > 0 && J.vol <= 0 && !J.fin ? J.grace : 0, joie: st === 'end' && G.rec, regard: st === 'intro' ? PI * 0 + G.reg : 0 });
    if (st === 'end') G.tombe += dt; cr.tick(dt, S0); bul.visible = J.bulle > 0 && court; if (bul.visible) { bul.position.set(J.x, J.y + .95 + r * 1.94, 0); bul.scale.setScalar(1.72 + .04 * sin(T * 6)); }
    const deb = sc.cam.aspect < 1; let plan; if (st === 'intro') { G.vueT += dt; const a = PI - .62 + sin(T * .23) * .3; plan = deb ? { mode: 'accueil', a, r: 9.6, h: 1.6, y: -.75, fov: 42 } : { mode: 'accueil', a, r: 5.2, h: 1.35, y: 1.12, dx: -1.15, fov: 38 }; G.reg = 0; } else if (st === 'end') { G.vueT += dt; const a = .3 + sin(T * .2) * .3; plan = deb ? { mode: 'fin', a, r: 8.4, h: 2, y: -.85, fov: 42 } : { mode: 'fin', a, r: 5.4, h: 1.7, y: .85, dx: -1.9, fov: 40 }; plan.z = cr.R.position.z; } else plan = { mode: 'course' };
    G.w += dt; plan.w = st === 'play' ? 2.4 + 9 * borne(G.w / 1.4, 0, 1) : 0; if (arche.visible) { const z = J.S - record; arche.visible = z < 30 || !G.rec; arche.position.z = z; if (z < -180) arche.position.z = -999; }
    sc.tick(T, dt, J, G.vc, plan); tableau();
  }
  function step(dt) { if (st === 'pause') return; if (st === 'play') avancer(dt); animer(dt); }
  const finesse = creerFinesse(k => sc.affiner(k));
  function loop(t) { raf = requestAnimationFrame(loop); const raw = min(.05, max(0, (t - last) / 1000)); last = t; if (vis.auto && st === 'play' && !G.tombe && --auto < 0) { auto = 5; const a = conseil(P, J, 1); if (a) ordre(J, a); } step(raw); mus.vivre(st, J, G.tombe > 0, sc.lieu); sc.rendre();
    finesse.image(t, st !== 'load' && st !== 'pause'); }

  let gp, bul, CHAPEAUX;
  (async () => {
    const jauge = ui.querySelector('.f-jauge i'), [{ creerScene }, coureurs, { objets }] = await Promise.all([import('./scene.js'), import('./coureurs.js'), import('./hautsfaits.js')]);
    const { creerCoureur, ANIMAUX } = coureurs; CHAPEAUX = coureurs.CHAPEAUX; const av = k => { jauge.style.width = k * 100 + '%'; return new Promise(ok => setTimeout(ok, 0)); }; sc = await creerScene(scene, tactile, av); if (dead) return sc.destroy(); ({ gp, bul, arche } = objets(sc, tactile));
    for (const n of ANIMAUX) { tous[n] = creerCoureur(sc.S, n); tous[n].G.visible = false; tous[n].tick(1 / 60, { ...S0, mode: 'court' }); await av(.82 + .03 * Object.keys(tous).length); }
    choisir(opt.get('coureur')); preparer(dest); for (const n of ANIMAUX) tous[n].G.visible = true; gp.visible = bul.visible = arche.visible = true; sc.tick(0, 1 / 60, J, 0, { mode: 'accueil', a: 2.6, r: 5, h: 1.3, y: 1 }); await sc.chauffer(); gp.visible = bul.visible = arche.visible = false; for (const n of ANIMAUX) tous[n].G.visible = tous[n] === cr; sc.course(P, depart); if (dead) return;
    ui.querySelector('.charge').remove(); ui.append(tab, pop); accueil(); last = performance.now(); if (!vis.stop) raf = requestAnimationFrame(loop);
  })().catch(e => { console.error(e); ui.querySelector('.charge div').textContent = 'Ce jeu a besoin d\'un appareil plus récent.'; });

  /* ── Commandes ── */
  const MAP = { ArrowLeft: 'g', KeyA: 'g', ArrowRight: 'd', KeyD: 'd', ArrowUp: 'h', KeyW: 'h', Space: 'h', ArrowDown: 'b', KeyS: 'b' }, quitter = () => { if (over) return; over = true; if (J.S > record && st !== 'intro') { record = Math.floor(J.S); garder(record); } done({ score: record }); };
  const kd = e => {
    const c = e.code; if (MAP[c]) e.preventDefault(); if (e.repeat || st === 'load') return;
    if (st === 'play') { if (G.tombe) { if (G.tombe > .45 && (c === 'Space' || c === 'KeyR' || c === 'Enter')) begin(); return; } if (MAP[c]) ordre(J, MAP[c]); else if (c === 'KeyP' || c === 'Escape') pause(); return; }
    if (c === 'Space' || c === 'Enter') { e.preventDefault(); audio.unlock(); if (st === 'intro' || st === 'end') begin(); else reprendre(); } else if (c === 'KeyR' && st !== 'intro') begin(); else if (c === 'KeyP' && st === 'pause') reprendre(); else if (c === 'Escape') quitter();
  }; addEventListener('keydown', kd);
  return {
    bilan: () => ({ score: Math.floor(J.S), choix: LIEU[LIEUX[depart]] }), etat: () => st, pause, reprendre, sonNeuf() { },
    destroy() { dead = true; mus.arreter(); cancelAnimationFrame(raf); removeEventListener('keydown', kd); for (const n in tous) tous[n].destroy(); sc?.destroy(); },
    dbg: {
      releve() { // pour la version Rust (outils/scene-test/vivant/relever.mjs)
        const r = sc.releve(), A = {}, brutes = [], F = {}, poil = m => { const p = m.children[0]; brutes.push(m.geometry); if (p) brutes.push(p.geometry); return p; };
        for (const n in tous) { const c = tous[n], chapeaux = {}; for (const k in CHAPEAUX) { c.chapeau(k); const m = c.chap.children.at(-1); m.geometry = F[k] ||= m.geometry; chapeaux[k] = m; } for (const k in chapeaux) chapeaux[k].visible = false; const [cou, p0, p1, q] = c.souples.map(t => poil(t.m)); A[n] = { ...c.noeuds, chapeaux, poilCou: cou, poilPattes: [p0, p1], poilQueue: q }; }
        return { ...r, serre: .002, brutes, noms: { ...r.noms, A, gp, bul, arche } };
      },
      vis, begin, choisir, evenement, get st() { return st; }, get sc() { return sc; }, get J() { return J; }, get P() { return P; }, get G() { return G; }, get cr() { return cr; }, get fps() { return 1000 / finesse.ms; }, stop() { cancelAnimationFrame(raf); vis.stop = 1; }, go() { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }, step, rendre: () => sc.rendre(),
      // joue tout seul ; robot = false laisse le coureur tout droit
      sim(s, robot = true) { cancelAnimationFrame(raf); const cx = audio.ctx; audio.ctx = null; let q = 0; for (let i = 0; i < s * 60 && st !== 'end'; i++) { if (robot && st === 'play' && !G.tombe && --q < 0) { q = 5; const a = conseil(P, J, 1); if (a) ordre(J, a); } step(1 / 60); } audio.ctx = cx; sc.rendre(); return { st, m: +J.S.toFixed(1), fruits: J.n, lieu: P.lieu(J.S), v: +vitesse(J.S).toFixed(1), airs: G.airs, fin: J.fin }; },
      // va directement à une distance, dans un lieu donné
      // un coureur de près : angle, distance, hauteur
      pres(nom, a, r, h, y, o = {}) { cancelAnimationFrame(raf); choisir(nom, o.chapeau); if (!o.garde) for (let i = 0; i < 50; i++) { T += 1 / 60; cr.tick(1 / 60, { ...S0, ...o.s }); } bul.visible = false; sc.tick(T, 9, J, 14, { mode: 'accueil', a, r, h, y, fov: 30, w: 99 }); cr.tick(0, { ...S0, ...o.s }); sc.rendre(); },
      a(m, d = depart, graine = 7) { begin(d, graine); P.jusque(m + VUE); J.S = m; P.obs = P.obs.filter(o => o.s > m + 26 || o.s + o.L < m); J.vus.clear(); P.oublier(m); G.lieu = P.lieu(m); },
    },
  };
}
