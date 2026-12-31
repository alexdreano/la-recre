// L'atelier d'images : un format (écran, réseau), un décor, un ou plusieurs personnages réglés un par un, une phrase ; puis l'image, en vraie taille.
// Chaque personnage est dessiné seul par le moteur, détouré, puis posé sur le décor en papier découpé (decors.js). L'aperçu et l'image finale passent par la même fonction, `composer` : seule la taille change.
// Rien n'est envoyé : tout se fabrique dans le navigateur, et le dernier montage y reste (`recre:image`). Sans WebGPU, les personnages sont des photos : on les place, sans changer leur allure.
import { charger } from '../../games/paf/rust/charger.js';
import { NOMS, nom } from './noms.js';
import { monde, feuilles, L, H as HF } from './decors.js';
import { gestes, reglages, rangee, tenueDe, copie, tenueNeuve, habit, nouveau, surprise, TEINTES } from './tenue.js';
const borne = (v, a, b) => Math.max(a, Math.min(b, v)), doigt = matchMedia('(pointer: coarse)').matches, PENTE = Math.tan(16 * Math.PI / 180), VISE = .98, ici = f => new URL(f, import.meta.url).href, E = (b, c, h = '') => { const e = document.createElement(b); if (c) e.className = c; e.innerHTML = h; return e; };
const toile = (l, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(l)); c.height = Math.max(1, Math.round(h)); return c; }, un = L => L[Math.random() * L.length | 0], QUI = Object.keys(NOMS), MAX = 9;

/* ── Ce qu'on peut choisir ── */
const pair = v => Math.round(v / 2) * 2, moi = (() => { const r = devicePixelRatio || 1, l = screen.width * r, h = screen.height * r, k = Math.min(1, 4096 / Math.max(l, h)); return [pair(l * k), pair(h * k)]; })();
export const FORMATS = {
  ici: ['Cet écran', ...moi, 'ecran'], tel: ['Téléphone', 1290, 2796, 'ecran'], tablette: ['Tablette', 2064, 2752, 'ecran'], couchee: ['Tablette couchée', 2752, 2064, 'ecran'], ordi: ['Ordinateur', 2880, 1800, 'ecran'], bureau: ['Grand écran', 2560, 1440, 'ecran'], large: ['Écran très large', 3440, 1440, 'ecran'], tele: ['Télé', 3840, 2160, 'ecran'],
  carre: ['Carré', 1080, 1080, 'reseau'], portrait: ['Portrait', 1080, 1350, 'reseau'], story: ['Story', 1080, 1920, 'reseau'], paysage: ['Paysage', 1920, 1080, 'reseau'], banniere: ['Bannière', 1500, 500, 'reseau'], profil: ['Photo de profil', 800, 800, 'reseau'],
};
const LIEUX = { renard: 'Forêt d\'automne', lapin: 'Pré aux pissenlits', tamia: 'Sous-bois', panda: 'Bambous', raton: 'Ville la nuit', neige: 'Montagnes', koala: 'Eucalyptus', roux: 'Brume rouge', cochon: 'Champ de fleurs' };
const UNIS = ['#ff9ab5', '#ffb37a', '#ffd766', '#9fdc8c', '#7fd6cf', '#86bdf5', '#b3a1f0', '#f7efe0', '#2b3166'];
// chaque moment repeint le papier et change la lumière donnée au moteur
const MOMENTS = { '': ['D\'origine'], matin: ['Matin', ['#ffc9dc', '#fff0cf'], '#ffe0ea #9a8a9a #fff0d0 #ffb9c9'], soir: ['Couchant', ['#e0719a', '#ffc48a'], '#ffb7a8 #6a4a86 #ffd2a0 #ff8a5c'], nuit: ['Nuit', ['#2c3a92', '#8391e0'], '#8fa2ff #35357c #cfdaff #9fb2ff'] };
const VOLE = { '': 'Du lieu', rien: 'Rien', petale: 'Pétales', feuille: 'Feuilles', flocon: 'Flocons', luciole: 'Lucioles', confetti: 'Confettis', coeur: 'Cœurs', etoile: 'Étoiles', bulle: 'Bulles' };
const TONS = { petale: ['#ff9fc0', '#ffffff', '#ffc9dc'], feuille: ['#f08a2c', '#ffc24a', '#c9402e'], flocon: ['#ffffff', '#ffffff', '#e3f1ff'], luciole: ['#fff3b0', '#ffd98a', '#ffffff'], confetti: ['#ff5f7e', '#ffc24a', '#3fb6d6', '#7a57c4', '#5fbf7a'], coeur: ['#ff5f8a', '#ff9fc0', '#e8436c'], etoile: ['#ffd25e', '#fff3c4', '#ffb13d'], bulle: ['#ffffff'] };
const CADRES = { '': 'Aucun', filet: 'Filet', papier: 'Bord de papier', rond: 'Coins ronds' }, REGARDS = { face: 'Vers nous', gauche: 'À gauche', droite: 'À droite', haut: 'En l\'air' }, ENCRES = ['#fff8ea', '#1b2338', ...TEINTES.slice(0, 8)];

