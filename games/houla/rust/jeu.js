// Houla ! : règles, animaux et image viennent de moteur_bg.wasm (outils/scene-test/houla), les plateaux et les animaux de *.bin. Ici : fiches, tableau de bord, touches, sons.
import { audio, lire, ecrire } from '../son.js';
import { creerMusique } from '../musique.js';
import { E, bouton, tactile as doigt } from '../cadre.js';
import { creerInclinaison } from '../inclinaison.js';
import { tesla } from '../../../commun/rendu/doigt.js';
import { creerFinesse } from '../../../commun/rendu/finesse.js';
import { charger, avance, journal, jalon, guetter } from '../../../commun/rendu/moteur.js';
export const PLATEAUX = [['clairiere', 'Clairière'], ['plage', 'Plage'], ['potager', 'Potager'], ['neige', 'Neige'], ['lanternes', 'Lanternes', 'plage'], ['desert', 'Désert'], ['automne', 'Automne', 'clairiere'], ['etoiles', 'Étoiles']].map(([id, nom, air = id]) => ({ id, nom, air })), DERNIER = PLATEAUX.length - 1, TOUTES = PLATEAUX.length * 3; const COEURS = 3, GRELOTS = 5;
const COEUR = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.5 2.5 12 2.5 8.3A5 5 0 0 1 12 6a5 5 0 0 1 9.5 2.3C21.5 12 19 15.5 12 21z"/><path class="b" d="M5.6 8.6A2.6 2.6 0 0 1 8 6.3"/></svg>';
const GRELOT = '<svg viewBox="0 0 24 24"><circle class="a" cx="12" cy="3.6" r="2.1"/><circle cx="12" cy="13.6" r="8.4"/><path class="c" d="M3.8 13.2h16.4"/><path class="k" d="M12 15.6v4.6M8.2 17.6c2.400-1.900 5.200-1.900 7.600 0"/><path class="b" d="M7 10.400c.8-1.700 2.100-2.700 3.800-3"/></svg>';
const ETOILE = '<svg viewBox="0 0 24 24"><path d="M12 2.300l2.900 6.100 6.700.900-4.900 4.600 1.200 6.700L12 17.400l-5.900 3.200 1.200-6.700L2.400 9.300l6.700-.9z"/></svg>';
const taille = (l, h, q = 1) => { const r = Math.min(devicePixelRatio, doigt ? 1.75 : 2, Math.sqrt((doigt ? 1.2e6 : 2.2e6) / (l * h))) * q; return [Math.max(1, Math.floor(l * r)), Math.max(1, Math.floor(h * r))]; };
const compter = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1);

// charge tout et dessine une première image : un appareil qui n'y arrive pas se voit ici, avant la partie. Rend la fonction `start` du jeu
export async function preparer(root = document.querySelector('#scene')) {
  if (!navigator.gpu) throw new Error('pas de WebGPU'); const attente = E('jeu houla', '<div class="charge">Un instant…</div>'); root.append(attente); const toile = document.createElement('canvas'); root.prepend(toile); [toile.width, toile.height] = taille(root.clientWidth || innerWidth, root.clientHeight || innerHeight); let lent;
  try {
    const dire = () => { const { faits, tous } = avance(); attente.firstElementChild.textContent = 'Première visite : on installe le plateau…' + (tous ? ` ${faits} sur ${tous}` : ''); lent = setTimeout(dire, 500); }; lent = setTimeout(dire, 6000);
    const perte = new Promise((_, non) => guetter(non)), ouvrir = async () => { const j = await charger(toile, { moteur: () => import('./moteur.js'), fichier: ['plateaux', 'animaux'].map(n => new URL(`${n}.bin`, import.meta.url)) }); j.avancer(0, 0); j.dessiner(); jalon('image demandée'); await new Promise(requestAnimationFrame); if (j.perdue) throw new Error(j.perdue); return j; };
    const j = await Promise.race([ouvrir(), perte]); return (r, o) => start(r, o, j, toile);
  } catch (e) { toile.remove(); throw new Error(`${e?.message || e} ${journal()}`, { cause: e }); } finally { guetter(null); clearTimeout(lent); attente.remove(); }
}

