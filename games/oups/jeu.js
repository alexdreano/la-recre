// « Oups » : servir sans rien faire tomber.
// Règles, mouvements et image viennent de rust/ (source : outils/scene-test/oups). Ici : fiches, touches, sons.
import { audio } from './son.js';
import { E, bouton } from './cadre.js';
import { creerMusique, bruit } from './musique.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';

const nf = v => Math.round(v).toLocaleString('fr-FR'), borne = (v, a, b) => Math.max(a, Math.min(b, v)), OUPS = 4, PLATS = ['soupe', 'gateau', 'melon'], SERVEURS = ['pingouin', 'raton', 'renard', 'chat', 'panda', 'koala'], densite = tactile => tactile ? 1.35 : 1.5;
const CLOCHE = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 23a12 12 0 0 1 24 0z" fill="#ffd9a0"/><path d="M8 20a9 9 0 0 1 7-7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="16" cy="8.500" r="2.800" fill="#ffb45c"/><rect x="2" y="23.500" width="28" height="4" rx="2" fill="#ff8f7a"/></svg>', PIECE = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="17" r="12" fill="#e08a2c"/><circle cx="16" cy="15" r="12" fill="#ffc24a"/><circle cx="16" cy="15" r="8.500" fill="none" stroke="#fff1b8" stroke-width="2"/><path d="M16 10l1.600 3.300 3.600.5-2.600 2.500.6 3.600-3.200-1.700-3.200 1.700.6-3.600-2.600-2.500 3.600-.5z" fill="#fff6d8"/></svg>', FACE = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M27 25l3 4.500-6-1.500z" fill="#fff"/><circle cx="16" cy="16" r="13" fill="#fff"/><circle cx="11.500" cy="14" r="2" fill="#3b2340"/><circle cx="20.500" cy="14" r="2" fill="#3b2340"/><path d="M10 19q6 6 12 0" fill="none" stroke="#3b2340" stroke-width="2.400" stroke-linecap="round"/></svg>';
export const preparer = async (root, tactile) => { const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: densite(tactile) }); return (r, o) => start(r, o, s); };

