// « Ouf » : un pompier, une ville, et toutes les petites catastrophes du jour.
// Règles, mouvements et image viennent de rust/ (source : outils/scene-test/ouf). Ici : fiches, touches, sons.
import { audio } from './son.js';
import { E, bouton } from './cadre.js';
import { creerMusique, bruit } from './musique.js';
import { ouvrirScene, piloter, surImage } from '../../commun/rendu/scene.js';

const COEUR = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 28C5 20 3 14 3 10.500A6.700 6.700 0 0 1 16 8a6.700 6.700 0 0 1 13 2.500C29 14 27 20 16 28z" fill="#ff4d5f"/><path d="M7 11a3.600 3.600 0 0 1 4-3.600" fill="none" stroke="#ffd0d6" stroke-width="2.600" stroke-linecap="round"/></svg>', CASQUE = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 23c3-1 4-3 4-7a10 10 0 0 1 20 0c0 4 1 6 4 7-8 3-20 3-28 0z" fill="#f0393f"/><path d="M14 5.500q2-1.500 4 0V16h-4z" fill="#ffc53a"/><path d="M11.500 14h9v4q0 3.500-4.500 5.500-4.500-2-4.500-5.500z" fill="#ffd86a"/></svg>';
const FACE = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#fff"/><circle cx="11.500" cy="14" r="2" fill="#2c2550"/><circle cx="20.500" cy="14" r="2" fill="#2c2550"/><path fill="none" stroke="#2c2550" stroke-width="2.400" stroke-linecap="round"/></svg>';
// dans l'ordre des règles (SECOURS dans regles.rs)
const SECOURS = [['chat', 'Minou a le vertige'], ['balcon', 'Mamie est enfermée dehors'], ['ballons', "Elle s'envole !"], ['etoile', 'Une étoile est tombée'], ['oisillons', 'Tombés du nid'], ['barbecue', 'Les saucisses ont trop chaud'], ['gateau', 'Mamie a cent ans'], ['dragon', 'Le dragon a le hoquet'], ['maison', 'La soupe a brûlé'], ['fleurs', 'Les fleurs ont soif'], ['chatons', 'Sautez, les chatons !'], ['piano', 'Jour de déménagement'], ['danseuse', "La danseuse a trop d'élan"], ['oeufs', 'La poule est montée sur le toit'], ['lessive', 'Le vent vole le linge']];
const PHASES = ['repos', 'route', 'arrive', 'agit', 'bravo', 'perdu', 'fin'], OUTILS = ['echelle', 'lance', 'toile'], COEURS = 3, DENSITE = 1.5;
// les mots qui sautent à l'image (Mot dans lib.rs)
const MOTS = [['Ouf !', 'ouf'], ['Oh non…', 'oups'], ['Aïe !', 'oups'], ['Flap !', 'oups'], ['Bzzt !', 'oups'], ['Glou glou !', ''], ['Hic !', ''], ['Brrr !', 'oups'], ['Hé !', 'oups'], ['Atchoum !', 'oups'], ['Pouah !', 'oups'], ['Oups !', 'oups']];
const borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const preparer = async (root, tactile) => { const s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: tactile ? 1.35 : DENSITE }); return (r, o) => start(r, o, s); };

