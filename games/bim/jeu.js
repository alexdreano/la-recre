// « Bim » : le déroulement. Règles, robots et image viennent de rust/ (source : outils/scene-test/bim). Ici : accueil, rencontre (règle montrée, décompte, duel, verdict), remise de la coupe, pause et interface.
import { E, bouton } from './cadre.js';
import { lire, ecrire, audio } from './son.js';
import { DUELS } from './duels.js';
import { creerMusique } from './musique.js';
import { TOUCHES, NOMS, lireTouches } from './commandes.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';
import { traduire } from '../../commun/rendu/moteur.js';

const IDS = Object.keys(DUELS), NIVEAUX = ['Facile', 'Moyen', 'Difficile'], ANIMAUX = { renard: 'Le renard', lapin: 'Le lapin', tamia: 'Le tamia', panda: 'Le panda', raton: 'Le raton laveur', neige: 'La panthère', koala: 'Le koala', roux: 'Le panda roux', ours: 'L’ours', chat: 'Le chat', souris: 'La souris', cochon: 'Le cochon' };
// tableau de bord : m manches à gagner, p points, c course, t temps
const BORD = { tambour: 'm', corde: 't', canards: 'pt', oreillers: 'm', sacs: 'c', chaise: 'm', lucioles: 'pt', tarte: 'm', luge: 'c', ballon: 'm', neige: 'c' };
const COUPE = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 7H3c0 6 2 9 7 9M25 7h4c0 6-2 9-7 9" fill="none" stroke="#e08a12" stroke-width="2.6"/><path d="M7 4h18v7c0 7-4 11-9 11S7 18 7 11z" fill="#ffc83a"/><path d="M11 7v4c0 4 1 6 3 8" fill="none" stroke="#fff3c0" stroke-width="2.6" stroke-linecap="round"/><path d="M13 21h6v4h4v4H9v-4h4z" fill="#e08a12"/></svg>', COCHE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l5 5L19.500 7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const NOMS_ANIMAUX = Object.keys(ANIMAUX), COTE = 128, DOSSIER = new URL('rust/', import.meta.url), VITRINE = ['tambour', 'tarte', 'ballon', 'chaise'], RIEN = { g: false, d: false };
export const preparer = async (root, tactile) => {
  // les portraits des capsules : une colonne par animal, une ligne par chapeau (pointu, haut, nœud) et par camp
  const planche = new Image(); planche.src = new URL('img/portraits.webp', import.meta.url); const densite = tactile ? 1.75 : 2;
  const [s] = await Promise.all([ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: DOSSIER, tactile, densite, lieu: 'fete' }), planche.decode().catch(() => { })]); return (r, o) => start(r, o, { ...s, planche, densite });
};