function start(root, { best = 0, garder, tactile, done }, { moteur, toile }) {
  const ui = E('jeu oups', `<div class="ou-haut"><div class="capsule ou-vies">${`<i>${CLOCHE}</i>`.repeat(OUPS)}</div><div class="capsule ou-prime">${FACE}<span><i></i></span></div></div><div class="capsule ou-score">${PIECE}<b>0</b></div><div class="ou-fleche"><svg viewBox="0 0 24 24"><path d="M12 2l9 11h-5v9H8v-9H3z"/></svg></div><div class="ou-pops"></div><div class="panneau"></div>`);
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), vies = [...ui.querySelectorAll('.ou-vies i')], prime = $('.ou-prime span i'), scoreBox = $('.ou-score'), scoreEl = $('.ou-score b'), fleche = $('.ou-fleche'), pops = $('.ou-pops');
  // points, plats tombés, servis, pourboire, lieu, danger, flèche, son angle, tournée, x, z, sauvés, serveur
  let st = 'load', over = false, record = best, T = moteur.tableau(), dit = ''; const vis = {}, manche = { x: 0, y: 0 }, K = {}, setSt = s => { st = s; ui.dataset.st = s; }, mus = creerMusique();
  const bouge = e => { e.classList.remove('hop'); void e.offsetWidth; e.classList.add('hop'); }, pop = (t, x, y, c = '') => { const e = E('p ' + c, t), w = ui.clientWidth, h = ui.clientHeight; e.style.left = borne((x + 1) / 2 * w, 80, w - 80) + 'px'; e.style.top = borne((1 - y) / 2 * h, 120, h - 30) + 'px'; pops.append(e); setTimeout(() => e.remove(), 1200); };
  function dessine() {
    const [score, oups, , pourboire, , , hors, a] = T, d = `${score} ${oups}`; if (d !== dit) { dit = d; scoreEl.textContent = nf(score); vies.forEach((v, i) => v.classList.toggle('non', i >= OUPS - oups)); }
    if (st === 'play') prime.style.width = pourboire * 100 + '%'; fleche.style.opacity = hors && st === 'play' ? 1 : 0; if (hors) { const w = ui.clientWidth, h = ui.clientHeight, r = Math.min(w, h) * .3; fleche.style.transform = `translate(${w / 2 + Math.sin(a) * r}px,${h / 2 - Math.cos(a) * r}px) rotate(${a}rad)`; }
  }

  /* ── Fiches ── */
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function intro() { setSt('intro'); mus.lieu(T[4]); panel.replaceChildren(E('carte', `<h2>Oups</h2><p>Sers les plats sans rien faire tomber.<br>Un plat vacille ? Arrête-toi !</p><dl>${tactile ? '<dt>Pouce gauche</dt><dd>marcher</dd><dt>Lever</dt><dd>passer au-dessus</dd>' : '<dt><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></dt><dd>marcher</dd><dt><kbd>Espace</kbd></dt><dd>lever le plateau</dd>'}</dl>${record ? `<p class="record">Ton record : ${nf(record)}</p>` : ''}${boutons('Jouer')}`)); }
  function begin() { audio.unlock(); moteur.commencer(); partir(); }
  function partir() { T = moteur.tableau(); pops.replaceChildren(); K.Space = false; setSt('play'); dessine(); panel.replaceChildren(); mus.lieu(T[4], true); mus.jouer(); } // on rejoue là où l'on était arrivé
  function pause() { if (st !== 'play') return; setSt('pause'); moteur.pause(true); mus.arreter(); for (const k in K) K[k] = false; panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); moteur.pause(false); panel.replaceChildren(); mus.jouer(); vue.reprendre(); }

  /* ── Ce que le moteur raconte ── */
  const FAITS = {
    glisse: () => bruit.glisse(), pose: k => bruit.pose(k), commande: n => bruit.commande(n), vacille: () => bruit.vacille(), relais: () => bruit.relais(), clapote: () => bruit.clapote(), papier: () => bruit.papier(), goutte: () => bruit.goutte(), tinte: (k, v) => bruit.tinte(k, v), annonce: k => bruit.annonce(k), lieu: l => mus.lieu(l),
    servi(serie, gain, x, y) { pop('+' + gain, x, y, gain >= 14 ? 'gros' : ''); bruit.servi(serie); bouge(scoreBox); }, sauve(x, y) { bruit.sauve(); pop('Ouf !', x, y, 'ouf'); }, cloche() { bouge(vies[OUPS - T[1] - 1] ?? vies[0]); bruit.cloche(); },
    derape(glace, f, x, y) { bruit.derape(!!glace, f); if (f > .5) pop('Ouh là !', x, y, 'ouf'); }, choc(v, pardon) { bruit.choc('', v); if (pardon) bruit.pardon(); }, oups(k, x, y) { bruit.oups(PLATS[k]); pop('Oups !', x, y, 'oups'); bouge(vies[OUPS - T[1]] ?? vies[0]); },
    mort(score) { garder(score); setSt('dying'); mus.arreter(1.2); },
    bilan(score, servis) { const rec = score > record, s = servis > 1 ? 's' : ''; record = Math.max(record, score); garder(record); setSt('end'); bruit.fin(rec); panel.replaceChildren(E('carte', `<h2>${nf(score)}</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${nf(record)}`}</p><p>${servis} plat${s} servi${s}</p>${boutons('Rejouer', QUITTER)}`)); },
  };
  const TOUCHES = { ArrowLeft: 1, ArrowRight: 2, ArrowUp: 4, ArrowDown: 8, Space: 16 }, LETTRES = { KeyW: 'ArrowUp', KeyA: 'ArrowLeft', KeyS: 'ArrowDown', KeyD: 'ArrowRight' };
  function image(dt) {
    let t = 0; if (st === 'play') for (const k in TOUCHES) if (K[k]) t |= TOUCHES[k]; moteur.robot(vis.auto ?? -1); moteur.manche(manche.x, manche.y); moteur.avancer(dt, t); T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x); dessine(); mus.vivre(st === 'play' ? T[5] : 0);
  }
  const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', densite: densite(tactile), tactile });

  const quitter = () => { if (over) return; over = true; done({ score: Math.max(record, T[0]) }); };
  const kd = e => {
    const c = LETTRES[e.code] ?? e.code; if (c.startsWith('Arrow')) { e.preventDefault(); if (st === 'play') K[c] = true; return; } if (c === 'Space') e.preventDefault(); if (e.repeat) return;
    if (c === 'Space' && st === 'play') K.Space = true; else if (c === 'Space' || c === 'Enter') { if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } }
    else if (c === 'KeyR' && (st === 'pause' || st === 'end')) begin(); else if (c === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (c === 'Escape') { if (st === 'play') pause(); else if (['intro', 'pause', 'end'].includes(st)) quitter(); }
  }, ku = e => { K[LETTRES[e.code] ?? e.code] = false; }; addEventListener('keydown', kd); addEventListener('keyup', ku); dessine(); intro(); vue.partir();
  return {
    bilan: () => ({ score: T[0] }), etat: () => st, pause, reprendre, sonNeuf() { mus.neuf(); },
    destroy() { mus.arreter(); vue.detruire(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); ui.remove(); },
    dbg: { vis, manche, begin, moteur, toile, image, mus, get T() { return T; }, get st() { return st; }, stop: vue.arreter, go: vue.partir, tracer: () => moteur.dessiner(), habiller(nom) { moteur.habiller(nom ? SERVEURS.indexOf(nom) : 9); },
      lieu(i, m = 0) { audio.unlock(); moteur.lieu(i, m); partir(); }, // 0 terrasse, 1 bateau, 2 neige ; m : départ à m mètres du début (les passages sont vers 210)
      sim(s, adresse) { vue.arreter(); const cx = audio.ctx; audio.ctx = null; if (adresse != null) vis.auto = adresse; for (let i = 0; i < s * 60 && st !== 'end'; i++) image(1 / 60); vis.auto = null; audio.ctx = cx; moteur.dessiner(); return { st, n: T[8], x: +T[9].toFixed(2), z: +T[10].toFixed(1), servis: T[2], oups: T[1], sauves: T[11], score: T[0] }; } },
  };
}