function start(root, { garder, tactile, done }, moteur, toile) {
  const ui = E('jeu houla', `<div class="capsule ho-vie">${`<i>${COEUR}</i>`.repeat(COEURS)}</div><div class="capsule ho-grelots">${`<i>${GRELOT}</i>`.repeat(GRELOTS)}</div><div class="ho-pop"></div><div class="panneau"></div>`);
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), popEl = $('.ho-pop'), vieEl = [...$('.ho-vie').children], grEl = [...$('.ho-grelots').children], musique = creerMusique(), vis = {};
  // étoiles gagnées, un nombre par plateau : 1 arrivé, 2 tous les grelots, 4 aucun choc
  let etoiles = PLATEAUX.map(() => 0); try { const l = JSON.parse(lire('houla:etoiles')); if (Array.isArray(l)) etoiles = etoiles.map((_, i) => l[i] & 7); } catch { /* première partie */ }
  const total = () => etoiles.reduce((a, m) => a + compter(m), 0);
  const voulu = PLATEAUX.findIndex(p => p.id === new URLSearchParams(location.search).get('plateau')); let k = voulu >= 0 ? voulu : Math.min(DERNIER, +(lire('houla:plateau') || 0) || 0);
  let st = 'load', raf = 0, last = 0, over = false, T = moteur.tableau(), dit = '', q = 1, aTailler = true, visee = null, minuts = [], attend = false, debut = 0; const tenues = new Set(), setSt = s => { st = s; ui.dataset.st = s; };
  const pop = (t, c = '') => { const e = E('p ' + c, t); popEl.replaceChildren(e); setTimeout(() => e.remove(), 1300); };
  const hud = () => { const d = T.slice(1, 3).join(); if (d === dit) return; dit = d; vieEl.forEach((v, i) => v.classList.toggle('non', i >= T[1])); grEl.forEach((g, i) => g.classList.toggle('on', i < T[2])); };
  const FAITS = {
    bois(f) { musique.bois(f); }, choc(genre) { musique.choc(genre === 1); pop('Houla !', 'gros'); navigator.vibrate?.(40); }, grelot(n) { musique.grelot(n); if (n === GRELOTS) pop('Tous les grelots !'); }, balise() { musique.balise(); pop('Repère allumé !'); },
    perdu() { musique.perdu(); }, repart() { musique.repart(); }, gagne() { musique.gagne(); pop('Bravo !', 'gros'); }, fin,
  };
  // au doigt, ou en penchant l'appareil : le joueur choisit, on retient. Le doigt et les touches gardent toujours la main
  const incline = creerInclinaison(); if (tesla) incline.possible = false; /* on ne penche pas une voiture */ let penche = tactile && incline.possible && lire('houla:commande') !== 'doigt';
  const COMMANDES = [[true, "Pencher l'appareil", '<path d="M8.500 4.500h7a1.500 1.500 0 0 1 1.500 1.500v12a1.500 1.500 0 0 1-1.500 1.500h-7A1.500 1.500 0 0 1 7 18V6a1.500 1.500 0 0 1 1.500-1.500z" transform="rotate(18 12 12)"/><path d="M3 9.500c-1 2-1 4 0 6M21 8.500c1 2 1 4 0 6"/>'], [false, 'Glisser le doigt', '<path d="M9 12V5.500a1.700 1.700 0 0 1 3.400 0V11l4.700 1a2 2 0 0 1 1.600 2.300l-.7 3.700a3 3 0 0 1-3 2.500h-2.600a4 4 0 0 1-3.200-1.600L5.500 14.500c-.9-1.400.8-2.800 2-1.700L9 14.200"/>']];
  const choixCommande = () => tactile && incline.possible ? `<div class="ho-cmd" role="group" aria-label="Commandes">${COMMANDES.map(([v, nom, d]) => `<button type="button" data-cmd="${+v}"><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>${nom}</button>`).join('')}</div>` : '';
  const montrer = () => { ui.classList.toggle('penche', penche); document.body.classList.toggle('ho-penche', penche); for (const b of panel.querySelectorAll('[data-cmd]')) { const on = !!+b.dataset.cmd === penche; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } };
  const commander = (v, garde = true) => { penche = v; if (garde) ecrire('houla:commande', v ? 'incliner' : 'doigt'); if (!v) incline.lacher(); montrer(); };
  const brancher = () => { for (const b of panel.querySelectorAll('[data-cmd]')) b.onclick = () => { b.blur(); audio.unlock(); musique.clic(); commander(!!+b.dataset.cmd); }; montrer(); };
  // la permission de l'iPhone se demande pendant l'appui ; refusée, on joue au doigt
  const pret = async suite => { if (!penche) return suite(); if (attend) return; attend = true; const oui = await incline.demander(); attend = false; if (over) return; if (!oui) commander(false, false); suite(); if (oui) { incline.poser(); debut = performance.now(); } else pop('Glisse ton doigt !'); };
  // l'inclinaison voulue : les touches tenues, le doigt, ou l'appareil
  const pencher = () => { let x = tenues.has('R') - tenues.has('L'), z = tenues.has('D') - tenues.has('U'); if (visee) [x, z] = visee; else if (penche && !x && !z) { const p = incline.lire(); if (p) [x, z] = p; else if (debut && performance.now() - debut > 1800 && !incline.vivant) { commander(false, false); pop('Glisse ton doigt !'); } } moteur.pencher(x, z); };
  function image(dt) { if (st === 'pause') return; if (st === 'play') pencher(); moteur.avancer(Math.min(.05, dt), 0); T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x); if (st === 'play') hud(); musique.roule(st === 'play' ? T[5] : 0, T[6] > 0); }
  const mesurer = () => { const [l, h] = taille(root.clientWidth || innerWidth, root.clientHeight || innerHeight, q); if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; moteur.tailler(l, h); } }, finesse = creerFinesse(v => { q = v; aTailler = true; }), retailler = () => { aTailler = true; }; addEventListener('resize', retailler);
  function boucle(t) {
    raf = requestAnimationFrame(boucle); const dt = Math.max(0, (t - last) / 1000); last = t; if (st === 'pause' && !aTailler) return; // en pause, rien ne se calcule
    if (aTailler) { aTailler = false; mesurer(); if (st === 'pause') moteur.avancer(0, 0); } image(dt); moteur.dessiner(); finesse.image(t, st !== 'pause');
    if (moteur.perdue) { cancelAnimationFrame(raf); const f = () => document.hidden ? document.addEventListener('visibilitychange', f, { once: true }) : location.reload(); setTimeout(f, 300); } // la carte graphique a oublié la scène (téléphone en veille)
  }

  /* ── Écrans ── */
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R'), rang = m => [1, 2, 4].map(b => `<i class="${m & b ? 'on' : ''}">${ETOILE}</i>`).join('');
  function intro() {
    setSt('intro'); moteur.choisir(k); musique.air(PLATEAUX[k].air); T = moteur.tableau();
    panel.replaceChildren(E('carte', `<h2>Houla !</h2><p>Penche le plateau et mène la bille sous l'arche.<br>Attention aux animaux et au décor !</p><div class="ho-choix">${PLATEAUX.map((p, i) => `<button type="button" data-k="${i}"><b><small>${i + 1}</small> ${p.nom}</b><span>${rang(etoiles[i])}</span></button>`).join('')}</div>${choixCommande() || `<dl class="cmd">${tactile ? '<dt>Glisse le doigt</dt><dd>pencher le plateau</dd>' : '<dt><kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd></dt><dd>pencher le plateau</dd>'}</dl>`}${total() ? `<p class="record">Tes étoiles : ${total()} sur ${TOUTES}</p>` : ''}${boutons('Jouer')}`));
    for (const b of panel.querySelectorAll('[data-k]')) b.onclick = () => { b.blur(); audio.unlock(); musique.clic(); choisir(+b.dataset.k); }; marquer(); brancher();
  }
  const marquer = () => panel.querySelectorAll('[data-k]').forEach((b, i) => { b.classList.toggle('on', i === k); b.setAttribute('aria-pressed', i === k); });
  function choisir(n) { if (n === k) return; k = n; ecrire('houla:plateau', String(k)); moteur.choisir(k); musique.air(PLATEAUX[k].air); marquer(); }
  function begin() { minuts.forEach(clearTimeout); minuts = []; audio.unlock(); ecrire('houla:plateau', String(k)); moteur.commencer(); musique.pause(false); musique.air(PLATEAUX[k].air); musique.depart(); T = moteur.tableau(); dit = ''; hud(); tenues.clear(); visee = null; popEl.replaceChildren(); setSt('play'); panel.replaceChildren(); }
  function pause() { if (st !== 'play') return; setSt('pause'); incline.lacher(); moteur.pause(true); musique.pause(true); musique.roule(0); tenues.clear(); visee = null; panel.replaceChildren(E('carte', `<h2>Pause</h2>${choixCommande()}${boutons('Reprendre', ENCORE, QUITTER)}`)); brancher(); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); moteur.pause(false); musique.pause(false); panel.replaceChildren(); last = performance.now(); if (penche) { incline.poser(); debut = last; } }
  function fin() {
    const m = 1 | (T[2] >= GRELOTS ? 2 : 0) | (T[3] ? 0 : 4), avant = total(); etoiles[k] |= m; ecrire('houla:etoiles', JSON.stringify(etoiles)); garder(total()); incline.lacher(); setSt('end'); const suite = k < DERNIER;
    panel.replaceChildren(E('carte', `<h2 class="phrase">${m === 7 ? 'Parfait !' : 'Bravo !'}</h2><ul class="ho-bilan">${[[1, 'Arrivé sous l\'arche'], [2, `${T[2]} grelot${T[2] > 1 ? 's' : ''} sur ${GRELOTS}`], [4, T[3] ? `${T[3]} choc${T[3] > 1 ? 's' : ''}` : 'Aucun choc']].map(([b, t]) => `<li class="${m & b ? 'oui' : ''}"><i>${ETOILE}</i>${t}</li>`).join('')}</ul><p class="record">${total() > avant && avant ? 'De nouvelles étoiles ! ' : ''}Tes étoiles : ${total()} sur ${TOUTES}</p>${boutons(suite ? 'Plateau suivant' : 'Choisir un plateau', bouton('KeyR', 'Rejouer', 'R'), QUITTER)}`));
    [...panel.querySelectorAll('li')].forEach((l, i) => minuts.push(setTimeout(() => { l.classList.add('la'); if (l.classList.contains('oui')) musique.bilan(i); }, 350 + i * 380)));
  }

  /* ── Touches ── */
  const MAP = { ArrowLeft: 'L', KeyA: 'L', KeyQ: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', KeyZ: 'U', ArrowDown: 'D', KeyS: 'D' }, quitter = () => { if (over) return; over = true; garder(total()); done({ score: total() }); };
  const kd = e => {
    const c = e.code, m = MAP[c]; if (m && c.startsWith('Arrow')) e.preventDefault(); if (m && st === 'play') { tenues.add(m); return; } if (e.repeat) return;
    if (m && st === 'intro') { const n = k + { R: 1, L: -1, D: 4, U: -4 }[m]; audio.unlock(); musique.clic(); choisir((n + PLATEAUX.length) % PLATEAUX.length); return; }
    if (c === 'Space' || c === 'Enter') { e.preventDefault(); if (st === 'intro') pret(begin); else if (st === 'end') { if (k < DERNIER) pret(() => { k++; moteur.choisir(k); begin(); }); else intro(); } else if (st === 'pause') { audio.unlock(); pret(reprendre); } }
    else if (c === 'KeyR' && (st === 'pause' || st === 'end')) pret(begin); else if (c === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (c === 'Escape') { if (st === 'play') pause(); else if (st !== 'load') quitter(); }
  }, ku = e => { tenues.delete(MAP[e.code]); }, lache = () => tenues.clear();
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', lache); intro(); last = performance.now(); raf = requestAnimationFrame(boucle);
  return {
    bilan: () => ({ score: compter(etoiles[k]), choix: PLATEAUX[k].id, gagne: st === 'end' }), etat: () => st, pause, reprendre, sonNeuf() { musique.neuf(); },
    destroy() { cancelAnimationFrame(raf); minuts.forEach(clearTimeout); musique.destroy(); incline.destroy(); document.body.classList.remove('ho-penche'); removeEventListener('resize', retailler); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', lache); ui.remove(); toile.remove(); },
    dbg: { vis, musique, incline, get penche() { return penche; }, moteur, toile, begin, image, viser(x, z) { visee = x || z ? [x, z] : null; }, choisir(n) { choisir(n); }, get st() { return st; }, get T() { return T; }, stop() { cancelAnimationFrame(raf); }, go() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(boucle); },
      sim(s, adresse = -1) { cancelAnimationFrame(raf); moteur.robot(adresse); const c = audio.ctx; audio.ctx = null; for (let i = 0; i < s * 60 && st === 'play'; i++) image(1 / 60); audio.ctx = c; moteur.robot(-1); moteur.dessiner(); return { st, coeurs: T[1], grelots: T[2], chocs: T[3], t: +T[4].toFixed(1), x: +T[7].toFixed(2), z: +T[8].toFixed(2) }; } },
  };
}