function start(root, { best = 0, garder, tactile, done }, { moteur, toile }) {
  const ui = E('jeu ouf', `<div class="of-haut"><div class="capsule of-coeurs">${`<i>${COEUR}</i>`.repeat(COEURS)}</div><div class="capsule of-calme">${FACE}<span><i></i></span><b></b></div></div><div class="capsule of-score">${CASQUE}<b>0</b></div><div class="of-titre"></div><div class="of-pops"></div><div class="panneau"></div>`); root.append(ui);
  const $ = s => ui.querySelector(s), panel = $('.panneau'), coeurs = [...ui.querySelectorAll('.of-coeurs i')], jauge = $('.of-calme span i'), calme = $('.of-calme'), compte = $('.of-calme b'), bouche = $('.of-calme path'), scoreBox = $('.of-score'), scoreEl = $('.of-score b'), titre = $('.of-titre'), pops = $('.of-pops'), vis = {}, K = {}, mus = creerMusique();
  // T : sauvetages, cœurs, situation, étape, fait, à faire, patience, rang du secours, heure, la lance arrose, ce qu'elle touche
  let st = 'load', over = false, record = best, T = moteur.tableau(), temps = 0, presse = -9; const setSt = s => { st = s; ui.dataset.st = s; }, bouge = e => { e.classList.remove('hop'); void e.offsetWidth; e.classList.add('hop'); };
  const pop = (k, x, y) => { const [t, c] = MOTS[k], e = E('p ' + c, t), w = ui.clientWidth, h = ui.clientHeight; e.style.left = borne((x + 1) / 2 * w, 90, w - 90) + 'px'; e.style.top = borne((1 - y) / 2 * h, 130, h - 30) + 'px'; pops.append(e); setTimeout(() => e.remove(), c === 'ouf' ? 2000 : 1200); };
  function maj() { scoreEl.textContent = T[0]; coeurs.forEach((c, i) => c.classList.toggle('non', i >= T[1])); }
  const etapes = () => { compte.textContent = T[5] > 1 ? `${T[4]}/${T[5]}` : ''; }, avance = () => { etapes(); bouge(calme); }, ambiance = h => h === 3 ? 2 : h === 2 ? 1 : 0;

  /* ── Fiches ── */
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R'), nb = n => `${n} sauvetage${n > 1 ? 's' : ''}`;
  function intro() { setSt('intro'); mus.lieu(0); panel.replaceChildren(E('carte', `<h2>Ouf</h2><p>Un chat perché, un gâteau en feu, un piano qui tombe…<br>Vite, on a besoin de toi !</p><dl>${tactile ? '<dt>Ton doigt</dt><dd>glisse n\'importe où pour guider</dd>' : '<dt>Souris</dt><dd>guider le pompier</dd><dt><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></dt><dd>ou au clavier</dd>'}</dl>${record ? `<p class="record">Ton record : ${nb(record)}</p>` : ''}${boutons('Jouer')}`)); }
  function begin(id) { audio.unlock(); moteur.commencer(SECOURS.findIndex(s => s[0] === id)); T = moteur.tableau(); pops.replaceChildren(); titre.classList.remove('on'); maj(); setSt('play'); panel.replaceChildren(); for (const k in K) K[k] = false; mus.lieu(0, true); mus.jouer(); }
  function pause() { if (st !== 'play') return; setSt('pause'); moteur.pause(true); mus.arreter(); bruit.eau(0); for (const k in K) K[k] = false; panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); moteur.pause(false); panel.replaceChildren(); mus.jouer(); vue.reprendre(); }

  /* ── Ce que le moteur raconte ── */
  const FAITS = {
    pop, route(h) { titre.classList.remove('on'); if (st === 'play') { bruit.sirene(); mus.lieu(ambiance(h)); } }, arrive(id, o) { titre.textContent = SECOURS[id][1]; titre.classList.add('on'); etapes(); bruit.arrive(OUTILS[o]); }, agit() { titre.classList.remove('on'); },
    bravo() { maj(); bouge(scoreBox); bruit.ouf(); }, perdu() { maj(); bouge(coeurs[T[1]]); bruit.perdu(); }, coeur() { maj(); bouge(coeurs[T[1] - 1]); bruit.coeur(); }, meurt(n) { garder(n); setSt('dying'); mus.arreter(1.2); },
    prend: n => bruit.prend(n), pose(n) { bruit.pose(n); avance(); }, pique: g => bruit.pique(g), bondit: () => bruit.bondit(), crie: g => bruit.crie(g), allume: () => bruit.allume(), eteint(n) { bruit.eteint(n); avance(); }, boit(n) { bruit.boit(n); avance(); }, mouille: () => bruit.mouille(), hoquet: () => bruit.hoquet(),
    annonce: k => bruit.annonce(k), saute: k => bruit.saute(k), rebond(k, n) { bruit.rebond(n, k); avance(); }, botte: () => bruit.botte(), poum: () => bruit.poum(), rate: k => bruit.rate(k),
    fin() { const rec = T[0] > record; record = Math.max(record, T[0]); garder(record); setSt('end'); bruit.fin(rec); panel.replaceChildren(E('carte', `<h2>${T[0]}</h2><p>${T[0] ? `${T[0] > 1 ? 'sauvetages' : 'sauvetage'}, et toute la ville te dit merci.` : 'sauvetage… Même les pompiers ont des jours comme ça.'}</p>${record ? `<p class="record">${rec ? 'Nouveau record !' : `Ton record : ${nb(record)}`}</p>` : ''}${boutons('Rejouer', QUITTER)}`)); },
  };
  function image(dt) {
    temps += dt; if (vis.auto !== robot) moteur.robot((robot = vis.auto) ?? -1); moteur.avancer(dt, st === 'play' ? (K.ArrowLeft ? 1 : 0) | (K.ArrowRight ? 2 : 0) | (K.ArrowUp ? 4 : 0) | (K.ArrowDown ? 8 : 0) : 0); T = moteur.tableau(); for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x);
    const agit = T[3] === 3, c = T[6]; bruit.eau(T[9] && st === 'play' ? 1 : 0, T[10]); mus.vivre(agit ? 1 - c : 0); if (T[2] < 0 || st !== 'play') return;
    jauge.style.transform = `scaleX(${borne(c)})`; jauge.style.backgroundColor = c > .5 ? '#7fe08a' : c > .25 ? '#ffc53a' : '#ff5f6a'; const vite = agit && c < .25; calme.classList.toggle('vite', vite); bouche.setAttribute('d', `M10 20Q16 ${(21 + (c - .45) * 7).toFixed(1)} 22 20`); if (vite && temps - presse > .55) { presse = temps; bruit.presse(); }
  }
  let robot; const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', densite: tactile ? 1.35 : DENSITE, tactile });

  /* ── Commandes : la souris montre, le doigt entraîne, les flèches poussent ── */
  const souris = e => { if (e.pointerType === 'touch' || tactile && e.isTrusted && e.pointerType !== 'mouse' || st !== 'play') return; moteur.viser(...surImage(root, e.clientX, e.clientY)); }; root.addEventListener('pointermove', souris); root.addEventListener('pointerdown', souris);
  const doigt = { x: 0, y: 0, prend(x, y) { doigt.x = x; doigt.y = y; moteur.prend(); }, glisse(x, y) { if (st !== 'play') return; moteur.glisse(x - doigt.x, y - doigt.y); doigt.x = x; doigt.y = y; } };
  const LETTRES = { KeyW: 'ArrowUp', KeyA: 'ArrowLeft', KeyS: 'ArrowDown', KeyD: 'ArrowRight' }, quitter = () => { if (over) return; over = true; done({ score: Math.max(record, T[0]) }); };
  const kd = e => {
    const c = LETTRES[e.code] ?? e.code; if (c.startsWith('Arrow')) { e.preventDefault(); if (st === 'play') K[c] = true; return; } if (c === 'Space') e.preventDefault(); if (e.repeat) return;
    if (c === 'Space' || c === 'Enter') { if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } }
    else if (c === 'KeyR' && (st === 'pause' || st === 'end')) begin(); else if (c === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (c === 'Escape') { if (st === 'play') pause(); else if (['intro', 'pause', 'end'].includes(st)) quitter(); }
  }, ku = e => { K[LETTRES[e.code] ?? e.code] = false; }; addEventListener('keydown', kd); addEventListener('keyup', ku);
  maj(); intro(); vue.partir();
  return {
    bilan: () => ({ score: T[0] }), etat: () => st, pause, reprendre, sonNeuf() { mus.neuf(); },
    destroy() { mus.arreter(); bruit.eau(0); vue.detruire(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); root.removeEventListener('pointermove', souris); root.removeEventListener('pointerdown', souris); ui.remove(); },
    dbg: { vis, doigt, begin, moteur, toile, image, mus, get T() { return T; }, get st() { return st; }, get G() { return etat(); }, stop: vue.arreter, go: vue.partir, heure: h => moteur.heure(h),
      // ouvre une situation précise : secours('dragon', 6) ; n règle la difficulté et l'heure
      secours(id, n = 0) { if (st !== 'play') begin(); moteur.secours(SECOURS.findIndex(s => s[0] === id), n); image(0); },
      // avance sans attendre, sans son ; adresse de 0 à 1 : un robot joue
      sim(s, adresse) { vue.arreter(); const cx = audio.ctx, avant = vis.auto; audio.ctx = null; if (adresse != null) vis.auto = adresse; for (let i = 0; i < s * 60 && st !== 'end'; i++) image(1 / 60); vis.auto = avant; audio.ctx = cx; moteur.dessiner(); return etat(); } },
  };
  function etat() { return { st, n: T[7], id: SECOURS[T[2]]?.[0], phase: PHASES[T[3]], fait: T[2] < 0 ? null : `${T[4]}/${T[5]}`, calme: +T[6].toFixed(2), coeurs: T[1], sauves: T[0] }; }
}
