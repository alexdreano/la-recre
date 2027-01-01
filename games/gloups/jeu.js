// « Gloups » : une chenille gourmande dans un potager.
// Règles, mouvements et image viennent de rust/ (source : outils/scene-test/gloups). Ici : fiches, touches, sons.
import { audio } from './son.js';
import { E, bouton } from './cadre.js';
import { creerMusique } from './musique.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';

const nf = v => Math.round(v).toLocaleString('fr-FR'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), MODES = ['chenille', 'cocon', 'papillon', 'ponte'], DENSITE = 2;
const PAP = '<svg viewBox="0 0 32 28" aria-hidden="true"><path d="M15 12C12 3 4 0 1.500 3 0 8 5 14 11 15 5 16 4 21 7 25c4 2 7-3 8-8zM17 12c3-9 11-12 13.500-9C32 8 27 14 21 15c6 1 7 6 4 10-4 2-7-3-8-8z"/><path class="c" d="M16 8v15"/></svg>';
// contre quoi elle s'est cognée : le muret, les quatre obstacles, sa queue
const CHOCS = [['Boing !', "Le muret, lui, n'a pas bougé.", 'bord'], ['Bonk !', 'Le champignon était là avant.', 'obstacle'], ['Bonk !', 'Le caillou va très bien.', 'obstacle'], ['Bonk !', 'Le pot de fleurs va très bien.', 'obstacle'], ['Bonk !', "La souche n'a rien senti.", 'obstacle'], ['Aïe, ma queue !', "Une queue, ce n'est pas un fruit.", 'queue']];
export const preparer = async (root, tactile) => { const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: DENSITE }); return (r, o) => start(r, o, s); };

