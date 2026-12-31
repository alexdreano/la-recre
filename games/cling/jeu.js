// « Cling » : le déroulement. On pose les objets, on lâche la bille, elle rate ou elle tombe dans la tasse ; niveaux, étoiles et bac libre.
import { audio, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { creerScene } from './scene.js';
import { creerAtelier } from './atelier.js';
import { creerSons } from './musique.js';
import { NIVEAUX, LIEUX } from './niveaux.js';
import { Essai, PIECES, GENRES, etoiles, gene, obstacles } from './pieces.js';
import { DT, LARG } from './physique.js';
import { VITRINE } from './vitrine.js';
import { ESPECES } from './bete.js';
import { creerFinesse } from '../../commun/rendu/finesse.js';
import { preparerMatieres } from '../../commun/rendu/preparer.js';
const { min, max, abs, hypot, exp } = Math, borne = (v, a, b) => max(a, min(b, v)), copie = o => JSON.parse(JSON.stringify(o));
const SV = d => `<svg viewBox="0 0 32 32" aria-hidden="true">${d}</svg>`;
const ET = [ // les trois étoiles : la tasse, la cloche, peu d'objets
  SV('<path d="M6 11h17v8a7 7 0 0 1-7 7h-3a7 7 0 0 1-7-7z"/><path d="M23 13.500h2a3.500 3.500 0 0 1 0 7h-2.500" fill="none" stroke="currentColor" stroke-width="2.600"/><circle cx="14.500" cy="6.500" r="3.200"/>'),
  SV('<path d="M16 5c5 0 7 4 7 8.500 0 4.500 1.500 6 3 7.500H6c1.500-1.500 3-3 3-7.500C9 9 11 5 16 5z"/><circle cx="16" cy="25" r="3"/><circle cx="16" cy="4.500" r="2"/>'),
  SV('<path d="M16 4l10.500 5.500v12.500L16 28 5.500 22V9.500z"/><path d="M5.500 9.500L16 15l10.500-5.500M16 15v13" fill="none" stroke="var(--ink)" stroke-width="2"/>')];
const ETOILE = SV('<path d="M16 3l3.900 8.300 9.100 1.200-6.700 6.300 1.700 9L16 23.400l-8 4.400 1.700-9L3 12.500l9.100-1.200z"/>'), GO = SV('<path d="M10 5.500v21l17-10.500z" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>'), HALTE = SV('<rect x="8" y="8" width="16" height="16" rx="3.500"/>');
const ANNULE = SV('<path d="M12 7l-6 6 6 6M7 13h11a6.500 6.500 0 0 1 0 13h-5" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/>'), IDEE = SV('<path d="M16 3.500a9 9 0 0 0-5 16.500c1 .8 1.500 1.800 1.500 3h7c0-1.200.5-2.200 1.500-3A9 9 0 0 0 16 3.500zM12.500 25h7v1.500a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2z"/>'), VIDE = SV('<path d="M7 9h18M13 9V6h6v3M9.500 9l1.200 16.500h10.600L22.500 9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'), LIEU = SV('<path d="M5 15.500L16 6l11 9.500V26H5z"/><rect x="13" y="18" width="6" height="8" rx="1" fill="var(--ink)"/>'), SPHERE = SV('<circle cx="16" cy="16" r="11"/><circle cx="12" cy="11.500" r="3" fill="#fff"/>');
// facile : le contour de chaque objet est montré ; difficile : pas un objet de trop
const MODES = [['Facile', 'Des contours te montrent où poser.'], ['Moyen', 'À toi de trouver le chemin.'], ['Difficile', "Pas un objet de trop !"]];
const CB = { verre: '#7fd8ff', acier: '#cfd6e4', bois: '#e0905a', gomme: '#ff8fb0' }, SUITE = ['verre', 'acier', 'bois', 'gomme'];

export function start(scene, { garder, tactile, done }) {
  const ui = E('jeu cling', `<div class="c-zone"></div><svg class="c-trait"></svg><button type="button" class="c-poignee" aria-label="Tourner" tabindex="-1">${SV('<path d="M7 16a9 9 0 1 1 3 6.700M7 16V8.500M7 16h7.500" fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/>')}</button><div class="c-outils"></div>
  <div class="c-tab"><div class="capsule c-num"></div><div class="capsule c-et"></div></div><div class="c-coins"></div><div class="c-plateau"></div><button type="button" class="c-go" data-touche="Space"></button><div class="c-pop"></div><div class="panneau"></div><div class="charge">Cling…</div>`);
  ui.dataset.st = 'load'; ui.dataset.ph = 'pose'; scene.append(ui); const $ = s => ui.querySelector(s), panneau = $('.panneau'), num = $('.c-num'), etEl = $('.c-et'), coins = $('.c-coins'), plateau = $('.c-plateau'), go = $('.c-go'), popEl = $('.c-pop');
  let st = 'load', ph = 'pose', sc = null, at = null, raf = 0, last = 0, dead = false, over = false, T = 0; const vis = {}, son = creerSons();
  const lu = (k, d) => { try { return JSON.parse(lire('cling:' + k)) ?? d; } catch { return d; } }, etoilesDe = lu('etoiles', []), total = () => NIVEAUX.reduce((s, _, i) => s + nb(etoilesDe[i]), 0), nb = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1), fait = i => (etoilesDe[i] & 1) === 1;
  let mode = [0, 1, 2].includes(lu('mode', 1)) ? lu('mode', 1) : 1;
  let choix = min(NIVEAUX.findIndex((_, i) => !fait(i)) + 24, 47) % 24, N = null, poses = [], libre = false, J = null, reste = 0, rate = 0, trace = [], ancien = null, futur = null, vus = new Set(), espece = '', tFin = 0, gain = 0, ralenti = 1, compteur = 0, tapes = 0, essais = 0, garde = {};
  const setSt = s => { st = s; ui.dataset.st = s; }, setPh = p => { ph = p; ui.dataset.ph = p; go.innerHTML = p === 'pose' ? GO : libre ? SPHERE : HALTE; go.setAttribute('aria-label', p === 'pose' ? 'Lâcher la bille' : libre ? 'Encore une bille' : 'Revenir aux objets'); at?.montrer(); dessinCoins(); };
  const pop = (t, c = '') => { popEl.innerHTML = `<div class="p ${c}">${t}</div>`; };

  /* ── Place du panneau à l'écran ── */
  let but = { x: 0, y: 0, w: 1, h: 1 }, cadre = null;
  function place() { const W = innerWidth, H = innerHeight, d = W < H; if (st === 'play' || st === 'pause') { if (d) { const b = max(150, H - plateau.getBoundingClientRect().top + 6, 0); return { x: 0, y: 62, w: W, h: H - 62 - (plateau.childElementCount ? min(b, H * .42) : 160) }; } const g = libre ? plateau.offsetWidth + 24 : tactile ? 120 : 150, r = libre ? (tactile ? 96 : 120) : max(plateau.offsetWidth, 100) + 24; return { x: g, y: 6, w: W - g - r, h: H - 12 }; } return d ? { x: 0, y: 66, w: W, h: H * (st === 'end' ? .5 : .235) } : { x: W * .47, y: 16, w: W * .53 - 14, h: H - 32 }; }
  const cadrer = sec => { but = place(); if (sec || !cadre) { cadre = { ...but }; sc.taille(cadre); } };

  /* ── Installer un niveau, le bac libre ou la vitrine ── */
  const reste_ = k => libre ? (poses.length < 40 ? 99 : 0) : max(0, min((N.stock[k] || 0) - poses.filter(p => p.k === k).length, mode === 2 ? N.peu - poses.length : 99));
  function installer(n, p) { N = n; poses = p; J = null; trace = []; ancien = null; compteur = 0; const L = Object.keys(ESPECES).filter(e => e !== espece); espece = L[Math.random() * L.length | 0]; sc.ouvrir(N, espece); sc.poserTrace([], null); sc.vue.cx = 0; sc.vue.cy = 5; sc.vue.cz = 1; at?.raz(); atelierJeu.N = N; atelierJeu.poses = poses; atelierJeu.libre = libre; son.air(N.lieu); refaireEssai(); }
  const refaireEssai = () => { sc.objets(poses); J = new Essai(N, poses); sc.suivre(J, poses); };
  const atelierJeu = { N: null, poses, libre: false, son, actif: () => st === 'play' && ph === 'pose', reste: reste_, change(liste, fixe) { if (fixe) { sc.situer(); } refaireEssai(); if (liste) compter(); if (at.conseil) chercherConseil(); dessinCoins(); if (libre && !ui.dataset.glisse) sauverBac(); }, refaire: p => sc.oublier(p), touche: tape };
  function begin(i = choix) { audio.unlock(); libre = false; choix = i; essais = 0; const n = NIVEAUX[i]; setSt('play'); installer(n, copie(garde[i] || [])); remplir(); setPh('pose'); tableau(); cadrer(); panneau.innerHTML = ''; pop(n.nom); if (!mode || mode === 1 && !i && !fait(0)) { chercherConseil(); dessinCoins(); } }
  const BAC = { nom: 'Bac libre', large: .95, stock: {}, fixes: [], libre: true, cloche: null };
  function bac() { audio.unlock(); libre = true; const s = lu('bac', null), n = { ...BAC, ...copie(s ? { lieu: s.lieu, bille: s.bille, depart: s.depart, but: s.but } : { lieu: VITRINE.lieu, bille: 'verre', depart: VITRINE.depart, but: VITRINE.but }) }; setSt('play'); installer(n, copie(s ? s.poses : VITRINE.poses).filter(p => GENRES.includes(p.k))); remplir(); setPh('pose'); tableau(); cadrer(); panneau.innerHTML = ''; pop('Bac libre'); }
  const sauverBac = () => ecrire('cling:bac', JSON.stringify({ lieu: N.lieu, bille: N.bille, depart: N.depart, but: N.but, poses: poses.map(({ k, x, y, a, m }) => ({ k, x: +x.toFixed(3), y: +y.toFixed(3), a, m })) }));

  /* ── Tableau de bord ── */
  function tableau(allume = 0) { num.hidden = etEl.hidden = libre; num.textContent = choix + 1; if (libre) return; const m = etoilesDe[choix] || 0; etEl.innerHTML = ET.map((s, i) => `<i class="${m >> i & 1 ? 'on' : ''} ${allume >> i & 1 ? 'vif' : ''}">${s}${i === 2 ? `<b>${N.peu}</b>` : ''}</i>`).join(''); }
  function remplir() { const L = libre ? GENRES : Object.keys(N.stock); plateau.dataset.n = libre ? 'tout' : L.length; plateau.innerHTML = L.map((k, i) => `<button type="button" data-k="${k}" aria-label="${PIECES[k].nom}" title="${PIECES[k].nom}" style="--i:${i}"><img src="${sc.vignette(k)}" alt="" draggable="false">${libre ? '' : '<b></b>'}${tactile || i > 8 ? '' : `<kbd>${i + 1}</kbd>`}</button>`).join(''); compter(); }
  function compter() { for (const b of plateau.children) { const r = reste_(b.dataset.k), e = b.querySelector('b'); if (e && e.textContent !== String(r)) e.textContent = r; b.classList.toggle('vide', r < 1); } }
  const aide = () => !libre && (!mode || essais >= 3);
  let coinsCle = ''; function dessinCoins() { const L = []; if (ph === 'pose') { if (at?.peut) L.push(['KeyZ', ANNULE, 'Annuler']); if (aide()) L.push(['KeyI', IDEE, 'Coup de pouce', at.conseil ? 'on' : '']); if (libre) L.push(['KeyB', `<span style="color:${CB[N.bille]}">${SPHERE}</span>`, 'Changer de bille'], ['KeyL', LIEU, 'Changer de lieu'], ['KeyR', VIDE, 'Tout enlever']); } else if (libre) L.push(['KeyR', HALTE, 'Arrêter']); const c = L.map(l => l[0] + l[3] + (l[0] === 'KeyB' ? N.bille : '')).join(); if (c === coinsCle) return; coinsCle = c; coins.innerHTML = L.map(([k, i, n, c = '']) => `<button type="button" class="${c}" data-touche="${k}" aria-label="${n}" title="${n}">${i}</button>`).join(''); }

  /* ── Coup de pouce : le contour d'un objet à sa bonne place ── */
  function chercherConseil() { const reste = [...poses]; for (const s of N.sols[0]) { const i = reste.findIndex(p => p.k === s.k && hypot(p.x - s.x, p.y - s.y) < .28 && (PIECES[p.k].droit || abs(((p.a || 0) - s.a + 540) % 360 - 180) < 5) && (p.m || 1) === (s.m || 1)); if (i < 0) { at.conseil = s; return; } reste.splice(i, 1); } at.conseil = null; }

  /* ── L'essai ── */
  function lancer() {
    if (sc.L.some(m => { const g = gene(m.p, obstacles(N, poses, m.p)); return g && g[2] > .12; })) return son.non(); at.choisir(null); son.debut(); vus.clear(); ancien = trace; trace = []; J = new Essai(N, poses); sc.suivre(J, poses); sc.poserTrace(ancien, null, .35); reste = 0; tFin = 0; compteur = 0; tapes = 0;
    if (libre) { J.lacher(); futur = null; } else { const F = new Essai(N, poses); F.jouer(); futur = { fin: F.fin, t: F.M.t, cloche: F.cloche }; } sc.bete.humeur('suit'); setPh('essai'); tableau();
  }
  function arreter(rate) { setPh('pose'); const p = J.M.billes.filter(b => b.perdue).at(-1); ancien = null; sc.poserTrace(trace, rate && p ? p : null); refaireEssai(); sc.vue.cx = 0; sc.vue.cy = 5; sc.vue.cz = 1; sc.bete.humeur('attend'); son.roule(null); tableau(); at.montrer(); }
  const POUDRE = { feutre: '#e6d2c0', velours: '#ffe0b8', coussin: '#fff0e0', bois: '#f2d3a6', peint: '#fff', metal: '#fff2c8', peau: '#fff0d8' };
  function evenement(e, muet) {
    const b = e.b, m = e.avec?.piece ? modeleDe(e.avec.piece) : null, x = e.x ?? b?.x, y = e.y ?? b?.y;
    if (e.avec?.piece && !vus.has(e.avec.piece) && e.k === 'choc') { vus.add(e.avec.piece); if (!muet) son.monte(); }
    if (e.k === 'choc') { if (!muet) son.choc(e.mat, e.v, b.genre); if (m) m.s.choc = max(m.s.choc || 0, e.v); if (e.v > 4.5) sc.gerbe(x, y, min(7, e.v | 0), [POUDRE[e.mat] || '#fff'], e.v * .16, { g: 2, f: 3, a: .5 }); }
    else if (e.k === 'clac') { if (!muet) son.clac(e.v); } else if (e.k === 'ressort') { const q = modeleDe(e.p); if (q) q.s.tir = 1; if (!muet) son.ressort(); sc.gerbe(b.x, b.y, 8, ['#fff', '#ffd9a0'], 3); }
    else if (e.k === 'cone' || e.k === 'cuillere' || e.k === 'aimant') { if (!muet) { son[e.k](); if (!vus.has(e.p)) { vus.add(e.p); son.monte(); } } } else if (e.k === 'toc') { if (!muet) son.toc(e.v); } else if (e.k === 'cran') { if (!muet) son.cran(); }
    else if (e.k === 'lache') { if (!muet) son.lache(); } else if (e.k === 'bouton') { const q = modeleDe(e.p); if (q) q.s.appuye = 1; if (!muet) son.bouton(); sc.gerbe(x, y + .3, 12, ['#ff8a7a', '#fff'], 3); }
    else if (e.k === 'cloche') { sc.clo.frappe(borne((b.vx || 1) * 1.1, -7, 7) || 5); if (!muet) son.cloche(e.v / 6); sc.gerbe(e.x, e.y, e.v > 9 ? 44 : 22, e.v > 9 ? ['#ff9ad0', '#8fe6ff', '#fff', '#b9f5a0'] : ['#ffe6a0', '#fff', '#ffc070'], 4.5); tableau(2 | (J.rentrees ? 1 : 0)); } // une cloche frappée très vite fait un feu d'artifice
    else if (e.k === 'but') { compteur++; if (!muet) son.but(e.n); sc.gerbe(N.but[0], N.but[1] + 1, 18, ['#fff', '#c9f0ff', '#ffc2d0'], 4); if (st === 'intro') { sc.bete.humeur('joie'); tJoie = 1.6; } else if (libre && ph === 'essai') { tFin = .001; sc.bete.humeur('joie'); if (!muet) son.gagne(); confettis(); setPh('fete'); } }
    else if (e.k === 'perdue') { if (!muet && libre) son.non(); if (libre) { sc.bete.humeur('triste'); tJoie = 1; } }
    else if (e.k === 'gagne') { tFin = .001; gain = 1 | (J.cloche ? 2 : 0) | (poses.length <= N.peu ? 4 : 0); sc.bete.humeur('joie'); if (!muet) son.gagne(); confettis(); tableau(gain); setPh('fete'); }
    else if (e.k === 'perdu') { tFin = .001; essais++; sc.bete.humeur('triste'); if (!muet) son.perdu(); const d = min(...J.M.billes.filter(b => !b.dort).map(b => hypot(b.x - N.but[0], (b.y - N.but[1]) * .7))); if (d < 1.9) pop('Tout près !'); setPh('rate'); }
  }
  let tJoie = 0; const confettis = () => { for (let i = 0; i < (tactile ? 26 : 44); i++) sc.part(N.but[0] + (Math.random() - .5) * 1.4, N.but[1] + 1.1, .6, (Math.random() - .5) * 7, 5 + Math.random() * 7, 1.6 + Math.random(), ['#ff7f8f', '#8fe0ff', '#ffffff', '#b7f09a', '#ffc27a', '#c7a6ff'][i % 6], .1 + Math.random() * .1, { g: 9, f: 1.1, plein: 1 }); };
  const modeleDe = p => { let i = J.poses.indexOf(p); if (i >= 0) return sc.modeleDe(poses[i]); i = J.fixes.indexOf(p); return i >= 0 ? sc.fixes[i] : null; };
  function simuler(dt, muet) {
    let v = 1; if (futur?.fin === 'gagne' && !tFin) { const r = futur.t - J.M.t; if (r < 1.05 && r > .2) v = .34; } ralenti += (v - ralenti) * (1 - exp(-dt * 12)); reste += min(dt, .05) * ralenti; let n = 0; const M = J.M;
    while (reste >= DT && n++ < 110) { reste -= DT; J.pas(); if (M.evts.length) for (const e of M.evts.splice(0)) evenement(e, muet); if (M.n % 40 === 0) for (const b of M.billes) if (!b.dort && !b.but && !b.finie) { let l = trace.find(l => l.b === b); if (!l) trace.push(l = { b, pts: [], c: ['#f2407a', '#6a4df0', '#0f9f86', '#ff7a2f'][(b.rang || 0) % 4] }); if (l.pts.length < 500) l.pts.push([b.x, b.y, b.z]); } } if (n > 109) reste = 0;
    for (const m of [...sc.fixes, ...sc.L]) { const k = m.p.k; if (k === 'aimant' || k === 'ventilo' || k === 'tapis') m.s.actif = m.s.marche = 1; }
    if (N.libre) { const L = M.billes; for (let i = L.length; i--;) if (L[i].finie) { L[i].age = (L[i].age || 0) + dt; if (L[i].age > (L[i].gagne ? 2.6 : 3.4)) { if (L[i].gagne && !muet && st === 'play') son.miam(); sc.gerbe(L[i].x, L[i].y, 8, ['#fff'], 2); L.splice(i, 1); } } while (trace.length > 6) trace.shift(); }
    sc.synchro(); if (!muet) son.roule(M.billes, ralenti);
  }

  /* ── Petites surprises : on peut toucher le gourmand, la cloche et la réserve ── */
  function tape(m) {
    const g = sc.bete.g.position, d = sc.dep.position; if (abs(m.x - g.x) < .75 && m.y > g.y + .7 && m.y < g.y + 2.4) { son.couic(tapes % 6); sc.bete.humeur('joie'); tJoie = .9; if (++tapes % 5 === 0) for (let i = 0; i < 14; i++) sc.part(g.x, g.y + 1.6, .5, (Math.random() - .5) * 4, 3 + Math.random() * 4, 1.6, ['#ff8fae', '#ffc2d2'][i % 2], .16, { g: 3, plein: 1 }); return true; }
    if (sc.clo && hypot(m.x - N.cloche[0], m.y - N.cloche[1]) < .5) { sc.clo.frappe(5); son.cloche(.3); return true; } if (hypot(m.x - d.x, m.y - d.y - .9) < .7) { sc.teinte = (sc.teinte + 1) % 5; ecrire('cling:teinte', sc.teinte); son.choc('bille', 6); const e = sc.bete.nom; sc.ouvrir(N, e); refaireEssai(); at.montrer(); return true; } return false;
  }

  /* ── Fiches ── */
  const rang = () => `<span class="record c-rec">${ETOILE}<span>${total()} / 72</span></span>`;
  function accueil() { setSt('intro'); libre = false; garde = {}; at.raz(); installer({ ...VITRINE, libre: true, n: 0, fixes: VITRINE.fixes || [] }, copie(VITRINE.poses)); J.lacher(); futur = null; ancien = null; sc.bete.humeur('suit'); fiche(); cadrer(); }
  function fiche() { panneau.innerHTML = `<div class="carte c-accueil"><h2>Cling${total() ? rang() : ''}</h2><p>Pose les objets, lâche la bille, vise la tasse !</p><div class="c-niv">${NIVEAUX.map((n, i) => `<button type="button" data-n="${i}" class="${n.lieu}${i === choix ? ' choisi' : ''}" aria-label="${i + 1}, ${n.nom}${fait(i) ? `, ${nb(etoilesDe[i])} étoiles` : ''}"><b>${i + 1}</b><i>${[0, 1, 2].map(k => `<u${k < nb(etoilesDe[i] || 0) ? ' class="on"' : ''}></u>`).join('')}</i></button>`).join('')}</div><div class="choix c-mode">${MODES.map(([n], i) => `<button type="button" data-m="${i}" aria-pressed="${i === mode}" class="${i === mode ? 'on' : ''}">${n}</button>`).join('')}</div><p class="c-dit">${MODES[mode][1]}</p><div class="go">${bouton('Space', 'Jouer', 'Espace', 1)}${bouton('KeyB', 'Bac libre', 'B')}</div></div>`; }
  const regler = m => { if (m < 0 || m > 2) return; mode = m; ecrire('cling:mode', String(m)); son.touche(); panneau.querySelectorAll('[data-m]').forEach((b, i) => { b.classList.toggle('on', i === m); b.setAttribute('aria-pressed', i === m); }); const d = panneau.querySelector('.c-dit'); if (d) d.textContent = MODES[m][1]; };
  panneau.addEventListener('click', e => { const q = e.target.closest('[data-m]'); if (q) { audio.unlock(); q.blur(); return regler(+q.dataset.m); } const b = e.target.closest('[data-n]'); if (!b) return; begin(+b.dataset.n); });
  const viser = i => { if (i < 0 || i > 23) return; choix = i; son.touche(); panneau.querySelectorAll('[data-n]').forEach((b, k) => b.classList.toggle('choisi', k === i)); };
  function finir() { if (libre) { sauverBac(); setSt('end'); son.roule(null); panneau.innerHTML = `<div class="carte c-fin"><h2 class="phrase">Dans la tasse !</h2><div class="go">${bouton('Space', 'Continuer', 'Espace', 1)}${bouton('KeyR', 'Encore', 'R')}${bouton('KeyC', 'Niveaux', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</div></div>`; sc.vue.cx = N.but[0] * .8; sc.vue.cy = borne(N.but[1] + 1.6, 2.6, 7.4); sc.vue.cz = 1.7; cadrer(); return; }
    const av = etoilesDe[choix] || 0, neuf = gain & ~av; etoilesDe[choix] = av | gain; for (let i = 0; i < 24; i++) etoilesDe[i] ||= 0; ecrire('cling:etoiles', JSON.stringify(etoilesDe)); garder(total()); garde[choix] = copie(poses); setSt('end'); son.roule(null); at.choisir(null); const der = choix === 23, tout = NIVEAUX.every((_, i) => fait(i));
    panneau.innerHTML = `<div class="carte c-fin"><h2 class="phrase">${gain === 7 ? 'Parfait !' : tout && neuf ? 'Tout est réussi !' : ['Cling !', 'Bravo !', 'Dans la tasse !'][choix % 3]}</h2><div class="c-res">${ET.map((s, i) => `<i class="${gain >> i & 1 ? 'on' : (av >> i & 1) ? 'deja' : ''}" style="--i:${i}">${s}${i === 2 ? `<b>${N.peu}</b>` : ''}</i>`).join('')}</div>${rang()}<div class="go">${bouton('Space', der ? 'Bac libre' : 'Suivant', 'Espace', 1)}${bouton('KeyR', 'Rejouer', 'R')}${bouton('KeyC', 'Niveaux', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</div></div>`; [0, 1, 2].forEach(i => { if (gain >> i & 1) setTimeout(() => st === 'end' && son.etoile(i), 350 + i * 260); }); sc.vue.cx = N.but[0] * .8; sc.vue.cy = borne(N.but[1] + 1.6, 2.6, 7.4); sc.vue.cz = innerWidth < innerHeight ? 1.7 : 1.75; cadrer(); }
  function pause() { if (st !== 'play') return; setSt('pause'); son.roule(null); at.montrer(); panneau.innerHTML = `<div class="carte"><h2>Pause</h2><div class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${libre ? '' : bouton('KeyR', 'Recommencer', 'R')}${bouton('KeyC', 'Niveaux', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</div></div>`; }
  function reprendre() { if (st !== 'pause') return; panneau.innerHTML = ''; setSt('play'); last = performance.now(); at.montrer(); }

  /* ── Boucle ── */
  function step(dt, muet) {
    if (st === 'pause') { at.montrer(); return; } T += dt; let suivi = null;
    if (st === 'play') { if (ph === 'essai') simuler(dt, muet); else if (ph === 'fete' || ph === 'rate') { tFin += dt; simuler(dt, muet); if (ph === 'fete' && tFin > 1.75) { finir(); } else if (ph === 'rate' && tFin > 1.05) arreter(true); } else son.roule(null); }
    else if (st === 'intro' || st === 'end') { if (st === 'intro') { tFin += dt; if (tFin > 3.4 && J.M.billes.length < 4) { tFin = 0; J.lacher(); } } simuler(dt, true); }
    if (tJoie > 0 && (tJoie -= dt) <= 0 && sc.bete && ph !== 'fete' && st !== 'end') sc.bete.humeur(ph === 'essai' || st === 'intro' ? 'suit' : 'attend');
    const B = J?.M.billes.filter(b => !b.dort && !b.finie) || [], b = B.at(-1); if (b) suivi = b; const debout = innerWidth < innerHeight;
    if (st === 'play' && ph !== 'pose') { const fin = futur?.fin === 'gagne' && futur.t - J.M.t < 1.2 || ph === 'fete', z = fin ? (debout ? 1.9 : 1.7) : libre ? 1 : debout ? 1.42 : 1.16, X = ph === 'fete' ? N.but[0] : suivi ? suivi.x : sc.vue.cx, Y = ph === 'fete' ? N.but[1] + 1.2 : suivi ? suivi.y : sc.vue.cy, lx = LARG / 2 * (1 - 1 / z) + .3, ly = 5 * (1 - 1 / z) + .3; sc.vue.cz = z; sc.vue.cx = borne(X * .8, -lx, lx); sc.vue.cy = borne(Y, 5 - ly, 5 + ly); }
    if (st === 'intro') { sc.par.x = Math.sin(T * .22) * 1.6; sc.par.y = Math.sin(T * .17) * .8; } else { sc.par.x *= exp(-dt * 3); sc.par.y *= exp(-dt * 3); }
    const cx = suivi?.x ?? at.sel?.x ?? Math.sin(T * .5) * 3, cy = suivi?.y ?? at.sel?.y ?? 5 + Math.sin(T * .37) * 3; if (suivi && ph === 'essai' && !libre && futur?.fin === 'perdu') { const d = hypot(suivi.x - N.but[0], suivi.y - N.but[1] - .5); if (d < 2.4 && suivi.vy < 0 && !peur) { peur = 1; sc.bete.humeur('peur'); } } else peur = 0;
    sc.bete.vivre(dt, T, cx, cy); sc.clo?.vivre(dt, T); for (const m of [...sc.fixes, ...sc.L]) { m.vivre?.(m.s ||= {}, dt, T); if (m.s) m.s.choc = 0; m.g.updateMatrixWorld(); if (m.neuf) { m.neuf += dt * 5; const k = min(1, m.neuf - 1); m.tout.scale.setScalar(1); m.g.position.z = (1 - k) * 1.2; if (k >= 1) m.neuf = 0; } }
    if (ui.dataset.glisse && at.sel) { const m = sc.modeleDe(at.sel); if (m) m.g.position.z = .35; } else if (at.sel) { const m = sc.modeleDe(at.sel); if (m && !m.neuf) m.g.position.z *= exp(-dt * 14); }
    const k = 1 - exp(-dt * 6); let bouge = 0; for (const q in but) { const d = but[q] - cadre[q]; if (abs(d) > .5) { cadre[q] += d * k; bouge = 1; } else cadre[q] = but[q]; } if (bouge) sc.viser(cadre); if (st === 'play' && ph === 'pose' && (bouge || abs(sc.vue.z - sc.vue.cz) > .001 || abs(sc.vue.y - sc.vue.cy) > .003 || abs(sc.vue.x - sc.vue.cx) > .003)) at.montrer();
  }
  let peur = 0, tour = 0;
  const finesse = creerFinesse(k => sc.affiner(k));
  function loop(t) { raf = requestAnimationFrame(loop); const raw = min(.05, max(0, (t - last) / 1000)); last = t; step(raw); son.vivre(st === 'play' ? (ph === 'pose' ? 'pose' : 'essai') : st); sc.rendre(raw, st !== 'pause' && (ph !== 'pose' || st !== 'play' || ui.dataset.glisse || ++tour % 4 === 0));
    finesse.image(t, st !== 'load' && st !== 'pause'); }

  /* ── Clavier ── */
  const quitter = () => { if (over) return; over = true; garder(total()); done({ score: total() }); };
  const kd = e => {
    const c = e.code; if (st === 'load') return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(c) && (st === 'play' || c !== 'Tab')) e.preventDefault();
    if (st === 'play') {
      if (c === 'Space' && !e.repeat) { if (ph === 'pose') lancer(); else if (ph === 'essai') { if (libre) { if (J.M.billes.length < 14) J.lacher(); else son.non(); } else arreter(false); } return; } if (ph === 'pose' && at.clavier(e)) { dessinCoins(); return; } if (e.repeat) return;
      if (c === 'KeyP' || c === 'Escape') pause(); else if (c === 'KeyR') { if (ph === 'pose') { if (poses.length) { at.noter(); poses.length = 0; at.choisir(null); son.range(); atelierJeu.change(1); at.montrer(); } } else if (ph === 'essai') arreter(false); } else if (ph === 'pose' && c === 'KeyZ') { at.annuler(); dessinCoins(); } else if (ph === 'pose' && c === 'KeyI' && aide()) { if (at.conseil) at.conseil = null; else chercherConseil(); coinsCle = ''; dessinCoins(); }
      else if (libre && ph === 'pose' && c === 'KeyB') { N.bille = SUITE[(SUITE.indexOf(N.bille) + 1) % 4]; son.choc('bille', 6, N.bille); sc.ouvrir(N, espece); atelierJeu.change(0); at.montrer(); } else if (libre && ph === 'pose' && c === 'KeyL') { N.lieu = LIEUX[(LIEUX.findIndex(l => l.id === N.lieu) + 1) % 4].id; sc.ouvrir(N, espece); son.air(N.lieu); atelierJeu.change(0); at.montrer(); pop(LIEUX.find(l => l.id === N.lieu).nom); } return;
    } if (e.repeat) return;
    if (c === 'Space' || c === 'Enter') { if (st === 'intro') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } else if (st === 'end') { if (libre) bac(); else if (choix === 23) bac(); else begin(choix + 1); } } else if (c === 'KeyB' && st === 'intro') bac(); else if (c === 'KeyR' && st === 'pause' && !libre) { garde[choix] = null; begin(choix); } else if (c === 'KeyR' && st === 'end') { if (libre) { bac(); lancer(); } else begin(choix); } else if (c === 'KeyC' && st !== 'intro') accueil(); else if (c === 'KeyP' && st === 'pause') reprendre(); else if (c === 'Escape') quitter();
    else if (st === 'intro' && /^(Digit|Numpad)[1-3]$/.test(c)) regler(+c.at(-1) - 1);
    else if (st === 'intro' && /^Arrow/.test(c)) viser(choix + { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -6, ArrowDown: 6 }[c]);
  }; addEventListener('keydown', kd);
  const taille = () => { if (!sc) return; cadrer(true); at?.montrer(); }; addEventListener('resize', taille);

  setTimeout(() => { if (dead) return; sc = creerScene(scene, tactile); sc.teinte = +lire('cling:teinte') || 0; at = creerAtelier(ui, sc, atelierJeu); accueil(); cadrer(true); document.fonts?.ready.then(() => { if (dead) return; step(.016, true); sc.rendre(.016, true); preparerMatieres(sc.R, sc.S, sc.cam); $('.charge').remove(); last = performance.now(); raf = requestAnimationFrame(loop); }); }, 30);
  return {
    etat: () => st, bilan: () => ({ score: total(), choix: st === 'intro' || libre ? (libre ? 'Bac libre' : undefined) : `${LIEUX.find(l => l.id === N?.lieu)?.nom}, ${MODES[mode][0]}`, gagne: st === 'end', libre: libre || undefined }), pause, reprendre, sonNeuf() { son.air(N?.lieu || 'chambre'); },
    destroy() { dead = true; cancelAnimationFrame(raf); son.arreter(); at?.destroy(); removeEventListener('keydown', kd); removeEventListener('resize', taille); sc?.destroy(); },
    dbg: {
      releve: () => { J.M.billes.length = 0; sc.synchro(); return sc.releve(NIVEAUX); }, // pour la version Rust (outils/scene-test/vivant/relever.mjs)
      vis, begin, bac, accueil, lancer, get st() { return st; }, get ph() { return ph; }, get sc() { return sc; }, get at() { return at; }, get N() { return N; }, get J() { return J; }, get poses() { return poses; }, get essais() { return essais; }, set essais(v) { essais = v; dessinCoins(); }, get dpr() { return sc.R.getPixelRatio(); }, get ms() { return finesse.ms; }, NIVEAUX,
      stop() { cancelAnimationFrame(raf); }, go() { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
      // pose le montage enregistré numéro j ; sim(secondes) avance sans attendre
      montage(j = 0) { poses.splice(0, poses.length, ...copie(N.sols[j])); atelierJeu.change(1); at.montrer(); }, sim(s) { cancelAnimationFrame(raf); const cx = audio.ctx; audio.ctx = null; for (let i = 0; i < s * 60; i++) step(1 / 60, true); audio.ctx = cx; sc.vue.x = sc.vue.cx; sc.vue.y = sc.vue.cy; sc.vue.z = sc.vue.cz; sc.rendre(1 / 60, true); return { st, ph, fin: J?.fin, t: J?.M.t, billes: J?.M.billes.map(b => [b.x, b.y]) }; }, regler,
    },
  };
}
