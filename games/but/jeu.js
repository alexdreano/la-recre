// « But » : on tire contre huit animaux, puis on garde à son tour.
// Règles, gestes, caméra et image viennent de rust/ (source : outils/scene-test/but). Ici : fiches, tableau de bord, touches, sons, et le terrain à charger.
import { E, bouton } from './cadre.js';
import { audio, lire, ecrire } from './son.js';
import { creerMusique } from './musique.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';

const LIEUX = ['pre', 'plage', 'neige', 'nuit'], TOURS = ['Premier tour', 'Quart de finale', 'Demi-finale', 'Finale'];
const GARDIENS = { canards: 'Les Coin-Coin', paresseux: 'Monsieur Mollo', taupe: 'Taupinette', herisson: 'Roule-Boule', girafe: 'Grand-Cou', crabe: 'Pince-Mi', pelican: 'Gobe-Tout', pieuvre: 'Huit-Bras' }, NOMS = Object.keys(GARDIENS);
const nb = v => Math.round(v).toLocaleString('fr-FR'), tire = l => l[Math.random() * l.length | 0];
const BALLON = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#fff"/><path d="M16 9.500l6 4.400-2.300 7h-7.400l-2.300-7zM16 3v6M28 12l-6 2M23.500 26.500 19.700 21M8.500 26.500l3.800-5.500M4 12l6 2" fill="var(--ac,#ff5a4a)" stroke="var(--ac,#ff5a4a)" stroke-width="1.6" stroke-linejoin="round"/></svg>', FLAMME = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M17 2c1 6 8 9 8 17a9 9 0 0 1-18 0c0-4 2-6 4-9 0 3 1 4 2 5 1-5 0-9 4-13z" fill="#ff8a2a"/><path d="M16.500 14c.5 3.500 4 4.500 4 8.500a4.500 4.500 0 0 1-9 0c0-2.500 2-3.500 2.500-5 .5 1 1 1.500 1.500 2 .5-2 0-3.500 1-5.500z" fill="#ffe07a"/></svg>', GANT = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 27h14l1-9V8.500a2 2 0 0 0-4 0V6a2 2 0 0 0-4 0v-.500a2 2 0 0 0-4 0V8a2 2 0 0 0-4 0v8l-2-2a2.300 2.300 0 0 0-3.500 3z" fill="#3557e6" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.500 23.500h13" stroke="#fff" stroke-width="2.600"/></svg>';
const tete = nom => `<i class="tete" style="--i:${NOMS.indexOf(nom)}"></i>`;

// ce qu'on dit d'un tir
const MOTS = { rate: ['Ouille !', 'Raté !', 'Dedans…'], attrape: ['Bien attrapé !', 'Dans les gants !', 'Quel arrêt !'], repousse: ['Arrêt !', 'Repoussé !', 'Bien joué !'], bien: ['Bien joué !'], acote: ['À côté !'], poteau: ['Poteau !'], coeur: ['En plein cœur !'], touche: ['Touché !'], butacote: ['But… mais à côté !'], manque: ['Manqué !'], tout: ['Tout par terre !'], patatras: ['Patatras !'], presque: ['Presque !'], lucarne: ['Pleine lucarne !'], rentrant: ['Poteau rentrant !'], pont: ['Petit pont !'], effet: ['Quel effet !'], passe: ['Ça passe !'], but: ['But !', 'But !', 'Et but !', 'Dedans !'], avale: ['Avalé !'], arrete: ['Arrêté !'], audessus: ['Au-dessus !'], dansmur: ['Dans le mur !'], barre: ['La barre !'], mou: ['Trop mou !'] };
const EPREUVES = { gardien: () => 'Marque !', cibles: () => 'Touche une cible !', seaux: n => n > 1 ? `Renverse ${n} seaux !` : 'Renverse un seau !', mur: () => 'Contourne le mur !', garde: () => 'À toi de garder !', vent: () => 'Attention au vent !' };
const Q = new URLSearchParams(location.search), LIEU = LIEUX.includes(Q.get('lieu')) ? Q.get('lieu') : tire(LIEUX), rang = (l, v) => l.indexOf(v);

