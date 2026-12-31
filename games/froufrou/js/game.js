// Froufrou : la page. La partie, la poupée, ses habits, son décor et la caméra viennent de rust/ (source : outils/scene-test/froufrou). Ici : écrans, boutons, doigt, sons et album.
import { etape, partir as lever, panne } from '../../../commun/rendu/attente.js';
import '../../../commun/rendu/manette.js';
import { ouvrirScene, piloter } from '../../../commun/rendu/scene.js';
import { patternSwatch } from './motifs.js';
import { Sound } from './audio.js';
import { icon, star } from './icons.js';
import { envoyer, suivre } from './mesure.js';
import ATLAS from './thumbs.js';
import ATLAS_H from './thumbs-h.js';

const LOW = matchMedia('(pointer: coarse)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const $ = s => document.querySelector(s), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const pick = a => a[Math.random() * a.length | 0], wait = ms => new Promise(r => setTimeout(r, ms));

// ---------------------------------------------------------------- palettes
const SKINS = ['#fbe0d0', '#f6cfb4', '#f0bf9c', '#e2a883', '#cf9068', '#b47650', '#935b3b', '#74432b', '#57301f', '#3f2218'];
const EYES = ['#3f8fd0', '#57b3d9', '#3f9a6b', '#7fa03c', '#8a5a2e', '#5a341d', '#7d6bd1', '#7a8a99', '#c98a2e', '#c25a9a'];
const LIPS = ['#e0607e', '#d9486a', '#c22f4a', '#e88a86', '#c9736a', '#a8455a', '#b05aa8', '#7a2a4a', '#ff7f6a', '#d98a78'];
const SHADOWS = [null, '#f29ac0', '#b98cf0', '#7fb8f0', '#7fd0a8', '#e8b85a', '#a86a4a', '#5a4a80'];
const HAIRC = ['#1e1618', '#3b2318', '#5e3520', '#7e4a28', '#a3683a', '#c8945a', '#e3bd78', '#f2dca6', '#b5482a', '#8a2a22', '#f2f0ee', '#ff86b8', '#a878e8', '#5aa9ee', '#4fc7b8', '#e23a5e'];
const COLORS = ['#ffffff', '#f4ead8', '#d9b48a', '#8a5436', '#22202b', '#8a8a9a', '#c8323f', '#ff6f8f', '#ffb3d1', '#d8429a', '#7a2a5a', '#ff8420', '#ffd54f', '#e8c36a', '#8ccf6a', '#3f8f4e', '#37c8c3', '#5aa9ff', '#27407a', '#a9c8ff', '#b79cf0', '#5b3494'];
const PATN = { uni: 'Uni', rayures: 'Rayures', pois: 'Pois', vichy: 'Vichy', ecossais: 'Écossais', fleurs: 'Fleurs', etoiles: 'Étoiles', coeurs: 'Cœurs', flocons: 'Flocons', feuilles: 'Feuilles', chauvesouris: 'Chauves-souris', citrouilles: 'Citrouilles', leopard: 'Léopard', ecailles: 'Écailles', verticales: 'Bandes', losanges: 'Losanges', confettis: 'Confettis', tourbillon: 'Tourbillons', vagues: 'Vagues', galaxie: 'Galaxie', eclairs: 'Éclairs' };
const CATS = [['corps', 'Corps'], ['visage', 'Visage'], ['cheveux', 'Cheveux'], ['haut', 'Hauts'], ['bas', 'Bas'], ['ensemble', 'Ensembles'], ['collants', 'Collants'], ['chaussures', 'Chaussures'], ['collier', 'Colliers'], ['boucles', 'Boucles'], ['tete', 'Tête'], ['lunettes', 'Lunettes'], ['dos', 'Dos'], ['mains', 'Mains']];
const TITLES = { haut: 'Hauts', bas: 'Bas', ensemble: 'Robes et ensembles', collants: 'Collants et chaussettes', chaussures: 'Chaussures', collier: 'Colliers', boucles: 'Boucles d\'oreilles', tete: 'Chapeaux et serre-tête', lunettes: 'Lunettes et masques', dos: 'Ailes, capes et sacs', mains: 'Gants et objets', corps: 'Son corps', visage: 'Son visage', cheveux: 'Sa coiffure' };
const TITLES_H = { ensemble: 'Costumes et ensembles', collier: 'Cravates et colliers', dos: 'Capes, ailes et sacs', visage: 'Son visage et sa barbe', tete: 'Chapeaux et bandeaux' };
const OPT = { collants: 1, collier: 1, boucles: 1, tete: 1, lunettes: 1, dos: 1, mains: 1 };

// ---------------------------------------------------------------- sauvegarde
// « girlz » est l'ancien nom du jeu : ces clés restent telles quelles pour ne perdre ni niveau ni photo.
const KEY = 'girlz-v1', CODES = ['0', '2', '1'], garde = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
let S = {}, annulable = false; // la partie, telle que le moteur la tient
const lire = () => { ({ s: S, annulable } = JSON.parse(moteur.etat())); $('#undo').disabled = !annulable; };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* stockage indisponible */ } };
const db = new Promise((ok, no) => { try { const r = indexedDB.open('girlz', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = no; } catch (e) { no(e); } }).catch(() => null), mem = [];
const store = async (mode, f) => { const d = await db; if (!d) return null; return new Promise((ok, no) => { const q = f(d.transaction('photos', mode).objectStore('photos')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); };
const photos = { all: async () => (await db) ? store('readonly', s => s.getAll()) : mem, add: async p => { try { if (await db) return await store('readwrite', s => s.add(p)); } catch { /* plein : on garde en mémoire */ } p.id = -mem.length - 1; mem.push(p); }, del: async id => { const i = mem.findIndex(p => p.id === id); if (i >= 0) mem.splice(i, 1); else await store('readwrite', s => s.delete(id)); } };

// S.m : personnage choisi ('f' ou 'h'). Les noms, thèmes et couleurs viennent du catalogue du moteur
let THEMES = {}, byKey = {}, C = null; const coiffures = () => C.coiffures[S.m], barbesDe = () => C.barbes, rayon = cat => C.articles[S.m + cat] || [], ranger = () => { byKey = {}; for (const [cat] of CATS) for (const i of rayon(cat)) byKey[cat + ':' + i.id] = { ...i, cat, key: cat + ':' + i.id }; };
const H_ = () => S.m === 'h', tnom = id => H_() && THEMES[id].h?.name || THEMES[id].name, tindice = id => H_() && THEMES[id].h?.hint || THEMES[id].hint, titre = k => H_() && TITLES_H[k] || TITLES[k];

// ---------------------------------------------------------------- moteur
const LIEUX = ['hiver', 'printemps', 'ete', 'automne', 'halloween', 'soiree', 'valentin', 'noel', 'carnaval', 'anniv', 'manga', 'popstar', 'sirenes', 'conte', 'france', 'japon', 'mexique', 'ballet', 'patissiere', 'espace', 'pirates', 'heroine', 'disco', 'egypte', 'balroyal', 'bonbons'];
const DOSSIER = new URL('../rust/', import.meta.url), G = $('#gl'), DENSITE = 2;
let moteur, toile, changerScene, vue, lieu, W = 1, H = 1, screen = 'load', occupe = false;
// les habits arrivent un par un, au moment où on les choisit ; l'ancien reste porté en attendant
const habits = new Map(), prendre = n => { if (!habits.has(n)) { const p = fetch(new URL(`habits/${n}.bin`, DOSSIER)).then(async r => { if (!r.ok) throw new Error(`${n} : ${r.status}`); return new Uint8Array(await r.arrayBuffer()); }); habits.set(n, p); p.catch(() => habits.delete(n)); } return habits.get(n); };
async function apporter() { const perdus = new Set(); for (;;) { while (occupe) await file; const l = moteur.manque().split(' ').filter(n => n && !perdus.has(n)); if (!l.length) return !perdus.size; await Promise.all(l.map(async n => { try { const o = await prendre(n); while (occupe) await file; if (moteur.manque().split(' ').includes(n)) moteur.donner(n, o); habits.delete(n); } catch (e) { perdus.add(n); console.warn(e.message); } })); } }
// change de décor, un seul à la fois ; pendant l'échange, le moteur ne répond pas : la page attend avec lui
let file = Promise.resolve(), voulu;
function setTheme(id) {
  voulu = id; document.documentElement.style.setProperty('--t1', THEMES[id].bg[0]); Sound.theme(id); if (id === lieu) return file;
  return file = file.then(async () => {
    if (voulu !== id || lieu === id) return; try { const r = await fetch(new URL(`${id}-${LOW ? 'leger' : 'complet'}.bin`, DOSSIER)); if (!r.ok) throw new Error(`${id} : ${r.status}`); await r.arrayBuffer(); } catch (e) { console.warn(e.message); return; } // sans réseau, on reste dans le décor d'avant
    occupe = document.body.inert = true; vue.arreter(); try { await changerScene(id); moteur.installer(id); lieu = id; } catch (e) { console.warn(e); } finally { occupe = document.body.inert = false; place(); vue.partir(); }
  });
}
const PORT = matchMedia('(orientation: portrait)'), FLAT = matchMedia('(orientation: landscape) and (max-height: 520px)'); let compact = false;
function onResize() { const was = compact + ' ' + PORT.matches; resize(); if (screen === 'studio' && was !== compact + ' ' + PORT.matches) openCat(studio.cat, true); }
function resize() { W = G.clientWidth || innerWidth; H = G.clientHeight || innerHeight; compact = PORT.matches || FLAT.matches; const c = $('#confetti'); c.width = W; c.height = H; place(); }
function place() { // garde la poupée au milieu de la zone libre
  const s = getComputedStyle(document.documentElement), px = n => parseFloat(s.getPropertyValue(n)) || 0; let pw = px('--pw'), rw = px('--rw'); let off = 0, offy = 0, near = 1, fit;
  if (PORT.matches) {
    const low = screen === 'studio' ? $('#panel').offsetHeight : screen === 'final' ? $('#score').offsetHeight + 12 : screen === 'home' ? $('#hbtn').offsetHeight + $('#htop').offsetHeight + 44 : 0, up = screen === 'studio' ? 62 : screen === 'home' ? 58 : 24, free = Math.max(160, H - low - up), k = H / free;
    offy = (low - up) / 2; fit = Math.max((screen === 'studio' ? 1.04 : .95) * k, .46 * H / W); near = Math.max(1, .78 * k); return poser(off, offy, fit, near);
  }
  off = screen === 'studio' ? (pw - rw) / 2 : screen === 'final' ? Math.min(430, W * .44) * .52 : screen === 'home' ? -W * .16 : 0; const free = screen === 'studio' ? W - pw - rw - 60 : W; fit = Math.max(1, 1.02 * H / free * .62); poser(off, offy, fit, near);
}
const poser = (...v) => { if (!moteur || occupe) return; moteur.fenetre(W, H); moteur.placer(...v); };

// ---------------------------------------------------------------- vignettes
// une planche par personnage, chargée quand on le choisit
const AN = 11, TS = 184, planches = {}, planche = m => planches[m] ||= (() => { const img = new Image(), p = { img, i: new Map((m === 'h' ? ATLAS_H : ATLAS).map((k, i) => [k, i])) }; if (p.i.size) img.src = m === 'h' ? 'img/vignettes-h.webp' : 'img/vignettes.webp'; p.ok = p.i.size ? img.decode().catch(() => p.i.clear()) : Promise.resolve(); return p; })();
function thumb(key) { const c = el('canvas'); c.width = c.height = TS; const A = planche(S.m), n = A.i.get(key); if (n !== undefined) A.ok.then(() => A.i.size && c.getContext('2d').drawImage(A.img, n % AN * TS, (n / AN | 0) * TS, TS, TS, 0, 0, TS, TS)); return c; }

// ---------------------------------------------------------------- un geste, et la page suit
let timer;
function change(f, { wear = false, light = false } = {}) { f(moteur); lire(); apporter(); clearTimeout(timer); timer = setTimeout(save, 300); if (!light) Sound.play(wear ? 'wear' : 'tap'); }

// ---------------------------------------------------------------- écrans
function show(s) { screen = s; document.body.dataset.screen = s; place(); }
function home() { marque(); confetti.stop(); moteur.accueillir(); show('home');  $('#play').innerHTML = (S.cur?.done ? `Jouer le niveau ${S.level + 1}` : S.cur ? `Continuer le niveau ${S.level}` : S.level > 1 ? `Jouer le niveau ${S.level}` : 'Jouer') + '<kbd>Espace</kbd>'; }
// change de personnage : chacun garde son niveau et sa tenue
async function choisir(m) { if (m === S.m || occupe) return; clearTimeout(timer); moteur.personnage(m); lire(); ranger(); save(); planche(m); home(); albumLabel(); apporter(); await setTheme(S.cur?.theme || lieu); }
const ICONES_H = { ensemble: 'costume', chaussures: 'soulier', cheveux: 'cheveuxh' };
const marque = () => { document.querySelectorAll('#rail button').forEach(b => { b.firstElementChild.outerHTML = icon(H_() && ICONES_H[b.dataset.k] || b.dataset.k); }); document.querySelectorAll('#choix button').forEach(b => { const on = b.dataset.m === S.m; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }); };
async function newLevel(suivant) {
  const [ks, gagne] = JSON.parse(moteur.niveau(!!suivant)), th = ks[gagne]; lire(); save(); prevoir(th);
  const w = $('#wheel'), I = $('#intro'); I.classList.remove('ready'); $('#introLvl').textContent = `Niveau ${S.level}`; $('#introHint').textContent = ''; w.replaceChildren(...ks.map(k => { const t = THEMES[k], c = el('div', 'card', icon(k) + `<span>${tnom(k)}</span>`); c.style.setProperty('--a', t.bg[0]); c.style.setProperty('--b', t.bg[1]); return c; })); show('intro');
  const n = ks.length * 2 + gagne + 1, C = [...w.children], fast = matchMedia('(prefers-reduced-motion: reduce)').matches; for (let i = fast ? n - 1 : 0; i < n; i++) { C.forEach((c, j) => c.classList.toggle('on', j === i % ks.length)); Sound.play('tick'); await wait(65 + Math.pow(i / n, 3) * 330); if (screen !== 'intro') return; }
  C[gagne].classList.add('win'); Sound.play('win'); $('#introHint').textContent = tindice(th); await wait(60); if (screen !== 'intro' || S.cur?.theme !== th) return; await setTheme(th); if (screen !== 'intro' || S.cur?.theme !== th) return; moteur.attendre(); await apporter(); I.classList.add('ready'); $('#go').focus({ preventScroll: true });
}
// le décor à venir se télécharge pendant que la roue tourne
const prevoir = th => { fetch(new URL(`${th}-${LOW ? 'leger' : 'complet'}.bin`, DOSSIER)).then(r => r.arrayBuffer()).catch(() => { }); };
function studio() {
  setTheme(S.cur.theme); moteur.atelier(); lire(); apporter(); confetti.stop(); show('studio'); $('#chip').innerHTML = icon(S.cur.theme) + `<div><b>${tnom(S.cur.theme)}</b><small>Niveau ${S.level}</small></div>`; $('#chip').title = tindice(S.cur.theme); $('#dname').value = S.cur.name; openCat(studio.cat || 'corps');
}
const swatches = (list, cur, on, cls = '') => { const w = el('div', 'sw ' + cls); list.forEach((c, i) => { const b = el('button', (c === cur ? 'on' : '') + (c ? '' : ' nop'), c ? '' : icon('rien')); if (c) b.style.background = c; b.setAttribute('aria-label', c ? `Couleur ${i + 1}` : 'Aucun'); b.setAttribute('aria-pressed', c === cur); b.onclick = () => { w.querySelectorAll('.on').forEach(e => { e.classList.remove('on'); e.setAttribute('aria-pressed', false); }); b.classList.add('on'); b.setAttribute('aria-pressed', true); on(c); }; w.append(b); }); return w; };
const sub = t => el('p', 'sub', t);
const seg = (opts, cur, on) => { const w = el('div', 'seg'); for (const [k, n] of opts) { const b = el('button', k === cur ? 'on' : '', n); b.onclick = () => { w.querySelector('.on')?.classList.remove('on'); b.classList.add('on'); on(k); }; w.append(b); } return w; };
const slider = (a, b, v, on, label) => { const w = el('div', 'sl', `<span>${a}</span><input type="range" min="0" max="100" value="${Math.round(v * 100)}" aria-label="${label}"><span>${b}</span>`), i = w.querySelector('input'); let first = true; i.oninput = () => { change(M => M.changer(on, String(i.value / 100), !first), { light: !first }); first = false; }; i.onchange = () => { first = true; }; return w; };
const setL = (k, v) => change(M => M.changer(k, JSON.stringify(v), false));

const barbes = () => { const g = el('div', 'grid'); for (const [id, n] of C.barbes) g.append(tile('barbe:' + id, n, (S.cur.look.barbe || 'sans') === id, () => setL('barbe', id), g)); return g; };

function openCat(k, keep) {
  studio.cat = k; document.querySelectorAll('#rail button').forEach(b => { const on = b.dataset.k === k; b.classList.toggle('on', on); b.setAttribute('aria-current', on); }); if (!keep) moteur.rayon(k);
  $('#ptitle').textContent = titre(k); const B = $('#pbody'), L = S.cur.look, st = B.scrollTop, sl = B.querySelector('.grid')?.scrollLeft; $('#panel').dataset.k = k; if (!keep) document.querySelector('#rail .on')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); B.replaceChildren(); $('#pcolor').replaceChildren();
  if (k === 'corps') B.append(sub('Couleur de peau'), swatches(SKINS, L.skin, c => setL('skin', c), 'skin'), sub('Taille'), slider(H_() ? 'Petit' : 'Petite', H_() ? 'Grand' : 'Grande', L.height, 'height', 'Taille'), sub('Silhouette'), slider('Mince', H_() ? 'Rond' : 'Ronde', L.girth, 'girth', 'Silhouette'), sub('Taches de rousseur'), seg([[false, PORT.matches ? 'Sans taches de rousseur' : 'Sans'], [true, 'Avec']], !!L.freckles, v => setL('freckles', v)));
  else if (k === 'visage' && compact) tabbed(B, 'face' + S.m, [...(H_() ? [['barbe', 'Barbe', barbes]] : []), ['eyes', 'Yeux', () => swatches(EYES, L.eyes, c => setL('eyes', c), 'skin')], ['lips', 'Lèvres', () => swatches(LIPS, L.lips, c => setL('lips', c), 'skin')], ['shadow', 'Paupières', () => swatches(SHADOWS, L.shadow, c => setL('shadow', c), 'skin')]]);
  else if (k === 'visage') B.append(...(H_() ? [sub('Barbe et moustache'), barbes()] : []), sub('Couleur des yeux'), swatches(EYES, L.eyes, c => setL('eyes', c), 'skin'), sub(H_() ? 'Couleur des lèvres' : 'Rouge à lèvres'), swatches(LIPS, L.lips, c => setL('lips', c), 'skin'), sub('Fard à paupières'), swatches(SHADOWS, L.shadow, c => setL('shadow', c), 'skin'));
  else if (k === 'cheveux') {
    const g = el('div', 'grid'); for (const [id, n] of coiffures()) g.append(tile('hair:' + id, n, L.hair === id, () => setL('hair', id), g)); const f = el('div', 'grid'); if (!compact) for (const [id, n] of C.franges) f.append(tile('fringe:' + id, n, L.fringe === id, () => setL('fringe', id), f)); const base = v => setL('hairColor', v); if (compact) { B.append(g); tabbed($('#pcolor'), 'hair', [['c', 'Couleur', () => swatches(HAIRC, L.hairColor, base)], ['t', 'Pointes', () => swatches(HAIRC, L.hairTip, c => setL('hairTip', c))], ['f', 'Frange', () => seg(C.franges, L.fringe, v => setL('fringe', v))]]); }
    else B.append(sub('Coiffure'), g, sub('Frange'), f), $('#pcolor').append(sub('Couleur des cheveux'), swatches(HAIRC, L.hairColor, base), sub('Couleur des pointes'), swatches(HAIRC, L.hairTip, c => setL('hairTip', c)));
  } else {
    const g = el('div', 'grid'), O = S.cur.outfit; if (OPT[k]) { const b = el('button', 'tile' + (O[k] ? '' : ' on'), `<div class="none">${icon('rien')}</div><span>Aucun</span>`); b.onclick = () => { change(M => M.oter(k), { wear: true }); sel(g, b); colors(k); }; g.append(b); }
    const tk = THEMES[S.cur.theme].k, list = Object.values(byKey).filter(i => i.cat === k).sort((a, b) => (b.th[tk] || 0) - (a.th[tk] || 0)); for (const it of list) g.append(tile(it.key, it.nom, O[k]?.id === it.id, () => wear(it), g)); B.append(g); colors(k);
  }
  center(keep ? sl : null); B.scrollTop = keep ? st : 0; if (!keep && !compact) B.querySelector('.tile.on')?.scrollIntoView({ block: 'nearest' });
}
// place l'élément choisi au milieu des bandes défilantes
function center(keep) { requestAnimationFrame(() => document.querySelectorAll('#panel .grid, #panel .sw').forEach(g => { const o = g.querySelector('.on'); if (g.scrollWidth <= g.clientWidth) return; g.scrollLeft = keep != null && g.matches('.grid') ? keep : o ? o.offsetLeft - g.offsetLeft - (g.clientWidth - o.offsetWidth) / 2 : 0; })); }
function tabbed(P, key, list) { const body = el('div', 'cbody'), T = tabbed.t ||= {}, put = t => { T[key] = t; body.replaceChildren(list.find(l => l[0] === t)[2]()); center(document.querySelector('#pbody .grid')?.scrollLeft); }; const t = T[key] || list[0][0]; P.append(seg(list, t, put), body); put(t); }
const sel = (g, b) => { g.querySelectorAll('.on').forEach(e => { e.classList.remove('on'); e.setAttribute('aria-pressed', false); }); b.classList.add('on'); b.setAttribute('aria-pressed', true); };
function tile(key, name, on, act, g) { const b = el('button', 'tile' + (on ? ' on' : '')); b.append(thumb(key), el('span', '', name)); b.setAttribute('aria-pressed', on); b.onclick = () => { act(); sel(g, b); if (byKey[key]) colors(byKey[key].cat); }; return b; }
function wear(it) { change(M => M.porter(it.cat, it.id), { wear: true }); }
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; }), y = .2126 * r + .7152 * g + .0722 * b; return 116 * (y > .008856 ? Math.cbrt(y) : 7.787 * y + .138) - 16; }; // clarté, de 0 à 100
function colors(k) { // un onglet à la fois : couleur, détails, motif
  const P = $('#pcolor'), w = S.cur.outfit[k]; P.replaceChildren(); if (!w) return; const it = byKey[k + ':' + w.id], hasPat = !!it.motif, two = hasPat || !!it.deux;
  const setW = (quoi, v) => change(M => M.teindre(k, quoi, v)), now = () => S.cur.outfit[k], body = el('div', 'cbody'), alt = () => { const o = now(); return o.c1 === o.c2 ? (lum(o.c1) > 60 ? '#ff6f8f' : '#ffffff') : o.c2; };
  const tabs = { c1: () => body.replaceChildren(swatches(COLORS, now().c1, c => setW('c1', c))), c2: () => body.replaceChildren(swatches(COLORS, now().c2, c => setW('c2', c))), pat: () => { const g = el('div', 'sw pats'); for (const n in PATN) { const b = el('button', n === now().pat ? 'on' : ''); b.append(patternSwatch(n, now().c1, alt())); b.title = PATN[n]; b.setAttribute('aria-label', PATN[n]); b.setAttribute('aria-pressed', n === now().pat); b.onclick = () => { setW('pat', n); sel(g, b); }; g.append(b); } body.replaceChildren(g); } };
  const list = [['c1', 'Couleur']]; if (two) list.push(['c2', hasPat ? 'Couleur 2' : 'Détails']); if (hasPat) list.push(['pat', 'Motif']); let t = list.some(l => l[0] === colors.tab) ? colors.tab : 'c1'; P.append(list.length > 1 ? seg(list, t, x => { colors.tab = x; tabs[x](); center(document.querySelector('#pbody .grid')?.scrollLeft); }) : sub('Couleur'), body); tabs[t]();
}
function surprise() { change(M => M.surprendre(), { wear: true }); openCat(studio.cat, true); }

