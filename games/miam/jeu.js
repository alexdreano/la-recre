// « Miam » : des crêpes et des pizzas de plus en plus folles, à préparer avant que l'animal ait trop faim.
// Règles, gestes, animaux et image viennent de rust/ (source : outils/scene-test/miam). Ici : fiches, commande, jauge, touches, sons.
import { audio } from './son.js';
import { E, bouton } from './cadre.js';
import { creerMusique, B } from './musique.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';

const COEURS = 3, DENSITE = 2, nf = v => Math.round(v).toLocaleString('fr-FR');
const COEUR = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.5 2.5 12 2.5 8.3A5 5 0 0 1 12 6a5 5 0 0 1 9.500 2.3C21.500 12 19 15.500 12 21z"/><path class="b" d="M5.300 8.600a2.600 2.600 0 0 1 2.300-2.500"/></svg>', ETOILE = c => `<svg viewBox="0 0 24 24" class="${c}"><path d="M12 2l3 6.600 7.200.8-5.400 4.900 1.500 7.100L12 17.800l-6.300 3.600 1.500-7.100L1.800 9.400 9 8.600z"/></svg>`;
const MAIN = '<svg viewBox="0 0 48 56"><path d="M17 27V8a4.500 4.500 0 0 1 9 0v14l12.500 3.200c4 1 6 3.800 5.500 8L42.500 45c-.7 5-4 8-9 8H25c-4 0-6.500-1.500-8.700-4.600L6.500 34.500c-1.700-2.600-1-5 1-6.200 2-1.200 4.300-.7 6 1.200z" fill="#fff" stroke="#4a1530" stroke-width="3" stroke-linejoin="round"/></svg>';
// les gestes et leurs touches, puis les moments d'une commande : dans l'ordre du moteur
const GESTES = { pate: ['←', '→'], sauce: ['←', '→'], roule: ['←', '↑', '↓', '→'], saute: ['Espace', '←', '→'], garnit: ['←', '→', 'Espace'], secoue: ['←', '→'], creme: ['Espace'], four: ['Espace'], coupe: ['←', '→'], sert: ['Espace'] }, NOMS = Object.keys(GESTES), PH = ['', 'arrive', 'cuisine', 'mange', 'fache', 'pause', 'fin'];
// img/garnitures.webp : neuf vignettes de 120 points par rangée, dans l'ordre de GARNITURES (recettes.rs)
const GARN = 'tomate champignon olive basilic oeuf brocoli crevette piment fraise banane kiwi myrtille cerise chamallow glace donut canard chaussette cactus etoile bougie de planete couronne poisson ampoule fleur'.split(' '), PLANCHE = new Image();
const carre = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; }, vignette = k => { const c = carre(120), i = GARN.indexOf(k); c.getContext('2d').drawImage(PLANCHE, i % 9 * 120, Math.floor(i / 9) * 120, 120, 120, 0, 0, 120, 120); return c; };
export const preparer = async (root, tactile) => { PLANCHE.src = new URL('img/garnitures.webp', import.meta.url).href; const [s] = await Promise.all([ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: DENSITE }), PLANCHE.decode()]); return (r, o) => start(r, o, s); };

