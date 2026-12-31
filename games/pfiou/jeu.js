// « Pfiou » : le déroulement. Commandes, enchaînement des clairières, cadeaux à choisir, tableau de bord, sauvegarde. Les règles sont dans regles.js.
import { creerFinesse } from '../../commun/rendu/finesse.js';
import { borne, COTE } from './formes.js';
import { audio, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { Partie, MONDES, CADEAUX, FAMILLES, TOUR, PAR_MONDE, LARG, DIRS, REG, POUVOIRS, GARDIENS, MISSIONS, acquis, hasard, robot, VALEUR } from './regles.js';
import { creerScene } from './scene.js';
import { creerPhotos } from './cadeaux.js';
import { apercu, UNPAS } from './apercus.js';
import { creerBete } from './betes.js';
import { creerSons } from './musique.js';
import { F } from './effets.js';
import { preparerMatieres } from '../../commun/rendu/preparer.js';
const { min, max, abs, floor, random } = Math, ANIMAUX = ['renard', 'raton', 'lapin', 'panda', 'chat', 'loutre', 'ecureuil', 'herisson', 'souris'];
const SV = (d, v = 32) => `<svg viewBox="0 0 ${v} ${v}" aria-hidden="true">${d}</svg>`;
const FLAMME = SV('<path d="M16.500 2.500c1 5 8.500 9 8.500 17a9 9 0 0 1-18 .3c0-4 2.200-6 3.400-9 1.600 1 2.300 2.400 2.600 4 2.300-3 3.500-7.300 3.500-12.300z" fill="#ff8a3a"/><path d="M16.300 14c.8 3 4.200 4.600 4.200 8.300a4.500 4.500 0 0 1-9 0c0-3 3.400-4.600 4.800-8.300z" fill="#ffe58a"/>'), LAMPION = SV('<path d="M16 2v4M16 26v4" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/><path class="p" d="M11 6.500h10c5 3 6 6 6 9.500s-1 6.500-6 9.500H11c-5-3-6-6-6-9.500s1-6.500 6-9.500z"/><path d="M6.500 12h19M5.500 16h21M6.500 20h19" stroke="#0002" stroke-width="1.600"/><path d="M11 6.500h10M11 25.500h10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'), LUNE = SV('<circle cx="16" cy="16" r="12.500"/><circle cx="11.500" cy="11.500" r="2.500" fill="#0001"/><circle cx="21" cy="20" r="3" fill="#0001"/><path d="M10.500 16.500q1.500 1.500 3 0M18 16.500q1.500 1.500 3 0M14 21q2 1.500 4 0" fill="none" stroke="#5a4a7a" stroke-width="1.800" stroke-linecap="round"/>'), SABLIER = SV('<path d="M9 5h14M9 27h14M11 5c0 7 10 8 10 15.500V27M21 5c0 7-10 8-10 15.500V27" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>');
const GEL = { 6: 'un pas sur six compte double', 4: 'un pas sur quatre compte double', 2: 'un pas sur deux compte double', 1: 'chaque pas compte double, ou plus' }, VERS = { feu: 'Des feux de camp', coffre: 'Un coffre', hibou: 'Le hibou marchand', calme: 'Une clairière calme', poussin: 'Un poussin perdu', etoile: 'Une étoile filante', noir: 'Dans le noir' }, AIDES = {
  pas: t => t ? 'Touche une case pour avancer. Un pas use 1 de flamme.' : 'Avance avec les flèches ou la souris. Un pas use 1 de flamme.', lampion: () => 'Allume les lampions : un lampion, un cadeau à choisir !', danger: () => 'Les cases qui bougent seront touchées à ton prochain pas.', arche: () => "Passe sous une arche avant que ta flamme s'éteigne." };

export function start(scene, { best, garder, tactile, done }) {
  const ui = E('jeu pfiou', `<div class="pf-zone"></div><div class="pf-plaques"></div><div class="pf-nombres"></div><div class="pf-rouge"></div>
  <div class="pf-haut"><div class="capsule pf-flamme" role="img">${FLAMME}<b></b><span class="pf-jauge"><i></i><u></u></span></div><div class="capsule pf-lampions">${LAMPION.repeat(3)}</div></div>
  <div class="pf-chemin"></div><div class="pf-but" hidden></div><div class="pf-sac"></div><button type="button" class="capsule pf-attend" data-touche="Space" aria-label="Attendre un pas">${SABLIER}</button><div class="pf-aide"></div><div class="pf-pop"></div><div class="pf-voile"></div><div class="pf-choix" hidden></div><div class="panneau"></div><div class="charge">Pfiou…</div>`);
  ui.dataset.st = 'load'; scene.append(ui); const $ = s => ui.querySelector(s), panneau = $('.panneau'), zone = $('.pf-zone'), nbEl = $('.pf-nombres'), flEl = $('.pf-flamme'), lampEl = $('.pf-lampions'), cheEl = $('.pf-chemin'), butEl = $('.pf-but'), sacEl = $('.pf-sac'), popEl = $('.pf-pop'), aideEl = $('.pf-aide'), voile = $('.pf-voile'), choixEl = $('.pf-choix'), plEl = $('.pf-plaques');
  let st = 'load', sc = null, ph = null, P = null, raf = 0, last = 0, dead = false, T = 0, record = best, total = +lire('pfiou:lampions') || 0, libre = 0, file = -2, chemin = [], occupe = false, choix = null, survol = -1, clavier = !tactile, muet = false, gagne = false, plaques = [], aide = '', enPlus = 0; const vis = {}, son = creerSons(), vues = new Set((lire('pfiou:aides') || '').split(',')), attente = [];
  const setSt = s => { st = s; ui.dataset.st = s; }, dire = (n, ...a) => { if (!muet) son[n]?.(...a); }, apres = (t, f) => { attente.push({ t: T + t, f }); }, uneFois = r => { const L = ANIMAUX.filter(a => a !== lire('pfiou:animal')); const a = L[floor(r * L.length)]; ecrire('pfiou:animal', a); return a; };
  const lireGarde = () => { try { const g = JSON.parse(lire('pfiou:partie')); return g && Number.isInteger(g.n) && g.n > 0 && g.flamme > 0 && g.max > 0 && ANIMAUX.includes(g.animal) && Array.isArray(g.connus) && g.dons ? g : null; } catch { return null; } }, garderPartie = () => ecrire('pfiou:partie', P ? JSON.stringify(P.resume()) : '');
  const photo = k => ph.photo(k), s1 = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;

  /* ── Petits mots ── */
  let calme = 0, aideT = 0; const pop = (t, ms = 2400) => { if (aideEl.firstChild) { if (T < aideT + 2.5) vues.delete(aide); aideEl.replaceChildren(); } calme = ms > 3000 ? T + ms / 1000 - .8 : 0; const p = E('p', t); p.style.animationDuration = ms + 'ms'; popEl.replaceChildren(p); };
  function aider(k) { if (vues.has(k) || !P || T < calme) return; vues.add(k); aideT = T; if (!muet) ecrire('pfiou:aides', [...vues].filter(Boolean).join(',')); aide = k; aideEl.innerHTML = `<p>${AIDES[k](tactile)}</p>`; const n = ++enPlus; apres(6, () => { if (n === enPlus) aideEl.replaceChildren(); }); }
  function nombre(txt, i, c = '') { const [x, z] = i < 0 ? [sc.h.x, sc.h.z] : sc.xz(i), [a, b] = sc.ecran(x, 1.3, z), e = E('n ' + c, txt); e.style.left = a + 'px'; e.style.top = b + 'px'; nbEl.append(e); setTimeout(() => e.remove(), 1200); }

  /* ── Tableau de bord ── */
  let vieux = {}; const secoue = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
  function bord(tout) {
    if (!P) return; if (tout) vieux = {}; const f = P.flamme; if (vieux.f !== f || vieux.m !== P.max || vieux.r !== P.reserve) { flEl.querySelector('b').textContent = f; const j = flEl.querySelector('.pf-jauge'); j.style.setProperty('--n', P.max); j.style.width = `calc(${borne(P.max * 4.4, 96, 190)}px*var(--k,1))`; j.firstChild.style.width = f / P.max * 100 + '%'; j.lastChild.style.width = min(100, P.reserve / P.max * 100) + '%'; flEl.classList.toggle('bas', f <= 6); flEl.setAttribute('aria-label', `Flamme : ${f} sur ${P.max}`); if (vieux.f != null) secoue(flEl, f > vieux.f ? 'plus' : vieux.f - f > 1 ? 'moins' : 'rien'); Object.assign(vieux, { f, m: P.max, r: P.reserve }); }
    if (vieux.a !== P.allumes) { [...lampEl.children].forEach((e, k) => { const on = k < P.allumes; if (on && !e.classList.contains('on') && !tout) secoue(e, 'neuf'); e.classList.toggle('on', on); }); vieux.a = P.allumes; }
    if (vieux.n !== P.n) { const k = P.n % TOUR; cheEl.innerHTML = Array.from({ length: TOUR - 1 }, (_, i) => `<i class="m${floor(i / PAR_MONDE)}${i < k ? ' fait' : i === k ? ' ici' : ''}"></i>`).join('') + `<span class="${k === TOUR - 1 ? 'ici' : ''}">${LUNE}</span>`; vieux.n = P.n; }
    const d = Object.entries(P.dons).filter(([, n]) => n > 0), cle = P.animal + JSON.stringify(d); if (vieux.d !== cle) { sacEl.innerHTML = `<button type="button" data-don="${P.animal}" class="f-animal" aria-label="${POUVOIRS[P.animal].nom} : ${POUVOIRS[P.animal].dit}"><img src="${photo(P.animal)}" alt=""></button>` + d.map(([k, n]) => `<button type="button" data-don="${k}" class="f-${CADEAUX[k].f}" aria-label="${CADEAUX[k].nom} : ${CADEAUX[k].dit}"><img src="${photo(k)}" alt="">${n > 1 ? `<b>${n}</b>` : ''}</button>`).join(''); vieux.d = cle; }
  }
  // sous le chemin : le gardien et son rythme, ou la mission du moment
  function monterBut() { const g = P.c.gardien, m = MISSIONS[P.c.type]; butEl.hidden = !(g || m); ui.classList.toggle('geant', !!g); if (!g && !m) return; const G = g && GARDIENS[P.c.monde]; butEl.className = 'pf-but'; butEl.innerHTML = `<img src="${photo(g || P.c.type)}" alt=""><span>${g ? G.nom : m}</span>${g === 'hibou' || g === 'ours' ? `<em>${'<i></i>'.repeat(P.c.rythme)}</em>` : ''}`; rythmer(); }
  function rythmer() { const c = P.c; if (c.gardien) [...butEl.querySelectorAll('i')].forEach((e, k, L) => { const r = c.t % L.length; e.className = (k < r ? 'fait' : '') + (k === L.length - 1 ? ' fort' : '') + (c.gardien === 'ours' && k === 2 ? ' tire' : '') + (k === r ? ' ici' : ''); }); else butEl.classList.toggle('fini', P.allumes === 3); }
  // un cadeau du sac, touché ou survolé, rappelle ce qu'il fait ; quand il sert, il saute
  function rappeler(e) { const b = e.target.closest?.('[data-don]'); if (!b || st !== 'play') return; b.blur(); const k = b.dataset.don, n = ++enPlus, q = CADEAUX[k] || { ...POUVOIRS[k], f: 'animal' }; aide = ''; aideEl.innerHTML = `<div class="pf-rappel f-${q.f}"><img src="${photo(k)}" alt=""><b>${q.nom}</b>${apercu(k)}<span>${q.dit}</span></div>`; apres(5, () => { if (n === enPlus) aideEl.replaceChildren(); }); }
  sacEl.addEventListener('click', rappeler); sacEl.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') rappeler(e); }); sacEl.addEventListener('pointerout', e => { if (e.pointerType === 'mouse') { enPlus++; aideEl.replaceChildren(); } });
  const sert = k => { const b = sacEl.querySelector(`[data-don="${k}"]`); if (b) secoue(b, 'sert'); }, mini = k => `<img src="${photo(k)}" alt="">`;
  // les panneaux au-dessus des arches : ce qui attend de l'autre côté
  function poserPlaques() { plEl.replaceChildren(); plaques = []; for (const [i, o] of P.c.objets) if (o.k === 'arche' && o.vers) { const e = E('pf-plaque', `<img src="${photo(o.vers)}" alt="${VERS[o.vers]}"><span>${VERS[o.vers]}</span>`); plEl.append(e); plaques.push({ i, e }); } }
  function suivrePlaques() { for (const { i, e } of plaques) { const [x, z] = sc.xz(i), [a, b] = sc.ecran(x, 2.0, z), l = e.offsetWidth / 2 + 6; e.style.translate = `${borne(a, l, innerWidth - l)}px ${max(b, innerWidth < innerHeight ? 164 : innerHeight < 480 ? 60 : 108)}px`; const pres = P.c.ecart(P.i, i) < 2.3 || survol === i; if (e.pres !== pres) { e.pres = pres; e.classList.toggle('pres', pres); } } }

  /* ── Avancer d'un pas ── */
  const menaces = () => P.c.menaces(P.i); let M = new Map();
  function annoncer() { M = P.fini ? new Map() : menaces(); { const g = P.c.gardien && !P.fini ? P.c.tour_(P.c.t + 1) : null, A = new Map(M); if (g?.tire && P.animal !== 'souris' && !P.don('cape')) { const a = P.c.emporte(P.i, 0); if (a >= 0) A.set(a, 'tire'); } sc.alerter(A); if (g) sc.prevenir(g.Z.size > 0, g.tire); rythmer(); } if ([...M.keys()].some(i => P.c.vu[i])) { aider('danger'); if ([...M].some(([i, k]) => k === 'vent' && P.c.vu[i])) dire('gonfle'); } tracer(); }
  function agir(d) {
    if (st !== 'play' || occupe || choix) return; if (T < libre) { file = d; return; } file = -2; if (aide === 'pas') { aide = ''; enPlus++; aideEl.replaceChildren(); }
    const ev = P.jouer(d); if (ev[0]?.[0] === 'bute') { chemin = []; libre = T + sc.buter(d); dire('bute'); return; } montrer(ev, d);
  }
  function montrer(ev, d) {
    let t = 0, douleur = false, neuf = false; const pas = ev.find(e => e[0] === 'pas'); if (pas) { const [, de, p, prix, offert] = pas; t = sc.marcher(de, p, d); dire('pas', prix); if (p.glisse) dire('glisse'); if (p.bond) { const i = p.par.at(-2) ?? p.par[0]; apres(max(.05, t - .42), () => { dire('bond'); sc.rebond(i); }); apres(t, () => dire('retombe')); } if (p.saut) { sert(P.don('plume') ? 'plume' : P.animal); dire('bond'); } if (prix > 1) nombre('−' + prix, de, 'prix'); if (offert) { nombre(mini(offert), de, 'offert'); sert(offert); } const eau = P.don('nuage') && P.c.sol[p.a] === '~' ? 1 : 0; if (eau) sert('nuage'); if (eau) sc.h.nuage = 1; else apres(t, () => { sc.h.nuage = 0; }); if (P.animal === 'loutre' && P.c.sol[p.a] === '~') sert('loutre'); } else if (ev.some(e => e[0] === 'attend')) { dire('attend'); t = .16; const k = ev.find(e => e[0] === 'attend')[2]; if (k) { nombre(mini(k), -1, 'offert'); sert(k); } }
    const q = max(.02, t * .72);
    for (const e of ev) switch (e[0]) {
      case 'vu': apres(q * .5, () => sc.vu(e[1])); if (e[1].some(i => P.c.objets.has(i) && P.c.objets.get(i).k !== 'arche')) { neuf = true; if (e[1].some(i => P.c.objets.get(i)?.k === 'lampion')) aider('lampion'); } break;
      case 'plus': apres(q + (e[2] === 'lampion' ? .15 : 0), () => { if (e[2] !== 'lampion') dire('plus'); const k = CADEAUX[e[2]] || POUVOIRS[e[2]] ? e[2] : e[2] === 'lampion' && P.don('allumettes') ? 'allumettes' : e[2] === 'braise' && P.don('buche') ? 'buche' : null; nombre((k ? mini(k) : '') + '+' + e[1], e[3], 'plus'); if (k) sert(k); }); break;
      case 'lampion': neuf = true; apres(q, () => { sc.chose(e[1])?.allumer(); sc.h.joie = .55; dire('lampion', e[2]); const [x, z] = sc.xz(e[1]); sc.fx.gerbe(x, 1, z, 26, ['#ffd76a', '#ff9a5a', '#fff3c0', '#ff8ad0'], 3.4, { lum: 1.8 }); sc.fx.un(x, 1, z, { v: .7, t: 3.4, c: '#ffb060', a: .7, gr: 1.4 }); if (e[2] === 3) { pop('Tout est allumé !'); aider('arche'); } }); break;
      case 'braise': neuf = true; apres(q, () => { sc.chose(e[1])?.prendre(); sc.h.joie = .5; dire('braise'); const [x, z] = sc.xz(e[1]); sc.fx.gerbe(x, .4, z, 22, ['#ffb050', '#ff7a3a', '#fff0a0'], 3, { lum: 2 }); }); break;
      case 'coffre': apres(q, () => { sc.chose(e[1])?.ouvrir(); dire('coffre'); const [x, z] = sc.xz(e[1]); sc.fx.gerbe(x, .6, z, 24, ['#ffd76a', '#fff3c0', '#8fe0ff'], 3.4, { f: F.etoile, lum: 1.6, t: .22 }); }); occupe = true; apres(t + .75, () => { occupe = false; ouvrirChoix('coffre'); }); break;
      case 'hibou': apres(q, () => dire('hibou')); occupe = true; apres(t + .35, () => { occupe = false; ouvrirChoix('hibou'); }); break;
      case 'poussin': neuf = true; apres(q, () => { sc.adopter(e[1]); sc.h.joie = .6; dire('poussin'); pop('Vite, au nid !', 1900); gerbe(e[1], ['#ffe27a', '#ffffff']); }); break;
      case 'perdu': apres(q + .5, () => { sc.perdre(e[1]); dire('poussin', 1); pop('Le poussin a eu peur !', 1900); }); break;
      case 'nid': neuf = true; apres(q, () => { sc.nicher(); sc.chose(e[1])?.allumer(); sc.h.joie = .9; dire('lampion', 3); dire('poussin'); pop('Bien au chaud !'); gerbe(e[1], ['#ffe27a', '#ffffff', '#ff9ac4']); }); apres(q + 1.9, () => aider('arche')); break;
      case 'file': { const i = e[2]; apres(q * .4, () => sc.filer(i)); break; }
      case 'attrape': neuf = true; apres(q, () => { sc.attraper(); sc.h.joie = .9; dire('lampion', 3); pop('Attrapée !'); gerbe(e[1], ['#ffe27a', '#ffffff', '#ffb0d8']); }); apres(q + 1.9, () => aider('arche')); break;
      case 'pousse': { const [, de, a, dir] = e; apres(t + .1, () => { const regard = sc.h.but; sc.marcher(de, { par: [a] }, dir); sc.h.but = regard; }); t += .3; break; }
      case 'gardien': { const [, , k, tire] = e; apres(q, () => { sc.envois(); if (k === 'regard' || k === 'ronfle' || tire || (P.c.gardien !== 'hibou' && P.c.gardien !== 'ours' && e[1] % P.c.rythme === 1)) { sc.gardien(k, tire); dire(P.c.gardien, tire); } }); break; }
      case 'ronce': apres(q * .6, () => { sc.arracher(e[1]); dire('ronce'); }); break;
      case 'souffle': apres(q, () => { sc.souffle(e[1]); if (P.c.couloir(e[1].i, e[1].d).some(i => P.c.vu[i])) dire('vent'); }); break;
      case 'bouge': case 'envole': { const v = e[0] === 'envole'; if (v) { apres(q + .45, () => { sc.bouge(e[1], true); dire('papillon'); }); } else { const i = e[1].i; apres(q * .4, () => { const vrai = e[1].i; e[1].i = i; sc.bouge(e[1]); e[1].i = vrai; }); } break; }
      case 'goutte': { let f; apres(max(0, q - .1), () => { f = sc.goutte(e[1]); }); if (P.c.vu[e[1]]) apres(q + .26, () => { f?.(); if (P.c.ecart(P.i, e[1]) < 3) dire('goutte'); }); break; }
      case 'coup': douleur = true; apres(q + .2, () => { nombre('−' + e[2], -1, 'moins'); sc.secouer(1); dire(e[1] === 'pluie' || e[1] === 'goutte' || e[1] === 'vague' ? 'pluie' : e[1] === 'papillon' ? 'papillon' : 'touche'); secoue($('.pf-rouge'), 'on'); sc.fx.un(sc.feuH.x, sc.feuH.y, sc.feuH.z, { v: 1, t: .5, vy: .8, c: '#cfd4ff', a: .5, gr: 2 }); }); break;
      case 'pare': apres(q + .2, () => { nombre(`<img src="${photo(e[1])}" alt="">`, -1, 'pare'); dire('pare'); sert(e[1]); }); break;
      case 'secours': apres(q + .5, () => { pop('Braise de secours !'); dire('secours'); sc.h.joie = .9; sc.fx.gerbe(sc.h.x, .9, sc.h.z, 40, ['#ffb050', '#ff7a3a', '#fff0a0'], 4.4, { lum: 2 }); }); break;
      case 'eteinte': occupe = true; apres(t + .25, () => { sc.flamme(0); sc.h.triste = 1; dire('eteint'); for (let k = 0; k < 9; k++) sc.fx.un(sc.feuH.x, sc.feuH.y, sc.feuH.z, { v: 2, t: .35, vy: .5 + random() * .5, vx: (random() - .5) * .4, c: '#cfd4ff', a: .55, gr: 2.4, on: .3 }); sc.mode('pres'); }); apres(t + 2.1, finir); break;
      case 'sortie': occupe = true; apres(t, () => { sc.chose(e[1])?.eclat(1.6); sc.h.joie = 1; dire('sortie'); if (P.c.gardien) { sc.content(); dire('merci'); pop(`${GARDIENS[P.c.monde].nom} te salue !`, 1500); } sc.fx.gerbe(sc.h.x, .9, sc.h.z, 34, ['#ffe08a', '#ffffff', '#ffb0d8'], 3.8, { lum: 1.7 }); }); apres(t + .75, () => ouvrirChoix('sortie')); break;
      case 'lune': occupe = true; gagne = true; apres(t + .1, () => { sc.mode('lune'); sc.lune(); dire('lune'); sc.h.joie = 4; pop('La lune brille !', 3600); }); for (let k = 0; k < 9; k++) apres(t + .4 + k * .35, () => sc.fx.gerbe(sc.h.x + (random() - .5) * 5, 2 + random() * 2, sc.h.z - 1.5, 26, ['#ffe08a', '#ffffff', '#ffb0d8', '#9fe0ff'], 3.6, { f: F.etoile, t: .24, lum: 1.5 })); apres(t + 4.2, () => ouvrirChoix('lune')); break;
    }
    if (ev.some(e => e[0] === 'pousse')) chemin = []; libre = T + t; if (douleur || neuf || P.fini || P.pause) chemin = []; apres(q, () => { if (!P.fini) sc.flamme(P.flamme / P.max); bord(); rythmer(); if (!P.fini && !P.pause) annoncer(); else { sc.alerter(new Map()); sc.trace.montrer([]); } if (P.flamme <= 5 && P.flamme > 0 && !P.fini) dire('faible'); });
  }

  const gerbe = (i, c) => { const [x, z] = sc.xz(i); sc.fx.gerbe(x, .7, z, 26, c, 3.4, { f: F.etoile, t: .2, lum: 1.6 }); };

  /* ── Montrer le chemin et le suivre ── */
  const permis = i => P.c.vu[i] || P.c.objets.get(i)?.k === 'arche';
  function route(i) { const R = P.c.depuis(P.i, { dons: P.dons, permis, evite: (a, de) => (de === P.i && M.has(a) ? 6 : 0) }); let b = i; if (R.D[i] > 1e8) { b = -1; let m = 1e9; for (let q = 0; q < R.D.length; q++) if (R.D[q] < 1e8 && q !== P.i) { const e = P.c.ecart(q, i) * 10 + R.D[q]; if (e < m) { m = e; b = q; } } if (b < 0) return []; } return R.route(b); }
  function tracer() {
    if (!P || st !== 'play' || choix || occupe) { sc?.trace.montrer([]); return; } const L = []; if (survol >= 0 && survol !== P.i && !clavier) { let i = P.i; for (const d of route(survol)) { const p = P.c.pas(i, d); if (!p) break; for (const q of p.par) { const [x, z] = sc.xz(q); L.push([x, z, .7]); } i = p.a; } if (L.length) L.at(-1)[2] = 1.5; }
    else for (let d = 0; d < 4; d++) { const p = P.c.pas(P.i, d); if (!p) continue; const [x, z] = sc.xz(P.i); L.push([x + DIRS[d][0] * COTE * .62, z + DIRS[d][1] * COTE * .62, .55]); } sc.trace.montrer(L);
  }
  function aller(i) { if (i < 0 || st !== 'play' || choix || occupe) return; clavier = false; if (i === P.i) { chemin = []; agir(-1); return; } chemin = route(i); if (!chemin.length) dire('bute'); }
  function avancer() { if (T < libre || occupe || choix || st !== 'play') return; if (file > -2) { chemin = []; agir(file); return; } if (!chemin.length || attente.some(a => a.pas)) return; const d = chemin[0], p = P.c.pas(P.i, d); if (!p || (chemin.deja && M.has(p.a) && !M.has(P.i))) { chemin = []; return; } chemin.shift(); chemin.deja = true; agir(d); }

  /* ── Choisir un cadeau ── */
  function ouvrirChoix(k) {
    chemin = []; file = -2; const sel = k === 'coffre' || k === 'hibou', L = sel ? P.offre(3, 7) : P.offre(); sc.trace.montrer([]); if (!L.length) { if (sel) { P.pause = null; annoncer(); return; } pop('Aucun lampion, aucun cadeau…', 2000); dire('non'); apres(1.1, passer); return; }
    const troc = k === 'hibou', assez = P.flamme > REG.troc, titre = { sortie: 'Choisis un cadeau', coffre: "Dans le coffre", hibou: `Le hibou échange contre ${REG.troc} pas de flamme`, lune: 'La lune brille ! Choisis un cadeau' }[k]; choix = { k, L, i: 0, t: T }; popEl.replaceChildren(); aideEl.replaceChildren(); ui.dataset.choix = k; choixEl.hidden = false; dire('choix');
    choixEl.innerHTML = `<h3>${titre}</h3><div class="cartes n${L.length}">${L.map((c, i) => `<button type="button" data-touche="Digit${i + 1}" style="--i:${i}" class="f-${CADEAUX[c].f}"${troc && !assez ? ' disabled' : ''}><span class="im"><img src="${photo(c)}" alt=""></span><em class="fam">${FAMILLES[CADEAUX[c].f]}</em><b class="nom">${CADEAUX[c].nom}${P.don(c) ? ` <small>×${P.don(c) + 1}</small>` : ''}</b>${apercu(c)}<span class="dit">${CADEAUX[c].dit}</span>${tactile ? '' : `<kbd>${i + 1}</kbd>`}</button>`).join('')}</div>${UNPAS}${troc ? `<p class="go">${bouton('KeyN', assez ? 'Non merci' : 'Pas assez de flamme', 'N')}</p>` : ''}`; viserCarte(tactile ? -1 : 0, true);
  }
  function viserCarte(i, sec) { const B = [...choixEl.querySelectorAll('.cartes button')]; choix.i = i < 0 ? -1 : (i + B.length) % B.length; B.forEach((b, k) => b.classList.toggle('on', k === choix.i)); if (!sec) dire('survole'); }
  function choisir(i) { if (!choix || T < choix.t + .25) return; const { k, L } = choix, c = L[i]; if (!c) return; if (k === 'hibou') { if (P.flamme <= REG.troc) { dire('non'); return; } } choixEl.querySelectorAll('.cartes button')[i].classList.add('pris'); dire('cadeau'); choix = null; occupe = true; const ev = k === 'hibou' ? P.troquer(c) : P.prendre(c); apres(.5, () => { fermer(); bord(); sc.h.joie = .7; sc.flamme(P.flamme / P.max); if (k === 'sortie' || k === 'lune') passer(); else { occupe = false; const v = ev.find(e => e[0] === 'vu'); if (v) sc.vu(v[1]); annoncer(); } }); }
  function refuser() { if (choix?.k !== 'hibou') return; choix = null; P.pause = null; fermer(); dire('attend'); annoncer(); }
  const fermer = () => { choixEl.hidden = true; choixEl.replaceChildren(); delete ui.dataset.choix; };
  // d'une clairière à l'autre, derrière un voile de brume
  function passer() { occupe = true; voile.classList.add('on'); total += P.allumes; if (!muet) { ecrire('pfiou:lampions', String(total)); garder(P.passees); } record = max(record, P.passees); apres(.6, () => { const ev = P.suivante(); if (!muet) garderPartie(); entrer(ev); }); }
  function entrer(ev = P.ev) {
    attente.length = 0; chemin = []; file = -2; M = new Map(); sc.charger(P); sc.mode('jeu', true); sc.h.fb = sc.h.f = P.flamme / P.max; son.choisir(sc.id); occupe = true; bord(true); poserPlaques(); monterBut(); popEl.replaceChildren(); aideEl.replaceChildren(); sc.piou = () => { if (st === 'play') dire('piou'); }; const m = P.c.monde, k = P.n % PAR_MONDE; apres(.08, () => voile.classList.remove('on')); if (!k) { apres(.3, () => { pop(P.c.nuit && !m ? `Nuit ${P.c.nuit + 1}<small>Plus froide : ${GEL[REG.gel(P.c.nuit)]} !</small>` : MONDES[m].nom, P.c.nuit && !m ? 3400 : 2400); dire('arrive'); }); }
    if (P.c.gardien) apres(.4, () => { const G = GARDIENS[m]; pop(`${G.nom}<small>${G.dit}<br>Derrière un arbre ou un rocher, tu es à l'abri.</small>`, 5200); dire(P.c.gardien); }), sc.mode('gardien', true), apres(2.6, () => sc.mode('jeu')); else if (MISSIONS[P.c.type]) apres(k ? .3 : 2.4, () => { pop(`${VERS[P.c.type]}<small>${MISSIONS[P.c.type]} !</small>`, 3600); dire('arrive'); });
    let t = .7; for (const e of ev) if (e[0] === 'plus' || e[0] === 'froid') { apres(t, () => nombre(e[0] === 'froid' ? `−${e[1]}<small>la nuit est froide</small>` : (CADEAUX[e[2]] ? mini(e[2]) : '') + '+' + e[1], -1, e[0] === 'froid' ? 'moins' : 'plus')); t += .5; } apres(P.c.gardien ? 2.7 : .6, () => { occupe = false; annoncer(); if (!P.n) aider('pas'); });
  }

  /* ── Les fiches ── */
  const fauve = () => { const q = POUVOIRS[P.animal]; return `<p class="pf-fauve"><img src="${photo(P.animal)}" alt=""><span><b>${q.nom}</b>${q.dit}</span></p>`; };
  const go = (...l) => `<p class="go">${l.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), rec = n => n ? `<p class="record">Ton record : ${s1(n, 'clairière')}</p>` : '';
  function accueil() {
    attente.length = 0; const g = lireGarde(), r = random(); P = new Partie(g ? { garde: g } : { graine: 1 + floor(r * 1e6), animal: uneFois(r), total }); P.neuf = !g; occupe = false; choix = null; fermer(); voile.classList.remove('on'); plEl.replaceChildren(); plaques = []; sc.charger(P); sc.vu([...P.c.sol.keys()].filter(i => P.c.ecart(i, P.i) < 3.4), true); sc.alerter(new Map()); sc.trace.montrer([]); sc.mode('pres', true); sc.h.fb = sc.h.f = 1; son.choisir(sc.id);
    panneau.replaceChildren(E('carte', `<h2>Pfiou</h2><p>Porte ta petite flamme jusqu'à la lune éteinte. Chaque pas l'use un peu : choisis bien ton chemin !</p>${fauve()}${rec(record)}${g ? go(bouton('Space', 'Continuer', 'Espace', 1), bouton('KeyR', 'Nouvelle flamme', 'R')) : go(bouton('Space', 'Jouer', 'Espace', 1))}`)); setSt('intro');
  }
  function begin(neuf, opt) { gagne = false; if (neuf || !P) { const r = random(); P = new Partie({ graine: 1 + floor(r * 1e6), animal: uneFois(random()), total, ...opt }); ecrire('pfiou:partie', ''); } else { P = new Partie(P.neuf ? { graine: P.graine, animal: P.animal, total } : { garde: P.resume() }); } panneau.replaceChildren(); fermer(); choix = null; setSt('play'); entrer(P.ev); }
  const mesCadeaux = () => { const L = Object.keys(P.dons).filter(k => P.don(k)); return `<div class="pf-liste"><div class="f-animal"><img src="${photo(P.animal)}" alt=""><b>${POUVOIRS[P.animal].nom}</b><span>${POUVOIRS[P.animal].dit}</span></div>${L.map(k => `<div class="f-${CADEAUX[k].f}"><img src="${photo(k)}" alt=""><b>${CADEAUX[k].nom}${P.don(k) > 1 ? ` ×${P.don(k)}` : ''}</b><span>${CADEAUX[k].dit}</span></div>`).join('')}</div>`; };
  function pause() { if (st !== 'play') return; setSt('pause'); panneau.replaceChildren(E('carte', `<h2 class="phrase">Pause</h2><p>${s1(P.passees, 'clairière')} ${P.passees > 1 ? 'traversées' : 'traversée'}</p>${rec(record)}${mesCadeaux()}${go(bouton('Space', 'Reprendre', 'Espace', 1), bouton('KeyR', 'Recommencer', 'R'), QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; panneau.replaceChildren(); setSt('play'); last = 0; }
  function finir() {
    const av = record, n = P.passees; total += P.allumes; record = max(record, n); if (!muet) { ecrire('pfiou:lampions', String(total)); ecrire('pfiou:partie', ''); garder(n); } const debut = acquis(total - P.lampions), a = acquis(total), neufs = a.cadeaux.filter(c => !debut.cadeaux.includes(c)), fl = a.flamme - debut.flamme;
    const part = a.suivant ? (total - a.avant) / (a.suivant - a.avant) * 100 : 100; attente.length = 0; plEl.replaceChildren(); plaques = [];
    panneau.replaceChildren(E('carte', `<h2 class="phrase">${gagne ? 'La lune te dit merci !' : 'Pfiou… éteinte !'}</h2><p class="pf-bilan">${s1(n, 'clairière')} ${n > 1 ? 'traversées' : 'traversée'}</p><p class="record">${n > av ? 'Nouveau record !' : `Ton record : ${s1(record, 'clairière')}`}</p>
    ${neufs.length || fl ? `<div class="pf-neufs"><p>Découvert pour la suite :</p>${neufs.map(c => `<span><img src="${photo(c)}" alt=""><b>${CADEAUX[c].nom}<small>${CADEAUX[c].dit}</small></b></span>`).join('')}${fl ? `<span><img src="${photo('simple')}" alt=""><b>Flamme de départ +${fl}</b></span>` : ''}</div>` : ''}
    <div class="pf-suite"><span class="lamp">${LAMPION}</span><span class="barre"><i style="width:${part}%"></i></span><span>${a.suivant ? `${s1(a.suivant - total, 'lampion')} avant une découverte` : 'Tout est découvert !'}</span></div>${go(bouton('Space', 'Rejouer', 'Espace', 1), QUITTER)}`)); setSt('end');
  }

  /* ── Commandes ── */
  const DIR = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
  function clef(e) {
    const c = e.code; if (dead || st === 'load') return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault?.();
    if (st === 'play') {
      if (choix) { if (e.repeat) return; if (/^(Digit|Numpad)[1-5]$/.test(c)) choisir(+c.at(-1) - 1); else if (c === 'ArrowLeft' || c === 'KeyA' || c === 'ArrowUp') viserCarte(choix.i - 1); else if (c === 'ArrowRight' || c === 'KeyD' || c === 'ArrowDown') viserCarte(choix.i + 1); else if (c === 'Space' || c === 'Enter') choisir(max(0, choix.i)); else if (c === 'KeyN') refuser(); else if (c === 'Escape' || c === 'KeyP') pause(); return; }
      if (c in DIR) { if (e.repeat && T < libre) return; if (!e.repeat) chemin = []; clavier = true; agir(DIR[c]); } else if (c === 'Space') { if (!e.repeat) { chemin = []; agir(-1); } } else if ((c === 'Escape' || c === 'KeyP') && !e.repeat) pause(); return;
    }
    if (e.repeat) return; if (st === 'intro') { if (c === 'Space' || c === 'Enter') begin(false); else if (c === 'KeyR' && !P.neuf) begin(true); else if (c === 'Escape') quitter(); }
    else if (st === 'pause') { if (c === 'Space' || c === 'Enter' || c === 'KeyP') reprendre(); else if (c === 'KeyR') begin(true); else if (c === 'Escape') quitter(); } else if (st === 'end') { if (c === 'Space' || c === 'Enter' || c === 'KeyR') begin(true); else if (c === 'Escape') quitter(); }
  }
  const quitter = () => { garder(record); done({ score: record }); }; let doigt = null;
  const bas = e => { audio.unlock(); if (st !== 'play' || e.button) return; doigt = { id: e.pointerId, x: e.clientX, y: e.clientY, fait: false }; };
  const glisse = e => { if (st !== 'play') return; if (e.pointerType === 'mouse' && !doigt) { const i = sc.viser(e.clientX, e.clientY); clavier = false; if (i !== survol) { survol = i; tracer(); } return; } if (!doigt || doigt.id !== e.pointerId || e.pointerType === 'mouse') return; const dx = e.clientX - doigt.x, dy = e.clientY - doigt.y; if (Math.hypot(dx, dy) > (doigt.fait ? 52 : 30)) { doigt.fait = true; doigt.x = e.clientX; doigt.y = e.clientY; chemin = []; clavier = true; agir(abs(dx) > abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0); } };
  const haut = e => { if (!doigt || doigt.id !== e.pointerId) return; const d = doigt; doigt = null; if (!d.fait) { aller(sc.viser(e.clientX, e.clientY)); if (e.pointerType !== 'mouse') survol = -1; } }, sortir = e => { if (e.pointerType === 'mouse') { survol = -1; if (sc && P) tracer(); } doigt = null; };
  zone.addEventListener('pointerdown', bas); zone.addEventListener('pointermove', glisse); zone.addEventListener('pointerup', haut); zone.addEventListener('pointercancel', () => { doigt = null; }); zone.addEventListener('pointerleave', sortir); addEventListener('keydown', clef); const redim = () => { sc?.taille(); }; addEventListener('resize', redim);

  /* ── La boucle ── */
  function pasDe(dt) { if (st !== 'pause') { T += dt; for (let k = 0; k < attente.length;) if (attente[k].t <= T) { const [a] = attente.splice(k, 1); a.f(); k = 0; } else k++; if (st === 'play') avancer(); sc.tick(dt); } if (!muet) son.vivre(st); }
  const finesse = creerFinesse(k => sc.affiner(k));
  function boucle(t) { if (dead) return; raf = requestAnimationFrame(boucle); if (vis.stop) return; const dt = min(.05, last ? Math.max(0, (t - last) / 1000) : .016); last = t; pasDe(dt); if (plaques.length) suivrePlaques(); sc.rendre(); finesse.image(t, st === 'play' && !vis.off); }
  const auto = r => { if (choix) { const L = choix.L, m = [...L].sort((a, b) => VALEUR.indexOf(a) - VALEUR.indexOf(b))[0]; if (T < choix.t + .3) return; if (choix.k === 'hibou' && P.flamme < 10) refuser(); else choisir(L.indexOf(m)); } else if (!occupe && T >= libre && !attente.some(a => a.t < T + .3)) agir(robot(P, r)); };
  setTimeout(() => { if (dead) return; sc = creerScene(scene, tactile); ph = null; sc.taille(); accueilAvecPhotos(); }, 30);
  function accueilAvecPhotos() { P = null; const tmp = new Partie({ graine: 1, animal: 'renard' }); sc.charger(tmp); ph = creerPhotos(sc.R, sc.env, k => { const b = creerBete(k, true); b.pose(.1, 0); return b.g; }); accueil(); const L = [...Object.keys(CADEAUX), ...ANIMAUX, ...Object.keys(VERS), 'ours', 'mammouth', 'baleine', 'simple']; (function suite() { if (dead || globalThis.EXPLIQUE) return; /* le relevé n'en a pas besoin */ const k = L.shift(); if (k) { photo(k); setTimeout(suite, 12); } })(); sc.tick(.016); sc.rendre(); preparerMatieres(sc.R, sc.S, sc.cam); $('.charge').remove(); raf = requestAnimationFrame(boucle); }

  return {
    etat: () => st, bilan: () => ({ score: P?.passees ?? 0, choix: P ? MONDES[P.c.monde].id : '', gagne }), pause, reprendre, sonNeuf() { }, destroy() { dead = true; cancelAnimationFrame(raf); son.arreter(); removeEventListener('keydown', clef); removeEventListener('resize', redim); ph?.destroy(); sc?.destroy(); ui.remove(); },
    dbg: { stop() { cancelAnimationFrame(raf); dead = true; }, releve: () => sc.releve(), vis, get sc() { return sc; }, get P() { return P; }, get T() { return T; }, get choix() { return choix; }, son, photo, agir, aller, menaces, begin: o => { muet = true; begin(true, o); }, // n : clairière, dons : cadeaux, flamme…
      ouvrir(n, { type = 'simple', graine = 7, animal = 'renard', dons = {}, flamme = 24, max: m = 26} = {}) { muet = true; panneau.replaceChildren(); fermer(); choix = null; P = new Partie({ garde: { graine, animal, n, type, dons, max: m, lampions: 0, passees: n, reserve: 0, connus: acquis(400).cadeaux, flamme } }); setSt('play'); entrer(P.ev); },
      sim(s, r = -1, pas = 1 / 30) { muet = true; vis.stop = true; for (let t = 0; t < s && st === 'play'; t += pas) { if (r >= 0) auto(r); pasDe(pas); } return { st, n: P.n, flamme: P.flamme, allumes: P.allumes }; }, auto: r => auto(r), proposer: ouvrirChoix, avance(s, pas = 1 / 30) { vis.stop = true; for (let t = 0; t < s; t += pas) pasDe(pas); }, voir() { if (plaques.length) suivrePlaques(); sc.rendre(); }, go() { vis.stop = false; last = 0; } },
  };
}
