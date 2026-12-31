// « Dring » : tenir l'épicerie et la faire grandir. Règles, mouvements et image viennent de rust/ (source : outils/scene-test/dring). Ici : les écrans, les sons, la sauvegarde et le passage d'une boutique à l'autre.
import { audio, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { creerMusique, bruit } from './musique.js';
import { ouvrirScene, piloter } from '../../commun/rendu/scene.js';

const BOUTIQUES = [{ id: 'village', nom: 'Le village', heure: 'au matin' }, { id: 'port', nom: 'Le port', heure: 'au couchant' }, { id: 'montagne', nom: 'La montagne', heure: 'sous la neige' }, { id: 'marche', nom: 'Le marché', heure: 'de nuit' }];
const nf = v => Math.round(v).toLocaleString('fr-FR'), IDS = BOUTIQUES.map(b => b.id), nomB = id => BOUTIQUES.find(b => b.id === id), CLE = 'dring:partie:', TEINTE = { village: '#e8604c', port: '#2f9fb0', montagne: '#4f7fd8', marche: '#8a5ae0' };
const FACE = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 4l5 6-7 3zM25 4l-5 6 7 3z" fill="#ffb45c"/><circle cx="16" cy="17" r="12" fill="#ffb45c"/><ellipse cx="16" cy="21.500" rx="6.500" ry="4.800" fill="#fff3dc"/><circle cx="11" cy="15.500" r="2" fill="#3b2340"/><circle cx="21" cy="15.500" r="2" fill="#3b2340"/><path d="M12.500 21q3.500 3.500 7 0" fill="none" stroke="#3b2340" stroke-width="2" stroke-linecap="round"/></svg>', MAISON = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 14h22v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" fill="#fff3dc"/><path d="M4 5h24l2 8a3.500 3.500 0 0 1-7 0 3.500 3.500 0 0 1-7 0 3.500 3.500 0 0 1-7 0 3.500 3.500 0 0 1-7 0z" fill="#ff7f6a"/><path d="M10 5h6v8a3.500 3.500 0 0 1-7 0zM22 5h6l2 8a3.500 3.500 0 0 1-7 0z" fill="#fff"/><rect x="13" y="18" width="7" height="11" rx="1.500" fill="#c9785a"/></svg>', CADENAS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.600"/><rect x="4.500" y="10.500" width="15" height="11" rx="3" fill="currentColor"/></svg>';
const EVT = { pointe: ['Tout le monde arrive !', '#ff7a5e'], livraison: ['Une caisse tombe du ciel !', '#4fb0e0'], souris: ['Une souris gourmande !', '#a48cf0'], celebre: ['Une célébrité !', '#ffc23a'], pluie: ['Il pleut des sous !', '#ffb52e'] };
const ouvertes = () => { const L = (lire('dring:ouvertes') || 'village').split(','); return IDS.filter(i => L.includes(i)); }, Q = new URLSearchParams(location.search), DENSITE = 1.5;
const court = v => v < 1e4 ? String(v) : v < 1e6 ? (v / 1e3).toFixed(v < 1e5 ? 1 : 0).replace('.', ',').replace(',0', '') + ' k' : (v / 1e6).toFixed(1).replace('.', ',') + ' M';
export const preparer = async (root, tactile) => {
  const v = lire('dring:lieu'), q = Q.get('boutique'), lieu = IDS.includes(q) ? q : ouvertes().includes(v) ? v : 'village', s = await ouvrirScene(root, { module: () => import('./rust/moteur.js'), dossier: new URL('rust/', import.meta.url), tactile, densite: DENSITE, lieu });
  return (r, o) => start(r, o, s, lieu);
};

function start(root, { garder, tactile, done }, { moteur, toile, changerScene }, premiere) {
  const ui = E('jeu dring', `<div class="dr-haut"><div class="capsule dr-bourse"><i></i><b>0</b></div><div class="capsule dr-ravis">${FACE}<b>0</b></div><div class="capsule dr-taille">${MAISON}<span><i></i></span></div></div><div class="dr-evt"></div><div class="panneau"></div><div class="charge">Un instant…</div>`); root.append(ui);
  const $ = s => ui.querySelector(s), panel = $('.panneau'), voile = $('.charge'), elB = $('.dr-bourse b'), elI = $('.dr-bourse i'), elR = $('.dr-ravis b'), elT = $('.dr-taille span i'), boxB = $('.dr-bourse'), boxR = $('.dr-ravis'), boxT = $('.dr-taille'), evt = $('.dr-evt'), vis = {}, manche = { x: 0, y: 0 }, K = {};
  let st = 'load', over = false, dead = false, demo = true, B = null, T = moteur.tableau(), sauve = 0, fini = null, garderAuTour = false, nu = 0, vise = false; const setSt = s => { st = s; ui.dataset.st = s; moteur.jouer(s === 'play'); };

  /* ── La sauvegarde : une partie par boutique ; en démonstration, rien n'est gardé ── */
  const lireP = id => { try { return JSON.parse(lire(CLE + id)) || {}; } catch { return {}; } };
  const total = () => IDS.reduce((s, i) => s + ((i === B?.id && !demo ? T[1] : lireP(i).stats?.ravis) || 0), 0);
  const garde = () => { if (!demo && B) { ecrire(CLE + B.id, moteur.sauver()); ecrire('dring:lieu', B.id); garder(total()); } };
  function charger(d) { demo = d; evt.replaceChildren(); moteur.charger(d, lire(CLE + B.id) || ''); sauve = 0; fini = null; lireTableau(); }
  function installer(id) { B = nomB(id); ui.style.setProperty('--vif', TEINTE[id]); ui.dataset.lieu = id; elI.replaceChildren(Object.assign(new Image(), { src: `img/piece-${id}.webp`, alt: '' })); if (Q.get('animal')) moteur.choisir(Q.get('animal')); }

  /* ── Tableau de bord et annonces ── */
  const bouge = e => { e.classList.remove('hop'); void e.offsetWidth; e.classList.add('hop'); };
  function lireTableau() { T = moteur.tableau(); const t = court(T[0]), r = nf(T[1]), l = T[2] * 100 + '%'; if (elB.textContent !== t) elB.textContent = t; if (elR.textContent !== r) elR.textContent = r; if (elT.style.width !== l) elT.style.width = l; }
  function toast(nom, dur = 3.2) { const [t, c] = EVT[nom], e = E('capsule', `<span>${t}</span>`); e.style.setProperty('--c', c); evt.replaceChildren(e); e.dur = dur; clearTimeout(evt.t); evt.t = setTimeout(() => { e.classList.add('part'); setTimeout(() => e.remove(), 400); }, dur * 1000); return e; }
  // ce que le moteur raconte
  const FAITS = {
    ...Object.fromEntries(['pose', 'prend', 'miam', 'paie', 'ramasse', 'piece', 'verse', 'dring', 'rale', 'ravi', 'boude', 'bravo', 'chipe', 'attrape', 'pret', 'cuit', 'boum'].map(n => [n, bruit[n]])), achete: bruit.mur,
    sous: () => bouge(boxB), ravis: () => bouge(boxR), agrandi() { bruit.agrandi(); bouge(boxT); }, salle() { bruit.piece2(); bouge(boxT); }, grandir: (v, f) => mus.grandir(v, !!f), garder: () => { garderAuTour = true; },
    pointe() { toast('pointe', 4); bruit.pointe(); mus.grandir(1, true); }, calme(v) { bruit.calme(); mus.grandir(v); }, livraison() { toast('livraison'); bruit.livraison(); }, souris() { toast('souris'); bruit.souris(); }, celebre() { toast('celebre'); bruit.celebre(); }, pluie() { toast('pluie'); bruit.pluie(); },
    voyage() { const i = IDS[IDS.indexOf(B.id) + 1]; if (i && !ouvertes().includes(i)) { ecrire('dring:ouvertes', [...ouvertes(), i].join(',')); fini = { id: i, t: 1.6 }; } },
  };
  const raconter = () => { for (const [quoi, ...x] of JSON.parse(moteur.faits())) FAITS[quoi]?.(...x); };

  /* ── Fiches ── */
  const mus = creerMusique(), boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap');
  const cartes = () => { const O = ouvertes(); return `<div class="dr-lieux">${BOUTIQUES.map((b, i) => O.includes(b.id) ? `<button type="button" data-touche="Digit${i + 1}" class="${b.id === B.id ? 'on' : ''}" aria-label="${b.nom}, ${b.heure}"><img src="img/${b.id}.jpg" alt=""><span>${b.nom}</span></button>` : `<div class="non" aria-label="${b.nom}, fermé"><img src="img/${b.id}.jpg" alt="">${CADENAS}</div>`).join('')}</div>`; };
  function intro() { setSt('intro'); mus.lieu(B.id); const t = total(); panel.replaceChildren(E('carte', `<h2>Dring</h2><p>Cueille, remplis les étals, encaisse.<br>Et fais grandir ton épicerie !</p><dl>${tactile ? '<dt>Ton doigt</dt><dd>marcher. Le reste se fait tout seul !</dd>' : '<dt><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></dt><dd>marcher. Le reste se fait tout seul !</dd>'}</dl>${cartes()}${t ? `<p class="record">${nf(t)} client${t > 1 ? 's' : ''} ravi${t > 1 ? 's' : ''}</p>` : ''}${boutons(lireP(B.id).faits ? 'Continuer' : 'Jouer')}`)); }
  let occupe = false; async function visiter(id, jouer) {
    if (occupe) return; if (id === B.id) { if (jouer) begin(); return; } occupe = true; garde(); setSt('load'); mus.arreter(.6); voile.classList.remove('parti'); panel.replaceChildren(); evt.replaceChildren(); await new Promise(f => setTimeout(f, 380)); if (dead) return;
    // la nouvelle boutique remplace l'ancienne ; si son fichier n'arrive pas, on reste où l'on était
    vue.arreter(); moteur.quitter(); try { try { await changerScene(id); } catch (e) { console.warn(e); id = B.id; jouer = false; } if (dead) return; moteur.entrer(id); } catch (e) { console.error(e); done({ error: true }); return; }
    installer(id); charger(!jouer); occupe = false; jouer ? begin(true) : intro(); image(0); moteur.dessiner(); vue.partir(); voile.classList.add('parti');
  }
  function begin(deja) { audio.unlock(); if (!deja) charger(false); setSt('play'); panel.replaceChildren(); for (const k in K) K[k] = false; manche.x = manche.y = 0; mus.lieu(B.id); mus.jouer(); ecrire('dring:lieu', B.id); }
  function pause() { if (st !== 'play') return; garde(); setSt('pause'); mus.arreter(); for (const k in K) K[k] = false; panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', bouton('KeyB', 'Boutiques', 'B'), bouton('KeyR', 'Recommencer', 'R'), QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); panel.replaceChildren(); mus.jouer(); vue.reprendre(); }
  let sur = false; function demander() { sur = true; panel.replaceChildren(E('carte', `<h2 class="phrase">Tout reconstruire ?</h2><p>${B.nom} repart de zéro.</p><p class="go">${bouton('Space', 'Non, je garde', 'Espace', 1)}${bouton('KeyR', 'Oui, recommencer', 'R')}</p>`)); }
  function nouvelle(id) { pause(); const b = nomB(id); panel.replaceChildren(E('carte', `<h2 class="phrase">${b.nom} t’attend !</h2><p>Une nouvelle épicerie, ${b.heure}.</p><div class="dr-lieux seul"><img src="img/${id}.jpg" alt=""></div><p class="go">${bouton('KeyV', 'Y aller', 'V', 1)}${bouton('Space', 'Rester ici', 'Espace')}</p>`)); panel.vers = id; bruit.piece2(); }

  /* ── Image par image ── */
  const DIR = { ArrowLeft: [-1, 0], KeyA: [-1, 0], KeyQ: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], KeyZ: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
  const pousser = () => { let x = manche.x, y = manche.y; for (const k in DIR) if (K[k]) { x += DIR[k][0]; y += DIR[k][1]; } const l = Math.hypot(x, y); return l > 1 ? [x / l, y / l] : l > .12 ? [x, y] : [0, 0]; };
  function image(dt) {
    if ((vis.nu || 0) !== nu) moteur.nu(nu = vis.nu || 0); if (vis.cam || vise) { vise = !!vis.cam; moteur.viser(vis.cam ? [...vis.cam.vu, ...vis.cam.de, vis.cam.fov || 0] : []); }
    if (st === 'play') moteur.pousser(...pousser()); moteur.avancer(dt, 0); raconter(); lireTableau();
    if (st === 'play') { sauve += dt; if (sauve > 6 || garderAuTour) { sauve = 0; garde(); } if (fini && (fini.t -= dt) <= 0) { const i = fini.id; fini = null; nouvelle(i); } } garderAuTour = false;
  }

  /* ── Commandes ── */
  const auClavier = e => { if (dead) return; if (e.code in DIR) { K[e.code] = true; if (st === 'play') e.preventDefault(); } if (e.repeat) return; const c = e.code, i = /^(Digit|Numpad)[1-4]$/.test(c) ? +c.at(-1) - 1 : -1;
    if (st === 'intro') { if (c === 'Space' || c === 'Enter') { e.preventDefault(); begin(); } else if (c === 'Escape') quitter(); else if (i >= 0 && ouvertes().includes(IDS[i])) { bruit.choix(); visiter(IDS[i]); } }
    else if (st === 'play') { if (c === 'Escape' || c === 'KeyP') pause(); if (c === 'Space') e.preventDefault(); }
    else if (st === 'pause') { if (c === 'Space' || c === 'Enter') { e.preventDefault(); if (sur) { sur = false; setSt('play'); pause(); } else reprendre(); } else if (c === 'KeyV' && panel.vers) { const v = panel.vers; panel.vers = null; visiter(v, true); } else if (c === 'KeyB' && !sur) { charger(true); intro(); } else if (c === 'KeyR') { if (sur) { sur = false; ecrire(CLE + B.id, '{}'); begin(); garde(); } else demander(); } else if (c === 'Escape' || c === 'KeyP') { if (c === 'KeyP') reprendre(); else if (sur) { sur = false; setSt('play'); pause(); } else quitter(); } } };
  const partir = () => { if (st === 'play' || st === 'pause') garde(); }, lache = e => { K[e.code] = false; }; addEventListener('keydown', auClavier); addEventListener('keyup', lache); addEventListener('pagehide', partir);
  function quitter() { if (over) return; over = true; garde(); done({ score: total() }); }
  installer(premiere); charger(true); const vue = piloter(root, moteur, toile, { image, arret: () => st === 'pause', densite: DENSITE, tactile }); intro(); voile.classList.add('parti'); vue.partir();
  return { etat: () => st, bilan: () => ({ score: T[1], choix: B.id, libre: true }), pause, reprendre, sonNeuf: () => mus.neuf(),
    destroy() { dead = true; vue.detruire(); removeEventListener('keydown', auClavier); removeEventListener('keyup', lache); removeEventListener('pagehide', partir); mus.arreter(); ui.remove(); },
    // mêmes noms qu'avant la conversion : les essais s'en servent. `G` : l'essentiel de la partie
    dbg: { vis, manche, lieux: IDS, moteur, toile, image, stop: () => vue.arreter(), get G() { const [, ravis, , agrandis, temps, clients, boudeurs, bourse] = moteur.tableau(); return { T: temps, bourse, agrandis, clients: { length: clients }, stats: { ravis, boudeurs }, imprevu: n => moteur.imprevu(n) }; }, begin, boutique: (id, jouer = true) => visiter(id, jouer), pause,
      sim(s, adresse = null) { moteur.sim(s, adresse ?? -1); raconter(); lireTableau(); moteur.dessiner(); return { T: T[4] | 0, bourse: T[7], agrandis: T[3], ravis: T[1], boudeurs: T[6], clients: T[5] }; },
      vivre(s) { moteur.vivre(s); raconter(); lireTableau(); moteur.dessiner(); }, construire(n) { moteur.construire(n); raconter(); fini = null; lireTableau(); }, aller: (x, z) => moteur.aller(x, z), go() { image(1 / 60); moteur.dessiner(); vue.partir(); } } };
}
