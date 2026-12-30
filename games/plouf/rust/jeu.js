// Plouf dans le moteur Rust : règles, bêtes et image viennent de moteur_bg.wasm (outils/scene-test/plouf), les rives de rives.bin, tout ce qui bouge de formes.bin. Ici : fiches, tableau de bord, touches, notes. Même contrat et mêmes écrans que ../jeu.js, qui prend le relais sans WebGPU.
import { audio } from '../son.js';
import { creerMusique } from '../musique.js';
import { E, bouton, tactile as doigt } from '../cadre.js';
import { creerFinesse } from '../../../commun/rendu/finesse.js';
import { charger, avance, journal, jalon, guetter } from '../../../commun/rendu/moteur.js';
// l'air de chaque heure, et de combien de demi-tons il monte ; après la neuvième, les quatre dernières reviennent
const AIRS = [['matin', 0], ['matin', 2], ['soir', 0], ['soir', -2], ['nuit', 0], ['orage', 0], ['orage', 2], ['nuit', 3], ['orage', -2]], rang = n => n < 9 ? n : 5 + (n - 5) % 4, COEURS = 3, FLEURS = ['#ff6f9c', '#ffc83c', '#ffffff', '#a07dff', '#ff7a4c'], ALERTE = { piege: 'Plante carnivore !', frelon: 'Frelon ! Tire la langue', brochet: 'Brochet !' };
const nf = v => Math.round(v).toLocaleString('fr-FR');
const COEUR = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.5 2.5 12 2.5 8.3A5 5 0 0 1 12 6a5 5 0 0 1 9.5 2.3C21.5 12 19 15.5 12 21z"/><path class="b" d="M5.6 8.6A2.6 2.6 0 0 1 8 6.3"/></svg>';
const FLEUR = `<svg viewBox="0 0 24 24">${[0, 72, 144, 216, 288].map(a => `<path d="M12 12.4C7.6 9.6 7.9 2.4 12 1.9c4.1.5 4.4 7.7 0 10.5z" transform="rotate(${a} 12 12.4)"/>`).join('')}<circle class="b" cx="9.8" cy="6" r="1.1"/><circle class="k" cx="12" cy="12.4" r="3.1"/></svg>`, FEUILLE = '<svg viewBox="0 0 24 24"><ellipse class="o" cx="12" cy="14.6" rx="10.4" ry="6.6"/><path d="M12.2 12.6 20.6 8.6C22 10 22.4 11.4 22.4 12.6c0 3.7-4.7 6.6-10.4 6.6S1.6 16.3 1.6 12.6 6.3 6 12 6c2 0 4 .4 5.6 1z"/><path class="b" d="M4.6 11.6c.8-1.8 3-2.9 5.4-3.3"/></svg>';
const taille = (l, h, q = 1) => { const r = Math.min(devicePixelRatio, doigt ? 1.75 : 2, Math.sqrt((doigt ? 1.2e6 : 2.2e6) / (l * h))) * q; return [Math.max(1, Math.floor(l * r)), Math.max(1, Math.floor(h * r))]; };

// charge tout et dessine une première image : un appareil qui n'y arrive pas se voit ici, avant la partie. Rend la fonction `start` du jeu
export async function preparer(root = document.querySelector('#scene')) {
  if (!navigator.gpu) throw new Error('pas de WebGPU'); const attente = E('jeu plouf', '<div class="charge">Un instant…</div>'); root.append(attente); const toile = document.createElement('canvas'); root.prepend(toile); [toile.width, toile.height] = taille(root.clientWidth || innerWidth, root.clientHeight || innerHeight); let lent;
  try {
    const dire = () => { const { faits, tous } = avance(); attente.firstElementChild.textContent = 'Première visite : la rivière se remplit…' + (tous ? ` ${faits} sur ${tous}` : ''); lent = setTimeout(dire, 500); }; lent = setTimeout(dire, 6000);
    const perte = new Promise((_, non) => guetter(non)), ouvrir = async () => { const j = await charger(toile, { moteur: () => import('./moteur.js'), fichier: ['rives', 'formes'].map(n => new URL(`${n}.bin`, import.meta.url)) }); j.avancer(0, 0); j.dessiner(); jalon('image demandée'); await new Promise(requestAnimationFrame); if (j.perdue) throw new Error(j.perdue); return j; };
    const j = await Promise.race([ouvrir(), perte]); return (r, o) => start(r, o, j, toile);
  } catch (e) { toile.remove(); throw new Error(`${e?.message || e} ${journal()}`, { cause: e }); } finally { guetter(null); clearTimeout(lent); attente.remove(); }
}

