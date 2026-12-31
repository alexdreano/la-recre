// « Splatch » : un monde blanc, des boules de peinture, et tout s'éveille en couleur.
// Règles, peinture et image viennent de rust/ (source : outils/scene-test/splatch). Ici : fiches, palette, touches, doigts, sons.
import { audio, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { creerMusique } from './musique.js';
import { ouvrirScene, piloter, surImage } from '../../commun/rendu/scene.js';

const COUL = ['#ff2e5b', '#ff8a14', '#ffd21a', '#27c95e', '#12a8ff', '#7b4bff', '#ff6fcb'], NM = 4, GAUCHE = 1, DROITE = 2, HAUT = 4, BAS = 8, LANCER = 16;
const temps = s => `${s / 60 | 0} min ${String(Math.floor(s % 60)).padStart(2, '0')}`, FL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

export const preparer = async (root, tactile) => { const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile }); return (r, o) => start(r, o, s); };

function start(root, { best = 0, garder, tactile, done }, { moteur, toile }) {
  const pot = (i, c) => `<button type="button" class="sp-pot${i > 6 ? ' arc' : ''}" data-c="${i}" style="--c:${c}" aria-label="${['Rouge', 'Orange', 'Jaune', 'Vert', 'Bleu', 'Violet', 'Rose', 'Arc-en-ciel'][i]}"><i></i></button>`;
  const ui = E('jeu splatch', `<div class="sp-haut"><div class="sp-jauge"><i></i></div><div class="sp-mondes">${'<i></i>'.repeat(NM)}</div></div><button type="button" class="sp-tour g" aria-label="Tourner à gauche">${FL}</button><button type="button" class="sp-tour d" aria-label="Tourner à droite">${FL}</button><div class="sp-palette">${[...COUL, '#fff'].map((c, i) => pot(i, c)).join('')}</div><button type="button" class="sp-suite" data-touche="Space" aria-label="Monde suivant">${FL}</button><div class="sp-mire"><i></i></div><div class="sp-blanc"><i></i></div><div class="panneau"></div>`);
  root.append(ui); const $ = s => ui.querySelector(s), $$ = s => [...ui.querySelectorAll(s)], panel = $('.panneau'), jauge = $('.sp-jauge'), ronds = [...$('.sp-mondes').children], pots = $$('.sp-pot'), mire = $('.sp-mire'), voile = $('.sp-blanc'), [bG, bD] = $$('.sp-tour');
  // monde, éveils, but, objets, lancers, temps, fin, mondes faits, mire x, y, couleur prise, prochaine de l'arc-en-ciel, côté à regarder, change-t-on, angle, distance, plongée, hauteur
  let T = moteur.tableau(), st = 'load', over = false, record = best, chrono = +lire('splatch:temps') || 0, photos = [], touches = 0, roue = 0, couleur = '';
  const mus = creerMusique(), vis = {}, setSt = s => { st = s; ui.dataset.st = s; }, ici = (x, y) => { const [a, b] = surImage(ui, x, y); return [(a + 1) / 2, (1 - b) / 2]; }, joue = () => st === 'play' && !T[6] && !T[13];

  // d'un monde à l'autre : tout redevient blanc
  function passer(i) { voile.classList.add('on'); setTimeout(() => { if (over) return; moteur.charger(i); vue.reprendre(); requestAnimationFrame(() => requestAnimationFrame(() => voile.classList.remove('on'))); }, 380); }

  /* ── Fiches ── */
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  const marque = () => chrono ? `les ${NM} mondes en ${temps(chrono)}` : `${record} monde${record > 1 ? 's' : ''} sur ${NM}`;
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Splatch</h2><p>Le monde est tout blanc.<br>Lance ta peinture, et tout s'éveille !</p><dl class="cmd">${tactile ? '<dt>Touche</dt><dd>lancer la peinture</dd><dt>Garde le doigt posé</dt><dd>en lancer plein</dd>' : '<dt><kbd>Clic</kbd></dt><dd>lancer la peinture</dd><dt><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></dt><dd>viser, puis <kbd>Espace</kbd></dd><dt><kbd>C</kbd></dt><dd>changer de couleur</dd>'}</dl>${record ? `<p class="record">Ton record : ${marque()}</p>` : ''}${boutons('Jouer')}`)); }
  function begin() { audio.unlock(); photos = []; touches = 0; panel.replaceChildren(); setSt('play'); mus.start(); moteur.commencer(); suivre(); }
  function pause() { if (st !== 'play') return; setSt('pause'); touches = 0; moteur.pause(true); mus.stop(); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); moteur.pause(false); panel.replaceChildren(); mus.start(); vue.reprendre(); }
  function fin() {
    setSt('end'); const s = T[5], rec = !chrono || s < chrono; if (rec) { chrono = Math.floor(s); ecrire('splatch:temps', String(chrono)); } audio.badge(); touches = 0;
    panel.replaceChildren(E('carte', `<h2 class="phrase">Quel artiste !</h2><div class="sp-photos">${photos.map((p, i) => `<img src="${p}" alt="Ton monde ${i + 1}" style="--r:${[-4, 3, -2, 4][i % 4]}deg">`).join('')}</div><p>${NM} mondes coloriés en ${temps(s)}</p><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${marque()}`}</p>${boutons('Rejouer', QUITTER)}`));
  }
  // photo souvenir : les quatre tiers du milieu de l'image, vue d'un peu plus haut
  function photographier() { moteur.souvenir(true); moteur.dessiner(); const l = toile.width, h = toile.height, w = Math.min(l, h * 4 / 3), k = w * 3 / 4, c = document.createElement('canvas'); c.width = 560; c.height = 420; c.getContext('2d').drawImage(toile, (l - w) / 2, (h - k) / 2, w, k, 0, 0, 560, 420); photos[T[0]] = c.toDataURL('image/jpeg', .86); moteur.souvenir(false); moteur.dessiner(); }
  function suivant() { const r = moteur.suivant(); if (!r) return; T = moteur.tableau(); if (r & 4) photographier(); if (r & 1) passer(T[0] + 1); else fin(); }

  /* ── Ce que le moteur raconte ── */
  const FAITS = {
    monde(i, but) { mus.monde(i); jauge.replaceChildren(...Array.from({ length: but }, () => document.createElement('i'))); ronds.forEach((r, k) => { r.className = k < i ? 'fait' : k === i ? 'ici' : ''; }); ui.classList.remove('gagne'); },
    lance: mus.lance, tache: (c, e) => mus.tache(c, !!e),
    eveil(type, n, c, gagne) { const seg = jauge.children[n - 1]; if (seg) { seg.style.setProperty('--c', COUL[c]); seg.className = 'on'; } if (st === 'play') { mus.eveil(type, n); mus.niveau(n / T[2], !!gagne); } },
    gagne(n) { record = Math.max(record, n); garder(record); mus.fin(); mus.niveau(1, true); touches = 0; ronds[T[0]].className = 'fait'; ui.classList.add('gagne'); },
    photo: photographier,
  };
  function suivre() {
    T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x); const c = T[10], q = c > 6 ? COUL[T[11]] : COUL[c]; if (q + c !== couleur) { couleur = q + c; pots.forEach((p, k) => p.classList.toggle('on', k === c)); mire.style.setProperty('--c', q); mire.classList.toggle('arc', c > 6); }
    bG.classList.toggle('la', T[12] < 0); bD.classList.toggle('la', T[12] > 0); mire.style.transform = `translate(${T[8] * ui.clientWidth}px,${T[9] * ui.clientHeight}px)`;
  }
  function image(dt) { moteur.avancer(dt, touches); suivre(); }
  const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', tactile, densite: tactile ? 1.75 : 2 }), choisir = i => { moteur.choisir(i); suivre(); };

  /* ── Viser : souris et doigts, chacun lance là où il est ── */
  let clavier = false; const libre = e => joue() && !e.target.closest?.('button, a, .carte');
  const pd = e => { if (!libre(e) || e.button > 0) return; audio.unlock(); mus.start(); clavier = false; ui.classList.toggle('doigt', e.pointerType !== 'mouse'); moteur.toucher(e.pointerId, ...ici(e.clientX, e.clientY), e.isPrimary); };
  const pm = e => { const p = ici(e.clientX, e.clientY); moteur.glisser(e.pointerId, ...p); if (e.pointerType === 'mouse') { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0) clavier = false; if (!clavier) moteur.viser(...p); mire.classList.toggle('non', !!e.target.closest?.('button, a')); } }, pu = e => moteur.lacher(e.pointerId), perdu = () => { moteur.perdu(); touches = 0; };
  root.addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu); addEventListener('pointercancel', pu); addEventListener('blur', perdu);
  for (const [b, s] of [[bG, -1], [bD, 1]]) { b.addEventListener('pointerdown', e => { e.preventDefault(); moteur.tourner(s); try { b.setPointerCapture(e.pointerId); } catch { } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) b.addEventListener(n, () => moteur.tourner(0)); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') moteur.tourner(s * .6); }); b.addEventListener('click', () => b.blur()); }
  pots.forEach((p, i) => { const f = e => { e.preventDefault(); if (st !== 'play') return; audio.unlock(); if (T[10] !== i) audio.select(); choisir(i); p.blur(); }; p.addEventListener('pointerdown', f); p.addEventListener('click', f); });
  const roul = e => { const t = performance.now(); if (st !== 'play' || Math.abs(e.deltaY) < 4 || t - roue < 120) return; roue = t; choisir(T[10] + Math.sign(e.deltaY)); }; root.addEventListener('wheel', roul, { passive: true });

  /* ── Touches ── */
  const MAP = { ArrowLeft: GAUCHE, KeyA: GAUCHE, KeyQ: GAUCHE, ArrowRight: DROITE, KeyD: DROITE, ArrowUp: HAUT, KeyW: HAUT, KeyZ: HAUT, ArrowDown: BAS, KeyS: BAS }, quitter = () => { if (over) return; over = true; done({ score: record }); };
  const kd = e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; if (MAP[e.code]) { e.preventDefault(); clavier = true; touches |= MAP[e.code]; return; } if (e.code === 'Space') e.preventDefault(); if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } else if (st === 'play') { if (T[6]) suivant(); else { audio.unlock(); mus.start(); ui.classList.remove('doigt'); mire.classList.remove('non'); clavier = true; touches |= LANCER; } } }
    else if (e.code === 'KeyC' && st === 'play') { choisir(T[10] + 1); audio.select(); } else if (/^Digit[1-8]$/.test(e.code) && st === 'play') { choisir(+e.code[5] - 1); audio.select(); }
    else if (e.code === 'KeyR' && st === 'pause') begin(); else if (e.code === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (e.code === 'Escape') { if (st === 'play') pause(); else if (st !== 'load') quitter(); }
  }, ku = e => { touches &= ~(MAP[e.code] || (e.code === 'Space' || e.code === 'Enter' ? LANCER : 0)); }; addEventListener('keydown', kd); addEventListener('keyup', ku);
  intro(); vue.partir();
  return {
    bilan: () => ({ score: T[7] }), etat: () => st, pause, reprendre, sonNeuf() { if (st === 'play') { mus.stop(); mus.start(); } },
    destroy() { over = true; vue.detruire(); mus.stop(); for (const [n, f] of [['keydown', kd], ['keyup', ku], ['pointermove', pm], ['pointerup', pu], ['pointercancel', pu], ['blur', perdu]]) removeEventListener(n, f); root.removeEventListener('pointerdown', pd); root.removeEventListener('wheel', roul); ui.remove(); },
    // comme avant : begin(), charger(0 à 3), sim(secondes, cadence), puis go()
    dbg: { vis, moteur, toile, image, begin, suivant, choisir, stop: vue.arreter, go: vue.partir, charger(i) { moteur.charger(i); suivre(); }, robot: () => moteur.robot(), lancerBoule: (x, y, c = -1) => moteur.lancer(...ici(x, y), c), eveiller: i => moteur.eveiller(i), get objets() { return JSON.parse(moteur.objets()); }, get T() { return T; }, get st() { return st; },
      get G() { return { i: T[0], eveils: T[1], but: T[2], n: T[4], t: T[5], fin: T[6], faits: T[7] }; }, vue: { get a() { return moteur.tableau()[14]; }, set a(v) { moteur.regarder(v); }, get d() { return T[15]; }, get p() { return T[16]; }, get y() { return T[17]; } }, vise: { get x() { return T[8] * ui.clientWidth; }, get y() { return T[9] * ui.clientHeight; } },
      // avance sans attendre ; cadence : boules lancées par le robot chaque seconde
      sim(s, cadence = 0) { vue.arreter(); const cx = audio.ctx; audio.ctx = null; moteur.sim(s, cadence); suivre(); audio.ctx = cx; moteur.dessiner(); return { st, monde: T[0], t: +T[5].toFixed(1), lancers: T[4], eveils: T[1], but: T[2], total: T[3], fin: +T[6].toFixed(1) }; } },
  };
}
