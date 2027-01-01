// « Tralala » : les notes arrivent sur les quatre lames d'un grand marimba, on les joue en rythme. Un morceau au hasard à chaque partie, et on ne perd jamais.
// Règles, mouvements et image viennent de rust/ (source : outils/scene-test/tralala). Ici : fiches, touches, sons, et l'horloge de la musique, que le moteur suit.
import { audio, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { creerMusique } from './musique.js';
import { PISTES, TOUCHES, NOMS } from './pistes.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';

const nf = v => Math.round(v).toLocaleString('fr-FR'), P_ETOILE = 'M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.9z', ETOILE = `<svg viewBox="0 0 24 24"><path d="${P_ETOILE}"/></svg>`;
// icônes en relief du tableau de bord
const DEFS = '<svg class="tr-defs" width="0" height="0"><linearGradient id="tr-or" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff0a8"/><stop offset=".5" stop-color="#ffc93c"/><stop offset="1" stop-color="#f58a1f"/></linearGradient></svg>', I_POINTS = `<svg viewBox="0 0 24 24"><path d="${P_ETOILE}" fill="url(#tr-or)" stroke="#fff" stroke-width="1.700" stroke-linejoin="round"/></svg>`, I_NOTE = '<svg viewBox="0 0 24 24"><g stroke="#fff" stroke-width="1.600" stroke-linejoin="round" fill="var(--c)"><path d="M8.200 6.200 20 3.200v3.700L10.200 9.500v8h-2z"/><path d="M18 6h2v9.500h-2z" stroke="none"/><ellipse cx="7" cy="17.800" rx="3.500" ry="2.900"/><ellipse cx="16.800" cy="15.300" rx="3.500" ry="2.900"/></g></svg>';

// la finesse de l'image, sans dépasser ce qu'un grand écran demanderait de trop
const densite = leger => Math.min(leger ? 1.6 : 1.75, Math.max(1, Math.sqrt((leger ? 1.2e6 : 3.6e6) / (innerWidth * innerHeight || 1))));
export const preparer = async (root, tactile) => { const d = densite(tactile), s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: d }); return (r, o) => start(r, o, { ...s, densite: d }); };

