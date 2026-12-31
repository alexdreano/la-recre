// La manette, pour tous les jeux et pour le site : Xbox, PlayStation, Switch et la plupart des autres, en Bluetooth ou par câble.
// En partie, elle envoie les touches que le jeu écoute déjà ; sur un écran tactile, elle pousse aussi les joysticks du pouce (tactile.js), donc elle dose. Hors de la partie, elle passe de bouton en bouton.
// Partout, le joystick droit déplace une flèche à l'écran et R3 (ou la gâchette droite) appuie dessous : ce qui n'a pas de touche reste possible.

/* ── Ce que fait chaque bouton. A, B, X, Y selon leur nom chez Xbox (PlayStation : croix, rond, carré, triangle) ; L et R au-dessus, G et D les gâchettes, S le petit bouton de gauche ── */
const J = {
  badaboum: { A: ['Space', 'Lâcher'] },
  bim: { duel: 1 },
  boing: { A: ['Space', 'Tenir, puis tirer'], X: ['KeyV', 'Vue'], Y: ['KeyR', 'Replacer'] },
  but: { A: ['Space', 'Tenir, puis tirer'] },
  chut: { A: ['Space', 'Bondir'] },
  clac: { quatre: 1, A: ['Enter', 'Jouer'], X: ['KeyX', 'Autres cartes'], Y: ['Space', 'Vite'] },
  cling: { quatre: 1, A: ['Space', 'Lancer'], B: ['Backspace', 'Enlever'], X: ['KeyF', 'Retourner'], Y: ['KeyI', 'Conseil'], L: ['KeyQ', 'Tourner'], R: ['KeyE'], S: ['Tab', 'Objet suivant'], serie: 'G', max: 9, dit: 'Poser un objet' },
  ding: { A: ['Space', 'Lancer'], L: ['ArrowLeft', 'Batteurs'], R: ['ArrowRight'], G: ['ArrowLeft'], D: ['ArrowRight'] },
  dodo: { A: ['Space', 'Prendre'], B: ['Enter', 'Lâcher'] },
  dring: {},
  fonce: { quatre: 1, A: ['Space', 'Sauter'], B: ['ArrowDown', 'Glisser'] },
  gloups: { quatre: 1 },
  hop: { A: ['Space', 'Sauter'] },
  houla: {},
  miam: { A: ['Space', 'Agir'] },
  ouf: {},
  oups: { A: ['Space', 'Lever'] },
  ouste: { quatre: 1, A: ['Space', 'Agir'], B: ['Escape', 'Retour'], X: ['KeyC', 'Camp'], Y: ['KeyE', 'Équipement'], S: ['KeyD'] },
  padel: { A: ['Space', 'Frapper'], B: ['KeyF', 'Lob'], X: ['KeyF'], Y: ['KeyV', 'Vue'] },
  pfiou: { quatre: 1, A: ['Space', 'Agir'], B: ['KeyN', 'Refuser'] },
  plouf: { A: ['Space', 'Langue'] },
  pop: { A: ['Space', 'Lancer'], B: ['ArrowDown', 'Changer'], X: ['ArrowDown'] },
  psst: { quatre: 1, A: ['Space', 'Prendre'], B: ['Escape', 'Lâcher'], X: ['Enter', 'Toucher'], Y: ['KeyI', 'Indice'], R: ['Tab', 'Suivant'], S: ['KeyR'] },
  scritch: { A: ['Space', 'Dessiner'], B: ['KeyZ', 'Annuler'], X: ['KeyC', 'Couleur'], Y: ['KeyT', 'Épaisseur'], serie: 'LR', max: 10, dit: 'Outils' },
  skate: { A: ['Space', 'Sauter'], B: ['KeyF', 'Flip'], X: ['KeyG', 'Grab'], Y: ['KeyR', 'Repartir'] },
  splatch: { A: ['Space', 'Peindre'], B: ['KeyC', 'Couleur'] },
  toctoc: { quatre: 1, A: ['Space', 'Poser'], B: ['KeyX', 'Enlever'], X: ['KeyB', 'Déplacer'], Y: ['KeyC', 'Couleur'], G: ['Tab', 'Famille'], S: ['KeyN', 'Carnet'], serie: 'LR', max: 6, dit: 'Objets' },
  tofu: {},
  tralala: { pistes: 1 },
  vroum: { A: ['Space', 'Déraper'], R: ['Space'], B: ['KeyE', 'Objet'], X: ['KeyE'], L: ['KeyE'], D: ['ArrowUp', 'Accélérer'], G: ['ArrowDown', 'Freiner'] },
  zou: {}
};
// à deux dans Bim : une manette chacun ; Tralala : quatre pistes, deux à gauche, deux à droite
const DUEL = [{ g: 'KeyA', d: 'KeyD' }, { g: 'ArrowLeft', d: 'ArrowRight' }], PISTES = { KeyD: ['gauche', 'L', 'G'], KeyF: ['droite', 'haut', 'bas'], KeyJ: ['X', 'A'], KeyK: ['B', 'Y', 'R', 'D'] };

