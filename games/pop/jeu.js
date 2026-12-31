// « Pop » : on lance des bulles vers la grappe qui descend de la glycine ; trois pareilles éclatent, le reste tombe dans le lac.
// Règles, mouvements et image viennent de rust/ (source : outils/scene-test/pop). Ici : fiches, touches, doigt, sons.
import { audio } from './son.js';
import { E, bouton } from './cadre.js';
import { creerMusique } from './musique.js';
import { ouvrirScene, piloter, surImage } from '../../commun/rendu/scene.js';

const nf = v => Math.round(v).toLocaleString('fr-FR'), GAUCHE = 1, DROITE = 2;
export const preparer = async (root, tactile) => { const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile }); return (r, o) => start(r, o, s); };

function start(root, { best = 0, garder, tactile, done }, { moteur, toile }) {
  const ui = E('jeu pop', '<div class="pp-danger"></div><div class="pp-score"><b>0</b><span></span></div><div class="pp-plus"></div><div class="pp-mot"></div><div class="panneau"></div>');
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), motEl = $('.pp-mot'), plusEl = $('.pp-plus'), scoreEl = $('.pp-score b'), recEl = $('.pp-score span'), rouge = $('.pp-danger');
  // points montrés, points, bulles, niveau, danger, alerte, angle, nuit, temps
  let st = 'load', over = false, record = best, T = moteur.tableau(), touches = 0; const vis = {}, son = creerMusique(), setSt = s => { st = s; ui.dataset.st = s; };

  /* ── Écrans ── */
  const dessine = () => { recEl.textContent = record ? 'Record ' + nf(record) : ''; }, boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Pop</h2><p>Trois bulles pareilles, et pop !<br>Les gros coups donnent une surprise.</p><dl>${tactile ? '<dt>Glisse le doigt</dt><dd>viser</dd><dt>Lâche</dt><dd>lancer</dd><dt><kbd>Changer</kbd></dt><dd>prendre l\'autre bulle</dd>' : '<dt>Souris</dt><dd>viser, cliquer pour lancer</dd><dt><kbd>←</kbd><kbd>→</kbd></dt><dd>viser, <kbd>Espace</kbd> pour lancer</dd><dt><kbd>↓</kbd></dt><dd>prendre l\'autre bulle</dd>'}</dl>${record ? `<p class="record">Ton record : ${nf(record)}</p>` : ''}${boutons('Jouer')}`)); }
  function begin() { audio.unlock(); moteur.commencer(); touches = 0; dg = null; plusEl.replaceChildren(); motEl.replaceChildren(); dessine(); setSt('play'); panel.replaceChildren(); son.regler(0, 1); son.taire(); son.jouer(); }
  function pause() { if (st !== 'play') return; setSt('pause'); moteur.pause(true); touches = 0; dg = null; son.taire(); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); moteur.pause(false); panel.replaceChildren(); son.jouer(); vue.reprendre(); }
  const mot = (t, c = '') => { const e = E('p ' + c, t); motEl.replaceChildren(e); setTimeout(() => e.remove(), 1300); };
  const plus = (t, x, y, c = '') => { const e = E('p ' + c, t); e.style.left = x + '%'; e.style.top = y + '%'; plusEl.append(e); setTimeout(() => e.remove(), 1000); };

  /* ── Ce que le moteur raconte ── */
  const FAITS = {
    tir: son.tir, echange: son.echange, pose: son.pose, rebond: son.rebond, pop: son.pop, plouf: son.plouf, bombe: son.bombe, cadeau: son.cadeau, coin: son.coin,
    plus: (n, x, y) => plus('+' + nf(n), x, y), grosplus: (n, x, y) => plus('+' + nf(n), x, y, 'gros'), vite(n, x, y) { plus(`Vite ! ${n}`, x, y, 'alerte'); son.alerte(); }, ouf: () => mot('Ouf !'), magnifique: () => mot('Magnifique !', 'gros'), splendide: () => mot('Splendide !'), propre() { mot('Tout propre ! +1 000', 'gros'); son.cadeau(); }, niveau(n) { mot('Niveau ' + n, 'gros'); son.niveau(); },
    perdu(s) { setSt('dying'); touches = 0; dg = null; plusEl.replaceChildren(); son.taire(); son.fin(); garder(Math.round(s)); },
    fin(s, n, niveau) { const rec = s > record; record = Math.max(record, s); garder(Math.round(record)); setSt('end'); panel.replaceChildren(E('carte', `<h2>${nf(s)}</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${nf(record)}`}</p><p>${nf(n)} bulle${n > 1 ? 's' : ''}, niveau ${niveau}</p>${boutons('Rejouer', QUITTER)}`)); son.bravo(); },
  };
  function image(dt) {
    moteur.avancer(dt, touches); T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x);
    const s = nf(T[0]), [, , , niveau, danger, alerte, , , t] = T; if (scoreEl.textContent !== s) scoreEl.textContent = s; rouge.style.opacity = st === 'play' || st === 'pause' ? (alerte ? .65 + Math.sin(t * 9) * .2 : Math.max(0, danger - .3) * .7 * (.8 + .2 * Math.sin(t * 5))) : 0; if (st === 'play') son.regler(danger, niveau);
  }
  const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', tactile });

  /* ── Souris et doigt ── */
  const monde = (x, y) => moteur.sous(...surImage(ui, x, y)), bulleTouchee = ([x, y]) => Math.hypot(x, y) < .7 || Math.hypot(x + 3.1, y - .1) < 1.35, clamp = (v, a, b) => Math.max(a, Math.min(b, v)); let dg = null, souris = false;
  // Le doigt pousse un viseur invisible placé loin devant : il peut rester en bas, sans cacher la cible, et rester précis. Un petit coup vise l'endroit touché.
  const doigt = {
    debut(e) { if (st !== 'play') return; const a = T[6]; dg = { x: e.clientX, y: e.clientY, d: 0, t: performance.now(), px: Math.sin(a) * 8, py: Math.cos(a) * 8 }; },
    bouge(e) { const d = dg; if (!d) return; const a = monde(d.x, d.y), b = monde(e.clientX, e.clientY); d.d += Math.hypot(e.clientX - d.x, e.clientY - d.y); d.x = e.clientX; d.y = e.clientY; if (d.d < 5) return; d.px = clamp(d.px + (b[0] - a[0]) * 1.2, -11, 11); d.py = clamp(d.py + (b[1] - a[1]) * .6, 2.3, 10); moteur.viser_vers(d.px, d.py); },
    fin(e) { const d = dg; dg = null; if (!d || st !== 'play' || e.type === 'pointercancel') return; if (d.d < 9 && performance.now() - d.t < 260) { const m = monde(d.x, d.y); if (bulleTouchee(m)) return moteur.echanger(); if (m[1] < 1.2) return; moteur.viser_vers(...m); } moteur.tirer(); },
  };
  const pd = e => { if (st !== 'play' || e.target.closest?.('button')) return; if (e.pointerType === 'touch') return doigt.debut(e); if (e.button === 2) return moteur.echanger(); if (e.button) return; const m = monde(e.clientX, e.clientY); if (bulleTouchee(m)) return moteur.echanger(); souris = true; moteur.viser_vers(...m); };
  const pm = e => { if (st !== 'play') return; if (e.pointerType === 'touch') doigt.bouge(e); else moteur.viser_vers(...monde(e.clientX, e.clientY)); }, pu = e => { if (e.pointerType === 'touch') return doigt.fin(e); if (e.button || !souris) return; souris = false; if (st === 'play') moteur.tirer(); }, menu = e => e.preventDefault();
  ui.addEventListener('pointerdown', pd); ui.addEventListener('pointermove', pm); addEventListener('pointerup', pu); ui.addEventListener('contextmenu', menu);

  /* ── Touches ── */
  const MAP = { ArrowLeft: GAUCHE, KeyA: GAUCHE, KeyQ: GAUCHE, ArrowRight: DROITE, KeyD: DROITE }, quitter = () => { if (over) return; over = true; done({ score: Math.round(Math.max(record, T[1])) }); };
  const kd = e => {
    const m = MAP[e.code]; if (m) { e.preventDefault(); if (!e.repeat && st === 'play') moteur.viser(T[6] + (m === DROITE ? .01 : -.01)); touches |= m; return; } if (['ArrowDown', 'ArrowUp', 'Space'].includes(e.code)) e.preventDefault(); if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'Enter') { if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } else if (st === 'play') moteur.tirer(); }
    else if (e.code === 'ArrowUp') { if (st === 'play') moteur.tirer(); } else if (e.code === 'ArrowDown' || e.code === 'KeyC') moteur.echanger();
    else if (e.code === 'KeyR' && st === 'pause') begin(); else if (e.code === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (e.code === 'Escape') { if (st === 'play') pause(); else if (st !== 'load' && st !== 'dying') quitter(); }
  }, ku = e => { touches &= ~(MAP[e.code] || 0); }; addEventListener('keydown', kd); addEventListener('keyup', ku);
  dessine(); intro(); vue.partir();
  return {
    bilan: () => ({ score: Math.round(T[1]) }), etat: () => st, pause, reprendre, sonNeuf() { son.taire(); if (st === 'play') son.jouer(); },
    destroy() { son.taire(); vue.detruire(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('pointerup', pu); ui.remove(); },
    dbg: { vis, begin, doigt, moteur, toile, image, get T() { return T; }, get st() { return st; }, stop: vue.arreter, go: vue.partir, tirer: () => moteur.tirer(), echanger: () => moteur.echanger(), sim(s, part = .8, rythme = 1) { moteur.robot(part, rythme); for (let i = 0; i < s * 60; i++) image(1 / 60); moteur.dessiner(); }, robot: (part = .8, rythme = 1) => moteur.robot(part, rythme) },
  };
}
