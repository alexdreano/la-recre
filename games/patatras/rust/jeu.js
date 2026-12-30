// Patatras dans le moteur Rust : règles, animal et image viennent de moteur_bg.wasm (outils/scene-test/patatras), le parc de parc.bin, l'animal du jour de son propre fichier. Ici : fiches, tableau de bord, touches, sons. Même contrat et mêmes écrans que ../jeu.js, qui prend le relais sans WebGPU.
import { audio, lire, ecrire } from '../son.js';
import { creerMusique, creerBruits } from '../musique.js';
import { E, bouton, tactile as doigt } from '../cadre.js';
import { creerFinesse } from '../../../commun/rendu/finesse.js';
import { charger, avance, journal, jalon, guetter } from '../../../commun/rendu/moteur.js';
const MOMENTS = ['matin', 'couchant', 'soir'], ANIMAUX = ['renard', 'lapin', 'roux', 'raton', 'ours'], MOTS = ['Patatras !', 'Oups !', 'Badaboum !', 'Boing !', 'Flip pas fini !', 'Mal réceptionné !'], MODES = ['ground', 'air', 'grind', 'bail'];
const nf = v => Math.round(v).toLocaleString('fr-FR'), adresse = new URLSearchParams(location.search);
const PL = '<svg viewBox="0 0 32 32"><g transform="rotate(-24 16 16)"><path d="M3 12.500q2.500 3.500 6 3.500h14q3.500 0 6-3.500" fill="none" stroke="#ffb36a" stroke-width="4.200" stroke-linecap="round"/><path d="M4.500 12.200q2 2 4.500 2h14q2.500 0 4.500-2" fill="none" stroke="#ffe0b0" stroke-width="1.300" stroke-linecap="round"/><circle cx="10" cy="21" r="3.300" fill="#5cd0b4"/><circle cx="22" cy="21" r="3.300" fill="#5cd0b4"/><circle cx="9.300" cy="20.200" r="1.100" fill="#fff"/><circle cx="21.300" cy="20.200" r="1.100" fill="#fff"/></g></svg>', ET = '<svg viewBox="0 0 32 32"><path d="M16 3.500l3.700 7.800 8.500 1.100-6.200 5.900 1.600 8.500L16 22.700l-7.600 4.100L10 18.300l-6.200-5.900 8.500-1.100z" fill="#ffc94f" stroke="#e8963c" stroke-width="1.500" stroke-linejoin="round"/><path d="M12.500 12.500l-3.800.600" stroke="#fff3cf" stroke-width="1.800" stroke-linecap="round"/></svg>';
const CIELS = { matin: ['Matin', '<circle cx="24" cy="25" r="8" fill="#fff3c4"/><path d="M7 37q3-9 11-6 4-6 11-1 9-2 12 7z" fill="#fff"/>'], couchant: ['Couchant', '<circle cx="24" cy="29" r="10" fill="#fff0c0"/><path d="M0 34q12-6 24-1t24-1v16H0z" fill="#7a4fa0"/>'], soir: ['Soir', '<path d="M29 10a11 11 0 1 0 8 17A12 12 0 0 1 29 10z" fill="#fff0c0"/><circle cx="12" cy="14" r="1.600" fill="#fff"/><circle cx="38" cy="38" r="1.400" fill="#fff"/><circle cx="14" cy="37" r="3" fill="#ff9f6a"/>'] };
const taille = (l, h, q = 1) => { const r = Math.min(devicePixelRatio, doigt ? 1.75 : 2, Math.sqrt((doigt ? 1.2e6 : 3.1e6) / (l * h))) * q; return [Math.max(1, Math.floor(l * r)), Math.max(1, Math.floor(h * r))]; };