/* ── Lecture : une même forme pour toutes les manettes ── */
const STANDARD = ['A', 'B', 'X', 'Y', 'L', 'R', 'G', 'D', 'S', 'start', 'L3', 'R3', 'haut', 'bas', 'gauche', 'droite'];
// Sous Linux, une manette que le navigateur ne connaît pas arrive avec les numéros de son pilote
const BRUT = { sony: ['A', 'B', 'Y', 'X', 'L', 'R', 'G', 'D', 'S', 'start', '', 'L3', 'R3'], nintendo: ['A', 'B', 'Y', 'X', '', 'L', 'R', 'G', 'D', 'S', 'start', '', 'L3', 'R3'], xbox: ['A', 'B', 'X', 'Y', 'L', 'R', 'S', 'start', '', 'L3', 'R3'], longue: ['A', 'B', '', 'X', 'Y', '', 'L', 'R', 'G', 'D', 'S', 'start', '', 'L3', 'R3'] };
export const famille = id => /054c|sony|playstation|dualshock|dualsense/i.test(id) || /^wireless controller/i.test(id) ? 'sony' : /057e|nintendo|switch|joy-?con|^pro controller/i.test(id) ? 'nintendo' : 'xbox';
const ECHANGE = { A: 'B', B: 'A', X: 'Y', Y: 'X' };
export function lire(g) {
  const f = famille(g.id), a = g.axes, std = g.mapping === 'standard', noms = std ? STANDARD : f === 'xbox' && g.buttons.length > 11 ? BRUT.longue : BRUT[f], b = new Set(), v = i => (Math.abs(a[i]) <= 1.01 ? a[i] : 0) || 0;
  g.buttons.forEach((q, i) => { let n = noms[i]; if (!n || !(q.pressed || q.value > .5)) return; if (f === 'nintendo') n = ECHANGE[n] || n; b.add(n); }); // chez Nintendo, A et B, X et Y sont à la place l'un de l'autre : on suit le nom gravé
  let hx = 0, hy = 0, d = 2; if (!std) { if (a.length >= 10) { if (Math.abs(a[9]) <= 1.05) { const t = Math.round((a[9] + 1) * 3.5) * Math.PI / 4; hx = Math.round(Math.sin(t)); hy = -Math.round(Math.cos(t)); } } else if (a.length >= 6) { hx = v(a.length - 2); hy = v(a.length - 1); } if (a.length === 8 && noms !== BRUT.longue && f !== 'nintendo') d = 3; }
  if (hx < -.5) b.add('gauche'); if (hx > .5) b.add('droite'); if (hy < -.5) b.add('haut'); if (hy > .5) b.add('bas');
  const zone = (x, y, m = .22) => { const l = Math.hypot(x, y); if (l < m) return [0, 0]; const k = Math.min(1, (l - m) / (.92 - m)) / l; return [x * k, y * k]; }; let [x, y] = zone(v(0), v(1)); const [rx, ry] = zone(v(d), v(d + 1));
  const cx = +b.has('droite') - +b.has('gauche'), cy = +b.has('bas') - +b.has('haut'); if (cx || cy) { const l = Math.hypot(cx, cy); x = cx / l; y = cy / l; } return { b, x, y, rx, ry, f };
}
const manettes = () => { try { return [...navigator.getGamepads?.() || []].filter(g => g && g.connected !== false && g.buttons.length > 3); } catch { return []; } };

