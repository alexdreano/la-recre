// « Cling » : la page. Fiches, plateau des objets, gestes, clavier, sons, sauvegardes.
// Règles, construction, physique, mouvements et image viennent de rust/ (source : outils/scene-test/cling).
import { audio, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { creerSons } from './musique.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';
const { min, max } = Math, NS = 'http://www.w3.org/2000/svg';
const SV = d => `<svg viewBox="0 0 32 32" aria-hidden="true">${d}</svg>`;
const ET = [ // les trois étoiles : la tasse, la cloche, peu d'objets
  SV('<path d="M6 11h17v8a7 7 0 0 1-7 7h-3a7 7 0 0 1-7-7z"/><path d="M23 13.500h2a3.500 3.500 0 0 1 0 7h-2.500" fill="none" stroke="currentColor" stroke-width="2.600"/><circle cx="14.500" cy="6.500" r="3.200"/>'),
  SV('<path d="M16 5c5 0 7 4 7 8.500 0 4.500 1.500 6 3 7.500H6c1.500-1.500 3-3 3-7.500C9 9 11 5 16 5z"/><circle cx="16" cy="25" r="3"/><circle cx="16" cy="4.500" r="2"/>'),
  SV('<path d="M16 4l10.500 5.500v12.500L16 28 5.500 22V9.500z"/><path d="M5.500 9.500L16 15l10.500-5.500M16 15v13" fill="none" stroke="var(--ink)" stroke-width="2"/>')];
const ETOILE = SV('<path d="M16 3l3.900 8.300 9.100 1.200-6.700 6.300 1.700 9L16 23.400l-8 4.400 1.700-9L3 12.500l9.100-1.200z"/>'), GO = SV('<path d="M10 5.500v21l17-10.500z" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>'), HALTE = SV('<rect x="8" y="8" width="16" height="16" rx="3.500"/>');
const ANNULE = SV('<path d="M12 7l-6 6 6 6M7 13h11a6.500 6.500 0 0 1 0 13h-5" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/>'), IDEE = SV('<path d="M16 3.500a9 9 0 0 0-5 16.500c1 .8 1.500 1.800 1.500 3h7c0-1.200.5-2.200 1.500-3A9 9 0 0 0 16 3.500zM12.500 25h7v1.500a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2z"/>'), VIDE = SV('<path d="M7 9h18M13 9V6h6v3M9.500 9l1.200 16.500h10.600L22.500 9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'), LIEU = SV('<path d="M5 15.500L16 6l11 9.500V26H5z"/><rect x="13" y="18" width="6" height="8" rx="1" fill="var(--ink)"/>'), SPHERE = SV('<circle cx="16" cy="16" r="11"/><circle cx="12" cy="11.500" r="3" fill="#fff"/>');
const I = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONES = { g: I('<path d="M5 12a7 7 0 1 1 2.6 5.4M5 12V6.500M5 12h5.500"/>'), d: I('<path d="M19 12a7 7 0 1 0-2.600 5.400M19 12V6.500M19 12h-5.500"/>'), f: I('<path d="M12 4v16M8.500 8 4 12l4.500 4M15.500 8 20 12l-4.500 4"/>'), x: I('<path d="M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7"/>') };
// facile : le contour de chaque objet est montré ; difficile : pas un objet de trop
const MODES = [['Facile', 'Des contours te montrent où poser.'], ['Moyen', 'À toi de trouver le chemin.'], ['Difficile', 'Pas un objet de trop !']];
const NOMS = { rail: 'Rail', regle: 'Règle', livre: 'Livre', coude: 'Virage', tremplin: 'Tremplin', tube: 'Tube', coussin: 'Coussin', tambour: 'Tambour', ressort: 'Ressort', entonnoir: 'Entonnoir', bascule: 'Bascule', moulin: 'Moulin', cuillere: 'Cuillère', dominos: 'Dominos', aimant: 'Aimant', ventilo: 'Ventilateur', tapis: 'Tapis roulant', aiguillage: 'Aiguillage' };
const LIEUX = { chambre: 'La chambre', cuisine: 'La cuisine', atelier: "L'atelier", jardin: 'Le jardin' }, PHASES = ['pose', 'essai', 'fete', 'rate'], BILLES = ['verre', 'acier', 'bois', 'gomme'], CB = ['#7fd8ff', '#cfd6e4', '#e0905a', '#ff8fb0'], MATS = ['bois', 'peint', 'regle', 'livre', 'carton', 'coussin', 'peau', 'metal', 'gomme', 'velours', 'feutre', 'verre', 'domino', 'bille'];
const nb = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1);
export const preparer = async (root, tactile) => { const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: tactile ? 1.75 : 2 }); return (r, o) => start(r, o, s); };

