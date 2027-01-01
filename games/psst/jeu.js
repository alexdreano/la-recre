// « Psst » : le grenier aux énigmes. Cinq lueurs à délivrer par coffre ; chaque énigme est tirée au hasard.
// Règles, gestes, mise en scène et image viennent de rust/ (source : outils/scene-test/psst). Ici : fiches, titres, indices, touches, doigt, sons.
import { audio, lire, ecrire } from './son.js';
import { E as div, bouton } from './cadre.js';
import { creerBruits } from './bruits.js';
import { creerMusique } from './musique.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';

const ETOILE = '<svg viewBox="0 0 24 24"><path d="M12 3l2.700 5.700 6.200.800-4.600 4.300 1.200 6.200L12 17l-5.500 3 1.200-6.200L3.100 9.500l6.200-.800z"/></svg>', AMP = '<svg viewBox="0 0 24 24"><path class="v" d="M12 3a6.500 6.500 0 0 0-3.800 11.800c.6.5.8 1.200.8 2.200h6c0-1 .2-1.700.8-2.200A6.500 6.500 0 0 0 12 3z"/><path d="M12 3a6.500 6.500 0 0 0-3.800 11.800c.6.500.8 1.200.8 2.200h6c0-1 .2-1.700.8-2.200A6.500 6.500 0 0 0 12 3zM10 20.500h4"/></svg>', REFAIRE = '<svg viewBox="0 0 24 24"><path d="M5 12a7.200 7.200 0 1 1 2.300 5.300M5 18v-5.500h5.500" transform="matrix(1 0 0 -1 0 24)"/></svg>', ROT = d => `<svg viewBox="0 0 24 24"><path d="M5 13a7 7 0 1 0 3-6.500M8.500 2.500L7.600 7l4.600.8"${d > 0 ? '' : ' transform="matrix(-1 0 0 1 24 0)"'}/></svg>`;
const MAIN = '<svg viewBox="0 0 48 56"><path d="M17 5.500c3 0 4.600 2.200 4.600 5v13.300l1.200-.1c.7-2.100 2.300-3 4.200-2.800 1.900.1 3.200 1.200 3.600 2.900 1-1 2.300-1.400 3.800-1.100 1.700.3 2.800 1.500 3.100 3.200 3.500-.9 5.900 1 5.900 4.600v7.200c0 8.300-5.200 13.800-13.300 13.800h-4c-5 0-8.300-2-11-6.100L6.900 33.200c-1.500-2.400-1-4.800 1-6.100 1.700-1.100 3.500-.7 5 .9V10.500c0-2.800 1.600-5 4.100-5z" fill="#fffaf0" stroke="#3a2350" stroke-width="2.600" stroke-linejoin="round"/></svg>';
const TEINTES = ['#ffd166', '#7fe8d0', '#ff9fc0', '#a9c8ff', '#c8f07a'], NB = 5, SURPRISES = 8, s1 = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
// le titre de chaque énigme et ses deux indices ; « silence » en a deux jeux : le son est à rallumer, ou à couper
const TEXTES = {
  ombre: ["L'ombre bavarde", ["Cette sculpture a une drôle d'ombre…","Fais-la tourner : le mur affiche un chiffre, puis un autre."]],
  aimant: ["La clé sous la vitre", ["La clé est en fer. Quel objet pourrait l'attirer ?","Pose l'aimant sur la vitre, au-dessus de la clé, et guide-la dans les couloirs."]],
  glace: ["La clé gelée", ["La clé est prise dans la glace. Il faudrait de la chaleur…","Un des trois boutons allume le réchaud. Qu'est-ce qu'on pourrait y poser ?"]],
  miroirs: ["Le rayon perdu", ["Un socle est vide… et touche les miroirs, pour voir.","Suis le rayon depuis la lampe : chaque miroir le renvoie sur le côté, jusqu'au cristal."]],
  melodie: ["La chanson de l'oiseau", ["L'oiseau a une clé dans le dos. Remonte-le !","Chaque signe qu'il chante est dessiné sur une clochette. Joue-les dans le même ordre."]],
  balance: ["Les poids plume", ["Il faut que les deux plateaux soient à la même hauteur.","Pèse chaque animal, un par un : les plus lourds ne sont pas les plus gros !"]],
  engrenages: ["La mécanique", ["Tourne la manivelle : le mouvement doit aller jusqu'au bout.","Les dents doivent se toucher sans se serrer. Essaie chaque roue sur chaque axe : une seule est de trop."]],
  verres: ["La fontaine", ["La balance veut une carafe avec juste assez d'eau : regarde les traits.","Verse une carafe dans l'autre : ce qui reste au fond est une nouvelle mesure. La plante boit ce qui est en trop."]],
  image: ["La photo déchirée", ["Recolle la photo : glisse un morceau pour le déplacer, touche-le pour le tourner.","Les pots de la photo sont ceux de la table… mais pas dans le même ordre."]],
  empreintes: ["Qui marche là ?", ["Il fait bien sombre. La lampe a perdu sa pile.","Promène la lampe sur la table : quelqu'un a laissé des traces. Où s'arrêtent-elles ?"]],
  graine: ["La graine de lune", ["C'est haut… Il faudrait quelque chose qui pousse.","Une graine a besoin d'eau et de lumière. Si la plante est trop petite, touche le pot et essaie une autre graine."]],
  toboggan: ["La bille qui descend", ["Touche la bille pour la lâcher, et les planches pour les pencher.","Pars du panier et remonte : quelles planches y mènent ? Celles qui ont des vis ne bougent pas."]],
  cameleon: ["Le caméléon caché", ["Tiens, un coin de table qui cligne des yeux… Touche-le.","Verse les encres dans la bassine pour obtenir sa couleur. Les taches de son dos disent combien de gouttes."]],
  cadran: ["L'heure de l'ombre", ["Tourne l'aiguille de l'horloge : le temps passe !","La nuit, une pierre brille. Le jour, pose l'ombre du bâton dessus."]],
  ficelles: ["Les ficelles", ["Deux ficelles ouvrent la cage. Les autres… surprise !","Pars de la cage et suis la ficelle avec le doigt, jusqu'à son anneau."]],
  blocs: ["Ça coince !", ["Fais glisser les blocs de bois. Le petit tiroir de la lueur doit sortir à droite.","Libère le passage à droite de la lueur, en commençant par le bloc le plus gênant."]],
  ampoule: ["Il fait tout noir", ["La lampe est débranchée. Et il lui manque quelque chose, non ?","Une ampoule ? Tu en vois une depuis le début… mais pas sur la table. Regarde les bords de l'écran !"]],
  silence: ["Quel boucan !", ["Trop de silence : la lueur s'est endormie.","Le gramophone n'a plus de bouton. Mais le même dessin se trouve en haut de l'écran…"], ["Trop de bruit ! La lueur se cache dans sa coquille.","Le gramophone n'a plus de bouton. Mais le même dessin se trouve en haut de l'écran…"]],
  penche: ["Sens dessus dessous", ["La bille ne veut pas bouger… et si c'était l'image qui bougeait ?","Fais tourner toute l'image avec les flèches des coins. La bille tombe toujours vers le bas."]],
  patience: ["Ne touche à rien", ["Elle est très timide. Un geste, et hop, elle rentre !","Le gros bouton est tentant… mais le secret est de ne rien faire du tout."]],
}, TOTAL = Object.keys(TEXTES).length, DIRES = { attends: 'Attends un peu…', ainsi: 'Comme ça !' }, PHASES = ['accueil', 'coffre', 'entree', 'jeu', 'gagne', 'sort', 'finale'], COTES = ['', 'grab', 'grabbing'];
export const preparer = async (root, tactile) => { const densite = tactile ? 1.75 : 2, s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite }); return (r, o) => start(r, o, s, densite); };

