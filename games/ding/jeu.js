// « Ding » : un flipper dont le plateau est une fête foraine. On allume les quatre attractions, puis la grande roue offre trois billes.
// Règles, physique, mouvements et image viennent de rust/ (source : outils/scene-test/ding). Ici : fiches, touches, sons.
import { audio } from './son.js';
import { E, bouton } from './cadre.js';
import { musique, bruit } from './musique.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';

const BILLES = 3, DENSITE = 1.5, nf = v => Math.round(v).toLocaleString('fr-FR');
const DESSIN = {
  manege: ['#ff86c8', '<path d="M11.300 1.500v3C9.500 7 5.500 8.600 2 9.500c0 1.700 1 2.900 2.500 2.900S7 11.600 7 11.600s.9 1.300 2.500 1.300 2.500-1.300 2.500-1.300.9 1.300 2.500 1.300 2.500-1.300 2.500-1.300 1 .8 2.500.8 2.500-1.200 2.500-2.900c-3.500-.9-7.200-2.300-9.200-4.700l3.600-1.500z"/><path d="M11.200 13.500h1.600v4.700h-1.600zM5 13.800h1.400v4.400H5zM17.600 13.800H19v4.400h-1.400zM2.500 18.600h19c-.6 1.900-2 2.900-4 2.900h-11c-2 0-3.400-1-4-2.900z"/>'],
  canards: ['#ffd257', '<path d="M14.500 4a4 4 0 0 0-4 4c0 1 .4 1.900 1 2.700C8 11 5.500 9.800 3 9c0 6 3 10.500 9 10.500 5 0 8-2.700 8-6 0-1.800-1-3-2-4 .3-.4.5-1 .5-1.500l3-.7-3-1.500A4 4 0 0 0 14.500 4z"/>'],
  boites: ['#4db4ff', '<path d="M8.500 3h7v8h-7zM4 12.500h7v8H4zM13 12.500h7v8h-7z"/>'],
  rampe: ['#3fe0bd', '<path fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" d="M2.500 19.500c6 0 13-3 13-10a4.500 4.500 0 1 0-9 0c0 7 9 10 15 10"/>'],
  roue: ['#ff9540', '<path fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" d="M12 3.500a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 3.500v14M5 10.500h14M12 10.500 7.500 21.500M12 10.500l4.500 11"/><circle cx="12" cy="3.500" r="2"/><circle cx="12" cy="17.500" r="2"/><circle cx="5" cy="10.500" r="2"/><circle cx="19" cy="10.500" r="2"/>'],
};

const CLES = Object.keys(DESSIN); // les quatre attractions, puis la grande roue : l'ordre du tableau du moteur
// les mots qui passent au milieu de l'écran
const MOTS = { roue: ['La grande roue !', '#ff9148'], fete: ['Trois billes !', '#ff8fb2'], ding: ['Ding !', '#efb545'], sauve: ['Encore !', '#2fae98'] }, MULT = [, , '#2fae98', '#4fb0ea', '#9b7cf0', '#ff8fb2'];
export const preparer = async (root, tactile) => { const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: DENSITE }); return (r, o) => start(r, o, s); };

