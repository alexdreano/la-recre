// « Boing » : un mini-golf où la balle est un animal.
// Règles, caméra, mouvements et image viennent de rust/ (source : outils/scene-test/boing). Ici : écrans, commandes, sons et sauvegarde.
import { E as el, bouton } from './cadre.js';
import { audio, lire, ecrire } from './son.js';
import { creerMusique } from './musique.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';
const { max, min } = Math, DENSITE = 2, borne = (v, a = 0, b = 1) => max(a, min(b, v)), doux = (a, b, v) => { const u = borne((v - a) / (b - a)); return u * u * (3 - 2 * u); }, tire = l => l[Math.random() * l.length | 0];
const I = { // icônes en relief
  etoile: '<svg viewBox="0 0 32 32"><path d="M16 2.500l4 8.600 9.300 1.200-6.900 6.400 1.800 9.300L16 23.400 7.800 28l1.800-9.300-6.900-6.400 9.300-1.200z" fill="#ffc531" stroke="#fff3c4" stroke-width="1.600" stroke-linejoin="round"/><path d="M16 6l2.700 6 6 .8-9 1.700z" fill="#ffe894"/></svg>',
  drapeau: '<svg viewBox="0 0 32 32"><ellipse cx="13" cy="27.500" rx="9" ry="2.800" fill="#00000055"/><path d="M12 27V4" stroke="#fff6e6" stroke-width="3" stroke-linecap="round"/><path d="M13.500 4.500 28 9.500l-14.500 6z" fill="#ff5f4a"/><path d="M13.500 4.500 28 9.500l-14.500 1z" fill="#ff8a70"/></svg>',
  oeil: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16s5-8.500 13-8.500S29 16 29 16s-5 8.500-13 8.500S3 16 3 16z"/><circle cx="16" cy="16" r="4" fill="currentColor"/></svg>',
  couronne: '<svg viewBox="0 0 32 32"><path d="M4 9l6 5.500L16 5l6 9.500L28 9l-2.500 15h-19z" fill="#ffc531" stroke="#fff3c4" stroke-width="1.600" stroke-linejoin="round"/><circle cx="16" cy="19" r="2.400" fill="#ff5f7a"/></svg>',
  main: '<svg viewBox="0 0 48 60"><path d="M17 30V10a5 5 0 0 1 10 0v15l11 3c4 1 6 4 5 8l-3 13c-1 4-4 7-9 7h-6c-4 0-6-2-8-5L7 38c-3-5 3-9 7-6z" fill="#fff" stroke="#4a3a6a" stroke-width="3" stroke-linejoin="round"/></svg>',
};
const LIEUX = [{ id: 'potager', nom: 'Le potager' }, { id: 'gouter', nom: 'Le goûter' }, { id: 'etoiles', nom: 'Les étoiles' }];
const TROUS = [['escargot', "L'escargot pressé"], ['moulin', 'Le moulin'], ['taupes', 'Les taupes'], ['arrosoir', "L'arrosoir"], ['plongeon', 'Le grand saut'], ['citrouille', 'La citrouille qui tourne'], ['flans', 'Les flans'], ['grille', 'Le grille-pain'], ['tasses', 'La valse des tasses'], ['donut', 'Le donut géant'], ['biscuits', 'Les biscuits flottants'], ['gateau', 'La pièce montée'], ['planetes', 'Les planètes'], ['cometes', 'La piste des comètes'], ['canon', 'Le canon à confettis'], ['soucoupe', 'La soucoupe volante'], ['portes', 'Les portes magiques'], ['baladeur', "Le trou qui s'enfuit"]].map(([id, nom]) => ({ id, nom }));
const bits = n => (n & 1) + (n >> 1 & 1) + (n >> 2 & 1), pl = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
export const preparer = async (root, tactile) => { const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: DENSITE }); return (r, o) => start(r, o, s); };

