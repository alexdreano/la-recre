// « Vroum » : une course de karts, trois tours, sept adversaires.
// Règles, conduite, caméra et image viennent de rust/ (source : outils/scene-test/vroum). Ici : fiches, touches, petite carte, sons.
import { audio, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { musique, bruit } from './musique.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';

const TOURS = 3, NIVEAUX = ['Doux', 'Rapide', 'Turbo'], CIRCUITS = { prairie: { nom: 'Prairie', ciel: '#7fd0ff' }, lagon: { nom: 'Lagon', ciel: '#3fe0d0' }, banquise: { nom: 'Banquise', ciel: '#c9b8ff' }, cosmos: { nom: 'Cosmos', ciel: '#8f6bff' }, ville: { nom: 'Ville', ciel: '#ff8fb0' } }, IDS = Object.keys(CIRCUITS);
// couleur du kart de chaque pilote ; leurs portraits sont dans le même ordre dans img/pilotes.webp : renard, panda, lapin, grenouille, chat, ours, manchot, koala
const KARTS = ['#12b5a6', '#f23b46', '#7d55f5', '#ff6fae', '#ff8a1f', '#2878f0', '#ffc21f', '#37b84d'], COTE = 112;
const DE = '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="8" width="32" height="32" rx="9" fill="#fff" transform="rotate(-12 24 24)"/><g fill="#1c2a78" transform="rotate(-12 24 24)"><circle cx="16.500" cy="16.500" r="3.200"/><circle cx="31.500" cy="16.500" r="3.200"/><circle cx="24" cy="24" r="3.200"/><circle cx="16.500" cy="31.500" r="3.200"/><circle cx="31.500" cy="31.500" r="3.200"/></g></svg>';
const svg = d => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
const OBJETS = {
  piment: { nom: 'Piment', dessin: svg('<path d="M30 12c8 2 9 10 6 17-4 9-14 15-27 13 9-2 14-7 15-15 0-8 1-14 6-15z" fill="#ff4a3d"/><path d="M31 17c4 2 4 7 2 11" fill="none" stroke="#ffb3a5" stroke-width="3" stroke-linecap="round"/><path d="M25 14c2-4 8-5 11-1M31 11c0-4 2-6 5-7" fill="none" stroke="#2fae55" stroke-width="4.500" stroke-linecap="round"/>') },
  ballon: { nom: 'Ballon', dessin: svg('<circle cx="24" cy="24" r="18" fill="#fff"/><path d="M24 24C18 16 19 9 24 6c8 0 14 4 17 11-7 0-13 2-17 7z" fill="#ff4f3d"/><path d="M24 24c9 0 14 3 17 8-3 6-9 10-15 10 2-8 1-13-2-18z" fill="#2b50d8"/><path d="M24 24C20 31 14 35 9 34c-4-6-4-13-1-19 5 6 10 9 16 9z" fill="#ffc53d"/><circle cx="24" cy="24" r="4" fill="#fff"/>') },
  confiture: { nom: 'Confiture', dessin: svg('<path d="M12 18h24v18a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6z" fill="#e8307a"/><path d="M16 23v11" stroke="#ff9cc4" stroke-width="4" stroke-linecap="round"/><rect x="9" y="8" width="30" height="10" rx="4" fill="#fff"/><path d="M15 8v10M24 8v10M33 8v10" stroke="#ff7f9f" stroke-width="4"/>') },
  bulle: { nom: 'Bulle', dessin: svg('<circle cx="24" cy="24" r="18" fill="#8fe3ff" fill-opacity=".55" stroke="#e9fbff" stroke-width="3"/><path d="M14 20c2-5 5-7 9-8" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round"/><circle cx="33" cy="32" r="2.500" fill="#fff"/>') },
};
const NOMS = Object.keys(OBJETS);
// ce que le moteur compte (`tableau` dans outils/scene-test/vroum/src/lib.rs), puis x, z et pilote de chaque kart à partir de KART
const PHASE = 0, TEMPS = 1, TOUR = 2, RANG = 3, VITESSE = 4, GAZ = 5, CRISSE = 6, HERBE = 7, ELAN = 8, TOUPIE = 9, OBJET = 10, TIRAGE = 11, FINI = 12, PROG = 13, ECART = 14, KART = 15, FEU = 0, COURSE = 1;
const borne = (v, a, b) => Math.max(a, Math.min(b, v)), rang = n => n === 1 ? '1<sup>er</sup>' : `${n}<sup>e</sup>`, chrono = t => { const c = Math.round(t * 10); return `${Math.floor(c / 600)}:${String(Math.floor(c / 10) % 60).padStart(2, '0')},${c % 10}`; };
const tirer = (sauf = '') => { const L = IDS.filter(c => c !== sauf); return L[Math.random() * L.length | 0]; }; // un autre circuit que celui qu'on vient de voir
function premier() { const c = new URLSearchParams(location.search).get('circuit') || lire('vroum:circuit'); return CIRCUITS[c] ? { choisi: c, lieu: c } : c === 'hasard' ? { choisi: c, lieu: tirer() } : { choisi: 'prairie', lieu: 'prairie' }; }
export const preparer = async (root, tactile) => { const d = premier(), densite = tactile ? 1.6 : 2, s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite, lieu: d.lieu }); return (r, o) => start(r, o, { ...s, ...d, densite }); };