function start(root, { best = 0, garder, tactile, done }, { moteur, toile }) {
  const ui = E('jeu ding', `<div class="dg-tete"><div class="dg-score"><b>0</b><span></span></div><div class="dg-but">${Object.entries(DESSIN).map(([k, [c, d]]) => `<i data-k="${k}" class="${k === 'roue' ? 'but' : ''}" style="--c:${c}"><svg viewBox="0 0 24 24" style="color:currentColor">${d}</svg></i>`).join('')}</div><div class="dg-billes"></div></div><div class="dg-pts"></div><div class="dg-pop"></div><div class="dg-aide">${tactile ? 'Appuie, puis relâche !' : '<kbd>Espace</kbd>Appuie, puis relâche !'}</div><div class="panneau"></div>`);
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), popEl = $('.dg-pop'), ptsEl = $('.dg-pts'), scoreEl = $('.dg-score b'), recEl = $('.dg-score span'), billesEl = $('.dg-billes'), aideEl = $('.dg-aide'), butEl = CLES.map(k => $(`.dg-but [data-k=${k}]`));
  // T : score, score affiché, billes restantes, progrès des quatre attractions et de la roue, roue prête, fête, conseil, une bille attend…
  let st = 'load', over = false, record = best, T = moteur.tableau(), dit = '', muet = false; const vis = {}, mus = musique(), setSt = s => { st = s; ui.dataset.st = s; }, joue = () => st === 'play';
  function dessine() {
    const t = nf(T[1]); if (scoreEl.textContent !== t) scoreEl.textContent = t; aideEl.classList.toggle('on', joue() && !!T[10]);
    const d = `${record} ${T.slice(2, 10)}`; if (d === dit) return; dit = d; recEl.textContent = record ? 'Record ' + nf(record) : ''; billesEl.innerHTML = Array.from({ length: BILLES }, (_, i) => `<i${i < T[2] ? '' : ' class="non"'}></i>`).join('');
    butEl.forEach((e, i) => { e.style.setProperty('--k', T[3 + i]); e.classList.toggle('ok', T[3 + i] >= 1); }); butEl[4].classList.toggle('pret', !!T[8]);
  }

  /* ── Fiches ── */
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Ding</h2><p>Allume les quatre attractions, puis vise la grande roue !</p><dl class="cmd">${tactile ? '<dt>Côté gauche, côté droit</dt><dd>les batteurs</dd><dt>Appuie, puis relâche</dt><dd>lancer la bille</dd>' : '<dt><kbd>←</kbd><kbd>→</kbd></dt><dd>les batteurs</dd><dt><kbd>Espace</kbd></dt><dd>lancer la bille</dd>'}</dl>${record ? `<p class="record">Ton record : ${nf(record)}</p>` : ''}${boutons('Jouer')}`)); }
  function begin() { audio.unlock(); masque = 0; tenues.clear(); moteur.record(record); moteur.commencer(); moteur.faits(); T = moteur.tableau(); ptsEl.replaceChildren(); popEl.replaceChildren(); setSt('play'); dessine(); panel.replaceChildren(); mus.regle(0, false); mus.neuve(); mus.start(); }
  function pause() { if (st !== 'play') return; moteur.pause(true); setSt('pause'); mus.stop(); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; moteur.pause(false); setSt('play'); panel.replaceChildren(); mus.start(); vue.reprendre(); }
  const pop = (t, c) => { const e = E('p', t); if (c) e.style.color = c; popEl.replaceChildren(e); setTimeout(() => e.remove(), 1500); };

  /* ── Ce que le moteur raconte ── */
  const FAITS = {
    son(nom, ...n) { if (!muet) bruit[nom](...n); }, musique: fete => mus.regle(0, !!fete), mot(nom, n) { if (nom === 'mult') pop('×' + n, MULT[n]); else pop(...MOTS[nom]); },
    points(c, n, x, y, gros) { // le nombre s'envole de l'endroit touché
      if (muet || ptsEl.childElementCount > 12) return; const e = document.createElement('b'); e.textContent = nf(n); if (gros) e.className = 'gros'; if (c) e.style.color = c; e.style.transform = `translate(${(x + 1) / 2 * ui.clientWidth}px,${(1 - y) / 2 * ui.clientHeight}px)`; ptsEl.append(e); setTimeout(() => e.remove(), gros ? 1300 : 800); },
    tape(k) { const e = butEl[k]; e.classList.add('tape'); setTimeout(() => e.classList.remove('tape'), 130); },
    fin(score, rec) { record = Math.max(record, score); garder(Math.round(record)); masque = 0; mus.stop(); setSt('end'); panel.replaceChildren(E('carte', `<h2>${nf(score)}</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${nf(record)}`}</p>${boutons('Rejouer', QUITTER)}`)); fini = score; if (!muet) bruit[rec ? 'record' : 'fin'](); },
  };
  // les touches tenues : 1 batteur gauche, 2 batteur droit, 4 ressort. Un appui plus court qu'une image compte quand même
  let masque = 0, appuis = 0, fini = 0; const MAP = { ArrowLeft: 1, KeyA: 1, KeyQ: 1, ShiftLeft: 1, ArrowRight: 2, KeyD: 2, ShiftRight: 2 }, tenues = new Map(), tenir = () => { masque = 0; for (const b of tenues.values()) masque |= b; }, appuyer = (code, b) => { tenues.set(code, b); appuis |= b; tenir(); };
  function lire() { T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x); }
  function image(dt) { moteur.avancer(dt, masque | appuis); appuis = 0; lire(); dessine(); }
  const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', densite: DENSITE, tactile });

  const quitter = () => { if (over) return; over = true; done({ score: record }); };
  const kd = e => {
    if (MAP[e.code]) { e.preventDefault(); if (!e.repeat) appuyer(e.code, MAP[e.code]); return; } if (['ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; }
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowDown' && joue()) { e.preventDefault(); if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } else if (joue()) appuyer(e.code, 4); }
    else if (e.code === 'KeyR' && st === 'pause') begin(); else if (e.code === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (e.code === 'Escape') { if (joue()) pause(); else if (st !== 'load') quitter(); }
  }, ku = e => { if (tenues.delete(e.code)) tenir(); }, flou = () => { tenues.clear(); masque = appuis = 0; if (joue()) moteur.lacher(); };
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', flou); dessine(); intro(); vue.partir();
  return {
    bilan: () => ({ score: Math.round(st === 'end' ? fini : T[0]) }), etat: () => st, pause, reprendre, sonNeuf() { if (joue()) mus.start(); },
    destroy() { mus.fin(); vue.detruire(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', flou); ui.remove(); },
    dbg: {
      vis, begin, moteur, toile, image, get T() { return T; }, attend: () => joue() && !!T[11], heure: n => moteur.heure(n), stop: vue.arreter, go: vue.partir, robot: (adresse = 1) => moteur.robot(adresse), rendre: () => moteur.dessiner(),
      // la partie avance sans attendre ; adresse : de 0 (personne ne joue) à 1
      sim(s, adresse = 1) { vue.arreter(); muet = true; moteur.robot(adresse); for (let i = 0; i < s * 60 && joue(); i++) image(1 / 60); moteur.robot(-1); muet = false; moteur.dessiner(); return { st, score: Math.round(st === 'end' ? fini : T[0]), restent: T[2], fete: !!T[9], mult: T[13], niveau: T[14], billes: T[15], coincee: T[16], sortie: T[17] }; },
    },
  };
}