export const preparer = async (root, tactile) => { const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: tactile ? 1.75 : 2, lieu: LIEU }); return (r, o) => start(r, o, s); };

function start(scene, { best, garder, tactile: leger, done }, { moteur, toile, changerScene }) {
  const ui = E('jeu but'); ui.dataset.st = 'load'; scene.append(ui); const mus = creerMusique(), vis = {};
  const haut = E('bt-haut'), appel = E('bt-appel'), astuce = E('bt-astuce'), affiche = E('bt-affiche'), eclair = E('bt-eclair'), film = E('bt-film', '<span class="capsule">Ralenti</span>'), rideau = E('bt-rideau', `<span>${BALLON}</span>`), panneau = E('panneau'); ui.append(film, haut, appel, astuce, affiche, panneau, eclair, rideau);
  let st = 'load', depuis = 0, X = JSON.parse(moteur.etat()), record = best || 0, coupes = +lire('but:coupes') || 0, perdu = false, fini = false, mode = 'coupe', enRoute = null, seul = false, touches = 0;
  const setSt = v => { st = v; depuis = performance.now(); ui.dataset.st = v; }, attends = ms => vis.vite ? Promise.resolve() : new Promise(r => setTimeout(r, ms)), oui = l => l.filter(Boolean).length;
  const forcer = () => moteur.forcer(rang(LIEUX, Q.get('lieu')), rang(NOMS, Q.get('gardien')), Q.get('defi') ? +Q.get('defi') : -1), memoire = () => moteur.memoire(record, +lire('but:vu') || 0);

  /* ── Tableau de bord ── */
  const pts = (l, n, suite) => { const m = Math.max(n, l.length + (suite ? 1 : 0)), a = Math.max(0, m - n); return Array.from({ length: n }, (_, i) => { const v = l[i + a]; return `<i class="${v === undefined ? (i + a === l.length && suite ? 'ici' : '') : v ? 'oui' : 'non'}"></i>`; }).join(''); };
  function tableau() {
    X = JSON.parse(moteur.etat()); if (X.demo) return haut.replaceChildren(); const { garde, ph, C, F } = X;
    if (X.mode === 'coupe') { const t = C.tours[C.i], n = Math.min(5, t.tirs); haut.innerHTML = `<div class="capsule bt-moi${garde ? '' : ' la'}">${BALLON}<b>${oui(C.moi)}</b><span class="pts">${pts(C.moi, n, !garde && ph !== 'bilan')}</span></div><div class="capsule bt-eux${garde ? ' la' : ''}">${tete(t.gardien)}<b>${oui(C.eux)}</b><span class="pts">${pts(C.eux, n, garde && ph !== 'bilan')}</span></div>`; }
    else haut.innerHTML = `<div class="capsule bt-vies" aria-label="${F.vies} essais">${[0, 1, 2].map(i => `<i class="${i < F.vies ? '' : 'vide'}">${BALLON}</i>`).join('')}</div><div class="capsule bt-score"><b>${nb(F.score)}</b></div>${F.mult > 1 ? `<div class="capsule bt-mult">${FLAMME}<b>×${String(F.mult).replace('.', ',')}</b></div>` : ''}`;
  }
  const dis = (mot, genre = '', plus = '') => { appel.replaceChildren(E('c ' + genre, `<span>${mot}</span>${plus ? `<small>${plus}</small>` : ''}`)); }, tait = () => appel.replaceChildren();
  let clefA = ''; const conseil = t => { if (t === clefA) return; clefA = t; astuce.replaceChildren(...(t ? [E('capsule', t)] : [])); };
  const CONSEILS = { geste: leger ? 'Pose ton doigt sur le ballon et trace ton tir' : 'Trace ton tir à la souris, ou flèches puis Espace', gants: leger ? 'Glisse tes gants devant le ballon' : 'Bouge tes gants : souris ou flèches', vers: leger ? 'Glisse ton doigt vers le but' : 'Garde le bouton appuyé et glisse vers le but' };

  /* ── Changer de terrain derrière un rideau ── */
  async function terrain(n) {
    rideau.classList.add('on'); await attends(430); vue.arreter(); moteur.quitter(); try { await changerScene(n); } catch (e) { console.error(e); } if (mort) return; moteur.arriver(); raconte(); moteur.cadrer(); if (!seul) vue.partir(); await attends(60); rideau.classList.remove('on'); enRoute = null;
  }

  /* ── Ce que le moteur raconte ── */
  const SONS = { sol: (type, lieu, f) => mus.sol(f, type, lieu), poteau: (barre, lieu, f) => mus.poteau(f, barre === 'barre', lieu), arret: (qui, f) => mus.arret(f, qui), pris: moi => mus.pris(!!moi), filet: mus.filet, seau: mus.seau, cible: c => mus.cible(!!c), tir: mus.tir, dose: mus.dose, but: mus.but, rate: mus.rate, victoire: () => mus.victoire(), elan: mus.elan };
  const FAITS = {
    ph: v => { ui.dataset.ph = v; }, tableau, tait, son: (nom, ...x) => SONS[nom](...x), air: n => mus.air(n), terrain: n => { enRoute = terrain(n); }, conseil: k => conseil(CONSEILS[k] || ''), vibre: (...v) => { try { if (leger) navigator.vibrate?.(v); } catch { /* sans vibreur */ } }, film: v => film.classList.toggle('on', !!v), garder: v => garder(v), vu: v => ecrire('but:vu', String(v)),
    mot: (mot, ok, points, vie) => dis(tire(MOTS[mot]), ok ? 'bon' : 'non', points ? `+${nb(points)}${vie ? ' · un essai de plus' : ''}` : ''), defi: (genre, n, faut) => dis(EPREUVES[genre](faut), 'petit', `Défi ${n}`), gagne: (moi, eux) => dis('Gagné !', 'bon', `${moi} – ${eux}`),
    affiche() { const { C } = X = JSON.parse(moteur.etat()), t = C.tours[C.i]; affiche.replaceChildren(E('fiche', `<div class="etapes">${C.tours.map((q, i) => `<span class="${i < C.i ? 'ok' : i === C.i ? 'ici' : ''}">${i < C.i ? '★' : ''}</span>`).join('')}</div><div class="duel">${tete(t.gardien)}<div><small>${TOURS[C.i]}</small><strong>${GARDIENS[t.gardien]}</strong></div></div>`)); mus.appelle(); }, 'affiche-fin': () => affiche.replaceChildren(),
    coupe() { coupes++; ecrire('but:coupes', String(coupes)); haut.replaceChildren(); }, 'fin-coupe': ok => finCoupe(!!ok), 'fin-defis': finDefis,
  };
  function raconte() { for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x); }
  function image(dt) { moteur.avancer(dt, touches); raconte(); }
  const vue = piloter(scene, moteur, toile, { image, densite: leger ? 1.75 : 2, tactile: leger }); let mort = false;

  /* ── Fiches ── */
  const lescoupes = () => coupes ? `<p class="record">${coupes} coupe${coupes > 1 ? 's' : ''} gagnée${coupes > 1 ? 's' : ''}</p>` : '', DEFIS = bouton('KeyD', 'Les défis', 'D'), COUPE = bouton('KeyC', 'La coupe', 'C'), QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function accueil() { setSt('intro'); panneau.replaceChildren(E('carte', `<h2>But</h2><p>Tire, brosse, marque. Puis enfile les gants !</p><dl>${leger ? '<dt>Tirer</dt><dd>trace le chemin du ballon</dd><dt>Garder</dt><dd>glisse tes gants</dd>' : '<dt>Souris</dt><dd>trace le chemin du ballon</dd><dt><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></dt><dd>viser, bouger les gants</dd><dt><kbd>Espace</kbd></dt><dd>doser le tir, plonger</dd>'}</dl>${record ? `<p class="record">Défis : ${nb(record)} points</p>` : ''}${lescoupes()}<p class="go">${bouton('Space', 'La coupe', 'Espace', 1)}${DEFIS}</p>`)); }
  function jouer(m, garderTours = false) { audio.unlock(); mus.pause(false); affiche.replaceChildren(); film.classList.remove('on'); setSt('play'); panneau.replaceChildren(); mode = m; perdu = false; touches = 0; forcer(); memoire(); if (m === 'coupe') moteur.coupe(garderTours); else moteur.defis(); raconte(); }
  function fin() { setSt('end'); film.classList.remove('on'); tait(); conseil(''); haut.replaceChildren(); X = JSON.parse(moteur.etat()); }
  function finCoupe(ok) { fin(); perdu = !ok; fini = ok; const { C } = X; if (!ok) mus.defaite(); panneau.replaceChildren(E('carte', ok ? `<h2 class="phrase">La coupe est à toi !</h2>${coupes > 1 ? `<p class="record">${coupes} coupes gagnées</p>` : '<p class="record">Ta première coupe</p>'}<p class="go">${bouton('Space', 'Rejouer', 'Espace', 1)}${DEFIS}${QUITTER}</p>` : `<h2 class="phrase">${TOURS[C.i]} perdu${C.i > 1 ? 'e' : ''}</h2><div class="res">${BALLON}<b>${oui(C.moi)} – ${oui(C.eux)}</b>${tete(C.tours[C.i].gardien)}</div>${lescoupes()}<p class="go">${bouton('Space', 'Revanche', 'Espace', 1)}${ENCORE}${DEFIS}${QUITTER}</p>`)); }
  function finDefis(score, passes, neuf) { fin(); if (neuf) record = score; garder(score); mus.defaite(!!neuf); panneau.replaceChildren(E('carte', `<h2>${nb(score)}</h2><p>${passes} défi${passes > 1 ? 's' : ''} réussi${passes > 1 ? 's' : ''}</p><p class="record">${neuf ? 'Nouveau record !' : `Ton record : ${nb(record)}`}</p><p class="go">${bouton('Space', 'Rejouer', 'Espace', 1)}${COUPE}${QUITTER}</p>`)); }
  function pause() { if (st !== 'play') return; setSt('pause'); touches = 0; doigt = null; moteur.pause(true); mus.pause(true); panneau.replaceChildren(E('carte', `<h2>Pause</h2><p class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${ENCORE}${mode === 'coupe' ? DEFIS : COUPE}${QUITTER}</p>`)); }
  function reprendre() { if (st !== 'pause') return; panneau.replaceChildren(); setSt('play'); moteur.pause(false); mus.pause(false); vue.reprendre(); }
  const score = () => { const { F } = X = JSON.parse(moteur.etat()); return mode === 'defis' && F ? F.score : 0; }, partir = () => done({ score: score() });

  /* ── Doigt et souris : le moteur lit le geste ── */
  let doigt = null; const xy = e => { const r = ui.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, quand = e => e.timeStamp || performance.now();
  ui.addEventListener('pointerdown', e => { if (st !== 'play' || e.target.closest('button,a')) return; audio.unlock(); if (doigt !== null) return; doigt = e.pointerId; try { ui.setPointerCapture(e.pointerId); } catch { /* geste perdu */ } moteur.appuyer(...xy(e), quand(e), e.pointerType === 'mouse'); e.preventDefault(); });
  ui.addEventListener('pointermove', e => { if (st !== 'play') return; const l = e.getCoalescedEvents?.() || []; for (const q of l.length ? l : [e]) moteur.glisser(...xy(q), quand(q), e.pointerType === 'mouse', doigt === e.pointerId); });
  for (const n of ['pointerup', 'pointercancel']) ui.addEventListener(n, e => { if (e.pointerId !== doigt) return; doigt = null; moteur.lever(...xy(e), quand(e), n === 'pointerup'); });

  /* ── Clavier ── */
  const FL = { ArrowLeft: 1, ArrowRight: 2, ArrowUp: 4, ArrowDown: 8 }, auClavier = e => {
    const k = e.code, encore = () => jouer(mode); if (FL[k] || k === 'Space') e.preventDefault(); if (e.repeat && k !== 'Escape' || enRoute && st !== 'play') return;
    if (st === 'intro') { if (k === 'Space' || k === 'Enter') jouer('coupe'); else if (k === 'KeyD') jouer('defis'); else if (k === 'Escape') partir(); return; }
    if (st === 'pause') { if (k === 'Space' || k === 'KeyP') reprendre(); else if (k === 'KeyR') encore(); else if (k === 'KeyD') jouer('defis'); else if (k === 'KeyC') jouer('coupe'); else if (k === 'Escape') partir(); return; }
    if (st === 'end') { if (performance.now() - depuis < 350 && !vis.vite) return; if (k === 'Space' || k === 'Enter') jouer(mode, perdu); else if (k === 'KeyR') encore(); else if (k === 'KeyD') jouer('defis'); else if (k === 'KeyC') jouer('coupe'); else if (k === 'Escape') partir(); return; }
    if (st !== 'play') return; if (k === 'Escape' || k === 'KeyP') return pause(); if (FL[k]) touches |= FL[k]; if (k === 'Space') moteur.espace(true);
  }, leve = e => { if (FL[e.code]) touches &= ~FL[e.code]; if (e.code === 'Space' && st === 'play') moteur.espace(false); }, lache = () => { touches = 0; };
  addEventListener('keydown', auClavier); addEventListener('keyup', leve); addEventListener('blur', lache);

  if (NOMS.includes(Q.get('gardien'))) moteur.accueil(rang(NOMS, Q.get('gardien'))); memoire(); mus.air(LIEU); raconte(); accueil(); vue.partir();
  const etat = () => X = JSON.parse(moteur.etat()), arrive = async () => { while (enRoute) await enRoute; };
  return {
    etat: () => st, bilan: () => ({ choix: mode, score: mode === 'defis' ? score() || undefined : undefined, gagne: mode === 'coupe' ? fini : undefined }), pause, reprendre, sonNeuf: () => mus.neuf(),
    destroy() { mort = true; vue.detruire(); removeEventListener('keydown', auClavier); removeEventListener('keyup', leve); removeEventListener('blur', lache); mus.destroy(); ui.remove(); },
    dbg: { vis, ui, mus, moteur, toile, image, stop() { seul = true; vue.arreter(); }, etat, tire: (c, f, k = 0) => { moteur.tire(c[0], c[1], f, k); raconte(); }, get ph() { return etat().ph; }, get u() { return etat().u; }, get D() { return etat().D; }, get F() { return etat().F; }, get C() { return etat().C; }, get b() { return etat().b; }, get G() { return etat().G; }, get gants() { return etat().gants; }, get T() { return etat().t; }, set joie(v) { moteur.joie(v); },
      // begin('coupe' ou 'defis', { tour, lieu, gardien, n }) ; sim(secondes, adresse de 0 à 1) avance sans attendre
      async begin(m = 'coupe', o = {}) { vis.vite = true; moteur.vite(true); if (o.lieu) Q.set('lieu', o.lieu); if (o.gardien) Q.set('gardien', o.gardien); if (o.n != null) Q.set('defi', o.n); await arrive(); jouer(m); await arrive(); if (m === 'coupe' && o.tour) { moteur.tour(o.tour); raconte(); await arrive(); } },
      garde() { affiche.replaceChildren(); moteur.garde(); raconte(); },
      async sim(sec, a = .8, jusqua) { vis.vite = true; moteur.robot(a); for (let i = 0; i < Math.round(sec * 60) && st === 'play'; i++) { if (jusqua) { const { ph, tp } = etat(); if (jusqua(ph, tp)) break; } moteur.vivre(1 / 60); raconte(); await arrive(); if (i % 60 === 0) await new Promise(r => setTimeout(r)); } moteur.robot(-1); const { ph, F, C } = etat(); return { st, ph, score: F?.score, n: F?.n, vies: F?.vies, i: C?.i, moi: C?.moi?.length, eux: C?.eux?.length }; },
      go() { seul = false; moteur.fige(false); vue.partir(); }, fige() { moteur.fige(true); }, dessine() { moteur.cadrer(); moteur.dessiner(); }, avance(dt) { moteur.vivre(dt); raconte(); } },
  };
}
