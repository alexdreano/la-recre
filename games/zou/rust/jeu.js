// Zou dans le moteur Rust : vol, voyage et image viennent de moteur_bg.wasm (outils/scene-test/zou), les treize tronçons de zou.bin. Ici : fiches, tableau de bord, touches, sons. Même contrat et mêmes écrans que ../jeu.js, qui prend le relais sans WebGPU.
import { audio } from '../son.js';
import { creerMusique } from '../musique.js';
import { E, bouton, tactile as doigt } from '../cadre.js';
import { creerFinesse } from '../../../commun/rendu/finesse.js';
import { charger, avance, journal, jalon, guetter } from '../../../commun/rendu/moteur.js';
const LIEUX = ['La maison', 'Le village', 'La mer'], VIES = 3, nf = v => Math.round(v).toLocaleString('fr-FR');
const PLI = '<svg viewBox="0 0 32 24"><path d="M1.500 12 30.500 1.500 21 22.500 14.500 15.200z"/><path d="M30.500 1.500 14.500 15.200V22l3.600-3.700" fill="none"/></svg>';
const ANNEAU = '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="11" stroke-dasharray="4.4 1.36"/></svg>';
const taille = (l, h, q = 1) => { const r = Math.min(devicePixelRatio, doigt ? 1.75 : 2, Math.sqrt((doigt ? 1.2e6 : 2.2e6) / (l * h))) * q; return [Math.max(1, Math.floor(l * r)), Math.max(1, Math.floor(h * r))]; };

// charge tout et dessine une première image : un appareil qui n'y arrive pas se voit ici, avant la partie. Rend la fonction `start` du jeu
export async function preparer(root = document.querySelector('#scene')) {
  if (!navigator.gpu) throw new Error('pas de WebGPU'); const attente = E('jeu zou', '<div class="charge">Un instant…</div>'); root.append(attente); const toile = document.createElement('canvas'); root.prepend(toile); [toile.width, toile.height] = taille(root.clientWidth || innerWidth, root.clientHeight || innerHeight); let lent;
  try {
    const dire = () => { const { faits, tous } = avance(); attente.firstElementChild.textContent = 'Première visite : l’avion se plie…' + (tous ? ` ${faits} sur ${tous}` : ''); lent = setTimeout(dire, 500); }; lent = setTimeout(dire, 6000);
    const perte = new Promise((_, non) => guetter(non)), ouvrir = async () => { const j = await charger(toile, { moteur: () => import('./moteur.js'), fichier: new URL('zou.bin', import.meta.url) }); j.avancer(0, 0); j.dessiner(); jalon('image demandée'); await new Promise(requestAnimationFrame); if (j.perdue) throw new Error(j.perdue); return j; };
    const j = await Promise.race([ouvrir(), perte]); return (r, o) => start(r, o, j, toile);
  } catch (e) { toile.remove(); throw new Error(`${e?.message || e} ${journal()}`, { cause: e }); } finally { guetter(null); clearTimeout(lent); attente.remove(); }
}