// charge tout et dessine une première image : un appareil qui n'y arrive pas se voit ici, avant la partie. Rend la fonction `start` du jeu
export async function preparer(root = document.querySelector('#scene')) {
  if (!navigator.gpu) throw new Error('pas de WebGPU'); const attente = E('jeu skate', '<div class="charge">On sort la planche…</div>'); root.append(attente); const toile = document.createElement('canvas'); root.prepend(toile); [toile.width, toile.height] = taille(root.clientWidth || innerWidth, root.clientHeight || innerHeight);
  // le couchant d'abord, puis chaque visite a son heure
  const moment = (1 + (+lire('skate:moment') || 0)) % 3, animal = ANIMAUX.includes(adresse.get('animal')) ? adresse.get('animal') : ANIMAUX[Math.random() * ANIMAUX.length | 0]; let lent;
  try {
    const dire = () => { const { faits, tous } = avance(); attente.firstElementChild.textContent = 'Première visite : on installe le parc…' + (tous ? ` ${faits} sur ${tous}` : ''); lent = setTimeout(dire, 500); }; lent = setTimeout(dire, 6000);
    const perte = new Promise((_, non) => guetter(non)), ouvrir = async () => { const j = await charger(toile, { moteur: () => import('./moteur.js'), fichier: ['parc', animal].map(n => new URL(`${n}.bin`, import.meta.url)) }); j.moment(moment, true); j.avancer(0, 0); j.dessiner(); jalon('image demandée'); await new Promise(requestAnimationFrame); if (j.perdue) throw new Error(j.perdue); return j; };
    const j = await Promise.race([ouvrir(), perte]); ecrire('skate:moment', String(moment)); return (r, o) => start(r, o, j, toile, moment);
  } catch (e) { toile.remove(); throw new Error(`${e?.message || e} ${journal()}`, { cause: e }); } finally { guetter(null); clearTimeout(lent); attente.remove(); }
}

