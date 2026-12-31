// « Toc Toc » : une île à construire, où les animaux viennent frapper à la porte.
// L'île, ses habitants, la main du joueur et l'image viennent de rust/ (source : outils/scene-test/toctoc). Ici : fiches, palette, bulles, carnet, touches, sons, sauvegarde.
import { audio, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { creerSons } from './musique.js';
import { ELEMENTS, FAMILLES, HABITANTS, ILES, HEURES, MAISONS, FLEURS, VIVES, OBJET, PLANCHE } from './donnees.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';
const { min, max } = Math, IDS = Object.keys(ILES), BETES = Object.keys(HABITANTS), borne = (v, a, b) => max(a, min(b, v)), DENSITE = 1.5;
const SV = (d, v = 32) => `<svg viewBox="0 0 ${v} ${v}" aria-hidden="true">${d}</svg>`, TR = 'fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"';
const IC = {
  annule: SV(`<path d="M12 7l-6 6 6 6M7 13h11a6.500 6.500 0 0 1 0 13h-5" ${TR}/>`), gomme: SV('<path d="M18.500 5.500l8 8-12 12.500H9l-4.500-4.500z" fill="#ff9db4"/><path d="M4.500 21.500L11.500 14l8 8-4.500 4.500H9z" fill="#fff"/><path d="M18.500 5.500l8 8-12 12.500H9l-4.500-4.500zM11.500 14l8 8M8 28.500h19" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linejoin="round" stroke-linecap="round"/>'), main: SV(`<path d="M16 3.500v25M3.500 16h25M16 3.500l-4 4M16 3.500l4 4M16 28.500l-4-4M16 28.500l4-4M3.500 16l4-4M3.500 16l4 4M28.500 16l-4-4M28.500 16l-4 4" ${TR}/>`), tourne: SV(`<path d="M26 16a10 10 0 1 1-3.200-7.300M26.500 4v7h-7" ${TR}/>`),
  coeur: SV('<path d="M16 27.500C5 19.500 4 14 5.200 10.500 7 5.500 13.200 5.500 16 10.200c2.800-4.700 9-4.700 10.800.3C28 14 27 19.500 16 27.500z" fill="#ff6f91"/>'), maison: SV('<path d="M4 15.500L16 5l12 10.500" fill="none" stroke="#ff8a6a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 15v11.500h16V15l-8-7z" fill="#fff"/><path d="M13 26.500V21a3 3 0 0 1 6 0v5.500z" fill="#46b8a8"/>'), ferme: SV(`<path d="M8 8l16 16M24 8L8 24" ${TR}/>`), melange: SV('<circle cx="11" cy="11.500" r="6.500" fill="#ff7f6b"/><circle cx="21" cy="11.500" r="6.500" fill="#6fb7ff"/><circle cx="16" cy="20.500" r="6.500" fill="#8fdc8a"/>'),
  matin: SV('<path d="M4 23.500h24" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M8.500 20a7.500 7.500 0 0 1 15 0z" fill="#ffb36b"/><path d="M16 5v4M6.500 9.500l2.700 2.700M25.500 9.500l-2.700 2.700" stroke="#ffb36b" stroke-width="3" stroke-linecap="round"/>'), jour: SV('<circle cx="16" cy="16" r="6.500" fill="#ffc94d"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M7 7l2.700 2.700M22.300 22.300L25 25M25 7l-2.700 2.700M9.700 22.300L7 25" stroke="#ffc94d" stroke-width="3" stroke-linecap="round"/>'), couchant: SV('<path d="M4 23.500h24M9 28h14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M7.500 20a8.500 8.500 0 0 1 17 0z" fill="#ff7f6b"/>'), nuit: SV('<path d="M20.500 4.500A12 12 0 1 0 27.500 20 9.500 9.500 0 0 1 20.500 4.500z" fill="#8f9dff"/><circle cx="24" cy="9.500" r="1.800" fill="#ffe08a"/>'),
};
const MOMENT = { matin: 'Matin', jour: 'Midi', couchant: 'Soir', nuit: 'Nuit' }, FAM = ['maison', 'arbre', 'balancoire', 'moulin'], MODES = { poser: 0, gomme: 1, main: 2 };
// chaque élément et chaque animal a sa photo, dans une planche de 7 × 4 ; une planche n'est demandée qu'une fois
const planche = n => new URL(`img/${n}.webp`, import.meta.url).href, vues = new Map(), avancer = n => { if (!vues.has(n)) { const i = new Image(); i.src = planche(n); vues.set(n, i); } };
const photo = (n, k) => `<em class="im" style="--x:${k % 7};--y:${k / 7 | 0};background-image:url(${planche(n)})"></em>`, portrait = n => photo('betes', BETES.indexOf(n));
const gardee = () => IDS.includes(lire('toctoc:ici')) ? lire('toctoc:ici') : 'pre';
export const preparer = async (root, tactile) => { avancer(gardee()); const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: DENSITE }); return (r, o) => start(r, o, s); };

