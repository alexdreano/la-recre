// « Scritch » : l'atelier de dessin. La table, la peinture et les gestes viennent de rust/ (source : outils/scene-test/scritch). Ici : boutons, fenêtres, touches, sons et dessins gardés.
import { audio, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { blob, creerMemoire, enImage } from './memoire.js';
import { creerSons } from './sons.js';
import { creerMusique } from './musique.js';
import { idee } from './idees.js';
import { ouvrirScene, piloter, surImage } from '../../commun/rendu/scene.js';

const borne = (v, a, b) => Math.max(a, Math.min(b, v)), majuscule = t => t[0].toUpperCase() + t.slice(1);
// dans l'ordre du moteur
const SUPPORTS = [['papier', 'Papier', 'atelier'], ['carton', 'Carton', 'atelier'], ['toile', 'Toile', 'chevalet'], ['tableau', 'Tableau noir', 'chevalet'], ['vitre', 'Vitre embuée', 'pluie'], ['galet', 'Galet', 'pluie']].map(([id, nom, air]) => ({ id, nom, air }));
const OUTILS = [['crayon', 'Crayon de couleur'], ['feutre', 'Feutre'], ['craie', 'Craie'], ['pinceau', 'Pinceau et gouache'], ['aquarelle', 'Aquarelle'], ['brosse', 'Éclaboussures'], ['tampon', 'Tampon'], ['paillettes', 'Paillettes'], ['gomme', 'Gomme'], ['eponge', 'Éponge'], ['doigt', 'Au doigt']];
const COULEURS = ['rouge', 'orange', 'jaune', 'vert pomme', 'vert', 'turquoise', 'bleu', 'violet', 'rose', 'brun', 'noir', 'blanc'], MOTIFS = ['étoile', 'cœur', 'fleur', 'patte', 'poisson', 'papillon', 'lune', 'nuage'], EPAISSEURS = ['Fin', 'Moyen', 'Épais'], FROTTE = [...OUTILS.map(o => o[0]), 'vitre'];
const OEUVRES = [['escargot', "L'escargot"], ['lac', 'Le lac'], ['baleine', 'La baleine'], ['nuit', 'La grande nuit'], ['bouquet', 'Le bouquet'], ['fusee', 'La fusée'], ['artifice', "Feu d'artifice"], ['robot', 'Le robot'], ['chat', 'Le chat du soir'], ['coccinelle', 'La coccinelle']].map(([id, nom]) => ({ id, nom })), ETATS = ['load', 'intro', 'play', 'pause'];
const I = { annuler: '<path d="M9 7 4.500 11.500 9 16M5 11.500h9a5.500 5.500 0 0 1 0 11h-2" transform="translate(0 -3)"/>', retablir: '<path d="M15 7l4.500 4.500L15 16M19 11.500h-9a5.500 5.500 0 0 0 0 11h2" transform="translate(0 -3)"/>', neuve: '<path d="M6 3.500h8l4.500 4.500v12.500H6zM14 3.500V8h4.500M12.200 11v6M9.200 14h6"/>', photo: '<path d="M12 4v10.500M7.500 10.500 12 15l4.500-4.500M4.500 16v3.500h15V16"/>', plus: '<path d="m7 10 5 5 5-5"/>', demos: '<path d="M8 5.500v13l10.500-6.500z" fill="currentColor"/>', suivante: '<path d="M5.500 6v12l8.500-6zM18 6v12" fill="currentColor"/>', moi: '<path d="m4.500 19.500 1.200-4.700L16 4.500l3.500 3.500L9.200 18.300z"/>' };
const densite = tactile => Math.min(tactile ? 1.9 : 2, Math.max(1, Math.sqrt((tactile ? 2.7e6 : 4e6) / (innerWidth * innerHeight))));
export const preparer = async (root, tactile) => { const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: densite(tactile) }); return (r, o) => start(r, o, s); };