function start(root, { tactile, done }, { moteur, toile, changerScene, choisi, lieu, densite }) {
  const ui = E('jeu vroum', `<div class="vr-voile"></div><div class="vr-vite"></div><div class="vr-rang"></div><div class="vr-tour"></div><div class="vr-objet"></div><canvas class="vr-carte"></canvas><div class="vr-pop"></div><div class="panneau"></div>`); root.append(ui);
  const $ = s => ui.querySelector(s), panel = $('.panneau'), popEl = $('.vr-pop'), rangEl = $('.vr-rang'), tourEl = $('.vr-tour'), viteEl = $('.vr-vite'), carteEl = $('.vr-carte'); let objEl = $('.vr-objet');
  let st = 'load', dead = false, over = false, T = moteur.tableau(), niv = 1, ici = lieu, pret = true, fond = null, place = 0; const held = new Set(), vis = {}, tact = { x: 0, frein: false }, mus = musique(), faces = new Image(); faces.src = new URL('img/pilotes.webp', import.meta.url).href;
  { const n = +(lire('vroum:choix') || 1); if (NIVEAUX[n]) niv = n; }
  const cle = () => `vroum:record:${lieu === 'prairie' ? '' : lieu + ':'}${niv}`, record = () => +lire(cle()) || 0, setSt = s => { st = s; ui.dataset.st = s; };

  // change de circuit ; un choix fait pendant le voyage est suivi aussitôt après
  async function voyager(id) {
    choisi = id; ecrire('vroum:circuit', id); if (id === 'hasard') id = tirer(lieu); lieu = id; regler(niv); if (!pret || ici === id) return; pret = false; ui.classList.add('voyage'); ui.style.setProperty('--ciel', CIRCUITS[id].ciel); popEl.replaceChildren(); await new Promise(r => setTimeout(r, 220)); if (dead) return;
    vue.arreter(); moteur.quitter(); let rate = null; while (!dead && ici !== lieu) { const vers = lieu; ui.style.setProperty('--ciel', CIRCUITS[vers].ciel); try { await changerScene(vers); ici = vers; } catch (e) { if (rate === vers) throw e; rate = vers; console.warn('Ce circuit ne se charge pas, on reste ici.', e); lieu = ici; } } if (dead) return; // sans réseau, on garde le circuit d'avant
    if (choisi !== 'hasard') choisi = ici; moteur.arriver(ici); mus.morceau(ici); regler(niv); T = moteur.tableau(); carte(); pret = true; image(.016); moteur.dessiner(); vue.partir(); ui.classList.remove('voyage');
  }

  /* ── Déroulement ── */
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R'), AILLEURS = bouton('KeyC', 'Circuits', 'C');
  function intro() {
    setSt('choix'); const c = E('carte', `<h2>Vroum</h2><div class="vr-circuits"><button type="button" data-c="hasard"><i>${DE}</i><span>Au hasard</span></button>${IDS.map(c => `<button type="button" data-c="${c}" style="--c:${CIRCUITS[c].ciel}"><img alt="" src="img/${c}.jpg"><span>${CIRCUITS[c].nom}</span></button>`).join('')}</div><div class="choix">${NIVEAUX.map(n => `<button type="button">${n}</button>`).join('')}</div>
      <dl class="cmd">${tactile ? '<dt>Pouce gauche</dt><dd>tourner</dd><dt><kbd>Déraper</kbd></dt><dd>garde appuyé, puis lâche\u00a0: élan\u00a0!</dd><dt>Surprise</dt><dd>touche son image</dd>' : '<dt><kbd>↑</kbd><kbd>←</kbd><kbd>→</kbd></dt><dd>rouler et tourner</dd><dt><kbd>Espace</kbd></dt><dd>déraper : garde appuyé, puis lâche\u00a0: élan\u00a0!</dd><dt><kbd>E</kbd></dt><dd>utiliser ta surprise</dd>'}</dl><p class="record"></p>${boutons('Jouer')}`);
    c.querySelectorAll('.choix button').forEach((b, i) => { b.onclick = () => { b.blur(); audio.unlock(); audio.select(); regler(i); }; }); c.querySelectorAll('.vr-circuits button').forEach(b => { b.onclick = () => { b.blur(); audio.unlock(); audio.select(); voyager(b.dataset.c); }; }); panel.replaceChildren(c); regler(niv);
  }
  function regler(i) { niv = i; moteur.niveau(i); ecrire('vroum:choix', String(i)); panel.querySelectorAll('.choix button').forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); }); panel.querySelectorAll('.vr-circuits button').forEach(b => { b.classList.toggle('on', b.dataset.c === choisi); b.setAttribute('aria-pressed', b.dataset.c === choisi); }); const r = panel.querySelector('.record'); if (!r) return; r.textContent = record() ? `Ton record : ${chrono(record())}` : ''; r.hidden = !record(); }
  function begin() { if (!pret) return; audio.unlock(); held.clear(); popEl.replaceChildren(); moteur.commencer(); T = moteur.tableau(); place = 0; rangEl.innerHTML = rang(T[RANG]); tableau(); setSt('play'); panel.replaceChildren(); mus.arreter(); }
  async function rejouer() { if (choisi === 'hasard') { panel.replaceChildren(); await voyager('hasard'); if (dead) return; } begin(); } // au hasard : un nouveau circuit à chaque course
  function pause() { if (st !== 'play') return; setSt('pause'); moteur.pause(true); held.clear(); mus.silence(); mus.arreter(); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, AILLEURS, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); moteur.pause(false); panel.replaceChildren(); vue.reprendre(); if (T[PHASE] !== FEU) mus.lancer(T[TOUR] >= TOURS - 1 && T[PHASE] === COURSE); }
  const portrait = k => `<i style="background-position:${k / 7 * 100}% 0"></i>`;
  function fin(t, n, ...ordre) {
    const vieux = record(), neuf = !vieux || t < vieux; if (neuf) ecrire(cle(), String(t)); setSt('end'); mus.silence(); place = n;
    panel.replaceChildren(E('carte', `<h2 class="vr-fin">${rang(n)}${n === 1 ? ' !' : ''}</h2><p class="vr-temps">${chrono(t)}</p><p class="record">${neuf ? 'Nouveau record !' : `Ton record : ${chrono(vieux)}`}</p><ol class="vr-ordre">${ordre.map((k, i) => `<li${i === n - 1 ? ' class="moi"' : ''} style="--k:${KARTS[k]}">${portrait(k)}</li>`).join('')}</ol>${boutons('Rejouer', AILLEURS, QUITTER)}`));
  }
  const pop = (t, c = '', d = 1300) => { const e = E('p ' + c, t); popEl.replaceChildren(e); setTimeout(() => e.remove(), d); };
  function tableau() { tourEl.innerHTML = `Tour <b>${borne(T[TOUR] + 1, 1, TOURS)}</b>/${TOURS}`; }
  let vuObj = '-'; function poche() { const o = T[OBJET] < 0 ? '' : NOMS[T[OBJET]], tire = !!T[TIRAGE], id = o + (tire ? '?' : ''); if (id === vuObj) return; if (tire) bruit('tic'); vuObj = id; objEl.innerHTML = o ? `<i>${OBJETS[o].dessin}</i>${tactile ? '' : '<kbd>E</kbd>'}` : ''; objEl.classList.toggle('plein', !!o && !tire); objEl.classList.toggle('vide', !o); }

  /* ── Ce que le moteur raconte ── */
  const FAITS = {
    bruit, feu(k) { bruit('feu'); pop(String(3 - k), 'gros', 900); }, partez() { bruit('partez'); pop('Partez !', 'gros'); mus.lancer(); }, canon() { bruit('elan', 2); pop('Départ canon !'); }, remis: () => pop('Hop !'), figure: () => pop('Joli saut !'), demitour: () => pop('Demi-tour !', 'gros', 400),
    tour(t) { tableau(); bruit('tour'); if (t === TOURS - 1) { pop('Dernier tour !', 'gros'); mus.lancer(true); } else pop(`Tour ${t + 1}`, 'gros'); },
    rang(r) { rangEl.innerHTML = rang(r); rangEl.classList.remove('bouge'); void rangEl.offsetWidth; rangEl.classList.add('bouge'); }, arrivee(n) { pop(n <= 3 ? 'Bravo !' : 'Arrivée !', 'gros', 2200); audio.badge(); }, fin,
  };

  /* ── Petite carte ── */
  let CT; function carte() { const L = moteur.trace(), n = L.length / 2 - 1, X = i => L[i * 2], Z = i => L[i * 2 + 1]; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < n; i++) { a = Math.min(a, X(i)); b = Math.max(b, X(i)); c = Math.min(c, Z(i)); d = Math.max(d, Z(i)); } const t = 300, e = (t - 52) / Math.max(b - a, d - c); carteEl.width = t; carteEl.height = t; CT = { x: x => (x - (a + b) / 2) * e + t / 2, z: z => (z - (c + d) / 2) * e + t / 2, t }; fond = document.createElement('canvas'); fond.width = fond.height = t; const g = fond.getContext('2d'); const tr = (w, k) => { g.beginPath(); for (let i = 0; i < n; i++) g.lineTo(CT.x(X(i)), CT.z(Z(i))); g.closePath(); g.lineWidth = w; g.strokeStyle = k; g.lineJoin = 'round'; g.stroke(); }; tr(21, '#1c2a78cc'); tr(12, '#fff'); g.fillStyle = '#1c2a78'; g.fillRect(CT.x(X(n)) - 3, CT.z(Z(n)) - 9, 6, 18); }
  function dessinCarte() { const g = carteEl.getContext('2d'); g.clearRect(0, 0, CT.t, CT.t); g.drawImage(fond, 0, 0); for (let n = 7; n >= 0; n--) { const x = CT.x(T[KART + n * 3]), y = CT.z(T[KART + n * 3 + 1]), k = T[KART + n * 3 + 2], m = !n, r = m ? 21 : 13; g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = KARTS[k]; g.fill(); g.clip(); if (faces.complete && faces.naturalWidth) g.drawImage(faces, k * COTE, 0, COTE, COTE, x - r, y - r, r * 2, r * 2); g.restore(); g.beginPath(); g.arc(x, y, r, 0, 7); g.lineWidth = m ? 5 : 3; g.strokeStyle = m ? '#fff' : KARTS[k]; g.stroke(); } }

  // les touches tenues, comme le moteur les attend : gauche 1, droite 2, gaz 4, frein 8, dérapage 16 ; au doigt, le kart accélère tout seul (32)
  const touches = () => (held.has('L') ? 1 : 0) | (held.has('R') ? 2 : 0) | (held.has('U') ? 4 : 0) | (held.has('D') || tact.frein ? 8 : 0) | (held.has('S') ? 16 : 0) | (tactile || document.documentElement.classList.contains('touch') ? 32 : 0);
  let nImg = 0; function image(dt) {
    moteur.volant(tact.x); moteur.robot(!!vis.auto); moteur.avancer(dt, touches()); T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x);
    if (st === 'play') { poche(); if (nImg++ % 2 === 0) dessinCarte(); const elan = !!T[ELAN]; viteEl.style.opacity = elan && !T[TOUPIE] ? .75 : 0; if (elan) viteEl.style.rotate = (nImg % 3) * 7 + 'deg'; if (!vis.muet) mus.moteur(T[PHASE] === FEU ? (held.has('U') ? 14 : 2) : T[VITESSE], T[GAZ], !!T[CRISSE], !!T[HERBE], elan); } else viteEl.style.opacity = 0;
  }
  const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', densite, tactile });

  /* ── Clavier ── */
  const MAP = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', ArrowDown: 'D', KeyS: 'D' }, quitter = () => { if (over) return; over = true; mus.arreter(); done({}); };
  const kd = e => {
    if (st === 'choix' && MAP[e.code]) { e.preventDefault(); if (e.repeat) return; const m = MAP[e.code]; audio.select(); if (m === 'L' || m === 'R') { const C = ['hasard', ...IDS]; voyager(C[(C.indexOf(choisi) + (m === 'R' ? 1 : C.length - 1)) % C.length]); } else regler(borne(niv + (m === 'U' ? -1 : 1), 0, 2)); return; }
    if (MAP[e.code]) { e.preventDefault(); held.add(MAP[e.code]); return; } if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; }
    if (e.code === 'Space') { e.preventDefault(); if (st === 'choix') begin(); else if (st === 'end') { if (pret) rejouer(); } else if (st === 'pause') { audio.unlock(); reprendre(); } else if (st === 'play') held.add('S'); }
    else if (e.code === 'Enter' && st === 'choix') begin(); else if (e.code === 'Enter' && st === 'end') { if (pret) rejouer(); } else if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') { if (st === 'play') moteur.lancer(); }
    else if (e.code === 'KeyR' && st === 'pause') begin(); else if (e.code === 'KeyC' && (st === 'pause' || st === 'end')) { mus.arreter(); mus.silence(); held.clear(); popEl.replaceChildren(); moteur.accueil(); T = moteur.tableau(); intro(); } else if (e.code === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (e.code === 'Escape') { if (st === 'play') pause(); else quitter(); }
  }, ku = e => { if (MAP[e.code]) held.delete(MAP[e.code]); if (e.code === 'Space') held.delete('S'); }; addEventListener('keydown', kd); addEventListener('keyup', ku); mus.morceau(ici); carte(); intro(); vue.partir();
  return {
    bilan: () => ({ score: T[FINI] || undefined, gagne: !!T[FINI] && (place || T[RANG]) === 1, choix: `${CIRCUITS[lieu].nom}, ${NIVEAUX[niv]}` }), etat: () => st, pause, reprendre, sonNeuf() { mus.neuf(); if (st === 'play' && T[PHASE] !== FEU) mus.lancer(mus.vite); },
    destroy() { dead = true; vue.detruire(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); mus.arreter(); mus.couper(); ui.remove(); },
    dbg: { lieux: IDS, vis, held, tact, begin, regler, voyager, image, moteur, toile, get pret() { return pret; }, get T() { return T; }, get st() { return st; }, get G() { return { t: T[TEMPS], phase: ['feu', 'course', 'fini'][T[PHASE]], tour: T[TOUR], rang: T[RANG] }; }, poche(b) { objEl.remove(); objEl = b.firstChild; objEl.classList.add('vr-objet'); vuObj = '-'; }, stop: vue.arreter, go: vue.partir,
      // avance de s secondes ; bot(T, held) peut appuyer sur les touches, vis.auto = true laisse le pilote automatique conduire
      sim(s, bot) { vue.arreter(); const cx = audio.ctx; audio.ctx = null; vis.muet = true; for (let i = 0; i < s * 60 && (st === 'play' || st === 'end'); i++) { bot?.(T, held); image(1 / 60); } audio.ctx = cx; vis.muet = false; moteur.dessiner(); return { st, t: +T[TEMPS].toFixed(1), rang: T[RANG], tour: T[TOUR], prog: +T[PROG].toFixed(2), v: +T[VITESSE].toFixed(1), d: +T[ECART].toFixed(1), objet: T[TIRAGE] || T[OBJET] < 0 ? null : NOMS[T[OBJET]], fini: T[FINI] }; } },
  };
}