/* ── Ce que le jeu prête : son nom, sa pause, et les joysticks du pouce quand ils sont là ── */
export const sticks = []; let nom = null, jeu = null; export function brancher(id, j) { nom = id; jeu = j; montrerAide(); }
const etat = () => nom ? document.body.dataset.st || 'load' : '', MENU = ['intro', 'choix', 'pause', 'end'];
const env = (code, bas = true, rep = false) => (document.activeElement && document.activeElement !== document.body && document.contains(document.activeElement) ? document.activeElement : window).dispatchEvent(new KeyboardEvent(bas ? 'keydown' : 'keyup', { code, key: /^Key/.test(code) ? code[3].toLowerCase() : /^Digit/.test(code) ? code[5] : code === 'Space' ? ' ' : code, repeat: rep, bubbles: true, cancelable: true }));
const tenues = new Map(); // code → prochaine répétition
function tenir(veut, t) { for (const c of [...tenues.keys()]) if (!veut.has(c)) { tenues.delete(c); env(c, false); } for (const c of veut) { const q = tenues.get(c); if (q === undefined) { tenues.set(c, t + 380); env(c); } else if (c.startsWith('Arrow') && t > q) { tenues.set(c, t + 110); env(c, true, true); } } }
let pousse = false; function lacher() { tenir(new Set(), 0); if (pousse) { pousse = false; for (const s of sticks) { s.x = s.y = 0; s.on = false; } } if (fleche.bas) appui(false); }
const fleches = (m, quatre) => { const L = [], l = Math.hypot(m.x, m.y); if (l < .4) return L; const h = Math.abs(m.x), v = Math.abs(m.y); if (h > (quatre ? v : l * .383)) L.push(m.x < 0 ? 'ArrowLeft' : 'ArrowRight'); if (v > (quatre ? h : l * .383)) L.push(m.y < 0 ? 'ArrowUp' : 'ArrowDown'); return L; };

/* ── En partie ── */
let serie = -1;
function partie(P, neufs, t) {
  const m = P[0], c = J[nom] || {}, veut = new Set(), B = m.b;
  if (c.duel) { P.slice(0, 2).forEach((q, i) => { const k = DUEL[i]; if (q.x < -.4 || ['X', 'L', 'G'].some(n => q.b.has(n))) veut.add(k.g); if (q.x > .4 || ['A', 'B', 'R', 'D'].some(n => q.b.has(n))) veut.add(k.d); if (q.b.has('A')) veut.add('Space'); }); return tenir(veut, t); }
  if (c.pistes) { for (const k in PISTES) if (PISTES[k].some(n => B.has(n))) veut.add(k); if (!B.has('gauche') && !B.has('droite') && !B.has('haut') && !B.has('bas') && Math.abs(m.x) > .5) veut.add(m.x < 0 ? 'KeyD' : 'KeyF'); return tenir(veut, t); }
  for (const n of B) if (c[n] && !(n === 'D' && fleche.la)) veut.add(c[n][0]);
  if (c.serie) for (const [n, s] of c.serie === 'LR' ? [['L', -1], ['R', 1]] : [[c.serie, 1]]) if (neufs.has(n)) { serie = serie < 0 ? (s > 0 ? 0 : c.max - 1) : (serie + s + c.max) % c.max; const k = 'Digit' + (serie + 1) % 10; env(k); env(k, false); }
  if (sticks.length) { const on = !!(m.x || m.y); if (on || pousse) for (const s of sticks) { s.x = m.x; s.y = m.y; s.on = on; } pousse = on; } else for (const k of fleches(m, c.quatre)) veut.add(k);
  tenir(veut, t);
}

/* ── Hors de la partie : de bouton en bouton ── */
const CLIC = 'button, a[href], select, input:not([type=hidden]), summary, [role=button], [role=radio], [data-touche], [data-j]'; let ici = null, place = null, stAvant = null, moment = 0;
const boite = e => !nom && e.closest('.carte') || e, centre = e => { const r = boite(e).getBoundingClientRect(); // dans la liste des jeux, c'est toute la carte qu'on choisit
  return [r.left + r.width / 2, r.top + r.height / 2, r]; }, defile = e => { for (let p = e.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p); if (/auto|scroll/.test(o.overflowY + o.overflowX) && (p.scrollHeight > p.clientHeight + 2 || p.scrollWidth > p.clientWidth + 2)) return true; } const d = document.scrollingElement; return !nom && d.scrollHeight > d.clientHeight + 2; };