function start(root, { best = 0, garder, tactile, done }, { moteur, toile, densite }) {
  const ui = E('jeu tralala', `${DEFS}<div class="capsule tr-fil"><i></i></div><div class="capsule tr-score">${I_POINTS}<b>0</b></div><div class="capsule tr-serie">${I_NOTE}<b></b><em></em></div><div class="tr-pop"></div><div class="tr-touches">${tactile ? '' : NOMS.map((n, i) => `<kbd style="--c:${PISTES[i]}">${n}</kbd>`).join('')}</div><div class="panneau"></div>`); root.append(ui);
  const $ = s => ui.querySelector(s), panel = $('.panneau'), popEl = $('.tr-pop'), scEl = $('.tr-score b'), seEl = $('.tr-serie'), seB = $('.tr-serie b'), muEl = $('.tr-serie em'), filEl = $('.tr-fil i'), kbd = [...$('.tr-touches').children], url = new URLSearchParams(location.search);
  // T : points affichés, série, multiplicateur, part qui reste, élan, x et y des quatre touches (de 5 à 12), trois bords entre les pistes (de 13 à 15) ; pour les essais : instant, points, réussies, en tout, plus longue série
  const zik = creerMusique(), vis = {}, impose = url.get('morceau') || ''; let st = 'load', over = false, dead = false, record = best, attente = 0, morceau = '', suivant = '', pas = .5, duree = 1, seul = false, T = moteur.tableau(), serie = 0; const setSt = s => { st = s; ui.dataset.st = s; };

  /* ── Horloge : le morceau suit l'horloge du son ; si elle se fige, celle du système prend le relais ── */
  let lag = 0, vuA = -1, vuP = 0, avP = 0, t0 = 0, va = false, gele = -3; const muet = () => performance.now() / 1000 - vuP > .25;
  const horloge = () => { const a = audio.now, p = performance.now() / 1000; if (a !== vuA) { vuA = a; vuP = p; } else if (muet()) lag += Math.min(.1, p - avP); avP = p; return a + lag; }, retard = () => Math.min(.25, audio.ctx?.outputLatency || 0);
  const instant = () => va ? horloge() - t0 - retard() : seul ? T[16] : gele, heure = () => seul ? undefined : instant(); // « seul » : les essais avancent sans la musique
  function lancerSon(de, av) { audio.unlock(); t0 = horloge() + av - de; va = true; const a = audio.now + av, n = Math.min(4, Math.round(av / pas)); zik.lancer(morceau, de, a, 1, T[4]); if (audio.ctx) zik.compte(Array.from({ length: n }, (_, i) => a - (n - i) * pas)); }
  function geler() { gele = instant(); va = false; if (audio.ctx) zik.couper(.04); }
  // la bande s'est décalée (son figé un moment, par exemple) : on la recale
  function recaler() { if (!va || audio.ctx?.state !== 'running' || muet()) return; const p = zik.position(), r = horloge() - t0; if (p !== null && r > 0 && r < duree && Math.abs(p - r) > .04) zik.lancer(morceau, r + .03, audio.now + .03, 1, T[4]); zik.eclat(Math.min(1, T[4] * 1.15)); }

  // on attend la musique (elle se charge pendant l'accueil) ; si le réseau ne répond pas, on joue sans l'orchestre
  function partir() {
    audio.unlock(); if (attente) return; const neuf = st === 'end' ? suivant : morceau; if (!zik.pret(neuf) && !vis.sec) { attente = 1; const b = panel.querySelector('.main'); if (b) b.textContent = 'Un instant…'; Promise.race([zik.charger(neuf), new Promise(r => setTimeout(r, 9000))]).then(() => { attente = 0; if (!dead && st !== 'play') debut(); }); return; } debut();
  }
  function debut() { audio.busy = true; popEl.replaceChildren(); gele = -3; va = false; seul = false; moteur.commencer(); raconter(); setSt('play'); panel.replaceChildren(); lancerSon(0, pas * 4 + .5); vue.reprendre(); }
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Tralala</h2>${tactile ? '<p>Touche la bonne lame<br>quand la note arrive.</p>' : `<p>Joue la bonne lame quand la note arrive.</p><div class="cles">${NOMS.map((n, i) => `<kbd style="--c:${PISTES[i]}">${n}</kbd>`).join('')}</div>`}${record ? `<p class="record">Ton record : ${nf(record)}</p>` : ''}${boutons('Jouer')}`)); }
  function pause() { if (st !== 'play') return; geler(); setSt('pause'); lacher(); moteur.pause(true); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); moteur.pause(false); panel.replaceChildren(); lancerSon(gele, pas * 3); vue.reprendre(); }

  /* ── Ce que le moteur raconte ── */
  function dire(t, c = '') { popEl.replaceChildren(E('p ' + c, t)); } const sonne = f => (...a) => { if (audio.ctx && !seul) f(...a); };
  const FAITS = {
    morceau(id) { morceau = id; if (!impose) ecrire('tralala:dernier', id); zik.charger(id); }, animal(n) { ecrire('tralala:animal', n); }, suivant(id) { suivant = id; if (!impose) ecrire('tralala:dernier', id); zik.charger(id); },
    lames: (...L) => zik.chauffer(L), debut(id, nom, p, d) { morceau = id; pas = p; duree = d; dire(nom, 'titre'); },
    note: sonne((n, v, vol) => zik.note(n, { vol, v })), suite: sonne((n, v, t) => zik.note(n, { vol: .7, v, t: zik.quand(t) })), roule: sonne((n, v, vol, t) => zik.note(n, { vol, t: zik.quand(t), v, doux: true })), rate: sonne(zik.rate), vide: sonne(zik.vide),
    bravo(s, ...sons) { dire(`${s} !`, 'gros'); if (audio.ctx && !seul) zik.monte({ sons }, 7, .3); },
    fin(points, n, pc) {
      const rec = points > record && record > 0, id = morceau; record = Math.max(record, points); garder(Math.round(record)); audio.busy = false; va = false; gele = duree; setSt('end'); lacher(); if (audio.ctx) setTimeout(() => { if (st === 'end' && !over && !dead) zik.lancer(id, 0, audio.now + .2, .5); }, 3600);
      panel.replaceChildren(E('carte', `<div class="et">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}" style="--d:${i * .22}s">${ETOILE}</i>`).join('')}</div><h2>${nf(points)}</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${nf(record)}`}</p>${boutons('Rejouer', QUITTER)}`)); for (let i = 0; i < n; i++) setTimeout(() => { if (st === 'end' && audio.ctx) zik.etoile({ pc }, i); }, 300 + i * 220);
    },
  };
  function raconter() { T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x); afficher(); }
  function afficher() {
    scEl.textContent = nf(T[0]); filEl.style.setProperty('--reste', 100 * T[3] + '%'); if (st === 'play' || st === 'pause') kbd.forEach((k, v) => { k.style.left = T[5 + v * 2] * 100 + '%'; k.style.top = T[6 + v * 2] * 100 + '%'; }); const s = T[1], m = T[2]; if (s === serie) return; serie = s;
    if (s > 4) { seB.textContent = s; muEl.textContent = m > 1 ? `×${m}` : ''; seEl.classList.add('on'); seEl.style.setProperty('--c', PISTES[(m + 3) % 4]); seB.getAnimations?.().forEach(a => a.cancel()); seB.animate([{ scale: 1.35 }, { scale: 1 }], { duration: 190, easing: 'cubic-bezier(.2,.8,.3,1)' }); } else seEl.classList.remove('on');
  }
  let auto = false; function image(dt) { if (auto !== !!vis.auto) { auto = !auto; moteur.robot(auto ? 1 : -1); } if (st === 'play') { moteur.horloge(heure()); recaler(); } moteur.avancer(dt, 0); raconter(); }
  moteur.accueillir(impose, lire('tralala:dernier') || '', url.get('animal') || '', lire('tralala:animal') || '');
  const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', densite, tactile });

  // le son part tout de suite, sans attendre l'image suivante
  function appuyer(v) { kbd[v]?.classList.add('in'); moteur.appuyer(v, st === 'play' ? heure() : undefined); raconter(); }
  function relacher(v) { kbd[v]?.classList.remove('in'); moteur.relacher(v); } const lacher = () => { for (let v = 0; v < 4; v++) relacher(v); };
  const quitter = () => { if (over) return; over = true; zik.fermer(); done({ score: Math.round(Math.max(record, T[17] || 0)) }); }, piste = c => TOUCHES.findIndex(q => q.includes(c));
  const kd = e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const c = e.code, v = piste(c); if (c === 'Space' || c.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return; if (v >= 0) return appuyer(v); if (c === 'Space' || c === 'Enter') { if (st === 'intro' || st === 'end') partir(); else if (st === 'pause') { audio.unlock(); reprendre(); } } else if (c === 'KeyR' && st === 'pause') partir(); else if (c === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (c === 'Escape') { if (st === 'play') pause(); else if (st !== 'load') quitter(); } }, ku = e => { const v = piste(e.code); if (v >= 0) relacher(v); }; addEventListener('keydown', kd); addEventListener('keyup', ku);
  intro(); vue.partir();
  return {
    bilan: () => ({ score: Math.round(T[17]), choix: morceau || undefined }), etat: () => st, pause, reprendre, sonNeuf() { if (st === 'play') lancerSon(instant(), .3); },
    destroy() { dead = true; zik.fermer(); vue.detruire(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); ui.remove(); },
    dbg: { vis, begin: partir, partir, zik, instant, appuyer, relacher, moteur, toile, image, bords: () => T.slice(13, 16), get T() { return T; }, get st() { return st; }, stop: vue.arreter, go: vue.partir,
      robot: (part = 1) => moteur.robot(part), // joue en temps réel, avec le son, comme vis.auto = true ; négatif : il s'arrête
      // avance sans le son ; part : part des notes jouées (0 à 1)
      sim(s, part = 1) { vue.arreter(); if (st === 'play') { seul = true; va = false; if (audio.ctx) zik.couper(.01); } moteur.robot(part); for (let i = 0; i < s * 60 && st === 'play'; i++) image(1 / 60); moteur.robot(auto ? 1 : -1); moteur.dessiner(); return { st, t: +T[16].toFixed(1), pts: Math.round(T[17]), ok: T[18], tot: T[19], max: T[20] }; } },
  };
}
