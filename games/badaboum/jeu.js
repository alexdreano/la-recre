// « Badaboum » : la grue balance des objets, on les lâche pour bâtir la tour la plus haute. Trois objets par terre, et tout s'écroule.
// Règles, physique, mouvements et image viennent de rust/ (source : outils/scene-test/badaboum). Ici : fiches, touches, sons.
import { audio } from './son.js';
import { E, bouton } from './cadre.js';
import * as bruit from './bruits.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';

const COEURS = 3, DENSITE = 2, LIEUX = ['Les toits !', 'Les nuages !', 'Les étoiles !'], metres = v => Math.max(0, Math.round(v));
const COEUR = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.5 2.5 12 2.5 8.3A5 5 0 0 1 12 6a5 5 0 0 1 9.500 2.3C21.500 12 19 15.500 12 21z"/></svg>';
export const preparer = async (root, tactile) => { const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: DENSITE }); return (r, o) => start(r, o, s); };

function start(root, { best = 0, garder, tactile, done }, { moteur, toile }) {
  const ui = E('jeu badaboum', '<div class="ba-score"><b></b><span></span></div><div class="ba-vie"></div><div class="ba-pop"></div><div class="panneau"></div>'); root.append(ui);
  const $ = s => ui.querySelector(s), panel = $('.panneau'), popEl = $('.ba-pop'), scoreEl = $('.ba-score b'), recEl = $('.ba-score span'), vieEl = $('.ba-vie');
  // mètres, cœurs, objets posés, paliers, phase
  let st = 'load', over = false, record = metres(best), T = moteur.tableau(), dit = ''; const vis = {}, setSt = s => { st = s; ui.dataset.st = s; };

  /* ── Fiches ── */
  function dessine() { const [m, vie] = T, d = `${m} ${vie} ${record}`; if (d === dit) return; dit = d; const a = m + '<small>m</small>'; if (scoreEl.innerHTML !== a) { scoreEl.innerHTML = a; if (m) { scoreEl.classList.remove('saut'); void scoreEl.offsetWidth; scoreEl.classList.add('saut'); } } recEl.textContent = record ? `Record ${record} m` : ''; vieEl.innerHTML = Array.from({ length: COEURS }, (_, i) => `<i${i < vie ? '' : ' class="non"'}>${COEUR}</i>`).join(''); }
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Badaboum</h2><p>Empile tout, le plus haut possible.<br>Trois objets par terre, et badaboum !</p><dl class="cmd">${tactile ? '<dt>Touche l\'écran</dt>' : '<dt><kbd>Espace</kbd> ou clic</dt>'}<dd>lâcher l'objet</dd></dl>${record ? `<p class="record">Ton record : ${record} m</p>` : ''}${boutons('Jouer')}`)); }
  function begin() { audio.unlock(); moteur.record(record); moteur.commencer(); T = moteur.tableau(); dessine(); setSt('play'); panel.replaceChildren(); popEl.replaceChildren(); bruit.ambiance(0); bruit.musique(false); bruit.musique(true); }
  function pause() { if (st !== 'play') return; setSt('pause'); moteur.pause(true); bruit.musique(false); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); moteur.pause(false); panel.replaceChildren(); vue.reprendre(); bruit.musique(true); }
  const pop = (t, c = '') => { const e = E('p ' + c, t); popEl.replaceChildren(e); setTimeout(() => e.remove(), c ? 1800 : 1300); };

  /* ── Ce que le moteur raconte ── */
  const FAITS = {
    lacher: () => bruit.lacher(), boum: v => bruit.boum(v), cri: nom => bruit.cri(nom), eclate: () => bruit.eclate(), plancher: () => bruit.fanfare(), battu() { pop('Record battu !'); bruit.fanfare(); },
    parfait(n, coeur) { bruit.parfait(n); pop(coeur ? 'Un cœur !' : n > 1 ? `Parfait ×${n}` : 'Parfait !'); }, perdu(vie) { bruit.perdu(); if (vie) pop('Oups !'); },
    palier(n) { pop(LIEUX[n - 1] || 'Encore plus haut !', 'gros'); bruit.ambiance(Math.min(3, n)); bruit.boum(5); }, badaboum() { setSt('dying'); bruit.craque(); pop('Badaboum !', 'gros'); bruit.musique(false); },
    fin(m, n) { const rec = m > record; record = Math.max(record, m); garder(m); setSt('end'); popEl.replaceChildren(); panel.replaceChildren(E('carte', `<h2>${m} m</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${record} m`}</p><p>${n} objet${n > 1 ? 's' : ''} posé${n > 1 ? 's' : ''}</p>${boutons('Rejouer', QUITTER)}`)); bruit.fanfare(rec); },
  };
  function image(dt) { moteur.avancer(dt, 0); T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x); if (st !== 'intro') dessine(); }
  const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', densite: DENSITE, tactile });

  const quitter = () => { if (over) return; over = true; bruit.musique(false); done({ score: Math.max(record, st === 'intro' ? 0 : T[0]) }); };
  const kd = e => {
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowDown') { e.preventDefault(); if (e.repeat) return; if (st === 'play') moteur.lacher(); else if (e.code === 'ArrowDown') return; else if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } return; } if (e.repeat) return;
    if (e.code === 'KeyR' && st === 'pause') begin(); else if (e.code === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (e.code === 'Escape') { if (st === 'play') pause(); else if (st !== 'load' && st !== 'dying') quitter(); }
  }, clic = e => { if (e.pointerType === 'mouse' && e.button === 0 && st === 'play' && !e.target.closest?.('button')) { audio.unlock(); moteur.lacher(); } }; addEventListener('keydown', kd); ui.addEventListener('pointerdown', clic); dessine(); intro(); vue.partir();
  return {
    bilan: () => ({ score: T[0] }), etat: () => st, pause, reprendre, sonNeuf() { bruit.musique(false); if (st === 'play') bruit.musique(true); },
    destroy() { vue.detruire(); removeEventListener('keydown', kd); bruit.musique(false); ui.remove(); },
    dbg: { vis, begin, moteur, toile, image, get T() { return T; }, get st() { return st; }, stop: vue.arreter, go: vue.partir, sim(s, ecart = .1) { moteur.robot(ecart); for (let i = 0; i < s * 60; i++) image(1 / 60); moteur.dessiner(); }, robot: (ecart = .1) => moteur.robot(ecart) },
  };
}