function start(root, { best = 0, garder, tactile, done }, moteur, toile, heure0) {
  const ui = E('jeu skate', `<div class="sk-tab"><div class="capsule sk-score">${PL}<b>0</b></div><div class="capsule sk-rec">${ET}<b></b></div></div><div class="sk-combo"><div class="sk-fig"></div><b class="capsule"></b></div><div class="sk-pop"></div><div class="sk-tip"></div><div class="panneau"></div>`);
  root.append(ui); const $ = s => ui.querySelector(s), scEl = $('.sk-score b'), recEl = $('.sk-rec'), comboEl = $('.sk-combo'), figEl = $('.sk-fig'), ptsEl = $('.sk-combo>b'), panel = $('.panneau'), popEl = $('.sk-pop'), tipEl = $('.sk-tip');
  let st = 'load', raf = 0, last = 0, fini = false, record = best, lecon = lire('skate:lecon') ? 9 : 0, vu = 0, fin = 0, moment = heure0, tenues = 0, neuves = 0, tip = '', dalle = 0, T = moteur.tableau(), q = 1, aTailler = true;
  const mus = creerMusique(), bru = creerBruits(), vis = {}, setSt = s => { st = s; ui.dataset.st = s; }; mus.air(MOMENTS[moment]); bru.ton(MOMENTS[moment]);
  const L = 1, R = 2, U = 4, D = 8, J = 16, G = 32, F = 64, mode = () => MODES[T[0]];
  const hud = () => { scEl.textContent = nf(vu); recEl.hidden = !record; recEl.lastChild.textContent = nf(record); }, pop = (t, c = '') => { const e = E('p ' + c, t); popEl.replaceChildren(e); setTimeout(() => e.remove(), 1700); }, rebond = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };

  /* ── Enchaînements ── */
  const vider = () => { clearTimeout(fin); comboEl.className = 'sk-combo'; figEl.replaceChildren(); ptsEl.textContent = ''; }, compter = () => { ptsEl.innerHTML = `${nf(T[2])}${T[3] > 1 ? `<i>× ${T[3]}</i>` : ''}`; }, fermer = c => { comboEl.className = 'sk-combo on ' + c; clearTimeout(fin); fin = setTimeout(vider, c === 'perdu' ? 650 : 1250); };
  function figure(nom, n) { if (n === 1) vider(); const e = E('fig', nom, 'span'); e.style.setProperty('--n', n % 5); figEl.append(e); while (figEl.children.length > (innerWidth < 600 ? 3 : 5)) figEl.firstChild.remove(); comboEl.classList.add('on'); compter(); rebond(ptsEl, 'saute'); bru.figure(n); }
  function gagne(n, v) { bru.gagne(n, v); if (v > record) { if (record && v >= 1000) { pop('Record !<small>Ton meilleur enchaînement</small>', 'good'); bru.record(); } record = Math.round(v); garder(record); rebond(recEl, 'saute'); } ptsEl.textContent = `+${nf(v)}`; fermer('gagne'); rebond(scEl.parentNode, 'saute'); hud(); }

  /* ── Premières minutes : une aide à la fois, puis plus rien ── */
  const kb = (touche, doigt_) => `<kbd>${tactile ? doigt_ : touche}</kbd>`, LECONS = [tactile ? 'Pose ton pouce à gauche pour avancer' : '<kbd>↑</kbd> pour pousser', `${kb('Espace', 'Sauter')} maintiens, puis lâche pour sauter`, `Saute, puis ${kb('F', 'Flip')} en l'air`, 'Saute sur une barre : la planche accroche toute seule'];
  const apprendre = n => { lecon = n; if (n >= LECONS.length) ecrire('skate:lecon', '1'); };

  /* ── Ce que le moteur dit avoir vu devient sons et mots ── */
  const FAITS = {
    saut(c) { bru.pop(c); if (lecon === 1) apprendre(2); }, envol() { bru.envol(); }, pose(k) { bru.pose(k); }, pousse() { bru.pousse(); }, saisie() { bru.saisie(); }, flip() { bru.flip(); if (lecon === 2) apprendre(3); }, accroche(b) { bru.accroche(b); if (lecon === 3) apprendre(4); },
    choc(f) { bru.choc(f); }, chute(m) { bru.chute(); pop(MOTS[m], 'bad'); }, rebond(f) { bru.rebond(f); }, planche() { bru.joint(6, true); }, debout() { bru.debout(); }, figure, gagne, perdu() { fermer('perdu'); }, retour() { const v = E('sk-voile'); ui.append(v); setTimeout(() => v.remove(), 700); },
  };
  function image(dt) {
    if (st === 'pause') return; dt = Math.min(.05, dt); moteur.avancer(dt, tenues | neuves); neuves = 0; T = moteur.tableau(); const ici = st === 'play', m = mode(), s = T[4]; for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x);
    const sol = ici && m === 'ground', bois = T[8] < .998 || T[9] > .02; bru.fond(sol ? Math.min(1, s / 8) : 0, ici && m === 'grind' ? 1 : 0, s, ici ? m === 'air' ? 1 : Math.max(0, s - 6) / 6 : 0, bois);
    if (sol) { const pas = bois ? .9 : 3, d = Math.floor(T[5] / pas) * 97 + Math.floor(T[7] / pas); if (d !== dalle && s > .8) bru.joint(s, bois); dalle = d; } if (ici && m === 'grind' && T[3] && Math.random() < .2) compter();
    if (lecon === 0 && ici && s > 3) apprendre(1); const t = !ici || m === 'bail' ? '' : LECONS[lecon] || ''; if (t !== tip) { tip = t; tipEl.innerHTML = t; }
    if (ici && vu !== T[1]) { vu += (T[1] - vu) * (1 - Math.exp(-dt * 7)); if (T[1] - vu < 1) vu = T[1]; scEl.textContent = nf(vu); }
  }
  const mesurer = () => { const [l, h] = taille(root.clientWidth || innerWidth, root.clientHeight || innerHeight, q); if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; moteur.tailler(l, h); } }, finesse = creerFinesse(k => { q = k; aTailler = true; }), retailler = () => { aTailler = true; }; addEventListener('resize', retailler);
  function boucle(t) {
    raf = requestAnimationFrame(boucle); const dt = Math.max(0, (t - last) / 1000); last = t; mus.vivre(st); if (st === 'pause' && !aTailler) return; // en pause, rien ne se calcule
    if (aTailler) { aTailler = false; mesurer(); if (st === 'pause') moteur.avancer(0, 0); } image(dt); moteur.dessiner(); finesse.image(t, st !== 'pause');
    if (moteur.perdue) { cancelAnimationFrame(raf); const f = () => document.hidden ? document.addEventListener('visibilitychange', f, { once: true }) : location.reload(); setTimeout(f, 300); } // la carte graphique a oublié la scène (téléphone en veille)
  }

  /* ── Écrans ── */
  function choisirHeure(k) { moment = k; const m = MOMENTS[k]; moteur.moment(k, false); mus.air(m); bru.ton(m); for (const b of panel.querySelectorAll('.sk-ciel button')) b.classList.toggle('on', b.dataset.m === m); ecrire('skate:moment', String(k)); }
  function accueil() {
    tenues = 0; hud(); setSt('intro'); const D = tactile ? [['Joystick', 'avancer, tourner'], ['<kbd>Sauter</kbd>', 'maintiens, puis lâche'], ['<kbd>Flip</kbd><kbd>Grab</kbd>', 'des figures en l\'air']] : [['<kbd>↑</kbd><kbd>↓</kbd>', 'pousser, freiner'], ['<kbd>←</kbd><kbd>→</kbd>', 'tourner, tournoyer en l\'air'], ['<kbd>Espace</kbd>', 'maintiens, puis lâche pour sauter'], ['<kbd>F</kbd><kbd>G</kbd>', 'en l\'air : flip, attraper la planche']];
    panel.replaceChildren(E('carte', `<h2>Patatras</h2><div class="sk-ciel">${MOMENTS.map((m, i) => `<button type="button" data-m="${m}" data-touche="Digit${i + 1}" class="${i === moment ? 'on' : ''}"><svg viewBox="0 0 48 48" aria-hidden="true">${CIELS[m][1]}</svg><span>${CIELS[m][0]}</span></button>`).join('')}</div><dl>${D.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${record ? `<p class="record">Meilleur enchaînement : ${nf(record)}</p>` : ''}<p class="go">${bouton('Space', 'Jouer', 'Espace', 1)}</p>`));
  }
  function commencer() { audio.unlock(); moteur.commencer(); T = moteur.tableau(); vu = 0; vider(); hud(); tenues = neuves = 0; setSt('play'); panel.replaceChildren(); }
  function pause() { if (st !== 'play') return; setSt('pause'); moteur.pause(true); tenues = neuves = 0; bru.fond(0, 0, 0, 0); panel.replaceChildren(E('carte', `<h2>Pause</h2><p>${nf(T[1])} points</p>${record ? `<p class="record">Meilleur enchaînement : ${nf(record)}</p>` : ''}<p class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${bouton('KeyR', 'Revenir au départ', 'R')}${bouton('Escape', 'La Récré', 'Échap')}</p>`)); }
  function reprendre() { setSt('play'); moteur.pause(false); panel.replaceChildren(); last = performance.now(); }
  const depart = () => { vider(); moteur.revenir(); }, quitter = () => { if (fini) return; fini = true; const n = T[3], v = T[2] * n; if (n && v > record) garder(Math.round(v)); moteur.encaisser(); T = moteur.tableau(); setSt('over'); mus.arreter(); bru.couper(); done({}); };

  /* ── Touches ── */
  const MAP = { ArrowLeft: L, KeyA: L, ArrowRight: R, KeyD: R, ArrowUp: U, KeyW: U, ArrowDown: D, KeyS: D, Space: J, KeyG: G, KeyF: F, KeyX: F };
  const kd = e => {
    const c = e.code; if (c === 'Space' || c.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return;
    if (st === 'play') { if (MAP[c]) { tenues |= MAP[c]; neuves |= MAP[c]; } else if (c === 'Escape' || c === 'KeyP') pause(); else if (c === 'KeyR') depart(); return; }
    if (c === 'Space' || c === 'Enter') { if (st === 'intro') { audio.unlock(); bru.clic(); commencer(); } else if (st === 'pause') reprendre(); }
    else if (st === 'intro' && /^(Digit|Numpad)[123]$/.test(c)) { choisirHeure(c.slice(-1) - 1); bru.choix(); }
    else if (st === 'pause' && c === 'KeyP') reprendre(); else if (st === 'pause' && c === 'KeyR') { reprendre(); depart(); }
    else if (c === 'Escape' && (st === 'intro' || st === 'pause')) quitter();
  }, ku = e => { tenues &= ~(MAP[e.code] || 0); };
  addEventListener('keydown', kd); addEventListener('keyup', ku); accueil(); last = performance.now(); raf = requestAnimationFrame(boucle);
  return {
    bilan: () => ({ score: Math.round(T[1]), choix: MOMENTS[moment], libre: true }), etat: () => st, pause, reprendre, sonNeuf() { bru.couper(); },
    destroy() { cancelAnimationFrame(raf); mus.arreter(); bru.couper(); removeEventListener('resize', retailler); removeEventListener('keydown', kd); removeEventListener('keyup', ku); ui.remove(); toile.remove(); },
    dbg: { vis, moteur, toile, begin: commencer, heure: m => choisirHeure(MOMENTS.indexOf(m)), image, get P() { return { m: mode(), p: [T[5], T[6], T[7]], v: T[4] }; }, get st() { return st; }, get T() { return T; }, stop() { cancelAnimationFrame(raf); }, go() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(boucle); }, sim(s, touches = U) { cancelAnimationFrame(raf); for (let i = 0; i < s * 60 && st === 'play'; i++) { tenues = typeof touches === 'function' ? touches(i, T) : touches; image(1 / 60); } tenues = 0; moteur.dessiner(); return { st, m: mode(), p: [T[5], T[6], T[7]].map(v => +v.toFixed(2)), v: +T[4].toFixed(2), score: Math.round(T[1]) }; } },
  };
}
