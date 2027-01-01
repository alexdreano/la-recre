// « Hop » : une gerboise court, saute et rebondit à travers cinq mondes.
// Règles, mouvements et image viennent de rust/ (source : outils/scene-test/hop), un fichier par monde. Ici : fiches, touches, sons, étoiles gardées.
import { audio, midi, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { creerMusique } from './musique.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';

const { min, max } = Math, borne = (v, a, b) => max(a, min(b, v)), GRANDE = 10, COEURS = 3, DENSITE = 2; // une grande étoile vaut dix petites
const MONDES = [{ id: 'clairiere', nom: 'La clairière', teinte: '#8fe08a' }, { id: 'vent', nom: 'Le grand vent', teinte: '#ffb08a' }, { id: 'glace', nom: 'Le lac gelé', teinte: '#8fe6f2' }, { id: 'grotte', nom: 'La grotte', teinte: '#b79bff' }, { id: 'fete', nom: 'La fête', teinte: '#ff8fb1' }];
const ETOILE = '<svg viewBox="0 0 24 24"><path d="M12 2.500l2.800 6 6.500.800-4.800 4.500 1.300 6.500L12 17l-5.800 3.300 1.300-6.500L2.700 9.300l6.500-.800z"/></svg>', COEUR = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.500 2.500 12 2.500 8.300A5 5 0 0 1 12 6a5 5 0 0 1 9.500 2.300C21.500 12 19 15.500 12 21z"/></svg>', CADENAS = '<svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3M5.500 11h13v9h-13z"/></svg>';
const s1 = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`, Q = new URLSearchParams(location.search), RUST = new URL('rust/', import.meta.url);
/* ── Progression gardée ── */
let P = { f: 0, e: [], g: [] }; try { P = { ...P, ...JSON.parse(lire('hop:mondes') || '{}') }; } catch { } MONDES.forEach((m, i) => { P.e[i] ||= 0; P.g[i] = Array.isArray(P.g[i]) ? P.g[i] : [0, 0, 0]; });
const DEPART = Q.has('monde') ? borne(+Q.get('monde') - 1 || 0, 0, 4) : min(P.f, 4);
export const preparer = async (root, tactile) => { const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: RUST, tactile, densite: DENSITE, lieu: MONDES[DEPART].id }); return (r, o) => start(r, o, s); };

function start(root, { best = 0, garder, tactile, done }, { moteur, toile, changerScene }) {
  const ui = E('jeu hop', `<div class="h-tab"><span class="h-et">${ETOILE}<b>0</b></span><span class="h-gr"></span><span class="h-co"></span></div><div class="h-pop"></div><div class="iris h-iris"></div><div class="panneau"></div>`);
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), popEl = $('.h-pop'), iris = $('.h-iris'), nEl = $('.h-et b'), etEl = $('.h-et'), grEl = $('.h-gr'), coEl = $('.h-co');
  // T : étoiles prises, étoiles en tout, cœurs, grandes étoiles prises (une par bit), chutes, x, y, temps, écran, la fête, tombée
  let st = 'load', over = false, choix = DEPART, T = moteur.tableau(), record = best, dit = '', change = null; const held = new Set(), vis = {}, mus = creerMusique(), setSt = s => { st = s; ui.dataset.st = s; };
  const total = () => P.e.reduce((a, b) => a + b, 0) + GRANDE * P.g.flat().filter(Boolean).length, sauver = () => { ecrire('hop:mondes', JSON.stringify(P)); record = max(record, total()); garder(record); }, ouvert = i => i <= P.f || Q.has('test'), attendre = ms => new Promise(r => setTimeout(r, ms));

  function installer() { const m = MONDES[choix]; mus.air(m.id); moteur.deja(P.g[choix].reduce((a, v, k) => a | (v ? 1 << k : 0), 0)); T = moteur.tableau(); for (const e of [ui, document.documentElement]) e.style.setProperty('--vif', m.teinte); dessineTab(); }
  // un monde remplace l'autre derrière l'iris fermé
  function charger(i) {
    if (change) return change; if (i === choix) return Promise.resolve(); const avant = choix; choix = i; iris.className = 'iris h-iris ferme';
    return change = (async () => { try { await attendre(400); vue.arreter(); moteur.quitter(); await changerScene(MONDES[i].id); moteur.monter(i); } catch (e) { console.warn('Monde indisponible.', e); location.reload(); throw e; } finally { change = null; } installer(); vue.partir(); iris.className = 'iris h-iris ouvre'; })();
  }
  const bits = (b, vu) => [0, 1, 2].map(k => `<i class="${b >> k & 1 ? 'on' : vu?.[k] ? 'vu' : ''}">${ETOILE}</i>`).join(''), gardees = () => bits(P.g[choix].reduce((a, v, k) => a | (v ? 1 << k : 0), 0));
  function dessineTab() { const d = `${choix} ${T[0]} ${T[2]} ${T[3]} ${P.g[choix]}`; if (d === dit) return; dit = d; nEl.textContent = T[0]; grEl.innerHTML = bits(T[3], P.g[choix]); coEl.innerHTML = Array.from({ length: COEURS }, (_, i) => `<i class="${i < T[2] ? '' : 'non'}">${COEUR}</i>`).join(''); }

  /* ── Fiches ── */
  const boutons = (a, ...l) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${l.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R'), CARTE = bouton('KeyC', 'Mondes', 'C');
  const mondes = () => `<div class="h-mondes">${MONDES.map((m, i) => `<button type="button" ${ouvert(i) ? `data-touche="Digit${i + 1}"` : 'disabled'} class="${i === choix ? 'on' : ''}" style="--c:${m.teinte}" aria-label="${m.nom}">${ouvert(i) ? i + 1 : CADENAS}</button>`).join('')}</div>`;
  function intro() { setSt('intro'); const c = E('carte', `<h2>Hop</h2>${mondes()}<p class="h-nom">${MONDES[choix].nom}</p><p class="h-bilan">${ETOILE}<span>${P.e[choix]} / ${T[1]}</span><span class="h-gr">${gardees()}</span></p><dl class="cmd">${tactile ? '<dt>Pouce gauche</dt><dd>courir</dd><dt>Pouce droit</dt><dd>sauter (appui long : plus haut)</dd>' : '<dt><kbd>←</kbd><kbd>→</kbd></dt><dd>courir</dd><dt><kbd>Espace</kbd></dt><dd>sauter (appui long : plus haut)</dd>'}</dl>${record ? `<p class="record">Ton record : ${s1(record, 'étoile')}</p>` : ''}${boutons('Jouer')}`); if (panel.firstChild) c.style.animation = 'none'; panel.replaceChildren(c); }
  function begin() { audio.unlock(); held.clear(); moteur.commencer(); T = moteur.tableau(); if (!/ouvre/.test(iris.className)) iris.className = 'iris h-iris'; dessineTab(); setSt('play'); panel.replaceChildren(); pop(MONDES[choix].nom, 'gros'); vue.reprendre(); }
  function pause() { if (st !== 'play') return; setSt('pause'); held.clear(); moteur.pause(true); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, CARTE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); moteur.pause(false); panel.replaceChildren(); vue.reprendre(); }
  function mondesCarte() { moteur.accueil(); T = moteur.tableau(); iris.className = 'iris h-iris'; dessineTab(); intro(); vue.reprendre(); }
  async function choisir(i) { if (change || i < 0 || i > 4 || i === choix || !ouvert(i)) return; audio.unlock(); son.clic(); const c = charger(i); panel.querySelectorAll('.h-mondes button').forEach((b, k) => b.classList.toggle('on', k === i)); await c; if (!over) intro(); }
  async function suivant() { if (change) return; audio.unlock(); if (choix < 4) { panel.replaceChildren(); await charger(choix + 1); if (over) return; } begin(); }
  function fin() {
    const n = T[0], av = record, dernier = choix === 4; P.e[choix] = max(P.e[choix], n); P.f = max(P.f, min(4, choix + 1)); sauver(); setSt('end'); const tout = n === T[1] && P.g[choix].every(Boolean);
    panel.replaceChildren(E('carte', `<h2 class="phrase">${dernier ? 'Tous les mondes sont en fête !' : tout ? 'Tout trouvé, bravo !' : 'Monde réussi !'}</h2><p class="h-bilan">${ETOILE}<span>${n} / ${T[1]}</span><span class="h-gr">${gardees()}</span></p><p class="record">${record > av ? `Nouveau record : ${s1(record, 'étoile')} !` : `Ton record : ${s1(record, 'étoile')}`}</p>${dernier ? boutons('Rejouer', CARTE, QUITTER) : boutons('Monde suivant', bouton('KeyR', 'Rejouer', 'R'), QUITTER)}`));
  }
  const pop = (t, c = '') => { const e = E('p ' + c, t); popEl.replaceChildren(e); setTimeout(() => e.remove(), 1500); };

  /* ── Bruitages ── */
  const GAM = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81], TON = { clairiere: 2, vent: 7, glace: 7, grotte: 0, fete: 5 };
  const son = {
// tout en rondeur : des sinus, des attaques douces, dans la tonalité du morceau
    note(n, v, at = 0, dur = .55) { const f = midi(n + (TON[MONDES[choix].id] || 0)); audio.tone({ f, type: 'sine', dur, vol: v, at, attack: .008, verb: true }); audio.tone({ f: f * 2, type: 'sine', dur: dur * .4, vol: v * .16, at, attack: .006 }); },
    saut() { audio.tone({ f: 260, to: 470, type: 'sine', dur: .17, vol: .17, attack: .012 }); audio.noise({ dur: .1, vol: .035, type: 'lowpass', f: 900, attack: .02 }); }, pose(v) { audio.noise({ dur: .07, vol: min(.16, v * .009), type: 'lowpass', f: 480 }); },
    boing(f) { audio.tone({ f: 150, to: f ? 560 : 430, type: 'sine', dur: .36, vol: .3, attack: .01 }); audio.tone({ f: 226, to: f ? 840 : 640, type: 'sine', dur: .26, vol: .07, at: .03, attack: .015 }); }, pouic() { audio.tone({ f: 420, to: 190, type: 'sine', dur: .12, vol: .2, attack: .006 }); audio.tone({ f: 280, to: 620, type: 'sine', dur: .2, vol: .16, at: .08, attack: .015 }); audio.noise({ dur: .07, vol: .09, type: 'lowpass', f: 800 }); },
    etoile(n) { this.note(GAM[min(9, n)], .12, 0, .5); }, grande() { [60, 64, 67, 72, 76, 79].forEach((n, i) => this.note(n, .13, i * .09, 1)); },
    aie() { audio.tone({ f: 330, to: 130, type: 'sine', dur: .26, vol: .22, attack: .008 }); audio.noise({ dur: .12, vol: .14, type: 'lowpass', f: 600 }); }, reprise() { [60, 64, 67, 72].forEach((n, i) => this.note(n, .15, i * .1, .9)); }, lampe() { [55, 60, 64, 67, 72].forEach((n, i) => this.note(n, .12, i * .12, 1.2)); }, tombe() { audio.tone({ f: 400, to: 100, type: 'sine', dur: .45, vol: .17, attack: .02 }); audio.noise({ dur: .4, vol: .17, type: 'lowpass', f: 900, to: 200, at: .12 }); }, secret() { [60, 62, 67, 69, 74, 76].forEach((n, i) => this.note(n, .11, i * .1, 1.1)); }, clic() { this.note(67, .08, 0, .2); },
    ding() { for (let k = 0; k < 3; k++) for (const [m, v] of [[1, .2], [2, .07], [3, .025]]) audio.tone({ f: midi(60 + (TON[MONDES[choix].id] || 0)) * m, type: 'sine', dur: 2.2 / m, vol: v * (1 - k * .2), at: k * .65, attack: .01, verb: true }); [60, 64, 67, 72, 76, 72, 76, 79].forEach((n, i) => this.note(n, .12, .15 + i * .15, 1.1)); },
  };

  /* ── Ce que le moteur raconte ── */
  const FAITS = {
    saut: () => son.saut(), pose: v => son.pose(v), boing: f => son.boing(f), pouic: () => son.pouic(), aie: () => son.aie(), reprise: () => son.reprise(), lampe: () => son.lampe(), plouf: () => son.tombe(), pas: () => audio.step(), secret() { son.secret(); pop('Passage secret !'); },
    etoile(n) { son.etoile(n); etEl.classList.remove('hop'); void etEl.offsetWidth; etEl.classList.add('hop'); }, grande(k) { son.grande(); P.g[choix][k] = 1; sauver(); pop('Grande étoile !', 'gros'); },
    ferme() { iris.className = 'iris h-iris ferme'; }, ouvre() { iris.className = 'iris h-iris ouvre'; }, fin,
    cloche() { son.ding(); held.clear(); if (choix < 4) fetch(new URL(`${MONDES[choix + 1].id}-${tactile ? 'leger' : 'complet'}.bin`, RUST)).catch(() => { }); }, // le monde suivant arrive pendant la fête
  };
  function image(dt) {
    const h = k => held.has(k), t = st === 'play' ? (h('L') ? 1 : 0) | (h('R') ? 2 : 0) | (h('D') ? 4 : 0) | (h('S') ? 8 : 0) : 0; moteur.avancer(dt, t); T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x); dessineTab(); mus.vivre(st, T[9] || T[10]);
  }
  installer(); const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', densite: DENSITE, tactile });

  /* ── Commandes ── */
  const MAP = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowDown: 'D', KeyS: 'D', ArrowUp: 'S', KeyW: 'S', Space: 'S' }, quitter = () => { if (over) return; over = true; sauver(); done({ score: record }); };
  const kd = e => {
    const c = e.code; if (MAP[c]) e.preventDefault(); if (st === 'play') { if (MAP[c]) { held.add(MAP[c]); return; } if (e.repeat) return; if (c === 'KeyP' || c === 'Escape') pause(); return; } if (e.repeat || change) { if (c === 'Escape' && !e.repeat) quitter(); return; }
    if (c === 'Space' || c === 'Enter') { e.preventDefault(); if (st === 'intro') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } else if (st === 'end') suivant(); }
    else if (c === 'KeyR' && st !== 'intro') begin(); else if (c === 'KeyC' && st !== 'intro') mondesCarte(); else if (c === 'KeyP' && st === 'pause') reprendre(); else if (c === 'Escape') quitter();
    else if (st === 'intro' && /^(Digit|Numpad)[1-5]$/.test(c)) choisir(+c.at(-1) - 1); else if (st === 'intro' && c === 'ArrowRight') choisir(choix + 1); else if (st === 'intro' && c === 'ArrowLeft') choisir(choix - 1);
  }, ku = e => MAP[e.code] && held.delete(MAP[e.code]); addEventListener('keydown', kd); addEventListener('keyup', ku);
  intro(); vue.partir();
  return {
    bilan: () => ({ score: T[0], choix: MONDES[choix].nom }), etat: () => st, pause, reprendre, sonNeuf() { },
    destroy() { over = true; mus.arreter(); vue.detruire(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); ui.remove(); },
    dbg: {
      vis, held, begin, choisir, moteur, toile, image, MONDES, get st() { return st; }, get T() { return T; }, get P() { return P; }, get J() { return { x: T[5], y: T[6], t: T[7], coeurs: T[2] }; }, stop: vue.arreter, go: vue.partir,
      // ouvre un monde (0 à 4) : à attendre
      async charger(i) { await charger(i); intro(); }, va(x, y) { moteur.va(x, y); },
      // joue tout seul, du départ à la cloche, en temps réel ou avec sim()
      robot() { begin(); moteur.robot(); },
      // avance sans attendre ; bot : true pour le robot, ou une fonction (personnage, touches tenues)
      sim(s, bot) { vue.arreter(); if (bot === true) this.robot(); const cx = audio.ctx; audio.ctx = null; for (let i = 0; i < s * 60 && st === 'play'; i++) { if (typeof bot === 'function') bot(this.J, held); image(1 / 60); } audio.ctx = cx; moteur.dessiner(); return { st, t: +T[7].toFixed(1), x: +T[5].toFixed(1), y: +T[6].toFixed(1), coeurs: T[2], etoiles: T[0], chutes: T[4] }; },
    },
  };
}