function start(root, { garder, tactile, done }, { moteur, toile }, densite) {
  const Q = new URLSearchParams(location.search), ui = div('jeu psst', `<div class="p-tab"><span class="capsule p-et">${TEINTES.map(c => `<i style="--c:${c}">${ETOILE}</i>`).join('')}</span></div><div class="capsule p-surp">${ETOILE}<span></span></div><div class="p-titre"></div><div class="p-psst">Psst…</div><button type="button" class="p-tourne g" aria-label="Tourner l'image à gauche">${ROT(1)}</button><button type="button" class="p-tourne d" aria-label="Tourner l'image à droite">${ROT(-1)}</button><div class="p-outils"><button type="button" class="refaire" aria-label="Recommencer l'énigme">${REFAIRE}</button><button type="button" class="ampoule" aria-label="Indice">${AMP}<b><i></i><i></i><i></i></b></button></div><div class="p-mot" role="status"></div><div class="p-main">${MAIN}</div><div class="iris p-iris"></div><div class="panneau"></div>`);
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), mot = $('.p-mot'), titre = $('.p-titre'), psst = $('.p-psst'), iris = $('.p-iris'), main = $('.p-main'), bInd = $('.ampoule'), bRef = $('.refaire'), etL = [...ui.querySelectorAll('.p-et i')], surp = $('.p-surp');
  // écran, phase, lueurs dans le coffre, indices demandés, énigmes de la partie, force de la musique, la main : là, x, y, appuyée ; curseur, un indice s'offre, l'image se penche, l'ampoule se prend, énigme, objet tenu
  let st = 'load', T = moteur.tableau(), G = {}, over = false, motT = 0, niveau = -1, sonAvant = null, compte = 0, doigt = null; const vis = {}, mus = creerMusique(), son = creerBruits(), setSt = s => { st = s; ui.dataset.st = s; };
  const dire = (t, d = 7) => { mot.textContent = t; mot.classList.toggle('vu', !!t); motT = t ? d : 0; }, rejouer = e => { e.classList.remove('vu'); void e.offsetWidth; e.classList.add('vu'); };

  /* ── Fiches ── */
  const fiche = h => { panel.innerHTML = `<div class="carte">${h}</div>`; }, serie = n => `<div class="p-serie">${TEINTES.map((c, i) => `<i style="--c:${c}"${i < n ? ' class="on"' : ''}>${ETOILE}</i>`).join('')}</div>`, lus = () => G.boite?.n || 0;
  const record = () => G.resolues?.length ? `<p class="record">${s1(G.resolues.length, 'énigme')} sur ${TOTAL}${G.coffres ? ` · ${s1(G.coffres, 'coffre')}` : ''}${G.surprises.length ? ` · ${s1(G.surprises.length, 'surprise')}` : ''}</p>` : '';
  const FICHES = {
    intro() { const n = lus(); fiche(`<h2>Psst</h2><p>${n ? `Le coffre attend encore ${s1(NB - n, 'lueur')}.` : G.coffres ? 'Tiens, un autre coffre chuchote…' : 'Quelqu\'un chuchote dans ce coffre. Délivre cinq lueurs pour l\'ouvrir !'}</p>${n ? serie(n) : ''}${tactile ? '' : '<dl class="p-regle"><dt><kbd>Souris</kbd></dt><dd>attrape, tourne, touche</dd><dt><kbd>← ↑ ↓ →</kbd> <kbd>Espace</kbd></dt><dd>choisis, puis attrape ou touche</dd><dt><kbd>I</kbd></dt><dd>un indice</dd></dl>'}${record()}<div class="go">${bouton('Space', 'Jouer', 'Espace', true)}${bouton('Escape', 'La Récré', 'Échap')}</div>`); },
    play() { panel.innerHTML = ''; }, pause() { fiche(`<h2>Pause</h2>${serie(lus())}<div class="go">${bouton('Space', 'Reprendre', 'Espace', true)}${bouton('KeyR', 'Recommencer', 'R')}${bouton('Escape', 'La Récré', 'Échap')}</div>`); },
    end(i) { fiche(`<h2 class="phrase">${['La lune dormait là\u00a0!', 'Une comète cachée\u00a0!', 'Un nuage tout doux\u00a0!', 'Le soleil se lève\u00a0!'][i]}</h2><p>${i === 3 ? (G.coffres === 4 ? 'Le ciel est au complet. C\'est toi qui l\'as réveillé.' : 'Et voilà le matin, encore une fois.') : 'Le ciel l\'attendait. Mais… psst… un autre coffre chuchote.'}</p>${serie(5)}${record()}<div class="go">${bouton('Space', 'Rejouer', 'Espace', true)}${bouton('Escape', 'La Récré', 'Échap')}</div>`); },
  };

  /* ── Ce que le moteur raconte ── */
  const rendreSon = () => { if (sonAvant !== null && audio.mode !== sonAvant) audio.regler(sonAvant); sonAvant = null; };
  const FAITS = {
    son: (n, ...a) => son.jouer(n, ...a), etat(s, i) { setSt(s); FICHES[s](i); }, iris(ouvre) { iris.className = `iris p-iris ${ouvre ? 'ouvre' : 'ferme'}`; }, interlude: oui => ui.classList.toggle('interlude', !!oui), air: i => mus.air(i),
    titre(id) { titre.textContent = TEXTES[id][0]; rejouer(titre); }, etoiles: (n, neuf) => etL.forEach((e, i) => { e.className = i < n ? 'on' + (neuf && i === n - 1 ? ' neuf' : '') : i === n ? 'la' : ''; }),
    mot: () => dire(''), dire: (k, d) => dire(DIRES[k], d), indice: (id, n, muet) => dire(TEXTES[id][1 + (muet && TEXTES[id][2] ? 1 : 0)][n], 9), abrege: t => { if (motT > 0) motT = Math.min(motT, t); },
    psst(x, y) { psst.style.left = x + 'px'; psst.style.top = y + 'px'; rejouer(psst); }, surprise(n) { surp.lastElementChild.textContent = `Surprise ${n}/${SURPRISES}`; surp.classList.add('vu'); setTimeout(() => surp.classList.remove('vu'), 2600); },
    carnet(t) { G = JSON.parse(t); ecrire('psst:carnet', t); garder(G.resolues.length); }, creux: oui => bInd.classList.toggle('creux', !!oui), silence(q) { if (q > 0) sonAvant = audio.mode; else if (q < 0) sonAvant = null; else rendreSon(); }, 'bouton-son': () => document.querySelector('.son')?.click(),
  };
  function ecouter() { for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x); T = moteur.tableau(); }
  const faire = (n, ...a) => { moteur[n](...a); ecouter(); };
  // où sont, dans la page, les boutons dont une énigme se sert
  function reperer() { const c = root.getBoundingClientRect(), p = (e, k = .5) => { const r = e?.getBoundingClientRect(); return r ? [r.left - c.left + r.width / 2, r.top - c.top + r.height * k] : [0, 0]; }; moteur.reperes(new Float64Array([...p(document.querySelector('.son')), ...p($('.p-tourne.g')), ...p($('.p-tourne.d')), ...p(bInd, .84)])); }
  function image(dt) {
    if (compte++ % 15 === 0) reperer(); moteur.muet(!!audio.mode); moteur.avancer(dt, 0); ecouter(); if (motT > 0 && (motT -= dt) <= 0) dire('');
    if (T[3] !== niveau) { niveau = T[3]; bInd.querySelectorAll('i').forEach((e, i) => e.classList.toggle('on', i < niveau)); } bInd.classList.toggle('appel', !!T[11]); ui.classList.toggle('penche-la', !!T[12]); main.classList.toggle('vu', !!T[6]); if (T[6]) { main.style.transform = `translate(${T[7]}px,${T[8]}px)`; main.classList.toggle('bas', !!T[9]); } root.style.cursor = COTES[T[10]]; mus.vivre(st, T[5]);
  }

  /* ── Souris et doigt ── */
  const pos = e => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, tenir = e => { doigt = e.pointerId; try { root.setPointerCapture(doigt); } catch { /* le doigt est déjà levé */ } };
  const bas = e => { if (st !== 'play' || e.target.tagName !== 'CANVAS' || doigt !== null || e.button) return; tenir(e); faire('appuyer', ...pos(e)); e.preventDefault(); };
  const bouge = e => {
    if (aid === e.pointerId && Math.hypot(e.clientX - ax, e.clientY - ay) >= 9) { aid = null; bInd.traine = true; setTimeout(() => { bInd.traine = false; }, 1500); tenir(e); faire('ampoule', ...pos(e)); }
    if (st !== 'play' || (doigt !== null && e.pointerId !== doigt)) return; faire('glisser', ...pos(e), e.movementX || 0, e.movementY || 0, doigt === null && e.pointerType === 'mouse' && e.target.tagName === 'CANVAS');
  };
  const haut = e => { aid = null; if (e.pointerId !== doigt) return; doigt = null; faire('relever', e.type === 'pointercancel', e.pointerType === 'mouse'); };
  // l'ampoule des indices est une vraie ampoule : dans une certaine énigme, on peut la prendre
  let ax = 0, ay = 0, aid = null; bInd.addEventListener('pointerdown', e => { if (!T[13]) return; aid = e.pointerId; ax = e.clientX; ay = e.clientY; });
  root.addEventListener('pointerdown', bas); addEventListener('pointermove', bouge); addEventListener('pointerup', haut); addEventListener('pointercancel', haut);
  bInd.onclick = () => { bInd.blur(); if (!bInd.traine) faire('indice'); bInd.traine = false; }; bRef.onclick = () => { bRef.blur(); faire('refaire'); }; for (const [s, d] of [['.g', -1], ['.d', 1]]) $('.p-tourne' + s).onclick = e => { e.currentTarget.blur(); faire('penche', d); };

  /* ── Commandes ── */
  const begin = neuve => { audio.unlock(); faire('commencer', !!neuve); }, pause = () => { if (st === 'play') { doigt = null; faire('pause', true); mus.vivre(st); } }, reprendre = () => { if (st === 'pause') { audio.unlock(); faire('pause', false); vue.reprendre(); } }, quitter = () => { if (over) return; over = true; rendreSon(); done({ score: G.resolues?.length || 0 }); };
  const FLECHES = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter', 'Tab'];
  const kd = e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const c = e.code, k = FLECHES.indexOf(c); if (k >= 0 && k < 5 || (c === 'Tab' && st === 'play')) e.preventDefault();
    if (st === 'play') { if (c === 'Escape' && T[15]) return faire('lacher'); if (c === 'Escape' || c === 'KeyP') { if (!e.repeat) pause(); return; } if (e.repeat && !c.startsWith('Arrow')) return; if (c === 'KeyI' || c === 'KeyH') return faire('indice'); if (c === 'KeyR') return faire('refaire'); if (k >= 0) faire('touche', k, e.shiftKey); return; }
    if (e.repeat) return; if (c === 'Escape') return quitter(); if (st === 'intro' && c === 'Space') return begin(); if (st === 'pause') { if (c === 'Space' || c === 'KeyP') reprendre(); else if (c === 'KeyR') { begin(true); vue.reprendre(); } return; } if (st === 'end' && c === 'Space') { audio.unlock(); faire('encore'); }
  };
  addEventListener('keydown', kd); addEventListener('resize', reperer);
  if (Q.has('graine')) moteur.graine(+Q.get('graine')); if (Q.has('enigme')) moteur.forcer(Q.get('enigme')); faire('carnet', lire('psst:carnet') || ''); const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', densite, tactile }); vue.partir(); if (Q.has('enigme') && Q.has('test')) begin(true);
  return {
    etat: () => st, bilan: () => ({ score: T[4], gagne: st === 'end' }), pause, reprendre, sonNeuf() { },
    destroy() { mus.arreter(); vue.detruire(); removeEventListener('keydown', kd); removeEventListener('resize', reperer); root.removeEventListener('pointerdown', bas); removeEventListener('pointermove', bouge); removeEventListener('pointerup', haut); removeEventListener('pointercancel', haut); root.style.cursor = ''; ui.remove(); },
    dbg: {
      vis, moteur, toile, image, get T() { return T; }, get G() { return G; }, get st() { return st; }, get phase() { return PHASES[T[1]]; }, begin, gagner: () => faire('gagner'), indice: () => faire('indice'), charger: id => faire('charger', id), boutCoffre: n => faire('coffre', n), coup: () => moteur.conseil(), prises: () => JSON.parse(moteur.prises()), stop: vue.arreter, go: vue.partir,
      // avance sans attendre ; le robot joue le bon geste toutes les « cadence » secondes
      sim(s, cadence = 0) { moteur.robot(cadence || -1); for (let i = 0; i < s * 60; i++) image(1 / 60); moteur.robot(-1); moteur.dessiner(); return { phase: PHASES[T[1]], id: Object.keys(TEXTES)[T[14]], n: lus(), st }; }, rendre(dt = .016) { image(dt); moteur.dessiner(); },
    },
  };
}
