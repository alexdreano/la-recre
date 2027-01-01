// « Chut » : un chat vole des biscuits la nuit, sans réveiller la maison.
// Règles, maison, animaux et image viennent de rust/ (source : outils/scene-test/chut). Ici : fiches, touches, sons.
import { audio } from './son.js';
import { E, bouton } from './cadre.js';
import { sons, creerMusique } from './musique.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';

const VIES = 3, DENSITE = 2, borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), CHIEN = ['dort', 'leve', 'chasse', 'cherche', 'retour'];
const TETE = '<svg viewBox="0 0 40 36"><path d="M5 3l9 5a17 17 0 0 1 12 0l9-5 1 15a16 14.500 0 0 1-32 0z" fill="#2b2748" stroke="#c9d4ff" stroke-width="2.200" stroke-linejoin="round"/><path d="M4.500 15q15.500-6 31 0v7q-15.500-5-31 0z" fill="#ff4d7a"/><circle cx="13.500" cy="17.500" r="3.400" fill="#ffd83d"/><circle cx="26.500" cy="17.500" r="3.400" fill="#ffd83d"/><circle cx="14" cy="17.500" r="1.500" fill="#1b1a52"/><circle cx="26" cy="17.500" r="1.500" fill="#1b1a52"/><path d="M18 24h4L20 26.500z" fill="#ff8fa8"/></svg>', BIS = '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#f0ad5c" stroke="#a8622e" stroke-width="2.500"/><g fill="#5a2c22"><circle cx="11" cy="11" r="2.600"/><circle cx="20" cy="10" r="2.200"/><circle cx="22" cy="18" r="2.600"/><circle cx="14" cy="19" r="2.200"/><circle cx="18" cy="25" r="2"/><circle cx="8" cy="18" r="1.700"/></g></svg>';
const LUNE = '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26" fill="#fff0b8"/><circle cx="17" cy="19" r="4" fill="#ffd98a"/><circle cx="42" cy="44" r="4.500" fill="#ffd98a"/><g fill="none" stroke="#1b1a52" stroke-width="3.500" stroke-linecap="round"><g class="d"><path d="M15 30q5 5 10 0M35 30q5 5 10 0M27 41q3 2 6 0"/></g><g class="o"><path d="M15 30q5 5 10 0M34 23q6-4 12 0M26 42h8"/><circle cx="40" cy="31" r="5" fill="#fff"/><circle cx="39" cy="31" r="1.500"/></g><g class="e"><circle cx="20" cy="28" r="6.500" fill="#fff"/><circle cx="40" cy="28" r="6.500" fill="#fff"/><circle cx="20" cy="28" r="1.500"/><circle cx="40" cy="28" r="1.500"/><ellipse cx="30" cy="43" rx="4.500" ry="5.500" fill="#1b1a52"/></g></g></svg>', CROISSANT = '<svg viewBox="0 0 30 30"><path d="M20 3a13 13 0 1 0 7 17A11 11 0 0 1 20 3z" fill="#fff0b8"/></svg>';
const NB = 18, COULEURS = Array.from({ length: NB }, (_, i) => `hsl(${[190, 175, 150, 120, 90, 60, 48, 36, 20, 345][i / NB * 10 | 0]} 95% ${i / NB < .5 ? 64 : 62}%)`);
export const preparer = async (root, tactile) => { const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: DENSITE }); return (r, o) => start(r, o, s); };

