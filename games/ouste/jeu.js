// « Ouste » : le déroulement. Le sentier et ses étapes, les rencontres, les combats à tour de rôle, ce qu'on gagne, l'équipe, la boutique, les cinq pays, la fin et la sauvegarde.
import { creerFinesse } from '../../commun/rendu/finesse.js';
import { E, bouton } from './cadre.js';
import { audio } from './son.js';
import { THREE, PI, rnd, mel, doux, borne } from './formes.js';
import { creerMonde } from './monde.js';
import { creerEffets } from './effets.js';
import { creerAccessoires } from './accessoires.js';
import { creerMusique } from './musique.js';
import { Bete as Pantin, coiffer } from './betes.js';
import { peintre } from '../../commun/rendu/peintre.js';
import { Ronchon, ESPECES } from './ronchons.js';
import { PAS, chemin } from './terrain.js';
import { HEROIQUES, RONCHONNEURS, MANIES } from './gestes.js';
import { GESTES, HEROS, RONCHONS, BESOINS, ETATS, MAX, BIEN, PLACES, juger } from './regles.js';
import { OBJETS } from './equipement.js';
import * as A from './aventure.js';
import * as X from './ecrans.js';
import { I, signe, iconeGeste, famille } from './icones.js';
import { preparerMatieres } from '../../commun/rendu/preparer.js';

const Bete = peintre.rust ? class extends peintre.rust.Bete { constructor(espece, accent, leger) { super(espece, accent, leger); coiffer(this, this.tete, espece, accent); } } : Pantin; // sculpté dans le moteur Rust, pantin de Three.js sinon
const { CHAPITRES, N, etape } = A, tete = X.tete;
const PAYS = { val: () => import('./lieu-val.js'), plage: () => import('./lieu-plage.js'), grotte: () => import('./lieu-grotte.js'), cimes: () => import('./lieu-cimes.js'), nuages: () => import('./lieu-nuages.js') };
const MENACE = { foncer: 'fonce sur', souffler: 'souffle sur', sauter: 'saute sur' }, SORT = { deux: 'deux fois', chipe: 'et veut des étoiles', endort: 'pour l’endormir', mouille: 'pour le tremper', gele: 'pour le geler' };
const PLAINTE = { faim: 'a faim', ennui: 's’ennuie', chaud: 'a trop chaud', fatigue: 'n’arrive pas à dormir', peur: 'a peur du noir' }, CRI = { faim: 'J’ai FAIM !', ennui: 'Pff… je m’ennuie !', chaud: 'J’ai trop CHAUD !', fatigue: 'Je veux DORMIR !', peur: 'J’ai PEUR du noir !' };
const MERCI = ['Hi hi, merci !', 'Ah, ça fait du bien !', 'Tu es rigolo, toi !', 'Je me sens tout léger !', 'Oh ! Merci !'], CHEMINE = { val: ['Il fait gris, sans lui…', 'Regardez, une éclaircie !', 'Ça sent la mousse.'], plage: ['J’ai du sable partout.', 'Écoutez la mer !', 'Oh, un coquillage !'], grotte: ['Ohé ! … ohé !', 'Ça brille, là-haut.', 'Restons ensemble.'], cimes: ['Brrr !', 'Ma truffe est gelée.', 'Quelle vue !'], nuages: ['C’est tout mou !', 'Ne regardez pas en bas.', 'On y est presque !'] };
const DUR = ['Tranquille', 'Normal', 'Corsé'];

