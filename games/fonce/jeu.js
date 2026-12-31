// « Fonce » : une course sans fin, vue de dos.
// Parcours, règles, mouvements et image viennent de rust/ (source : outils/scene-test/fonce). Ici : fiches, touches, sons.
import { audio, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { creerMusique } from './musique.js';
import { texte } from './defis.js';
import { I } from './icones.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';

const { min, max } = Math, nb = n => String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g, ' '), densite = tactile => tactile ? 1.6 : 2;
const LIEUX = ['marche', 'port', 'vignes', 'neige', 'fete'], ANIMAUX = ['autruche', 'lama', 'pingouin', 'herisson', 'kangourou'];
const LIEU = { marche: 'Le marché', port: 'Le port', vignes: 'Les vignes', neige: 'Le village sous la neige', fete: 'La fête de nuit' }, POUV = { vol: '#ff8fb0', melon: '#6fd05a', aimant: '#ff6f7a', ressort: '#a8b4ff', bulle: '#8fe0ff' };
export const preparer = async (root, tactile) => { const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: densite(tactile) }); return (r, o) => start(r, o, s); };

function start(root, { best = 0, garder, tactile, done }, { moteur, toile }) {
  const opt = new URLSearchParams(location.search), ui = E('jeu'); ui.dataset.st = 'load'; root.append(ui);
  // mètres, fruits, ce qui reste du vol, de la pastèque, de l'aimant, du ressort, de la bulle, secondes depuis la chute, lieu, vitesse, record battu, airs joués, animal
  let st = 'load', T, record = best, over = false, depart = 0, panneau = null, liste = '', auto = false; const vis = {}, notes = [], mus = creerMusique();
  const voulu = LIEUX.indexOf(opt.get('lieu')); moteur.installer(record, opt.get('lieu') ? max(0, voulu) : +(lire('fonce:lieu') || 0) % 5, ANIMAUX.indexOf(opt.get('coureur')), lire('fonce:defis') || ''); T = moteur.tableau(); depart = T[8];

  /* ── Interface ── */
  const tab = E('f-tab', `<div class="f-lg"><div class="capsule f-dist">${I.loin}<b>0</b><small>m</small></div><div class="capsule f-fr">${I.fruits}<b>0</b></div></div><div class="f-pouv"></div>`), pop = E('f-pop'), bD = tab.querySelector('.f-dist'), tD = bD.querySelector('b'), bF = tab.querySelector('.f-fr'), tF = bF.querySelector('b'), pv = tab.querySelector('.f-pouv'), ics = {}; ui.append(tab, pop);
  const etat = s => { st = s; ui.dataset.st = s; }, fermer = () => { panneau?.remove(); panneau = null; }, fiche = h => { fermer(); panneau = E('panneau', `<div class="carte">${h}</div>`); ui.append(panneau); }, ici = () => LIEU[LIEUX[T[8]]], sonner = () => mus.vivre(st, { vol: T[2] }, T[7] > 0);
  const mot = (t, c = '') => { const m = E('f-mot ' + c, t); pop.append(m); m.onanimationend = () => m.remove(); for (const v of [...pop.children]) if (v !== m) { v.onanimationend = null; v.classList.add('part'); setTimeout(() => v.remove(), 160); } };
  const noter = () => { if (ui.querySelector('.f-note') || !notes.length) return; const [i, t] = notes.shift(), n = E('f-note', `${I[i]}<span>${t}</span>`); ui.append(n); n.onanimationend = () => { n.remove(); noter(); }; };
  const listeDefis = () => { const reste = moteur.reste(); return `<ul class="f-defis">${JSON.parse(moteur.defis()).l.map(d => `<li class="${d.ok ? 'ok' : ''}" style="--p:${d.v / d.n}">${I[d.k]}<span>${texte(d)}</span><b>${d.ok ? '✓' : d.n > 1 && d.v ? `${nb(d.v)}/${nb(d.n)}` : ''}</b></li>`).join('')}</ul>${reste ? `<div class="f-chap">${I.chapeau}<span>${reste > 1 ? `Encore ${reste} défis` : 'Encore un défi'} pour un chapeau</span></div>` : ''}`; };
  const accueil = () => { etat('intro'); fiche(`<h2>Fonce</h2><div class="f-gestes"><div>${I.gauche}<span>${tactile ? 'Glisse' : 'Change'}</span></div><div>${I.haut}<span>Saute</span></div><div>${I.bas}<span>Baisse-toi</span></div></div>${record ? `<p class="record">Record : ${nb(record)} mètres</p>` : ''}${listeDefis()}<div class="go">${bouton('Space', 'Jouer', 'Espace', 1)}${bouton('Escape', 'La Récré', 'Échap')}</div>`); };
  const pause = () => { if (st !== 'play' || T[7]) return; etat('pause'); moteur.pause(true); sonner(); fiche(`<h2>Pause</h2><p>${ici()}, ${nb(T[0])} mètres</p>${listeDefis()}<div class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${bouton('KeyR', 'Recommencer', 'R')}${bouton('Escape', 'La Récré', 'Échap')}</div>`); };
  const reprendre = () => { if (st !== 'pause') return; fermer(); etat('play'); moteur.pause(false); vue.reprendre(); };
  let af = '', ap = '';
  function tableau() {
    const d = nb(T[0]), n = String(T[1]); if (d !== af) tD.textContent = af = d; if (n !== ap) tF.textContent = ap = n; if (!T[10]) bD.classList.remove('or');
    Object.keys(POUV).forEach((k, i) => { const v = T[2 + i]; if (v > 0) { const e = ics[k] ||= (i => (i.style.setProperty('--c', POUV[k]), pv.append(i), i))(E('', I[k], 'i')); e.style.setProperty('--p', v.toFixed(3)); e.classList.toggle('fin', k !== 'bulle' && v < .22); } else if (ics[k]) { ics[k].remove(); delete ics[k]; } });
  }

  /* ── Ce que le moteur raconte ── */
  const garde = () => ecrire('fonce:defis', moteur.defis());
  const FAITS = {
    air(l) { mus.air(LIEUX[l]); }, depart(l, prochain) { depart = l; ecrire('fonce:lieu', String(prochain)); mot(LIEU[LIEUX[l]], 'lieu'); mus.depart(); }, lieu(l) { mus.air(LIEUX[l]); mus.lieu(); mot(LIEU[LIEUX[l]], 'lieu'); },
    voie: mus.voie, bord: mus.bord, saut: mus.saut, glisse: mus.glisse, pose: mus.pose, pas: mus.pas, toit: mus.toit, rebond: mus.rebond, frole: mus.frole, dessous: mus.dessous, ecrase: mus.ecrase, cote: mus.cote, eclate: mus.eclate, objet: mus.objet, finvol: mus.finvol,
    fruit(l, k, n, ph) { mus.fruit(LIEUX[l], k, n, ph); bF.classList.remove('hop'); void bF.offsetWidth; bF.classList.add('hop'); }, phrase(l) { mus.phrase(LIEUX[l]); mot('Bien joué !'); }, record() { mot('Record !', 'lieu'); mus.record(); bD.classList.add('or'); },
    defi(k, q, n) { mus.defi(); garde(); notes.push([k, texte({ k, n, q })]); noter(); }, chapeau() { notes.push(['chapeau', 'Un nouveau chapeau !']); noter(); },
    chute(dur, m) { ui.classList.add('tombe'); mus.chute(dur); liste = listeDefis(); if (m > record) { record = m; garder(m); } },
    fin(m, fruits, airs, rec) {
      garde(); etat('end'); const k = min(4, m / 300 | 0);
      fiche(`<h2 class="phrase">${rec ? 'Record !' : ['Aïe, aïe, aïe', 'Belle course', 'Quelle course', 'Incroyable', 'Impossible à rattraper'][k]}</h2><div class="f-bilan"><div class="capsule">${I.loin}<b>${nb(m)}</b><small>m</small></div><div class="capsule">${I.fruits}<b>${fruits}</b></div>${airs ? `<div class="capsule">${I.air}<b>${airs}</b></div>` : ''}${rec ? '' : `<p class="record">Record : ${nb(record)} mètres</p>`}</div>${liste}<div class="go">${bouton('Space', 'Rejouer', 'Espace', 1)}${bouton('Escape', 'La Récré', 'Échap')}</div>`);
    },
  };
  const ecouter = () => { T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x); tableau(); };
  function begin(d, graine) { // lieu et graine : pour les essais
    fermer(); notes.length = 0; ui.classList.remove('tombe'); ui.querySelector('.f-note')?.remove(); pop.textContent = ''; etat('play'); if (d === undefined) moteur.commencer(); else moteur.partir(d, graine ?? 1 + Math.random() * 1e6 | 0); ecouter();
  }
  function image(dt) { if (auto !== !!vis.auto) moteur.robot(auto = !!vis.auto); moteur.avancer(dt, 0); ecouter(); sonner(); }
  const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', densite: densite(tactile), tactile });

  /* ── Commandes ── */
  const MAP = { ArrowLeft: 0, KeyA: 0, ArrowRight: 1, KeyD: 1, ArrowUp: 2, KeyW: 2, Space: 2, ArrowDown: 3, KeyS: 3 }, quitter = () => { if (over) return; over = true; if (T[0] > record && st !== 'intro') { record = Math.floor(T[0]); garder(record); } done({ score: record }); };
  const kd = e => {
    const c = e.code; if (c in MAP) e.preventDefault(); if (e.repeat || st === 'load') return;
    if (st === 'play') { if (T[7]) { if (T[7] > .45 && (c === 'Space' || c === 'KeyR' || c === 'Enter')) begin(); return; } if (c in MAP) moteur.ordre(MAP[c]); else if (c === 'KeyP' || c === 'Escape') pause(); return; }
    if (c === 'Space' || c === 'Enter') { e.preventDefault(); audio.unlock(); if (st === 'intro' || st === 'end') begin(); else reprendre(); } else if (c === 'KeyR' && st !== 'intro') begin(); else if (c === 'KeyP' && st === 'pause') reprendre(); else if (c === 'Escape') quitter();
  }; addEventListener('keydown', kd); accueil(); vue.partir();
  return {
    bilan: () => ({ score: Math.floor(T[0]), choix: LIEU[LIEUX[depart]] }), etat: () => st, pause, reprendre, sonNeuf: sonner,
    destroy() { mus.arreter(); vue.detruire(); removeEventListener('keydown', kd); ui.remove(); },
    dbg: {
      vis, begin, moteur, toile, image, step: image, stop: vue.arreter, rendre: () => moteur.dessiner(), get st() { return st; }, get T() { return T; }, get J() { return { S: T[0], n: T[1], vol: T[2], melon: T[3], aimant: T[4], ressort: T[5], bulle: T[6] }; }, get G() { return { tombe: T[7], lieu: LIEUX[T[8]], rec: !!T[10], airs: T[11] }; }, get cr() { return { nom: ANIMAUX[T[12]] }; },
      go() { moteur.libre(); vue.partir(); }, choisir(nom) { moteur.imposer(max(0, ANIMAUX.indexOf(nom))); },
      // joue tout seul ; robot = false laisse le coureur tout droit
      sim(s, robot = true) { vue.arreter(); const cx = audio.ctx, a = vis.auto; audio.ctx = null; vis.auto = robot; for (let i = 0; i < s * 60 && st !== 'end'; i++) image(1 / 60); vis.auto = a; audio.ctx = cx; moteur.dessiner(); return { st, m: +T[0].toFixed(1), fruits: T[1], lieu: LIEUX[T[8]], v: +T[9].toFixed(1), airs: T[11], fin: T[7] > 0 }; },
      // un coureur de près : angle, distance, hauteur, visée
      pres(nom, a, r, h, y) { vue.arreter(); moteur.imposer(max(0, ANIMAUX.indexOf(nom))); moteur.pres(a, r, h, y); for (let i = 0; i < 50; i++) image(1 / 60); moteur.dessiner(); },
      // va directement à une distance, dans un lieu donné
      a(m, d = depart, graine = 7) { begin(d, graine); moteur.aller(m, d, graine); ecouter(); },
    },
  };
}