function start(root, { best = 0, garder, tactile, done }, moteur, toile) {
  const ui = E('jeu zou neuf', `<div class="capsule z-score">${ANNEAU}<b>0</b><span></span></div><div class="capsule z-vie">${`<i>${PLI}</i>`.repeat(VIES)}</div><div class="capsule z-serie"></div><div class="z-pop"></div><div class="panneau"></div>`);
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), popEl = $('.z-pop'), scoreEl = $('.z-score b'), recEl = $('.z-score span'), vieEl = [...$('.z-vie').children], serEl = $('.z-serie'), zic = creerMusique(), vis = {}, manche = { x: 0, y: 0 };
  // points, avions, série, mètres, anneaux, allure, roulis, prise de l'air, lieu, nuit, en vol
  let st = 'load', raf = 0, last = 0, over = false, record = best, T = moteur.tableau(), dit = '', tenues = 0, q = 1, aTailler = true; const setSt = s => { st = s; ui.dataset.st = s; };
  const pop = (t, c = '') => { const e = E('p ' + c, t); popEl.replaceChildren(e); setTimeout(() => e.remove(), c ? 2200 : 1000); };
  const hud = () => { const d = `${T[0]} ${T[1]} ${T[2]} ${record}`; if (d === dit) return; dit = d; scoreEl.textContent = nf(T[0]); recEl.textContent = record ? 'Record ' + nf(record) : ''; vieEl.forEach((v, i) => v.classList.toggle('non', i >= T[1])); serEl.textContent = T[2] > 1 ? '×' + Math.min(5, T[2]) : ''; };
  const FAITS = {
    courant() { zic.courant(); }, rafale() { zic.rafale(); }, releve() { zic.rafale(); }, frotte(f) { zic.frotte(f); }, choc() { zic.choc(); }, plouf() { zic.plouf(); }, anneau(s) { zic.anneau(s); serEl.classList.remove('hop'); void serEl.offsetWidth; serEl.classList.add('hop'); }, lieu(l) { pop(LIEUX[l], 'gros'); zic.lieu(l); }, fin,
  };
  function image(dt) {
    if (st === 'pause') return; if (st === 'play') { const m = manche.x || manche.y; moteur.tenir(m ? manche.x : NaN, m ? -manche.y : NaN); } moteur.avancer(Math.min(.05, dt), tenues); T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x);
    if (st === 'play') { hud(); zic.regle(T[8], T[9]); zic.vent(T[10] ? T[5] : 7, T[6], T[7]); }
  }
  const mesurer = () => { const [l, h] = taille(root.clientWidth || innerWidth, root.clientHeight || innerHeight, q); if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; moteur.tailler(l, h); } }, finesse = creerFinesse(k => { q = k; aTailler = true; }), retailler = () => { aTailler = true; }; addEventListener('resize', retailler);
  function boucle(t) {
    raf = requestAnimationFrame(boucle); const dt = Math.max(0, (t - last) / 1000); last = t; if (st === 'pause' && !aTailler) return; // en pause, rien ne se calcule
    if (aTailler) { aTailler = false; mesurer(); if (st === 'pause') moteur.avancer(0, 0); } image(dt); moteur.dessiner(); finesse.image(t, st !== 'pause');
    if (moteur.perdue) { cancelAnimationFrame(raf); const f = () => document.hidden ? document.addEventListener('visibilitychange', f, { once: true }) : location.reload(); setTimeout(f, 300); } // la carte graphique a oublié la scène (téléphone en veille)
  }

  /* ── Écrans ── */
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R'), lacher = () => { tenues = 0; manche.x = manche.y = 0; moteur.tenir(NaN, NaN); };
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Zou</h2><p>L'air chaud te fait remonter.<br>Les anneaux te donnent de l'élan.</p><dl class="cmd">${tactile ? '<dt>Glisse le doigt</dt><dd>tourner, monter, plonger</dd>' : '<dt><kbd>←</kbd><kbd>→</kbd></dt><dd>tourner</dd><dt><kbd>↑</kbd><kbd>↓</kbd></dt><dd>monter, plonger pour aller plus vite</dd>'}</dl>${record ? `<p class="record">Ton record : ${nf(record)}</p>` : ''}${boutons('Jouer')}`)); }
  function begin(graine) { audio.unlock(); if (graine >= 0) moteur.partir(graine); else moteur.commencer(); lacher(); T = moteur.tableau(); dit = ''; hud(); popEl.replaceChildren(); setSt('play'); panel.replaceChildren(); zic.regle(0, 0); zic.lance(); zic.rafale(); }
  function pause() { if (st !== 'play') return; setSt('pause'); moteur.pause(true); lacher(); zic.arrete(); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); moteur.pause(false); panel.replaceChildren(); last = performance.now(); zic.lance(); }
  function fin() { const s = T[0], rec = s > record; record = Math.max(record, s); garder(record); setSt('end'); zic.arrete(); panel.replaceChildren(E('carte', `<h2>${nf(s)}</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${nf(record)}`}</p><p>${nf(T[3])} mètres, ${T[4]} anneau${T[4] > 1 ? 'x' : ''}</p>${boutons('Rejouer', QUITTER)}`)); audio.badge(); }

  /* ── Touches ── */
  const MAP = { ArrowLeft: 1, KeyA: 1, KeyQ: 1, ArrowRight: 2, KeyD: 2, ArrowUp: 4, KeyW: 4, KeyZ: 4, ArrowDown: 8, KeyS: 8 }, quitter = () => { if (over) return; over = true; done({ score: Math.max(record, st === 'pause' ? T[0] : 0) }); };
  const kd = e => {
    const c = e.code; if (MAP[c]) { e.preventDefault(); if (st === 'play') tenues |= MAP[c]; return; } if (e.repeat) return;
    if (c === 'Space' || c === 'Enter') { e.preventDefault(); if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } }
    else if (c === 'KeyR' && st === 'pause') begin(); else if (c === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (c === 'Escape') { if (st === 'play') pause(); else if (st !== 'load') quitter(); }
  }, ku = e => { tenues &= ~(MAP[e.code] || 0); };
  addEventListener('keydown', kd); addEventListener('keyup', ku); hud(); intro(); last = performance.now(); raf = requestAnimationFrame(boucle);
  return {
    bilan: () => ({ score: T[0] }), etat: () => st, pause, reprendre, sonNeuf() { zic.neuf(); },
    destroy() { cancelAnimationFrame(raf); zic.arrete(); removeEventListener('resize', retailler); removeEventListener('keydown', kd); removeEventListener('keyup', ku); ui.remove(); toile.remove(); },
    dbg: { vis, manche, moteur, toile, begin, image, heure: (n, vite = true) => moteur.heure(n, vite), get st() { return st; }, get T() { return T; }, stop() { cancelAnimationFrame(raf); }, go() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(boucle); },
      sim(s, adresse = -1) { cancelAnimationFrame(raf); moteur.robot(adresse); const c = audio.ctx; audio.ctx = null; for (let i = 0; i < s * 60 && st === 'play'; i++) image(1 / 60); audio.ctx = c; moteur.robot(-1); moteur.dessiner(); return { st, score: T[0], vie: T[1], metres: Math.round(T[3]), anneaux: T[4], lieu: LIEUX[T[8]] }; } },
  };
}
