// « Pfiou » : une petite flamme à porter de clairière en clairière jusqu'à la lune.
// Règles, déroulement et image viennent de rust/ (source : outils/scene-test/pfiou). Ici : fiches, tableau de bord, commandes, sons, sauvegarde.
import { audio, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { MONDES, CADEAUX, FAMILLES, POUVOIRS, GARDIENS, MISSIONS, VERS, TROC } from './textes.js';
import { apercu, UNPAS } from './apercus.js';
import { creerSons } from './musique.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';
const { min, max, abs, floor, random } = Math, ANIMAUX = Object.keys(POUVOIRS), PAR_MONDE = 3, TOUR = MONDES.length * PAR_MONDE, DENSITE = 1.75, borne = (v, a, b) => max(a, min(b, v));
const SV = (d, v = 32) => `<svg viewBox="0 0 ${v} ${v}" aria-hidden="true">${d}</svg>`;
const FLAMME = SV('<path d="M16.500 2.500c1 5 8.500 9 8.500 17a9 9 0 0 1-18 .3c0-4 2.200-6 3.400-9 1.600 1 2.300 2.400 2.600 4 2.300-3 3.500-7.300 3.500-12.300z" fill="#ff8a3a"/><path d="M16.300 14c.8 3 4.200 4.600 4.200 8.300a4.500 4.500 0 0 1-9 0c0-3 3.400-4.600 4.800-8.300z" fill="#ffe58a"/>'), LAMPION = SV('<path d="M16 2v4M16 26v4" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/><path class="p" d="M11 6.500h10c5 3 6 6 6 9.500s-1 6.500-6 9.500H11c-5-3-6-6-6-9.500s1-6.500 6-9.500z"/><path d="M6.500 12h19M5.500 16h21M6.500 20h19" stroke="#0002" stroke-width="1.600"/><path d="M11 6.500h10M11 25.500h10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'), LUNE = SV('<circle cx="16" cy="16" r="12.500"/><circle cx="11.500" cy="11.500" r="2.500" fill="#0001"/><circle cx="21" cy="20" r="3" fill="#0001"/><path d="M10.500 16.500q1.500 1.500 3 0M18 16.500q1.500 1.500 3 0M14 21q2 1.500 4 0" fill="none" stroke="#5a4a7a" stroke-width="1.800" stroke-linecap="round"/>'), SABLIER = SV('<path d="M9 5h14M9 27h14M11 5c0 7 10 8 10 15.500V27M21 5c0 7-10 8-10 15.500V27" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>');
const GEL = { 6: 'un pas sur six compte double', 4: 'un pas sur quatre compte double', 2: 'un pas sur deux compte double', 1: 'chaque pas compte double, ou plus' }, AIDES = {
  pas: t => t ? 'Touche une case pour avancer. Un pas use 1 de flamme.' : 'Avance avec les flèches ou la souris. Un pas use 1 de flamme.', lampion: () => 'Allume les lampions : un lampion, un cadeau à choisir !', danger: () => 'Les cases qui bougent seront touchées à ton prochain pas.', arche: () => "Passe sous une arche avant que ta flamme s'éteigne." };
export const preparer = async (root, tactile) => { const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: DENSITE }); return (r, o) => start(r, o, s); };