function start(root, { best = 0, garder, tactile, done }, { moteur, toile }) {
  const ui = E('jeu miam', `<svg class="mi-defs" width="0" height="0"><linearGradient id="mi-or" x2="0" y2="1"><stop stop-color="#fff3a8"/><stop offset=".5" stop-color="#ffd23e"/><stop offset="1" stop-color="#ff9a2e"/></linearGradient><linearGradient id="mi-coe" x2="0" y2="1"><stop stop-color="#ff8aa0"/><stop offset="1" stop-color="#f02a58"/></linearGradient></svg><div class="mi-score"><b>0</b><span></span></div><div class="mi-vie"></div><div class="mi-bulle non"></div><div class="mi-jauge"><u></u><u></u><i></i></div><div class="mi-main">${MAIN}</div><div class="mi-touches"></div><div class="mi-pop"></div><div class="panneau"></div>`);
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), scoreEl = $('.mi-score b'), recEl = $('.mi-score span'), vieEl = $('.mi-vie'), bulle = $('.mi-bulle'), jaugeEl = $('.mi-jauge'), mainEl = $('.mi-main'), touchesEl = $('.mi-touches'), popEl = $('.mi-pop');
  // T : points, cœurs, servis, numéro, temps qui reste (0 à 1), commande lue, pressé, jauge (vue, valeur, bon, parfait, place), main (vue, place, appuie), touches, reste, durée, fautes, geste, moment, depuis, étape, animal
  let st = 'load', over = false, record = best, T = moteur.tableau(), temps = 0, dit = '', w = -1, menu = [], doigt = null; const vis = {}, musique = creerMusique(), setSt = s => { st = s; ui.dataset.st = s; };
  function dessine() { const [score, vie] = T, d = `${score} ${vie} ${record}`; if (d === dit) return; dit = d; scoreEl.textContent = nf(score); vieEl.innerHTML = Array.from({ length: COEURS }, (_, i) => `<i${i < vie ? '' : ' class="non"'}>${COEUR}</i>`).join(''); recEl.textContent = record ? 'Record ' + nf(record) : ''; }
  const place = (e, x, y, max = 1e9) => { e.style.transform = `translate(${Math.min(max, (x + 1) / 2 * innerWidth)}px,${(1 - y) / 2 * innerHeight}px)`; };
  // la jauge, la main qui montre le geste, le temps qui reste
  function guide(dt) {
    temps += dt; const jeu = st === 'play', j = jeu && !!T[7]; jaugeEl.classList.toggle('oui', j); if (j) { const [u1, u2, i] = jaugeEl.children, p = v => v * 100 + '%'; u1.style.bottom = p(T[9]); u1.style.height = p(T[10] - T[9]); u2.style.bottom = p(T[11]); u2.style.height = p(T[12] - T[11]); i.style.bottom = p(T[8]); place(jaugeEl, T[13], T[14], innerWidth - 32); } if (!jeu) return;
    mainEl.classList.toggle('oui', !!T[15]); if (T[15]) { place(mainEl, T[16], T[17]); mainEl.classList.toggle('bas', !!T[18]); }
    touchesEl.classList.toggle('oui', !!T[19]); const n = touchesEl.children.length; [...touchesEl.children].forEach((e, i) => e.classList.toggle('on', n > 1 ? (temps * 3 | 0) % n === i : temps * 2 % 1 < .5));
    const r = bulle.querySelector('.v'); if (r && T[5]) { const f = T[4], l = Math.round(f * 1000) / 10; if (l !== w) { w = l; r.setAttribute('stroke-dasharray', `${l} 200`); r.style.stroke = f > .5 ? '#3fcf7a' : f > .25 ? '#ffb52e' : '#ff3d5a'; } } bulle.classList.toggle('vite', !!T[6]);
    const s = bulle.querySelector('.mi-tps'), L = bulle.offsetWidth; if (s && L && s.ok !== L) { s.ok = L; const W = L + 12, H = bulle.offsetHeight + 12; s.querySelectorAll('rect').forEach(e => { e.setAttribute('x', 3); e.setAttribute('y', 3); e.setAttribute('width', W - 6); e.setAttribute('height', H - 6); }); s.querySelector('.f').style.stroke = '#4a153033'; }
  }
  const pop = h => { const e = E('', h); popEl.replaceChildren(e); setTimeout(() => e.remove(), 1250); };

  /* ── Ce que le moteur raconte ── */
  const FAITS = {
    son: (nom, v) => B[nom](v), voix: (hum, v) => B.voix(v, hum), bulle: oui => bulle.classList.toggle('non', !oui), geste(i) { touchesEl.innerHTML = GESTES[NOMS[i]].map(t => `<kbd>${t}</kbd>`).join(''); },
    commande(...l) { // les garnitures, leurs nombres, puis le numéro du plat
      const n = l.pop(), k = l.length / 2; musique.rythme(n); w = -1; bulle.innerHTML = `<svg class="mi-tps"><rect class="f" rx="33"/><rect class="v" rx="33" pathLength="100" stroke-dasharray="100 200"/></svg><canvas width="264" height="264"></canvas><div class="mi-gar${k > 2 ? ' deux' : ''}">${l.slice(0, k).map((q, i) => `<div data-k="${q}"><b>${l[k + i]}</b></div>`).join('')}</div>`; for (const e of bulle.querySelectorAll('[data-k]')) e.prepend(vignette(e.dataset.k));
    },
    compte(k, n) { const e = bulle.querySelector(`[data-k=${k}]`); e.lastChild.textContent = n || '✓'; e.classList.toggle('fait', !n); },
    etoiles(e, pts) { pop([0, 1, 2].map(i => ETOILE(i < e ? '' : 'non')).join('')); if (e) setTimeout(() => st === 'play' && pop(`+${pts}`), 750); }, coeur: () => pop(COEUR.replace('<svg', '<svg class="non"')),
    fin(score, servis) { const rec = score > record; record = Math.max(record, score); garder(Math.round(record)); setSt('end'); musique.arrete(); const s = servis > 1 ? 's' : '', c = E('carte', `<h2>${nf(score)}</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${nf(record)}`}</p><p>${servis} plat${s} servi${s}</p><div class="mi-menu"></div>${boutons('Rejouer', QUITTER)}`); c.querySelector('.mi-menu').append(...menu.slice(-(innerWidth < innerHeight ? 5 : innerHeight < 620 ? 6 : 10))); panel.replaceChildren(c); audio.badge(); },
  };
  // les photos que le moteur vient de prendre : le plat commandé, puis chaque plat servi, pour la fin
  function photo(nom, n, o) { const c = nom === 'menu' ? carre(n) : bulle.querySelector('canvas'); c?.getContext('2d').putImageData(new ImageData(o, n, n), 0, 0); if (nom === 'menu') menu.push(c); }
  function tour(dt) { moteur.avancer(dt, 0); T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi](...x); }
  function image(dt) { tour(dt); for (const p of moteur.photos()) photo(...p); dessine(); guide(dt); }
  const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', densite: DENSITE, tactile });

  /* ── Fiches ── */
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Miam</h2><p>Regarde la commande et cuisine vite !<br>La petite main te montre le geste.</p>${record ? `<p class="record">Ton record : ${nf(record)}</p>` : ''}${boutons('Jouer')}`)); }
  function begin() { audio.unlock(); menu = []; doigt = null; bulle.classList.add('non'); setSt('play'); panel.replaceChildren(); musique.arrete(); moteur.commencer(); T = moteur.tableau(); musique.marche(); vue.reprendre(); }
  function pause() { if (st !== 'play') return; moteur.pause(true); setSt('pause'); doigt = null; musique.arrete(); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); panel.replaceChildren(); moteur.pause(false); musique.marche(); vue.reprendre(); }

  /* ── Doigt et souris : gestes directs ── */
  const ici = e => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e.pointerType === 'mouse', performance.now() / 1000]; };
  const pd = e => { if (st !== 'play' || e.target.closest('button,a') || (e.pointerType === 'mouse' && e.button) || (doigt !== null && !e.isPrimary)) return; try { ui.setPointerCapture(e.pointerId); } catch { /* pointeur déjà parti */ } doigt = e.pointerId; moteur.appuyer(...ici(e)); };
  const pm = e => { if (st === 'play' && (doigt === null || e.pointerId === doigt)) moteur.glisser(...ici(e)); }, pu = e => { if (doigt === null || e.pointerId !== doigt) return; doigt = null; moteur.lever(e.type === 'pointerup', performance.now() / 1000); };
  ui.addEventListener('pointerdown', pd); ui.addEventListener('pointermove', pm); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) ui.addEventListener(n, pu);
  const perdu = () => { doigt = null; moteur.relacher(); }; addEventListener('blur', perdu);

  /* ── Clavier ── */
  const MAP = { ArrowLeft: 0, KeyA: 0, KeyQ: 0, ArrowRight: 1, KeyD: 1, ArrowUp: 2, KeyW: 2, KeyZ: 2, ArrowDown: 3, KeyS: 3 }, quitter = () => { if (over) return; over = true; const score = Math.round(Math.max(record, T[0])); garder(score); done({ score }); };
  const kd = e => {
    if (e.code in MAP) { e.preventDefault(); if (!e.repeat && st === 'play') moteur.fleche(MAP[e.code], true); return; } if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; }
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } else if (st === 'play') moteur.espace(true); }
    else if (e.code === 'KeyR' && st === 'pause') begin(); else if (e.code === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (e.code === 'Escape') { if (st === 'play') pause(); else if (st !== 'load') quitter(); }
  }, ku = e => { if (e.code in MAP) moteur.fleche(MAP[e.code], false); else if (e.code === 'Space' || e.code === 'Enter') moteur.espace(false); }; addEventListener('keydown', kd); addEventListener('keyup', ku);
  dessine(); intro(); vue.partir();

  const G = () => ({ score: T[0], vie: T[1], servis: T[2], n: T[3], reste: T[20], fautes: T[22], ph: PH[T[24]], tp: T[25], pas: T[26] }), geste = () => NOMS[T[23]], x = { get com() { return { temps: T[21], pas: { [T[26]]: [geste()] } }; } };
  return {
    bilan: () => ({ score: T[0] }), etat: () => st, pause, reprendre, sonNeuf() { musique.arrete(); if (st === 'play') musique.marche(); },
    destroy() { musique.arrete(); vue.detruire(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', perdu); ui.remove(); },
    // sim(secondes) joue tout seul ; vis.rate : proportion de gestes ratés exprès ; aller('garnit') s'arrête au début d'un geste
    dbg: { vis, begin, moteur, toile, image, pas: tour, x, get G() { return G(); }, get T() { return T; }, get st() { return st; }, stop: vue.arreter, go: vue.partir, robot: (oui = true) => moteur.robot(oui, vis.rate ?? 0),
      sim(s, jusque, bot = true) { vue.arreter(); musique.arrete(); const cx = audio.ctx; audio.ctx = null; moteur.robot(bot, vis.rate ?? 0); for (let i = 0; i < s * 60 && st === 'play' && !jusque?.(G(), x); i++) tour(1 / 60); moteur.robot(false, 0); audio.ctx = cx; image(0); moteur.dessiner(); const g = G(); return { st, ph: g.ph, geste: geste(), n: g.n, score: g.score, vie: g.vie, reste: +g.reste.toFixed(1), sur: +T[21].toFixed(1), fautes: g.fautes }; },
      aller(k, dt = 0) { return this.sim(60, (g, y) => g.ph === 'cuisine' && y.com.pas[g.pas][0] === k && g.tp > dt); } },
  };
}