function boutons() {
  const D = [...document.querySelectorAll('dialog[open]')].pop() || document; return [...D.querySelectorAll(CLIC)].filter(e => { if (e.disabled || e.closest('[hidden],[inert],.t-pad') || e.matches('.pause,.version,.coeur') || e.parentElement.closest('button, a[href]')) return false; const [x, y, r] = centre(e); if (r.width < 6 || r.height < 6 || getComputedStyle(e).visibility === 'hidden') return false; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return defile(e); const q = document.elementFromPoint(x, y); return !!q && (boite(e).contains(q) || q.contains(e) && q !== document.body && q !== document.documentElement) || defile(e) && !document.querySelector('dialog[open]'); });
}
function marquer(e, voir) { if (ici !== e && ici) boite(ici).classList.remove('m-ici'); ici = e; if (!e) return; boite(e).classList.add('m-ici'); if (voir) boite(e).scrollIntoView({ block: 'nearest', inline: 'nearest' }); place = centre(e); }
function depart() { const L = boutons(); if (!L.length) return marquer(null); const proche = place && stAvant === etat() && L.map(e => { const [x, y] = centre(e); return [Math.hypot(x - place[0], y - place[1]), e]; }).sort((a, b) => a[0] - b[0])[0]; marquer(proche?.[0] < 60 ? proche[1] : L.find(e => e.matches('.main, .big')) || !nom && L.find(e => e.closest('.carte')) || L.find(e => e.closest('.panneau, .ecran, dialog, main')) || L[0]); }
function aller(k) {
  if (!ici?.isConnected) return depart(); const [X, Y] = centre(ici), h = /Left|Right/.test(k), s = /Right|Down/.test(k) ? 1 : -1; let m = 1e9, v = null;
  for (const e of boutons()) { if (e === ici) continue; const [x, y] = centre(e), d = (h ? x - X : y - Y) * s, t = Math.abs(h ? y - Y : x - X); if (d < 6 || t > d * 4) continue; const n = d + t * 2.2; if (n < m) { m = n; v = e; } }
  if (ici.matches('input[type=range]') && h) { const i = ici; i.value = +i.value + s * ((i.max || 100) - (i.min || 0)) / 20; for (const n of ['input', 'change']) i.dispatchEvent(new Event(n, { bubbles: true })); return; }
  if (v) marquer(v, true); else if (nom) { env(k); env(k, false); } // rien de ce côté : le jeu décide (monde suivant, par exemple)
}
let suite = 0, sens = '';
function menus(P, neufs, t) {
  const m = P[0], s = etat(); tenir(new Set(), t); if (s !== stAvant) { place = null; marquer(null); stAvant = s; moment = t; } if (!ici?.isConnected) depart(); if (t - moment < 250) return; // laisser le temps de voir l'écran qui vient d'arriver
  const k = fleches(m, true)[0] || ''; if (k !== sens) { sens = k; suite = t + 400; if (k) aller(k); } else if (k && t > suite) { suite = t + 140; aller(k); }
  if (neufs.has('A')) { if (ici) { const e = ici; e.matches('input:not([type=range]):not([type=checkbox]):not([type=radio]), select') ? e.focus() : e.click(); } else if (nom) { env('Space'); env('Space', false); } }
  else if (neufs.has('B')) { const d = [...document.querySelectorAll('dialog[open]')].pop(); if (d) (d.querySelector('.fermer') || { click: () => d.close() }).click(); else if (s === 'pause') jeu.reprendre(); else { env('Escape'); env('Escape', false); } }
  else if (neufs.has('start')) { if (s === 'pause') jeu.reprendre(); else if (nom) boutons().find(e => e.matches('.main'))?.click(); }
}

