// « Ouste » : le déroulement. Accueil, marche sur le sentier, rencontres, combats à tour de rôle, niveaux, fin, pause et interface.
import { E, bouton } from './cadre.js';
import { audio } from './son.js';
import { PI, rnd, mel, doux, borne } from './formes.js';
import { creerMonde } from './monde.js';
import { creerEffets } from './effets.js';
import { creerAccessoires } from './accessoires.js';
import { creerMusique } from './musique.js';
import { Bete } from './betes.js';
import { Ronchon } from './ronchons.js';
import { PAS, chemin, sol } from './lieu.js';
import { HEROIQUES, RONCHONNEURS, FACON } from './gestes.js';
import { GESTES, RONCHONS, BESOINS, RENCONTRES, MAX, BIEN, Combat, equipe, grandir, juger } from './regles.js';

/* ── Dessins de l'interface ── */
const I = {
  rire: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 42C12 22 22 8 41 5c2 17-9 30-25 32z" fill="#ff5f7a"/><path d="M41 5c2 17-9 30-25 32l-3 1C22 28 32 18 41 5z" fill="#ffb347"/><path d="M6 44C14 28 24 17 35 11" fill="none" stroke="#fff6e4" stroke-width="3" stroke-linecap="round"/></svg>',
  gateau: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 25h36l-4 15a4 4 0 0 1-4 3H14a4 4 0 0 1-4-3z" fill="#e8a35a"/><path d="M14 27l2 14M24 27v14M34 27l-2 14" stroke="#c97f3a" stroke-width="2.600" stroke-linecap="round"/><path d="M5 25c0-6 6-7 8-7 1-6 6-8 11-8s10 2 11 8c2 0 8 1 8 7a4 4 0 0 1-7 2 5 5 0 0 1-8 0 5 5 0 0 1-8 0 5 5 0 0 1-8 0 4 4 0 0 1-7-2z" fill="#fff8ee"/><circle cx="24" cy="8" r="5" fill="#ee3a55"/><circle cx="22.300" cy="6.500" r="1.400" fill="#fff"/></svg>',
  eau: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4c8 11 14 18 14 26a14 14 0 0 1-28 0C10 22 16 15 24 4z" fill="#3fb0f5"/><path d="M24 4c8 11 14 18 14 26a14 14 0 0 1-9 13c5-13 0-25-5-39z" fill="#1f8fdf"/><path d="M16.500 29a8 8 0 0 0 5 8" fill="none" stroke="#e4f7ff" stroke-width="3.400" stroke-linecap="round"/></svg>',
  farce: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 43l8-23 14 14z" fill="#ffb52e"/><path d="M12 29l11 11M10 35l7 7" stroke="#ff5f7a" stroke-width="4"/><path d="M22 18c0-6 3-9 1-14M31 26c6 0 9-2 14 0M27 21c4-2 6-6 11-8" fill="none" stroke="#7fdcc8" stroke-width="3.400" stroke-linecap="round"/><circle cx="33" cy="6" r="3" fill="#ff8fc0"/><circle cx="43" cy="17" r="3" fill="#a98aff"/><circle cx="14" cy="10" r="3" fill="#ffd45a"/><circle cx="40" cy="35" r="3" fill="#5cc8ff"/></svg>',
  gouter: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 30h38v11a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill="#ffb3cc"/><path d="M11 17h26v13H11z" fill="#fff0d8"/><path d="M5 30h38v4c-3 4-6 4-8 0-3 4-6 4-8 0-3 4-6 4-8 0-3 4-6 4-8 0-2 3-4 3-6 0zM11 17h26v4c-3 3-5 3-7 0-2 3-4 3-6 0-2 3-4 3-6 0-2 3-5 3-7 0z" fill="#fffaf4"/><path d="M24 15C16 9 18 3 21 3c2 0 3 2 3 3 0-1 1-3 3-3 3 0 5 6-3 12z" fill="#ee3a55"/></svg>',
  bulle: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="18.500" fill="#bfeaff" fill-opacity=".55" stroke="#fff" stroke-width="3"/><path d="M12 21c1-5 4-8 9-9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M36 28c-1 4-4 7-8 8" fill="none" stroke="#ff9fd0" stroke-width="3" stroke-linecap="round"/></svg>',
  etoile: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.9z" stroke-width="2" stroke-linejoin="round"/></svg>',
  coeur: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15.500 2.500 12 2.500 8.300A4.900 4.900 0 0 1 12 6.500a4.900 4.900 0 0 1 9.500 1.800C21.500 12 19 15.500 12 21z"/></svg>',
  bouclier: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500 20.500 5.500v6c0 5-3.500 8.300-8.500 10.300C7 19.800 3.500 16.500 3.500 11.500v-6z"/></svg>',
  poing: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500l2.500 5.700 5.800-2.300-2.300 5.600 5 2.500-5 2.500 2.300 5.600-5.800-2.300L12 22.500l-2.500-3.700-5.800 2.300L6 15.500l-5-2.500 5-2.500-2.300-5.600 5.800 2.300z"/></svg>',
  sourire: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#ffd04a"/><circle cx="8.500" cy="9.800" r="1.500" fill="#5a3412"/><circle cx="15.500" cy="9.800" r="1.500" fill="#5a3412"/><path d="M7 13.500c2 5 8 5 10 0z" fill="#5a3412"/></svg>',
};
// chaque famille de gestes a sa couleur, son signe et son mot : on sait d'un coup d'œil ce qui se passe
const FAMILLE = { un: ['attaque', 'poing', 'Attaque'], tous: ['attaque', 'poing', 'Attaque tous'], gouter: ['soin', 'coeur', 'Soigne'], bulle: ['garde', 'bouclier', 'Protège'] }, famille = g => FAMILLE[g] || FAMILLE[GESTES[g].vise], MENACE = { foncer: 'fonce sur', vapeur: 'souffle sur', colere: 'saute sur' };
const PLAINTE = { faim: 'a faim', ennui: 's’ennuie', chaud: 'a trop chaud' }, CRI = { faim: 'J’ai FAIM !', ennui: 'Pff… je m’ennuie !', chaud: 'J’ai trop CHAUD !' }, FOND = { pirouette: '#9fe3c0', biscotte: '#ffc0b0', mousse: '#a9dcff', piquou: '#e8dca0', bougonnet: '#d9c2ff', bouillotte: '#ffd2a8', ronchon: '#cfd8a8' };
const DECOR = [['pirouette', 'Il pleut de la mauvaise humeur, par ici…'], ['mousse', 'Regardez, le soleil revient !'], ['biscotte', 'J’ai encore plein de tartes. En route !']];