export function start(root, { best, garder, tactile, done }) {
  const Q = new URLSearchParams(location.search), leger = tactile, vis = {}, essai = Q.has('test');
  const ui = E('jeu ouste', `<div class="charge">Un instant…</div><div class="voile" aria-hidden="true"></div>
    <div class="file" aria-hidden="true"></div><p class="phrase" aria-live="polite"></p><div class="plaintes"></div><div class="mots"></div><div class="anneau"><i></i><b></b></div>
    <div class="bas"><div class="equipe"></div><div class="coin"><div class="etoiles"></div><div class="info"></div><div class="gestes"></div></div></div>
    <div class="haut"></div><div class="sentier"></div><div class="dialogue" aria-live="polite"></div><div class="ecran"></div><div class="rideau"><b></b><span></span></div><div class="panneau"></div>`); ui.dataset.st = 'load'; root.append(ui);
  const $ = q => ui.querySelector(q), st = () => ui.dataset.st, etat = v => { ui.dataset.st = v; }, phase = v => { ui.dataset.ph = v; }, tac = tactile ? '' : 1;
  let M, fx, acc, musique = null, fini = false, T = 0, dernier = 0, raf = 0, G = [], R = [], anciens = [], anims = [], scene = null, vue = { nom: 'accueil' }, secousse = 0, gel = 0, soleil = 0, soleilBut = 0, px = 0, nuit = 0, nuitBut = 0;
  let combat = null, choix = null, cible = null, geste = null, an = null, spot = 0, P = null, garde = null, durete = 1, bornes = [], coffre = null, etal = null, vendeur = null; const corps = {};
  const son = new Proxy({}, { get: (_, k) => (...a) => musique?.son[k]?.(...a) });

  /* ── Acteurs : un corps, une place, un but ── */
  class Acteur {
    constructor(b, d) { Object.assign(this, { b, d, x: 0, z: 0, x0: 0, z0: 0, ry: PI / 2, saut: 0, vrille: 0, but: null, cmd: {}, cible: null, humeur: null }); M.S.add(b.g); }
    pose(x, z) { this.x = this.x0 = x; this.z = this.z0 = z; this.but = null; }
    tick(dt) {
      let vz = 0, ry = this.d.heros ? PI / 2 - .62 : -PI / 2 + .42; if (this.regard != null) ry = this.regard;
      if (this.cible) ry = Math.atan2(this.cible.x - this.x, this.cible.z - this.z); if (this.but) { const { x, z, v } = this.but, dx = x - this.x, dz = z - this.z, l = Math.hypot(dx, dz), p = Math.min(l, v * dt); if (l > .001) { this.x += dx / l * p; this.z += dz / l * p; ry = Math.atan2(dx, dz); vz = v; } if (l - p < .02) this.but = null; }
      let d = ry - this.ry; d -= Math.round(d / 2 / PI) * 2 * PI; this.ry += d * (1 - Math.exp(-dt * 11)); this.b.g.position.set(this.x, hauteur(this.x, this.z), this.z); this.b.g.rotation.y = this.ry + this.vrille;
      if (this.d.heros) { const boude = combat && this.d.pv <= 0, dort = combat && this.d.e?.dort; this.b.anime(dt, { vz, saut: this.saut, humeur: boude ? 'triste' : dort ? 'sonne' : this.humeur, ...(boude ? {} : this.cmd) }); } else this.b.anime(dt, { humeur: this.calme ? 'joie' : this.d.e?.etonne ? 'etonne' : 'grogne', vite: vz > 0, fleuri: this.calme, ...this.cmd });
    }
  }
  const hauteur = (x, z) => (M.pays.hauteur || M.pays.sol)(x, z), debout = () => M.w < M.h, vivants = () => R.filter(r => r.d.pv > 0), de = d => [...G, ...R].find(a => a.d === d), aller = (a, x, z, v) => { a.but = { x, z, v }; }, gros = () => R[0]?.b.haut > 2;
  // chacun se voit : les rangs suivent la caméra, en biais sur un écran couché, en profondeur sur un écran debout
  const POSTES = () => debout() ? [[-1.5, 1.25], [-2.45, .2], [-2.55, -1.0]] : [[-1.75, 1.0], [-2.75, -.2], [-3.0, -1.65]], POSTE = i => G.length === 1 ? (debout() ? [-1.7, .5] : [-1.95, .3]) : POSTES()[i], HALTE = i => G.length === 1 ? [-1.5, .4] : debout() ? [[-.35, .85], [-1.2, .25], [-1.95, .9]][i] : [[-1.05, .7], [-2.25, .35], [-3.4, .6]][i], EUX = n => ({ 1: [[2.5, -.3]], 2: debout() ? [[2.2, .5], [2, -1.2]] : [[2.9, .7], [1.75, -1.2]], 3: debout() ? [[2.2, .75], [2.4, -.65], [1.9, -2]] : [[3.15, 1.0], [2.35, -.5], [1.4, -1.9]] })[n];

  /* ── Le théâtre offert aux gestes ── */
  let pg = null, vus = [], agi = 0, victimes = [], touches = null;
  const c = {
    get P() { return acc.P; }, get fx() { return fx; }, get cam() { return M.cam; }, son, aller, de, lot: (n, k) => { const L = acc.lot(n, k); for (const o of L) { o.scale.setScalar(1); o.rotation.set(0, 0, 0); } return L; }, sol: (x, z) => hauteur(x, z), heros: () => G.filter(h => h.d.pv > 0), ronchons: vivants,
    amis: () => pg.amis.map(de), cibles(i) { vus[i] ||= pg.viser(i).filter(Boolean); return vus[i].map(de); }, agir(i, note) { agi = Math.max(agi, i + 1); touches(i, note); }, victimes: () => victimes.filter(h => h.d.pv > 0), subir(i, note) { agi = i + 1; return touches(i, note); },
    vue(nom, a, b) { vue = { nom, a, b }; }, secoue(v) { secousse = v; }, nuit(v) { nuitBut = v; }, voile: cl => voile(cl), anime(f) { const a = { f, fin: 0 }; anims.push(a); return a; },
    // celui qui agit, ou qui est visé, vient devant : personne ne le cache ; en rang quand cela touche toute l'équipe
    devant(h) { c.poster(h, spot * PAS - (debout() ? .4 : 1.0), debout() ? 1.4 : 1.25); }, rang(dos) { G.forEach((h, i) => c.poster(h, spot * PAS + (dos ? [-1.2, -2, -2.8] : debout() ? [-1.35, -2.4, -3.45] : [-1.35, -2.5, -3.65])[i] - (G.length < 3 && !dos ? .6 : 0), (dos ? [.9, -.1, -1.1] : [.5, .35, .5])[i])); },
    poster(h, x, z) { h.poste ||= [h.x0, h.z0]; h.x0 = x; h.z0 = z; aller(h, x, z, 6.5); }, rompre() { for (const h of G) if (h.poste) { [h.x0, h.z0] = h.poste; h.poste = null; h.regard = null; c.rentrer(h); } }, rentrer(h) { h.cible = null; aller(h, h.x0, h.z0, 6.5); }, repos(a) { a.cmd = {}; a.cible = null; },
    // place un accessoire dans la patte droite (0), la gauche (1) ou entre les deux (2)
    main(h, i, o, dy = 0, rz = 0) { const [a, b] = h.b.mains, v = i === 2 ? a.clone().add(b).multiplyScalar(.5) : h.b.mains[i].clone(); v.y += h.saut; h.b.g.updateMatrixWorld(); v.applyMatrix4(h.b.g.matrixWorld); o.position.set(v.x, v.y + dy, v.z); o.rotation.set(0, h.ry, rz); },
    // nuage de mauvaise humeur au-dessus d'un héros
    nuage(h, n) { fx.jette(n, h.x, 1.0, h.z + .1, { c: ['#5a5c9a', '#7a7cc0', '#3f4180'], t: .42, v: 1.6, h: 1.2, g: -.3, vie: .9, gro: .8, fr: 3 }); },
    anneau(cib, duree, genre = 'or') { an = { cib, duree, genre, t: 0, note: null, fini: false, e: null }; phase('anneau'); const q = $('.anneau'); q.className = 'anneau ' + genre; q.querySelector('b').textContent = genre === 'rouge' ? 'Esquive !' : 'Appuie !'; return an; },
  };
  const large = () => 1 + Math.max(0, ...(choix || pg?.h ? [(pg?.h || choix.d).effets.large || 0] : combat ? combat.E.map(h => h.effets.large || 0) : [0]));
  function appuyer() { if (!an || an.e != null) return; an.e = an.t - an.duree; an.note = juger(an.e, large()); if (vis.auto != null) return; noter(); }
  function noter() { const n = an.note, q = $('.anneau'); q.classList.add('n' + n); son.anneau(n); if (n) { const [x, y, z] = surTete(an.cib, .55); fx.onde(x, y, z + .3, 2.2, n > 1 ? '#ffe27a' : '#ffffff', 1); mot(an.cib, n > 1 ? 'Parfait !' : 'Bien !', n > 1 ? 'or' : '', innerHeight < 480 ? 165 : 212); } }
  function tickAnneau(dt) {
    if (!an) return; an.t += dt; if (vis.auto != null && an.e == null && an.t >= an.duree) { an.note = Math.random() < vis.auto ? 2 : 0; an.e = 0; noter(); }
    if (!an.fini && ((an.e != null && an.t >= an.duree) || an.t > an.duree + BIEN * .75)) { an.fini = true; if (an.e == null) { an.note = 0; an.e = 9; $('.anneau').classList.add('n0'); son.anneau(0); } }
    const q = $('.anneau'), [x, y] = M.ecran(...surTete(an.cib, .55)), k = Math.max(0, an.duree - (an.e != null && an.e < 5 ? Math.min(an.t, an.duree + an.e) : an.t)) / an.duree; q.style.translate = `${x}px ${y}px`; q.firstElementChild.style.scale = 1 + k * 2.1; q.classList.add('vu');
    if (an.fini) { const a = an; an = null; phase('action'); setTimeout(() => { if (an !== a && !an) q.classList.remove('vu'); }, 130); }
  }
  const surTete = (a, k = 1) => [a.x, hauteur(a.x, a.z) + a.saut + (a.d.heros ? 1.45 : a.b.haut) * k, a.z];

  /* ── Mots, bulles, annonces ── */
  const volants = [];
  function mot(a, t, cl = '', dy = 0) { const e = E('mot-vol ' + cl, t, 'span'); $('.mots').append(e); volants.push({ e, a, t: 0, dy, vie: 1.15 }); }
  function dire(a, t, sec = 2.2) { const e = E('parole', `<span>${t}</span>`); $('.mots').append(e); volants.push({ e, a, t: 0, vie: sec, parole: 1 }); }
  function annonce(t, cl = '') { const e = E('annonce ' + cl, t); $('.mots').append(e); volants.push({ e, t: 0, vie: 1.7, fixe: 1 }); }
  function tickMots(dt) { for (let i = volants.length; i--;) { const v = volants[i]; v.t += dt; if (v.t > v.vie) { v.e.remove(); volants.splice(i, 1); continue; } if (v.t > v.vie - .25) v.e.classList.add('part'); if (v.fixe) continue; if (v.effet) { const [x, y] = M.ecran(...surTete(v.a, 1.08)); v.e.style.transform = `translate(${borne(x, 80, M.w - 80)}px,${borne(y, 172, M.h - 190)}px)`; continue; } const [x, y] = M.ecran(...surTete(v.a, v.parole ? 1.12 : .95)); v.e.style.transform = `translate(${borne(x, v.parole ? 120 : 60, M.w - (v.parole ? 120 : 60))}px,${Math.max(v.parole ? 118 : 70, y - (v.parole ? 0 : 46 * (1 - (1 - Math.min(1, v.t)) ** 3)) + v.dy)}px)`; } }

  /* ── Tableau de bord du combat ── */
  const jauge = (d, cl) => `<span class="jauge ${cl}"><i style="width:${d.pv / d.max * 100}%"></i></span>`, etats = d => { const L = Object.keys(d.e || {}).filter(k => ETATS[k]).map(k => `<i class="${ETATS[k][1] === (d.heros ? 1 : 0) ? 'bon' : 'mal'} ${k}" title="${ETATS[k][0]}">${signe(k)}</i>`); if (d.bulle) L.unshift(`<i class="bon bulle" title="Bulle">${signe('bulle')}${d.bulle > 1 ? `<b>${d.bulle}</b>` : ''}</i>`); return `<span class="etats">${L.join('')}</span>`; };
  function bord() {
    if (!combat) { $('.equipe').innerHTML = $('.file').innerHTML = $('.etoiles').innerHTML = ''; return; }
    $('.equipe').innerHTML = G.map(h => `<div class="ami${combat.tour === h.d ? ' joue' : ''}${h.d.pv ? '' : ' boude'}${h.d.bulle ? ' protege' : ''}${h.d.ult >= 100 ? ' plein' : ''}" style="--u:${h.d.ult}"><span class="rond-ult">${tete(h.d.id)}</span><div><strong>${h.d.nom}${h.d.pv ? '' : ' boude'}</strong>${jauge(h.d, 'rire')}<small>${h.d.pv || ''}</small></div>${etats(h.d)}</div>`).join('');
    $('.file').innerHTML = combat.ordre(M.w < 520 ? 5 : 7).map((d, i) => `<span class="${d.heros ? 'a' : 'r'}${!i && !combat.tour ? ' un' : ''}">${tete(d.id)}</span>`).join(''); if (combat.tour) $('.file').insertAdjacentHTML('afterbegin', `<span class="un ${combat.tour.heros ? 'a' : 'r'}">${tete(combat.tour.id)}</span>`);
    $('.etoiles').innerHTML = Array.from({ length: MAX }, (_, i) => `<i class="${i < combat.etoiles ? 'on' : ''}">${I.etoile}</i>`).join(''); const L = $('.plaintes').children; R.forEach((r, i) => { if (L[i]) L[i].querySelector('.etats').outerHTML = etats(r.d); });
  }
  function plaintes() { $('.plaintes').innerHTML = R.map((r, i) => `<button type="button" class="plainte${r.d.fort ? ' fort' : ''}" data-r="${i}" aria-label="${r.d.nom}, ${PLAINTE[r.d.besoin]}"><span class="besoin">${X.besoin(r.d.besoin)}</span>${jauge(r.d, 'grogne')}<span class="etats"></span></button>`).join(''); }
  const vise1 = () => GESTES[geste].vise === 'un', tousVises = () => ['tous', 'hasard'].includes(GESTES[geste].vise);
  function placer() { const L = $('.plaintes').children; R.forEach((r, i) => { const e = L[i]; if (!e) return; const [x, y] = M.ecran(...surTete(r, 1.04)); e.style.transform = `translate(${x}px,${Math.max(debout() ? 196 : M.h < 480 ? 140 : gros() ? 172 : 150, y)}px)`; e.classList.toggle('vise', !!choix && cible === r && vise1()); e.classList.toggle('tous', !!choix && tousVises()); e.classList.toggle('fin', r.d.pv <= 0); e.classList.toggle('juste', !!choix && (vise1() || tousVises()) && (GESTES[geste].juste || BESOINS[r.d.besoin] === GESTES[geste].genre)); }); }
  function boutons() {
    if (!choix) return; const h = choix.d; $('.gestes').innerHTML = combat.gestes(h).map((g, i) => { const q = GESTES[g], ok = combat.peut(h, g); return `<button type="button" data-g="${g}" class="geste ${q.genre}${geste === g ? ' on' : ''}${q.ultime ? ' ultime' : ''}${q.ultime && ok ? ' plein' : ''}"${ok ? '' : ' disabled'} aria-label="${q.nom}"${q.ultime ? ` style="--u:${h.ult}"` : ''}><span class="ico">${iconeGeste(g)}</span>${q.ultime ? `<small>${ok ? 'Ultime' : Math.floor(h.ult) + ' %'}</small>` : q.cout ? X.etoiles(q.cout) : '<small>Gratuit</small>'}${tac ? `<kbd>${i + 1}</kbd>` : ''}</button>`; }).join('');
    const q = GESTES[geste], [cl, s, m] = famille(geste), bon = vise1() && BESOINS[cible.d.besoin] === q.genre, r = h.rangs[geste] || 1; $('.info').innerHTML = `<div><b>${q.nom}${r > 1 ? ` <em>${'+'.repeat(r - 1)}</em>` : ''}</b><span class="sorte ${cl}">${I[s]}${m}</span><small>${q.dit}</small></div><button type="button" class="lancer ${q.genre}">C’est parti !${tac ? ' <kbd>Espace</kbd>' : ''}</button>`;
    phrase(vise1() ? `<b>${cible.d.nom}</b> ${PLAINTE[cible.d.besoin]}${bon ? ' : c’est parfait !' : '…'}` : `<b>${q.nom}</b> · ${q.dit}`);
  }
  const phrase = t => { const e = $('.phrase'); ui.classList.remove('dit'); if (e.innerHTML !== t || e.classList.contains('fait')) { e.className = 'phrase'; e.innerHTML = t; e.classList.toggle('vu', !!t); } };
  // le bandeau dit qui fait quoi à qui, dans la couleur du geste
  function bandeau(cl, s, qui, texte, vises = []) { const e = $('.phrase'); e.className = 'phrase vu fait ' + cl; ui.classList.add('dit'); e.innerHTML = `${tete(qui.id)}<span class="signe">${I[s]}</span><span>${texte}</span>${vises.map(d => tete(d.id)).join('')}`; }
  // un effet se voit au-dessus de celui qui le reçoit : le signe, le nombre, et sa jauge qui bouge
  function effet(a, cl, s, n, avant, met = []) {
    const d = a.d, deja = volants.filter(v => v.effet && v.a === a && v.t < .9).length, e = E('effet ' + cl, `${n === '' && !s ? '' : `<span class="nb">${I[s]}<b>${n}</b></span>`}${met.map(k => `<span class="etat ${ETATS[k][1] === (d.heros ? 1 : 0) ? 'bon' : 'mal'}">${signe(k)}${ETATS[k][0]}</span>`).join('')}${avant == null ? '' : `<span class="jauge ${d.heros ? 'rire' : 'grogne'}"><u style="width:${avant / d.max * 100}%"></u><i style="width:${avant / d.max * 100}%"></i></span>`}`, 'div'); if (deja) e.style.marginTop = -deja * 26 + 'px'; $('.mots').append(e); volants.push({ e, a, t: 0, vie: 1.5, effet: 1 });
    if (avant != null) { e.offsetWidth; e.querySelector('.jauge i').style.width = e.querySelector('.jauge u').style.width = d.pv / d.max * 100 + '%'; }
  }
  const voile = cl => { const e = $('.voile'); e.className = 'voile'; e.offsetWidth; e.className = 'voile ' + cl; };

  /* ── Le tour d'un ami : choisir, puis jouer la scène ── */
  function effetsDebut(L, avant) { for (const o of L) { const a = de(o.a); if (o.soin) { effet(a, 'soin', 'coeur', '+' + o.soin, avant.get(o.a)); son.miam(); fx.jette(8, a.x, .3, a.z + .2, { c: ['#7df0a0', '#ffffff'], f: 2, t: .2, v: .6, h: 2.2, g: -.6, vie: 1 }); } else if (o.d) { effet(a, 'juste', 'poing', '-' + o.d, avant.get(o.a)); a.cmd = { humeur: 'chatouille' }; son.rire(2); } } }
  const photo = () => new Map([...combat.E, ...combat.R].map(d => [d, d.pv]));
  function* debutTour(a) {
    const avant = photo(), { L, passe } = combat.debut(a.d); if (L.length) { effetsDebut(L, avant); bord(); majJauges(); majMeteo(); yield .75; if (!a.d.heros) c.repos(a); } if (!passe) return false;
    if (passe === 'content') { yield* calmer(a); return true; } bord(); c.vue('duo', a, a); mot(a, passe === 'dort' ? 'Zzz…' : 'Bouche bée !', 'or'); if (!a.d.heros) a.cmd = { humeur: 'etonne' }; son.berce(); yield 1.05; c.repos(a); return true;
  }
  function* tourHeros(h) {
    bord(); if (yield* debutTour(h)) return; choix = h; geste = h.d.base; const j = vivants().find(r => BESOINS[r.d.besoin] === GESTES[geste].genre); cible = j || vivants()[0]; c.vue('choix', h); h.cmd = {}; h.saut = 0; son.tour(); phase('choix'); boutons(); bord(); if (h.d.ult >= 100 && !P.vu.ultime) { P.vu.ultime = 1; dire(h, 'Mon ultime est prêt !', 2.4); } let valide = false; h.ok = () => { valide = true; };
    if (vis.auto != null) { const q = combat.conseil(h.d); geste = q.g; if (q.cible) cible = de(q.cible); yield vis.lent ?? .3; valide = true; } yield () => valide; const g = geste, r = cible, q = GESTES[g]; choix = null; phrase(''); phase('action'); son.clic();
    pg = combat.lancer(h.d, g, r?.d); vus = []; agi = 0; bord(); const ami = pg.amis.length > 0; if (q.ultime) yield* entree(h, q);
    { const [cl, s] = famille(g); bandeau(cl, s, h.d, `<b>${q.nom}</b>${q.vise === 'un' ? '' : ' · ' + q.dit}`, q.vise === 'un' ? [r.d] : []); if (ami) { c.vue('equipe'); c.rang(); yield () => G.every(o => !o.but); for (const o of c.heros()) o.regard = .3; } else if (!['chatouiller', 'surprise', 'carnaval'].includes(q.scene)) { c.devant(h); yield () => !h.but; } }
    touches = (i, note) => { const avant = photo(); effetsHeros(combat.coup(pg, i, note, vus[i] || (ami ? [] : pg.viser(i).filter(Boolean))), avant); };
    yield* HEROIQUES[q.scene](c, h, pg); if (agi < pg.n) combat.coup(pg, pg.n - 1, 0, []); acc.cacher(); nuitBut = 0; pg = null; c.rompre(); phrase(''); bord(); for (const o of [...R]) if (o.d.pv <= 0 && !o.calme) yield* calmer(o);
  }
  // l'ultime s'annonce en grand
  function* entree(h, q) { c.vue('heros', h, h); h.regard = .25; h.cmd = { humeur: 'joie', mains: [[-.45, 1.15, .1], [.45, 1.15, .1]], calme: 1 }; const e = E('ultime ' + q.genre, `${tete(h.d.id, 'geant')}<b>${q.nom}</b>`); $('.mots').append(e); volants.push({ e, t: 0, vie: 1.35, fixe: 1 }); son.ultime(); fx.jette(26, h.x, .4, h.z, { c: [HEROS[h.d.id].coul, '#ffe27a', '#ffffff'], f: 2, t: .26, v: 2, h: 4, g: 1.5, vie: 1.3 }); yield 1.2; h.regard = null; c.repos(h); }
  function effetsHeros(L, avant) {
    let soin = 0, protege = 0, juste = 0, coup = 0;
    for (const o of L) {
      const a = de(o.a), y = hauteur(a.x, a.z), met = (o.met || []).filter(k => ETATS[k]);
      if (o.d) { coup = 1; juste ||= o.juste; effet(a, o.juste ? 'juste' : 'bof', 'poing', '-' + o.d + (o.juste ? '' : ' <em>bof…</em>'), avant.get(o.a), met); fx.onde(a.x - a.b.r * .6, y + a.b.haut * .55, a.z + .4, o.juste ? 3 : 1.6, o.juste ? '#ffe27a' : '#dfe6ff', 1); fx.jette(o.juste ? 16 : 5, a.x - a.b.r * .4, y + a.b.haut * .6, a.z + .45, { c: o.juste ? ['#ffe27a', '#fff6c8', '#ffb347'] : ['#dfe6ff', '#aab4e0'], f: 2, t: o.juste ? .28 : .18, v: 3.4, h: 2.2, g: 4, vie: .7 }); continue; }
      if (o.perd) { effet(a, 'mal', 'coeur', '-' + o.perd); continue; } if (o.reveil) son.content();
      if (o.soin != null) { soin = 1; effet(a, 'soin', 'coeur', '+' + o.soin, avant.get(o.a), met); fx.jette(14, a.x, y + .3, a.z + .2, { c: ['#7df0a0', '#c8ffd4', '#ffffff'], f: 2, t: .24, v: .7, h: 2.6, g: -.6, vie: 1.3 }); for (let i = 0; i < 2; i++) fx.onde(a.x, y + .08, a.z, 1.6 + i, '#8df5ac'); }
      if (o.bulle) { protege = 1; effet(a, 'garde', 'bouclier', '×' + o.bulle, null, o.soin != null ? [] : met); fx.onde(a.x, y + .08, a.z, 2.2, '#9fe0ff'); } else if (o.soin == null && met.length) { if (met.includes('rempart')) protege = 1; else soin ||= 2; effet(a, 'aide', '', '', null, met); fx.onde(a.x, y + .08, a.z, 2.2, '#ffe27a'); } else if (o.presse) { soin ||= 2; mot(a, 'À moi !', 'or'); } else if (o.lave && o.soin == null) { protege = 1; mot(a, 'Tout propre !', 'eau'); }
    }
    if (pg?.G.etoiles) { mot(de(pg.h), `+${pg.G.etoiles} étoiles`, 'or'); soin ||= 2; }
    if (soin) { voile(soin > 1 ? 'aide' : 'soin'); son.soin(); } if (protege) { voile('garde'); son.bouclier(); } if (coup) { son.touche(juste); gel = juste ? .1 : .05; secousse = Math.max(secousse, juste ? .06 : .02); musique?.creux(); } majMeteo(); bord(); majJauges();
  }
  const majJauges = () => { const L = $('.plaintes').children; R.forEach((r, i) => { const e = L[i]; if (e) e.querySelector('.jauge i').style.width = r.d.pv / r.d.max * 100 + '%'; }); };
  const majMeteo = () => { if (!combat) return; const t = combat.R.reduce((s, r) => s + r.max, 0), p = combat.R.reduce((s, r) => s + r.pv, 0); soleilBut = mel(1, RONCHONS[R[0].d.id].chef ? 0 : .1, borne(p / t)); };
  // plus rien à râler : il sourit, une fleur lui pousse sur la tête, et il va s'asseoir au bord du chemin
  function* calmer(r) { if (r.calme) return; r.calme = true; r.cmd = {}; c.vue('duo', r, r); son.content(); const y = hauteur(r.x, r.z); fx.jette(26, r.x, y + r.b.haut * .7, r.z, { c: ['#ff8fb0', '#ffe27a', '#ffffff', '#a9e8d8'], f: 1, t: .18, v: 2.4, h: 3, g: 3, vie: 1.4 }); fx.jette(9, r.x, y + r.b.haut, r.z, { c: ['#ffe27a'], f: 2, t: .26, v: 1.4, h: 2, g: 1, vie: 1.3 }); dire(r, r.d.chef ? 'Oh… ça va beaucoup mieux !' : MERCI[P.calmes % 5 + r.i & 3], 1.7); yield r.d.chef ? 2 : 1; aller(r, r.x0 + (r.d.chef ? .4 : .7), r.d.chef ? -3.2 : -2.9 - r.i * .15, 2.6); }

  /* ── Le tour d'un Ronchon ── */
  function* tourRonchon(r) {
    bord(); if (yield* debutTour(r)) return; const p = combat.preparer(r.d);
    if (!p.n) { bandeau('danger', 'poing', r.d, `<b>${r.d.nom}</b> ${{ rale: 'remonte tout le monde !', console: `console ${p.cibles[0] === r.d ? 'sa mauvaise humeur' : p.cibles[0].nom}`, tetu: 'fait la tête : il devient têtu !' }[p.type]}`, []); yield* MANIES[p.type](c, r, p.cibles.map(de), () => { const avant = photo(); for (const o of combat.manie(p)) { const a = de(o.a); if (o.soin != null) effet(a, 'grogne', 'coeur', '+' + o.soin, avant.get(o.a)); else effet(a, 'grogne', '', '', null, o.met); } bord(); majJauges(); majMeteo(); }); phrase(''); }
    else {
      victimes = p.cibles.map(de); const V = victimes, tous = V.length > 1, f = r.d.facon; agi = 0; bandeau('danger', 'poing', r.d, tous || p.type === 'tous' ? `<b>${r.d.nom}</b> se fâche contre <b>tout le monde</b> !` : `<b>${r.d.nom}</b> ${MENACE[f]} <b>${V[0].d.nom}</b>${SORT[p.type] ? ' ' + SORT[p.type] : ''} !`, V.map(v => v.d)); son.alerte(); ui.dataset.tour = 'eux'; if (tous) c.rang(debout()); else c.devant(V[0]);
      // ceux qui sont visés sont entourés de rouge, au sol et dans le tableau de bord
      let u = 1; const vise = c.anime(dt => { u += dt; if (u > .38) { u = 0; for (const v of V) fx.onde(v.x, hauteur(v.x, v.z) + .07, v.z, 1.7, '#ff5a48'); } }); G.forEach((h, i) => $('.equipe').children[i]?.classList.toggle('vise', V.includes(h)));
      touches = (i, note) => {
        vise.fin = 1; const avant = photo(), L = combat.subir(p, note || 0, i); let mal = false;
        for (const o of L) {
          const a = de(o.a), y = hauteur(a.x, a.z); if (o.bulle) { effet(a, 'garde', 'bouclier', tous ? '' : 'Protégé'); son.pop(); fx.jette(18, a.x, y + .8, a.z, { c: ['#e6fbff', '#bfeaff'], f: 3, t: .16, v: 2.8, h: 2 }); } else if (o.esquive) { effet(a, 'bien', 'etoile', 'Esquivé !'); son.esquive(); a.bond = .5; }
          else { mal = true; effet(a, 'mal', 'poing', '-' + o.d, avant.get(o.a), (o.met || []).filter(k => ETATS[k])); a.choc = .75; fx.onde(a.x + .3, y + .85, a.z + .4, 2.8, '#ff7a62', 1); fx.jette(14, a.x + .35, y + .95, a.z + .4, { c: ['#ff7a62', '#ffd2c4', '#ffffff'], f: 2, t: .26, v: 3.2, h: 2.4, g: 4, vie: .7 }); if (o.tient) mot(a, 'Il tient bon !', 'or'); }
        }
        if (L.chipe) { mot(r, `${L.chipe} étoile${L.chipe > 1 ? 's' : ''} chipée${L.chipe > 1 ? 's' : ''} !`, 'mal'); son.tetu(); } if (mal) { son.choc(tous); son.aie(); voile('mal'); gel = .12; secousse = Math.max(secousse, .09); } if (L.some(o => o.boude)) son.boude(); musique?.creux(); bord(); if (!tous) c.vue('impact', V[0], r); return L;
      };
      yield* RONCHONNEURS[f](c, r, p); if (agi < p.n) combat.user(r.d); vise.fin = 1; phrase(''); c.rompre(); delete ui.dataset.tour; bord();
    }
    const n = combat.changer(r.d); if (n && !combat.fini) { c.vue('duo', r, r); plaintes(); bord(); dire(r, 'Et maintenant… ' + CRI[n].charAt(0).toLowerCase() + CRI[n].slice(1), 1.7); son.grogne(r.d.id); $('.plainte')?.classList.add('neuf'); yield 1.5; }
  }

  /* ── Choisir à l'écran : un cadre au doigt et à la souris, un surligné au clavier ── */
  let menu = null; const LA = () => [...$('.ecran').querySelectorAll('[data-a]:not(:disabled)')];
  function surligner(b, voir = true) { if (!menu) return; for (const e of LA()) e.classList.toggle('ici', e === b); menu.b = b; menu.a = b?.dataset.a; if (voir) b?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }
  function* demander(html, { auto, sur } = {}) {
    const e = $('.ecran'), avant = ui.dataset.ph, neuf = !e.innerHTML; e.innerHTML = html; e.classList.toggle('fixe', !neuf); phase('ecran'); menu = { rep: null, a: null }; surligner(LA().find(b => b.dataset.a === sur) || LA().find(b => b.classList.contains('main')) || LA()[0]); if (vis.auto != null) { yield .05; menu.rep = auto ?? LA()[0].dataset.a; } yield () => menu.rep != null; const r = menu.rep; menu = null; son.clic(); e.innerHTML = ''; phase(avant === 'ecran' ? 'action' : avant); return r;
  }
  function bouger(k) { // le bouton le plus proche dans la direction de la flèche
    const L = LA(), b = menu.b; if (!L.length) return; if (!b?.isConnected) return surligner(L[0]); const a = b.getBoundingClientRect(), X0 = a.left + a.width / 2, Y0 = a.top + a.height / 2, h = k === 'ArrowLeft' || k === 'ArrowRight', s = k === 'ArrowRight' || k === 'ArrowDown' ? 1 : -1; let m = 1e9, v = null;
    for (const e of L) { if (e === b) continue; const q = e.getBoundingClientRect(), dx = q.left + q.width / 2 - X0, dy = q.top + q.height / 2 - Y0, d = (h ? dx : dy) * s, t = Math.abs(h ? dy : dx); if (d < 6) continue; const n = d + t * (h ? 3 : 1.2); if (n < m) { m = n; v = e; } } if (v) { surligner(v); son.pas(); }
  }

  /* ── Se parler ── */
  let suite = null;
  function* parler(L, plus) {
    if (!L?.length) return; phase('dialogue'); phrase('');
    for (const [q, t] of L) {
      if (plus?.id === q && !plus.la) { plus.la = 1; yield* arriver(q); phase('dialogue'); }
      const a = G.find(h => h.d.id === q) || [...R, ...anciens, vendeur].find(r => r?.d.id === q), nom = (HEROS[q] || RONCHONS[q]).nom; if (a) { c.vue(a.d.heros ? 'parle' : 'eux', a); a.parle = 1; } HEROS[q] ? son.parle(q) : son.grogne(q);
      $('.dialogue').innerHTML = `<div class="replique${HEROS[q] ? ' ami-dit' : ''}">${tete(q, 'geant', !!a?.calme)}<div><b>${nom}</b><p>${t}</p></div><span class="suite">${tac ? '<kbd>Espace</kbd>' : '▸'}</span></div>`; if (a && !a.calme) a.cmd = a.d.heros ? { calme: 1, mains: [[-.3, .85, .35], [.3, .95, .3]] } : { humeur: 'prepare' }; let ok = false, u = 0; suite = () => { if (u > .12) ok = true; }; const tic = c.anime(dt => { u += dt; }); if (vis.auto != null) { yield .05; ok = true; } yield () => ok; suite = null; tic.fin = 1; if (a) { c.repos(a); a.parle = 0; } son.pas();
    }
    $('.dialogue').innerHTML = '';
  }

  /* ── Le sentier ── */
  const heros = id => { const d = A.membre(P, id); if (!corps[id]) corps[id] = new Acteur(new Bete(HEROS[id].espece, HEROS[id].coul, leger), d); corps[id].d = d; corps[id].b.g.visible = true; return corps[id]; };
  // l'équipe du moment ; ceux qui se reposent quittent la scène
  function former(poser) { const L = P.equipe.map(heros); for (const id in corps) if (!P.equipe.includes(id)) corps[id].b.g.visible = false; const avant = G; G = L; G.forEach((h, i) => { h.poste = null; h.cible = null; h.regard = .35 + i * .06; const [x, z] = HALTE(i); if (poser || !avant.includes(h)) h.pose(spot * PAS + x, z); else { h.x0 = spot * PAS + x; h.z0 = z; aller(h, h.x0, z, 4); } }); }
  const jeter = L => { for (const r of L) r.b.libere(); L.length = 0; };
  function peupler(e, cache) { for (const r of R) (r.calme ? anciens : []).push(r) || r.b.libere(); while (anciens.length > (leger ? 2 : 4)) anciens.shift().b.libere(); const X0 = e.n * PAS, L = EUX(e.qui.length); R = e.qui.map((id, i) => { const r = new Acteur(new Ronchon(id, leger), { ...RONCHONS[id], id, e: {}, pv: 1 }); r.i = i; r.pose(X0 + L[i][0], L[i][1]); r.ry = -PI / 2 + .42; r.b.g.position.set(r.x, hauteur(r.x, r.z), r.z); if (cache) r.b.g.visible = false; return r; }); }
  // ce qui attend à une étape : un coffre, l'étal de Piquou, ou des Ronchons
  function dresser(e, k) { if (e.combat) { if (k === P.fait) peupler(e); } else if (R.length) { anciens.push(...R.filter(r => r.calme)); R = []; } const x = e.n * PAS; if (e.genre === 'coffre') { coffre ||= acc.coffre(); M.S.add(coffre); coffre.visible = true; coffre.position.set(x + 1.6, hauteur(x + 1.6, -.4), -.4); coffre.rotation.y = -.5; coffre.ouvre?.(P.fait > k ? 1 : 0); } if (e.genre === 'marchand') { etal ||= acc.etal(); M.S.add(etal); etal.visible = true; etal.position.set(x + 2.2, hauteur(x + 2.2, -1.5), -1.5); etal.rotation.y = -.34; if (!vendeur) { vendeur = new Acteur(new Ronchon('piquou', leger), { ...RONCHONS.piquou, id: 'piquou', e: {}, pv: 1 }); vendeur.calme = true; } vendeur.b.g.visible = true; vendeur.pose(x + 1.0, -.25); vendeur.regard = -.35; } }
  function semerBornes() { if (!bornes.length) bornes = Array.from({ length: N }, () => { const b = acc.borne(); M.S.add(b); return b; }); bornes.forEach((b, n) => { const x = n * PAS + (debout() ? .4 : .2), z = -2.35; b.position.set(x, hauteur(x, z), z); b.rotation.y = -.12; b.fait(P.ici - P.ici % N + n < P.fait); }); }
  const nomPays = () => CHAPITRES[P.ici / N | 0], ouvert = k => k >= 0 && k < 5 * N && k <= P.fait;
  function haut() { const k = P.ici, e = etape(k / N | 0, k % N); $('.haut').innerHTML = `<div class="lieu-dit"><small>${nomPays().nom}</small><b>${e.nom}</b><span class="points">${Array.from({ length: N }, (_, i) => { const j = k - k % N + i, q = etape(k / N | 0, i); return `<i class="${j < P.fait ? 'fait ' : ''}${j === k ? 'ici ' : ''}${q.genre}"></i>`; }).join('')}</span></div><div class="avoir"><span class="capsule niv"><small>Niveau</small>${P.niveau}<i style="width:${P.xp / A.cap(P.niveau) * 100}%"></i></span><span class="capsule">${I.noix}${P.noix}</span></div>`; }
  function* rideau(titre, sous, au) { const r = $('.rideau'); r.innerHTML = `<b>${titre}</b><span>${sous}</span>`; r.classList.add('vu'); son.rideau(); yield .55; const t = T; yield* au(); yield () => T - t > (vis.auto != null ? .1 : 1.5); r.classList.remove('vu'); yield .35; }
  function* voyager(c0) { let m = null; PAYS[CHAPITRES[c0].id]().then(q => { m = q; }); yield () => m; for (const o of [coffre, etal, vendeur?.b.g]) if (o) o.visible = false; jeter(R); jeter(anciens); fx.vide(); M.ouvrir(m); }
  // aller à une étape, à pied dans le même pays, derrière un rideau sinon
  function* rejoindre(k) {
    const c0 = P.ici / N | 0, c1 = k / N | 0, e = etape(c1, k % N); if (c0 !== c1) { yield* rideau(CHAPITRES[c1].nom, `Chapitre ${c1 + 1}`, function* () { yield* voyager(c1); P.ici = k; spot = k % N; semerBornes(); dresser(e, k); former(true); if (k === P.fait) { const s = spot * PAS - 9; G.forEach((h, i) => { h.x -= 9; h.z = chemin(h.x) + (i - 1) * .7; }); px = s; } M.cadrer({ c: [px, 1, 0], az: .34, el: .15, l: 9, h: 4 }); c.vue('marche'); }); musique?.air(CHAPITRES[c1].id); if (k % N === 0) for (const h of G) aller(h, h.x0, h.z0, 4.4); soleil = soleilBut; A.sauver(P); }
    else { dresser(e, k); yield* marcher(k % N); P.ici = k; }
    spot = k % N; haut(); semerBornes(); yield () => G.every(h => !h.but); yield .15;
  }
  function* marcher(n) {
    musique?.air(CHAPITRES[P.ici / N | 0].id); phase('marche'); c.vue('marche'); phrase(''); const but = n * PAS, sens = Math.sign(but - spot * PAS) || 1, v = Math.abs(n - spot) > 1 ? 11 : 5, file = [[0, 0], [-1.15, -.5], [-1.2, .55]], loin = Math.abs(but - spot * PAS) > 0; let u = 0, dit = 0, x = sens > 0 ? Math.min(...G.map(h => h.x)) + 1.2 : Math.max(...G.map(h => h.x)) - 1.2; const fin = but - 2.2 * (sens > 0 ? 1 : .8), neuf = P.ici + sens === P.fait; soleilBut = 1; const L = CHEMINE[nomPays().id];
    while ((fin - x) * sens > 0) { const dt = yield 0; u += dt; x += sens * v * dt * doux(0, .6, u); if (neuf && etape(P.ici / N | 0, n).combat) { const k = doux(but - 9, but - 4, x); soleilBut = mel(1, .1, k); } G.forEach((h, i) => { const q = x + file[i][0] * sens, z = chemin(q) + file[i][1]; aller(h, q, z, Math.min(v * 1.7, Math.hypot(q - h.x, z - h.z) / Math.max(dt, .001))); }); if (!dit && u > .8 && v < 6 && neuf && Math.random() < .7 * dt * 3) { dit = 1; const h = G[Math.random() * G.length | 0]; dire(h, L[Math.random() * L.length | 0], 1.9); } }
    spot = n; G.forEach((h, i) => { const [a, b] = HALTE(i); h.x0 = but + a; h.z0 = b; aller(h, h.x0, h.z0, 4); }); if (!loin) return;
  }
  // un nouvel ami arrive en courant
  function* arriver(id) { A.rejoindre(P, id); const parti = G.find(h => !P.equipe.includes(h.d.id)), h = heros(id); h.pose(spot * PAS - 10, .8); h.x0 = spot * PAS - 10; h.humeur = 'joie'; if (parti) { parti.regard = null; aller(parti, spot * PAS - 14, .5, 5); } G = P.equipe.map(heros); G.forEach((q, i) => { const [x, z] = HALTE(i); q.x0 = spot * PAS + x; q.z0 = z; aller(q, q.x0, q.z0, 5.4); }); c.vue('parle', h); son.arrive(); yield () => G.every(q => !q.but); h.saut = 0; h.bond = .5; fx.jette(24, h.x, 1.4, h.z, { c: ['#ff8fb0', '#ffe27a', '#4fd0c0'], f: 1, t: .18, v: 2.2, h: 3, g: 3, vie: 1.3 }); if (parti) parti.b.g.visible = false; h.humeur = null; G.forEach((q, i) => { q.regard = .35 + i * .06; }); yield .3; }

  /* ── Une étape ── */
  function* rencontre(e, defi) {
    const k = e.c * N + e.n; if (defi) { peupler(e, true); for (const r of R) { r.b.g.visible = true; fx.jette(12, r.x, .5, r.z, { c: ['#ffffff', '#d8ccff'], t: .5, v: 1.6, h: 1.2, g: 0, gro: 1 }); } son.envol(); }
    const neuf = !P.vu[k] && !defi, ami = e.arrive && !P.heros[e.arrive] ? { id: e.arrive } : null; musique?.air(e.genre === 'chef' ? 'chef' : 'dispute'); G.forEach(h => { h.regard = null; }); if (neuf || ami) { yield* parler(e.avant, ami); if (ami) { A.sauver(P); yield* demander(X.nouvelAmi(P, e.arrive)); } P.vu[k] = 1; } else { phase('rencontre'); c.vue('eux'); yield .4; } if (ami && !ami.la) yield* arriver(e.arrive);
    for (; ;) {
      garde = { e, defi }; const r = yield* combattre(e, defi); for (const h of G) P.heros[h.d.id].ult = Math.round(h.d.ult); garde = null;
      if (r === 'gagne') break; P.suite++; phase('boude'); phrase(''); c.vue('victoire'); son.boude(); yield 1.3; A.sauver(P); const q = yield* demander(X.perdu(P.suite), { auto: 'encore' }); finCombat(); peupler(e); if (q === 'monde') { soleilBut = .5; return false; } soleilBut = .1;
    }
    yield* victoire(e, defi); return true;
  }
  function finCombat() { combat = null; choix = null; pg = null; an = null; $('.anneau').classList.remove('vu'); acc.cacher(); nuitBut = 0; delete ui.dataset.tour; phrase(''); $('.plaintes').innerHTML = ''; bord(); former(true); for (const h of G) { h.cmd = {}; h.humeur = null; h.saut = h.vrille = 0; h.choc = h.bond = 0; } }
  function* combattre(e, defi) {
    G = P.equipe.map(heros); combat = A.combattre(P, e, defi); G.forEach((h, i) => { h.d = combat.E[i]; const [x, z] = POSTE(i); h.x0 = e.n * PAS + x; h.z0 = z; h.regard = null; if (Math.hypot(h.x - h.x0, h.z - z) > .05) aller(h, h.x0, z, 5); }); combat.R.forEach((d, i) => { R[i].d = d; R[i].b.g.visible = true; R[i].b.g.scale.setScalar(d.fort ? 1.22 : 1); }); plaintes(); bord(); majMeteo(); c.vue('large'); phase('action'); annonce(e.genre === 'chef' ? RONCHONS[e.qui[0]].nom : defi ? 'On remet ça !' : 'Ouste, la mauvaise humeur !'); for (const r of R) { r.cmd = { humeur: 'prepare' }; son.grogne(r.d.id); yield .35; c.repos(r); } yield .8;
    while (!combat.fini) { const a = de(combat.suivant()); bord(); if (a.d.heros) yield* tourHeros(a); else yield* tourRonchon(a); combat.tour = null; for (const r of R) if (r.d.pv <= 0 && !r.calme) yield* calmer(r); yield .12; } return combat.fini;
  }
  function* victoire(e, defi) {
    phase('victoire'); phrase(''); soleilBut = 1; for (const h of G) { if (h.d.pv <= 0) h.d.pv = 1; h.d.e = {}; } c.vue('victoire'); G.forEach((h, i) => { h.humeur = 'joie'; h.regard = .4; aller(h, spot * PAS + [-1.5, -2.5, -3.5][i], [.55, .2, .5][i], 5); }); son.victoire(); annonce(e.genre === 'chef' ? 'Quel sourire !' : 'Bravo !', 'or'); for (let i = 0; i < 5; i++) { for (const h of G) fx.jette(6, h.x + rnd(-.6, .6), 2.6, h.z, { c: ['#ff6a5a', '#ffd45a', '#4fd0c0', '#ff8fc0'], f: 1, t: .17, v: 1.2, h: 1, g: 2, vie: 1.6, fr: .8 }); yield .28; }
    for (const r of R) r.calme = true; musique?.air(CHAPITRES[e.c].id); combat = null; bord(); $('.plaintes').innerHTML = ''; if (!defi) yield* parler(e.apres); G.forEach(h => { h.humeur = null; });
    const g = A.gagner(P, e, defi); garder(P.calmes); if (!defi) A.franchir(P, e); semerBornes(); A.sauver(P); if (g.niveaux) son.niveau(); else son.noix(); yield* demander(X.gains(P, g)); for (const id of g.eleves) yield* apprendre(id, X.apprendre); if (e.butin && !defi) yield* cadeau(A.butin(P, e.c)); former(); A.sauver(P);
  }
  // un ami choisit un pouvoir ; s'il en a déjà trois, il en laisse un de côté
  function* apprendre(id, ecran) { const L = A.proposer(P, id); if (!L.length) return; const g = yield* demander(ecran(P, id, L)); son.niveau(); if (!A.apprendre(P, id, g)) { const q = P.heros[id], non = yield* demander(X.garder(P, id, g)); if (non !== g) q.pouvoirs[q.pouvoirs.indexOf(non)] = g; } A.sauver(P); }
  function* cadeau(L, titre, sous) { if (!L.length) { P.noix += 60; mot(G[0], '+60 noisettes', 'or'); son.noix(); return; } const o = yield* demander(X.butin(L, titre, sous)); yield* donner(o); }
  function* donner(o) { P.sac.push(o); son.noix(); if (OBJETS[o].pour) A.porter(P, OBJETS[o].pour, o); else { const q = yield* demander(X.quiPorte(P, o)); if (q !== 'sac') A.porter(P, q, o); } A.sauver(P); }
  function* ouvrirCoffre(e) { c.vue('objet'); yield* parler(e.avant); const u0 = T; son.coffre(); fx.jette(40, coffre.position.x, .8, coffre.position.z, { c: ['#ffe27a', '#fff6c8'], f: 2, t: .24, v: 1.6, h: 3.4, g: 1.4, vie: 1.5 }); c.anime(() => { const k = Math.min(1, (T - u0) / .7); coffre.ouvre(k); return k >= 1; }); yield 1; yield* cadeau(A.butin(P, e.c), 'Dans le coffre…'); A.franchir(P, e); }
  function* choisir(e) { yield* parler(e.avant); const i = +(yield* demander(X.choix(e.nom, e.options), { auto: '0' })), q = e.options[i][2]; if (q.objet) yield* cadeau(A.butin(P, e.c, q.objet), e.options[i][1]); if (q.lecon) yield* apprendre(yield* demander(X.quiApprend(P)), X.lecon); A.franchir(P, e); }
  function* marchand(e) { c.vue('objet'); const k = e.c * N + e.n; if (!P.vu[k]) { P.vu[k] = 1; yield* parler(e.avant); } let sur; for (; ;) { const q = yield* demander(X.boutique(P, A.rayon(P, e.c), e.c), { auto: 'partir', sur }); if (q === 'partir') break; const p = q === 'lecon' ? A.coutLecon(e.c) : A.cout(q); sur = q; if (p > P.noix) { son.anneau(0); mot(vendeur, 'Il manque des noisettes…'); continue; } P.noix -= p; son.noix(); if (q === 'lecon') yield* apprendre(yield* demander(X.quiApprend(P)), X.lecon); else yield* donner(q); A.sauver(P); } A.franchir(P, e); }
  function* jouer(e, defi) {
    if (e.combat) { if (!(yield* rencontre(e, defi))) return; } else if (e.genre === 'coffre') yield* ouvrirCoffre(e); else if (e.genre === 'choix') yield* choisir(e); else yield* marchand(e);
    semerBornes(); A.sauver(P); if (!defi && e.c === 4 && e.n === N - 1 && !P.fini) { P.fini = 1; A.sauver(P); yield* finale(); }
  }

  /* ── L'équipe et la carte ── */
  function* gerer() {
    let id = P.equipe[0], sur, avis = ''; for (; ;) {
      const r = yield* demander(X.equipe(P, id, avis), { auto: 'fermer', sur: sur || 'voir-' + id }), [t, ...L] = r.split('-'), v = L.join('-'); sur = r; avis = ''; if (t === 'fermer') break; if (t === 'voir') id = v;
      else if (t === 'case') { const o = yield* demander(X.sacPour(P, id, v), { auto: 'retour' }); if (o === 'retirer') A.ranger(P, id, v); else if (o !== 'retour') { A.porter(P, id, o); son.niveau(); } }
      else if (t === 'geste') { const q = P.heros[id], i = q.pouvoirs.indexOf(v); if (q.pris.includes(v)) { if (i >= 0) q.pouvoirs.splice(i, 1); else if (q.pouvoirs.length < PLACES) q.pouvoirs.push(v); else avis = `Trois au plus : laisses-en un d’abord`; } }
      else if (t === 'equipe') { const i = P.equipe.indexOf(id); if (i >= 0) { if (P.equipe.length > 1) P.equipe.splice(i, 1); else avis = 'Il faut au moins un ami'; } else if (P.equipe.length < 3) P.equipe.push(id); else { const o = yield* demander(X.remplacer(P, id)); if (o !== 'retour') P.equipe[P.equipe.indexOf(o)] = id; } }
    } former(); A.sauver(P);
  }
  function* voirCarte() { const r = yield* demander(X.carte(P, P.ici / N | 0), { auto: 'retour', sur: 'pays-' + (P.ici / N | 0) }); if (r === 'retour') return; const p = +r.slice(5); if (p !== (P.ici / N | 0)) yield* rejoindre(Math.min(P.fait, p * N + (P.fait >= p * N + N ? 0 : P.fait - p * N))); }

  /* ── Le monde : on va d'étape en étape ── */
  let ordre = null;
  function sentier() {
    const k = P.ici, e = etape(k / N | 0, k % N), fait = k < P.fait, suivant = fait && k + 1 < 5 * N, b = (code, h, cl, nom, ok = true) => `<button type="button" class="${cl}" data-touche="${code}"${ok ? '' : ' disabled'}${nom ? ` aria-label="${nom}"` : ''}>${h}</button>`, K = t => tac ? `<kbd>${t}</kbd>` : '';
    const but = fait ? suivant ? 'En route !' : 'Revoir le Soleil' : { marchand: 'Entrer', coffre: 'Ouvrir', choix: 'Regarder' }[e.genre] || 'C’est parti !';
    $('.sentier').innerHTML = `<div class="menus">${b('KeyE', `${I.equipe}<span>Équipe</span>${K('E')}`, 'rondin')}${P.fait >= N ? b('KeyC', `${I.carte}<span>Carte</span>${K('C')}`, 'rondin') : ''}</div><div class="pas">${b('ArrowLeft', '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg>', 'fleche', 'Revenir', ouvert(k - 1))}<div>${fait && (e.combat || e.genre === 'marchand') ? b('KeyD', `${e.combat ? 'Rejouer' : 'La boutique'}${K('D')}`, 'second') : ''}${b('Space', but + K('Espace'), 'aller')}</div>${b('ArrowRight', '<svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8"/></svg>', 'fleche', 'Avancer', fait && suivant)}</div>`;
  }
  function* aventure(reprise) {
    if (reprise === 'neuf') { G.forEach((h, i) => { h.x -= 9; h.z = chemin(h.x); }); c.vue('marche'); phase('marche'); musique.air('val'); G.forEach(h => aller(h, h.x0, h.z0, 4.2)); yield () => G.every(h => !h.but); G.forEach((h, i) => { h.regard = .35; }); yield .3; yield* jouer(etape(0, 0)); } else if (reprise?.e) yield* jouer(reprise.e, reprise.defi);
    for (; ;) {
      const k = P.ici, e = etape(k / N | 0, k % N), fait = k < P.fait; musique?.air(CHAPITRES[e.c].id); haut(); sentier(); phase('monde'); c.vue('monde'); soleilBut = fait ? 1 : .45; G.forEach((h, i) => { h.regard = .35 + i * .06; }); A.sauver(P); ordre = ''; if (vis.auto != null) { yield .05; ordre = 'Space'; } yield () => ordre; const o = ordre; ordre = null; phase('action'); son.clic();
      if (o === 'KeyE') yield* gerer(); else if (o === 'KeyC') yield* voirCarte(); else if (o === 'KeyD' && fait && (e.combat || e.genre === 'marchand')) { if (e.combat) soleilBut = .1; yield* jouer(e, true); } else if (o === 'ArrowLeft' && ouvert(k - 1)) yield* rejoindre(k - 1);
      else if (o === 'ArrowRight' && fait && ouvert(k + 1)) { yield* rejoindre(k + 1); } else if (o === 'Space') { if (!fait) yield* jouer(e); else if (k + 1 < 5 * N) { const neuf = k + 1 === P.fait; yield* rejoindre(k + 1); if (neuf) yield* jouer(etape((k + 1) / N | 0, (k + 1) % N)); } else yield* finale(); }
    }
  }
  // le Soleil se lève : tout le monde lui dit bonjour
  function* finale() { phase('fin'); soleilBut = 1; c.vue('fin'); musique?.air('val'); G.forEach((h, i) => { h.humeur = 'joie'; h.regard = .5; }); for (const r of R) { aller(r, spot * PAS + 1.75, -1.1, 3); r.regard = -.3; r.cmd = { humeur: 'joie' }; } son.victoire(); for (let i = 0; i < 8; i++) { for (const h of [...G, ...R]) fx.jette(4, h.x + rnd(-.8, .8), 3, h.z, { c: ['#ffd45a', '#ff8fc0', '#ffffff', '#ffb347'], f: i % 2, t: .22, v: 1.2, h: 1, g: 2, vie: 1.8, fr: .8 }); yield .3; } garder(P.calmes); const mn = Math.round(P.temps / 60); etat('end'); fiche(`<h2 class="long">Bonjour, Soleil !</h2><p>Il s’est levé, et tous les Ronchons sourient.</p><p class="record">${P.calmes} Ronchons calmés · niveau ${P.niveau}${mn > 1 ? ` · ${mn > 59 ? (mn / 60 | 0) + ' h ' + String(mn % 60).padStart(2, '0') : mn + ' min'}` : ''}</p><div class="go">${bouton('Space', 'Se promener encore', 'Espace', 1)}${bouton('Escape', 'La Récré', 'Échap')}</div>`); let ok = false; suite = () => { ok = true; }; if (vis.auto != null) return; yield () => ok; suite = null; G.forEach(h => { h.humeur = null; }); }

  // moteur des scènes : avance la suite d'étapes, avec le temps qui passe
  let attente = 0, pret = null; function jouerScene(dt) { if (!scene) return; if (pret) { if (!pret()) return; pret = null; } else { attente -= dt; if (attente > 0) return; } for (let i = 0; i < 4; i++) { const s = scene, { value, done: f } = s.next(dt); if (s !== scene) return; if (f) { scene = null; return; } if (typeof value === 'function') { if (!value()) { pret = value; return; } } else { attente = value; return; } } }

  /* ── Caméras ── */
  function camera(dt) {
    const D = debout(), X = spot * PAS, { nom, a, b } = vue, B = { fov: 32 }, k = G.length || 1, g = G.reduce((s, h) => s + h.x, 0) / k, gz = G.reduce((s, h) => s + h.z, 0) / k, grand = gros(), y = M.pays.sol(g, 0) * .8; let v;
    if (nom === 'accueil') v = D ? { c: [g, .95, gz], az: .16 + Math.sin(T * .16) * .06, el: .1, l: 3.9, h: 3.5, haut: .1, bas: .42 } : { c: [g, .95, gz], az: .2 + Math.sin(T * .16) * .06, el: .1, l: 5.9, h: 3.1, dx: .2, haut: .1, bas: .06 };
    else if (nom === 'marche') v = D ? { c: [g + .9, 1.1, gz], az: .5, el: .2, l: 5.4, h: 5, bas: .16, vif: 5 } : { c: [g + 1.8, 1.25, gz - .2], az: .34, el: .15, l: 9, h: 4.1, vif: 5 };
    else if (nom === 'monde') v = D ? { c: [X - .3, 1.05, -.2], az: .3 + Math.sin(T * .13) * .03, el: .16, l: 6.4, h: 5.2, haut: .13, bas: .22, vif: 2.4 } : { c: [X - .1, 1.2, -.3], az: .24 + Math.sin(T * .13) * .03, el: .13, l: 8.8, h: 4.2, haut: .12, bas: .15, vif: 2.4 };
    else if (nom === 'objet') v = { c: [X + (D ? .5 : 0), 1.1, -.6], az: .16, el: .12, l: D ? 5.4 : 7.4, h: 3.8, haut: .1, bas: D ? .26 : .18, vif: 2.6 };
    else if (nom === 'eux') { const H = R[0]?.b.haut || 1.2, n = R.length; v = { c: [X + (n > 1 ? 2.2 : 2.4), H * .55, -.4], az: -.5, el: .1, l: D ? 3.8 : 5.4, h: Math.max(2.8, H + 1.2), haut: .13, bas: D ? .3 : .26, vif: 2.6 }; if (vendeur && a === vendeur) v = { c: [X + 1.2, .9, -.5], az: .1, el: .1, l: D ? 3.8 : 5.4, h: 2.9, haut: .13, bas: D ? .3 : .26, vif: 2.6 }; }
    else if (nom === 'parle') v = { c: [mel(a.x, g, .45) + .1, 1.0, mel(a.z, gz, .4)], az: .3, el: .09, l: D ? 3.6 : 4.8, h: 2.7, haut: .13, bas: D ? .3 : .26, vif: 2.8 };
    else if (nom === 'heros') v = { c: [a.x, .95 + a.saut, a.z], az: .28, el: .06, l: D ? 2.6 : 3.4, h: 2.3, haut: .1, bas: .16, vif: 7 };
    else if (nom === 'choix') v = D ? { c: [mel(a.x, X, .55), .9, a.z * .4 - .1], az: -1.12, el: .3, l: 4.9, h: 4.6, haut: .16, bas: .33 } : { c: [mel(a.x, X, .72) + .1, 1.05, a.z * .3 - .1], az: -.52, el: .17, l: 7.4, h: 3.7, haut: .12, bas: .2 };
    else if (nom === 'duo') { const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2, H = Math.max(a.d.heros ? 1.5 : a.b.haut, b.d.heros ? 1.5 : b.b.haut), L = Math.abs(a.x - b.x); v = { c: [mel(cx, b.x, .1), H * .5, cz], az: D ? -.8 : -.42, el: .13, l: D ? Math.max(3.4, L * .75 + 1.7) : Math.max(5.4, L + 2.6), h: H + 1.5, haut: .1, bas: D ? .2 : .14, vif: 3.4 }; if (a === b && a.d.heros) v.az = -.2; }
    // l'attaquant et sa cible toujours entiers, du même côté que le reste du combat ; puis on se rapproche de celui qui est touché
    else if (nom === 'danger') { const L = Math.abs(a.x0 - b.x0) + .6 + b.b.r; v = D ? { c: [mel(a.x0, b.x0, .5), grand ? 1.3 : .9, (a.z0 + b.z0) / 2], az: -.98, el: .28, l: L * .62 + 1.7, h: grand ? 5 : 4, haut: .2, bas: .26, vif: 3 } : { c: [mel(a.x0, b.x0, .5) + (b.b.r - .5) * .5, grand ? 1.35 : .95, (a.z0 + b.z0) / 2], az: -.16, el: .17, l: L + 2, h: grand ? 4.4 : 3.3, haut: .16, bas: .17, vif: 3 }; }
    else if (nom === 'impact') v = D ? { c: [a.x0 + .5, .95, a.z0], az: -.6, el: .2, l: 3.4, h: 3.4, haut: .22, bas: .26, vif: 6 } : { c: [a.x0 + .7, .95, a.z0], az: -.1, el: .14, l: 5, h: 2.9, haut: .2, bas: .18, vif: 6 };
    else if (nom === 'colere') v = D ? { c: [X - .2, 1.5, -.3], az: -.98, el: .28, l: 5.4, h: 6, haut: .16, bas: .24, vif: 3 } : { c: [X - .1, 1.5, -.3], az: -.16, el: .16, l: 9, h: 5, haut: .12, bas: .15, vif: 3 };
    else if (nom === 'equipe') v = { c: [X - 2.45, .95, .3], az: D ? .2 : .26, el: .12, l: D ? 3.7 : 5.4, h: 3.5, haut: .1, bas: D ? .2 : .14, vif: 3 };
    else if (nom === 'victoire') v = { c: [X - 1.4 - k * .35, .95, .1], az: .34, el: .09, l: D ? 3.2 + k * .35 : 5.2, h: 3.5, haut: .14, bas: D ? .24 : .08, vif: 2.6 };
    else if (nom === 'fin') v = D ? { c: [X + .35, 1.5, -.8], az: .28 + Math.sin(T * .14) * .05, el: .1, l: 7.6, h: 4.8, bas: .42, haut: .05, vif: 1.6 } : { c: [X + .5, 1.5, -.8], az: .26 + Math.sin(T * .14) * .05, el: .09, l: 10.2, h: 5.2, dx: .25, vif: 1.6 };
    else v = D ? { c: [X - .1, 1, -.3], az: -1.12, el: .3, l: 4.8, h: 5.2, haut: .16, bas: .28 } : { c: [X, 1.15, -.3], az: -.4, el: .16, l: 8.2, h: 4.3, haut: .12, bas: .16 };
    if (grand && ['large', 'choix'].includes(nom)) { const p = !D && M.h < 480; v.h += p ? 2 : 1.1; v.c[1] += p ? .85 : .4; } v.c[1] += y; secousse *= Math.exp(-dt * 7); M.cadrer({ ...B, ...v, sec: secousse }, dt);
  }

  /* ── Une image ── */
  function tick(dt) {
    T += dt; const joue = st() === 'play' || st() === 'end', d = st() === 'pause' || gel > 0 ? 0 : dt; gel -= dt; if (joue) { if (P && st() === 'play') P.temps += d; jouerScene(d); for (const a of [...anims]) if (a.fin || a.f(d) || a.fin) anims.splice(anims.indexOf(a), 1); tickAnneau(d); }
    const tous = [...G, ...Object.values(corps).filter(h => !G.includes(h) && h.b.g.visible)]; for (const h of tous) { if (h.bond > 0) { h.bond -= d; h.saut = Math.max(0, Math.sin((1 - h.bond / .5) * PI)) * .95; if (h.bond <= 0) h.saut = 0; } if (h.choc > 0) { h.choc -= d; const k = Math.max(0, h.choc / .75); h.cmd = k ? { humeur: 'sonne', penche: [Math.sin(k * 22) * .1 * k, -.3 * k] } : {}; if (!h.but) h.x = h.x0 - Math.sin(Math.min(1, k * 1.1) * PI) * .4; } }
    if (d) { for (const a of [...tous, ...R, ...anciens]) if (a.b.g.visible) a.tick(d); if (vendeur?.b.g.visible) vendeur.tick(d); } acc.bulles.forEach((o, i) => { const h = G[i], on = h && combat && h.d.bulle > 0 && h.d.pv > 0, s = o.userData.s = mel(o.userData.s || 0, on ? 1 : 0, 1 - Math.exp(-dt * 9)); o.visible = s > .02; if (!h) return; o.scale.setScalar(.92 * s); o.position.set(h.x, hauteur(h.x, h.z) + .82 + h.saut + Math.sin(T * 1.6 + i) * .04, h.z); });
    soleil += borne(soleilBut - soleil, -dt * .4, dt * .32); nuit += borne(nuitBut - nuit, -dt * 1.6, dt * 1.6); M.meteo(soleil); M.nocturne(nuit); if (G.length) px = G.reduce((s, h) => s + h.x, 0) / G.length + 2; M.centrer(px); fx.anime(d, M.cam); if (st() !== 'pause') camera(dt); tickMots(d); if (combat) placer();
    if (M.lieu.fumees.length && Math.random() < d * 2.4) { const f = M.lieu.fumees[Math.random() * M.lieu.fumees.length | 0]; if (Math.abs(f.x - px) < 18) fx.jette(1, f.x, f.y, f.z, { c: ['#d9d2ea', '#c9c4de'], t: .34, v: .1, h: .9, g: -.25, vie: 2.4, gro: 1.2, dx: .3, fr: .3, sol: -9 }); }
  }
  const finesse = creerFinesse(k => M.affiner(k)); function boucle(t) { if (fini) return; raf = requestAnimationFrame(boucle); if (vis.fige) return; const dt = Math.min(.05, Math.max(0, (t - dernier) / 1000) || .016); finesse.image(t, st() === 'play' && !vis.off); dernier = t; tick(dt); M.rendre(T, dt, px); }

  /* ── Fiches ── */
  const fiche = h => { $('.panneau').innerHTML = `<div class="carte">${h}</div>`; };
  const passee = () => A.reprendre(); let ancienne = null, sur0 = false;
  function intro() {
    ancienne = passee(); etat('intro'); phase('accueil'); sur0 = false; const p = ancienne; if (!p) return nouvelle();
    fiche(`<h2>Ouste !</h2><p>${p.fini ? 'Le Soleil est revenu. Il reste des Ronchons à faire rire !' : `Tu en es au chapitre ${Math.min(5, (p.fait / N | 0) + 1)} : ${CHAPITRES[Math.min(4, p.fait / N | 0)].nom}.`}</p><p class="record">Niveau ${p.niveau} · ${p.calmes} Ronchons calmés</p><div class="go">${bouton('Space', 'Continuer', 'Espace', 1)}${bouton('KeyN', 'Nouvelle aventure', 'N')}</div>`);
  }
  function nouvelle() { sur0 = true; fiche(`<h2>Ouste !</h2><p>Le Soleil a disparu, et tout le monde râle. Pars le chercher, et rends le sourire aux Ronchons.</p>${ancienne ? '<p class="record">La partie en cours sera remplacée.</p>' : best ? `<p class="record">Record : ${best} Ronchons calmés</p>` : ''}<div class="choix">${DUR.map((n, i) => `<button type="button" data-touche="Digit${i + 1}"${i === durete ? ' class="on"' : ''}>${n}</button>`).join('')}</div><div class="go">${bouton('Space', 'Jouer', 'Espace', 1)}${ancienne ? bouton('Escape', 'Retour', 'Échap') : ''}</div>`); }
  function vider() { jeter(R); jeter(anciens); anims = []; for (const v of volants) v.e.remove(); volants.length = 0; $('.anneau').classList.remove('vu'); $('.dialogue').innerHTML = $('.ecran').innerHTML = $('.plaintes').innerHTML = ''; $('.rideau').classList.remove('vu'); acc.cacher(); fx.vide(); an = choix = combat = pg = menu = suite = ordre = garde = null; pret = null; attente = 0; gel = 0; nuit = nuitBut = 0; delete ui.dataset.tour; phrase(''); for (const o of [coffre, etal, vendeur?.b.g]) if (o) o.visible = false; for (const h of Object.values(corps)) Object.assign(h, { cmd: {}, humeur: null, regard: null, cible: null, poste: null, saut: 0, vrille: 0, choc: 0, bond: 0, but: null }); bord(); }
  function installer() { spot = P.ici % N; semerBornes(); const e = etape(P.ici / N | 0, spot); dresser(e, P.ici); former(true); if (e.genre === 'coffre') coffre.ouvre(P.fait > P.ici ? 1 : 0); }
  // lancer la partie ; au premier appel, le bon pays est déjà là
  async function begin(p, direct) {
    vider(); P = p; const id = CHAPITRES[P.ici / N | 0].id, m = await PAYS[id](); if (fini) return; M.ouvrir(m); installer(); haut(); musique ||= creerMusique(); musique.pause(false); etat('play'); soleil = P.fait > P.ici ? 1 : .3; phase('monde'); scene = aventure(direct || (P.fait === 0 && !P.vu[0] ? 'neuf' : null));
  }
  const recommencer = () => { const g = garde; if (g) begin(P, { e: g.e, defi: g.defi }); };
  function pause() { if (st() !== 'play') return; etat('pause'); musique?.pause(true); if (P) A.sauver(P); fiche(`<h2>Pause</h2><p>${garde ? 'Le combat t’attend.' : 'Ton aventure est gardée.'}</p><div class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${garde ? bouton('KeyR', 'Recommencer', 'R') + bouton('KeyS', 'Revenir au sentier', 'S') : ''}${bouton('Escape', 'La Récré', 'Échap')}</div>`); }
  function reprendre() { if (st() !== 'pause') return; etat('play'); musique?.pause(false); }
  const quitter = () => { if (P) { garder(P.calmes); A.sauver(P); } done({ score: P?.calmes || 0 }); };

  /* ── Commandes : clavier, souris et doigt ── */
  function clavier(e) {
    if (e.repeat) return; const k = e.code, s = st(); if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'].includes(k)) e.preventDefault(); const ok = k === 'Space' || k === 'Enter'; if (ok) audio.unlock();
    if (s === 'intro') { if (sur0) { const d = { Digit1: 0, Digit2: 1, Digit3: 2 }[k] ?? (k === 'ArrowLeft' ? Math.max(0, durete - 1) : k === 'ArrowRight' ? Math.min(2, durete + 1) : null); if (d != null) { durete = d; nouvelle(); } else if (ok) begin(A.partieNeuve(durete)); else if (k === 'Escape') ancienne ? intro() : quitter(); } else if (ok) begin(ancienne); else if (k === 'KeyN') nouvelle(); else if (k === 'Escape') quitter(); return; }
    if (s === 'pause') { if (ok) reprendre(); else if (k === 'KeyR' && garde) recommencer(); else if (k === 'KeyS' && garde) begin(P, 'monde'); else if (k === 'Escape') quitter(); return; } if (s === 'end') { if (ok) { etat('play'); suite?.(); } else if (k === 'Escape') quitter(); return; } if (s !== 'play') return;
    if (menu) { if (ok) { if (menu.b?.isConnected) menu.rep = menu.a; } else if (k.startsWith('Arrow')) bouger(k); else if (k === 'Escape' || k === 'KeyP') { const b = LA().find(b => ['fermer', 'retour'].includes(b.dataset.a)); if (b) menu.rep = b.dataset.a; else pause(); } return; }
    if (k === 'Escape' || k === 'KeyP') return pause(); if (suite && ok) return suite(); if (an && ok) return appuyer(); if (ordre === '' && ['Space', 'Enter', 'ArrowLeft', 'ArrowRight', 'KeyE', 'KeyC', 'KeyD'].includes(k)) { if (k === 'KeyC' && P.fait < N) return; ordre = ok ? 'Space' : k; return; } if (!choix) return; const L = vivants(), h = choix.d;
    if (k === 'ArrowUp' || k === 'ArrowDown') { const g = combat.gestes(h).filter(g => combat.peut(h, g)); geste = g[(g.indexOf(geste) + (k === 'ArrowUp' ? 1 : -1) + g.length) % g.length]; son.pas(); boutons(); }
    if (k === 'ArrowLeft' || k === 'ArrowRight') { const o = [...L].sort((a, b) => M.ecran(a.x, 1, a.z)[0] - M.ecran(b.x, 1, b.z)[0]); cible = o[(o.indexOf(cible) + (k === 'ArrowRight' ? 1 : -1) + o.length) % o.length]; son.pas(); boutons(); }
    const n = /^(?:Digit|Numpad)([1-5])$/.exec(k); if (n) { const g = combat.gestes(h)[n[1] - 1]; if (g && combat.peut(h, g)) { if (geste === g) choix.ok(); else { geste = g; son.pas(); boutons(); } } } if (ok) choix.ok();
  }
  function toucher(e) {
    if (st() !== 'play' || e.target.closest('.rond,.maison,[data-touche]')) return; audio.unlock(); if (menu) return; if (suite) return suite(); if (an) return appuyer(); if (!choix) return; const g = e.target.closest('.geste'), p = e.target.closest('.plainte');
    if (e.target.closest('.lancer')) return choix.ok(); if (g) { if (!g.disabled) { if (geste === g.dataset.g) choix.ok(); else { geste = g.dataset.g; son.pas(); boutons(); } } return; } if (e.target.closest('.info')) return; let r = p && R[p.dataset.r];
    if (!r) { let m = 90; for (const q of vivants()) { const [x, y] = M.ecran(...surTete(q, .5)), d = Math.hypot(e.clientX - x, e.clientY - y); if (d < m) { m = d; r = q; } } } if (!r || r.d.pv <= 0) return; if (!vise1()) { if (tousVises()) return choix.ok(); geste = choix.d.base; cible = r; } else if (r === cible) return choix.ok(); else cible = r; son.pas(); boutons();
  }
  const cliquer = e => { const b = e.target.closest('[data-a]'); if (menu && b && !b.disabled) { audio.unlock(); b.blur(); menu.b = b; menu.rep = b.dataset.a; } }, survoler = e => { const b = e.target.closest?.('[data-a]'); if (menu && b && !b.disabled && e.pointerType === 'mouse') surligner(b, false); };
  addEventListener('keydown', clavier); ui.addEventListener('pointerdown', toucher); $('.ecran').addEventListener('click', cliquer); $('.ecran').addEventListener('pointerover', survoler);
  let sens = 0; const tourne = () => { if (!M || !P || !G.length) return; const d = debout(); if (d !== sens) { sens = d; if (st() === 'play' && !combat && ui.dataset.ph === 'monde') former(); } }; addEventListener('resize', tourne);

  /* ── Mise en route ── */
  const pretA = (async () => {
    await document.fonts?.load('800 20px Grandstander').catch(() => { }); await new Promise(r => setTimeout(r, 30)); const s = A.reprendre(); P = s || A.partieNeuve(1); const m = await PAYS[CHAPITRES[P.ici / N | 0].id](); M = creerMonde(root, leger, m); fx = creerEffets(M.S, leger); acc = creerAccessoires(M.S); sens = debout(); spot = P.ici % N; former(true); semerBornes(); for (const h of G) { h.b.anime(.1, {}); h.b.anime(.1, {}); }
    soleil = soleilBut = .9; px = spot * PAS; intro(); preparerMatieres(M.R, M.S, M.cam); raf = requestAnimationFrame(boucle);
  })().catch(e => { console.error(e); $('.charge').textContent = 'Oups, le jeu ne s’ouvre pas ici.'; });

  return {
    etat: st, bilan: () => ({ score: P?.calmes || 0, choix: ['tranquille', 'normal', 'corse'][P?.durete ?? 1], gagne: st() === 'end' }), pause, reprendre, sonNeuf() { musique?.neuf(); },
    destroy() { fini = true; cancelAnimationFrame(raf); removeEventListener('keydown', clavier); removeEventListener('resize', tourne); musique?.arret(); M?.destroy(); ui.remove(); },
    // essais : sim(secondes, adresse) joue tout seul ; vis.fige arrête l'affichage, image() en dessine une ; aller(pays, étape) ouvre une partie toute prête
    dbg: { lieux: Object.keys(PAYS),
      // pour la version Rust : ce qui est commun, puis chaque pays (outils/scene-test/vivant/relever.mjs)
      async releve(lieu) {
        await pretA; vis.fige = true; const c = v => new THREE.Color(v).toArray(); if (lieu) { M.ouvrir(await PAYS[lieu]()); const S = new THREE.Scene(), p = M.pays, A = M.lieu.noms; M.voute.removeFromParent(); S.add(M.g); return { feuilles: false, scenes: { lieu: S }, noms: { decor: M.g, ...A }, plus: { temps: Object.fromEntries(Object.entries(p.TEMPS).map(([k, l]) => [k, l.map(c)])), force: M.F, astre: p.ASTRE || [.55, .34, -1], air: [M.airs()[0], ...M.airs().slice(1).map(c)], fumees: M.lieu.fumees.map(f => [f.x, f.y, f.z]) } }; }
        M.voute.removeFromParent(); M.g.removeFromParent(); for (const h of Object.values(corps)) h.b.g.removeFromParent(); for (const b of bornes) b.removeFromParent(); const cache = g => { g.visible = false; M.S.add(g); return g; }, amis = {}, eux = {}, objets = {};
        for (const [id, H] of Object.entries(HEROS)) { const b = new Bete(H.espece, H.coul, leger); b.anime(.1, {}); cache(b.g); amis[id] = { g: b.g, corps: b.corps, tete: b.tete }; } for (const id of ESPECES) { const r = new Ronchon(id, leger); r.anime(.1, {}); cache(r.g); eux[id] = r.noms; }
        for (const n of acc.sortes) { const o = acc.lot(n)[0]; objets[n] = { g: o, ...o.userData.noms }; } const coffre = acc.coffre(), etal = acc.etal(), borne = acc.borne(); for (const o of [coffre, etal, borne]) cache(o);
        return { feuilles: true, scenes: { jeu: M.S }, cameras: { cam: M.cam }, textures: { notes: ['#e84f9a', '#7a5cf0', '#ff9a2a'].map(q => fx.mot('♪', q)) }, noms: { lampes: M.noms, amis, eux, objets, coffre: { g: coffre, couvercle: coffre.children[1], lueur: coffre.children[2] }, etal, borne: { g: borne, avant: borne.children[1], apres: borne.children[2] }, bulles: acc.bulles, fx: fx.noms }, plus: { mesures: Object.fromEntries(ESPECES.map(id => { const D = new Ronchon(id, true).D; return [id, { haut: D.haut, r: D.r || .55, chef: !!D.chef, vis: D.vis, fl: D.fl?.[3] || 1, fume: D.fume || null, pierre: !!D.pierre }]; })) } };
      },
      vis, pretA, begin, A, get M() { return M; }, get G() { return G; }, get R() { return R; }, get P() { return P; }, get combat() { return combat; }, get phase() { return ui.dataset.ph; }, vue: c.vue, c, soleil(v) { soleil = soleilBut = v; },
      // une partie au début de cette étape, avec le niveau, les amis, les pouvoirs et les objets qu'on aurait
      partie(ch = 0, n = 0, durete = 1) { const p = A.partieNeuve(durete); for (let k = 0; k < ch * N + n; k++) { const e = etape(k / N | 0, k % N); if (e.arrive) A.rejoindre(p, e.arrive); if (e.combat) for (const id of A.gagner(p, e).eleves) { const L = A.proposer(p, id); if (L[0]) A.apprendre(p, id, L[0]); } if (e.butin || e.genre === 'coffre') { const o = A.butin(p, e.c)[0]; if (o) { p.sac.push(o); A.porter(p, OBJETS[o].pour || p.equipe[k % p.equipe.length], o); } } p.fait = p.ici = k + 1; p.vu[k] = 1; } return p; }, aller(ch, n, dur) { return begin(this.partie(ch, n, dur)); },
      sim(s, adresse) { vis.auto = adresse; for (let t = 0; t < s && st() === 'play'; t += 1 / 30) tick(1 / 30); vis.auto = undefined; return { st: st(), ph: ui.dataset.ph, fait: P.fait, niveau: P.niveau, calmes: P.calmes, pv: G.map(h => h.d.pv) }; }, avance(s) { for (let t = 0; t < s; t += 1 / 30) tick(1 / 30); }, image() { M.rendre(T, 1, px); },
      // refait la planche des portraits (img/portraits.webp) : rend une adresse data: en PNG, six têtes par ligne ; les Ronchons y sont deux fois, fâchés puis souriants
      portraits(n = 176) { const k = document.createElement('canvas'), x = k.getContext('2d'), dess = []; k.width = n * 6; k.height = n * 7; for (const joie of [false, true]) for (const id of X.TETES) { const H = HEROS[id]; if (H && joie) continue; const b = H ? new Bete(H.espece, H.coul, false) : new Ronchon(id, false); b.g.position.set(0, 0, 0); b.cl = 9; for (let i = 0; i < 8; i++) b.anime(.1, joie ? { humeur: 'joie' } : {}); b.corps.rotation.z = b.corps.position.y = 0; const v = H ? [0, 1.4, 0] : [0, b.D.vis[0] + b.D.vis[2] * .06, 0]; dess.push(M.portrait(b.g, v, H ? .47 : .6 * b.D.vis[2] * (b.chef ? .95 : 1), H ? { pirouette: '#9fe3c0', biscotte: '#ffc0b0', mousse: '#a9dcff', tempo: '#ffc0e0', comete: '#cfc4ff' }[id] : { faim: '#ffd2b0', ennui: '#d9e8a8', chaud: '#ffc0a0', fatigue: '#d9c2ff', peur: '#b8c4f0' }[RONCHONS[id].besoin])); b.libere(); } return Promise.all(dess.map((u, i) => new Promise(ok => { const m = new Image(); m.onload = () => { x.drawImage(m, i % 6 * n, (i / 6 | 0) * n, n, n); ok(); }; m.src = u; }))).then(() => k.toDataURL('image/png')); } },
  };
}