function start(scene, { best, garder, tactile, done }, { moteur, toile }) {
  const ui = E('jeu pfiou', `<div class="pf-zone"></div><div class="pf-plaques"></div><div class="pf-nombres"></div><div class="pf-rouge"></div>
  <div class="pf-haut"><div class="capsule pf-flamme" role="img">${FLAMME}<b></b><span class="pf-jauge"><i></i><u></u></span></div><div class="capsule pf-lampions">${LAMPION.repeat(3)}</div></div>
  <div class="pf-chemin"></div><div class="pf-but" hidden></div><div class="pf-sac"></div><button type="button" class="capsule pf-attend" data-touche="Space" aria-label="Attendre un pas">${SABLIER}</button><div class="pf-aide"></div><div class="pf-pop"></div><div class="pf-voile"></div><div class="pf-choix" hidden></div><div class="panneau"></div>`);
  ui.dataset.st = 'load'; scene.append(ui); const $ = s => ui.querySelector(s), panneau = $('.panneau'), zone = $('.pf-zone'), nbEl = $('.pf-nombres'), flEl = $('.pf-flamme'), lampEl = $('.pf-lampions'), cheEl = $('.pf-chemin'), butEl = $('.pf-but'), sacEl = $('.pf-sac'), popEl = $('.pf-pop'), aideEl = $('.pf-aide'), voile = $('.pf-voile'), choixEl = $('.pf-choix'), plEl = $('.pf-plaques');
  // P : ce que le moteur dit de la partie ; T : son horloge
  let st = 'load', P = null, T = moteur.tableau(), dead = false, record = best, total = +lire('pfiou:lampions') || 0, choix = null, muet = false, plaques = [], aide = '', enPlus = 0; const vis = {}, son = creerSons(), vues = new Set((lire('pfiou:aides') || '').split(',')), attente = [];
  const setSt = s => { st = s; ui.dataset.st = s; }, dire = (n, ...a) => { if (!muet) son[n]?.(...a); }, apres = (t, f) => { attente.push({ t: T[0] + t, f }); }, suivre = () => { P = JSON.parse(moteur.partie()); }, unAnimal = () => { const L = ANIMAUX.filter(a => a !== lire('pfiou:animal')), a = L[floor(random() * L.length)]; ecrire('pfiou:animal', a); return a; }, graine = () => 1 + floor(random() * 1e6);
  const acquis = n => JSON.parse(moteur.constructor.acquis(n)); // ce qu'on connaît quand on a allumé n lampions : [cadeaux, flamme, palier d'avant, palier suivant ou 0]
  // la partie gardée, avec ses cadeaux en paires : leur ordre compte
  const enPaires = g => JSON.stringify({ ...g, dons: Object.entries(g.dons || {}), connus: g.connus || Object.keys(CADEAUX) });
  const lireGarde = () => { try { const g = JSON.parse(lire('pfiou:partie')); return g && Number.isInteger(g.n) && g.n > 0 && g.flamme > 0 && g.max > 0 && ANIMAUX.includes(g.animal) && Array.isArray(g.connus) && g.dons ? enPaires(g) : ''; } catch { return ''; } };
  const photo = k => new URL(`img/${k}.webp`, import.meta.url).href, img = k => `<img src="${photo(k)}" alt="">`, s1 = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`, dons = () => P.dons.filter(([, n]) => n > 0), don = k => P.dons.find(d => d[0] === k)?.[1] || 0;

  /* ── Petits mots ── */
  let calme = 0, aideT = 0; const pop = (t, ms = 2400) => { if (aideEl.firstChild) { if (T[0] < aideT + 2.5) vues.delete(aide); aideEl.replaceChildren(); } calme = ms > 3000 ? T[0] + ms / 1000 - .8 : 0; const p = E('p', t); p.style.animationDuration = ms + 'ms'; popEl.replaceChildren(p); };
  function aider(k) { if (vues.has(k) || T[0] < calme) return; vues.add(k); aideT = T[0]; if (!muet) ecrire('pfiou:aides', [...vues].filter(Boolean).join(',')); aide = k; aideEl.innerHTML = `<p>${AIDES[k](tactile)}</p>`; const n = ++enPlus; apres(6, () => { if (n === enPlus) aideEl.replaceChildren(); }); }
  const POPS = {
    allume: () => pop('Tout est allumé !'), vite: () => pop('Vite, au nid !', 1900), peur: () => pop('Le poussin a eu peur !', 1900), chaud: () => pop('Bien au chaud !'), attrapee: () => pop('Attrapée !'), secours: () => pop('Braise de secours !'), lune: () => pop('La lune brille !', 3600), aucun: () => pop('Aucun lampion, aucun cadeau…', 2000), salue: () => pop(`${GARDIENS[P.monde].nom} te salue !`, 1500),
    monde() { const froid = P.nuit && !P.monde; pop(froid ? `Nuit ${P.nuit + 1}<small>Plus froide : ${GEL[P.gel]} !</small>` : MONDES[P.monde].nom, froid ? 3400 : 2400); }, gardien() { const G = GARDIENS[P.monde]; pop(`${G.nom}<small>${G.dit}<br>Derrière un arbre ou un rocher, tu es à l'abri.</small>`, 5200); }, mission: () => pop(`${VERS[P.type]}<small>${MISSIONS[P.type]} !</small>`, 3600),
  };
  // ce qui s'envole d'une case : un nombre, une image, ou les deux
  const NOMBRES = { prix: ['prix', (k, n) => '−' + -n], offert: ['offert', k => img(k)], plus: ['plus', (k, n) => (k ? img(k) : '') + '+' + n], moins: ['moins', (k, n) => '−' + -n], pare: ['pare', k => img(k)], froid: ['moins', (k, n) => `−${-n}<small>la nuit est froide</small>`] };

  /* ── Tableau de bord ── */
  let vieux = {}; const secoue = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
  function bord(tout) {
    suivre(); if (tout) vieux = {}; const f = P.flamme; if (vieux.f !== f || vieux.m !== P.max || vieux.r !== P.reserve) { flEl.querySelector('b').textContent = f; const j = flEl.querySelector('.pf-jauge'); j.style.setProperty('--n', P.max); j.style.width = `calc(${borne(P.max * 4.4, 96, 190)}px*var(--k,1))`; j.firstChild.style.width = f / P.max * 100 + '%'; j.lastChild.style.width = min(100, P.reserve / P.max * 100) + '%'; flEl.classList.toggle('bas', f <= 6); flEl.setAttribute('aria-label', `Flamme : ${f} sur ${P.max}`); if (vieux.f != null) secoue(flEl, f > vieux.f ? 'plus' : vieux.f - f > 1 ? 'moins' : 'rien'); Object.assign(vieux, { f, m: P.max, r: P.reserve }); }
    if (vieux.a !== P.allumes) { [...lampEl.children].forEach((e, k) => { const on = k < P.allumes; if (on && !e.classList.contains('on') && !tout) secoue(e, 'neuf'); e.classList.toggle('on', on); }); vieux.a = P.allumes; }
    if (vieux.n !== P.n) { const k = P.n % TOUR; cheEl.innerHTML = Array.from({ length: TOUR - 1 }, (_, i) => `<i class="m${floor(i / PAR_MONDE)}${i < k ? ' fait' : i === k ? ' ici' : ''}"></i>`).join('') + `<span class="${k === TOUR - 1 ? 'ici' : ''}">${LUNE}</span>`; vieux.n = P.n; }
    const d = dons(), cle = P.animal + JSON.stringify(d); if (vieux.d !== cle) { sacEl.innerHTML = `<button type="button" data-don="${P.animal}" class="f-animal" aria-label="${POUVOIRS[P.animal].nom} : ${POUVOIRS[P.animal].dit}"><img src="${photo(P.animal)}" alt=""></button>` + d.map(([k, n]) => `<button type="button" data-don="${k}" class="f-${CADEAUX[k].f}" aria-label="${CADEAUX[k].nom} : ${CADEAUX[k].dit}"><img src="${photo(k)}" alt="">${n > 1 ? `<b>${n}</b>` : ''}</button>`).join(''); vieux.d = cle; }
  }
  // sous le chemin : le gardien et son rythme, ou la mission du moment
  function monterBut() { const g = P.gardien, m = MISSIONS[P.type]; butEl.hidden = !(g || m); ui.classList.toggle('geant', !!g); if (!g && !m) return; butEl.className = 'pf-but'; butEl.innerHTML = `${img(g || P.type)}<span>${g ? GARDIENS[P.monde].nom : m}</span>${g === 'hibou' || g === 'ours' ? `<em>${'<i></i>'.repeat(P.rythme)}</em>` : ''}`; rythmer(); }
  function rythmer() { if (P.gardien) [...butEl.querySelectorAll('i')].forEach((e, k, L) => { const r = P.t % L.length; e.className = (k < r ? 'fait' : '') + (k === L.length - 1 ? ' fort' : '') + (P.gardien === 'ours' && k === 2 ? ' tire' : '') + (k === r ? ' ici' : ''); }); else butEl.classList.toggle('fini', P.allumes === 3); }
  // un cadeau du sac, touché ou survolé, rappelle ce qu'il fait ; quand il sert, il saute
  function rappeler(e) { const b = e.target.closest?.('[data-don]'); if (!b || st !== 'play') return; b.blur(); const k = b.dataset.don, n = ++enPlus, q = CADEAUX[k] || { ...POUVOIRS[k], f: 'animal' }; aide = ''; aideEl.innerHTML = `<div class="pf-rappel f-${q.f}"><img src="${photo(k)}" alt=""><b>${q.nom}</b>${apercu(k)}<span>${q.dit}</span></div>`; apres(5, () => { if (n === enPlus) aideEl.replaceChildren(); }); }
  sacEl.addEventListener('click', rappeler); sacEl.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') rappeler(e); }); sacEl.addEventListener('pointerout', e => { if (e.pointerType === 'mouse') { enPlus++; aideEl.replaceChildren(); } });
  const sert = k => { const b = sacEl.querySelector(`[data-don="${k}"]`); if (b) secoue(b, 'sert'); };
  // les panneaux au-dessus des arches : ce qui attend de l'autre côté
  function poserPlaques(L) { plEl.replaceChildren(); plaques = L.map(v => { const e = E('pf-plaque', `<img src="${photo(v)}" alt="${VERS[v]}"><span>${VERS[v]}</span>`); plEl.append(e); return e; }); }
  function suivrePlaques() { plaques.forEach((e, k) => { const [x, y, pres] = T.slice(2 + k * 3), l = e.offsetWidth / 2 + 6; e.style.translate = `${borne(x * innerWidth, l, innerWidth - l)}px ${max(y * innerHeight, innerWidth < innerHeight ? 164 : innerHeight < 480 ? 60 : 108)}px`; if (e.pres !== pres) { e.pres = pres; e.classList.toggle('pres', !!pres); } }); }

  /* ── Choisir un cadeau ── */
  function ouvrirChoix(k, ...L) {
    suivre(); const troc = k === 'hibou', assez = P.flamme > TROC, titre = { sortie: 'Choisis un cadeau', coffre: "Dans le coffre", hibou: `Le hibou échange contre ${TROC} pas de flamme`, lune: 'La lune brille ! Choisis un cadeau' }[k]; choix = { k, L, i: 0 }; popEl.replaceChildren(); aideEl.replaceChildren(); ui.dataset.choix = k; choixEl.hidden = false;
    choixEl.innerHTML = `<h3>${titre}</h3><div class="cartes n${L.length}">${L.map((c, i) => `<button type="button" data-touche="Digit${i + 1}" style="--i:${i}" class="f-${CADEAUX[c].f}"${troc && !assez ? ' disabled' : ''}><span class="im"><img src="${photo(c)}" alt=""></span><em class="fam">${FAMILLES[CADEAUX[c].f]}</em><b class="nom">${CADEAUX[c].nom}${don(c) ? ` <small>×${don(c) + 1}</small>` : ''}</b>${apercu(c)}<span class="dit">${CADEAUX[c].dit}</span>${tactile ? '' : `<kbd>${i + 1}</kbd>`}</button>`).join('')}</div>${UNPAS}${troc ? `<p class="go">${bouton('KeyN', assez ? 'Non merci' : 'Pas assez de flamme', 'N')}</p>` : ''}`; viserCarte(tactile ? -1 : 0, true);
  }
  function viserCarte(i, sec) { const B = [...choixEl.querySelectorAll('.cartes button')]; choix.i = i < 0 ? -1 : (i + B.length) % B.length; B.forEach((b, k) => b.classList.toggle('on', k === choix.i)); if (!sec) dire('survole'); }
  const fermer = () => { choix = null; choixEl.hidden = true; choixEl.replaceChildren(); delete ui.dataset.choix; };

  /* ── Ce que le moteur raconte ── */
  const FAITS = {
    son: dire, pop: k => { suivre(); POPS[k](); }, aider, sert, bord: t => bord(!!t), rythme() { suivre(); rythmer(); }, agit() { if (aide === 'pas') { aide = ''; enPlus++; aideEl.replaceChildren(); } }, rouge: () => secoue($('.pf-rouge'), 'on'), choix: ouvrirChoix, fermer,
    nombre(genre, k, n, x, y) { const [c, f] = NOMBRES[genre], e = E('n ' + c, f(k, n)); e.style.left = x * innerWidth + 'px'; e.style.top = y * innerHeight + 'px'; nbEl.append(e); setTimeout(() => e.remove(), 1200); },
    pris(i) { choixEl.querySelectorAll('.cartes button')[i]?.classList.add('pris'); choix = null; },
    // d'une clairière à l'autre, derrière un voile de brume
    passe(allumes, passees) { voile.classList.add('on'); total += allumes; if (!muet) { ecrire('pfiou:lampions', String(total)); garder(passees); } record = max(record, passees); }, garder() { if (!muet) ecrire('pfiou:partie', moteur.garde()); }, clair: () => voile.classList.remove('on'),
    entrer(...L) { attente.length = 0; fermer(); bord(true); son.choisir(MONDES[P.monde].id); poserPlaques(L); monterBut(); popEl.replaceChildren(); aideEl.replaceChildren(); }, fin: finir,
  };

  /* ── Les fiches ── */
  const fauve = () => { const q = POUVOIRS[P.animal]; return `<p class="pf-fauve"><img src="${photo(P.animal)}" alt=""><span><b>${q.nom}</b>${q.dit}</span></p>`; };
  const go = (...l) => `<p class="go">${l.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), rec = n => n ? `<p class="record">Ton record : ${s1(n, 'clairière')}</p>` : '';
  function accueil() {
    const g = lireGarde(); moteur.accueil(g, graine(), g ? '' : unAnimal(), total); suivre(); fermer(); voile.classList.remove('on'); poserPlaques([]); son.choisir(MONDES[P.monde].id);
    panneau.replaceChildren(E('carte', `<h2>Pfiou</h2><p>Porte ta petite flamme jusqu'à la lune éteinte. Chaque pas l'use un peu : choisis bien ton chemin !</p>${fauve()}${rec(record)}${g ? go(bouton('Space', 'Continuer', 'Espace', 1), bouton('KeyR', 'Nouvelle flamme', 'R')) : go(bouton('Space', 'Jouer', 'Espace', 1))}`)); setSt('intro');
  }
  const jouer = f => { audio.unlock(); panneau.replaceChildren(); fermer(); setSt('play'); f(); };
  function begin(neuf, o = {}) { jouer(() => { if (neuf) { ecrire('pfiou:partie', ''); moteur.nouvelle(o.graine ?? graine(), o.animal ?? unAnimal(), o.total ?? total); } else moteur.commencer(total); }); }
  const mesCadeaux = () => { const L = dons().map(d => d[0]); return `<div class="pf-liste"><div class="f-animal"><img src="${photo(P.animal)}" alt=""><b>${POUVOIRS[P.animal].nom}</b><span>${POUVOIRS[P.animal].dit}</span></div>${L.map(k => `<div class="f-${CADEAUX[k].f}"><img src="${photo(k)}" alt=""><b>${CADEAUX[k].nom}${don(k) > 1 ? ` ×${don(k)}` : ''}</b><span>${CADEAUX[k].dit}</span></div>`).join('')}</div>`; };
  function pause() { if (st !== 'play') return; suivre(); setSt('pause'); moteur.pause(true); panneau.replaceChildren(E('carte', `<h2 class="phrase">Pause</h2><p>${s1(P.passees, 'clairière')} ${P.passees > 1 ? 'traversées' : 'traversée'}</p>${rec(record)}${mesCadeaux()}${go(bouton('Space', 'Reprendre', 'Espace', 1), bouton('KeyR', 'Recommencer', 'R'), QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; panneau.replaceChildren(); setSt('play'); moteur.pause(false); vue.reprendre(); }
  function finir() {
    suivre(); const av = record, n = P.passees; total += P.allumes; record = max(record, n); if (!muet) { ecrire('pfiou:lampions', String(total)); ecrire('pfiou:partie', ''); garder(n); } const [avant, f0] = acquis(total - P.lampions), [connus, f1, bas, suivant] = acquis(total), neufs = connus.filter(c => !avant.includes(c)), fl = f1 - f0;
    const part = suivant ? (total - bas) / (suivant - bas) * 100 : 100; attente.length = 0; poserPlaques([]);
    panneau.replaceChildren(E('carte', `<h2 class="phrase">${P.gagne ? 'La lune te dit merci !' : 'Pfiou… éteinte !'}</h2><p class="pf-bilan">${s1(n, 'clairière')} ${n > 1 ? 'traversées' : 'traversée'}</p><p class="record">${n > av ? 'Nouveau record !' : `Ton record : ${s1(record, 'clairière')}`}</p>
    ${neufs.length || fl ? `<div class="pf-neufs"><p>Découvert pour la suite :</p>${neufs.map(c => `<span><img src="${photo(c)}" alt=""><b>${CADEAUX[c].nom}<small>${CADEAUX[c].dit}</small></b></span>`).join('')}${fl ? `<span><img src="${photo('simple')}" alt=""><b>Flamme de départ +${fl}</b></span>` : ''}</div>` : ''}
    <div class="pf-suite"><span class="lamp">${LAMPION}</span><span class="barre"><i style="width:${part}%"></i></span><span>${suivant ? `${s1(suivant - total, 'lampion')} avant une découverte` : 'Tout est découvert !'}</span></div>${go(bouton('Space', 'Rejouer', 'Espace', 1), QUITTER)}`)); setSt('end');
  }

  /* ── Commandes ── */
  const DIR = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
  function clef(e) {
    const c = e.code; if (dead || st === 'load') return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault?.();
    if (st === 'play') {
      if (choix) { if (e.repeat) return; if (/^(Digit|Numpad)[1-5]$/.test(c)) moteur.choisir(+c.at(-1) - 1); else if (c === 'ArrowLeft' || c === 'KeyA' || c === 'ArrowUp') viserCarte(choix.i - 1); else if (c === 'ArrowRight' || c === 'KeyD' || c === 'ArrowDown') viserCarte(choix.i + 1); else if (c === 'Space' || c === 'Enter') moteur.choisir(max(0, choix.i)); else if (c === 'KeyN') moteur.refuser(); else if (c === 'Escape' || c === 'KeyP') pause(); return; }
      if (c in DIR) moteur.touche(DIR[c], !!e.repeat); else if (c === 'Space') { if (!e.repeat) moteur.touche(-1, false); } else if ((c === 'Escape' || c === 'KeyP') && !e.repeat) pause(); return;
    }
    if (e.repeat) return; if (st === 'intro') { if (c === 'Space' || c === 'Enter') begin(false); else if (c === 'KeyR' && !P.neuf) begin(true); else if (c === 'Escape') quitter(); }
    else if (st === 'pause') { if (c === 'Space' || c === 'Enter' || c === 'KeyP') reprendre(); else if (c === 'KeyR') begin(true); else if (c === 'Escape') quitter(); } else if (st === 'end') { if (c === 'Space' || c === 'Enter' || c === 'KeyR') begin(true); else if (c === 'Escape') quitter(); }
  }
  const quitter = () => { garder(record); done({ score: record }); }, surEcran = e => [e.clientX / innerWidth, e.clientY / innerHeight]; let doigt = null;
  const bas = e => { audio.unlock(); if (st !== 'play' || e.button) return; doigt = { id: e.pointerId, x: e.clientX, y: e.clientY, fait: false }; };
  const glisse = e => { if (st !== 'play') return; if (e.pointerType === 'mouse' && !doigt) { moteur.survoler(...surEcran(e)); return; } if (!doigt || doigt.id !== e.pointerId || e.pointerType === 'mouse') return; const dx = e.clientX - doigt.x, dy = e.clientY - doigt.y; if (Math.hypot(dx, dy) > (doigt.fait ? 52 : 30)) { doigt.fait = true; doigt.x = e.clientX; doigt.y = e.clientY; moteur.touche(abs(dx) > abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0, false); } };
  const haut = e => { if (!doigt || doigt.id !== e.pointerId) return; const d = doigt; doigt = null; if (!d.fait) moteur.toucher(...surEcran(e), e.pointerType === 'mouse'); }, sortir = e => { if (e.pointerType === 'mouse') moteur.partir(); doigt = null; };
  zone.addEventListener('pointerdown', bas); zone.addEventListener('pointermove', glisse); zone.addEventListener('pointerup', haut); zone.addEventListener('pointercancel', () => { doigt = null; }); zone.addEventListener('pointerleave', sortir); addEventListener('keydown', clef);

  /* ── La boucle ── */
  function image(dt) {
    moteur.avancer(dt, 0); T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x);
    if (st !== 'pause') for (let k = 0; k < attente.length;) if (attente[k].t <= T[0]) { const [a] = attente.splice(k, 1); a.f(); k = 0; } else k++;
    if (plaques.length) suivrePlaques(); if (!muet) son.vivre(st);
  }
  accueil(); const vue = piloter(scene, moteur, toile, { image, arret: () => st === 'pause', densite: DENSITE, tactile }); vue.partir();
  // les essais avancent sans attendre ni dessiner
  const seul = f => { muet = true; vis.stop = true; vue.arreter(); f(); }, avance = (s, pas = 1 / 30) => { vis.stop = true; vue.arreter(); for (let t = 0; t < s; t += pas) image(pas); };

  return {
    etat: () => st, bilan() { suivre(); return { score: P.passees, choix: MONDES[P.monde].id, gagne: P.gagne }; }, pause, reprendre, sonNeuf() { }, destroy() { dead = true; vue.detruire(); son.arreter(); removeEventListener('keydown', clef); ui.remove(); },
    dbg: { vis, moteur, toile, image, son, photo, get sc() { return moteur; }, get P() { suivre(); return P; }, get T() { return T[0]; }, get choix() { return choix; }, stop: vue.arreter, go() { vis.stop = false; vue.partir(); }, voir() { if (plaques.length) suivrePlaques(); moteur.dessiner(); }, avance,
      agir: d => moteur.agir(d), aller: i => moteur.aller(i), menaces: () => new Map(JSON.parse(moteur.menaces())), proposer: k => moteur.proposer(k), auto(r) { moteur.robot(r); image(0); moteur.robot(-1); }, begin(o) { muet = true; begin(true, o); }, // n : clairière, dons : cadeaux, flamme…
      ouvrir(n, { type = 'simple', graine = 7, animal = 'renard', dons = {}, flamme = 24, max = 26 } = {}) { muet = true; jouer(() => moteur.reprendre(enPaires({ graine, animal, n, type, dons, max, lampions: 0, passees: n, reserve: 0, flamme }))); },
      sim(s, r = -1, pas = 1 / 30) { seul(() => { moteur.robot(r); for (let t = 0; t < s && st === 'play'; t += pas) image(pas); moteur.robot(-1); suivre(); }); return { st, n: P.n, flamme: P.flamme, allumes: P.allumes }; } },
  };
}