function start(root, { tactile, done }, { moteur, toile }) {
  const ui = E('jeu scritch'); ui.dataset.st = 'load'; toile.setAttribute('aria-label', 'La table à dessin'); root.append(ui);
  const barre = E('s-barre'), B = {}, dessine = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
  const groupe = (cls, l) => { const g = E(cls); for (const [n, t, mot] of l) { const b = B[n] = E(mot ? 's-mot' : '', n === 'support' ? `<i></i><span></span>${dessine('plus')}` : dessine(n === 'liste' ? 'demos' : n) + (mot ? `<span>${mot}</span>` : ''), 'button'); b.type = 'button'; b.title = t; b.setAttribute('aria-label', t); b.onclick = () => { b.blur(); audio.unlock(); b.classList.remove('bouge'); void b.offsetWidth; b.classList.add('bouge'); ACTIONS[n](); }; g.append(b); } barre.append(g); };
  groupe('s-gestes', [['annuler', 'Annuler'], ['retablir', 'Rétablir'], ['neuve', 'Feuille neuve'], ['photo', "Enregistrer l'image"]]); groupe('s-lieux', [['support', 'Changer de support', 1], ['demos', 'Voir des démos', 'Démos']]); groupe('s-spect', [['moi', 'À toi de dessiner', 'À toi !'], ['suivante', 'Œuvre suivante', 'Suivante'], ['liste', 'Toutes les démos', 'Démos']]);
  // une fenêtre d'images à toucher : les supports, ou les œuvres
  function fenetre(titre, cls = '') {
    const w = E('s-choix ' + cls, `<div role="dialog" aria-label="${titre}"><h3>${titre}</h3><button type="button" class="s-fermer" aria-label="Fermer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/></svg></button><div class="s-grille"></div></div>`), g = w.querySelector('.s-grille'); let k = 0; const viser = () => g.children[k]?.focus({ preventScroll: false });
    const f = { w, g, get la() { return w.classList.contains('la'); }, ouvrir(i = 0) { k = i; w.classList.add('la'); setTimeout(viser, 30); }, fermer() { if (f.la) { w.classList.remove('la'); document.activeElement?.blur(); } },
      touche(c) { const n = g.children.length, haut = g.children[0].offsetTop, col = [...g.children].filter(e => e.offsetTop === haut).length, d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -col, ArrowDown: col }[c]; if (d) { k = (k + d + n * 2) % n; viser(); } else g.children[k].click(); } };
    w.onclick = e => { if (e.target === w || e.target.closest('.s-fermer')) f.fermer(); }; return f;
  }
  const bulle = E('s-bulle'), nom = E('s-nom capsule'), choix = fenetre('Sur quoi dessiner ?'), galerie = fenetre('Choisis, et regarde !', 's-demos'), panneau = E('panneau'); nom.setAttribute('aria-live', 'polite'); ui.append(barre, bulle, nom, panneau, choix.w, galerie.w);
  let st = 'load', over = false, T = moteur.tableau(), support = -1, frotte = false, photo = null, premier = null, tNom = 0; const vis = { off: false }, sons = creerSons(), mus = creerMusique(), memoire = creerMemoire(), vignettes = [], nues = [];
  const dire = t => { nom.textContent = t; nom.classList.add('la'); clearTimeout(tNom); tNom = setTimeout(() => nom.classList.remove('la'), 1300); }, bouger = b => { b.classList.remove('bouge'); void b.offsetWidth; b.classList.add('bouge'); };

  /* ── Ce que le moteur raconte ── */
  const IDEES = [() => idee(SUPPORTS[T[2]].id), () => 'Tu m\'avais vu ?', () => 'On continue ?', () => 'À toi !'];
  const FAITS = {
    outil: i => dire(OUTILS[i][1]), motif: i => dire(majuscule(MOTIFS[i])), couleur: i => dire(majuscule(COULEURS[i])), taille: i => dire(EPAISSEURS[i]), support: i => dire(SUPPORTS[i].nom), oeuvre: i => dire(OEUVRES[i].nom), propre: () => dire('Pinceau propre'), pointu: () => dire('Bien taillé !'), idee: k => { bulle.textContent = IDEES[k](); },
    garde: i => ecrire('scritch:support', SUPPORTS[i].id), oublier: i => memoire.oublier(SUPPORTS[i].id), async lire(i) { const d = await memoire.lire(SUPPORTS[i].id); if (over) return; d ? moteur.dessin(d.L, d.h, d.l, d.n, d.rgb, d.mat) : moteur.dessin(0, 0, 0, 0, new Uint8Array(), new Uint8Array()); },
  };
  // les images rendues par la carte graphique : couleurs puis matière d'un dessin à garder, image à emporter, vignettes
  function recolter() {
    for (let r; (r = moteur.prete());) { const [but, s, l, h, o] = r, c = enImage(o, l, h);
      if (but === 0) premier = c; else if (but === 1) { if (premier) { const g = SUPPORTS[s].id === 'galet', d = l < h; memoire.garder(SUPPORTS[s].id, { L: g ? d ? 6 : 8.7 : d ? 6.1 : 8.8, h: g ? d ? 6.7 : 6.3 : d ? 7.4 : 6.6 }, premier, c); premier = null; } }
      else if (but === 2) { photo?.(c); photo = null; } else if (but === 3) { vignettes[s] = c; if (choix.la) choix.g.children[s]?.firstChild.replaceChildren(c); } else { nues[s] = c; if (s === T[2]) majSupport(); } }
  }
  // attend ce qui doit encore s'écrire, même quand plus rien ne se dessine
  async function vider(max = 1500) { const fin = performance.now() + max; moteur.peindre(); while (moteur.en_lecture() && performance.now() < fin) { await new Promise(r => setTimeout(r, 25)); if (over === 2) return; recolter(); } await Promise.race([memoire.fini(), new Promise(r => setTimeout(r, Math.max(0, fin - performance.now())))]); }
  function majSupport() { const s = T[2], v = nues[s]; if (v) B.support.children[0].replaceChildren(v); B.support.children[1].textContent = SUPPORTS[s].nom; }
  function placerBulle() { const x = (T[10] + 1) / 2 * innerWidth, y = (1 - T[11]) / 2 * innerHeight, w = bulle.offsetWidth, h = bulle.offsetHeight, g = borne(x - w * .8, 10, innerWidth - w - 10), haut = y - h - 40 > 60; bulle.style.transform = `translate(${g}px,${haut ? y - h - 34 : y + 60}px)`; bulle.classList.toggle('sous', !haut); bulle.style.setProperty('--ox', borne(x - g, 26, w - 26) + 'px'); bulle.style.setProperty('--oy', haut ? '100%' : '0%'); }
  const carte = h => { panneau.innerHTML = h ? `<div class="carte">${h}</div>` : ''; }, FICHES = {
    load: () => '', play: () => '', intro: () => `<h2>Scritch</h2><p>Un atelier rien que pour toi. Dessine, peins, tamponne, éclabousse !</p><div class="go">${bouton('Space', 'Jouer', 'Espace', 1)}${bouton('KeyV', 'Voir des démos', 'V')}</div>`,
    pause: () => `<h2 class="phrase">Pause</h2><div class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${bouton('KeyR', T[8] >= 0 ? 'À toi !' : 'Feuille neuve', 'R')}${bouton('Escape', 'La Récré', 'Échap')}</div>${tactile ? '' : '<dl><dt><kbd>1</kbd>…<kbd>0</kbd></dt><dd>outils, <kbd>D</kbd> doigt</dd><dt><kbd>C</kbd><kbd>T</kbd></dt><dd>couleur, épaisseur</dd><dt><kbd>←↑↓→</kbd></dt><dd>bouger, Espace pour tracer</dd><dt><kbd>Z</kbd><kbd>Y</kbd></dt><dd>annuler, rétablir</dd><dt><kbd>S</kbd><kbd>E</kbd></dt><dd>support, enregistrer</dd><dt><kbd>V</kbd></dt><dd>démos</dd></dl>'}`,
  };
  let couleur = -1; const mettre = (e, c, v) => { if (e.classList.contains(c) !== v) e.classList.toggle(c, v); }, CURSEURS = ['default', 'pointer', 'crosshair', 'none'];
  // la page suit l'état du moteur
  function suivre() {
    T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) (FAITS[quoi] || sons[quoi])?.(...x); const s = ETATS[T[0]]; if (s !== st) { st = s; ui.dataset.st = s; carte(FICHES[s]()); }
    mettre(ui, 'spectacle', T[8] >= 0); mettre(ui, 'fini', !!T[9]); mettre(bulle, 'la', T[12] > 0 && st === 'play'); if (T[12] > 0) placerBulle(); if (B.annuler.disabled === !!T[6]) B.annuler.disabled = !T[6]; if (B.retablir.disabled === !!T[7]) B.retablir.disabled = !T[7]; if (T[2] !== support) { support = T[2]; majSupport(); mus.air(SUPPORTS[support].air); } if (T[21] !== couleur && st !== 'load') { couleur = T[21]; ecrire('scritch:couleur', couleur); }
    const c = CURSEURS[T[17]]; if (toile.style.cursor !== c) toile.style.cursor = c; if (T[13] >= 0) { sons.frotter(FROTTE[T[13]], T[14], T[15], T[16]); frotte = true; } else if (frotte) { frotte = false; sons.frotter(null); }
  }
  const held = new Set(), BITS = { ArrowLeft: 1, ArrowRight: 2, ArrowUp: 4, ArrowDown: 8 }; function image(dt) { let k = 0; for (const c of held) k |= BITS[c]; moteur.avancer(dt, k); recolter(); suivre(); mus.vivre(st, T[18] > 0); }

  /* ── Boutons ── */
  const ACTIONS = { annuler: () => moteur.annuler(), retablir: () => moteur.retablir(), neuve: () => moteur.neuve(), support: () => choix.la ? choix.fermer() : ouvrirChoix(), photo: enregistrer, demos: ouvrirGalerie, liste: ouvrirGalerie, suivante: () => montrer((T[8] + 1) % OEUVRES.length), moi: aToi };
  async function enregistrer() {
    if (!moteur.photo()) return; try { const b = await blob(await new Promise((ok, non) => { photo = ok; setTimeout(non, 8000, new Error('trop long')); })), f = new File([b], `scritch-${SUPPORTS[T[2]].id}.png`, { type: 'image/png' }); if (tactile && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; throw e; } } else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); } dire('Image enregistrée'); return b; } catch (e) { console.warn(e); dire("L'image n'a pas pu partir"); }
  }
  const garnir = (f, l, img, clic) => { if (!f.g.children.length) l.forEach((s, i) => { const b = E('', `<i>${img(s)}</i><span>${s.nom}</span>`, 'button'); b.type = 'button'; b.onclick = () => { audio.unlock(); sons.marimba(i % 7, .2); clic(i); }; f.g.append(b); }); };
  function ouvrirChoix() {
    if (T[1] || T[8] >= 0) return; if (st === 'play') moteur.vignette(); sons.papier(); garnir(choix, SUPPORTS, () => '', i => { choix.fermer(); st === 'intro' ? commencer(i) : moteur.changer(i); }); SUPPORTS.forEach((_, i) => { const b = choix.g.children[i]; b.classList.toggle('on', i === T[2]); if (vignettes[i]) b.firstChild.replaceChildren(vignettes[i]); }); choix.ouvrir(T[2]);
  }
  function ouvrirGalerie() { if (T[1] && T[8] < 0) return; garnir(galerie, OEUVRES, o => `<img src="img/oeuvres/${o.id}.webp" alt="">`, montrer); [...galerie.g.children].forEach((b, i) => b.classList.toggle('on', T[8] === i)); sons.papier(); galerie.ouvrir(Math.max(0, T[8])); }
  function montrer(i) { galerie.fermer(); moteur.montrer(i); suivre(); } function aToi() { moteur.a_toi(); suivre(); } function commencer(i = T[2]) { audio.unlock(); moteur.commencer(i); suivre(); }
  bulle.onclick = () => { sons.marimba(4, .15); moteur.proposer(); };
  function pause() { if (st !== 'play') return; choix.fermer(); galerie.fermer(); held.clear(); moteur.pause(true); suivre(); mus.vivre(st, false); vider(); }
  function reprendre() { if (st !== 'pause') return; moteur.pause(false); suivre(); vue.reprendre(); }
  async function quitter() { if (over) return; over = 1; if (st === 'pause') await vider(); done({}); }

  /* ── Du doigt à la feuille ── */
  const GENRES = { touch: 1, pen: 2 }, dit = e => [e.pointerId, ...surImage(root, e.clientX, e.clientY), GENRES[e.pointerType] || 0, e.timeStamp || performance.now(), e.pointerType === 'pen' && e.pressure > 0 ? Math.min(1, .16 + e.pressure * 1.1) : -1];
  toile.addEventListener('pointerdown', e => { if (st !== 'play' || e.button > 0) return; audio.unlock(); if (T[8] >= 0) return bouger(B.moi); e.preventDefault(); try { toile.setPointerCapture(e.pointerId); } catch { } moteur.appuyer(...dit(e)); });
  toile.addEventListener('pointermove', e => { if (st !== 'play' || T[8] >= 0) return; const l = e.buttons && e.getCoalescedEvents?.() || []; for (const c of l.length ? l : [e]) moteur.glisser(...dit(c)); });
  const lever = e => moteur.lever(e.pointerId, e.type === 'pointercancel'); toile.addEventListener('pointerup', lever); toile.addEventListener('pointercancel', lever); toile.addEventListener('contextmenu', e => e.preventDefault()); toile.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') moteur.sortir(); });

  /* ── Clavier : les flèches promènent l'outil, Espace appuie ── */
  const TOUCHES = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'];
  const kd = e => {
    const c = e.code, fen = choix.la ? choix : galerie.la ? galerie : null, avec = e.metaKey || e.ctrlKey || e.altKey; if (fen) { if (avec || c === 'Tab') return; e.preventDefault(); if (c === 'Escape') fen.fermer(); else if (c.startsWith('Arrow') || (c === 'Space' || c === 'Enter') && !e.repeat) fen.touche(c); return; }
    if (c === 'Space' || BITS[c]) e.preventDefault();
    if (st !== 'play') { if (e.repeat || st === 'load') return; if (c === 'Space' || c === 'Enter') { e.preventDefault(); st === 'intro' ? ouvrirChoix() : reprendre(); } else if (c === 'KeyV') { reprendre(); ouvrirGalerie(); } else if (c === 'KeyR' && st === 'pause') { reprendre(); T[8] >= 0 ? aToi() : moteur.neuve(); } else if (c === 'KeyP') reprendre(); else if (c === 'Escape') quitter(); return; }
    if (T[8] >= 0) { if (e.repeat || avec) return; if (c === 'Space' || c === 'ArrowRight') ACTIONS.suivante(); else if (c === 'Escape' || c === 'Enter') aToi(); else if (c === 'KeyP') pause(); else if (c === 'KeyV') ouvrirGalerie(); return; }
    if (e.key.toLowerCase() === 'z' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); ACTIONS[e.shiftKey ? 'retablir' : 'annuler'](); return; } if (avec) return; if (c === 'Escape' || c === 'KeyP') { if (!e.repeat) pause(); return; }
    if (BITS[c]) { held.add(c); return; } if (e.repeat) return; const k = e.key.toLowerCase(), i = TOUCHES.indexOf(c);
    if (c === 'Space') moteur.appui(true); else if (i >= 0) moteur.prendre(i, false); else if (k === 'd') moteur.prendre(10, false); else if (k === 'c') moteur.colorier((T[4] + (e.shiftKey ? 11 : 1)) % 12, false); else if (k === 't') moteur.epaisseur((T[5] + 1) % 3); else if (k === 'z') moteur.annuler(); else if (k === 'y') moteur.retablir(); else if (k === 'n') moteur.neuve(); else if (k === 's') ouvrirChoix(); else if (k === 'e') enregistrer(); else if (k === 'v') ouvrirGalerie(); else if (k === 'i') moteur.proposer(); else if (k === 'r') moteur.rincer(); else if (k === 'l') moteur.ranger();
  }, ku = e => { held.delete(e.code); if (e.code === 'Space') moteur.appui(false); };
  addEventListener('keydown', kd); addEventListener('keyup', ku); const cacher = () => { if (document.hidden && (st === 'play' || st === 'pause')) { moteur.sauver(); vider(); } }; document.addEventListener('visibilitychange', cacher);

  moteur.debuter(borne(+(lire('scritch:couleur') ?? 6) || 0, 0, 11), Math.max(0, SUPPORTS.findIndex(s => s.id === lire('scritch:support'))), true);
  const vue = piloter(root, moteur, toile, { image, arret: () => vis.off || st === 'pause' && !T[1], densite: densite(tactile), tactile }); vue.partir();
  const rang = (l, x) => typeof x === 'number' ? x : l.findIndex(o => (o.id || o[0]) === x), fait = f => (...x) => { const r = f(...x); suivre(); return r; };
  return {
    etat: () => st, bilan: () => ({ choix: SUPPORTS[T[20]].nom, libre: true }), pause, reprendre, sonNeuf() { },
    destroy() { over = 2; mus.arreter(); vue.detruire(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', cacher); ui.remove(); },
    dbg: {
      vis, moteur, toile, image, memoire, vider, OEUVRES, SUPPORTS, get T() { return T; }, get st() { return st; }, get support() { return SUPPORTS[T[2]]; }, get occupe() { return !!T[1]; }, get spect() { return T[8] < 0 ? null : { i: T[8], fin: !!T[9] }; }, stop: vue.arreter, go: vue.partir, robot: (a = .7) => moteur.robot(a === false ? -1 : +a),
      montrer, aToi, commencer: (s = T[2]) => commencer(rang(SUPPORTS, s)), begin: (s = T[2]) => commencer(rang(SUPPORTS, s)), changer: fait(s => moteur.changer(rang(SUPPORTS, s))), prendre: fait((o, muet = false) => moteur.prendre(rang(OUTILS, o), muet)), colorier: fait((i, muet = false) => moteur.colorier(i, muet)), epaisseur: fait(i => moteur.epaisseur(i)), motif: fait(i => moteur.motif(i)), rincer: fait(() => moteur.rincer()), poisson: fait(() => moteur.poisson()), tailler: fait(() => moteur.tailler_crayon()), neuve: fait(() => moteur.neuve()), proposer: fait(() => moteur.proposer()), enregistrer, sauver: () => { moteur.sauver(); return vider(); },
      trait: fait((pts, v = 14) => moteur.trait_(new Float64Array(pts.flat()), v)), // un trait donné par une liste de points [x, y] en unités, avec l'outil en main
      sim(s, dt = 1 / 60) { for (let i = 0; i < s / dt; i++) image(dt); moteur.dessiner(); },
    },
  };
}