/* ── La flèche, au joystick droit ── */
const ID = 9001, fleche = { la: false, bas: false, x: innerWidth / 2, y: innerHeight / 2, t: 0, cible: null, prise: null }; let dessin;
{ const P = Element.prototype, s = P.setPointerCapture, r = P.releasePointerCapture; P.setPointerCapture = function (i) { if (i === ID) { fleche.prise = this; return; } return s.call(this, i); }; P.releasePointerCapture = function (i) { if (i === ID) { fleche.prise = null; return; } return r.call(this, i); }; } // le navigateur refuse de suivre un pointeur qu'il ne connaît pas
const pointe = (type, cible) => cible.dispatchEvent(new PointerEvent(type, { pointerId: ID, pointerType: 'mouse', isPrimary: true, bubbles: true, cancelable: true, composed: true, clientX: fleche.x, clientY: fleche.y, button: type === 'pointermove' ? -1 : 0, buttons: fleche.bas ? 1 : 0, pressure: fleche.bas ? .5 : 0, view: window }));
const sous = () => document.elementFromPoint(fleche.x, fleche.y) || document.body;
function appui(bas) { const c = sous(); fleche.bas = bas; if (bas) { fleche.cible = c; pointe('pointerdown', c); return; } const d = fleche.prise || fleche.cible || c; pointe('pointerup', d); if (fleche.prise) { fleche.prise = null; d.dispatchEvent(new PointerEvent('lostpointercapture', { pointerId: ID, bubbles: true })); } if (fleche.cible && (fleche.cible === c || fleche.cible.contains(c))) c.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, clientX: fleche.x, clientY: fleche.y, view: window })); fleche.cible = null; }
function viser(m, neufs, t, dt) {
  const f = fleche; if (m.rx || m.ry) { if (!f.la) { f.la = true; } const v = Math.max(innerWidth, innerHeight) * .75 * dt, l = Math.hypot(m.rx, m.ry); f.x = Math.max(2, Math.min(innerWidth - 2, f.x + m.rx * l * v)); f.y = Math.max(2, Math.min(innerHeight - 2, f.y + m.ry * l * v)); f.t = t; pointe('pointermove', f.prise || (f.bas && f.cible) || sous()); }
  const oui = f.la && (m.b.has('R3') || m.b.has('D')); if (oui !== f.bas) { f.t = t; appui(oui); } if (f.la && !f.bas && t - f.t > 5000) f.la = false; dessin.style.display = f.la ? '' : 'none'; dessin.style.transform = `translate(${f.x}px,${f.y}px) scale(${f.bas ? .82 : 1})`;
}

/* ── Le mode d'emploi, sous l'écran de départ et de pause ── */
let aide; const SIGNE = { sony: { A: '✕', B: '○', X: '□', Y: '△', L: 'L1', R: 'R1', G: 'L2', D: 'R2', S: 'Create' }, nintendo: { L: 'L', R: 'R', G: 'ZL', D: 'ZR', S: '−' }, xbox: { L: 'LB', R: 'RB', G: 'LT', D: 'RT', S: 'Vue' } }; let fam = 'xbox';
function montrerAide() {
  if (!aide || !nom) return; const c = J[nom] || {}, s = n => SIGNE[fam][n] || n, L = []; if (c.duel) L.push([s('X'), 'Gauche'], [s('A'), 'Droite']); else if (c.pistes) L.push(['← →', 'à gauche'], [s('A') + ' ' + s('B'), 'à droite']); else for (const n of 'ABXYLRGDS') if (c[n]?.[1]) L.push([s(n), c[n][1]]); if (c.serie) L.push([c.serie === 'LR' ? s('L') + ' ' + s('R') : s(c.serie), c.dit]);
  L.push([fam === 'nintendo' ? '+' : fam === 'sony' ? 'Options' : 'Menu', 'Pause']); aide.replaceChildren(...L.map(([a, b]) => { const e = document.createElement('span'), k = document.createElement('b'); k.textContent = a; e.append(k, ' ' + b); return e; }));
}
function installer() {
  const s = document.createElement('style'); s.textContent = `.m-ici{outline:4px solid #fff!important;outline-offset:3px;box-shadow:0 0 0 9px #0009!important}.m-fleche{position:fixed;left:0;top:0;width:34px;height:34px;z-index:2147483000;pointer-events:none;transform-origin:3px 3px}.m-aide{position:fixed;left:50%;bottom:calc(max(6px,env(safe-area-inset-bottom)) + 30px);translate:-50% 0;z-index:41;display:flex;flex-wrap:wrap;justify-content:center;gap:6px 16px;width:max-content;max-width:92vw;padding:8px 16px;border-radius:18px;background:#000a;color:#fff;font:600 15px/1.3 var(--police,system-ui),sans-serif;pointer-events:none}.m-aide b{display:inline-block;min-width:1.5em;padding:1px 6px;border-radius:99px;background:#fff;color:#17121f;text-align:center}.m-aide[hidden]{display:none}`;
  dessin = document.createElement('div'); dessin.className = 'm-fleche'; dessin.style.display = 'none'; dessin.innerHTML = '<svg viewBox="0 0 34 34"><path d="M3 3l9.500 26 4.500-11 11-4.500z" fill="#fff" stroke="#17121f" stroke-width="2.500" stroke-linejoin="round"/></svg>'; aide = document.createElement('div'); aide.className = 'm-aide'; aide.hidden = true; document.head.append(s); document.body.append(dessin, aide); montrerAide();
}