export async function lancer(racine, { versAccueil } = {}) {
  racine.innerHTML = `<section class="i-atelier"><div class="i-table"><button type="button" class="i-retour"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.500 5l-7 7 7 7"/></svg>La galerie</button><div class="i-outils"><button type="button" class="i-defaire" aria-label="Annuler" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.500 5 4 9.500 8.500 14M4.500 9.500H14a5.500 5.500 0 0 1 0 11h-3"/></svg></button><button type="button" class="i-hasard">Au hasard</button></div>
      <div class="i-feuille" tabindex="0" role="application" aria-label="L'image : glisser un personnage pour le déplacer, pincer ou tourner la molette pour changer sa taille. Au clavier : flèches, plus, moins, Suppr."><canvas></canvas></div><p class="i-dit" role="status"></p></div>
    <div class="i-panneau"><h1>Créer une image</h1><div class="i-onglets" role="tablist">${[['format', 'Format'], ['decor', 'Décor'], ['qui', 'Personnages'], ['mots', 'Texte']].map(([k, t]) => `<button type="button" role="tab" id="i-o-${k}" aria-controls="i-reglages" data-k="${k}">${t}</button>`).join('')}</div><div class="i-reglages" id="i-reglages" role="tabpanel"></div><div class="i-bas"><button type="button" class="i-garder">Enregistrer l'image</button></div></div></section>`;
  const $ = s => racine.querySelector(s), feuille = $('.i-feuille'), vue = feuille.querySelector('canvas'), dit = t => { $('.i-dit').textContent = t; };
  let C = { especes: QUI, camps: ['#12b5b0', '#2f7dff', '#19b86a', '#ff4f74', '#ff9f1c', '#9a55f5'], gestes: [] }, j = null, scene = null, choisi = null, onglet = 'qui', suite = 1;

  /* ── Le montage ── */
  const perso = (e, plus = {}) => ({ id: suite++, e, g: 'repos', t: 1, a: .3, b: .07, reg: 'face', x: .5, y: .87, k: .4, rot: 0, mir: false, omb: true, con: false, tenue: tenueDe(e), ...plus });
  const neuf = () => ({ f: doigt ? 'ici' : 'ordi', decor: 'roux', moment: '', glisse: 0, vole: '', cadre: '', mots: { t: '', c: '#fff8ea', x: .5, y: .16, k: .11 }, persos: [] });
  const valable = m => m && FORMATS[m.f] && Array.isArray(m.persos) && m.persos.every(p => NOMS[p.e]) && m.mots, dims = () => FORMATS[M.f].slice(1, 3);
  let M = null, vierge = false; try { M = JSON.parse(localStorage.getItem('recre:image')); } catch { /* stockage indisponible */ } if (!valable(M)) { M = neuf(); vierge = true; } M.persos = M.persos.slice(0, MAX).map(p => ({ ...perso(p.e), ...p, id: suite++, tenue: copie(p.tenue) }));
  // une place pour chacun : côte à côte s'il y a la largeur, sur deux rangs sinon
  function ranger() {
    const [W, H] = dims(), P = M.persos, n = P.length, large = W / H, rangs = n > (large > 1.2 ? 5 : large > .7 ? 3 : 2) ? 2 : 1, ref = Math.min(W, H); let i = 0;
    for (let r = 0; r < rangs; r++) { const nb = rangs === 1 ? n : r ? Math.ceil(n / 2) : Math.floor(n / 2), k = [.5, .46, .4, .36, .33][Math.min(4, nb - 1)] * (large > 1.2 ? 1 : 1.12) * (r || rangs === 1 ? 1 : .86), pas = Math.min(k * ref * .82 / W, .84 / nb); for (let q = 0; q < nb; q++, i++) Object.assign(P[i], { k, x: .5 + (q - (nb - 1) / 2) * pas, y: rangs === 1 ? .885 - (n > 2 && q % 2 ? .035 : 0) : r ? .92 : (.92 - k * ref * (large < .7 ? 1.15 : .62) / H) }); }
  }
  function auHasard() {
    const n = un([1, 2, 2, 3, 3, 4, 5]), Q = [...QUI].sort(() => Math.random() - .5).slice(0, n), G = gestes(C).map(g => g[0]); M.decor = un(Object.keys(LIEUX)); M.moment = un(['', '', '', 'matin', 'soir', 'nuit']); M.vole = un(['', '', '', 'confetti', 'petale', 'etoile', 'coeur']); M.glisse = Math.random() * .8 - .4;
    M.persos = Q.map(e => perso(e, { g: un(G) || 'repos', t: .3 + Math.random() * 1.2, a: Math.random() * 1.1 - .55, tenue: surprise(C, tenueNeuve()) })); ranger(); choisi = null;
  }
  if (vierge) { M.persos = [perso('panda', { a: .35 }), perso('renard', { g: 'smash', t: .75, a: 0 }), perso('lapin', { g: 'joie', t: .7, a: -.35 })]; ranger(); }

  /* ── Un personnage : le moteur le dessine seul, détouré, à la taille voulue ── */
  const caches = new Map(), photos = {}, COTE = doigt ? 2048 : 3072;
  const lumiere = () => MOMENTS[M.moment]?.[2] || (NOMS[M.decor] ? monde(M.decor).lumiere : '#ffffff #8c88a4 #fff4e2 #ffffff'), regard = p => { const g = { gauche: -.85, droite: .85 }[p.reg] || 0, a = p.a - (p.mir ? -g : g) * -1; return [borne(Math.sin(a) * (g ? 3.2 : 2.4), -3.4, 3.4), p.reg === 'haut' ? 2.7 : 1.25]; };
  function dessinerPerso(p, m, garde) { // m : points par mètre
    const boite = j ? 3.2 : 2.5, T = borne(Math.round(boite * m), 48, COTE), lum = lumiere(), cle = JSON.stringify([j ? [p.g, p.t, p.a, p.b, p.reg, p.mir, p.tenue, lum] : 0, p.e, p.con, T]), dejaLa = garde && caches.get(p.id); if (dejaLa?.cle === cle) return dejaLa;
    let img, saut = 0; if (j) {
      const g = Math.max(0, C.gestes.findIndex(x => x[0] === p.g)), [rx, ry] = regard(p), loin = boite / 2 / PENTE, tirer = dt => j.montrer(dt, g, p.a, p.b, loin, VISE, rx, ry, lum), cote = n => { if (scene.width !== n) { scene.width = scene.height = n; j.tailler(n, n); } };
      // le geste est rejoué depuis son début, en tout petit, jusqu'à l'instant choisi : toujours la même pose, quelle que soit la taille
      cote(64); j.exposer(Math.max(0, C.especes.indexOf(p.e)), Math.max(0, C.camps.indexOf(p.tenue.camp || C.camps[monde(p.e).camp])), !!p.tenue.visiere); j.habiller?.(habit(p.tenue)); for (let r = p.t; r > 1e-6; r -= 1 / 24) tirer(Math.min(r, 1 / 24)); cote(T); tirer(0); saut = j.saut(); img = scene;
    } else img = photos[p.e]; const c = toile(T, T), x = c.getContext('2d'), poser = () => img && x.drawImage(img, 0, 0, T, T); poser();
    if (p.con) { const f = toile(T, T), y = f.getContext('2d'), e = Math.max(1.5, .034 * T / boite); for (let i = 0; i < 28; i++) y.drawImage(c, Math.cos(i / 28 * 6.283) * e, Math.sin(i / 28 * 6.283) * e); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#fffaf0'; y.fillRect(0, 0, T, T); y.globalCompositeOperation = 'source-over'; y.drawImage(c, 0, 0); x.clearRect(0, 0, T, T); x.drawImage(f, 0, 0); }
    // ce que le personnage occupe vraiment dans son carré, pour le cadre de sélection : lu sur une copie de 48 points
    const o = toile(48, 48), z = o.getContext('2d', { willReadFrequently: true }); z.drawImage(c, 0, 0, 48, 48); const D = garde ? z.getImageData(0, 0, 48, 48).data : []; let b = [48, 48, 0, 0]; for (let i = 3; i < D.length; i += 4) if (D[i] > 30) { const X = (i >> 2) % 48, Y = (i >> 2) / 48 | 0; b = [Math.min(b[0], X), Math.min(b[1], Y), Math.max(b[2], X + 1), Math.max(b[3], Y + 1)]; } if (b[2] < b[0]) b = [12, 8, 36, 40];
    const r = { cle, c, boite, saut, b: b.map(v => (v / 48 - .5) * boite) }; if (garde) caches.set(p.id, r); return r;
  }

  /* ── Le décor : le papier, feuille par feuille ── */
  const images = new Map(), feuillet = async (e, i) => { const k = e + i; if (!images.has(k)) { const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(feuilles(e)[i].replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${HF}" `)); images.set(k, im.decode().then(() => im)); } return images.get(k); };
  let fonds = { cle: '' };
  async function decorer(W, H, garde) {
    const cle = [M.decor, M.moment, M.glisse, W, H].join(); if (garde && fonds.cle === cle) return fonds; const fond = toile(W, H), x = fond.getContext('2d'), v = MOMENTS[M.moment]?.[1], voile = (x, c) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); x.fillStyle = g; x.fillRect(0, 0, W, H); }; let devant = null; const lieu = M.decor, moment = M.moment;
    if (NOMS[lieu]) {
      const e = Math.max(W / L, H / HF), X = (W - L * e) * (.5 + M.glisse / 2), Y = H - HF * e, poser = (x, im, ombre) => { x.shadowColor = ombre ? '#0b103040' : 'transparent'; x.shadowBlur = 6 * e; x.shadowOffsetX = 3 * e; x.shadowOffsetY = 5 * e; x.drawImage(im, X, Y, L * e, HF * e); x.shadowColor = 'transparent'; }; for (let i = 0; i < 5; i++) poser(x, await feuillet(lieu, i), i);
      // les grandes feuilles des coins restent dans les coins, quel que soit le format
      const im = await feuillet(lieu, 5), s = Math.min(e, W / L * 1.7), feuillage = y => { for (const k of [0, 1]) y.drawImage(im, k * L / 2, 0, L / 2, HF, k ? W - L / 2 * s : 0, H - HF * s, L / 2 * s, HF * s); }; devant = toile(W, H); const y = devant.getContext('2d'); feuillage(y); if (v) { y.globalCompositeOperation = 'multiply'; voile(y, v); y.globalCompositeOperation = 'destination-in'; const t = toile(W, H); feuillage(t.getContext('2d')); y.drawImage(t, 0, 0); }
    } else if (lieu) { const r = Math.min(W, H), cx = W / 2, cy = H * .5; x.fillStyle = lieu; x.fillRect(0, 0, W, H); const g = x.createRadialGradient(W * .32, H * .12, 0, W * .5, H * .5, Math.hypot(W, H) * .62); g.addColorStop(0, '#ffffff70'); g.addColorStop(.6, '#ffffff00'); g.addColorStop(1, '#1b1a4a30'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = '#ffffff38'; x.beginPath(); x.arc(cx, cy, r * .42, 0, 7); x.fill(); x.fillStyle = '#ffffff2e'; x.beginPath(); x.ellipse(cx, H * 1.02, Math.max(W * .72, r * .8), H * .22, 0, 0, 7); x.fill(); }
    if (v && lieu) { x.globalCompositeOperation = 'multiply'; voile(x, v); x.globalCompositeOperation = 'source-over'; } if (moment === 'nuit' && lieu) { const r = hasard(41); x.fillStyle = '#fff'; for (let i = 0; i < 110; i++) { x.globalAlpha = .3 + r() * .7; x.beginPath(); x.arc(r() * W, r() ** 1.5 * H * .5, Math.min(W, H) * (.0008 + r() * .0017), 0, 7); x.fill(); } x.globalAlpha = 1; }
    const F = { cle, fond, devant }; if (garde) fonds = F; return F;
  }

  /* ── Ce qui vole : toujours aux mêmes places, une partie derrière, une partie devant ── */
  const hasard = g => () => (g = g * 16807 % 2147483647) / 2147483647;
  function voler(x, W, H, avant) {
    const V = M.vole || (NOMS[M.decor] ? monde(M.decor).vole[0] : 'rien'); if (V === 'rien') return; const T = M.vole || !NOMS[M.decor] ? TONS[V] : monde(M.decor).vole.slice(1), r = hasard(977), u = Math.min(W, H) / 100, nb = Math.round(34 * borne(Math.max(W, H) / Math.min(W, H), 1, 2));
    for (let i = 0; i < nb; i++) {
      const X = r() * W, Y = r() * H, z = .45 + r() ** 2 * 1.4, a = r() * 6.28, q = r(), c = T[r() * T.length | 0], s = u * z; if (z > 1.05 !== avant) continue; x.save(); x.translate(X, Y); x.fillStyle = x.strokeStyle = c; x.beginPath();
      if (V === 'luciole') { const g = x.createRadialGradient(0, 0, 0, 0, 0, s * 2.6); g.addColorStop(0, c); g.addColorStop(.2, c + 'c0'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.globalAlpha = .5 + q * .5; x.arc(0, 0, s * 2.6, 0, 7); x.fill(); } else if (V === 'flocon') { x.globalAlpha = .9; x.arc(0, 0, s * .55, 0, 7); x.fill(); }
      else if (V === 'aigrette') { x.rotate(Math.sin(a) * .5); x.lineWidth = Math.max(1, u * .11); x.lineCap = 'round'; for (let k = -3; k < 4; k++) { x.moveTo(0, s); x.lineTo(Math.sin(k * .38) * s * 1.5, -Math.cos(k * .38) * s * 1.1); } x.moveTo(0, s); x.lineTo(0, s * 2.2); x.stroke(); } else if (V === 'confetti') { x.rotate(a); x.scale(1, .35 + q * .65); x.roundRect(-s * .85, -s * .4, s * 1.7, s * .8, s * .2); x.fill(); }
      else if (V === 'coeur') { x.rotate((q - .5) * .9); const k = s * 1.15; x.moveTo(0, k * .95); x.bezierCurveTo(-k * 1.5, 0, -k * .9, -k * 1.15, 0, -k * .4); x.bezierCurveTo(k * .9, -k * 1.15, k * 1.5, 0, 0, k * .95); x.fill(); } else if (V === 'etoile') { x.rotate(a); x.lineJoin = 'round'; x.lineWidth = s * .35; for (let k = 0; k < 10; k++) { const R = k % 2 ? s * .5 : s * 1.1; x.lineTo(Math.sin(k * .6283) * R, -Math.cos(k * .6283) * R); } x.closePath(); x.fill(); x.stroke(); }
      else if (V === 'bulle') { x.globalAlpha = .8; x.lineWidth = Math.max(1, s * .13); x.arc(0, 0, s * 1.7, 0, 7); x.stroke(); x.globalAlpha = .16; x.fill(); x.globalAlpha = .9; x.beginPath(); x.ellipse(-s * .7, -s * .75, s * .34, s * .2, -.8, 0, 7); x.fill(); } else { const k = V === 'petale' ? .75 : .45; x.rotate(a); x.scale(1, .4 + q * .6); x.moveTo(-s * 1.4, 0); x.quadraticCurveTo(0, -s * k * 2, s * 1.4, 0); x.quadraticCurveTo(0, s * k * 2, -s * 1.4, 0); x.fill(); } x.restore();
    }
  }

  /* ── Tout assembler, à n'importe quelle taille ── */
  const police = t => `400 ${t}px "Paytone One", "Arial Rounded MT Bold", system-ui, sans-serif`; let boiteMots = null;
  async function composer(c, W, H, garde) {
    const x = c.getContext('2d'), F = await decorer(W, H, garde), ref = Math.min(W, H); c.width = W; c.height = H; x.imageSmoothingQuality = 'high'; if (M.cadre === 'rond') { x.beginPath(); x.roundRect(0, 0, W, H, ref * .07); x.clip(); } x.drawImage(F.fond, 0, 0); voler(x, W, H, false);
    // le plus bas sur l'image est le plus près : il passe devant
    for (const p of [...M.persos].sort((a, b) => a.y - b.y)) {
      const m = p.k * ref, s = dessinerPerso(p, m, garde), t = s.boite * m; x.save(); x.translate(p.x * W, p.y * H); if (p.omb) { const o = 1 - Math.min(.55, s.saut * 1.6), l = .62 * m * o; x.save(); x.scale(1, .2 + Math.sin(p.b) * .8); const g = x.createRadialGradient(0, 0, 0, 0, 0, l); g.addColorStop(0, '#0b1030a0'); g.addColorStop(.5, '#0b103058'); g.addColorStop(1, '#0b103000'); x.globalAlpha = 1 - Math.min(.55, s.saut * 1.8); x.fillStyle = g; x.beginPath(); x.arc(0, 0, l, 0, 7); x.fill(); x.restore(); }
      x.translate(0, -VISE * m); x.rotate(p.rot); if (p.mir) x.scale(-1, 1); x.drawImage(s.c, -t / 2, -t / 2, t, t); x.restore();
    }
    if (F.devant) x.drawImage(F.devant, 0, 0); voler(x, W, H, true); boiteMots = null;
    if (M.mots.t.trim()) { const L = M.mots.t.trim().split('\n'); let t = M.mots.k * ref; x.font = police(t); const l = Math.max(...L.map(s => x.measureText(s).width)); if (l > W * .92) { t *= W * .92 / l; x.font = police(t); } x.textAlign = 'center'; x.textBaseline = 'middle'; L.forEach((s, i) => { const Y = M.mots.y * H + (i - (L.length - 1) / 2) * t * 1.02; x.fillStyle = '#0b103038'; x.fillText(s, M.mots.x * W + t * .02, Y + t * .05); x.fillStyle = M.mots.c; x.fillText(s, M.mots.x * W, Y); }); boiteMots = { l: Math.min(l, W * .92) / W, h: L.length * t * 1.05 / H }; }
    if (M.cadre === 'filet' || M.cadre === 'papier') { const e = ref * .028; x.strokeStyle = '#fff8ea'; x.beginPath(); if (M.cadre === 'filet') { x.globalAlpha = .75; x.lineWidth = ref * .005; x.roundRect(e, e, W - 2 * e, H - 2 * e, ref * .03); x.stroke(); } else { x.fillStyle = '#fff8ea'; x.rect(0, 0, W, H); x.roundRect(e * 1.5, e * 1.5, W - 3 * e, H - 3 * e, ref * .03); x.fill('evenodd'); } x.globalAlpha = 1; }
  }

  /* ── L'aperçu ── */
  let enCours = false, encore = false, attend = 0, taille = [1, 1];
  const coins = p => { const [W, H] = taille, ref = Math.min(W, H), m = p.k * ref; let [a, b, c, d] = caches.get(p.id)?.b || [-.5, -.7, .5, .9]; if (p.mir) [a, c] = [-c, -a]; const R = [[a, b], [c, b], [c, d], [a, d]].map(([u, v]) => [u * Math.cos(p.rot) - v * Math.sin(p.rot), u * Math.sin(p.rot) + v * Math.cos(p.rot)]), xs = R.map(q => p.x * W + q[0] * m), ys = R.map(q => p.y * H + (q[1] - VISE) * m); return { m, x: p.x * W, y: p.y * H, g: Math.min(...xs), h: Math.min(...ys), d: Math.max(...xs), b: Math.max(...ys) }; }, poignee = p => { const c = coins(p); return [borne(c.d, 14, taille[0] - 14), borne(c.h, 14, taille[1] - 14)]; };
  async function rendre() { if (enCours) { encore = true; return; } enCours = true; try { do { encore = false; const c = toile(1, 1); await composer(c, ...taille, true); vue.width = c.width; vue.height = c.height; const x = vue.getContext('2d'); x.drawImage(c, 0, 0); entourer(x); } while (encore); feuille.dataset.pret = '1'; } finally { enCours = false; } }
  function entourer(x) { const r = taille[0] / (feuille.clientWidth || 1), trait = (l, c, d) => { x.lineWidth = l * r; x.strokeStyle = c; x.setLineDash(d.map(v => v * r)); x.stroke(); }; x.save(); x.beginPath(); const p = M.persos.find(p => p.id === choisi); if (p) { const c = coins(p), [a, b] = poignee(p); x.roundRect(c.g, c.h, c.d - c.g, c.b - c.h, 14 * r); trait(5, '#1b233870', []); trait(2.5, '#fff8ea', [9, 7]); x.setLineDash([]); x.beginPath(); x.arc(a, b, 11 * r, 0, 7); x.fillStyle = '#fff8ea'; x.fill(); trait(3, '#1b2338', []); } else if (choisi === 'mots' && boiteMots) { const l = boiteMots.l * taille[0] + 24 * r, h = boiteMots.h * taille[1] + 14 * r; x.roundRect(M.mots.x * taille[0] - l / 2, M.mots.y * taille[1] - h / 2, l, h, 12 * r); trait(5, '#1b233870', []); trait(2.5, '#fff8ea', [9, 7]); } x.restore(); }
  const voir = () => { attend ||= requestAnimationFrame(() => { attend = 0; rendre().catch(e => console.warn(e)); }); };
  function tailler() { const t = $('.i-table'), s = getComputedStyle(t), l = t.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), h = t.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom); if (l < 20 || h < 20) return; const [W, H] = dims(), k = Math.min(l / W, h / H), r = Math.min(devicePixelRatio || 1, 2); feuille.style.width = W * k + 'px'; feuille.style.height = H * k + 'px'; feuille.classList.toggle('vide', !M.decor); taille = [Math.round(W * k * r), Math.round(H * k * r)]; $('.i-dit').textContent = `${FORMATS[M.f][0]} · ${W} × ${H}`; voir(); }

  /* ── Revenir en arrière ── */
  const passe = []; let photo = JSON.stringify(M), minut = 0; const garder = () => { try { localStorage.setItem('recre:image', JSON.stringify(M)); } catch { /* stockage indisponible */ } };
  const noter = () => { clearTimeout(minut); minut = 0; if (doigts.size) { minut = setTimeout(noter, 350); return; } /* un geste entier = un seul retour en arrière */ const n = JSON.stringify(M); if (n === photo) return; passe.push(photo); if (passe.length > 60) passe.shift(); photo = n; $('.i-defaire').disabled = false; garder(); }, change = () => { vierge = false; voir(); clearTimeout(minut); minut = setTimeout(noter, 350); };
  function defaire() { noter(); if (!passe.length) return; photo = passe.pop(); M = JSON.parse(photo); if (choisi !== 'mots' && !M.persos.some(p => p.id === choisi)) choisi = null; $('.i-defaire').disabled = !passe.length; garder(); tailler(); panneau(); } $('.i-defaire').onclick = defaire;
  $('.i-hasard').onclick = () => { auHasard(); change(); panneau(); };

  /* ── Les réglages ── */
  const bouton = (t, f, c = '') => { const b = E('button', c, t); b.type = 'button'; b.onclick = f; return b; }, titre = t => E('h2', '', t);
  const curseur = (t, a, b, v, f) => { const l = E('label', 'i-curseur', `<span>${t}</span>`), i = E('input'); i.type = 'range'; i.min = a; i.max = b; i.step = (b - a) / 200; i.value = v; i.oninput = () => { f(+i.value); change(); }; l.append(i); return l; }, bascule = (t, v, f) => { const b = bouton(t, () => { const n = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', n); f(n); change(); }); b.setAttribute('aria-pressed', v); return b; };
  const tete = (e, f, dit, v) => { const b = bouton(`<img src="${ici(`img/${e}-tete.webp`)}" alt="" width="132" height="132">`, f, 'i-tete'); b.style.setProperty('--c', monde(e).ciel[0]); b.setAttribute('aria-label', dit); b.title = dit; if (v != null) b.setAttribute('aria-pressed', v); return b; };
  const PAGES = {
    format() { return [['ecran', 'Fonds d\'écran'], ['reseau', 'À partager']].map(([k, t]) => { const g = E('fieldset', 'r-groupe'), d = E('div', 'i-formats'); g.append(E('legend', '', t), d); for (const [n, [nom, W, H, q]] of Object.entries(FORMATS)) if (q === k) { const s = 34 / Math.max(W, H), b = bouton(`<i style="width:${W * s}px;height:${H * s}px"></i><b>${nom}</b><small>${W} × ${H}</small>`, () => { const avant = dims(); M.f = n; if (Math.abs(Math.log(avant[0] / avant[1] / (W / H))) > .25) ranger(); tailler(); change(); panneau(); }); b.setAttribute('aria-pressed', M.f === n); d.append(b); } return g; }); },
    decor() {
      const g = E('fieldset', 'r-groupe'), d = E('div', 'i-lieux'); g.append(E('legend', '', 'Un lieu'), d); for (const [k, t] of Object.entries(LIEUX)) { const b = bouton(`<img alt=""><b>${t}</b>`, () => { M.decor = k; tailler(); change(); panneau(); }); b.setAttribute('aria-pressed', M.decor === k); const f = feuilles(k).slice(0, 5).map(s => s.replace(/<svg[^>]*>|<\/svg>/g, '')).join(''); b.firstChild.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="150 0 1300 1000">${f}</svg>`); d.append(b); }
      const uni = rangee('Une couleur', UNIS.map((c, i) => [c, 'Fond ' + (i + 1), c]), M.decor, k => { M.decor = k; tailler(); change(); panneau(); }), rien = bouton('Sans fond', () => { M.decor = ''; tailler(); change(); panneau(); }); rien.setAttribute('aria-pressed', M.decor === ''); uni.lastChild.append(rien);
      return [g, uni, ...(NOMS[M.decor] ? [curseur('Déplacer le paysage', -1, 1, -M.glisse, v => { M.glisse = -v; })] : []), ...(M.decor ? [rangee('Le moment', Object.entries(MOMENTS).map(([k, v]) => [k, v[0]]), M.moment, k => { M.moment = k; change(); })] : []), rangee('Dans l\'air', Object.entries(VOLE).filter(([k]) => k || NOMS[M.decor]), M.vole || (NOMS[M.decor] ? '' : 'rien'), k => { M.vole = k; change(); }), rangee('Le bord', Object.entries(CADRES), M.cadre, k => { M.cadre = k; change(); })];
    },
    qui() {
      const l = E('div', 'i-troupe'), plus = E('div', 'i-choix'); for (const p of M.persos) l.append(tete(p.e, () => { choisi = p.id; panneau(); voir(); }, `Régler ${nom(p.e)}`, p.id === choisi));
      if (M.persos.length < MAX) { const b = bouton('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>', () => { plus.hidden = !plus.hidden; b.setAttribute('aria-expanded', !plus.hidden); }, 'i-tete plus'); b.setAttribute('aria-label', 'Ajouter un personnage'); b.setAttribute('aria-expanded', !M.persos.length); l.append(b); plus.append(titre('Qui vient ?'), E('div')); plus.lastChild.append(...QUI.map(e => tete(e, () => ajouter({ espece: e }), nom(e)))); } plus.hidden = !!M.persos.length;
      const p = M.persos.find(p => p.id === choisi), R = [l, plus]; if (!p) return [...R, E('p', 'i-aide', M.persos.length ? 'Touche un personnage pour le régler. Glisse-le pour le déplacer.' : 'Choisis un premier personnage.')];
      const t = E('div', 'i-nom'); t.append(titre(nom(p.e)), bouton('En double', () => { if (M.persos.length >= MAX) return; const q = { ...p, id: suite++, tenue: copie(p.tenue), x: borne(p.x + .12, .05, .95) }; M.persos.push(q); choisi = q.id; change(); panneau(); }), bouton('Retirer', () => retirer(p.id))); R.push(t);
      if (j) { const G = gestes(C); R.push(rangee('Le geste', G, p.g, k => { p.g = k; p.t = { smash: .75, revers: .75, joie: .7, course: .75, depit: 1.2 }[k] || 1; change(); panneau(); }), curseur('Le bon moment', 0, 2.4, p.t, v => { p.t = v; }), curseur('Tourner', -Math.PI, Math.PI, p.a, v => { p.a = v; }), rangee('Le regard', Object.entries(REGARDS), p.reg, k => { p.reg = k; change(); })); }
      R.push(curseur('Taille', .08, 1.6, p.k, v => { p.k = v; }), curseur('Pencher', -.8, .8, p.rot, v => { p.rot = v; })); if (j) R.push(curseur('Vu d\'en haut', 0, .75, p.b, v => { p.b = v; }), reglages(C, p.tenue, change));
      const f = E('fieldset', 'r-groupe'), d = E('div'); f.append(E('legend', '', 'Finitions'), d); d.append(bascule('Retourné', p.mir, v => { p.mir = v; }), bascule('Ombre', p.omb, v => { p.omb = v; }), bascule('Autocollant', p.con, v => { p.con = v; })); R.push(f, bouton('Bien ranger tout le monde', () => { ranger(); change(); panneau(); }, 'i-large')); return R;
    },
    mots() {
      const l = E('label', 'i-ecrit', '<span>Ta phrase</span>'), t = E('textarea'); t.rows = 3; t.maxLength = 160; t.value = M.mots.t; t.placeholder = 'Bonne année !'; t.oninput = () => { M.mots.t = t.value; if (choisi !== 'mots' && t.value.trim()) choisi = 'mots'; change(); }; l.append(t);
      return [l, rangee('Couleur', ENCRES.map((c, i) => [c, 'Encre ' + (i + 1), c]), M.mots.c, k => { M.mots.c = k; change(); }), curseur('Taille', .03, .3, M.mots.k, v => { M.mots.k = v; }), rangee('Place', [[.14, 'En haut'], [.5, 'Au milieu'], [.93, 'En bas']], M.mots.y, k => { M.mots.y = k; M.mots.x = .5; change(); }), E('p', 'i-aide', 'Tu peux aussi glisser la phrase sur l\'image.')];
    },
  };
  function panneau() { const r = $('.i-reglages'), y = r.dataset.k === onglet + choisi ? r.scrollTop : 0; r.dataset.k = onglet + choisi; r.setAttribute('aria-labelledby', 'i-o-' + onglet); for (const b of $('.i-onglets').children) b.setAttribute('aria-selected', b.dataset.k === onglet); r.replaceChildren(...PAGES[onglet]()); r.scrollTop = y; }
  for (const b of $('.i-onglets').children) b.onclick = () => { onglet = b.dataset.k; choisi = onglet === 'mots' && M.mots.t.trim() ? 'mots' : onglet === 'qui' && choisi !== 'mots' ? choisi : null; panneau(); voir(); };
  function ajouter({ espece, tenue }) { let p = tenue && M.persos.find(p => p.e === espece); if (vierge && tenue) M.persos = []; vierge = false; if (!p || !M.persos.includes(p)) { if (M.persos.length >= MAX) M.persos.shift(); p = perso(espece, { a: Math.random() * .8 - .4 }); M.persos.push(p); ranger(); } if (tenue) p.tenue = copie(tenue); choisi = p.id; onglet = 'qui'; change(); panneau(); }
  function retirer(id) { M.persos = M.persos.filter(p => p.id !== id); caches.delete(id); choisi = null; change(); panneau(); }

  /* ── Sur l'image : glisser, pincer, clavier ── */
  const doigts = new Map(); let prise = null; const point = e => { const r = feuille.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * taille[0], (e.clientY - r.top) / r.height * taille[1]]; };
  const dessus = ([X, Y]) => { if (boiteMots && Math.abs(X / taille[0] - M.mots.x) < boiteMots.l / 2 + .01 && Math.abs(Y / taille[1] - M.mots.y) < boiteMots.h / 2) return 'mots'; for (const p of [...M.persos].sort((a, b) => b.y - a.y)) { const s = caches.get(p.id), c = coins(p); if (!s) continue; const a = -p.rot, dx = X - c.x, dy = Y - (c.y - VISE * c.m), u = dx * Math.cos(a) - dy * Math.sin(a), v = dx * Math.sin(a) + dy * Math.cos(a), k = s.c.width / (s.boite * c.m), x = Math.round((p.mir ? -u : u) * k + s.c.width / 2), y = Math.round(v * k + s.c.height / 2), g = Math.max(2, Math.round(s.c.width * .012)); if (x < 0 || y < 0 || x >= s.c.width || y >= s.c.height) continue; const D = s.c.getContext('2d').getImageData(x - g, y - g, g * 2, g * 2).data; for (let i = 3; i < D.length; i += 4) if (D[i] > 40) return p.id; } return null; };
  const objet = () => choisi === 'mots' ? M.mots : M.persos.find(p => p.id === choisi), grandir = k => { const o = objet(); if (!o) return; o.k = choisi === 'mots' ? borne(o.k * k, .03, .3) : borne(o.k * k, .08, 1.6); change(); };
  feuille.addEventListener('pointerdown', e => {
    if (e.button) return; const q = point(e); feuille.setPointerCapture(e.pointerId); doigts.set(e.pointerId, q); if (doigts.size > 1) { prise = null; return; } const s = M.persos.find(p => p.id === choisi), r = taille[0] / feuille.clientWidth; if (s) { const [a, b] = poignee(s); if (Math.hypot(q[0] - a, q[1] - b) < 24 * r) { const c = coins(s); prise = { k: s.k, d: Math.hypot(q[0] - c.x, q[1] - c.y) || 1 }; return; } }
    const v = dessus(q); if (v !== choisi) { choisi = v; if (v) onglet = v === 'mots' ? 'mots' : 'qui'; panneau(); voir(); } const o = objet(); prise = o ? { x: o.x - q[0] / taille[0], y: o.y - q[1] / taille[1] } : null;
  });
  feuille.addEventListener('pointermove', e => {
    const q = point(e), avant = doigts.get(e.pointerId); if (!avant) { if (e.pointerType === 'mouse') feuille.style.cursor = dessus(q) ? 'grab' : ''; return; } if (doigts.size === 2) { const autre = [...doigts].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(avant[0] - autre[0], avant[1] - autre[1]), b = Math.hypot(q[0] - autre[0], q[1] - autre[1]); if (a > 1) grandir(b / a); } doigts.set(e.pointerId, q); const o = objet(); if (!prise || !o || doigts.size > 1) return;
    if (prise.d) { const c = coins(o); o.k = borne(prise.k * Math.hypot(q[0] - c.x, q[1] - c.y) / prise.d, .08, 1.6); } else { o.x = borne(prise.x + q[0] / taille[0], -.1, 1.1); o.y = borne(prise.y + q[1] / taille[1], .02, choisi === 'mots' ? .98 : 1.6); } change();
  });
  for (const n of ['pointerup', 'pointercancel']) feuille.addEventListener(n, e => { if (!doigts.delete(e.pointerId)) return; const a = prise; prise = null; if (a?.d && onglet === 'qui') panneau(); });
  feuille.addEventListener('wheel', e => { if (!objet()) return; e.preventDefault(); grandir(Math.exp(-e.deltaY * .0016)); }, { passive: false });
  feuille.addEventListener('keydown', e => { const o = objet(), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d && !o && M.persos.length) { e.preventDefault(); choisi = M.persos[0].id; onglet = 'qui'; panneau(); voir(); return; } if (!o) return; if (d) { o.x = borne(o.x + d[0] * .01, -.1, 1.1); o.y = borne(o.y + d[1] * .01, .02, 1.6); change(); } else if (e.key === '+' || e.key === '=') grandir(1.05); else if (e.key === '-') grandir(1 / 1.05); else if (e.key === 'Escape') { choisi = null; panneau(); voir(); } else if ((e.key === 'Delete' || e.key === 'Backspace') && choisi !== 'mots') retirer(choisi); else return; e.preventDefault(); });
  addEventListener('keydown', e => { if (racine.hidden || !(e.metaKey || e.ctrlKey) || e.key !== 'z' || e.shiftKey || e.target.matches?.('textarea')) return; e.preventDefault(); defaire(); });

  /* ── L'image finale ── */
  async function fabriquer() { while (enCours) await new Promise(r => setTimeout(r, 20)); enCours = true; const [W, H] = dims(), c = toile(1, 1); try { await composer(c, W, H, false); } finally { enCours = false; } const net = !M.decor || M.cadre === 'rond', type = net ? 'image/png' : 'image/jpeg', b = await new Promise(r => c.toBlob(r, type, .94)); c.width = c.height = 1; if (!b) throw new Error('image trop grande'); return new File([b], `la-recre-${FORMATS[M.f][0].normalize('NFD').replace(/[^\w ]/g, '').toLowerCase().replace(/ /g, '-')}.${net ? 'png' : 'jpg'}`, { type }); }
  $('.i-garder').onclick = async e => {
    const b = e.currentTarget; if (b.disabled) return; b.disabled = true; b.textContent = 'Un instant…'; await new Promise(r => setTimeout(r, 40));
    try { const f = await fabriquer(); let fait = false; if (doigt && navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f] }); fait = true; } catch (x) { if (x.name === 'AbortError') return; } if (!fait) { const a = E('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.hidden = true; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); } dit('C\'est dans la boîte !'); } catch (x) { console.warn(x); dit('L\'image n\'a pas pu se faire. Essaie un format plus petit.'); } finally { b.disabled = false; b.textContent = 'Enregistrer l\'image'; voir(); }
  };
  $('.i-retour').onclick = () => { noter(); versAccueil?.(); };

  /* ── En route : des photos d'abord, puis le moteur ── */
  await Promise.all([document.fonts?.load(police(40)).catch(() => { }), ...[...new Set(M.persos.map(p => p.e))].map(e => photographier(e))]); async function photographier(e) { if (photos[e]) return; const im = new Image(); im.src = ici(`img/${e}-debout.webp`); await im.decode().then(() => { photos[e] = im; }).catch(() => { }); }
  panneau(); tailler(); new ResizeObserver(tailler).observe($('.i-table'));
  const pret = (async () => { try { const c = toile(64, 64), m = await charger(c, 'animaux.bin'); m.transparente(); C = nouveau(m, JSON.parse(m.catalogue())); m.tailler(64, 64); scene = c; j = m; racine.dataset.moteur = 'rust'; } catch (e) { console.warn('Images : moteur indisponible, photos seules.', e); racine.dataset.moteur = 'photos'; await Promise.all(QUI.map(photographier)); } caches.clear(); panneau(); voir(); })();
  if (/[?&]test/.test(location.search)) window.atelier = { get M() { return M; }, set M(v) { M = v; choisi = null; tailler(); panneau(); }, get C() { return C; }, get j() { return j; }, pret, perso, ranger, auHasard, fabriquer, rendre, tailler, ajouter, panneau, onglet(k) { onglet = k; panneau(); }, choisir(i) { choisi = M.persos[i]?.id ?? null; panneau(); voir(); } };
  return { tailler, ajouter };
}