function start(scene, { best, garder, tactile, done }, { moteur, toile }) {
  const Q = new URLSearchParams(location.search), vis = {}, mus = creerMusique();
  const ui = el('jeu boing', `<div class="bo-haut"><div class="capsule bo-qui" hidden></div><div class="capsule bo-trou">${I.drapeau}<b></b></div><div class="capsule bo-coups"></div><div class="capsule bo-et">${I.etoile}</div></div>
<div class="bo-appel"></div><div class="bo-main">${I.main}</div><div class="bo-astuce"></div><button type="button" class="bo-vue" aria-label="Voir tout le trou">${I.oeil}</button><div class="bo-ecran"></div><div class="bo-rideau">${I.drapeau}</div>`); scene.append(ui);
  const $ = s => ui.querySelector(s), ecran = $('.bo-ecran'), appel = $('.bo-appel'), voile = $('.bo-rideau'), mainEl = $('.bo-main');
  /* sauvegarde : trois étoiles par trou (fini, dans le par, étoile attrapée) et le meilleur nombre de coups */
  let etoiles = Array.from({ length: 18 }, (_, i) => +(lire('boing:etoiles') || '')[i] & 7 || 0), coupsMin; try { coupsMin = JSON.parse(lire('boing:coups')) || {}; } catch { coupsMin = {}; }
  moteur.sauvegarde(Uint8Array.from(etoiles), Uint32Array.from({ length: 18 }, (_, i) => coupsMin[i] || 0)); if (Q.get('animal')) moteur.animal(Q.get('animal'));
  const total = () => etoiles.reduce((a, b) => a + bits(b), 0), duLieu = l => etoiles.slice(l * 6, l * 6 + 6).reduce((a, b) => a + bits(b), 0);
  // T : phase, trou, coups, par, gagné sur ce trou, joueur, nombre de joueurs, force, vue d'ensemble, vitesse au sol, rideau, temps du trou, balle à l'écran
  let st = 'load', ph = 'accueil', T = moteur.tableau(), F = JSON.parse(moteur.fiche()), occupe = false, combien = 1, lieuChoisi = borne((+Q.get('lieu') || 1) - 1, 0, 2) | 0, tour = 0, dit = '', fini = false; const setSt = s => { st = s; ui.dataset.st = s; };

  /* ── Écrans ── */
  const tete = (i, c = '') => `<u class="tete ${c}" style="--i:${i}"></u>`, astuce = t => { $('.bo-astuce').innerHTML = t ? `<div class="capsule">${t}</div>` : ''; }, mot = (t, c = '') => { appel.innerHTML = `<div class="mot petit ${c}">${t}</div>`; };
  function accueil() { setSt('intro'); ecran.innerHTML = `<div class="panneau"><div class="carte"><h2>Boing</h2><p>Du mini-golf où la balle, c'est toi.</p>${best || total() ? `<p class="record">Record : ${pl(total(), 'étoile')} sur 54</p>` : ''}<div class="go">${bouton('Space', 'Jouer', 'Espace', true)}</div></div></div>`; }
  function choix() { setSt('choix'); ph = 'accueil'; ui.dataset.ph = ph; dit = ''; appel.innerHTML = ''; astuce(''); ecran.innerHTML = `<div class="panneau"><div class="carte large"><h2 class="phrase">Où joue-t-on ?</h2><div class="bo-lieux">${LIEUX.map((L, l) => `<div class="bo-lieu${l === lieuChoisi ? ' on' : ''}"><button type="button" data-touche="Digit${l + 1}" style="background-image:url(img/${L.id}.jpg)"><strong>${L.nom}</strong><span>${I.etoile}<b>${duLieu(l)}</b>/18</span></button><nav aria-label="Commencer à un trou">${Array.from({ length: 6 }, (_, i) => `<button type="button" data-touche="Trou${l * 6 + i}" class="e${bits(etoiles[l * 6 + i])}" aria-label="Trou ${i + 1}">${i + 1}</button>`).join('')}</nav></div>`).join('')}</div><div class="bo-nb"><span>Joueurs</span>${[1, 2, 3, 4].map(k => `<button type="button" data-touche="Joueurs${k}" class="${k === combien ? 'on' : ''}">${k}</button>`).join('')}</div>${tactile ? '' : `<p class="bo-cles"><kbd>←</kbd><kbd>→</kbd> parcours <kbd>↑</kbd><kbd>↓</kbd> joueurs <kbd>Espace</kbd> jouer</p>`}</div></div>`; }
  function hud() { // refait seulement quand quelque chose a changé
    const [, n, c, par, bit, j, nb] = T, d = [n, c, par, bit & 4, j, nb].join(); if (d === dit || st === 'intro' || st === 'choix') return; const saute = dit && c && +dit.split(',')[1] === c - 1; dit = d;
    $('.bo-trou b').innerHTML = `${n % 6 + 1}<small>/6</small>`; $('.bo-coups').innerHTML = Array.from({ length: max(par, c) }, (_, i) => `<i class="${i < c ? i < par ? 'oui' : 'trop' : ''}${saute && i === c - 1 ? ' neuf' : ''}"></i>`).join(''); $('.bo-et').classList.toggle('oui', !!(bit & 4)); const w = $('.bo-qui'); w.hidden = nb < 2; w.innerHTML = tete(F.joueurs[j]?.i ?? 0);
  }
  function tableau() { const n = T[1], m = min(...F.joueurs.map(q => q.somme)); ecran.innerHTML = `<div class="bo-tableau"><h3>${TROUS[n].nom}</h3>${F.joueurs.map(q => `<div class="ligne">${tete(q.i)}<span>${q.res.map((r, i) => `<b class="${i === n % 6 ? 'ici' : ''}">${r?.c ?? '·'}</b>`).join('')}</span><strong>${q.somme}${q.somme === m ? I.couronne : ''}</strong></div>`).join('')}<div class="go">${bouton('Space', n % 6 === 5 ? 'Le podium' : 'Trou suivant', 'Espace', true)}</div></div>`; }
  function bilanFinal() {
    const l = T[1] / 6 | 0; let corps; setSt('end'); mus.victoire(); appel.innerHTML = '';
    if (F.joueurs.length === 1) { const q = F.joueurs[0], fait = q.res.filter(Boolean), ici = fait.reduce((a, r) => a + bits(r.bit), 0); corps = `<h2 class="phrase">${fait.length === 6 && ici === 18 ? 'Parcours parfait !' : 'Parcours fini !'}</h2><div class="res"><b>${ici}</b>${I.etoile}<small>en ${pl(q.somme, 'coup')}</small></div><div class="bo-bilan">${q.res.map((r, i) => r ? `<div><small>${i + 1}</small>${[1, 2, 4].map(k => `<i class="${r.bit & k ? 'oui' : ''}">${I.etoile}</i>`).join('')}</div>` : '').join('')}</div><p class="record">${F.gagnes ? `${pl(F.gagnes, 'nouvelle')} étoile${F.gagnes > 1 ? 's' : ''} · ` : ''}${LIEUX[l].nom} : ${duLieu(l)} sur 18</p>`; }
    else { const R = F.rang.map(i => F.joueurs[i]), m = R[0].somme; corps = `<h2 class="phrase">${R.filter(q => q.somme === m).length > 1 ? 'Égalité !' : 'Et la couronne va à…'}</h2><div class="bo-classe">${R.map(q => `<div class="${q.somme === m ? 'un' : ''}">${tete(q.i)}<b>${q.somme}</b><small>coups</small>${q.somme === m ? I.couronne : ''}</div>`).join('')}</div>`; }
    ecran.innerHTML = `<div class="panneau"><div class="carte">${corps}<div class="go">${l < 2 ? bouton('Space', LIEUX[l + 1].nom, 'Espace', true) : bouton('Space', 'Choisir un parcours', 'Espace', true)}${bouton('KeyR', 'Rejouer', 'R')}${bouton('Escape', 'La Récré', 'Échap')}</div></div></div>`;
  }
  function pause() { if (st !== 'play') return; setSt('pause'); moteur.pause(true); mus.pause(true); mus.roule(0); ecran.innerHTML = `<div class="panneau"><div class="carte"><h2>Pause</h2><p>${TROUS[T[1]].nom}</p><div class="go">${bouton('Space', 'Reprendre', 'Espace', true)}${bouton('KeyR', 'Recommencer', 'R')}${bouton('KeyC', 'Autre parcours', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</div></div></div>`; }
  function reprendre() { if (st !== 'pause') return; mus.pause(false); setSt('play'); moteur.pause(false); ecran.innerHTML = ''; if (ph === 'tableau') tableau(); vue.reprendre(); }
  const quitter = () => { if (fini) return; fini = true; garder(total()); done({ score: total() }); }, jouer = (l, d = 0, nb = combien) => { occupe = true; moteur.jouer(l, d, nb); }, recommencer = () => { occupe = true; moteur.recommencer(); };

  /* ── Ce que le moteur raconte ── */
  const PH = {
    survol() { const n = T[1], k = F.coups[n]; setSt('play'); ecran.innerHTML = ''; mus.vole(); appel.innerHTML = `<div class="titre"><i>${n % 6 + 1}</i><div><strong>${TROUS[n].nom}</strong><small>${T[6] > 1 ? `${tete(F.joueurs[T[5]].i)} À toi !` : `En ${T[3]} coups pour l'étoile${k ? ` · meilleur : ${k}` : ''}`}</small></div></div>`; astuce(''); },
    vise() { appel.innerHTML = ''; $('.bo-vue').classList.remove('on'); const neuf = !lire('boing:vu'); ui.classList.toggle('montre', neuf); if (neuf) astuce(tactile ? 'Tire en arrière, puis lâche !' : 'Tire en arrière avec la souris, puis lâche !'); else if (!T[2] && T[1] % 6 === 0 && !tactile) astuce('Souris, ou <kbd>←</kbd><kbd>→</kbd> et <kbd>Espace</kbd>'); },
    frappe() { astuce(''); ui.classList.remove('montre'); ecrire('boing:vu', '1'); }, roule(avant) { if (avant === 'perdu') appel.innerHTML = ''; else PH.frappe(); }, aide: () => mot('Je finis à pied !'), tableau() { appel.innerHTML = ''; tableau(); mus.appelle(); },
  };
  const FAITS = {
    ph(p) { const avant = ph; ph = p; ui.dataset.ph = p; PH[p]?.(avant); }, lieu: l => mus.air(LIEUX[l].id), rideau(oui) { voile.classList.toggle('on', !!oui); occupe = !!oui; }, clic: () => mus.clic(), cran: c => mus.cran(c), poc: f => mus.poc(f),
    bord: f => mus.bord(f, LIEUX[T[1] / 6 | 0].id), sol: f => mus.sol(f), choc: (genre, f) => mus.choc(genre, f), boing(n) { mus.boing(n); if (n === 2) mot('Boing, boing !'); if (n === 5) mot('BOING !'); }, elan: () => mus.elan(), entre: g => mus.entre(g), sort: v => mus.sort(v), leche: () => mus.leche(), trop() { mus.leche(); mot('Trop fort !'); },
    canon() { mus.sort(0); astuce(tactile ? 'Touche pour tirer !' : 'Clic ou <kbd>Espace</kbd> pour tirer !'); }, feu() { mus.feu(); astuce(''); }, dedans: () => mus.trou(), etoile: () => mus.etoile(), eau: choco => mus.eau(!!choco), dehors: () => mus.dehors(), saute: () => mus.saute(), bilan: i => mus.bilanEtoile(i),
    perdu(eau) { mus.roule(0); mot(tire(eau ? ['Plouf !', "À l'eau !", 'Splash !'] : ['Oups !', 'Aaaah !', 'Trop loin !']), 'non'); },
    reussi(aide, c, par, bit, niv) {
      mus.roule(0); mus.fete(niv); if (T[6] === 1) { etoiles = F.etoiles; coupsMin = Object.fromEntries(F.coups.map((c, i) => [i, c]).filter(q => q[1])); ecrire('boing:coups', JSON.stringify(coupsMin)); ecrire('boing:etoiles', etoiles.join('')); garder(total()); }
      appel.innerHTML = `<div class="mot ${niv ? 'bon' : ''}">${aide ? 'Ouf, arrivé !' : c === 1 ? 'Trou en un !' : c < par ? 'Fantastique !' : c === par ? tire(['Bravo !', 'Super !', 'Bien visé !']) : tire(['Dedans !', 'Et hop !', 'Réussi !'])}</div><div class="bo-trois">${[1, 2, 4].map((k, i) => `<i class="${bit & k ? 'oui' : ''}" style="--d:${.55 + i * .28}s">${I.etoile}<small>${['Fini', `${par} coups`, 'Étoile'][i]}</small></i>`).join('')}</div>`;
    }, fin: bilanFinal,
  };
  function guide() { // la main qui montre le geste, au tout premier coup
    if (ph !== 'vise' || !ui.classList.contains('montre')) return; const u = tour * .55 % 1, k = doux(.12, .62, u); mainEl.style.transform = `translate(${(T[12] * .5 + .5) * innerWidth}px,${(.5 - T[13] * .5) * innerHeight + k * min(150, innerHeight * .2)}px) scale(${u > .1 && u < .72 ? .88 : 1})`; mainEl.style.opacity = u < .1 ? u * 10 : u > .82 ? (1 - u) / .18 : 1;
  }
  const tenu = {}, avancer = dt => { tour += dt; moteur.avancer(dt, st === 'play' ? (tenu.ArrowLeft ? 1 : 0) | (tenu.ArrowRight ? 2 : 0) : 0); raconter(); };
  function raconter() { T = moteur.tableau(); const L = JSON.parse(moteur.faits()); if (L.some(f => ['ph', 'reussi', 'fin'].includes(f[0]))) F = JSON.parse(moteur.fiche()); for (const [quoi, ...x] of L) FAITS[quoi]?.(...x); hud(); guide(); if (st === 'play') mus.roule(T[9]); }
  const vue = piloter(scene, moteur, toile, { image: avancer, arret: () => st === 'pause', densite: DENSITE, tactile });

  /* ── Commandes ── */
  const doigts = new Set(); let tir = null, tourne = null; const vise = () => st === 'play' && ph === 'vise' && !occupe, basculer = () => { if (vise()) $('.bo-vue').classList.toggle('on', moteur.basculer()); };
  function appui(e) { if (e.target.closest('button,a,.carte,.bo-tableau')) return; audio.unlock(); if (st !== 'play' || occupe) return; doigts.add(e.pointerId); if (doigts.size === 2 || e.button === 2) { tir = null; moteur.prendre_vue(); tourne = { x: e.clientX, id: e.pointerId }; return; } if (moteur.agir()) return; if (ph === 'vise') { tir = { x: e.clientX, y: e.clientY, id: e.pointerId }; moteur.saisir(); try { ui.setPointerCapture(e.pointerId); } catch { /* pointeur déjà parti */ } } }
  function bouge(e) { if (tourne?.id === e.pointerId) return moteur.tourner_vue(e.clientX - tourne.x); if (tir?.id !== e.pointerId || !vise()) return; const dx = e.clientX - tir.x, dy = e.clientY - tir.y; moteur.tendre(dx, dy); if (Math.hypot(dx, dy) > 16) ui.classList.remove('montre'); }
  function leve(e) { doigts.delete(e.pointerId); if (tourne?.id === e.pointerId) { tourne = null; return; } if (tir?.id !== e.pointerId) return; tir = null; moteur.lacher(e.type === 'pointerup' && vise()); }
  ui.addEventListener('pointerdown', appui); ui.addEventListener('pointermove', bouge); ui.addEventListener('pointerup', leve); ui.addEventListener('pointercancel', leve); ui.addEventListener('contextmenu', e => e.preventDefault());
  $('.bo-vue').onclick = e => { e.currentTarget.blur(); basculer(); };
  function touches(e) { const c = e.code, bas = e.type === 'keydown'; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault(); if (!bas) { tenu[c] = 0; if (c === 'Space') moteur.charger(false); return; } if (e.repeat || st === 'load' || occupe) return; audio.unlock();
    if (st === 'intro') { if (c === 'Space' || c === 'Enter') { mus.clic(); choix(); } else if (c === 'Escape') quitter(); return; }
    if (st === 'choix') { const m = /^Trou(\d+)$/.exec(c), g = /^Joueurs(\d)$/.exec(c), d = /^(?:Digit|Numpad)([123])$/.exec(c); if (c === 'Escape') return quitter(); if (c === 'ArrowLeft' || c === 'ArrowRight') { lieuChoisi = (lieuChoisi + (c === 'ArrowLeft' ? 2 : 1)) % 3; mus.clic(); return choix(); } if (c === 'ArrowUp' || c === 'ArrowDown') { combien = borne(combien + (c === 'ArrowUp' ? 1 : -1), 1, 4); mus.clic(); return choix(); } if (g) { combien = +g[1]; mus.clic(); return choix(); } if (d) lieuChoisi = d[1] - 1; if (m) lieuChoisi = m[1] / 6 | 0; if (d || m || c === 'Space' || c === 'Enter') { mus.appelle(); jouer(lieuChoisi, m ? m[1] % 6 : 0); } return; }
    if (st === 'end') { const l = T[1] / 6 | 0; if (c === 'Escape') quitter(); else if (c === 'KeyR') jouer(l); else if (c === 'Space' || c === 'Enter') { if (l < 2) { lieuChoisi = l + 1; jouer(l + 1); } else { moteur.quitter(); raconter(); choix(); } } return; }
    if (st === 'pause') { if (c === 'Space' || c === 'KeyP') reprendre(); else if (c === 'Escape') quitter(); else if (c === 'KeyC') { mus.pause(false); moteur.quitter(); raconter(); choix(); } else if (c === 'KeyR') { mus.pause(false); setSt('play'); ecran.innerHTML = ''; recommencer(); } return; }
    if (c === 'Escape' || c === 'KeyP') return pause(); if (c === 'KeyV') return basculer(); if (c === 'KeyR' && ph !== 'tableau' && ph !== 'trou') return recommencer(); if (c === 'Space' || c === 'Enter') { if (moteur.agir()) return; if (ph === 'vise' && !tir && c === 'Space') { moteur.charger(true); ui.classList.remove('montre'); } } tenu[c] = 1; }
  addEventListener('keydown', touches); addEventListener('keyup', touches);

  /* ── Départ ── */
  const pret = Promise.resolve(); ui.dataset.ph = ph; mus.air(LIEUX[0].id); { const d = Q.get('trou'); if (d) { const k = borne(+d - 1, 0, 17) | 0; lieuChoisi = k / 6 | 0; setSt('intro'); jouer(lieuChoisi, k % 6); } else accueil(); } vue.partir();
  return {
    etat: () => st, bilan: () => { const q = JSON.parse(moteur.fiche()); return { score: q.joueurs[0]?.res.reduce((a, r) => a + bits(r?.bit || 0), 0) || 0, choix: LIEUX[q.lieu].id, gagne: st === 'end' }; }, pause, reprendre, sonNeuf() { mus.neuf(); },
    destroy() { vue.detruire(); removeEventListener('keydown', touches); removeEventListener('keyup', touches); mus.destroy(); ui.remove(); },
    // essais : begin(0 à 17, joueurs), sim(secondes, adresse de 0 à 1, 'trou') joue tout seul, jusqu'à ce moment-là, go() relance l'affichage
    dbg: {
      vis, pret, moteur, toile, choix, stop: vue.arreter, get T() { return T[11]; }, get ph() { return ph; }, get st() { return st; }, get trou() { return TROUS[T[1]]; }, get tableau() { return T; }, get fiche() { return JSON.parse(moteur.fiche()); },
      async begin(k = 0, nb = 1) { vue.arreter(); moteur.vite(true); combien = nb; lieuChoisi = k / 6 | 0; jouer(lieuChoisi, k % 6); raconter(); }, vise() { moteur.viser(); raconter(); },
      async sim(s, adresse = 1, jusqua) { vue.arreter(); moteur.vite(true); moteur.robot(adresse); for (let i = 0; i < s * 60 && !(jusqua && (ph === jusqua || st === jusqua)); i++) { avancer(1 / 60); if (i % 30 === 0) await 0; } moteur.robot(-1); },
      avance(s) { for (let i = 0; i < s * 60; i++) avancer(1 / 60); }, image(k = 1, dt = 1 / 60) { for (let i = 0; i < k; i++) { avancer(dt); moteur.dessiner(); } }, tend: (a, f) => moteur.tenir(a, f), tirer: (a, f) => moteur.frapper(a, f), go() { moteur.vite(false); vue.partir(); },
    },
  };
}