// ---------------------------------------------------------------- notes et photo
let shotReq = null;
function shot() { if (!shotReq) return; const { ok, meta } = shotReq; shotReq = null; const w = 720, h = 900; moteur.photographier(true); toile.width = w; toile.height = h; moteur.tailler(w, h); moteur.soigner(1, LOW); moteur.dessiner();
  const c = el('canvas'); c.width = w + 60; c.height = h + 150; const g = c.getContext('2d'); g.fillStyle = '#fffdfb'; g.fillRect(0, 0, c.width, c.height); g.drawImage(toile, 30, 30); g.fillStyle = '#3b1d4a'; g.font = '900 46px Grandstander, Fredoka, sans-serif'; g.fillText(meta.name, 34, h + 88, 390); g.font = '600 25px Grandstander, Fredoka, sans-serif'; g.fillStyle = '#7a5c89'; g.fillText(meta.sub, 34, h + 124, 420); for (let i = 0; i < 3; i++) { g.save(); g.translate(560 + i * 74, h + 88); g.fillStyle = i < meta.stars ? '#ffc93c' : '#f3dbe6'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 15 : 32; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.restore(); }
  moteur.photographier(false); dispatchEvent(new Event('resize')); ok(c.toDataURL('image/jpeg', .88)); }
const MSG = { 3: ['Magnifique !', 'Quel style !', 'Digne d\'un défilé !'], 2: ['Très joli look !', 'Bravo, bien vu !', 'Quelle allure !'], 1: ['Look original !', 'Quelle imagination !', 'Un style bien à toi !'] };
async function finish() {
  const c = S.cur, t = THEMES[c.theme], tn = tnom(c.theme), r = JSON.parse(moteur.finir()); show('final'); Sound.play('win'); confetti.go(t.pal, r.stars * 70);
  $('#fKick').textContent = `${c.name}, niveau ${S.level}`; $('#fTitle').textContent = pick(MSG[r.stars]); $('#stars').setAttribute('aria-label', `${r.stars} étoiles sur 3`); $('#stars').innerHTML = `<i>${star}</i>`.repeat(3); $('#next').disabled = true; $('#retouch').disabled = true;
  $('#crit').innerHTML = [['Tenue', r.tenue], ['Accessoires', r.acc], ['Couleurs', r.coul]].map(([n]) => `<div class="cr">${n}<div><i></i></div></div>`).join(''); const low = Math.min(r.tenue, r.acc, r.coul); $('#fTip').textContent = r.stars === 3 ? 'Tout va ensemble, et parfaitement dans le thème.' : low === r.tenue ? `Pour encore plus d'étoiles, cherche des habits qui vont bien avec « ${tn} ».` : low === r.acc ? H_() ? 'Ajoute un chapeau, un collier ou un objet dans le thème pour gagner des étoiles.' : 'Ajoute un chapeau, un collier ou des boucles dans le thème pour gagner des étoiles.' : 'Essaie des couleurs qui rappellent le décor pour gagner des étoiles.';
  requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll('.cr i').forEach((e, i) => { e.style.width = Math.max(6, [r.tenue, r.acc, r.coul][i] * 100) + '%'; })));
  for (let i = 0; i < r.stars; i++) { await wait(420); if (screen !== 'final') return; $('#stars').children[i].classList.add('on'); Sound.play('star'); }
  await wait(1100); if (screen !== 'final') return; await apporter(); if (screen !== 'final') return; const src = await new Promise(ok => { shotReq = { ok, meta: { name: c.name, sub: `${tn}, niveau ${S.level}`, stars: r.stars } }; }); Sound.play('photo'); toast('Photo rangée dans ton album'); if (c.photo) await photos.del(c.photo).catch(() => { }); const id = await photos.add({ src, name: c.name, theme: c.theme, stars: r.stars, at: Date.now() }); albumLabel(); if (S.cur?.theme !== c.theme || S.cur.name !== c.name) return;
  moteur.ranger(JSON.stringify(id ?? null)); lire(); save(); $('#next').disabled = false; $('#retouch').disabled = false;
}
const confetti = (() => { let P = [], run = false; const c = $('#confetti'), g = c.getContext('2d'); const step = () => { g.clearRect(0, 0, c.width, c.height); P = P.filter(p => p.y < c.height + 20); for (const p of P) { p.vy += .09; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va; if (p.vy > 3.2) p.vy = 3.2; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, Math.cos(p.a * 1.7)); g.fillStyle = p.c; g.fillRect(-p.s, -p.s * .6, p.s * 2, p.s * 1.2); g.restore(); } if (P.length) requestAnimationFrame(step); else run = false; }; return { go(pal, n) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; for (let i = 0; i < n; i++) P.push({ x: W * (.1 + Math.random() * .5), y: -Math.random() * H * .5, vx: (Math.random() - .5) * 4, vy: Math.random() * 2, a: Math.random() * 6, va: (Math.random() - .5) * .2, s: 4 + Math.random() * 5, c: pick(pal) }); if (!run) { run = true; step(); } }, stop() { P = []; } }; })();