function start(root, { best = 0, garder, tactile, done }, { moteur, toile }) {
  const ui = E('jeu chut', `<div class="ch-vu"></div><div class="ch-vies"></div><div class="ch-bis"></div><div class="ch-nuit"></div><div class="ch-bruit"><div class="lune">${LUNE}</div><div class="barres">${COULEURS.map(c => `<i style="--c:${c}"></i>`).join('')}</div></div><div class="ch-pop"></div><div class="ch-iris"></div><div class="panneau"></div>`);
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), popEl = $('.ch-pop'), jauge = $('.ch-bruit'), barres = [...$('.barres').children], irisEl = $('.ch-iris'), vuEl = $('.ch-vu');
  // écran, secondes, nuit, score, vies, biscuits pris, en tout, bruit, humeur de la lune, à quel point on est vu, rideau, son centre, danger, état du chien, alarme
  let st = 'load', over = false, record = best, T = moteur.tableau(), dit = '', t = 0, nj = 0; const held = new Set(), vis = {}, manette = { x: 0, y: 0 }, musique = creerMusique(), setSt = s => { st = s; ui.dataset.st = s; };
  const pop = t => { const e = E('p', t); popEl.replaceChildren(e); setTimeout(() => e.remove(), 1500); };
  function dessine() { const d = T.slice(2, 7).join(); if (d === dit) return; dit = d; $('.ch-vies').innerHTML = Array.from({ length: VIES }, (_, i) => `<i${i < T[4] ? '' : ' class="non"'}>${TETE}</i>`).join(''); $('.ch-bis').innerHTML = Array.from({ length: T[6] }, (_, i) => `<i${i < T[5] ? ' class="on"' : ''}>${BIS}</i>`).join(''); $('.ch-nuit').innerHTML = CROISSANT + T[2]; }

  /* ── Fiches ── */
  const bis = n => `${n} biscuit${n > 1 ? 's' : ''}`, boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Chut</h2><p class="ch-nom">avec Squatteur Black</p><p>Vole tous les biscuits, puis file dans ton panier.<br>Et surtout… pas de bruit !</p><dl class="cmd">${tactile ? '<dt>Joystick</dt><dd>doucement : à pas de loup</dd><dt><kbd>Bondir</kbd></dt><dd>par-dessus ce qui grince</dd>' : '<dt><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></dt><dd>petits pas, petit bruit</dd><dt><kbd>Espace</kbd></dt><dd>bondir par-dessus ce qui grince</dd>'}</dl>${record ? `<p class="record">Ton record : ${bis(record)}</p>` : ''}${boutons('Jouer')}`)); }
  function begin(n = 1, graine) { audio.unlock(); held.clear(); moteur.commencer(n, graine); T = moteur.tableau(); setSt('play'); panel.replaceChildren(); musique.jouer(); }
  function pause() { if (st !== 'play') return; setSt('pause'); held.clear(); musique.taire(); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); panel.replaceChildren(); vue.reprendre(); musique.jouer(); }

  /* ── Ce que le moteur raconte ── */
  const FAITS = {
    son: (nom, ...x) => sons[nom](...x), mot: pop, nuit: n => pop(`Nuit ${n}`), lacher: () => held.clear(),
    fin() { const score = T[3], n = T[2], rec = score > record; record = Math.max(record, score); garder(record); setSt('end'); musique.taire(); panel.replaceChildren(E('carte', `<h2 class="ch-fin">${score}${BIS}</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${bis(record)}`}</p><p>${n === 1 ? 'Première nuit' : `${n}<sup>e</sup> nuit`}</p>${boutons('Rejouer', QUITTER)}`)); rec ? audio.badge() : sons.rate(); },
  };
  function image(dt) {
    t += dt; moteur.mener(manette.x, manette.y); moteur.avancer(dt, (held.has('L') ? 1 : 0) | (held.has('R') ? 2 : 0) | (held.has('U') ? 4 : 0) | (held.has('D') ? 8 : 0)); const avant = T[3]; T = moteur.tableau(); if (T[3] > avant && st === 'play') garder(Math.max(record, T[3]));
    for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x); if (st === 'play') { dessine(); if (dt && ++nj % 2) bruit(); } iris(); musique.danger(T[13]);
  }
  function bruit() { const n = T[15] > 0 ? 1 : T[7]; jauge.dataset.e = T[8]; barres.forEach((b, i) => { const on = (i + .4) / NB < n; b.classList.toggle('on', on); b.style.transform = `scaleY(${on ? (.42 + .5 * Math.abs(Math.sin(t * 9 + i * 1.7)) * (.5 + n * .6)).toFixed(2) : .17})`; }); vuEl.style.opacity = Math.min(1, T[9] * 1.1).toFixed(2); }
  function iris() { const u = T[10]; if (u < 0 || st !== 'play') { irisEl.style.display = 'none'; return; } const W = innerWidth, H = innerHeight, x = (T[11] + 1) / 2 * W, y = (1 - T[12]) / 2 * H, R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) * u * u; irisEl.style.display = 'block'; irisEl.style.background = `radial-gradient(circle at ${x.toFixed(0)}px ${y.toFixed(0)}px,transparent ${R.toFixed(0)}px,#1b1a52 ${(R + 2).toFixed(0)}px)`; }
  const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', densite: DENSITE, tactile });

  /* ── Clavier ── */
  const MAP = { ArrowLeft: 'L', KeyA: 'L', KeyQ: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', KeyZ: 'U', ArrowDown: 'D', KeyS: 'D' }, quitter = () => { if (over) return; over = true; done({ score: Math.max(record, T[3]) }); };
  const kd = e => {
    if (MAP[e.code]) { e.preventDefault(); if (st === 'play') held.add(MAP[e.code]); return; } if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } else if (st === 'play') moteur.bondir(); }
    else if (e.code === 'KeyR' && st === 'pause') begin(); else if (e.code === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (e.code === 'Escape') { if (st === 'play') pause(); else if (st !== 'load') quitter(); }
  }, ku = e => MAP[e.code] && held.delete(MAP[e.code]); addEventListener('keydown', kd); addEventListener('keyup', ku);
  intro(); vue.partir();
  return {
    bilan: () => ({ score: T[3] }), etat: () => st, pause, reprendre, sonNeuf() { musique.taire(); if (st === 'play') musique.jouer(); },
    destroy() { musique.taire(); vue.detruire(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); ui.remove(); },
    dbg: {
      vis, held, manette, begin, moteur, toile, bondir: () => moteur.bondir(), placer: () => moteur.placer(), pilote: (oui = true) => moteur.robot(oui), get T() { return T; }, get st() { return st; }, stop: vue.arreter, go: vue.partir,
      get G() { return { n: T[2], score: T[3], vies: T[4], pris: T[5], biscuits: T[6], t: T[1], bruit: T[7], vu: T[9], danger: T[13], chien: CHIEN[T[14]], alarme: T[15] }; },
      // avance la partie sans attendre et sans bruit ; `bot` : le joueur automatique tient les commandes
      sim(s, bot) { vue.arreter(); const cx = audio.ctx; audio.ctx = null; moteur.robot(!!bot); try { for (let i = 0; i < s * 60 && st === 'play'; i++) image(1 / 60); } finally { moteur.robot(false); audio.ctx = cx; } moteur.dessiner(); return { st, t: +T[1].toFixed(1), nuit: T[2], score: T[3], vies: T[4], bruit: +T[7].toFixed(2), chien: CHIEN[T[14]] }; },
    },
  };
}