function start(root, { best = 0, garder, tactile, done }, { moteur, toile }) {
  const ui = E('jeu gloups', `<div class="gl-voile"></div><div class="gl-score"><b>0</b><span></span></div><div class="gl-long"><b>4</b><span class="barre"><i></i></span>${PAP}</div><div class="gl-pops"></div><div class="panneau"></div>`);
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), pops = $('.gl-pops'), scoreEl = $('.gl-score b'), recEl = $('.gl-score span'), longEl = $('.gl-long b'), barre = $('.barre i'), jauge = $('.gl-long');
  // points, longueur, jauge, forme, au ralenti, durée d'une case, métamorphoses
  let st = 'load', over = false, record = best, T = moteur.tableau(), dit = '', mort = CHOCS[0]; const vis = {}, setSt = s => { st = s; ui.dataset.st = s; }, musique = creerMusique(() => ({ mode: MODES[T[3]], pas: T[5], tour: T[6], joue: st === 'play' }));
  function dessine() {
    const [score, long, part, mode] = T, d = `${score} ${long} ${part.toFixed(3)} ${mode} ${record}`; if (d === dit) return; dit = d; scoreEl.textContent = nf(score); recEl.textContent = record ? 'Record ' + nf(record) : ''; jauge.classList.toggle('vol', mode === 1 || mode === 2); longEl.textContent = mode > 1 ? '' : long; barre.style.width = 100 * part + '%';
  }

  /* ── Fiches ── */
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Gloups</h2><p>Mange des fruits, grandis…<br>et deviens papillon !</p><dl>${tactile ? '<dt>Glisse le doigt</dt><dd>tourner</dd>' : '<dt><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></dt><dd>tourner</dd>'}</dl><ul class="gl-fruits"><li style="--c:#ffd23e">${ICO.etoile}+10, vite !</li><li style="--c:#8ea2ff">${ICO.myrtille}ralentit</li><li style="--c:#fff04a">${ICO.citron}raccourcit</li></ul>${record ? `<p class="record">Ton record : ${nf(record)}</p>` : ''}${boutons('Jouer')}`)); }
  function begin() { audio.unlock(); moteur.commencer(); T = moteur.tableau(); pops.replaceChildren(); dessine(); setSt('play'); panel.replaceChildren(); musique.jouer(); }
  function pause(voulue = true) { if (st !== 'play') return; setSt('pause'); if (voulue) moteur.pause(true); musique.arreter(); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); moteur.pause(false); panel.replaceChildren(); musique.jouer(); vue.reprendre(); }
  function pop(t, x, y, c = '') { const e = E('p ' + c, t), w = ui.clientWidth, h = ui.clientHeight; e.style.left = clamp((x + 1) / 2 * w, 70, w - 70) + 'px'; e.style.top = clamp((1 - y) / 2 * h, 90, h - 40) + 'px'; pops.append(e); setTimeout(() => e.remove(), 1100); }

  /* ── Ce que le moteur raconte ── */
  const FAITS = {
    virage: musique.virage, gloups: musique.gloups, bulle: musique.bulle, pousse: musique.pousse, cocon: musique.cocon, naissance: musique.naissance, bout: musique.bout,
    un: (x, y) => pop('+1', x, y, 'petit'), etoile(x, y) { musique.etoile(); pop('+10', x, y, 'gros'); }, citron(x, y) { musique.acide(); pop('+3', x, y); }, acide(x, y) { musique.acide(); pop('Acide !', x, y); }, dodo(x, y) { musique.dodo(); pop('Tout doux…', x, y, 'doux'); },
    papillon(x, y) { musique.papillon(); pop('Papillon !', x, y, 'gros'); }, nectar(x, y) { musique.nectar(); pop('+2', x, y, 'petit'); }, hic() { audio.tone({ f: 420, to: 900, type: 'triangle', dur: .07, vol: .07 }); }, tourne: () => pause(false),
    mort(c, x, y, score) { mort = CHOCS[c]; setSt('dying'); garder(score); musique.arreter(); musique.choc(mort[2]); pop(mort[0], x, y, 'gros'); },
    fin(score, fruits, metas, max) { const rec = score > record; record = Math.max(record, score); garder(record); setSt('end'); panel.replaceChildren(E('carte', `<h2>${nf(score)}</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${nf(record)}`}</p><p>${mort[1]}</p><p>${fruits} fruit${fruits > 1 ? 's' : ''}${metas ? `, ${metas} papillon${metas > 1 ? 's' : ''}` : ''}, longueur ${max}</p>${boutons('Rejouer', QUITTER)}`)); musique.fin(rec); },
  };
  function image(dt) { moteur.avancer(dt, 0); T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x); dessine(); ui.classList.toggle('lent', !!T[4] && st === 'play'); }
  const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', densite: DENSITE, tactile });

  const MAP = { ArrowRight: 0, KeyD: 0, ArrowDown: 1, KeyS: 1, ArrowLeft: 2, KeyA: 2, ArrowUp: 3, KeyW: 3 }, quitter = () => { if (over) return; over = true; done({ score: Math.max(record, T[0]) }); };
  const kd = e => {
    if (e.code in MAP) { e.preventDefault(); if (!e.repeat && st === 'play') moteur.tourner(MAP[e.code]); return; } if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } }
    else if (e.code === 'KeyR' && (st === 'pause' || st === 'end')) begin(); else if (e.code === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (e.code === 'Escape') { if (st === 'play') pause(); else if (['intro', 'pause', 'end'].includes(st)) quitter(); }
  }; addEventListener('keydown', kd); dessine(); intro(); vue.partir();
  return {
    bilan: () => ({ score: T[0] }), etat: () => st, pause: () => pause(), reprendre, sonNeuf() { musique.arreter(); if (st === 'play') musique.jouer(); },
    destroy() { musique.arreter(); vue.detruire(); removeEventListener('keydown', kd); ui.remove(); },
    dbg: { vis, begin, moteur, toile, image, get T() { return T; }, get st() { return st; }, stop: vue.arreter, go: vue.partir, sim(s) { moteur.robot(!!vis.auto); for (let i = 0; i < s * 60; i++) image(1 / 60); moteur.dessiner(); }, robot: (oui = true) => moteur.robot(oui) },
  };
}
const ICO = {
  etoile: '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.600 7.200.8-5.400 4.800 1.500 7.100L12 17.700l-6.300 3.600 1.500-7.100L1.800 9.400 9 8.600z"/></svg>', myrtille: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="9"/><path d="M12 6l1.500 2.500 3-.5-1.500 2.500 1.500 2.500-3-.5L12 15l-1.500-2.500-3 .5L9 10.500 7.500 8l3 .5z" fill="#24307a"/></svg>', citron: '<svg viewBox="0 0 24 24"><path d="M2 17c0-2 1-2 1.500-4C5 7 11 3 17 4.500c2 .5 2.500-.8 4-.5 1.300 1.500-.2 2 .3 4C22 14 18 20 12 20.500c-2 .2-2.500 1.500-4.500 1.200C5.500 21.500 2 19 2 17z"/></svg>',
};