// ---------------------------------------------------------------- album
async function albumLabel() { const n = (await photos.all()).length; $('#homeAlbum').innerHTML = icon('album') + `Mon album${n ? ` (${n})` : ''}`; }
async function album() { const L = (await photos.all()).slice().reverse(), G = $('#photos'); G.replaceChildren(...(L.length ? L.map(p => { const b = el('button'), i = el('img'); i.src = p.src; i.alt = `${p.name}, ${THEMES[p.theme]?.name}`; i.loading = 'lazy'; b.append(i); b.onclick = () => openPhoto(p); return b; }) : [el('p', '', 'Ton album est vide pour l\'instant.<br>Termine un niveau pour y ranger ta première photo.')])); if (!$('#album').open) $('#album').showModal(); }
function openPhoto(p) { const d = $('#photo'); d.querySelector('img').src = p.src; d.querySelector('img').alt = p.name; const a = $('#psave'); a.href = p.src; a.download = `froufrou-${p.name}.jpg`; a.onclick = async e => { if (!LOW || !navigator.canShare) return; const [h, b] = p.src.split(','), f = new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], a.download, { type: 'image/jpeg' }); if (!navigator.canShare({ files: [f] })) return; e.preventDefault(); try { await navigator.share({ files: [f] }); } catch { /* annulé */ } }; const del = $('#pdel'); del.innerHTML = icon('corbeille') + 'Supprimer'; let sure = false; del.onclick = async () => { if (!sure) { sure = true; del.innerHTML = icon('corbeille') + 'Vraiment supprimer ?'; return; } await photos.del(p.id); if (S.cur?.photo === p.id) { moteur.ranger('null'); lire(); save(); } d.close(); album(); albumLabel(); }; d.showModal(); }
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); }