function start(root, { garder, tactile, done }, { moteur, toile }) {
  const ui = E('jeu cling', `<div class="c-zone"></div><svg class="c-trait"></svg><button type="button" class="c-poignee" aria-label="Tourner" tabindex="-1">${SV('<path d="M7 16a9 9 0 1 1 3 6.700M7 16V8.500M7 16h7.500" fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/>')}</button><div class="c-outils"></div>
  <div class="c-tab"><div class="capsule c-num"></div><div class="capsule c-et"></div></div><div class="c-coins"></div><div class="c-plateau"></div><button type="button" class="c-go" data-touche="Space"></button><div class="c-pop"></div><div class="panneau"></div>`);
  ui.dataset.st = 'load'; ui.dataset.ph = 'pose'; root.append(ui); const $ = s => ui.querySelector(s), panneau = $('.panneau'), num = $('.c-num'), etEl = $('.c-et'), coins = $('.c-coins'), plateau = $('.c-plateau'), go = $('.c-go'), popEl = $('.c-pop'), zone = $('.c-zone'), svg = $('.c-trait'), poi = $('.c-poignee'), out = $('.c-outils'), anneau = document.createElementNS(NS, 'circle'), pouce = document.createElementNS(NS, 'g'); svg.append(pouce, anneau);
  out.innerHTML = [['g', 'Tourner à gauche'], ['d', 'Tourner à droite'], ['f', 'Retourner'], ['x', 'Enlever']].map(([k, n]) => `<button type="button" data-o="${k}" aria-label="${n}">${ICONES[k]}</button>`).join('');
  const NIVEAUX = JSON.parse(moteur.niveaux()), GENRES = JSON.parse(moteur.objets()), son = creerSons(), vis = {};
  const lu = (k, d) => { try { return JSON.parse(lire('cling:' + k)) ?? d; } catch { return d; } }, etoiles = Array.from({ length: 24 }, (_, i) => +lu('etoiles', [])[i] || 0), total = () => etoiles.reduce((s, m) => s + nb(m), 0), fait = i => (etoiles[i] & 1) === 1;
  let mode = [0, 1, 2].includes(lu('mode', 1)) ? lu('mode', 1) : 1, choix = min(etoiles.findIndex((_, i) => !fait(i)) + 24, 47) % 24, st = 'load', libre = false, over = false, muet = false, T = moteur.tableau(), vu = {}; moteur.mode(mode); if (+lire('cling:teinte')) moteur.teinte(+lire('cling:teinte'));
  // phase, étoiles allumées, un objet est choisi, on glisse, la place est bonne, on peut annuler, l'aide est là, elle se montre, vitesse du temps, bille du bac, puis ce qui reste de chaque objet
  const ph = () => PHASES[T[0]], reste = k => T[10 + GENRES.indexOf(k)], jouer = (nom, ...x) => { if (!muet) son[nom]?.(...x); };
  const setSt = s => { st = s; ui.dataset.st = s; }, pop = t => { popEl.innerHTML = `<div class="p">${t}</div>`; };

  /* ── Place du panneau à l'écran ── */
  function place() { const W = innerWidth, H = innerHeight, d = W < H; if (st === 'play' || st === 'pause') { if (d) { const b = max(150, H - plateau.getBoundingClientRect().top + 6); return [0, 62, W, H - 62 - (plateau.childElementCount ? min(b, H * .42) : 160)]; } const g = libre ? plateau.offsetWidth + 24 : tactile ? 120 : 150, r = libre ? (tactile ? 96 : 120) : max(plateau.offsetWidth, 100) + 24; return [g, 6, W - g - r, H - 12]; } return d ? [0, 66, W, H * (st === 'end' ? .5 : .235)] : [W * .47, 16, W * .53 - 14, H - 32]; }
  const ouPlateau = () => { const r = plateau.getBoundingClientRect(); moteur.plateau(r.left, r.top, r.width, r.height); }, cadrer = sec => { if (sec) moteur.fenetre(innerWidth, innerHeight); moteur.viser(...place(), !!sec); ouPlateau(); };

  /* ── Niveaux et bac libre ── */
  function entrer(l, nom) { libre = l; setSt('play'); T = moteur.tableau(); remplir(); vu = {}; dessine(); cadrer(); panneau.innerHTML = ''; son.air(moteur.lieu()); pop(nom); }
  function begin(i = choix, neuf = false) { audio.unlock(); choix = i; const guide = mode === 1 && !i && !fait(0); moteur[neuf ? 'recommencer' : 'commencer'](...neuf ? [guide] : [i, guide]); entrer(false, NIVEAUX[i].nom); }
  function bac() { audio.unlock(); moteur.bac(lire('cling:bac') || ''); entrer(true, 'Bac libre'); }

  /* ── Tableau de bord ── */
  function remplir() { const L = libre ? GENRES : NIVEAUX[choix].stock; plateau.dataset.n = libre ? 'tout' : L.length; plateau.innerHTML = L.map((k, i) => `<button type="button" data-k="${k}" aria-label="${NOMS[k]}" title="${NOMS[k]}" style="--i:${i}"><img src="${new URL(`img/${k}.webp`, import.meta.url)}" alt="" draggable="false">${libre ? '' : '<b></b>'}${tactile || i > 8 ? '' : `<kbd>${i + 1}</kbd>`}</button>`).join(''); }
  const change = (k, v) => vu[k] !== v && (vu[k] = v, true);
  function dessine() {
    const p = ph(); if (change('ph', p + libre)) { ui.dataset.ph = p; go.innerHTML = p === 'pose' ? GO : libre ? SPHERE : HALTE; go.setAttribute('aria-label', p === 'pose' ? 'Lâcher la bille' : libre ? 'Encore une bille' : 'Revenir aux objets'); }
    if (change('et', [libre, choix, T[1], etoiles[choix]].join())) { num.hidden = etEl.hidden = libre; num.textContent = choix + 1; const m = etoiles[choix]; etEl.innerHTML = libre ? '' : ET.map((s, i) => `<i class="${m >> i & 1 ? 'on' : ''} ${T[1] >> i & 1 ? 'vif' : ''}">${s}${i === 2 ? `<b>${NIVEAUX[choix].peu}</b>` : ''}</i>`).join(''); }
    if (change('stock', T.slice(10).join())) for (const b of plateau.children) { const r = reste(b.dataset.k), e = b.querySelector('b'); if (e) e.textContent = r; b.classList.toggle('vide', r < 1); }
    const L = []; if (p === 'pose') { if (T[5]) L.push(['KeyZ', ANNULE, 'Annuler']); if (T[6]) L.push(['KeyI', IDEE, 'Coup de pouce', T[7] ? 'on' : '']); if (libre) L.push(['KeyB', `<span style="color:${CB[T[9]]}">${SPHERE}</span>`, 'Changer de bille'], ['KeyL', LIEU, 'Changer de lieu'], ['KeyR', VIDE, 'Tout enlever']); } else if (libre) L.push(['KeyR', HALTE, 'Arrêter']);
    if (change('coins', L.map(l => l[0] + l[3] + (l[0] === 'KeyB' ? T[9] : '')).join())) coins.innerHTML = L.map(([k, i, n, c = '']) => `<button type="button" class="${c}" data-touche="${k}" aria-label="${n}" title="${n}">${i}</button>`).join('');
    if (change('glisse', T[3] + '' + T[4])) { if (T[3]) { ui.dataset.glisse = '1'; ui.dataset.ok = T[4] ? '1' : '0'; } else { delete ui.dataset.glisse; delete ui.dataset.ok; } }
    const c = moteur.contour(); if (!change('trait', c.join())) return; const on = c[0] === 1, [, boutons, X, Y, r, px, py, tourne, flip, bx, by] = c; ui.dataset.sel = on && boutons ? '1' : ''; anneau.style.display = on ? '' : 'none';
    if (on) { anneau.setAttribute('cx', X); anneau.setAttribute('cy', Y); anneau.setAttribute('r', r); poi.style.transform = `translate(${px}px,${py}px)`; poi.style.display = boutons && tourne ? '' : 'none'; out.style.transform = `translate(${bx}px,${by}px)`; $('[data-o=g]').hidden = $('[data-o=d]').hidden = !tourne; $('[data-o=f]').hidden = !flip; }
    let h = ''; for (let i = 11; i < c.length; i += 8) h += `<polygon points="${c.slice(i, i + 8).join(' ')}"/>`; pouce.innerHTML = h;
  }

  /* ── Prendre, glisser, tourner : le moteur fait tout, la page transmet ── */
  const actif = () => st === 'play' && ph() === 'pose', doigt = e => e.pointerType === 'touch', maj = () => { T = moteur.tableau(); conter(); if (st !== 'intro') dessine(); };
  const bouge = e => { if (st !== 'play' || !prise.has(e.pointerId)) return; moteur.glisser(e.pointerId, e.clientX, e.clientY, doigt(e)); }, prise = new Set();
  const fin = e => { if (!prise.delete(e.pointerId)) return; moteur.deposer(e.pointerId, e.clientX, e.clientY, e.type !== 'pointerup'); plateau.querySelectorAll('.in').forEach(b => b.classList.remove('in')); maj(); };
  zone.addEventListener('pointerdown', e => { if (!actif() || e.button > 0) return; e.preventDefault(); audio.unlock(); ouPlateau(); prise.add(e.pointerId); moteur.prendre(e.pointerId, e.clientX, e.clientY, doigt(e)); maj(); });
  plateau.addEventListener('pointerdown', e => { const b = e.target.closest('[data-k]'); if (!b || !actif() || e.button > 0) return; e.preventDefault(); audio.unlock(); ouPlateau(); if (moteur.saisir(b.dataset.k, e.pointerId, e.clientX, e.clientY, doigt(e))) { prise.add(e.pointerId); b.classList.add('in'); } maj(); });
  poi.addEventListener('pointerdown', e => { if (!actif()) return; e.preventDefault(); e.stopPropagation(); prise.add(e.pointerId); moteur.pivoter(e.pointerId, e.clientX, e.clientY); maj(); });
  let rep = 0; const stop = () => { clearInterval(rep); rep = 0; out.querySelectorAll('.in').forEach(b => b.classList.remove('in')); };
  out.addEventListener('pointerdown', e => { const b = e.target.closest('[data-o]'); if (!b || !actif()) return; e.preventDefault(); stop(); const k = b.dataset.o; b.classList.add('in'); moteur.outil(k, true); if (k === 'g' || k === 'd') { let n = 0; rep = setInterval(() => { if (++n > 6 && actif()) moteur.outil(k, false); }, 45); } maj(); });
  zone.addEventListener('wheel', e => { if (!actif()) return; e.preventDefault(); moteur.molette(e.clientX, e.clientY, Math.sign(e.deltaY || e.deltaX), e.shiftKey); }, { passive: false });
  zone.addEventListener('dblclick', e => { if (actif()) { moteur.retourner(e.clientX, e.clientY); maj(); } });
  zone.addEventListener('pointermove', e => { if (!doigt(e) && !prise.size) zone.style.cursor = actif() && moteur.sous(e.clientX, e.clientY) ? 'grab' : ''; });
  const fenetre = [['pointermove', bouge], ['pointerup', fin], ['pointercancel', fin], ['pointerup', stop], ['pointercancel', stop], ['blur', stop]]; for (const [n, f] of fenetre) addEventListener(n, f);

  /* ── Ce que le moteur raconte : surtout des bruits, qui portent le nom de ceux de musique.js ── */
  const FAITS = {
    choc: (mat, genre, v) => jouer('choc', mat, v, genre), presque: () => pop('Tout près !'), fini: g => finir(g),
    bac: () => ecrire('cling:bac', moteur.garder_bac()), teinte: i => ecrire('cling:teinte', i),
  };
  function conter() { for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi] ? FAITS[quoi](...x) : jouer(quoi, ...x); }

  /* ── Fiches ── */
  const rang = () => `<span class="record c-rec">${ETOILE}<span>${total()} / 72</span></span>`;
  function accueil() { setSt('intro'); libre = false; moteur.accueil(); T = moteur.tableau(); son.air('chambre'); fiche(); cadrer(); }
  function fiche() { panneau.innerHTML = `<div class="carte c-accueil"><h2>Cling${total() ? rang() : ''}</h2><p>Pose les objets, lâche la bille, vise la tasse !</p><div class="c-niv">${NIVEAUX.map((n, i) => `<button type="button" data-n="${i}" class="${n.lieu}${i === choix ? ' choisi' : ''}" aria-label="${i + 1}, ${n.nom}${fait(i) ? `, ${nb(etoiles[i])} étoiles` : ''}"><b>${i + 1}</b><i>${[0, 1, 2].map(k => `<u${k < nb(etoiles[i]) ? ' class="on"' : ''}></u>`).join('')}</i></button>`).join('')}</div><div class="choix c-mode">${MODES.map(([n], i) => `<button type="button" data-m="${i}" aria-pressed="${i === mode}" class="${i === mode ? 'on' : ''}">${n}</button>`).join('')}</div><p class="c-dit">${MODES[mode][1]}</p><div class="go">${bouton('Space', 'Jouer', 'Espace', 1)}${bouton('KeyB', 'Bac libre', 'B')}</div></div>`; }
  const regler = m => { if (m < 0 || m > 2) return; mode = m; moteur.mode(m); ecrire('cling:mode', String(m)); son.touche(); panneau.querySelectorAll('[data-m]').forEach((b, i) => { b.classList.toggle('on', i === m); b.setAttribute('aria-pressed', i === m); }); const d = panneau.querySelector('.c-dit'); if (d) d.textContent = MODES[m][1]; };
  panneau.addEventListener('click', e => { const q = e.target.closest('[data-m]'); if (q) { audio.unlock(); q.blur(); return regler(+q.dataset.m); } const b = e.target.closest('[data-n]'); if (!b) return; begin(+b.dataset.n); });
  const viser = i => { if (i < 0 || i > 23) return; choix = i; son.touche(); panneau.querySelectorAll('[data-n]').forEach((b, k) => b.classList.toggle('choisi', k === i)); };
  function finir(gain) {
    son.roule(null); if (libre) { setSt('end'); panneau.innerHTML = `<div class="carte c-fin"><h2 class="phrase">Dans la tasse !</h2><div class="go">${bouton('Space', 'Continuer', 'Espace', 1)}${bouton('KeyR', 'Encore', 'R')}${bouton('KeyC', 'Niveaux', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</div></div>`; return cadrer(); }
    const av = etoiles[choix], neuf = gain & ~av; etoiles[choix] = av | gain; ecrire('cling:etoiles', JSON.stringify(etoiles)); garder(total()); setSt('end'); const der = choix === 23, tout = NIVEAUX.every((_, i) => fait(i));
    panneau.innerHTML = `<div class="carte c-fin"><h2 class="phrase">${gain === 7 ? 'Parfait !' : tout && neuf ? 'Tout est réussi !' : ['Cling !', 'Bravo !', 'Dans la tasse !'][choix % 3]}</h2><div class="c-res">${ET.map((s, i) => `<i class="${gain >> i & 1 ? 'on' : (av >> i & 1) ? 'deja' : ''}" style="--i:${i}">${s}${i === 2 ? `<b>${NIVEAUX[choix].peu}</b>` : ''}</i>`).join('')}</div>${rang()}<div class="go">${bouton('Space', der ? 'Bac libre' : 'Suivant', 'Espace', 1)}${bouton('KeyR', 'Rejouer', 'R')}${bouton('KeyC', 'Niveaux', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</div></div>`; [0, 1, 2].forEach(i => { if (gain >> i & 1) setTimeout(() => st === 'end' && son.etoile(i), 350 + i * 260); }); cadrer();
  }
  function pause() { if (st !== 'play') return; moteur.pause(true); prise.clear(); stop(); maj(); setSt('pause'); son.roule(null); panneau.innerHTML = `<div class="carte"><h2>Pause</h2><div class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${libre ? '' : bouton('KeyR', 'Recommencer', 'R')}${bouton('KeyC', 'Niveaux', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</div></div>`; }
  function reprendre() { if (st !== 'pause') return; panneau.innerHTML = ''; moteur.pause(false); setSt('play'); vue.reprendre(); }

  /* ── Boucle ── */
  function roule() { const c = moteur.roulis(); if (!c.length) return son.roule(null); const L = []; for (let i = 0; i < c.length; i += 3) L.push({ sur: MATS[c[i]], genre: BILLES[c[i + 1]], vit: c[i + 2] }); son.roule(L, T[8]); }
  function image(dt) { moteur.avancer(dt, 0); maj(); if (!muet) { son.vivre(st === 'play' ? (ph() === 'pose' ? 'pose' : 'essai') : st); roule(); } }
  const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', densite: tactile ? 1.75 : 2, tactile });

  /* ── Clavier ── */
  const quitter = () => { if (over) return; over = true; garder(total()); done({ score: total() }); };
  const kd = e => {
    const c = e.code; if (st === 'load') return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(c) && (st === 'play' || c !== 'Tab')) e.preventDefault();
    if (st === 'play') {
      if (e.ctrlKey || e.metaKey) { if (c === 'KeyZ' || e.key === 'z') { e.preventDefault(); moteur.annuler(); maj(); } return; }
      if (c === 'Space') { if (!e.repeat) { ouPlateau(); moteur.espace(); maj(); } return; } const pose = ph() === 'pose', k = /^(Digit|Numpad)([1-9])$/.exec(c);
      if (pose && k) { const b = plateau.querySelectorAll('[data-k]')[+k[2] - 1]; if (b && !e.repeat) { moteur.ajouter(b.dataset.k); maj(); } return; } if (pose && moteur.touche(c, e.shiftKey, e.altKey, e.repeat)) { if (c === 'Backspace') e.preventDefault(); maj(); return; } if (e.repeat) return;
      if (c === 'KeyP' || c === 'Escape') return pause(); if (c === 'KeyR') { if (pose) moteur.vider(); else if (ph() === 'essai') moteur.arreter(); } else if (pose && c === 'KeyZ') moteur.annuler(); else if (pose && c === 'KeyI') moteur.pouce(); else if (libre && pose && c === 'KeyB') moteur.autre_bille(); else if (libre && pose && c === 'KeyL') { moteur.autre_lieu(); son.air(moteur.lieu()); pop(LIEUX[moteur.lieu()]); } else return; return maj();
    } if (e.repeat) return;
    if (c === 'Space' || c === 'Enter') { if (st === 'intro') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } else if (st === 'end') { if (libre || choix === 23) bac(); else begin(choix + 1); } } else if (c === 'KeyB' && st === 'intro') bac(); else if (c === 'KeyR' && st === 'pause' && !libre) begin(choix, true); else if (c === 'KeyR' && st === 'end') { if (libre) { bac(); moteur.lancer(); } else begin(choix); } else if (c === 'KeyC' && st !== 'intro') accueil(); else if (c === 'KeyP' && st === 'pause') reprendre(); else if (c === 'Escape') quitter();
    else if (st === 'intro' && /^(Digit|Numpad)[1-3]$/.test(c)) regler(+c.at(-1) - 1);
    else if (st === 'intro' && /^Arrow/.test(c)) viser(choix + { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -6, ArrowDown: 6 }[c]);
  }; addEventListener('keydown', kd);
  const taille = () => cadrer(true); addEventListener('resize', taille);
  accueil(); cadrer(true); vue.partir();
  return {
    etat: () => st, bilan: () => ({ score: total(), choix: st === 'intro' || libre ? (libre ? 'Bac libre' : undefined) : `${LIEUX[moteur.lieu()]}, ${MODES[mode][0]}`, gagne: st === 'end', libre: libre || undefined }), pause, reprendre, sonNeuf() { son.air(moteur.lieu()); },
    destroy() { vue.detruire(); son.arreter(); stop(); removeEventListener('keydown', kd); removeEventListener('resize', taille); for (const [n, f] of fenetre) removeEventListener(n, f); ui.remove(); },
    dbg: {
      vis, begin, bac, accueil, moteur, toile, image, NIVEAUX, regler, stop: vue.arreter, go: vue.partir, get st() { return st; }, get ph() { return ph(); }, get T() { return T; }, set essais(n) { moteur.essais(n); maj(); },
      lancer() { moteur.lancer(); maj(); }, montage(j = 0) { moteur.montage(j); maj(); }, robot: (j = 0) => moteur.robot(j === false ? -1 : j),
      // avance sans attendre, sans bruit
      sim(s) { vue.arreter(); muet = true; for (let i = 0; i < s * 60; i++) image(1 / 60); muet = false; moteur.fixer(); image(0); moteur.dessiner(); const b = moteur.billes(); return { st, ph: ph(), fin: moteur.fin(), t: moteur.temps(), billes: Array.from({ length: b.length / 2 }, (_, i) => [b[2 * i], b[2 * i + 1]]) }; },
    },
  };
}