function start(root, { best = 0, garder, tactile, done }, moteur, toile) {
  const ui = E('jeu plouf', `<div class="capsule gr-score">${FEUILLE}<b>0</b></div><div class="capsule gr-vie">${`<i>${COEUR}</i>`.repeat(COEURS)}</div><div class="capsule gr-fleurs">${FLEURS.map(f => `<i style="--c:${f}">${FLEUR}</i>`).join('')}</div><div class="gr-pop"></div><div class="panneau"></div>`);
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), popEl = $('.gr-pop'), scoreEl = $('.gr-score b'), vieEl = [...$('.gr-vie').children], flEl = [...$('.gr-fleurs').children], musique = creerMusique(), vis = {};
  let st = 'load', raf = 0, last = 0, over = false, record = best, T = moteur.tableau(), dit = '', tenues = 0, neuves = 0, q = 1, aTailler = true, calme = 0, eclair = 0, auto = -1; const setSt = s => { st = s; ui.dataset.st = s; };
  const pop = (t, c = '') => { const e = E('p ' + c, t); popEl.replaceChildren(e); setTimeout(() => e.remove(), 1300); }, air = n => musique.air(...AIRS[rang(n)]);
  // points, cœurs, fleurs, couronnes, sauts, série, place, en vol, éclair
  const hud = () => { const d = T.slice(0, 3).map(Math.floor).join(); if (d === dit) return; dit = d; scoreEl.textContent = nf(Math.floor(T[0])); vieEl.forEach((v, i) => v.classList.toggle('non', i >= T[1])); flEl.forEach((f, i) => f.classList.toggle('on', i < T[2])); };

  /* ── Chaque bond joue une note, et l'eau prend sa couleur ; chaque couronne fait entrer des musiciens (musique.js) ── */
  const FAITS = {
    bond(d, parfait, serie, champi, n) { const m = musique.bond(d, n, parfait, serie); musique.feuille(); moteur.teindre(Math.max(0, Math.min(9, Math.round((m - 60) / 2.4)))); if (parfait && serie > 1) pop(`Parfait ×${Math.min(6, serie + 1)}`); if (champi) musique.champignon(); },
    alerte(d) { pop(ALERTE[d]); }, heure: air, langue() { musique.langue(); }, frelon() { musique.frelon(); }, gober(k) { musique.gober(k - 1); }, libellule() { pop('En vol !', 'gros'); musique.libellule(); }, lumiere() { musique.lumiere(); }, vol(d, n) { musique.vol(d, n); },
    fleur(k) { if (k < 5) musique.fleur(k); }, couronne() { pop('Couronne complète !', 'gros'); musique.couronne(); }, croque() { musique.croque(); }, choc() { musique.aie(); }, chute() { musique.chute(); }, plouf(f) { musique.plouf(f); }, remonte() { musique.remonte(); }, fin,
  };
  function image(dt) {
    if (st === 'pause') return; dt = Math.min(.05, dt); if (auto >= 0 && st === 'play') moteur.robot(auto); moteur.avancer(dt, tenues | neuves); neuves = 0; T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x);
    if (T[8] > eclair + .5) musique.tonnerre(); eclair = T[8]; if (st === 'play') hud(); else if (st === 'end' && (calme -= dt) <= 0) { calme += .82; musique.calme(T[3]); }
  }
  const mesurer = () => { const [l, h] = taille(root.clientWidth || innerWidth, root.clientHeight || innerHeight, q); if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; moteur.tailler(l, h); } }, finesse = creerFinesse(k => { q = k; aTailler = true; }), retailler = () => { aTailler = true; }; addEventListener('resize', retailler);
  function boucle(t) {
    raf = requestAnimationFrame(boucle); const dt = Math.max(0, (t - last) / 1000); last = t; if (st === 'pause' && !aTailler) return; // en pause, rien ne se calcule
    if (aTailler) { aTailler = false; mesurer(); if (st === 'pause') moteur.avancer(0, 0); } image(dt); moteur.dessiner(); finesse.image(t, st !== 'pause');
    if (moteur.perdue) { cancelAnimationFrame(raf); const f = () => document.hidden ? document.addEventListener('visibilitychange', f, { once: true }) : location.reload(); setTimeout(f, 300); } // la carte graphique a oublié la scène (téléphone en veille)
  }

  /* ── Écrans ── */
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Plouf</h2><p>Chaque bond joue une note.<br>Cinq fleurs, et le ciel change.</p><dl class="cmd">${tactile ? '<dt>Glisse le doigt</dt><dd>se déplacer</dd><dt><kbd>Langue</kbd></dt><dd>gober lucioles, libellules et frelons</dd>' : '<dt><kbd>←</kbd><kbd>→</kbd></dt><dd>se déplacer</dd><dt><kbd>Espace</kbd></dt><dd>tirer la langue : lucioles, libellules, frelons</dd>'}</dl>${record ? `<p class="record">Ton record : ${nf(record)}</p>` : ''}${boutons('Jouer')}`)); }
  function begin() { audio.unlock(); moteur.commencer(); musique.air(...AIRS[0], true); T = moteur.tableau(); dit = ''; hud(); tenues = neuves = 0; calme = 2.4; popEl.replaceChildren(); setSt('play'); panel.replaceChildren(); }
  function pause() { if (st !== 'play') return; setSt('pause'); moteur.pause(true); moteur.viser(NaN); musique.taire(); tenues = neuves = 0; panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); moteur.pause(false); panel.replaceChildren(); last = performance.now(); }
  function fin() { const s = Math.round(T[0]), rec = s > record; record = Math.max(record, s); garder(record); setSt('end'); panel.replaceChildren(E('carte', `<h2>${nf(s)}</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${nf(record)}`}</p><p>${T[4]} saut${T[4] > 1 ? 's' : ''}, ${T[3]} couronne${T[3] > 1 ? 's' : ''}</p>${boutons('Rejouer', QUITTER)}`)); musique.fin(rec); }

  /* ── Touches ── */
  const MAP = { ArrowLeft: 1, KeyA: 1, KeyQ: 1, ArrowRight: 2, KeyD: 2 }, quitter = () => { if (over) return; over = true; done({ score: Math.max(record, Math.round(T[0])) }); };
  const kd = e => {
    const c = e.code; if (MAP[c]) { e.preventDefault(); tenues |= MAP[c]; return; } if (e.repeat) return;
    if (c === 'Space' || c === 'Enter') { e.preventDefault(); if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } else if (st === 'play') neuves |= 4; }
    else if (c === 'ArrowUp' || c === 'KeyW') { e.preventDefault(); if (st === 'play') neuves |= 4; }
    else if (c === 'KeyR' && st === 'pause') begin(); else if (c === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (c === 'Escape') { if (st === 'play') pause(); else if (st !== 'load') quitter(); }
  }, ku = e => { tenues &= ~(MAP[e.code] || 0); };
  addEventListener('keydown', kd); addEventListener('keyup', ku); musique.air(...AIRS[0], true); hud(); intro(); last = performance.now(); raf = requestAnimationFrame(boucle);
  return {
    bilan: () => ({ score: Math.round(T[0]) }), etat: () => st, pause, reprendre, sonNeuf() { musique.neuf(); },
    destroy() { cancelAnimationFrame(raf); musique.arreter(); removeEventListener('resize', retailler); removeEventListener('keydown', kd); removeEventListener('keyup', ku); ui.remove(); toile.remove(); },
    dbg: { vis, musique, moteur, toile, begin, image, heure: (n, vite = true) => { moteur.heure(n, vite); air(n); }, G: { get x() { return T[6]; }, set cible(x) { moteur.viser(x === null ? NaN : x); }, get score() { return T[0]; } }, get st() { return st; }, get T() { return T; }, stop() { cancelAnimationFrame(raf); }, go() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(boucle); },
      sim(s, adresse = -1) { cancelAnimationFrame(raf); auto = adresse; const c = audio.ctx; audio.ctx = null; for (let i = 0; i < s * 60 && st === 'play'; i++) image(1 / 60); audio.ctx = c; auto = -1; moteur.dessiner(); return { st, score: Math.round(T[0]), vie: T[1], fleurs: T[2], couronnes: T[3], sauts: T[4] }; } },
  };
}