function start(root, { best, garder, tactile, done }, { moteur, toile, planche, densite }) {
  const P = new URLSearchParams(location.search), vis = {};
  const joueur = i => `<div class="capsule cap j${i}"><span class="tete"></span><b></b><span class="pions"></span><span class="coupes"></span></div>`;
  const moitie = k => `<section class="vue v${k}"><div class="bord">${joueur(0)}<div class="centre"><div class="capsule temps"><svg viewBox="0 0 24 24"><circle cx="12" cy="13.500" r="8.500" fill="#fff"/><path d="M12 9v5l3 2" fill="none" stroke="#4a1f4f" stroke-width="2.400" stroke-linecap="round"/><path d="M9 2.500h6" stroke="#ffc83a" stroke-width="3" stroke-linecap="round"/></svg><b></b></div><div class="course"><i class="c0"></i><i class="c1"></i></div></div>${joueur(1)}</div><div class="regle"></div><div class="annonce"></div></section>`;
  const ui = E('jeu bim', `${moitie(0)}${moitie(1)}<div class="mi"></div><div class="panneau"></div><div class="rideau"></div>`); root.append(ui); ui.dataset.st = 'load';
  const $ = s => ui.querySelector(s), $$ = s => [...ui.querySelectorAll(s)], panel = $('.panneau'), rideau = $('.rideau'), tenues = new Set();
  const son = creerMusique(), M = { get w() { return root.clientWidth || innerWidth; }, get h() { return root.clientHeight || innerHeight; } };
  // ce que dit le moteur, à chaque image : duel, points, but, temps, durée, fini, gagnant, chemins, étape de la coupe, boutons des robots
  let B = moteur.tableau(), equipe = [0, 1, 0, 0], repos = 0, fige = false; const lireB = () => { B = moteur.tableau(); }, idDuel = () => IDS[B[0]] || 'coupe', fini = () => B[6] > 0;

  /* ── Les lieux : la fête vient avec le jeu, les autres pendant qu'on lit l'accueil ── */
  const lieux = {}, telecharger = n => lieux[n] ||= fetch(new URL(`${n}-${tactile ? 'leger' : 'complet'}.bin`, DOSSIER)).then(r => { if (!r.ok) throw new Error(`${n} : ${r.status}`); return r.arrayBuffer(); }).catch(e => { delete lieux[n]; throw e; });
  const enAvance = async () => { for (const n of new Set(IDS.map(d => DUELS[d].lieu))) if (!mort && !moteur.dans(n)) await telecharger(n).catch(() => { }); };
  let joint = null; const joindre = async n => { try { const o = new Uint8Array(await telecharger(n)); if (mort) return; vue.arreter(); await traduire(() => moteur.joindre(o)); delete lieux[n]; } finally { joint = null; if (!mort && !fige) vue.partir(); } };
  // ouvre un duel : tout de suite si son lieu est là, sinon dès qu'il est arrivé
  const monter = (d, suite) => { const n = DUELS[d].lieu, f = () => { if (mort) return; moteur.duel(d, -1); repos = 0; lireB(); suite?.(); }; return moteur.dans(n) ? f() : (joint = joindre(n)).then(f); };
  let st = 'load', ph = '', t = 0, tp = 0, mort = false, choix = 0, record = best;
  // réglages gardés d'une fois sur l'autre
  const R = { duo: lire('bim:deux') === '1', niv: Math.min(2, Math.max(0, +(lire('bim:niveau') ?? 0) || 0)), but: lire('bim:but') === '5' ? 5 : 3 };
  // la rencontre : v victoires, bonus : le prochain duel compte double, seul : un duel choisi
  let N = { v: [0, 0], bonus: 0, seul: null, suite: [], duo: false, niv: 0, but: 3, n: 0 }, pret = [false, false], serie = Math.max(0, +lire('bim:serie') || 0);
  const face = () => N.duo && tactile && M.h > M.w && (st === 'play' || st === 'pause'), setSt = s => { st = s; ui.dataset.st = s; }, phase = p => { ph = p; tp = 0; ui.dataset.ph = p; };
  const nom = i => ANIMAUX[NOMS_ANIMAUX[equipe[i]]], tirerEquipe = () => { equipe = [...moteur.equipe(P.get('animal') || '', P.get('autre') || '')]; };

  /* ── Tableau de bord ── */
  const tete = i => { const q = document.createElement('canvas'); q.width = q.height = COTE; if (planche.naturalWidth) q.getContext('2d').drawImage(planche, equipe[i] * COTE, (equipe[i + 2] * 2 + i) * COTE, COTE, COTE, 0, 0, COTE, COTE); return q; };
  const tetes = () => $$('.cap').forEach(c => c.querySelector('.tete').replaceChildren(tete(+c.classList.contains('j1'))));
  let vuPts = ''; function bord(force) {
    const id = idDuel(), b = BORD[id] || '', pts = [B[1], B[2]]; if (id === 'coupe') return; const cle = pts.join() + N.v.join() + id; if (force || cle !== vuPts) { vuPts = cle; ui.dataset.bord = b; $$('.cap').forEach(c => { const i = +c.classList.contains('j1'), n = c.querySelector('b'), v = b.includes('p') ? String(pts[i]) : ''; if (n.textContent !== v) { n.textContent = v; n.classList.remove('hop'); void n.offsetWidth; n.classList.add('hop'); } c.querySelector('.pions').innerHTML = b === 'm' ? Array.from({ length: B[3] }, (_, k) => `<i class="${k < pts[i] ? 'on' : ''}"></i>`).join('') : ''; c.querySelector('.coupes').innerHTML = N.seul ? '' : Array.from({ length: N.but }, (_, k) => `<u class="${k < N.v[i] ? 'on' : ''}">${COUPE}</u>`).join(''); }); }
    if (b.includes('t')) { const s = String(Math.max(0, Math.ceil(B[5] - B[4]))); for (const e of $$('.temps b')) if (e.textContent !== s) { e.textContent = s; e.parentNode.classList.toggle('vite', +s < 6 && ph === 'duel'); } } if (b === 'c') [0, 1].forEach(i => { for (const e of $$('.c' + i)) e.style.left = B[8 + i] * 100 + '%'; });
  }
  const annonce = (h, cls = '', deux) => $$('.annonce').forEach((a, k) => { a.innerHTML = h || deux ? `<div class="mot ${cls}">${deux ? deux[k] : h}</div>` : ''; });

  /* ── Une rencontre ── */
  const melange = L => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // le prochain duel : jamais deux fois de suite, et de préférence dans un autre lieu
  function tirer() { if (N.seul) return N.seul; if (!N.suite.length) N.suite = melange(IDS); const d = N.dernier, k = Math.max(0, N.suite.findIndex(x => !d || (x !== d && DUELS[x].lieu !== DUELS[d].lieu))); return N.dernier = N.suite.splice(k, 1)[0]; }
  function commencer(seul = null, meme = false) { audio.unlock(); N = { v: seul && meme ? N.v : [0, 0], bonus: 0, seul, suite: [], dernier: null, duo: R.duo, niv: R.niv, but: R.but, n: 0 }; ui.classList.toggle('deux', N.duo); ui.classList.toggle('unduel', !!seul); fermer(() => { if (!meme) tirerEquipe(); return ouvrir(tirer()); }); panel.replaceChildren(); setSt('play'); phase('rideau'); }
  let ferme = 0, apres = null; function fermer(f) { apres = f; ferme = 1; rideau.className = 'rideau ferme'; son.bruit('rideau'); }
  // un lieu qui ne vient pas (réseau perdu) : on reste à la fête, toujours là
  const ouvrir = async d => { try { await monter(d, () => montrer(d)); } catch (e) { console.warn(e); const s = N.dernier = melange(VITRINE)[0]; if (N.seul) N.seul = s; monter(s, () => montrer(s)); } };
  function montrer(d) { if (!N.n++) tetes(); pret = [false, false]; tenues.clear(); annonce(''); $$('.regle').forEach((r, k) => { const D = DUELS[d], qui = i => `<div class="qui j${i}">${tactile ? '' : `<span class="touches">${touches(i, D)}</span>`}<span class="etat">${i && !N.duo ? 'Ordinateur' : 'Prêt ?'}</span><span class="coche">${COCHE}</span></div>`; r.innerHTML = `<div class="fiche"><h3>${D.nom}${N.bonus ? '<em>compte double</em>' : ''}</h3><p>${D.dit}</p><div class="quis">${qui(0)}${qui(1)}</div></div>`; }); son.lieu(DUELS[d].lieu); bord(true); phase('regle'); }
  // les deux côtés du clavier, avec ce que fait chaque touche
  const touches = (i, D) => D.b < 2 ? `<kbd data-k="d">${N.duo ? NOMS[i].d : i ? '' : 'Espace'}</kbd>${D.bt[0]}` : ['g', 'd'].map((k, n) => `<kbd data-k="${k}">${N.duo ? NOMS[i][k] : NOMS[1][k]}</kbd>${D.bt[n].length < 3 ? '' : D.bt[n]}`).join(' ');
  const boutons = i => i && !N.duo ? RIEN : lireTouches(tenues, i, !N.duo);
  let demo = [RIEN, RIEN];
  function verdict() { const g = B[7]; phase('verdict'); if (g >= 0) { N.v[g] += 1 + N.bonus; N.v[g] = Math.min(N.v[g], N.seul ? 99 : N.but); N.bonus = 0; } else if (!N.seul) N.bonus = 1; const moi = i => g < 0 ? 'Égalité !' : i === g ? 'Gagné !' : 'Perdu…'; if (N.duo && face()) annonce('', g < 0 ? '' : 'camp', [0, 1].map(moi)); else annonce(g < 0 ? 'Égalité !' + (N.seul ? '' : '<small>Le prochain compte double</small>') : N.duo ? nom(g) + ' gagne !' : moi(0), g < 0 ? '' : 'c' + g); son.bruit(g < 0 ? 'nul' : N.duo || !g ? 'gagne' : 'perdu'); bord(true); $$(`.cap.j${g}`).forEach(c => { c.classList.remove('fete'); void c.offsetWidth; c.classList.add('fete'); }); }
  function suite() { const w = N.v.findIndex(v => v >= N.but); if (N.seul) return finir(B[7]); if (w >= 0) { fermer(() => { N.gagnant = w; moteur.coupe(w); lireB(); annonce(''); son.lieu('coupe'); phase('coupe'); ui.dataset.bord = ''; }); phase('rideau'); return; } fermer(() => ouvrir(tirer())); phase('rideau'); }
  function finir(w) { N.gagnant = w; const seul = !N.duo; let rec = false; if (!N.seul && seul) { serie = w === 0 ? serie + 1 : 0; ecrire('bim:serie', String(serie)); if (serie > record) { record = serie; garder(serie); rec = true; } } annonce(''); setSt('end'); phase('fin');
    const c = E('carte', `<h2 class="phrase">${w < 0 ? 'Égalité !' : seul ? w ? 'Presque !' : 'Gagné !' : nom(w) + ' gagne !'}</h2><div class="res"><span></span><b>${N.v[0]} – ${N.v[1]}</b><span></span></div>${!N.seul && seul ? `<p class="record">${rec ? 'Nouveau record : ' : serie ? 'Coupes d’affilée : ' : record ? 'Ton record : ' : ''}${rec || serie ? serie : record || ''}</p>` : ''}<p class="go">${bouton('Space', N.seul || N.duo ? 'Revanche' : 'Rejouer', 'Espace', 1)}${bouton('KeyC', N.seul ? 'Autre duel' : 'Changer', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</p>`); c.querySelectorAll('.res span').forEach((s, i) => s.append(tete(i))); panel.replaceChildren(c); }

  /* ── Les fiches ── */
  let premier = true; function accueil() { setSt('intro'); phase('vitrine'); ui.classList.remove('deux'); N.duo = false; annonce(''); $$('.regle').forEach(r => r.replaceChildren()); if (premier || !VITRINE.includes(idDuel())) { const f = premier && P.get('fond'); premier = false; monter(DUELS[f] ? f : melange(VITRINE)[0]); } son.lieu('fete');
    const seg = (n, L, v) => `<div class="choix ${n}">${L.map((x, i) => `<button type="button" data-n="${n}" data-v="${i}"${i === v ? ' class="on"' : ''}>${x}</button>`).join('')}</div>`, c = E('carte', `<h2>Bim</h2>${seg('mode', ['Seul', 'À deux'], +R.duo)}${seg('niv', NIVEAUX, R.niv)}${seg('but', [`${COUPE}<span>3 victoires</span>`, `${COUPE}<span>5 victoires</span>`], +(R.but === 5))}${tactile ? '<p class="aide"></p>' : '<dl></dl>'}<p class="go">${bouton('Space', 'Jouer', 'Espace', 1)}${bouton('KeyC', 'Choisir un duel', 'C')}</p>`);
    const maj = () => { c.classList.toggle('a2', R.duo); c.querySelectorAll('.choix button').forEach(b => b.classList.toggle('on', +b.dataset.v === { mode: +R.duo, niv: R.niv, but: +(R.but === 5) }[b.dataset.n])); const a = c.querySelector('.aide'), d = c.querySelector('dl'), re = record ? `Ton record : ${record} coupe${record > 1 ? 's' : ''} d’affilée` : ''; if (a) a.textContent = R.duo ? 'Debout : face à face. Couché : côte à côte.' : re || 'Bats l’animal d’en face !'; else d.innerHTML = R.duo ? `<dt class="j0"><kbd>${NOMS[0].g}</kbd><kbd>${NOMS[0].d}</kbd></dt><dd>à gauche</dd><dt class="j1"><kbd>←</kbd><kbd>→</kbd></dt><dd>à droite</dd>` : `<dt><kbd>←</kbd><kbd>→</kbd><kbd>Espace</kbd></dt><dd>${re || 'pour jouer'}</dd>`; };
    c.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b) return; b.blur(); audio.unlock(); son.bruit('clic'); const v = +b.dataset.v; if (b.dataset.n === 'mode') { R.duo = !!v; ecrire('bim:deux', String(v)); } if (b.dataset.n === 'niv') { R.niv = v; ecrire('bim:niveau', String(v)); } if (b.dataset.n === 'but') { R.but = v ? 5 : 3; ecrire('bim:but', String(R.but)); } maj(); }); maj(); panel.replaceChildren(c); }
  function grille() { setSt('choix'); phase('vitrine'); ui.classList.remove('deux'); annonce(''); N.duo = false; $$('.regle').forEach(r => r.replaceChildren()); const c = E('carte grille', `<h2 class="phrase">Quel duel ?</h2><div class="tuiles">${IDS.map((d, i) => `<button type="button" data-i="${i}"><img src="img/${d}.jpg" alt="" width="240" height="160"><span>${DUELS[d].nom}</span></button>`).join('')}<button type="button" data-i="${IDS.length}" class="sort"><i>?</i><span>Au hasard</span></button></div><p class="go">${bouton('KeyC', 'Retour', 'C')}</p>`); const sel = () => c.querySelectorAll('.tuiles button').forEach((b, i) => b.classList.toggle('sel', i === choix && !tactile)); c.sel = sel; c.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; choix = +b.dataset.i; son.bruit('clic'); lancerDuel(); }); c.addEventListener('pointermove', e => { const b = e.target.closest?.('[data-i]'); if (b && +b.dataset.i !== choix) { choix = +b.dataset.i; sel(); } }); sel(); panel.replaceChildren(c); }
  const lancerDuel = () => commencer(IDS[choix] || IDS[Math.random() * IDS.length | 0]);
  function pause() { if (st !== 'play') return; setSt('pause'); tenues.clear(); son.pause(true); panel.replaceChildren(E('carte', `<h2>Pause</h2><p class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${bouton('KeyR', 'Recommencer', 'R')}${bouton('KeyC', 'Changer', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</p>`)); }
  function reprendre() { if (st !== 'pause') return; panel.replaceChildren(); setSt('play'); tenues.clear(); son.pause(false); if (ph === 'duel') { phase('decompte'); dit = 0; } vue.reprendre(); }

  /* ── Clavier ── */
  const JEU = new Set([...TOUCHES.flatMap(o => [...o.g, ...o.d]), 'Space']);
  function bas(e) { const k = e.code; if (mort) return; if (JEU.has(k) && !e.ctrlKey && !e.metaKey && !e.altKey) e.preventDefault(); if (e.repeat || e.ctrlKey || e.metaKey) return; if (st === 'play') { if (k === 'Escape' || k === 'KeyP') return pause(); if (ph === 'coupe') { if (tp > 2 && (k === 'Space' || k === 'Enter')) finir(N.gagnant); return; } tenues.add(k); if (ph === 'regle' && tp > .45) for (const i of [0, 1]) if (!pret[i] && (!i || N.duo)) { const b = lireTouches(new Set([k]), i, !N.duo); if (b.g || b.d) { pret[i] = true; son.bruit('pret', i); $$(`.qui.j${i}`).forEach(q => { q.classList.add('ok'); q.querySelector('.etat').textContent = 'Prêt !'; }); } } return; }
    if (st === 'load') return; const go = k === 'Space' || k === 'Enter' || k === 'NumpadEnter'; if (k === 'Escape') { return done({ score: record }); }
    if (st === 'intro') { if (go) commencer(); else if (k === 'KeyC') grille(); else if (k === 'ArrowLeft' || k === 'ArrowRight') panel.querySelector(`[data-n=mode][data-v="${+(k === 'ArrowRight')}"]`)?.click(); else if (!R.duo && (k === 'ArrowUp' || k === 'ArrowDown')) panel.querySelector(`[data-n=niv][data-v="${Math.max(0, Math.min(2, R.niv + (k === 'ArrowDown' ? 1 : -1)))}"]`)?.click(); }
    else if (st === 'choix') { if (go) lancerDuel(); else if (k === 'KeyC') { son.bruit('clic'); accueil(); } else { const co = Math.max(1, getComputedStyle(panel.querySelector('.tuiles')).gridTemplateColumns.split(' ').length), d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -co, ArrowDown: co }[k]; if (d) { choix = (choix + d + IDS.length + 1) % (IDS.length + 1); panel.firstChild.sel(); son.bruit('clic'); } } }
    else if (st === 'pause') { if (go || k === 'KeyP') reprendre(); else if (k === 'KeyR') { son.pause(false); commencer(N.seul); } else if (k === 'KeyC') { son.pause(false); N.seul ? grille() : accueil(); } }
    else if (st === 'end') { if (go || k === 'KeyR') commencer(N.seul, !!N.seul); else if (k === 'KeyC') N.seul ? grille() : accueil(); } }
  const haut = e => tenues.delete(e.code), lacher = () => tenues.clear(); addEventListener('keydown', bas); addEventListener('keyup', haut); addEventListener('blur', lacher);

  /* ── Boucle ── */
  // fait avancer le moteur : `marche`, le duel se joue ; a et b : −1 la personne, 0 à 2 un robot, 3 personne ; v : force des bruits
  let dit = 0;
  function avancer(dt, marche, a = 3, b = 3, v = 0) {
    const c = cadrage(); moteur.marges(!!c.duo, c.haut || 0, c.bas || 0, c.dx || 0, c.zoom || 1); moteur.conduire(marche, a, b); const m = marche && (a < 0 || b < 0) ? [0, 1].reduce((n, i) => { const e = boutons(i); return n | (e.g ? 1 : 0) << i * 2 | (e.d ? 2 : 0) << i * 2; }, 0) : 0; moteur.avancer(dt, m); lireB();
    for (const [, q, i, f, j, k, w] of JSON.parse(moteur.faits())) if (v) son.jeu(idDuel(), { q, i, f, j, k, n: k, v: w }, { o: [{ v: w }, { v: w }] }, v);
  }
  const rejouer = g => { repos = 0; moteur.rejouer(g); lireB(); };
  function pas(dt, robots) {
    t += dt; tp += dt; if (ferme && !joint) { ferme += dt * 2.6; if (ferme >= 2 && apres) { const f = apres, ouvre = () => { ferme = 2; rideau.className = 'rideau ouvre'; }, a = f(); apres = null; joint ? a.then(ouvre) : ouvre(); } else if (!apres && ferme >= 2.4) { ferme = 0; rideau.className = 'rideau'; } }
    if (ph === 'vitrine') { avancer(dt, true, 1, 1); if (fini() && (repos += dt) > 2.5) rejouer(-1); }
    else if (ph === 'regle') { avancer(dt, true, 1, 1, .3); demo = [0, 2].map(k => ({ g: !!B[11 + k], d: !!B[12 + k] })); if (fini() && (repos += dt) > 1.8) rejouer(-1); $$('.qui').forEach(q => { const e = demo[+q.classList.contains('j1')]; q.querySelectorAll('kbd').forEach(k => k.classList.toggle('on', q.querySelectorAll('kbd').length < 2 ? e.g || e.d : e[k.dataset.k])); }); if (pret[0] && (pret[1] || !N.duo)) { N.go = (N.go || 0) + dt; if (N.go > .45) { N.go = 0; rejouer(P.has('graine') ? +P.get('graine') : -1); demo = [RIEN, RIEN]; bord(true); phase('decompte'); dit = 0; } } }
    else if (ph === 'duel') { if (tp > .7 && $('.annonce').firstChild) annonce(''); const r = robots || (vis.robot ? [1, N.niv] : [-1, N.duo ? -1 : N.niv]); avancer(dt, true, ...r, 1); if (fini()) phase('attend'); }
    else avancer(dt, ph === 'fin');
    if (ph === 'decompte') { const n = Math.floor(tp / .62); if (n + 1 > dit) { dit = n + 1; if (n < 3) { annonce(3 - n, 'n'); son.bruit('compte', n); } else { annonce('Bim !', 'n go'); son.bruit('go'); phase('duel'); } } }
    else if (ph === 'attend') { if (tp > .75) verdict(); } else if (ph === 'verdict') { if (tp > 2.3) suite(); } else if (ph === 'coupe') { if (B[10] > (N.etape || 0)) { N.etape = B[10]; son.bruit(N.etape > 1 ? 'coupe' : 'toc'); } if (tp > 9) finir(N.gagnant); } if (ph !== 'coupe') N.etape = 0;
    if (st === 'play') bord();
  }
  // où regarder : la fiche prend un côté de l'écran hors partie ; les pastilles et le tableau de bord ont leur place pendant le duel
  function cadrage() { const hautE = M.h > M.w, o = {}; if (st === 'play' || st === 'pause') { const d = o.duo = face(); ui.classList.toggle('face', d); document.body.classList.toggle('face', d); if (d) { o.bas = .17; o.haut = .13; } else if (tactile) { if (hautE) o.zoom = .94; o.bas = hautE ? .2 : .06; o.haut = hautE ? .12 : .12; } else { o.haut = .1; o.bas = .02; } if (ph === 'regle' || ph === 'coupe' && !d) { if (ph === 'regle') o.haut = d ? .4 : hautE ? .3 : tactile ? .44 : .3; } if (ph === 'coupe') o.haut = o.bas = .04; } else { ui.classList.remove('face'); document.body.classList.remove('face'); if (hautE) { o.bas = st === 'choix' ? .6 : .5; o.haut = .06; } else { o.dx = st === 'choix' ? .3 : .2; } } return o; }
  // en pause, l'image n'est refaite que si l'écran change : les caméras vont alors droit à leur place
  function image(dt) { if (st === 'pause') { avancer(0, false); moteur.droit(); } else pas(dt); }

  // l'accès de test, sous les mêmes noms qu'avant : begin('tarte', { duo, niv }) ouvre un duel, à attendre (son lieu peut manquer) ; prets() passe la règle ; sim(secondes, [niveau, niveau]) joue avec des robots
  const voir = () => { moteur.droit(); moteur.dessiner(); }, T = { get id() { return idDuel(); }, get noms() { return [0, 1].map(i => NOMS_ANIMAUX[equipe[i]]); }, get D() { return idDuel() === 'coupe' ? null : { pts: [B[1], B[2]], but: B[3], t: B[4], duree: B[5], fini: fini(), gagnant: B[7] }; }, ouvrir: d => monter(d), rejouer: (g = -1) => rejouer(g), coupe: w => { moteur.coupe(w); lireB(); } };
  const dbg = { vis, pret: true, T, M, son, R, moteur, toile, get N() { return N; }, get ph() { return ph; }, get st() { return st; }, tenues,
    boutons: () => { const d = DUELS[idDuel()] || { b: 1, bt: [''] }, vu = ['regle', 'decompte', 'duel'].includes(ph) && !ferme; return { duo: N.duo, b: d.b, bt: d.bt, vu, pret: pret.map(p => p && ph === 'regle'), e: ph === 'regle' ? demo : [0, 1].map(boutons) }; },
    async begin(d = null, o = {}) { Object.assign(R, o); commencer(d); this.sim(.8); while (ph === 'rideau') { await joint; await new Promise(r => setTimeout(r)); } this.sim(.4); return idDuel(); }, prets() { pret = [true, true]; return this.sim(2.6); },
    sim(s, robots) { for (let i = 0, n = Math.round(s * 60); i < n && !joint; i++) if (st !== 'pause') pas(1 / 60, robots); if (!joint) voir(); return { st, ph, id: idDuel(), pts: [B[1], B[2]], t: B[4], v: N.v }; },
    voir, go() { fige = false; vue.partir(); }, stop() { fige = true; vue.arreter(); }, robot(oui = true) { vis.robot = oui; } };
  tirerEquipe(); accueil(); const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', densite, tactile }); vue.partir(); setTimeout(enAvance, 1500);
  return { etat: () => st, bilan: () => ({ score: N.seul ? undefined : N.v[0], choix: (N.duo ? 'deux' : NIVEAUX[N.niv].toLowerCase()), gagne: st === 'end' && !N.duo ? N.gagnant === 0 : undefined }), pause, reprendre, sonNeuf: () => son.neuf(), dbg, destroy() { mort = true; vue.detruire(); removeEventListener('keydown', bas); removeEventListener('keyup', haut); removeEventListener('blur', lacher); son.arret(); ui.remove(); } };
}