export function start(root, { best, garder, tactile, done }) {
  const P = new URLSearchParams(location.search), leger = tactile, vis = {}, essai = P.has('test');
  const ui = E('jeu ouste', `<div class="charge">Un instant…</div><div class="voile" aria-hidden="true"></div>
    <div class="file" aria-hidden="true"></div><p class="phrase" aria-live="polite"></p><div class="plaintes"></div><div class="mots"></div><div class="anneau"><i></i><b></b></div>
    <div class="bas"><div class="equipe"></div><div class="coin"><div class="etoiles"></div><div class="gestes"></div></div></div><div class="niveau"></div><div class="panneau"></div>`); ui.dataset.st = 'load'; root.append(ui);
  const $ = q => ui.querySelector(q), st = () => ui.dataset.st, etat = v => { ui.dataset.st = v; }, phase = v => { ui.dataset.ph = v; };
  let M, fx, acc, musique = null, fini = false, T = 0, dernier = 0, raf = 0, G = [], R = [], anims = [], scene = null, vue = { nom: 'accueil' }, secousse = 0, gel = 0, soleil = 0, soleilBut = 0, px = 0, combat = null, choix = null, cible = null, geste = null, an = null, spot = 0, calmes = 0, equipeD = equipe(), portraits = {};
  const son = new Proxy({}, { get: (_, k) => (...a) => musique?.son[k](...a) });

  /* ── Acteurs : un corps, une place, un but ── */
  class Acteur {
    constructor(b, d) { Object.assign(this, { b, d, x: 0, z: 0, x0: 0, z0: 0, ry: PI / 2, saut: 0, vrille: 0, but: null, cmd: {}, cible: null, humeur: null }); M.S.add(b.g); }
    pose(x, z) { this.x = this.x0 = x; this.z = this.z0 = z; this.but = null; }
    tick(dt) {
      let vz = 0, ry = this.d.heros ? PI / 2 - .62 : -PI / 2 + .42; if (this.regard != null) ry = this.regard;
      if (this.cible) ry = Math.atan2(this.cible.x - this.x, this.cible.z - this.z); if (this.but) { const { x, z, v } = this.but, dx = x - this.x, dz = z - this.z, l = Math.hypot(dx, dz), p = Math.min(l, v * dt); if (l > .001) { this.x += dx / l * p; this.z += dz / l * p; ry = Math.atan2(dx, dz); vz = v; } if (l - p < .02) this.but = null; }
      let d = ry - this.ry; d -= Math.round(d / 2 / PI) * 2 * PI; this.ry += d * (1 - Math.exp(-dt * 11)); this.b.g.position.set(this.x, hauteur(this.x, this.z), this.z); this.b.g.rotation.y = this.ry + this.vrille;
      if (this.d.heros) { const boude = combat && this.d.pv <= 0; this.b.anime(dt, { vz, saut: this.saut, humeur: boude ? 'triste' : this.humeur, ...(boude ? {} : this.cmd) }); } else this.b.anime(dt, { humeur: this.calme ? 'joie' : 'grogne', vite: vz > 0, fleuri: this.calme, ...this.cmd });
    }
  }
  const hauteur = (x, z) => { const u = (x - 42) / 6; return u > 0 && u < 1 ? .12 + .5 * Math.sin(u * PI) : sol(x, z); }; // le pont
  const vivants = () => R.filter(r => r.d.pv > 0), de = d => [...G, ...R].find(a => a.d === d), aller = (a, x, z, v) => { a.but = { x, z, v }; };

  /* ── Le théâtre offert aux gestes ── */
  const c = {
    get P() { return acc; }, get fx() { return fx; }, son, aller, de, heros: () => G.filter(h => h.d.pv > 0), ronchons: vivants,
    vue(nom, a, b) { vue = { nom, a, b }; }, secoue(v) { secousse = v; }, anime(f) { const a = { f, fin: 0 }; anims.push(a); return a; },
    // celui qui agit, ou qui est visé, vient devant : personne ne le cache ; en rang quand cela touche toute l'équipe
    devant(h) { c.poster(h, spot * PAS - (debout() ? .4 : 1.0), debout() ? 1.4 : 1.25); }, rang(dos) { if (dos) G.forEach((h, i) => c.poster(h, spot * PAS + [-1.2, -2, -2.8][i], [.9, -.1, -1.1][i])); else if (!debout()) G.forEach((h, i) => c.poster(h, spot * PAS + [-1.35, -2.5, -3.65][i], [.5, .35, .5][i])); else G.forEach((h, i) => c.poster(h, spot * PAS + [-1.35, -2.4, -3.45][i], [.5, .35, .5][i])); }, poster(h, x, z) { h.poste ||= [h.x0, h.z0]; h.x0 = x; h.z0 = z; aller(h, x, z, 6.5); }, rompre() { for (const h of G) if (h.poste) { [h.x0, h.z0] = h.poste; h.poste = null; h.regard = null; c.rentrer(h); } },
    rentrer(h) { h.cible = null; aller(h, h.x0, h.z0, 6.5); }, repos(a) { a.cmd = {}; a.cible = null; },
    // place un accessoire dans la patte droite (0), la gauche (1) ou entre les deux (2)
    main(h, i, o, dy = 0, rz = 0) { const [a, b] = h.b.mains, v = i === 2 ? a.clone().add(b).multiplyScalar(.5) : h.b.mains[i].clone(); v.y += h.saut; h.b.g.updateMatrixWorld(); v.applyMatrix4(h.b.g.matrixWorld); o.position.set(v.x, v.y + dy, v.z); o.rotation.set(0, h.ry, rz); },
    // nuage de mauvaise humeur au-dessus d'un héros
    nuage(h, n) { fx.jette(n, h.x, 1.0, h.z + .1, { c: ['#5a5c9a', '#7a7cc0', '#3f4180'], t: .42, v: 1.6, h: 1.2, g: -.3, vie: .9, gro: .8, fr: 3 }); },
    annonce, anneau(cib, duree, genre = 'or') { an = { cib, duree, genre, t: 0, note: null, fini: false, e: null }; phase('anneau'); const q = $('.anneau'); q.className = 'anneau ' + genre; q.querySelector('b').textContent = genre === 'rouge' ? 'Esquive !' : 'Appuie !'; return an; },
  };
  function appuyer() { if (!an || an.e != null) return; an.e = an.t - an.duree; an.note = juger(an.e); if (vis.auto != null) return; noter(); }
  function noter() { const n = an.note, q = $('.anneau'); q.classList.add('n' + n); son.anneau(n); if (n) { const [x, y, z] = tete(an.cib, .55); fx.onde(x, y, z + .3, 2.2, n > 1 ? '#ffe27a' : '#ffffff', 1); mot(an.cib, n > 1 ? 'Parfait !' : 'Bien !', n > 1 ? 'or' : '', innerHeight < 480 ? 165 : 212); } }
  function tickAnneau(dt) {
    if (!an) return; an.t += dt; if (vis.auto != null && an.e == null && an.t >= an.duree) { an.note = Math.random() < vis.auto ? 2 : 0; an.e = 0; noter(); }
    if (!an.fini && ((an.e != null && an.t >= an.duree) || an.t > an.duree + BIEN * .75)) { an.fini = true; if (an.e == null) { an.note = 0; an.e = 9; $('.anneau').classList.add('n0'); son.anneau(0); } }
    const q = $('.anneau'), [x, y] = M.ecran(...tete(an.cib, .55)), k = Math.max(0, an.duree - (an.e != null && an.e < 5 ? Math.min(an.t, an.duree + an.e) : an.t)) / an.duree; q.style.translate = `${x}px ${y}px`; q.firstElementChild.style.scale = 1 + k * 2.1; q.classList.add('vu');
    if (an.fini) { const a = an; an = null; phase('action'); setTimeout(() => { if (an !== a && !an) q.classList.remove('vu'); }, 130); }
  }
  const tete = (a, k = 1) => [a.x, hauteur(a.x, a.z) + a.saut + (a.d.heros ? 1.45 : a.b.haut) * k, a.z];

  /* ── Mots, bulles, annonces ── */
  const volants = [];
  function mot(a, t, cl = '', dy = 0) { const e = E('mot-vol ' + cl, t, 'span'); $('.mots').append(e); volants.push({ e, a, t: 0, dy, vie: 1.15 }); }
  function dire(a, t, sec = 2.2) { const e = E('parole', `<span>${t}</span>`); $('.mots').append(e); volants.push({ e, a, t: 0, vie: sec, parole: 1 }); }
  function annonce(t, cl = '') { const e = E('annonce ' + cl, t); $('.mots').append(e); volants.push({ e, t: 0, vie: 1.7, fixe: 1 }); }
  function tickMots(dt) { for (let i = volants.length; i--;) { const v = volants[i]; v.t += dt; if (v.t > v.vie) { v.e.remove(); volants.splice(i, 1); continue; } if (v.t > v.vie - .25) v.e.classList.add('part'); if (v.fixe) continue; if (v.effet) { const [x, y] = M.ecran(...tete(v.a, 1.08)); v.e.style.transform = `translate(${borne(x, 80, M.w - 80)}px,${borne(y, 172, M.h - 190)}px)`; continue; } const [x, y] = M.ecran(...tete(v.a, v.parole ? 1.12 : .95)); v.e.style.transform = `translate(${borne(x, v.parole ? 110 : 60, M.w - (v.parole ? 110 : 60))}px,${Math.max(v.parole ? 118 : 70, y - (v.parole ? 0 : 46 * (1 - (1 - Math.min(1, v.t)) ** 3)) + v.dy)}px)`; } }

  /* ── Tableau de bord ── */
  const jauge = (d, cl) => `<span class="jauge ${cl}"><i style="width:${d.pv / d.max * 100}%"></i></span>`;
  function bord() {
    $('.equipe').innerHTML = G.map(h => `<div class="ami${combat?.tour === h.d ? ' joue' : ''}${h.d.pv ? '' : ' boude'}${h.d.bulle ? ' protege' : ''}"><img src="${portraits[h.d.id]}" alt=""><div><strong>${h.d.nom}${h.d.pv ? '' : ' boude'}</strong>${jauge(h.d, 'rire')}<small>${h.d.pv || ''}</small></div></div>`).join('');
    if (!combat) return; $('.file').innerHTML = combat.ordre(M.w < 520 ? 5 : 7).map((d, i) => `<span class="${d.heros ? 'a' : 'r'}${!i && !combat.tour ? ' un' : ''}"><img src="${portraits[d.id]}" alt=""></span>`).join(''); if (combat.tour) $('.file').insertAdjacentHTML('afterbegin', `<span class="un ${combat.tour.heros ? 'a' : 'r'}"><img src="${portraits[combat.tour.id]}" alt=""></span>`);
    $('.etoiles').innerHTML = combat.special ? Array.from({ length: MAX }, (_, i) => `<i class="${i < combat.etoiles ? 'on' : ''}">${I.etoile}</i>`).join('') : '';
  }
  function plaintes() {
    $('.plaintes').innerHTML = R.map((r, i) => `<button type="button" class="plainte" data-r="${i}" aria-label="${r.d.nom}, ${PLAINTE[r.d.besoin]}"><span class="besoin">${I[BESOINS[r.d.besoin]]}</span>${jauge(r.d, 'grogne')}</button>`).join('');
  }
  function placer() { const L = $('.plaintes').children; R.forEach((r, i) => { const e = L[i]; if (!e) return; const [x, y] = M.ecran(...tete(r, 1.04)); e.style.transform = `translate(${x}px,${Math.max(r.b.espece === 'ronchon' ? 172 : 150, y)}px)`; e.classList.toggle('vise', !!choix && cible === r && GESTES[geste].vise === 'un'); e.classList.toggle('tous', !!choix && GESTES[geste].vise === 'tous'); e.classList.toggle('fin', r.d.pv <= 0); e.classList.toggle('juste', !!choix && BESOINS[r.d.besoin] === choix.d.genre); }); }
  function boutons() {
    if (!choix) return; const h = choix.d, L = [h.base, ...(combat.special ? [h.special] : [])]; $('.gestes').innerHTML = L.map((g, i) => { const q = GESTES[g], ok = combat.peut(h, g); return `<button type="button" data-g="${g}" class="geste ${q.genre}${geste === g ? ' on' : ''}"${ok ? '' : ' disabled'}><span class="ico">${I[i ? g : q.genre]}</span><span class="txt"><b>${q.nom}</b><small class="${famille(g)[0]}">${I[famille(g)[1]]}${q.cout ? famille(g)[2] : q.dit}${q.cout ? `<u>${Array(q.cout).fill(I.etoile).join('')}</u>` : ''}</small></span></button>`; }).join('');
    const q = GESTES[geste]; phrase(q.vise === 'un' ? `<b>${cible.d.nom}</b> ${PLAINTE[cible.d.besoin]}${BESOINS[cible.d.besoin] === h.genre ? { faim: ' : une tarte !', ennui: ' : fais-le rire !', chaud: ' : rafraîchis-le !' }[cible.d.besoin] : '…'}` : `<b>${q.nom}</b> : ${q.dit.toLowerCase()}`);
  }
  const phrase = t => { const e = $('.phrase'); ui.classList.remove('dit'); if (e.innerHTML !== t || e.classList.contains('fait')) { e.className = 'phrase'; e.innerHTML = t; e.classList.toggle('vu', !!t); } };

  // le bandeau dit qui fait quoi à qui, dans la couleur du geste
  function bandeau(cl, signe, qui, texte, vises = []) { const e = $('.phrase'), f = d => `<img src="${portraits[d.id]}" alt="">`; e.className = 'phrase vu fait ' + cl; ui.classList.add('dit'); e.innerHTML = `${f(qui)}<span class="signe">${I[signe]}</span><span>${texte}</span>${vises.map(f).join('')}`; }
  // un effet se voit au-dessus de celui qui le reçoit : le signe, le nombre, et sa jauge qui bouge
  function effet(a, cl, signe, n, avant) {
    const d = a.d, e = E('effet ' + cl, `<span class="nb">${I[signe]}<b>${n}</b></span>${avant == null ? '' : `<span class="jauge ${d.heros ? 'rire' : 'grogne'}"><u style="width:${avant / d.max * 100}%"></u><i style="width:${avant / d.max * 100}%"></i></span>`}`, 'div'); $('.mots').append(e); volants.push({ e, a, t: 0, vie: 1.5, effet: 1 });
    if (avant != null) { e.offsetWidth; e.querySelector('i').style.width = e.querySelector('u').style.width = d.pv / d.max * 100 + '%'; }
  }
  const voile = cl => { const e = $('.voile'); e.className = 'voile'; e.offsetWidth; e.className = 'voile ' + cl; };

  /* ── Choisir un geste ── */
  function* tourHeros(h) {
    choix = h; geste = h.d.base; const j = vivants().find(r => BESOINS[r.d.besoin] === h.d.genre); cible = j || vivants()[0]; c.vue('choix', h); h.cmd = { mains: null }; h.saut = 0; son.tour(); phase('choix'); boutons(); bord(); let valide = false; choix.ok = () => { valide = true; };
    if (vis.auto != null) { const q = combat.conseil(h.d); geste = q.g; if (q.cible) cible = de(q.cible); yield vis.lent ?? .3; valide = true; } yield () => valide; const g = geste, r = cible; choix = null; phrase(''); phase('action'); son.clic(); { const [cl, signe] = famille(g), q = GESTES[g]; bandeau(cl, signe, h.d, `<b>${q.nom}</b>${q.vise === 'un' ? '' : ' · ' + q.dit.toLowerCase()}`, q.vise === 'un' ? [r.d] : []); if (q.vise === 'amis') { c.vue('equipe'); c.rang(); yield () => G.every(o => !o.but); for (const o of c.heros()) o.regard = .3; } else { c.devant(h); if (g !== 'guili') yield () => !h.but; } }
    yield* HEROIQUES[g](c, h, r, note => { const avant = new Map([...combat.E, ...combat.R].map(d => [d, d.pv])), L = combat.jouer(h.d, g, r?.d, note || 0); effetsHeros(L, avant); }); c.rompre(); phrase(''); bord();
    for (const q of R) if (q.d.pv <= 0 && !q.calme) yield* calmer(q);
  }
  function effetsHeros(L, avant) {
    let soin = 0, garde = 0, juste = 0, coup = 0;
    for (const o of L) {
      const a = de(o.a), y = hauteur(a.x, a.z);
      if (o.soin != null) { soin = 1; effet(a, 'soin', 'coeur', '+' + o.soin, avant.get(o.a)); fx.jette(14, a.x, .3, a.z + .2, { c: ['#7df0a0', '#c8ffd4', '#ffffff'], f: 2, t: .24, v: .7, h: 2.6, g: -.6, vie: 1.3 }); for (let i = 0; i < 2; i++) fx.onde(a.x, y + .08, a.z, 1.6 + i, '#8df5ac'); }
      else if (o.bulle) { garde = 1; effet(a, 'garde', 'bouclier', o.bulle > 1 ? '×2' : '×1'); fx.onde(a.x, y + .08, a.z, 2.2, '#9fe0ff'); }
      else { coup = 1; juste ||= o.juste; effet(a, o.juste ? 'juste' : 'bof', 'poing', '-' + o.d + (o.juste ? '' : ' <em>bof…</em>'), avant.get(o.a)); fx.onde(a.x - a.b.r * .6, a.b.haut * .55, a.z + .4, o.juste ? 3 : 1.6, o.juste ? '#ffe27a' : '#dfe6ff', 1); fx.jette(o.juste ? 16 : 5, a.x - a.b.r * .4, a.b.haut * .6, a.z + .45, { c: o.juste ? ['#ffe27a', '#fff6c8', '#ffb347'] : ['#dfe6ff', '#aab4e0'], f: 2, t: o.juste ? .28 : .18, v: 3.4, h: 2.2, g: 4, vie: .7 }); }
    }
    if (soin) { voile('soin'); son.soin(); } if (garde) { voile('garde'); son.bouclier(); } if (coup) { son.touche(juste); gel = juste ? .1 : .05; secousse = Math.max(secousse, juste ? .06 : .02); musique?.creux(); } majMeteo(); bord(); majJauges();
  }
  const majJauges = () => { const L = $('.plaintes').children; R.forEach((r, i) => { const e = L[i]; if (!e) return; e.querySelector('.jauge i').style.width = r.d.pv / r.d.max * 100 + '%'; }); };
  const majMeteo = () => { if (!combat) return; const t = combat.R.reduce((s, r) => s + r.max, 0), p = combat.R.reduce((s, r) => s + r.pv, 0); soleilBut = mel(1, spot === 0 ? .0 : .08, p / t); };
  // plus rien à râler : il sourit, une fleur lui pousse sur la tête, et il va s'asseoir au bord du chemin
  function* calmer(r) { r.calme = true; r.cmd = {}; calmes++; c.vue('duo', r, r); son.content(); fx.jette(26, r.x, r.b.haut * .7, r.z, { c: ['#ff8fb0', '#ffe27a', '#ffffff', '#a9e8d8'], f: 1, t: .18, v: 2.4, h: 3, g: 3, vie: 1.4 }); fx.jette(9, r.x, r.b.haut, r.z, { c: ['#ffe27a'], f: 2, t: .26, v: 1.4, h: 2, g: 1, vie: 1.3 }); dire(r, r.d.chef ? 'Oh… ça va beaucoup mieux !' : ['Hi hi, merci !', 'Ah, ça fait du bien !', 'Tu es rigolo, toi !'][calmes % 3], 1.9); yield r.d.chef ? 2.2 : 1.25; aller(r, r.x0 + (r.d.chef ? .4 : .7), r.d.chef ? -3.4 : -3 - r.i * .15, 2.6); }

  /* ── Tour d'un Ronchon ── */
  function* tourRonchon(r) {
    bord(); const p = combat.preparer(r.d); if (p.repos) { r.cmd = { humeur: 'etonne' }; c.vue('duo', r, r); mot(r, 'Bouche bée !', 'or'); yield 1.05; c.repos(r); return; }
    const V = p.cibles.map(de), f = FACON[r.d.id]; bandeau('danger', 'poing', r.d, p.colere ? `<b>${r.d.nom}</b> se fâche contre <b>tout le monde</b> !` : `<b>${r.d.nom}</b> ${MENACE[f]} <b>${V[0].d.nom}</b> !`, V.map(v => v.d)); son.alerte(); ui.dataset.tour = 'eux'; if (p.colere) c.rang(debout()); else c.devant(V[0]);
    // ceux qui sont visés sont entourés de rouge, au sol et dans le tableau de bord
    let u = 1; const vise = c.anime(dt => { u += dt; if (u > .38) { u = 0; for (const v of V) fx.onde(v.x, hauteur(v.x, v.z) + .07, v.z, 1.7, '#ff5a48'); } }); G.forEach((h, i) => $('.equipe').children[i]?.classList.toggle('vise', V.includes(h)));
    yield* RONCHONNEURS[f](c, r, V, note => {
      vise.fin = 1; const avant = new Map(combat.E.map(d => [d, d.pv])), L = combat.subir(p, note || 0); let mal = false;
      for (const o of L) {
        const a = de(o.a); if (o.bulle) { effet(a, 'garde', 'bouclier', V.length > 1 ? '' : 'Protégé'); son.pop(); fx.jette(18, a.x, .8, a.z, { c: ['#e6fbff', '#bfeaff'], f: 3, t: .16, v: 2.8, h: 2 }); } else if (o.esquive) { effet(a, 'bien', 'etoile', 'Esquivé !'); son.esquive(); a.bond = .5; }
        else { mal = true; effet(a, 'mal', 'poing', '-' + o.d, avant.get(o.a)); a.choc = .75; fx.onde(a.x + .3, .85, a.z + .4, 2.8, '#ff7a62', 1); fx.jette(14, a.x + .35, .95, a.z + .4, { c: ['#ff7a62', '#ffd2c4', '#ffffff'], f: 2, t: .26, v: 3.2, h: 2.4, g: 4, vie: .7 }); }
      }
      if (mal) { son.choc(p.colere); son.aie(); voile('mal'); gel = .12; secousse = Math.max(secousse, .09); } if (L.some(o => o.boude)) son.boude(); musique?.creux(); bord(); if (!p.colere) c.vue('impact', V[0], r); return L;
    }, p.colere); vise.fin = 1; phrase(''); c.rompre(); delete ui.dataset.tour;
    const n = combat.changer(r.d); if (n) { c.vue('duo', r, r); plaintes(); dire(r, 'Et maintenant… ' + CRI[n].charAt(0).toLowerCase() + CRI[n].slice(1), 1.7); son.grogne(r.d.id); $('.plainte')?.classList.add('neuf'); yield 1.5; }
  }

  /* ── Le chapitre ── */
  // chacun se voit : les rangs suivent la caméra, en biais sur un écran couché, en profondeur sur un écran debout
  const debout = () => M.w < M.h, PLACES = () => debout() ? [[-1.5, 1.25], [-2.45, .2], [-2.55, -1.0]] : [[-1.75, 1.0], [-2.75, -.2], [-3.0, -1.65]], EUX = n => ({ 1: [[2.5, -.3]], 2: debout() ? [[2.2, .5], [2, -1.2]] : [[2.9, .7], [1.75, -1.2]], 3: debout() ? [[2.2, .75], [2.4, -.65], [1.9, -2]] : [[3.15, 1.0], [2.35, -.5], [1.4, -1.9]] })[n];
  function peupler(n) { for (const r of R) if (!r.calme) r.b.g.removeFromParent(); const X = n * PAS, Q = RENCONTRES[n].qui; anciens.push(...R.filter(r => r.calme)); R = Q.map((id, i) => { const r = new Acteur(new Ronchon(id, leger), { ...RONCHONS[id], id }); r.i = i; r.pose(X + EUX(Q.length)[i][0], EUX(Q.length)[i][1]); r.ry = -PI / 2 + .42; return r; }); }
  let anciens = [];
  function* marcher(n) {
    musique?.air('sentier'); phase('marche'); combat = null; c.vue('marche'); phrase(''); const X = n * PAS, v = 4.6; let u = 0, dit = 0; const file = [[0, 0], [-1.15, -.5], [-1.2, .55]]; const x0 = Math.min(...G.map(h => h.x)) + 1.2;
    let x = x0; const fin = X - 2.4; soleilBut = n === 0 ? .1 : 1; while (x < fin) { const dt = yield 0; u += dt; x += v * dt * doux(0, .6, u); const freine = doux(X - 13, X - 5, x); if (n) soleilBut = mel(1, .08, freine); if (freine > .6) musique?.air('dispute'); G.forEach((h, i) => { const q = x + file[i][0], z = chemin(q) + file[i][1]; aller(h, q, z, Math.min(9, Math.hypot(q - h.x, z - h.z) / Math.max(dt, .001))); if (dt > 0) h.but.v = Math.min(9, h.but.v); }); if (!dit && u > 1.2) { dit = 1; const [q, t] = DECOR[n]; dire(G.find(h => h.d.id === q), t, 2.6); } }
    G.forEach((h, i) => { h.x0 = X + PLACES()[i][0]; h.z0 = PLACES()[i][1]; aller(h, h.x0, h.z0, 4); });
  }
  function* rencontre(n) {
    musique?.air('dispute'); spot = n; phase('rencontre'); c.vue('eux'); yield .5; for (const r of R) { r.cmd = { humeur: 'prepare' }; son.grogne(r.d.id); dire(r, r.d.chef ? 'QUI OSE PASSER ? J’ai FAIM !' : CRI[r.d.besoin], r.d.chef ? 2.4 : 1.7); yield r.d.chef ? 2 : 1.05; c.repos(r); } yield () => G.every(h => !h.but); yield .3;
  }
  function* combattre(n) {
    combat = new Combat(equipeD, n); combat.R.forEach((d, i) => { R[i].d = d; }); plaintes(); bord(); majMeteo(); c.vue('large'); annonce(R[0].d.chef ? 'Le Grand Ronchon' : 'Ouste, la mauvaise humeur !'); phase('action'); yield 1.5;
    while (!combat.fini) { const a = de(combat.suivant()); bord(); if (a.d.heros) yield* tourHeros(a); else yield* tourRonchon(a); combat.tour = null; yield .12; } return combat.fini;
  }
  function* victoire(n) {
    phase('victoire'); phrase(''); soleilBut = 1; for (const h of equipeD) if (h.pv <= 0) h.pv = 1; c.vue('victoire'); G.forEach((h, i) => { h.humeur = 'joie'; h.regard = .4; aller(h, n * PAS + [-1.5, -2.5, -3.5][i], [.55, .2, .5][i], 5); }); son.victoire(); annonce(n === 2 ? 'Le soleil est revenu !' : 'Bravo !', 'or'); for (let i = 0; i < 6; i++) { for (const h of G) fx.jette(6, h.x + rnd(-.6, .6), 2.6, h.z, { c: ['#ff6a5a', '#ffd45a', '#4fd0c0', '#ff8fc0'], f: 1, t: .17, v: 1.2, h: 1, g: 2, vie: 1.6, fr: .8 }); yield .32; }
    if (n < 2) { grandir(equipeD); combat = null; phase('niveau'); $('.niveau').innerHTML = `<div class="palier"><h3>Niveau ${equipeD[0].niveau}</h3>${n === 0 ? `<p>Chacun apprend un nouveau geste !</p><ul>${equipeD.map(h => `<li><img src="${portraits[h.id]}" alt=""><span class="ico">${I[h.special]}</span><div><b>${GESTES[h.special].nom}</b><small>${GESTES[h.special].dit}</small></div></li>`).join('')}</ul><p class="astuce">${I.etoile} Les étoiles se gagnent avec les gestes simples.</p>` : `<p>Plus de sourire, plus de force. Le Grand Ronchon n’est plus loin…</p><ul>${equipeD.map(h => `<li><img src="${portraits[h.id]}" alt=""><div><b>${h.nom}</b><small>Sourire ${h.max}, force ${Math.round(h.force)}</small></div></li>`).join('')}</ul>`}<div class="go"><button type="button" class="main" data-touche="Space">En route !${tactile ? '' : ' <kbd>Espace</kbd>'}</button></div></div>`; let ok = false; suite = () => { ok = true; }; if (vis.auto != null) { yield .5; ok = true; } yield () => ok; suite = null; }
    G.forEach(h => { h.humeur = null; h.regard = null; });
  }
  let suite = null;
  function* chapitre() {
    for (let n = depart; n < RENCONTRES.length; n++) { peupler(n); yield* marcher(n); for (; ;) { yield* rencontre(n); const sauve = equipeD.map(h => h.pv), avant = calmes; if ((yield* combattre(n)) === 'gagne') break; phase('boude'); phrase(''); c.vue('victoire'); annonce('Tout le monde boude !'); son.boude(); yield 2.4; equipeD.forEach((h, i) => { h.pv = Math.max(sauve[i], h.max); h.bulle = 0; }); combat = null; calmes = avant; for (const r of R) r.calme = false; peupler(n); G.forEach(h => { h.pose(n * PAS + PLACES()[G.indexOf(h)][0], h.z0); }); soleilBut = .08; annonce('On respire… et on recommence !'); yield 1.2; } yield* victoire(n); }
    fin();
  }
  let depart = 0;
  // moteur des scènes : avance la suite d'étapes, avec le temps qui passe
  let attente = 0, pret = null; function jouerScene(dt) { if (!scene) return; if (pret) { if (!pret()) return; pret = null; } else { attente -= dt; if (attente > 0) return; } for (let i = 0; i < 4; i++) { const s = scene, { value, done: f } = s.next(dt); if (s !== scene) return; if (f) { scene = null; return; } if (typeof value === 'function') { if (!value()) { pret = value; return; } } else { attente = value; return; } } }

  /* ── Caméras ── */
  function camera(dt) {
    const debout = M.w < M.h, X = spot * PAS, { nom, a, b } = vue, B = { fov: 32 }; const g = G.reduce((s, h) => s + h.x, 0) / 3, gz = G.reduce((s, h) => s + h.z, 0) / 3; let v;
    if (nom === 'accueil') v = debout ? { c: [.1, .95, .2], az: .16 + Math.sin(T * .16) * .06, el: .1, l: 3.7, h: 3.4, haut: .1, bas: .42 } : { c: [.1, .95, .1], az: .2 + Math.sin(T * .16) * .06, el: .1, l: 5.9, h: 3.1, dx: .2, haut: .1, bas: .06 };
    else if (nom === 'marche') v = debout ? { c: [g + 1.2, 1.1, gz], az: .5, el: .2, l: 5.4, h: 5, bas: .16, vif: 5 } : { c: [g + 1.8, 1.25, gz - .2], az: .34, el: .15, l: 9, h: 4.1, vif: 5 };
    else if (nom === 'eux') v = { c: [X + 2.1, R[0]?.b.espece === 'ronchon' ? 1.5 : .8, -.3], az: -.62, el: .1, l: debout ? 4.4 : 5.4, h: R[0]?.b.espece === 'ronchon' ? 4.6 : 3.1, haut: .12, bas: debout ? .16 : .06, vif: 2.6 };
    else if (nom === 'choix') v = debout ? { c: [mel(a.x, X, .55), .9, a.z * .4 - .1], az: -1.12, el: .3, l: 4.9, h: 4.6, haut: .16, bas: .28 } : { c: [mel(a.x, X, .72) + .1, 1.05, a.z * .3 - .1], az: -.52, el: .17, l: 7.4, h: 3.7, haut: .12, bas: .17 };
    else if (nom === 'duo') { const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2, H = Math.max(a.d.heros ? 1.5 : a.b.haut, b.b.haut); const L = Math.abs(a.x - b.x); v = { c: [mel(cx, b.x, .1), H * .5, cz], az: debout ? -.8 : -.42, el: .13, l: debout ? Math.max(3.4, L * .75 + 1.7) : Math.max(5.4, L + 2.6), h: H + 1.5, haut: .1, bas: debout ? .2 : .14, vif: 3.4 }; }
    // l'attaquant et sa cible toujours entiers, du même côté que le reste du combat ; puis on se rapproche de celui qui est touché
    else if (nom === 'danger') { const L = Math.abs(a.x0 - b.x0) + .6 + b.b.r, gros = b.b.haut > 2; v = debout ? { c: [mel(a.x0, b.x0, .5), gros ? 1.3 : .9, (a.z0 + b.z0) / 2], az: -.98, el: .28, l: L * .62 + 1.7, h: gros ? 5 : 4, haut: .2, bas: .26, vif: 3 } : { c: [mel(a.x0, b.x0, .5) + (b.b.r - .5) * .5, gros ? 1.35 : .95, (a.z0 + b.z0) / 2], az: -.16, el: .17, l: L + 2, h: gros ? 4.4 : 3.3, haut: .16, bas: .17, vif: 3 }; }
    else if (nom === 'impact') v = debout ? { c: [a.x0 + .5, .95, a.z0], az: -.6, el: .2, l: 3.4, h: 3.4, haut: .22, bas: .26, vif: 6 } : { c: [a.x0 + .7, .95, a.z0], az: -.1, el: .14, l: 5, h: 2.9, haut: .2, bas: .18, vif: 6 };
    else if (nom === 'colere') v = debout ? { c: [X - .2, 1.5, -.3], az: -.98, el: .28, l: 5.4, h: 6, haut: .16, bas: .24, vif: 3 } : { c: [X - .1, 1.5, -.3], az: -.16, el: .16, l: 9, h: 5, haut: .12, bas: .15, vif: 3 };
    else if (nom === 'equipe') v = { c: [X - 2.45, .95, .3], az: debout ? .2 : .26, el: .12, l: debout ? 3.7 : 5.4, h: 3.5, haut: .1, bas: debout ? .2 : .14, vif: 3 };
    else if (nom === 'victoire') v = { c: [X - 2.4, .95, -.2], az: .34, el: .09, l: debout ? 4.2 : 5.2, h: 3.5, haut: .14, bas: debout ? .24 : .08, vif: 2.6 };
    else if (nom === 'fin') v = debout ? { c: [X - .2, 1.3, -.6], az: .38 + Math.sin(T * .14) * .05, el: .1, l: 6.2, h: 4.8, bas: .42, haut: .05, vif: 1.6 } : { c: [X - .2, 1.45, -.8], az: .36 + Math.sin(T * .14) * .05, el: .09, l: 9.6, h: 4.9, dx: .19, vif: 1.6 };
    else v = debout ? { c: [X - .1, 1, -.3], az: -1.12, el: .3, l: 4.8, h: 5.2, haut: .16, bas: .28 } : { c: [X, 1.15, -.3], az: -.4, el: .16, l: 8.2, h: 4.3, haut: .12, bas: .16 };
    if (R[0]?.b.espece === 'ronchon' && ['large', 'choix'].includes(nom)) { v.h += 1.1; v.c[1] += .4; } secousse *= Math.exp(-dt * 7); M.cadrer({ ...B, ...v, sec: secousse }, dt);
  }

  /* ── Une image ── */
  function tick(dt) {
    T += dt; const joue = st() === 'play', d = st() === 'pause' || gel > 0 ? 0 : dt; gel -= dt; if (joue) { jouerScene(d); for (const a of [...anims]) if (a.fin || a.f(d) || a.fin) anims.splice(anims.indexOf(a), 1); tickAnneau(d); }
    for (const h of G) { if (h.bond > 0) { h.bond -= d; h.saut = Math.max(0, Math.sin((1 - h.bond / .5) * PI)) * .95; if (h.bond <= 0) h.saut = 0; } if (h.choc > 0) { h.choc -= d; const k = Math.max(0, h.choc / .75); h.cmd = k ? { humeur: 'sonne', penche: [Math.sin(k * 22) * .1 * k, -.3 * k] } : {}; if (!h.but) h.x = h.x0 - Math.sin(Math.min(1, k * 1.1) * PI) * .4; } }
    if (d) for (const a of [...G, ...R, ...anciens]) a.tick(d); acc.bulles.forEach((o, i) => { const h = G[i]; if (!h) return; const on = combat && h.d.bulle > 0 && h.d.pv > 0, s = o.userData.s = mel(o.userData.s || 0, on ? 1 : 0, 1 - Math.exp(-dt * 9)); o.visible = s > .02; o.scale.setScalar(.92 * s); o.position.set(h.x, .82 + h.saut + Math.sin(T * 1.6 + i) * .04, h.z); });
    soleil += borne(soleilBut - soleil, -dt * .4, dt * .32); M.meteo(soleil); px = G.reduce((s, h) => s + h.x, 0) / 3 + 2; M.centrer(px); fx.anime(d, M.cam); if (joue || st() !== 'pause') camera(dt); tickMots(d); if (combat) placer();
    if (Math.random() < d * 2.4) { const f = M.lieu.fumees[Math.random() * M.lieu.fumees.length | 0]; if (Math.abs(f.x - px) < 18) fx.jette(1, f.x, f.y, f.z, { c: ['#d9d2ea', '#c9c4de'], t: .34, v: .1, h: .9, g: -.25, vie: 2.4, gro: 1.2, dx: .3, fr: .3, sol: -9 }); }
  }
  let lent = 0; function boucle(t) { if (fini) return; raf = requestAnimationFrame(boucle); if (vis.fige) return; const dt = Math.min(.05, (t - dernier) / 1000 || .016); if (st() === 'play' && !vis.off) { lent = (t - dernier) > 30 ? lent + 1 : Math.max(0, lent - .5); if (lent > 70) { M.moins(); lent = 0; } } dernier = t; tick(dt); M.rendre(T, dt, px); }

  /* ── Fiches ── */
  const fiche = h => { $('.panneau').innerHTML = `<div class="carte">${h}</div>`; };
  function intro() { etat('intro'); phase('accueil'); fiche(`<h2>Ouste !</h2><p>Les Ronchons râlent, et le soleil est parti. Trouve ce qui les fera sourire, chacun son tour.</p>${best ? `<p class="record">Record : ${best} Ronchons calmés</p>` : ''}<div class="go">${bouton('Space', 'Jouer', 'Espace', 1)}</div>`); }
  function placerDepart() { equipeD = equipe(); G.forEach((h, i) => { h.d = equipeD[i]; h.humeur = null; h.regard = null; h.poste = null; h.cmd = {}; h.saut = h.vrille = 0; h.cible = null; h.pose(...[[-.95, .35], [0, -.25], [1.05, .3]][i]); h.regard = [.42, .2, -.02][i]; }); }
  function begin(n = 0) {
    for (const r of [...R, ...anciens]) r.b.libere?.() ?? r.b.g.removeFromParent(); R = []; anciens = []; anims = []; for (const v of volants) v.e.remove(); volants.length = 0; $('.anneau').classList.remove('vu'); for (const k of ['plume', 'tarte', 'seau', 'gateau']) acc[k].visible = false; fx.vide(); an = choix = combat = null; pret = null; attente = 0; calmes = 0; suite = null; gel = 0; delete ui.dataset.tour; spot = n; depart = n; placerDepart(); for (let i = 0; i < n; i++) grandir(equipeD);
    G.forEach(h => { h.regard = null; if (n) { h.x += (n - 1) * PAS + 6; h.z = chemin(h.x) + h.z; } else h.x -= 12; }); if (!n) G.forEach(h => { h.z = chemin(h.x) + h.z0 * .8; }); soleil = n ? .9 : .1; bord(); scene = chapitre(); etat('play'); musique ||= creerMusique(); musique.pause(false); musique.air('sentier');
  }
  function fin() { garder(calmes); etat('end'); phase('fin'); combat = null; c.vue('fin'); G.forEach((h, i) => { h.humeur = 'joie'; h.regard = .4; h.pose(2 * PAS + [-1.7, -.6, .5][i], [.5, -.1, .55][i]); }); for (const r of R) { r.pose(2 * PAS - .5, -2.7); r.regard = .3; } musique?.air('sentier'); fiche(`<h2 class="long">Le Val a retrouvé le soleil !</h2><p>${calmes > 1 ? calmes + " Ronchons ont" : "Le Grand Ronchon a"} le sourire, et une fleur sur la tête.</p><div class="go">${bouton('KeyR', 'Rejouer', 'R', 1)}${bouton('Escape', 'La Récré', 'Échap')}</div>`); }
  function pause() { if (st() !== 'play') return; etat('pause'); musique?.pause(true); fiche(`<h2>Pause</h2><div class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${bouton('KeyR', 'Recommencer', 'R')}${bouton('Escape', 'La Récré', 'Échap')}</div>`); }
  function reprendre() { if (st() !== 'pause') return; etat('play'); musique?.pause(false); }
  const quitter = () => { garder(calmes); done({ score: calmes }); };

  /* ── Commandes : clavier, souris et doigt ── */
  function clavier(e) {
    if (e.repeat) return; const k = e.code, s = st(); if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'].includes(k)) e.preventDefault(); const ok = k === 'Space' || k === 'Enter'; if (ok) audio.unlock();
    if (s === 'intro') { if (ok) begin(depuis); else if (k === 'Escape') quitter(); return; } if (s === 'pause') { if (ok) reprendre(); else if (k === 'KeyR') begin(0); else if (k === 'Escape') quitter(); return; } if (s === 'end') { if (ok || k === 'KeyR') begin(0); else if (k === 'Escape') quitter(); return; } if (s !== 'play') return;
    if (k === 'Escape' || k === 'KeyP') return pause(); if (suite && ok) return suite(); if (an && ok) return appuyer(); if (!choix) return; const L = vivants(), h = choix.d;
    if (k === 'ArrowLeft' || k === 'ArrowRight') { const o = [...L].sort((a, b) => M.ecran(a.x, 1, a.z)[0] - M.ecran(b.x, 1, b.z)[0]); cible = o[(o.indexOf(cible) + (k === 'ArrowRight' ? 1 : -1) + o.length) % o.length]; son.clic(); boutons(); }
    if ((k === 'ArrowUp' || k === 'ArrowDown') && combat.special) { const n = geste === h.base ? h.special : h.base; if (combat.peut(h, n)) { geste = n; son.clic(); boutons(); } } if (k === 'Digit1' || k === 'Digit2') { const n = k === 'Digit1' ? h.base : h.special; if (combat.peut(h, n)) { geste = n; choix.ok(); } } if (ok) choix.ok();
  }
  function toucher(e) {
    if (st() !== 'play' || e.target.closest('.rond,.maison')) return; audio.unlock(); if (an) return appuyer(); if (!choix) return; const g = e.target.closest('.geste'), p = e.target.closest('.plainte'); if (g) { if (!g.disabled) { geste = g.dataset.g; choix.ok(); } return; } let r = p && R[p.dataset.r];
    if (!r) { let m = 90; for (const q of vivants()) { const [x, y] = M.ecran(...tete(q, .5)), d = Math.hypot(e.clientX - x, e.clientY - y); if (d < m) { m = d; r = q; } } } if (r && r.d.pv > 0 && r !== cible) { cible = r; if (GESTES[geste].vise !== 'un') geste = choix.d.base; son.clic(); boutons(); }
  }
  addEventListener('keydown', clavier); ui.addEventListener('pointerdown', toucher); const depuis = essai ? borne(+P.get('rencontre') || 0, 0, 2) : 0;

  /* ── Mise en route ── */
  const pretA = (async () => {
    await document.fonts?.load('800 20px Grandstander').catch(() => { }); await new Promise(r => setTimeout(r, 30)); M = creerMonde(root, leger); fx = creerEffets(M.S, leger); acc = creerAccessoires(M.S); G = equipeD.map(d => new Acteur(new Bete(d.espece, d.coul, leger), d)); placerDepart(); await new Promise(r => setTimeout(r, 0));
    for (const h of G) { h.b.anime(.1, {}); h.b.anime(.1, {}); h.b.g.position.set(0, 0, 0); h.b.g.rotation.y = 0; portraits[h.d.id] = M.portrait(h.b.g, [0, 1.28, 0], .52, FOND[h.d.id]); } for (const id in RONCHONS) { const b = new Ronchon(id, true); b.anime(.3, {}); b.anime(.3, {}); portraits[id] = M.portrait(b.g, [0, b.D.vis[0] + (id === 'ronchon' ? .15 : .1), 0], id === 'ronchon' ? 1.15 : .62, FOND[id]); b.g.removeFromParent(); }
    soleil = soleilBut = .9; px = 2; intro(); if (essai && P.has('direct')) begin(depuis); raf = requestAnimationFrame(boucle);
  })().catch(e => { console.error(e); $('.charge').textContent = 'Oups, le jeu ne s’ouvre pas ici.'; });

  return {
    etat: st, bilan: () => ({ score: calmes, gagne: st() === 'end' }), pause, reprendre, sonNeuf() { musique?.neuf(); },
    destroy() { fini = true; cancelAnimationFrame(raf); removeEventListener('keydown', clavier); musique?.arret(); M?.destroy(); ui.remove(); },
    // essais : sim(secondes, adresse) joue tout seul ; vis.fige arrête l'affichage, image() en dessine une
    dbg: { vis, pretA, begin, get M() { return M; }, get G() { return G; }, get R() { return R; }, get combat() { return combat; }, get equipe() { return equipeD; }, get phase() { return ui.dataset.ph; }, vue: c.vue, soleil(v) { soleil = soleilBut = v; }, appuyer, get c() { return c; },
      sim(s, adresse) { vis.auto = adresse; for (let t = 0; t < s && st() === 'play'; t += 1 / 30) tick(1 / 30); vis.auto = undefined; return { st: st(), ph: ui.dataset.ph, spot, calmes, pv: equipeD.map(h => h.pv) }; }, avance(s) { for (let t = 0; t < s; t += 1 / 30) tick(1 / 30); }, image() { M.rendre(T, 1, px); } },
  };
}