function start(root, { garder, tactile, done }, { moteur, toile }) {
  const ui = E('jeu toctoc', `<div class="tt-zone"></div><div class="tt-bulles"></div>
  <button type="button" class="capsule tt-gens" aria-label="Les habitants" data-touche="KeyN">${IC.maison}<b></b></button>
  <div class="tt-outils"></div><div class="tt-bas"><div class="tt-teintes"></div><div class="tt-ligne"><div class="tt-familles"></div><div class="tt-objets"></div></div></div>
  <div class="tt-pop"></div><div class="tt-carnet" hidden></div><div class="panneau"></div>`);
  root.append(ui); const $ = s => ui.querySelector(s), panneau = $('.panneau'), zone = $('.tt-zone'), bullesEl = $('.tt-bulles'), gensEl = $('.tt-gens'), outilsEl = $('.tt-outils'), objetsEl = $('.tt-objets'), famEl = $('.tt-familles'), teintesEl = $('.tt-teintes'), popEl = $('.tt-pop'), carnetEl = $('.tt-carnet');
  // T : habitants, île, moment, peut-on annuler, écran, case du curseur, visiteur, on frappe
  let st = 'load', T = moteur.tableau(), id = gardee(), over = false, h = 1, fam = 0, el = 'maison', outil = 'poser', teinte = -1, sale = 0, muet = false, demarre = false, surDe = 0, B = []; const vis = {}, son = creerSons(), fam_ = FAMILLES.map((f, i) => i ? f[1][0] : 'maison');
  const setSt = s => { st = s; ui.dataset.st = s; }, dire = (n, ...a) => { if (!muet) son[n]?.(...a); }, image = k => photo(id, PLANCHE.indexOf(k));
  const pop = (t, c = '', ms = 2600) => { const p = E('p ' + c, t); p.style.animationDuration = ms + 'ms'; popEl.replaceChildren(p); };

  /* ── Sauvegarde : deux copies à tour de rôle, la plus récente qui soit entière est reprise ── */
  const cle = (i, k) => `toctoc:ile:${i}:${k}`, lues = i => ['a', 'b'].map(k => { const t = lire(cle(i, k)), p = t ? t.indexOf(';') : -1, J = p > 0 ? t.slice(p + 1) : '', gens = J ? moteur.compter(i, J) : -1; return gens >= 0 && { J, gens, n: +t.slice(0, p) || 0, k }; }).filter(Boolean).sort((a, b) => b.n - a.n);
  let rang = 0, copie = 'a'; const relire = i => { const L = lues(i)[0]; rang = L ? L.n : 0; copie = L?.k === 'a' ? 'b' : 'a'; return L ? L.J : ''; };
  function sauver() { if (!demarre) return; sale = 0; ecrire(cle(id, copie), `${++rang};${moteur.ecrire()}`); copie = copie === 'a' ? 'b' : 'a'; scores[id] = moteur.tableau()[0]; garder(total()); }
  const scores = Object.fromEntries(IDS.map(i => [i, lues(i)[0]?.gens || 0])), total = () => IDS.reduce((s, i) => s + scores[i], 0), fetees = () => (lire('toctoc:fetes') || '').split(',');

  /* ── Moment du jour ── */
  const airDe = () => HEURES[h] === 'nuit' ? 'nuit' : id;
  function momentDit(n) { h = n; son.choisir(airDe()); const b = outilsEl.querySelector('[data-touche=KeyH]'); if (b) { b.innerHTML = IC[HEURES[h]]; b.title = MOMENT[HEURES[h]]; } }

  /* ── Accueil ── */
  function accueil() { sauver(); setSt('intro'); demarre = false; fermerCarnet(); choisirIle(id); }
  function choisirIle(i) { id = i; ecrire('toctoc:ici', i); avancer(i); moteur.accueil(i); raconter(); fiche(); }
  function fiche() { panneau.innerHTML = `<div class="carte tt-accueil"><h2>Toc Toc</h2><p>Construis ton île, et des animaux viendront y habiter !</p><div class="tt-iles">${IDS.map(i => `<button type="button" data-ile="${i}" class="${i}${i === id ? ' choisi' : ''}" aria-pressed="${i === id}"><b>${ILES[i]}</b><i>${IC.maison}<span>${scores[i]}/22</span></i></button>`).join('')}</div><div class="go">${bouton('Space', scores[id] || lues(id).length ? 'Continuer' : 'Jouer', 'Espace', 1)}</div></div>`; }
  panneau.addEventListener('click', e => { const b = e.target.closest('[data-ile]'); if (!b) return; audio.unlock(); dire('page'); if (b.dataset.ile !== id) { choisirIle(b.dataset.ile); } });

  /* ── Jouer ── */
  function begin(i = id) { audio.unlock(); id = i; ecrire('toctoc:ici', i); avancer(i); const bon = moteur.jouer(i, relire(i)); ouvrir(); setSt('play'); demarre = true; panneau.innerHTML = ''; if (!bon) sauver(); pop(ILES[i], 'titre'); }
  function ouvrir() { outil = 'poser'; raconter(); palette(); outils(); compteur(); prendre(); }
  let nGens = -1; const compteur = v => { nGens = T[0]; gensEl.querySelector('b').textContent = `${nGens}/22`; if (v) { gensEl.classList.remove('saut'); void gensEl.offsetWidth; gensEl.classList.add('saut'); } };

  /* ── Palette et outils ── */
  function palette() { famEl.innerHTML = FAMILLES.map(([n], i) => `<button type="button" data-f="${i}" class="${i === fam ? 'on' : ''}" aria-label="${n}" title="${n}">${image(FAM[i])}</button>`).join(''); objetsEl.innerHTML = FAMILLES[fam][1].map((k, i) => `<button type="button" data-k="${k}" style="--i:${i}" class="${k === el ? 'on' : ''}" aria-label="${ELEMENTS[k][0]}" title="${ELEMENTS[k][0]}">${image(k)}${tactile ? '' : `<kbd>${i + 1}</kbd>`}</button>`).join(''); teintes(); souhaits(true); }
  const nuancier = k => k === 'maison' ? MAISONS : (k === 'fleurs' ? FLEURS : VIVES).map(c => [c, c]);
  function teintes() { if (!ELEMENTS[el][1] || outil !== 'poser') { teintesEl.innerHTML = ''; return; } teintesEl.innerHTML = `<button type="button" data-t="-1" class="${teinte < 0 ? 'on' : ''}" aria-label="Couleurs mélangées">${IC.melange}</button>` + nuancier(el).map(([a, b], i) => `<button type="button" data-t="${i}" class="${teinte === i ? 'on' : ''}" aria-label="Couleur ${i + 1}" style="background:linear-gradient(${b} 44%,${a} 45%)"></button>`).join(''); }
  function choisir(k, sans) { if (!ELEMENTS[k]) return; const f = FAMILLES.findIndex(f => f[1].includes(k)), autre = f !== fam; el = k; fam = f; fam_[f] = k; outil = 'poser'; outils(); if (autre) palette(); else { for (const b of objetsEl.children) b.classList.toggle('on', b.dataset.k === k); teintes(); } prendre(); if (!sans) dire('touche'); }
  const OUTILS = [['KeyZ', 'annule', 'Annuler'], ['KeyX', 'gomme', 'Gomme'], ['KeyB', 'main', 'Déplacer'], ['KeyE', 'tourne', "Tourner l'île"], ['KeyH', '', 'Changer le moment']];
  function outils() { outilsEl.innerHTML = OUTILS.map(([t, i, n]) => `<button type="button" data-o="${t}" ${t === 'KeyH' ? 'data-touche="KeyH"' : ''} class="${(i === outil) ? 'on' : ''}${t === 'KeyZ' && !T[3] ? ' vide' : ''}" aria-label="${n}" title="${n}">${i ? IC[i] : IC[HEURES[h]]}</button>`).join(''); }
  const prendre = () => moteur.prendre(el, MODES[outil], teinte);
  const prendreOutil = o => { outil = outil === o ? 'poser' : o; dire('touche'); outils(); teintes(); for (const b of objetsEl.children) b.classList.toggle('on', outil === 'poser' && b.dataset.k === el); prendre(); };
  outilsEl.addEventListener('click', e => { const o = e.target.closest('[data-o]')?.dataset.o; if (!o || st !== 'play' || o === 'KeyH') return; audio.unlock(); moteur.souris(); if (o === 'KeyZ') moteur.annuler(); else if (o === 'KeyX') prendreOutil('gomme'); else if (o === 'KeyB') prendreOutil('main'); else if (o === 'KeyE') moteur.tourner(Math.PI / 4); });
  $('.tt-bas').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || st !== 'play') return; b.blur(); audio.unlock(); if (b.dataset.k) choisir(b.dataset.k); else if (b.dataset.f) { fam = +b.dataset.f; choisir(fam_[fam]); palette(); } else if (b.dataset.t) { teinte = +b.dataset.t; dire('couleur', teinte + 1); teintes(); prendre(); } });
  // ce que veut le visiteur brille doucement dans la palette
  const objetDe = k => OBJET[k] || k, imageDe = k => image(k === 'terrier' ? 'colline' : k);
  let cleS = ''; function souhaits(force) { const L = new Set(); for (const [genre, , , , , v] of B) if (genre === 'veut') for (const m of v) L.add(objetDe(m[0])); else if (genre === 'envie') L.add(v); const c = [...L].join(); if (c === cleS && !force) return; cleS = c; for (const b of objetsEl.children) b.classList.toggle('veut', L.has(b.dataset.k)); [...famEl.children].forEach((b, i) => b.classList.toggle('veut', FAMILLES[i][1].some(k => L.has(k)))); }

  /* ── Souris et doigts : le moteur sait ce qu'ils touchent ── */
  const souris = e => e.pointerType === 'mouse';
  function debut(e) { if (st !== 'play' || !carnetEl.hidden) return; audio.unlock(); e.preventDefault(); try { zone.setPointerCapture(e.pointerId); } catch { /* doigt déjà levé */ } moteur.appuyer(e.pointerId, e.clientX, e.clientY, e.button, e.shiftKey); }
  function mouvement(e) { moteur.bouger(e.pointerId, e.clientX, e.clientY, souris(e), Math.hypot(e.movementX, e.movementY) > 0); }
  const finDoigt = e => moteur.lacher(e.pointerId, e.type === 'pointercancel', souris(e));
  // un doigt posé sur une bulle compte pour pincer et tourner
  bullesEl.addEventListener('pointerdown', e => { if (st !== 'play' || souris(e)) return; if (moteur.doigts()) debut(e); else moteur.poser_doigt(e.pointerId, e.clientX, e.clientY); });
  zone.addEventListener('pointerdown', debut); zone.addEventListener('pointermove', mouvement); bullesEl.addEventListener('pointermove', mouvement); for (const n of ['pointerup', 'pointercancel']) { zone.addEventListener(n, finDoigt); bullesEl.addEventListener(n, finDoigt); } zone.addEventListener('pointerleave', () => moteur.sortir()); zone.addEventListener('contextmenu', e => e.preventDefault()); zone.addEventListener('wheel', e => { if (st !== 'play') return; e.preventDefault(); moteur.molette(e.deltaY, e.ctrlKey); }, { passive: false });

  /* ── Bulles : ce que veut le visiteur, « toc toc », les envies ── */
  const bulles = new Map(); function majBulles() {
    B = st === 'play' ? JSON.parse(moteur.bulles()) : []; const vus = new Set(); if (carnetEl.hidden) for (const [genre, a, x, y, vu, v] of B) {
      vus.add(genre + a); let e = bulles.get(genre + a); const c = JSON.stringify(v); if (!e) { e = E('tt-bulle ' + genre, '', 'button'); e.type = 'button'; bullesEl.append(e); bulles.set(genre + a, e); e.onclick = () => { audio.unlock(); if (genre === 'toc') moteur.ouvrir_porte(); else if (e.dataset.k) choisir(e.dataset.k); }; }
      if (e.dataset.c !== c) { e.dataset.c = c; if (genre === 'toc') { e.innerHTML = '<b>Toc toc !</b>'; e.setAttribute('aria-label', 'Ouvrir la porte'); } else if (genre === 'envie') { e.dataset.k = v; e.innerHTML = image(v) + IC.coeur; e.setAttribute('aria-label', ELEMENTS[v][0]); } else { e.dataset.k = objetDe(v[0][0]); e.setAttribute('aria-label', `${HABITANTS[a]} voudrait : ${v.map(m => ELEMENTS[objetDe(m[0])][0]).join(', ')}`); e.innerHTML = v.slice(0, 2).map(([k, n, la]) => `<span>${imageDe(k)}${n > 1 ? `<i>${Array.from({ length: min(n, 10) }, (_, q) => `<u${q < la ? ' class="on"' : ''}></u>`).join('')}</i>` : ''}</span>`).join(''); } e.classList.remove('neuf'); void e.offsetWidth; e.classList.add('neuf'); }
      const w = e.offsetWidth / 2 + 8, hh = e.offsetHeight + 14, bas = innerHeight - $('.tt-bas').offsetHeight - 14; e.style.visibility = vu ? 'visible' : 'hidden'; e.style.translate = `${borne(x, w, innerWidth - w)}px ${borne(y, hh + 58, bas)}px`;
    }
    for (const [k, e] of bulles) if (!vus.has(k)) { e.remove(); bulles.delete(k); }
  }

  /* ── Carnet des habitants ── */
  function carnet() { if (!carnetEl.hidden) return fermerCarnet(); dire('page'); const L = JSON.parse(moteur.carnet()); carnetEl.hidden = false; moteur.lire(true); ui.dataset.carnet = 1; carnetEl.innerHTML = `<div class="tt-feuille" role="dialog" aria-label="Les habitants"><header>${IC.maison}<h3>Les habitants</h3><b>${L.filter(q => q[1]).length}/22</b><button type="button" class="tt-x" aria-label="Fermer">${IC.ferme}</button></header><div class="tt-liste">${L.map(([n, la, m]) => `<button type="button" data-h="${n}" ${m[0] ? `data-m="${objetDe(m[0][0])}"` : ''} class="${la ? 'la' : ''}"><span class="tt-tete">${portrait(n)}</span>${la ? `<b>${HABITANTS[n]}</b>` : `<i>${m.length ? '' : IC.coeur}${m.slice(0, 2).map(([k, q, a]) => `<span>${imageDe(k)}${q > 1 ? `<small>${a}/${q}</small>` : ''}</span>`).join('')}</i>`}</button>`).join('')}</div></div>`; }
  const fermerCarnet = () => { if (carnetEl.hidden) return; carnetEl.hidden = true; moteur.lire(false); delete ui.dataset.carnet; carnetEl.innerHTML = ''; };
  carnetEl.addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (e.target.closest('.tt-x') || !e.target.closest('.tt-feuille')) { dire('page'); return fermerCarnet(); } if (!b) return; if (b.classList.contains('la')) { fermerCarnet(); moteur.voir(b.dataset.h); } else if (b.dataset.m) { fermerCarnet(); choisir(b.dataset.m); } });

  /* ── Ce que le moteur raconte ── */
  const FAITS = {
    son: n => dire(n), pose: (k, n) => dire('pose', k, n), heure: momentDit, outils, change() { sale = .7; outils(); }, bruit(n, a) { if (st === 'play' || st === 'end') dire(n, { id: a }); },
    bienvenue(a) { compteur(1); sale = .3; dire('bienvenue'); pop(`${portrait(a)}<span>${HABITANTS[a]} s’installe !</span>`, 'nouveau', 3600); },
    complet() { if (!fetees().includes(id)) feter(); },
  };
  function raconter() { T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x); if (T[0] !== nGens) compteur(); }
  function feter() { ecrire('toctoc:fetes', [...fetees().filter(Boolean), id].join()); sauver(); setSt('end'); moteur.ecran(3); dire('fete'); panneau.innerHTML = `<div class="carte tt-fin"><h2 class="phrase">L’île est au complet !</h2><p class="record">${ILES[id]} · 22 habitants</p><div class="go">${bouton('Space', 'Continuer', 'Espace', 1)}${bouton('KeyC', 'Une autre île', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</div></div>`; }
  function pause() { if (st !== 'play') return; fermerCarnet(); sauver(); setSt('pause'); moteur.ecran(2); panneau.innerHTML = `<div class="carte"><h2>Pause</h2><p class="record">${ILES[id]} · ${T[0]}/22 habitants</p><div class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${bouton('KeyC', 'Les îles', 'C')}${bouton('KeyR', 'Recommencer', 'R')}${bouton('Escape', 'La Récré', 'Échap')}</div></div>`; }
  function demander() { surDe = 1; panneau.innerHTML = `<div class="carte"><h2 class="phrase">Repartir d’une île neuve ?</h2><div class="go">${bouton('Space', 'Non, je garde', 'Espace', 1)}${bouton('KeyR', 'Oui', 'R')}</div></div>`; }
  function recommencer() { surDe = 0; moteur.recommencer(); ouvrir(); setSt('play'); panneau.innerHTML = ''; vue.reprendre(); sauver(); dire('page'); }
  function reprendre() { if (st !== 'pause') return; surDe = 0; panneau.innerHTML = ''; setSt('play'); moteur.ecran(1); vue.reprendre(); }

  /* ── Boucle ── */
  const TENUES = { KeyQ: 1, KeyE: 2, Equal: 4, NumpadAdd: 4, BracketRight: 4, Minus: 8, NumpadSubtract: 8 }, tenues = new Set();
  function image_(dt) { if (st === 'play' && sale > 0 && (sale -= dt) <= 0) sauver(); moteur.avancer(dt, st === 'play' ? [...tenues].reduce((s, c) => s | TENUES[c], 0) : 0); raconter(); son.vivre(st); majBulles(); if (st === 'play') souhaits(); }
  const vue = piloter(root, moteur, toile, { image: image_, arret: () => st === 'pause', densite: DENSITE, tactile });

  /* ── Clavier ── */
  const quitter = () => { if (over) return; over = true; sauver(); done({ score: total() }); };
  const FL = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const kd = e => {
    const c = e.code; if (st === 'load' || e.metaKey || e.ctrlKey || e.altKey) { if ((e.metaKey || e.ctrlKey) && c === 'KeyZ' && st === 'play' || (e.metaKey || e.ctrlKey) && e.key === 'z' && st === 'play') { e.preventDefault(); moteur.annuler(); } return; } if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace'].includes(c) || c === 'Tab' && st === 'play' && carnetEl.hidden) e.preventDefault();
    if (st === 'play') {
      if (!carnetEl.hidden) { if (!e.repeat && ['Escape', 'KeyN', 'Space'].includes(c) && !(c === 'Space' && e.target.closest?.('.tt-carnet'))) { dire('page'); fermerCarnet(); } return; } if (FL[c]) return moteur.curseur(...FL[c]); if (TENUES[c]) { tenues.add(c); return; } if (e.repeat) return; audio.unlock();
      if (c === 'Space' || c === 'Enter') moteur.valider();
      else if (c === 'KeyX' || c === 'Backspace' || c === 'Delete') { if (!moteur.effacer_ici()) prendreOutil('gomme'); } else if (c === 'KeyZ' || c === 'KeyU') moteur.annuler(); else if (c === 'KeyB') { if (!moteur.porter_ici()) prendreOutil('main'); } else if (c === 'KeyC') { teinte = teinte > 4 ? -1 : teinte + 1; dire('couleur', teinte + 1); teintes(); prendre(); } else if (c === 'KeyH') { regler((h + 1) % 4); dire('heure'); pop(MOMENT[HEURES[h]], 'titre', 1500); } else if (c === 'KeyN') carnet(); else if (c === 'KeyT') moteur.ouvrir_porte(); else if (c === 'Tab' || c === 'KeyF') { fam = (fam + (e.shiftKey ? 3 : 1)) % 4; choisir(fam_[fam]); palette(); } else if (/^(Digit|Numpad)[1-6]$/.test(c)) choisir(FAMILLES[fam][1][+c.at(-1) - 1]); else if (c === 'KeyP' || c === 'Escape') { if (!moteur.relacher()) pause(); } return;
    } if (e.repeat) return;
    if (st === 'intro') { if (c === 'Space' || c === 'Enter') { if (e.target.dataset?.ile) { e.target.click(); return; } begin(); } else if (FL[c]) { choisirIle(IDS[(IDS.indexOf(id) + (FL[c][0] + FL[c][1] * (innerWidth < innerHeight ? 2 : 1)) + 4) % 4]); dire('page'); } else if (/^Digit[1-4]$/.test(c)) choisirIle(IDS[+c.at(-1) - 1]); else if (c === 'Escape') quitter(); }
    else if (st === 'pause') { if (surDe) { if (c === 'KeyR') recommencer(); else if (c === 'Space' || c === 'Enter' || c === 'Escape') { surDe = 0; setSt('play'); pause(); } return; } if (c === 'Space' || c === 'Enter' || c === 'KeyP') { audio.unlock(); reprendre(); } else if (c === 'KeyR') demander(); else if (c === 'KeyC') accueil(); else if (c === 'Escape') quitter(); }
    else if (st === 'end') { if (c === 'Space' || c === 'Enter') { panneau.innerHTML = ''; setSt('play'); moteur.ecran(1); } else if (c === 'KeyC') accueil(); else if (c === 'Escape') quitter(); }
  }, ku = e => { tenues.delete(e.code); }, flou = () => tenues.clear(); addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', flou);
  const regler = (n, net = false) => { moteur.regler(n, net); raconter(); }, partir = () => { if (st === 'play' || st === 'pause') sauver(); }, cache = () => document.hidden && partir(); addEventListener('pagehide', partir); document.addEventListener('visibilitychange', cache);

  accueil(); vue.partir(); setTimeout(() => { for (const n of [...IDS, 'betes']) avancer(n); }, 1500);
  const avance = s => { vue.arreter(); muet = true; for (let i = 0; i < s * 30; i++) image_(1 / 30); muet = false; moteur.dessiner(); return { st, gens: T[0], visiteur: BETES[T[6]], toc: !!T[7] }; };
  return {
    etat: () => st, bilan: () => ({ score: st === 'intro' ? undefined : T[0], choix: st === 'intro' || st === 'load' ? undefined : ILES[id], gagne: st === 'end' || undefined, libre: true }), pause, reprendre, sonNeuf() { son.choisir(airDe()); },
    destroy() { son.arreter(); vue.detruire(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', flou); removeEventListener('pagehide', partir); document.removeEventListener('visibilitychange', cache); ui.remove(); },
    dbg: {
      vis, begin, accueil, pause, carnet, choisir, regler, sauver, feter, portrait, image, moteur, toile, enlever: i => moteur.enlever(i), annuler: () => moteur.annuler(), poser(i, k, t = -1) { if (k) choisir(k, true); teinte = t; prendre(); return moteur.poser(i); },
      get st() { return st; }, get id() { return id; }, get T() { return T; }, get cur() { return moteur.tableau()[5]; }, get el() { return el; }, get outil() { return outil; }, stop: vue.arreter, go: vue.partir, sim: avance,
      // la caméra : angle, élévation, distance, centre
      vue: (a = .5, e = .6, d = 36, x = 0, z = 0) => moteur.placer(a, e, d, x, z),
      // remplace l'île par le village de l'accueil, sans rien sauver ; peuple : nombre d'habitants déjà là
      village(i = id, peuple = 12) { begin(i); demarre = false; moteur.village(i, peuple); ouvrir(); },
      // construit tout seul ce que demandent les visiteurs, jusqu'à accueillir n habitants
      robot(n = 22, max_ = 400) { let g = 0; while (T[0] < n && g++ < max_) { moteur.construire(); avance(1); moteur.ouvrir_porte(); } return { gens: T[0], poses: g }; },
    },
  };
}