// ---------------------------------------------------------------- branchements
function wire() {
  for (const [s, i] of [['#undo', 'annuler'], ['#dice', 'de'], ['#rl', 'gauche'], ['#rr', 'droite'], ['#zi', 'plus'], ['#zo', 'moins'], ['#pen', 'crayon'], ['#album .close', 'fermer']]) $(s).innerHTML = icon(i); $('#psave').innerHTML = icon('telecharger') + 'Enregistrer';
  for (const [k, n] of CATS) { const b = el('button', '', `<i></i><span>${n}</span>`); b.dataset.k = k; b.setAttribute('aria-label', n); b.onclick = () => { Sound.play('tap'); openCat(k); }; $('#rail').append(b); }
  $('#toHome').innerHTML = $('#retour').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M14.500 5.500 8 12l6.500 6.500"/></svg>'; try { const u = new URL(JSON.parse(sessionStorage.getItem('recre:retour')).url, location.href); if (u.origin === location.origin) $('#recre').href = u.href; } catch { if ('natif' in document.documentElement.dataset) $('#recre').href = '../../app/index.html'; else if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) $('#recre').href = '../../app/'; } $('#recre').addEventListener('click', () => save()); $('#recre').innerHTML = icon('maison') + '<span>La Récré</span>'; const m = $('#mute'), mm = dit => { const nom = ['Musique et sons', 'Sons du jeu', 'Pas de son'][S.son]; m.innerHTML = icon(['musique', 'son', 'muet'][S.son]) + (dit ? `<i>${nom}</i>` : ''); m.setAttribute('aria-label', `Son : ${nom}`); Sound.regler(S.son); }; mm(); m.onclick = () => { moteur.son((S.son + 1) % 3); lire(); mm(true); save(); try { localStorage.setItem('recre:muet', CODES[S.son]); } catch { /* stockage indisponible */ } }; for (const e of ['pointerdown', 'pointerup', 'click']) addEventListener(e, () => Sound.start(), { capture: true }); new ResizeObserver(() => place()).observe($('#score')); addEventListener('keydown', () => Sound.start(), { capture: true });
  $('#play').onclick = () => { Sound.start(); if (occupe) return; S.cur && !S.cur.done ? studio() : S.cur?.done ? nextLevel() : newLevel(); }; $('#homeAlbum').onclick = album; $('#go').onclick = () => { studio.cat = 'corps'; studio(); }; $('#toHome').onclick = $('#retour').onclick = accueil; for (const b of document.querySelectorAll('#choix button')) b.onclick = () => { Sound.play('tap'); choisir(b.dataset.m); }; $('#done').onclick = finish; $('#retouch').onclick = studio; const nextLevel = () => { confetti.stop(); newLevel(true); }; $('#next').onclick = nextLevel;
  $('#undo').onclick = () => { if (!annulable) return; change(M => M.annuler()); openCat(studio.cat, true); }; $('#dice').onclick = surprise; $('#dname').oninput = e => { moteur.nommer(e.target.value); lire(); save(); }; $('#dname').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); e.stopPropagation(); };
  const turn = s => moteur.tourner(s), zoom = s => moteur.approcher(s); $('#rl').onclick = () => turn(-1); $('#rr').onclick = () => turn(1); $('#zi').onclick = () => zoom(.78); $('#zo').onclick = () => zoom(1.28);
  $('#album .close').onclick = () => $('#album').close(); $('#photo .close2').onclick = () => $('#photo').close(); for (const d of document.querySelectorAll('dialog')) d.onclick = e => { if (e.target === d) d.close(); };
  const F = new Map(); let lx, ly, gap = 0, tap = 0, moved = 0; const spread = () => { const [a, b] = [...F.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  addEventListener('pointermove', e => { if (!occupe && (e.pointerType === 'mouse' || e.buttons)) { const c = G.getBoundingClientRect(); moteur.regarder(e.clientX - c.left, e.clientY - c.top); } }, { passive: true });
  G.onpointerdown = e => { if (occupe) return; F.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { G.setPointerCapture(e.pointerId); } catch { /* pointeur déjà levé */ } moteur.saisir(); moved = 0; lx = e.clientX; ly = e.clientY; gap = F.size === 2 ? spread() : 0; document.activeElement?.blur(); };
  G.onpointermove = e => { const p = F.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY; if (F.size === 2) { const n = spread(); if (screen === 'studio' && gap) zoom(gap / n); gap = n; moved = 99; return; } if (F.size > 2) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy); moteur.glisser(dx, dy); };
  const whole = () => moteur.entiere();
  const lift = e => { if (!F.delete(e.pointerId)) return; const l = [...F.values()][0]; if (l) { lx = l.x; ly = l.y; gap = 0; return; } moteur.lacher(); if (e.pointerType === 'touch' && moved < 8) { if (performance.now() - tap < 320) whole(); tap = performance.now(); } }; G.onpointerup = G.onpointercancel = lift; for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault());
  G.addEventListener('wheel', e => { e.preventDefault(); if (screen === 'studio') zoom(Math.exp(clamp(e.deltaY, -60, 60) * .003)); }, { passive: false }); G.ondblclick = whole;
  // Échap ramène au choix du personnage ; à l'accueil, les flèches changent de personnage et Espace lance le jeu
  addEventListener('keydown', e => { if (occupe || document.querySelector('dialog[open]') || e.repeat) return; if (e.key === 'Escape') { if (screen !== 'home' && screen !== 'load') { e.preventDefault(); e.target.blur?.(); accueil(); } return; } if (screen !== 'home') return; const d = { ArrowLeft: 'f', ArrowRight: 'h' }[e.key]; if (d) { e.preventDefault(); if (d !== S.m) { Sound.play('tap'); choisir(d); } document.querySelector('#choix .on').focus({ preventScroll: true }); } else if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('a, button:not([data-m])')) { e.preventDefault(); $('#play').click(); } });
  addEventListener('keydown', e => { if (occupe || screen !== 'studio' || /INPUT/.test(e.target.tagName) || document.querySelector('dialog[open]')) return; if (e.key === 'ArrowLeft') turn(-1); else if (e.key === 'ArrowRight') turn(1); else if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); $('#undo').click(); } });
}
const accueil = () => { save(); home(); };
async function boot() {
  let sauve = garde(), s = {}; try { s = JSON.parse(sauve) || {}; } catch { sauve = ''; } lieu = voulu = LIEUX.includes(s.cur?.theme) ? s.cur.theme : pick(LIEUX);
  try { ({ moteur, toile, changerScene } = await ouvrirScene(G, { module: () => import('../rust/moteur.js'), dossier: DOSSIER, tactile: LOW, densite: DENSITE, lieu })); } catch (e) { envoyer('erreur'); console.error(e); panne('Ce jeu demande un appareil ou un navigateur plus récent. Mets-le à jour, ou essaie ailleurs.'); return; }
  document.documentElement.dataset.moteur = 'rust'; C = JSON.parse(moteur.catalogue()); THEMES = C.themes; moteur.reprendre(sauve); lire(); ranger();
  if (s.mute) moteur.son(2); try { const m = localStorage.getItem('recre:muet'); if (m !== null) moteur.son(Math.max(0, CODES.indexOf(m))); } catch { /* stockage indisponible */ } lire(); // réglage du son commun à La Récré : musique et sons, sons du jeu, rien
  etape(.62); await Promise.all([apporter(), Promise.race([document.fonts?.load('900 40px Grandstander'), wait(1500)])]); wire(); planche(S.m); addEventListener('resize', onResize); resize(); document.documentElement.style.setProperty('--t1', THEMES[lieu].bg[0]); Sound.theme(lieu);
  // une partie va de l'atelier à la note ; retoucher une tenue déjà notée n'en ouvre pas une autre
  suivre(document.body, () => screen === 'studio' && !S.cur.done ? 'play' : screen === 'final' ? 'end' : screen, () => ({ score: moteur.tableau()[0], choix: `${THEMES[S.cur.theme].name}, ${H_() ? 'homme' : 'femme'}` }));
  home(); resize(); albumLabel(); vue = piloter(G, moteur, toile, { image(dt) { moteur.avancer(dt, 0); if (shotReq) shot(); }, densite: DENSITE, tactile: LOW }); moteur.aussitot(); vue.partir(); lever();
}
// ?test : accès de test (voir CLAUDE.md)
if (/[?&]test/.test(location.search)) window.jeu = { dbg: { lieux: LIEUX, vis: {}, choisir, finish, get S() { return S; }, get moteur() { return moteur; }, get lieu() { return lieu; }, decor: setTheme,
  // une tenue, un décor, un cadrage : pour regarder de près
  async vue(v) { screen = 'test'; if (v.decor) await setTheme(v.decor); moteur.placer(0, 0, 1, 1); moteur.essayer(JSON.stringify(v)); lire(); ranger(); const l = await apporter(); moteur.avancer(0, 0); return l; }, vit: decor => window.jeu.dbg.vue({ decor, vitrine: 1 }),
  // un niveau tout de suite, sans la roue
  async begin() { moteur.niveau(false); lire(); await setTheme(S.cur.theme); studio(); await apporter(); },
  // avance sans attendre ; `adresse`, de 0 à 1 : le robot habille d'abord la poupée
  sim(secondes = 1, adresse) { if (adresse !== undefined) { change(M => M.robot(adresse)); } for (let i = 0; i < secondes * 60; i++) moteur.avancer(1 / 60, 0); return moteur.tableau(); },
  arrete() { vue.arreter(); }, image() { return moteur.dessiner(); }, go() { vue.partir(); },
} };
boot();