/* ── La boucle : elle ne tourne que si une manette est là ── */
let va = false, menuAvant = false, avant = new Map(); const retenus = new Set(); let der = 0, active = false;
function tour(t) {
  const G = manettes(); if (!G.length) { va = false; if (active) { active = false; lacher(); marquer(null); fleche.la = false; dessin.style.display = 'none'; aide.hidden = true; document.documentElement.classList.remove('t-manette'); if (etat() === 'play') jeu.pause(); } avant.clear(); return; }
  requestAnimationFrame(tour); const dt = Math.min(.05, (t - der) / 1000 || 0); der = t; if (document.hidden || !document.hasFocus()) return lacher();
  // celle qui sert passe devant ; dans un duel, chacun garde la sienne
  let P = G.map(g => ({ i: g.index, ...lire(g) })); const bouge = q => q.b.size || q.x || q.y || q.rx || q.ry, duel = J[nom]?.duel && P.length > 1; if (!duel) P.sort((a, b) => +!!bouge(b) - +!!bouge(a) || a.i - b.i);
  const neufs = new Set(); for (const q of P) { const h = avant.get(q.i); if (h) for (const n of q.b) if (!h.has(n)) neufs.add(n); avant.set(q.i, new Set(q.b)); } // un bouton déjà tenu à l'arrivée ne compte pas
  if (P.some(bouge)) { if (!active) { active = true; if (!dessin) installer(); } document.documentElement.classList.add('t-manette'); if (P[0].f !== fam) { fam = P[0].f; montrerAide(); } } if (!active) return;
  const s = etat(), menu = !nom || MENU.includes(s); aide.hidden = !nom || !menu || !document.documentElement.classList.contains('t-manette'); viser(P[0], neufs, t, dt);
  if (menu) { menuAvant = true; if (pousse) lacher(); if (document.documentElement.classList.contains('t-manette')) menus(P, neufs, t); return; } marquer(null); stAvant = s; moment = t; if (s === 'load') { menuAvant = true; return lacher(); }
  // le bouton qui a lancé ou repris la partie ne compte dans le jeu qu'une fois relâché
  if (menuAvant) { menuAvant = false; for (const q of P) for (const n of q.b) retenus.add(q.i + n); } for (const c of [...retenus]) if (!P.some(q => [...q.b].some(n => q.i + n === c))) retenus.delete(c); for (const q of P) for (const n of [...q.b]) if (retenus.has(q.i + n)) q.b.delete(n);
  if (neufs.has('start')) { lacher(); return jeu.pause(); } partie(P, neufs, t);
}
const voir = () => { if (!va && manettes().length) { va = true; der = performance.now(); requestAnimationFrame(tour); } };
// la toute première écoute bloque la page plus d'un dixième de seconde dans Chrome : attendre que le jeu soit chargé, ou le site tranquille
const ecouter = () => { addEventListener('gamepadconnected', voir); setInterval(voir, 1000); voir(); }, patienter = n => { if (nom && etat() === 'load' && n < 150) setTimeout(patienter, 200, n + 1); else (globalThis.requestIdleCallback || (f => setTimeout(f, 200)))(ecouter, { timeout: 1500 }); }; patienter(0); addEventListener('blur', lacher);
// un doigt ou une souris reprend la main : les boutons du pouce reviennent
addEventListener('pointerdown', e => { if (e.isTrusted) { document.documentElement.classList.remove('t-manette'); marquer(null); fleche.la = false; } }, true);
