// Froufrou — boucle de jeu, interface, niveaux.
import { etape, partir as lever, panne } from '../../../commun/rendu/attente.js';
import '../../../commun/rendu/manette.js';
import { creerFinesse } from '../../../commun/rendu/finesse.js';
import * as THREE from '../vendor/three.min.js';
import { Doll, itemParts, partMat, partPoils, body } from './doll.js';
import { Stage } from './scenes.js';
import { tellequelle } from './decor.js';
import { creerImage } from './image.js';
import { THEMES } from './themes.js';
import { byKey, ofCat, nom, teintes } from './catalog.js';
import { HAIRS, FRINGES, BARBES, coiffures, buildHair, buildBarbe } from './hair.js';
import { MOD, paintFace } from './body.js';
import { PATTERNS, patternSwatch, hairMat, skinMat, fabric, pelage, FABRICS, patternTex } from './materials.js';
import { VENT } from './matiere.js';
import { rig } from './rig.js';
import { visageMat } from './visage.js';
import { Sound } from './audio.js';
import { icon, star } from './icons.js';
import { clamp, lerp, LOW } from './sdf.js';
import { envoyer, suivre } from './mesure.js';
import ATLAS from './thumbs.js';
import ATLAS_H from './thumbs-h.js';

const $ = s => document.querySelector(s), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const pick = a => a[Math.random() * a.length | 0], wait = ms => new Promise(r => setTimeout(r, ms));

// ---------------------------------------------------------------- palettes
const SKINS = ['#fbe0d0', '#f6cfb4', '#f0bf9c', '#e2a883', '#cf9068', '#b47650', '#935b3b', '#74432b', '#57301f', '#3f2218'];
const EYES = ['#3f8fd0', '#57b3d9', '#3f9a6b', '#7fa03c', '#8a5a2e', '#5a341d', '#7d6bd1', '#7a8a99', '#c98a2e', '#c25a9a'];
const LIPS = ['#e0607e', '#d9486a', '#c22f4a', '#e88a86', '#c9736a', '#a8455a', '#b05aa8', '#7a2a4a', '#ff7f6a', '#d98a78'];
const SHADOWS = [null, '#f29ac0', '#b98cf0', '#7fb8f0', '#7fd0a8', '#e8b85a', '#a86a4a', '#5a4a80'];
const HAIRC = ['#1e1618', '#3b2318', '#5e3520', '#7e4a28', '#a3683a', '#c8945a', '#e3bd78', '#f2dca6', '#b5482a', '#8a2a22', '#f2f0ee', '#ff86b8', '#a878e8', '#5aa9ee', '#4fc7b8', '#e23a5e'];
const COLORS = ['#ffffff', '#f4ead8', '#d9b48a', '#8a5436', '#22202b', '#8a8a9a', '#c8323f', '#ff6f8f', '#ffb3d1', '#d8429a', '#7a2a5a', '#ff8420', '#ffd54f', '#e8c36a', '#8ccf6a', '#3f8f4e', '#37c8c3', '#5aa9ff', '#27407a', '#a9c8ff', '#b79cf0', '#5b3494'];
const NAMES_H = ['Léo', 'Noé', 'Sacha', 'Ilyes', 'Malo', 'Nino', 'Idriss', 'Oscar', 'Rayan', 'Tiago', 'Aaron', 'Louis', 'Kenji', 'Moussa', 'Hugo', 'Marius', 'Amir', 'Basile', 'Diego', 'Timéo', 'Issa', 'Jules', 'Milo', 'Ravi'];
const NAMES = ['Léa', 'Inès', 'Zoé', 'Jade', 'Lina', 'Aya', 'Rose', 'Mila', 'Nour', 'Alba', 'Chloé', 'Maëlle', 'Yasmine', 'Louise', 'Hana', 'Fatou', 'Romy', 'Nina', 'Salomé', 'Awa', 'Olivia', 'Mei', 'Clara', 'Naïma'];
const PATN = { uni: 'Uni', rayures: 'Rayures', pois: 'Pois', vichy: 'Vichy', ecossais: 'Écossais', fleurs: 'Fleurs', etoiles: 'Étoiles', coeurs: 'Cœurs', flocons: 'Flocons', feuilles: 'Feuilles', chauvesouris: 'Chauves-souris', citrouilles: 'Citrouilles', leopard: 'Léopard', ecailles: 'Écailles', verticales: 'Bandes', losanges: 'Losanges', confettis: 'Confettis', tourbillon: 'Tourbillons', vagues: 'Vagues', galaxie: 'Galaxie', eclairs: 'Éclairs' };
const CATS = [['corps', 'Corps'], ['visage', 'Visage'], ['cheveux', 'Cheveux'], ['haut', 'Hauts'], ['bas', 'Bas'], ['ensemble', 'Ensembles'], ['collants', 'Collants'], ['chaussures', 'Chaussures'], ['collier', 'Colliers'], ['boucles', 'Boucles'], ['tete', 'Tête'], ['lunettes', 'Lunettes'], ['dos', 'Dos'], ['mains', 'Mains']];
const TITLES = { haut: 'Hauts', bas: 'Bas', ensemble: 'Robes et ensembles', collants: 'Collants et chaussettes', chaussures: 'Chaussures', collier: 'Colliers', boucles: 'Boucles d\'oreilles', tete: 'Chapeaux et serre-tête', lunettes: 'Lunettes et masques', dos: 'Ailes, capes et sacs', mains: 'Gants et objets', corps: 'Son corps', visage: 'Son visage', cheveux: 'Sa coiffure' };
const TITLES_H = { ensemble: 'Costumes et ensembles', collier: 'Cravates et colliers', dos: 'Capes, ailes et sacs', visage: 'Son visage et sa barbe', tete: 'Chapeaux et bandeaux' };
const OPT = { collants: 1, chaussures: 0, collier: 1, boucles: 1, tete: 1, lunettes: 1, dos: 1, mains: 1 }, EXTRA = ['collants', 'collier', 'boucles', 'tete', 'lunettes', 'dos', 'mains'];
const FOCUS = { corps: [1.0, 4.9], visage: [1.66, 1.55], cheveux: [1.58, 2.25], haut: [1.26, 2.6], bas: [.72, 3.3], ensemble: [.96, 4.6], collants: [.52, 2.9], chaussures: [.20, 1.75], collier: [1.40, 1.55], boucles: [1.62, 1.35], tete: [1.72, 2.1], lunettes: [1.64, 1.4], dos: [1.12, 4.3], mains: [.98, 3.5], tout: [1.03, 4.9] };

// ---------------------------------------------------------------- sauvegarde
// « girlz » est l'ancien nom du jeu : ces clés restent telles quelles pour ne perdre ni niveau ni photo.
const KEY = 'girlz-v1', S = Object.assign({ level: 1, bag: [], last: null, son: 0, cur: null, nt: 0, m: 'f', alt: null }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
const CODES = ['0', '2', '1']; if (S.mute) S.son = 2; delete S.mute; try { const m = localStorage.getItem('recre:muet'); if (m !== null) S.son = Math.max(0, CODES.indexOf(m)); } catch { /* stockage indisponible */ } // réglage du son commun à La Récré : musique et sons, sons du jeu, rien
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* stockage indisponible */ } };
const db = new Promise((ok, no) => { try { const r = indexedDB.open('girlz', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = no; } catch (e) { no(e); } }).catch(() => null), mem = [];
const store = async (mode, f) => { const d = await db; if (!d) return null; return new Promise((ok, no) => { const q = f(d.transaction('photos', mode).objectStore('photos')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); };
const photos = { all: async () => (await db) ? store('readonly', s => s.getAll()) : mem, add: async p => { try { if (await db) return await store('readwrite', s => s.add(p)); } catch { /* plein : on garde en mémoire */ } p.id = -mem.length - 1; mem.push(p); }, del: async id => { const i = mem.findIndex(p => p.id === id); if (i >= 0) mem.splice(i, 1); else await store('readwrite', s => s.delete(id)); } };
delete S.unlocked; delete S.fresh; delete S.stars; const NT = Object.keys(THEMES).length; if (S.nt !== NT) { S.nt = NT; S.bag = []; } // anciennes parties, nouveaux thèmes

// S.m : personnage choisi ('f' ou 'h') ; S.alt : partie de l'autre, gardée telle quelle. Les anciennes sauvegardes sont celles de la femme.
const H_ = () => S.m === 'h', tnom = id => H_() && THEMES[id].h?.name || THEMES[id].name, tindice = id => H_() && THEMES[id].h?.hint || THEMES[id].hint, titre = k => H_() && TITLES_H[k] || TITLES[k];

// ---------------------------------------------------------------- moteur
let R, image, stage, cam, doll, W = 1, H = 1, ratio = 1;
const view = { offy: 0, toffy: 0, near: 1, y: 1.03, d: 4.9, ty: 1.03, td: 4.9, off: 0, toff: 0, tilt: .06, ttilt: .06 };
let rotV = 0, dragging = false, screen = 'load', T = 0, spinTo = null;
function initGL() {
  R = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: false, alpha: true, powerPreference: 'high-performance' });
  R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.0; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.setClearColor(0, 0);
  if (!R.rust && !shadowsOK()) R.shadowMap.type = THREE.BasicShadowMap; cam = new THREE.PerspectiveCamera(28, 1, .1, 420); stage = new Stage(R); image = creerImage(R); ratio = plein(); { const r0 = ratio; finesse = creerFinesse(k => { ratio = r0 * k; resize(); }, { bas: Math.min(1, .8 / r0) }); } resize(); addEventListener('resize', onResize);
  R.domElement.addEventListener('webglcontextrestored', () => { stage.id = null; if (S.cur) setTheme(S.cur.theme); else location.reload(); });
}
const PORT = matchMedia('(orientation: portrait)'), FLAT = matchMedia('(orientation: landscape) and (max-height: 520px)'); let compact = false;
// certains appareils ratent les ombres douces : un plan blanc sans obstacle doit rester clair
function shadowsOK() { const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(40, 1, .1, 10), l = new THREE.DirectionalLight('#fff', 4), g = new THREE.PlaneGeometry(9, 9), t = new THREE.MeshStandardMaterial(), m = new THREE.Mesh(g, t), b = new Uint8Array(4), x = R.getContext(); l.castShadow = true; l.position.set(0, 0, 3); m.receiveShadow = true; s.add(m, l); c.position.z = 3; R.setSize(8, 8, false); R.render(s, c); x.readPixels(x.drawingBufferWidth >> 1, x.drawingBufferHeight >> 1, 1, 1, x.RGBA, x.UNSIGNED_BYTE, b); l.shadow.map?.dispose(); g.dispose(); t.dispose(); return b[0] > 60; }
function onResize() { const was = compact + ' ' + PORT.matches; resize(); if (screen === 'studio' && was !== compact + ' ' + PORT.matches) openCat(studio.cat, true); }
function resize() { const cv = $('#gl'); W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; compact = PORT.matches || FLAT.matches; R.setPixelRatio(ratio); R.setSize(W, H, false); image.taille(W * ratio, H * ratio); cam.aspect = W / H; const c = $('#confetti'); c.width = W; c.height = H; place(); }
function place() { // garde la poupée au milieu de la zone libre
  const s = getComputedStyle(document.documentElement), px = n => parseFloat(s.getPropertyValue(n)) || 0; let pw = px('--pw'), rw = px('--rw'); view.toffy = 0; view.near = 1;
  if (PORT.matches) {
    const low = screen === 'studio' ? $('#panel').offsetHeight : screen === 'final' ? $('#score').offsetHeight + 12 : screen === 'home' ? $('#hbtn').offsetHeight + $('#htop').offsetHeight + 44 : 0, up = screen === 'studio' ? 62 : screen === 'home' ? 58 : 24, free = Math.max(160, H - low - up), k = H / free;
    view.toff = 0; view.toffy = (low - up) / 2; view.fit = Math.max((screen === 'studio' ? 1.04 : .95) * k, .46 * H / W); view.near = Math.max(1, .78 * k); return;
  }
  view.toff = screen === 'studio' ? (pw - rw) / 2 : screen === 'final' ? Math.min(430, W * .44) * .52 : screen === 'home' ? -W * .16 : 0; const free = screen === 'studio' ? W - pw - rw - 60 : W; view.fit = Math.max(1, 1.02 * H / free * .62);
}
function focus(k) { [view.ty, view.td] = FOCUS[k] || FOCUS.tout; view.ttilt = k === 'chaussures' ? .32 : k === 'boucles' ? .02 : .06; }
let vu = 0; // dernier mouvement du pointeur, que la poupée suit des yeux
let finesse = null; // règle la définition de l'image selon l'appareil
const plein = () => Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt((LOW ? 1.5e6 : 2.8e6) / (innerWidth * innerHeight))));
let arret = false; // pendant un relevé, l'affichage se tait
function frame(now) {
  if (arret) return; requestAnimationFrame(frame); const dt = Math.min(.05, (now - (frame.l || now)) / 1000); frame.l = now; if (!stage.cur || !doll) return; T += dt;
  finesse.image(now, document.hasFocus());
  const k = 1 - Math.exp(-dt * 5.5); for (const n of ['y', 'd', 'off', 'offy', 'tilt']) view[n] = lerp(view[n], view['t' + n], k);
  if (!dragging) { if (spinTo !== null) { doll.turn.rotation.y = lerp(doll.turn.rotation.y, spinTo, k * .8); if (Math.abs(doll.turn.rotation.y - spinTo) < .01) spinTo = null; } else { doll.turn.rotation.y += rotV * dt; rotV *= Math.exp(-dt * 3.2); } if (screen === 'home') doll.turn.rotation.y = Math.sin(T * .35) * .35; }
  if (doll.regard && now - vu > 2600) doll.regard = null; doll.update(dt); stage.tick(T, H * ratio); thumbs(); shot(); render();
}
function render() { const f = stage.height, sc = doll.root.scale.y, y = view.y * sc + f, d = view.d * (view.d > 3 ? view.fit * sc : view.near); cam.position.set(0, Math.max(.16, y + Math.sin(view.tilt) * d), Math.cos(view.tilt) * d); cam.lookAt(0, y, 0); cam.setViewOffset(W, H, view.off, view.offy, W, H); image.rendre(stage.scene, cam, d, stage.image); }

// ---------------------------------------------------------------- vignettes 3D (rendues à la demande)
const MAN = new THREE.MeshStandardMaterial({ color: '#ffdfe9', roughness: .75 });
const tq = [], tdone = new Map(), TS = 184, tScene = new THREE.Scene(), tCam = new THREE.PerspectiveCamera(18, 1, .05, 20);
// une planche de vignettes par personnage, chargée quand on le choisit
const AN = 11, planches = {}, planche = m => planches[m] ||= (() => { const img = new Image(), p = { img, i: new Map((m === 'h' ? ATLAS_H : ATLAS).map((k, i) => [k, i])) }; if (p.i.size) img.src = m === 'h' ? 'img/vignettes-h.webp' : 'img/vignettes.webp'; p.ok = p.i.size ? img.decode().catch(() => p.i.clear()) : Promise.resolve(); return p; })();
function thumb(key) { const c = el('canvas'); c.width = c.height = TS; const m = MOD, A = planche(m), n = A.i.get(key); if (n !== undefined) { A.ok.then(() => A.i.size ? c.getContext('2d').drawImage(A.img, n % AN * TS, (n / AN | 0) * TS, TS, TS, 0, 0, TS, TS) : m === MOD && tq.push({ key, c })); return c; } const o = tdone.get(m + key); if (o) c.getContext('2d').drawImage(o, 0, 0); else tq.push({ key, c }); return c; }
function thumbs() {
  if (!tq.length) return; let j = tq.shift(); while (j && !j.c.isConnected && tq.length) j = tq.shift(); if (!j) return; if (tdone.has(MOD + j.key)) return void j.c.getContext('2d').drawImage(tdone.get(MOD + j.key), 0, 0);
  tScene.environment = stage.scene.environment; tScene.environmentIntensity = .38; if (!tScene.userData.ok) { tScene.userData.ok = 1; const l = new THREE.DirectionalLight('#fff2e2', 2.5), b = new THREE.DirectionalLight('#dfe4ff', 1.1); l.position.set(-2.4, 2.2, 1.7); b.position.set(2.6, 1.2, -1.4); tScene.add(l, b, new THREE.HemisphereLight('#fff6f4', '#c79ab8', .62)); }
  const g = new THREE.Group(), box = new THREE.Box3(), [cat, id, fr] = j.key.split(':'); let dir = [.42, .22, 1], pad = 1.08, tmp = [];
  if (cat === 'hair' || cat === 'fringe') { const h = buildHair(cat === 'hair' ? id : 'chignon', cat === 'hair' ? 'sans' : id), m = hairMat('#8a5230', '#a86a3c'), q = rig(h.hair, 'hair'); g.add(new THREE.Mesh(q, m), new THREE.Mesh(body().head, MAN), new THREE.Mesh(body().skin, MAN), new THREE.Mesh(body().suit, MAN)); tmp = [q]; box.set(new THREE.Vector3(-.2, 1.30, -.1), new THREE.Vector3(.2, 1.80, .1)); if (cat === 'fringe') box.set(new THREE.Vector3(-.13, 1.5, -.1), new THREE.Vector3(.13, 1.76, .1)); dir = [.55, .12, 1]; tmp.push(m); }
  else if (cat === 'barbe') { const b = buildBarbe(id), m = hairMat('#5e3520', '#5e3520'), cv = el('canvas'); cv.width = cv.height = 1024; paintFace(cv, { skin: '#f0c3a4', m: 'h', ombre: id === 'naissante' ? '#5e3520' : null }); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const mt = visageMat(tx), fu = mt.userData.U; fu.uIris.value.set('#5a341d'); fu.uLev.value.set('#dba08c'); fu.uSour.value.set('#5e3520'); fu.uH.value = 1; fu.uBou.value.x = .4; const ms = skinMat('#f0c3a4'); g.add(new THREE.Mesh(body().head, mt), new THREE.Mesh(body().skin, ms)); tmp.push(tx, mt, ms); if (b) { const q = b.geo || rig(b.g, 'hair'); if (!b.geo) tmp.push(q); g.add(new THREE.Mesh(q, m)); } tmp.push(m); box.set(new THREE.Vector3(-.12, 1.40, -.05), new THREE.Vector3(.12, 1.66, .1)); dir = [.45, .04, 1]; }
  else { const it = byKey[j.key]; for (const p of itemParts(it, {})) { for (const m of [partMat(p, defW(it)), ...partPoils(p, defW(it))]) { g.add(new THREE.Mesh(p.geo, m)); tmp.push(m); } p.geo.computeBoundingBox(); box.union(p.geo.boundingBox); } if (cat === 'chaussures') { pad = 1.2; dir = [1, .75, 1.25]; box.min.y = Math.max(box.min.y, -.06); } if (cat === 'boucles') { box.min.x = .09; dir = [1, .02, .5]; pad = 1.2; } if (cat === 'collier') dir = [.12, .3, 1]; if (cat === 'collants') dir = [.5, .1, 1]; if (cat === 'tete' || cat === 'lunettes') dir = [.35, .16, 1]; if (cat === 'dos' && id !== 'chale' && id !== 'baguette') dir = [.35, .12, -1]; if (cat === 'mains') { dir = [-.1, .1, 1]; if (box.max.x > .1) box.min.x = .14; } }
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), r = Math.max(s.y, s.x * .95, s.z * .6) * .5 * pad / Math.tan(9 * Math.PI / 180) + s.z * .5, d = new THREE.Vector3(...dir).normalize().multiplyScalar(r); tCam.position.copy(c).add(d); tCam.lookAt(c); tCam.far = cat === 'boucles' ? r + .07 : 20; tCam.updateProjectionMatrix(); tScene.add(g); tScene.children.forEach(l => { if (l.isDirectionalLight) l.position.z = Math.abs(l.position.z) * Math.sign(dir[2]) * (l.intensity > 2 ? 1 : -1); });
  const D = R.domElement, rust = R.rust?.photo(R, tScene, tCam, TS * 2), K = rust ? 0 : Math.min(D.width, D.height) >= TS * 2 ? 2 : 1, px = TS * K / ratio; if (!rust) { R.setViewport(0, 0, px, px); R.setScissor(0, 0, px, px); R.setScissorTest(true); const sh = R.shadowMap.enabled; R.clear(); R.render(tScene, tCam); R.setScissorTest(false); R.setViewport(0, 0, W, H); R.shadowMap.enabled = sh; }
  const o = el('canvas'); o.width = o.height = TS; { const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; if (rust) { const p = el('canvas'); p.width = p.height = TS * 2; p.getContext('2d').putImageData(rust, 0, 0); x.drawImage(p, 0, 0, TS, TS); } else x.drawImage(D, 0, D.height - TS * K, TS * K, TS * K, 0, 0, TS, TS); } tdone.set(MOD + j.key, o); j.c.getContext('2d').drawImage(o, 0, 0); for (const q of tq) if (q.key === j.key) q.c.getContext('2d').drawImage(o, 0, 0); tScene.remove(g); tmp.forEach(t => t.dispose());
}

// ---------------------------------------------------------------- poupée du niveau
const defW = it => { const [c1, c2] = teintes(it); return { id: it.id, c1, c2, pat: it.pat }; };
const randomLook = () => { const h = pick(HAIRC.slice(0, 10)), i = HAIRC.indexOf(h); return { skin: pick(SKINS), eyes: pick(EYES.slice(0, 8)), lips: H_() ? pick(['#c9736a', '#b9685e', '#d98a78', '#a8554e']) : pick(LIPS.slice(0, 6)), shadow: null, freckles: Math.random() < .25, hair: pick(coiffures(S.m)), ...(H_() ? { barbe: Math.random() < .5 ? 'sans' : pick(Object.keys(BARBES)) } : {}), fringe: pick(['sans', 'sans', 'droite', 'cote']), hairColor: h, hairTip: Math.random() < .3 ? pick(HAIRC) : HAIRC[i], height: .25 + Math.random() * .5, girth: Math.random() * .6 }; };
const basicOutfit = () => { if (H_()) { const o = { haut: defW(byKey['haut:tshirt']), bas: defW(byKey['bas:jean']), chaussures: defW(byKey['chaussures:basket']) }; o.haut.c1 = pick(['#ffffff', '#a9c8ff', '#8ccf6a', '#ffd54f', '#ff8420']); o.haut.c2 = o.haut.c1; o.bas.c1 = pick(['#8a8a9a', '#3f6fb8', '#27407a']); o.chaussures.c1 = '#ffffff'; o.chaussures.c2 = '#ffffff'; return o; } const o = { haut: defW(byKey['haut:debardeur']), bas: defW(byKey['bas:legging']), chaussures: defW(byKey['chaussures:basket']) }; o.haut.c1 = pick(['#ffffff', '#ffb3d1', '#a9c8ff', '#ffd54f', '#b79cf0']); o.haut.c2 = '#ffffff'; o.bas.c1 = pick(['#8a8a9a', '#22202b', '#27407a']); o.chaussures.c1 = '#ffffff'; return o; };
const nextTheme = () => { if (!S.bag.length) { S.bag = Object.keys(THEMES).sort(() => Math.random() - .5); if (S.bag[0] === S.last) S.bag.push(S.bag.shift()); } return S.last = S.bag.shift(); };
let hist = [], timer;
const snap = () => JSON.stringify({ l: S.cur.look, o: S.cur.outfit });
function change(f, { wear = false, light = false } = {}) { if (!light) { hist.push(snap()); if (hist.length > 60) hist.shift(); } f(S.cur); apply(); clearTimeout(timer); timer = setTimeout(save, 300); $('#undo').disabled = !hist.length; if (!light) Sound.play(wear ? 'wear' : 'tap'); }
function apply() { doll.setLook(S.cur.look); doll.setOutfit(S.cur.outfit); }

// ---------------------------------------------------------------- écrans
function show(s) { screen = s; document.body.dataset.screen = s; place(); }
function setTheme(id) { stage.load(id); doll.root.position.y = stage.height; const t = THEMES[id]; document.documentElement.style.setProperty('--t1', t.bg[0]); Sound.theme(id); R.compile(stage.scene, cam); }
function home() { marque(); confetti.stop(); show('home'); focus('tout'); doll.pose = 'coucou'; doll.setMood('calme'); $('#play').innerHTML = (S.cur?.done ? `Jouer le niveau ${S.level + 1}` : S.cur ? `Continuer le niveau ${S.level}` : S.level > 1 ? `Jouer le niveau ${S.level}` : 'Jouer') + '<kbd>Espace</kbd>'; }
// change de personnage : chacun garde son niveau et sa tenue
function choisir(m) {
  if (m === S.m) return; const autre = { level: S.level, cur: S.cur }; S.level = S.alt?.level || 1; S.cur = S.alt?.cur || null; S.alt = autre; S.m = m; hist = []; tq.length = 0; clearTimeout(timer); save();
  const ry = doll.turn.rotation.y; doll.libere(); creer(); doll.turn.rotation.y = ry; home(); albumLabel(); spinTo = null; doll.hop = 0;
}
function creer() { doll = new Doll(S.m); stage.scene.add(doll.root); stage.perso = doll.root; planche(S.m); const th = S.cur?.theme || (THEMES[stage.id] ? stage.id : pick(Object.keys(THEMES))); if (stage.id !== th || !stage.cur) setTheme(th); else doll.root.position.y = stage.height; if (S.cur) apply(); else vitrine(th); doll.update(.001); }
const ICONES_H = { ensemble: 'costume', chaussures: 'soulier', cheveux: 'cheveuxh' };
const marque = () => { document.querySelectorAll('#rail button').forEach(b => { b.firstElementChild.outerHTML = icon(H_() && ICONES_H[b.dataset.k] || b.dataset.k); }); document.querySelectorAll('#choix button').forEach(b => { const on = b.dataset.m === S.m; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }); };
// tenue d'accueil, accordée au décor
const VITRINE = {
  hiver: 'ensemble:manteau chaussures:fourree tete:bonnet',
  printemps: 'haut:volants bas:patineuse chaussures:ballerine tete:couronne',
  ete: 'ensemble:ete chaussures:sandale tete:paille',
  automne: 'haut:pull bas:plissee collants:collants chaussures:botte tete:beret',
  halloween: 'ensemble:sorciere collants:rayes chaussures:lacets tete:sorcier',
  soiree: 'ensemble:bal chaussures:escarpin collier:perles tete:tiare',
  valentin: 'ensemble:robecoeurs chaussures:escarpin tete:coeursst',
  noel: 'ensemble:merenoel chaussures:fourree tete:noelb',
  carnaval: 'ensemble:arlequin collants:rayes chaussures:lacets lunettes:loup',
  anniv: 'ensemble:confettis chaussures:basket tete:pointu',
  manga: 'haut:marin bas:plissee collants:hautes chaussures:salome tete:casque',
  popstar: 'ensemble:combistar chaussures:plateforme tete:microcasque',
  sirenes: 'haut:ecailles bas:sirene tete:corail collier:perles',
  conte: 'ensemble:fee chaussures:verre dos:ailesfee tete:etoilesc',
  france: 'haut:mariniere bas:jean chaussures:ballerine tete:beret',
  japon: 'ensemble:kimono chaussures:geta tete:peigne',
  mexique: 'ensemble:fiesta chaussures:sandale tete:grandesfleurs',
  ballet: 'ensemble:cygne chaussures:pointes tete:cygned',
  patissiere: 'ensemble:tablier chaussures:salome tete:toque',
  espace: 'ensemble:astronaute chaussures:argent tete:antennes',
  pirates: 'haut:pirate bas:jupepirate chaussures:revers tete:tricorne',
  heroine: 'ensemble:heroine chaussures:super dos:capeh lunettes:masque',
  disco: 'haut:sequin bas:pattes chaussures:plateforme boucles:fluos',
  egypte: 'ensemble:egyptienne chaussures:dorees collier:pectoral tete:nemes',
  balroyal: 'ensemble:crinoline chaussures:verre tete:royale mains:gantslongs',
  bonbons: 'ensemble:barbapapa collants:berlingot chaussures:sucreorge tete:berlingotb',
};
const VITRINE_H = {
  hiver: 'ensemble:parka chaussures:fourree tete:bonnet',
  printemps: 'ensemble:costumefleuri chaussures:mocassin tete:canotier',
  ete: 'haut:hawai bas:bain chaussures:tong lunettes:soleil',
  automne: 'haut:carreaux bas:chino chaussures:bottine tete:gavroche',
  halloween: 'ensemble:vampire chaussures:lacets',
  soiree: 'ensemble:smoking chaussures:derby tete:hautforme',
  valentin: 'ensemble:costumeval chaussures:mocassin mains:bouquet',
  noel: 'ensemble:perenoel chaussures:botte tete:noelb',
  carnaval: 'ensemble:arlequinh chaussures:boucle lunettes:loup',
  anniv: 'ensemble:fete chaussures:montantes tete:pointu',
  manga: 'ensemble:lyceen chaussures:derby tete:casque',
  popstar: 'ensemble:rockeur chaussures:montantes dos:guitare',
  sirenes: 'haut:torse bas:triton tete:corail mains:trident',
  conte: 'ensemble:prince chaussures:botte tete:royale',
  france: 'haut:mariniere bas:bretelles chaussures:derby tete:gavroche',
  japon: 'haut:happi bas:hakama chaussures:geta tete:noue',
  mexique: 'ensemble:charro chaussures:derby tete:rubanbrode dos:guitare',
  ballet: 'ensemble:danseur chaussures:chaussons tete:laurier',
  patissiere: 'ensemble:cuisinier chaussures:sabots tete:toque mains:fouet',
  espace: 'ensemble:cosmonaute chaussures:argent dos:fusee',
  pirates: 'ensemble:capitaine chaussures:revers tete:tricorne',
  heroine: 'ensemble:superheros chaussures:super dos:capeh lunettes:masque',
  disco: 'ensemble:costumeblanc chaussures:bicolore lunettes:etoiles',
  egypte: 'ensemble:pharaon chaussures:dorees tete:nemes',
  balroyal: 'ensemble:marquis chaussures:boucle tete:perruque mains:canne',
  bonbons: 'ensemble:sucrerie chaussures:sucreorge mains:sucetteg',
};
function vitrine(th) {
  doll.setLook(H_() ? { skin: '#cf9068', eyes: '#5a341d', lips: '#b9685e', hair: 'cote', fringe: 'sans', barbe: 'sans', hairColor: '#3b2318', hairTip: '#5e3520', height: .5, girth: .25 } : { skin: '#f0bf9c', eyes: '#3f9a6b', lips: '#d9486a', hair: 'ondule', fringe: 'sans', hairColor: '#7e4a28', hairTip: '#c8945a', height: .5, girth: .25 });
  const O = {}; (H_() ? VITRINE_H : VITRINE)[th].split(' ').forEach(k => { O[k.split(':')[0]] = defW(byKey[k]); }); doll.setOutfit(O);
}
async function newLevel() {
  const th = nextTheme(); S.cur = { theme: th, name: pick(H_() ? NAMES_H : NAMES), look: randomLook(), outfit: basicOutfit() }; hist = []; save();
  const w = $('#wheel'), ks = [th, ...Object.keys(THEMES).filter(k => k !== th).sort(() => Math.random() - .5).slice(0, 5)].sort(() => Math.random() - .5), I = $('#intro'); I.classList.remove('ready'); $('#introLvl').textContent = `Niveau ${S.level}`; $('#introHint').textContent = ''; w.replaceChildren(...ks.map(k => { const t = THEMES[k], c = el('div', 'card', icon(k) + `<span>${tnom(k)}</span>`); c.style.setProperty('--a', t.bg[0]); c.style.setProperty('--b', t.bg[1]); return c; })); show('intro');
  const n = ks.length * 2 + ks.indexOf(th) + 1, C = [...w.children], fast = matchMedia('(prefers-reduced-motion: reduce)').matches; for (let i = fast ? n - 1 : 0; i < n; i++) { C.forEach((c, j) => c.classList.toggle('on', j === i % ks.length)); Sound.play('tick'); await wait(65 + Math.pow(i / n, 3) * 330); if (screen !== 'intro') return; }
  C[ks.indexOf(th)].classList.add('win'); Sound.play('win'); $('#introHint').textContent = tindice(th); await wait(60); if (screen !== 'intro' || S.cur?.theme !== th) return; setTheme(th); doll.setMood('calme'); doll.pose = 'douce'; doll.turn.rotation.y = 0; apply(); I.classList.add('ready'); $('#go').focus({ preventScroll: true });
}
function studio() {
  setTheme(S.cur.theme); apply(); doll.pose = 'douce'; doll.setMood('calme'); confetti.stop(); show('studio'); $('#chip').innerHTML = icon(S.cur.theme) + `<div><b>${tnom(S.cur.theme)}</b><small>Niveau ${S.level}</small></div>`; $('#chip').title = tindice(S.cur.theme); $('#dname').value = S.cur.name; $('#undo').disabled = !hist.length; openCat(studio.cat || 'corps');
}
const swatches = (list, cur, on, cls = '') => { const w = el('div', 'sw ' + cls); list.forEach((c, i) => { const b = el('button', (c === cur ? 'on' : '') + (c ? '' : ' nop'), c ? '' : icon('rien')); if (c) b.style.background = c; b.setAttribute('aria-label', c ? `Couleur ${i + 1}` : 'Aucun'); b.setAttribute('aria-pressed', c === cur); b.onclick = () => { w.querySelectorAll('.on').forEach(e => { e.classList.remove('on'); e.setAttribute('aria-pressed', false); }); b.classList.add('on'); b.setAttribute('aria-pressed', true); on(c); }; w.append(b); }); return w; };
const sub = t => el('p', 'sub', t);
const seg = (opts, cur, on) => { const w = el('div', 'seg'); for (const [k, n] of opts) { const b = el('button', k === cur ? 'on' : '', n); b.onclick = () => { w.querySelector('.on')?.classList.remove('on'); b.classList.add('on'); on(k); }; w.append(b); } return w; };
const slider = (a, b, v, on, label) => { const w = el('div', 'sl', `<span>${a}</span><input type="range" min="0" max="100" value="${Math.round(v * 100)}" aria-label="${label}"><span>${b}</span>`), i = w.querySelector('input'); let first = true; i.oninput = () => { change(c => on(c, i.value / 100), { light: !first }); first = false; }; i.onchange = () => { first = true; }; return w; };
const setL = (k, v, o) => change(c => { c.look[k] = v; }, o);

const barbes = () => { const g = el('div', 'grid'); for (const id in BARBES) g.append(tile('barbe:' + id, BARBES[id], (S.cur.look.barbe || 'sans') === id, () => setL('barbe', id), g)); return g; };

function openCat(k, keep) {
  studio.cat = k; document.querySelectorAll('#rail button').forEach(b => { const on = b.dataset.k === k; b.classList.toggle('on', on); b.setAttribute('aria-current', on); }); if (!keep) { focus(k); if (k === 'boucles') spinTo = -.75; else if (k === 'dos') spinTo = 2.55; else if (Math.abs(doll.turn.rotation.y % 6.283) > .02) spinTo = Math.round(doll.turn.rotation.y / 6.2832) * 6.2832 + (k === 'chaussures' ? -.45 : 0); else if (k === 'chaussures') spinTo = -.45; }
  $('#ptitle').textContent = titre(k); const B = $('#pbody'), L = S.cur.look, st = B.scrollTop, sl = B.querySelector('.grid')?.scrollLeft; $('#panel').dataset.k = k; if (!keep) document.querySelector('#rail .on')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); B.replaceChildren(); $('#pcolor').replaceChildren();
  if (k === 'corps') B.append(sub('Couleur de peau'), swatches(SKINS, L.skin, c => setL('skin', c), 'skin'), sub('Taille'), slider(H_() ? 'Petit' : 'Petite', H_() ? 'Grand' : 'Grande', L.height, (c, v) => { c.look.height = v; }, 'Taille'), sub('Silhouette'), slider('Mince', H_() ? 'Rond' : 'Ronde', L.girth, (c, v) => { c.look.girth = v; }, 'Silhouette'), sub('Taches de rousseur'), seg([[false, PORT.matches ? 'Sans taches de rousseur' : 'Sans'], [true, 'Avec']], !!L.freckles, v => setL('freckles', v)));
  else if (k === 'visage' && compact) tabbed(B, 'face' + S.m, [...(H_() ? [['barbe', 'Barbe', barbes]] : []), ['eyes', 'Yeux', () => swatches(EYES, L.eyes, c => setL('eyes', c), 'skin')], ['lips', 'Lèvres', () => swatches(LIPS, L.lips, c => setL('lips', c), 'skin')], ['shadow', 'Paupières', () => swatches(SHADOWS, L.shadow, c => setL('shadow', c), 'skin')]]);
  else if (k === 'visage') B.append(...(H_() ? [sub('Barbe et moustache'), barbes()] : []), sub('Couleur des yeux'), swatches(EYES, L.eyes, c => setL('eyes', c), 'skin'), sub(H_() ? 'Couleur des lèvres' : 'Rouge à lèvres'), swatches(LIPS, L.lips, c => setL('lips', c), 'skin'), sub('Fard à paupières'), swatches(SHADOWS, L.shadow, c => setL('shadow', c), 'skin'));
  else if (k === 'cheveux') {
    const g = el('div', 'grid'); for (const id of coiffures(S.m)) g.append(tile('hair:' + id, HAIRS[id][0], L.hair === id, () => setL('hair', id), g)); const f = el('div', 'grid'); if (!compact) for (const id in FRINGES) f.append(tile('fringe:' + id, FRINGES[id], L.fringe === id, () => setL('fringe', id), f)); const base = v => { change(c => { const same = c.look.hairTip === c.look.hairColor; c.look.hairColor = v; if (same) c.look.hairTip = v; }); }; if (compact) { B.append(g); tabbed($('#pcolor'), 'hair', [['c', 'Couleur', () => swatches(HAIRC, L.hairColor, base)], ['t', 'Pointes', () => swatches(HAIRC, L.hairTip, c => setL('hairTip', c))], ['f', 'Frange', () => seg(Object.entries(FRINGES), L.fringe, v => setL('fringe', v))]]); }
    else B.append(sub('Coiffure'), g, sub('Frange'), f), $('#pcolor').append(sub('Couleur des cheveux'), swatches(HAIRC, L.hairColor, v => { change(c => { const same = c.look.hairTip === c.look.hairColor; c.look.hairColor = v; if (same) c.look.hairTip = v; }); }), sub('Couleur des pointes'), swatches(HAIRC, L.hairTip, c => setL('hairTip', c)));
  } else {
    const g = el('div', 'grid'), O = S.cur.outfit; if (OPT[k]) { const b = el('button', 'tile' + (O[k] ? '' : ' on'), `<div class="none">${icon('rien')}</div><span>Aucun</span>`); b.onclick = () => { change(c => { delete c.outfit[k]; }, { wear: true }); sel(g, b); colors(k); }; g.append(b); }
    const tk = THEMES[S.cur.theme].k, list = ofCat(k).sort((a, b) => (b.th[tk] || 0) - (a.th[tk] || 0)); for (const it of list) g.append(tile(it.key, nom(it), O[k]?.id === it.id, () => wear(it), g)); B.append(g); colors(k);
  }
  center(keep ? sl : null); B.scrollTop = keep ? st : 0; if (!keep && !compact) B.querySelector('.tile.on')?.scrollIntoView({ block: 'nearest' });
}
// place l'élément choisi au milieu des bandes défilantes
function center(keep) { requestAnimationFrame(() => document.querySelectorAll('#panel .grid, #panel .sw').forEach(g => { const o = g.querySelector('.on'); if (g.scrollWidth <= g.clientWidth) return; g.scrollLeft = keep != null && g.matches('.grid') ? keep : o ? o.offsetLeft - g.offsetLeft - (g.clientWidth - o.offsetWidth) / 2 : 0; })); }
function tabbed(P, key, list) { const body = el('div', 'cbody'), T = tabbed.t ||= {}, put = t => { T[key] = t; body.replaceChildren(list.find(l => l[0] === t)[2]()); center(document.querySelector('#pbody .grid')?.scrollLeft); }; const t = T[key] || list[0][0]; P.append(seg(list, t, put), body); put(t); }
const sel = (g, b) => { g.querySelectorAll('.on').forEach(e => { e.classList.remove('on'); e.setAttribute('aria-pressed', false); }); b.classList.add('on'); b.setAttribute('aria-pressed', true); };
function tile(key, name, on, act, g) { const b = el('button', 'tile' + (on ? ' on' : '')); b.append(thumb(key), el('span', '', name)); b.setAttribute('aria-pressed', on); b.onclick = () => { act(); sel(g, b); if (byKey[key]) colors(byKey[key].cat); }; return b; }
// elle regarde ce qui change et s'en réjouit
const REACT = { haut: { gy: -.0036, x: .22, bras: .22 }, bas: { gy: -.0042, x: .30, bras: .16 }, ensemble: { gy: -.0038, x: .24, bras: .42, saut: .62 }, chaussures: { gy: -.0045, x: .36, bras: .1 }, collants: { gy: -.0042, x: .3 }, collier: { gy: -.004, x: .2 }, tete: { gy: .0036, x: -.10, z: .07 }, boucles: { gx: .0052, y: .3, z: .06 }, lunettes: { x: .04, z: -.09, bouche: .2 }, dos: { gx: -.0055, y: -.42, bras: .3 }, mains: { gx: -.0045, gy: -.003, y: -.22, x: .15 } };
function wear(it) { doll.reagir({ d: 1.35, ...REACT[it.cat] }); change(c => { const o = c.outfit, old = o[it.cat]; if (old?.id === it.id) return; o[it.cat] = defW(it); if (o.haut?.id === 'cape' && /^cape/.test(o.dos?.id)) { if (it.cat === 'dos') o.haut = basicOutfit().haut; else delete o.dos; } if (it.cat === 'ensemble') { c.keep = { haut: o.haut || c.keep?.haut, bas: o.bas || c.keep?.bas }; delete o.haut; delete o.bas; } if (it.cat === 'haut' || it.cat === 'bas') { if (o.ensemble) { delete o.ensemble; const x = it.cat === 'haut' ? 'bas' : 'haut'; o[x] = c.keep?.[x] || basicOutfit()[x]; } } }, { wear: true }); }
const lum = h => lab(h)[0];
function colors(k) { // un onglet à la fois : couleur, détails, motif
  const P = $('#pcolor'), w = S.cur.outfit[k]; P.replaceChildren(); if (!w) return; const it = byKey[k + ':' + w.id], parts = itemParts(it, { over: .01 }), hasPat = parts.some(p => p.pat), two = hasPat || parts.some(p => p.c === 2);
  const setW = f => change(c => f(c.outfit[k])), now = () => S.cur.outfit[k], body = el('div', 'cbody'), alt = () => { const o = now(); return o.c1 === o.c2 ? (lum(o.c1) > 60 ? '#ff6f8f' : '#ffffff') : o.c2; };
  const tabs = { c1: () => body.replaceChildren(swatches(COLORS, now().c1, c => setW(o => { o.c1 = c; }))), c2: () => body.replaceChildren(swatches(COLORS, now().c2, c => setW(o => { o.c2 = c; }))), pat: () => { const g = el('div', 'sw pats'); for (const n of PATTERNS) { const b = el('button', n === now().pat ? 'on' : ''); b.append(patternSwatch(n, now().c1, alt())); b.title = PATN[n]; b.setAttribute('aria-label', PATN[n]); b.setAttribute('aria-pressed', n === now().pat); b.onclick = () => { const a = alt(); setW(o => { o.pat = n; if (n !== 'uni') o.c2 = a; }); sel(g, b); }; g.append(b); } body.replaceChildren(g); } };
  const list = [['c1', 'Couleur']]; if (two) list.push(['c2', hasPat ? 'Couleur 2' : 'Détails']); if (hasPat) list.push(['pat', 'Motif']); let t = list.some(l => l[0] === colors.tab) ? colors.tab : 'c1'; P.append(list.length > 1 ? seg(list, t, x => { colors.tab = x; tabs[x](); center(document.querySelector('#pbody .grid')?.scrollLeft); }) : sub('Couleur'), body); tabs[t]();
}
function surprise() {
  change(c => { const k = THEMES[c.theme].k, ok = cat => { const a = ofCat(cat), b = a.filter(i => i.th[k]); return pick(Math.random() < .55 && b.length ? b : a); }, w = cat => { const it = ok(cat), o = defW(it); if (Math.random() < .55) o.c1 = pick(Math.random() < .5 ? THEMES[c.theme].pal : COLORS); if (Math.random() < .3) o.pat = pick(PATTERNS); return o; }; const o = {}; if (Math.random() < .45) o.ensemble = w('ensemble'); else { o.haut = w('haut'); o.bas = w('bas'); } o.chaussures = w('chaussures'); for (const x of EXTRA) if (Math.random() < (x === 'lunettes' || x === 'dos' || x === 'mains' ? .35 : .6)) o[x] = w(x); if (o.haut?.id === 'cape' && /^cape/.test(o.dos?.id)) delete o.dos; c.outfit = o; }, { wear: true }); openCat(studio.cat, true); focus('tout'); spinTo = doll.turn.rotation.y + 6.2832;
}

// ---------------------------------------------------------------- notes
const lab = h => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; }), f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + .138; const x = f((.4124 * r + .3576 * g + .1805 * b) / .9505), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
export function rate(theme, O) {
  const t = THEMES[theme], v = c => O[c] ? (byKey[c + ':' + O[c].id].th[t.k] || 0) / 2 : 0, main = O.ensemble ? v('ensemble') : (v('haut') + v('bas')) / 2, tenue = main * .7 + v('chaussures') * .3;
  const acc = Math.min(1, EXTRA.reduce((s, c) => s + v(c) * .5, 0)), pal = t.pal.map(lab); let n = 0, d = 0; for (const c of ['ensemble', 'haut', 'bas', 'chaussures', 'tete', 'dos']) if (O[c]) for (const [h, w] of [[O[c].c1, c === 'ensemble' ? 2 : 1], [O[c].c2, .4]]) { const q = lab(h), e = Math.min(...pal.map(p => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))); n += w * clamp(1.15 - e / 45); d += w; }
  const coul = Math.min(1, n / d), tot = tenue * .5 + acc * .25 + coul * .25; return { tenue, acc, coul, tot, stars: tot >= .7 ? 3 : tot >= .4 ? 2 : 1 };
}
let shotReq = null;
function shot() { if (!shotReq) return; const { ok, meta } = shotReq; shotReq = null; const w = 720, h = 900, o = { off: view.off }; const cw = W, ch = H, pr = ratio; R.setPixelRatio(1); R.setSize(w, h, false); cam.aspect = w / h; cam.clearViewOffset(); const sc = doll.root.scale.y, ry = doll.turn.rotation.y; doll.turn.rotation.y = .12; cam.position.set(0, 1.18 + stage.height, 5.15 * Math.max(1, sc)); cam.lookAt(0, 1.0 * sc + stage.height, 0); cam.updateProjectionMatrix(); image.taille(w, h); image.rendre(stage.scene, cam, 5.15, stage.image);
  const c = el('canvas'); c.width = w + 60; c.height = h + 150; const g = c.getContext('2d'); g.fillStyle = '#fffdfb'; g.fillRect(0, 0, c.width, c.height); g.drawImage(R.domElement, 30, 30); g.fillStyle = '#3b1d4a'; g.font = '900 46px Grandstander, Fredoka, sans-serif'; g.fillText(meta.name, 34, h + 88, 390); g.font = '600 25px Grandstander, Fredoka, sans-serif'; g.fillStyle = '#7a5c89'; g.fillText(meta.sub, 34, h + 124, 420); for (let i = 0; i < 3; i++) { g.save(); g.translate(560 + i * 74, h + 88); g.fillStyle = i < meta.stars ? '#ffc93c' : '#f3dbe6'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 15 : 32; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.restore(); }
  doll.turn.rotation.y = ry; W = cw; H = ch; ratio = pr; resize(); ok(c.toDataURL('image/jpeg', .88)); }
const MSG = { 3: ['Magnifique !', 'Quel style !', 'Digne d\'un défilé !'], 2: ['Très joli look !', 'Bravo, bien vu !', 'Quelle allure !'], 1: ['Look original !', 'Quelle imagination !', 'Un style bien à toi !'] };
async function finish() {
  const c = S.cur, t = THEMES[c.theme], tn = tnom(c.theme), r = rate(c.theme, c.outfit), done = c.done; show('final'); focus('tout'); spinTo = Math.round(doll.turn.rotation.y / 6.2832) * 6.2832 + 12.5664; doll.setMood('joie'); doll.pose = 'star'; Sound.play('win'); confetti.go(t.pal, r.stars * 70);
  $('#fKick').textContent = `${c.name}, niveau ${S.level}`; $('#fTitle').textContent = pick(MSG[r.stars]); $('#stars').setAttribute('aria-label', `${r.stars} étoiles sur 3`); $('#stars').innerHTML = `<i>${star}</i>`.repeat(3); $('#next').disabled = true; $('#retouch').disabled = true;
  $('#crit').innerHTML = [['Tenue', r.tenue], ['Accessoires', r.acc], ['Couleurs', r.coul]].map(([n]) => `<div class="cr">${n}<div><i></i></div></div>`).join(''); const low = Math.min(r.tenue, r.acc, r.coul); $('#fTip').textContent = r.stars === 3 ? 'Tout va ensemble, et parfaitement dans le thème.' : low === r.tenue ? `Pour encore plus d'étoiles, cherche des habits qui vont bien avec « ${tn} ».` : low === r.acc ? H_() ? 'Ajoute un chapeau, un collier ou un objet dans le thème pour gagner des étoiles.' : 'Ajoute un chapeau, un collier ou des boucles dans le thème pour gagner des étoiles.' : 'Essaie des couleurs qui rappellent le décor pour gagner des étoiles.';
  requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll('.cr i').forEach((e, i) => { e.style.width = Math.max(6, [r.tenue, r.acc, r.coul][i] * 100) + '%'; })));
  for (let i = 0; i < r.stars; i++) { await wait(420); if (screen !== 'final') return; $('#stars').children[i].classList.add('on'); Sound.play('star'); }
  await wait(1100); if (screen !== 'final') return; const src = await new Promise(ok => { shotReq = { ok, meta: { name: c.name, sub: `${tn}, niveau ${S.level}`, stars: r.stars } }; }); Sound.play('photo'); toast('Photo rangée dans ton album'); if (c.photo) await photos.del(c.photo).catch(() => { }); c.photo = await photos.add({ src, name: c.name, theme: c.theme, stars: r.stars, at: Date.now() }); albumLabel();
  if (!done) c.done = true; save(); $('#next').disabled = false; $('#retouch').disabled = false;
  const seq = ['star', 'coucou', 'joie', 'hanche', 'reverence']; for (let i = 1; screen === 'final'; i++) { await wait(3200); if (screen !== 'final' || S.cur !== c) return; doll.pose = seq[i % 5]; }
}
const confetti = (() => { let P = [], run = false; const c = $('#confetti'), g = c.getContext('2d'); const step = () => { g.clearRect(0, 0, c.width, c.height); P = P.filter(p => p.y < c.height + 20); for (const p of P) { p.vy += .09; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va; if (p.vy > 3.2) p.vy = 3.2; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, Math.cos(p.a * 1.7)); g.fillStyle = p.c; g.fillRect(-p.s, -p.s * .6, p.s * 2, p.s * 1.2); g.restore(); } if (P.length) requestAnimationFrame(step); else run = false; }; return { go(pal, n) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; for (let i = 0; i < n; i++) P.push({ x: W * (.1 + Math.random() * .5), y: -Math.random() * H * .5, vx: (Math.random() - .5) * 4, vy: Math.random() * 2, a: Math.random() * 6, va: (Math.random() - .5) * .2, s: 4 + Math.random() * 5, c: pick(pal) }); if (!run) { run = true; step(); } }, stop() { P = []; } }; })();

// ---------------------------------------------------------------- album
async function albumLabel() { const n = (await photos.all()).length; $('#homeAlbum').innerHTML = icon('album') + `Mon album${n ? ` (${n})` : ''}`; }
async function album() { const L = (await photos.all()).slice().reverse(), G = $('#photos'); G.replaceChildren(...(L.length ? L.map(p => { const b = el('button'), i = el('img'); i.src = p.src; i.alt = `${p.name}, ${THEMES[p.theme]?.name}`; i.loading = 'lazy'; b.append(i); b.onclick = () => openPhoto(p); return b; }) : [el('p', '', 'Ton album est vide pour l\'instant.<br>Termine un niveau pour y ranger ta première photo.')])); if (!$('#album').open) $('#album').showModal(); }
function openPhoto(p) { const d = $('#photo'); d.querySelector('img').src = p.src; d.querySelector('img').alt = p.name; const a = $('#psave'); a.href = p.src; a.download = `froufrou-${p.name}.jpg`; a.onclick = async e => { if (!LOW || !navigator.canShare) return; const [h, b] = p.src.split(','), f = new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], a.download, { type: 'image/jpeg' }); if (!navigator.canShare({ files: [f] })) return; e.preventDefault(); try { await navigator.share({ files: [f] }); } catch { /* annulé */ } }; const del = $('#pdel'); del.innerHTML = icon('corbeille') + 'Supprimer'; let sure = false; del.onclick = async () => { if (!sure) { sure = true; del.innerHTML = icon('corbeille') + 'Vraiment supprimer ?'; return; } await photos.del(p.id); if (S.cur?.photo === p.id) { delete S.cur.photo; save(); } d.close(); album(); albumLabel(); }; d.showModal(); }
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); }

// ---------------------------------------------------------------- branchements
function wire() {
  for (const [s, i] of [['#undo', 'annuler'], ['#dice', 'de'], ['#rl', 'gauche'], ['#rr', 'droite'], ['#zi', 'plus'], ['#zo', 'moins'], ['#pen', 'crayon'], ['#album .close', 'fermer']]) $(s).innerHTML = icon(i); $('#psave').innerHTML = icon('telecharger') + 'Enregistrer';
  for (const [k, n] of CATS) { const b = el('button', '', `<i></i><span>${n}</span>`); b.dataset.k = k; b.setAttribute('aria-label', n); b.onclick = () => { Sound.play('tap'); openCat(k); }; $('#rail').append(b); }
  $('#toHome').innerHTML = $('#retour').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M14.500 5.500 8 12l6.500 6.500"/></svg>'; try { const u = new URL(JSON.parse(sessionStorage.getItem('recre:retour')).url, location.href); if (u.origin === location.origin) $('#recre').href = u.href; } catch { if ('natif' in document.documentElement.dataset) $('#recre').href = '../../app/index.html'; else if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) $('#recre').href = '../../app/'; } $('#recre').addEventListener('click', () => save()); $('#recre').innerHTML = icon('maison') + '<span>La Récré</span>'; const m = $('#mute'), mm = dit => { const nom = ['Musique et sons', 'Sons du jeu', 'Pas de son'][S.son]; m.innerHTML = icon(['musique', 'son', 'muet'][S.son]) + (dit ? `<i>${nom}</i>` : ''); m.setAttribute('aria-label', `Son : ${nom}`); Sound.regler(S.son); }; mm(); m.onclick = () => { S.son = (S.son + 1) % 3; mm(true); save(); try { localStorage.setItem('recre:muet', CODES[S.son]); } catch { /* stockage indisponible */ } }; for (const e of ['pointerdown', 'pointerup', 'click']) addEventListener(e, () => Sound.start(), { capture: true }); new ResizeObserver(() => place()).observe($('#score')); addEventListener('keydown', () => Sound.start(), { capture: true });
  $('#play').onclick = () => { Sound.start(); S.cur && !S.cur.done ? studio() : S.cur?.done ? nextLevel() : newLevel(); }; $('#homeAlbum').onclick = album; $('#go').onclick = () => { studio.cat = 'corps'; studio(); }; $('#toHome').onclick = $('#retour').onclick = accueil; for (const b of document.querySelectorAll('#choix button')) b.onclick = () => { Sound.play('tap'); choisir(b.dataset.m); }; $('#done').onclick = finish; $('#retouch').onclick = studio; const nextLevel = () => { S.level++; confetti.stop(); newLevel(); }; $('#next').onclick = nextLevel;
  $('#undo').onclick = () => { const h = hist.pop(); if (!h) return; const { l, o } = JSON.parse(h); S.cur.look = l; S.cur.outfit = o; apply(); save(); Sound.play('tap'); openCat(studio.cat, true); $('#undo').disabled = !hist.length; }; $('#dice').onclick = surprise; $('#dname').oninput = e => { S.cur.name = e.target.value.trim() || (H_() ? 'Mon héros' : 'Ma poupée'); save(); }; $('#dname').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); e.stopPropagation(); };
  const turn = s => { spinTo = (spinTo ?? doll.turn.rotation.y) + s * .7854; }, zoom = s => { view.td = clamp(view.td * s, 1.15, 5.6); if (view.td > 4.2) view.ty = lerp(view.ty, 1.03, .7); else if (s < 1 && view.ty > .6 && view.ty < 1.4) view.ty = lerp(view.ty, 1.4, Math.min(1, (1 - s) * 2.6)); }; $('#rl').onclick = () => turn(-1); $('#rr').onclick = () => turn(1); $('#zi').onclick = () => zoom(.78); $('#zo').onclick = () => zoom(1.28);
  $('#album .close').onclick = () => $('#album').close(); $('#photo .close2').onclick = () => $('#photo').close(); for (const d of document.querySelectorAll('dialog')) d.onclick = e => { if (e.target === d) d.close(); };
  const G = $('#gl'), F = new Map(); let lx, ly, gap = 0, tap = 0, moved = 0; const spread = () => { const [a, b] = [...F.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) { const c = G.getBoundingClientRect(); doll.regard = [(e.clientX - c.left - c.width * .5 + view.off) / (c.width * .45), -(e.clientY - c.top - c.height * .34) / (c.height * .5)]; vu = performance.now(); } }, { passive: true });
  G.onpointerdown = e => { F.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { G.setPointerCapture(e.pointerId); } catch { /* pointeur déjà levé */ } dragging = true; spinTo = null; rotV = 0; moved = 0; lx = e.clientX; ly = e.clientY; gap = F.size === 2 ? spread() : 0; document.activeElement?.blur(); };
  G.onpointermove = e => { const p = F.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY; if (F.size === 2) { const n = spread(); if (screen === 'studio' && gap) zoom(gap / n); gap = n; moved = 99; return; } if (F.size > 2) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy); doll.turn.rotation.y += dx * (LOW ? .012 : .009); rotV = lerp(rotV, dx * .5, .5); if (view.td < 3.6) view.ty = clamp(view.ty + dy * .0011 * view.td, .15, 1.75); else view.ttilt = clamp(view.ttilt + dy * .002, -.12, .4); };
  const whole = () => { focus('tout'); spinTo = Math.round(doll.turn.rotation.y / 6.2832) * 6.2832; };
  const lift = e => { if (!F.delete(e.pointerId)) return; const l = [...F.values()][0]; if (l) { lx = l.x; ly = l.y; gap = 0; rotV = 0; return; } dragging = false; if (e.pointerType === 'touch' && moved < 8) { if (performance.now() - tap < 320) whole(); tap = performance.now(); } }; G.onpointerup = G.onpointercancel = lift; for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault());
  G.addEventListener('wheel', e => { e.preventDefault(); if (screen === 'studio') zoom(Math.exp(clamp(e.deltaY, -60, 60) * .003)); }, { passive: false }); G.ondblclick = whole;
  // Échap ramène au choix du personnage ; à l'accueil, les flèches changent de personnage et Espace lance le jeu
  addEventListener('keydown', e => { if (document.querySelector('dialog[open]') || e.repeat) return; if (e.key === 'Escape') { if (screen !== 'home' && screen !== 'load') { e.preventDefault(); e.target.blur?.(); accueil(); } return; } if (screen !== 'home') return; const d = { ArrowLeft: 'f', ArrowRight: 'h' }[e.key]; if (d) { e.preventDefault(); if (d !== S.m) { Sound.play('tap'); choisir(d); } document.querySelector('#choix .on').focus({ preventScroll: true }); } else if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('a, button:not([data-m])')) { e.preventDefault(); $('#play').click(); } });
  addEventListener('keydown', e => { if (screen !== 'studio' || /INPUT/.test(e.target.tagName) || document.querySelector('dialog[open]')) return; if (e.key === 'ArrowLeft') turn(-1); else if (e.key === 'ArrowRight') turn(1); else if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); $('#undo').click(); } });
}
const accueil = () => { save(); home(); };
async function boot() {
  etape(.56); await wait(30); try { initGL(); } catch (e) { envoyer('erreur'); console.error(e); panne('Ce jeu a besoin de la 3D (WebGL). Essaie avec un navigateur à jour comme Chrome, Firefox, Edge ou Safari.'); return; }
  await Promise.race([document.fonts?.load('900 40px Grandstander'), wait(1500)]); wire(); await wait(0); if (S.m !== 'h') S.m = 'f'; const perdu = c => c && (!THEMES[c.theme] || Object.entries(c.outfit).some(([k, w]) => !byKey[k + ':' + w.id])); if (perdu(S.cur)) S.cur = null; if (perdu(S.alt?.cur)) S.alt.cur = null;
  creer();
  // une partie va de l'atelier à la note ; retoucher une tenue déjà notée n'en ouvre pas une autre
  suivre(document.body, () => screen === 'studio' && !S.cur.done ? 'play' : screen === 'final' ? 'end' : screen, () => ({ score: rate(S.cur.theme, S.cur.outfit).stars, choix: `${THEMES[S.cur.theme].name}, ${H_() ? 'homme' : 'femme'}` }));
  albumLabel(); home(); Object.assign(view, { y: view.ty, d: view.td, off: view.toff, offy: view.toffy }); requestAnimationFrame(frame); lever();
}
// ?test : accès de test, et planches de vignettes (voir CLAUDE.md)
// ce que le moteur sait refaire ne voyage pas : boules de feuillage, repères de la matière, brins d'herbe ; seule la recette part avec le relevé
function alleger(groupe, noms, plus) {
  const court = v => +v.toPrecision(8), rangs = {}, table = (nom, l) => { const t = plus[nom] ||= [], r = rangs[nom] ||= new Map(), k = l.join(); if (!r.has(k)) r.set(k, t.push(l) - 1); return r.get(k); }, brutes = [], vus = new Map(), forme = g => table('formes', g.map(court));
  for (const n of ['pieces', 'herbe', 'feuilles', 'peu', 'sol']) { noms[n] = []; plus[n] = []; }
  groupe.traverse(o => {
    const { pieces: P, herbe: h, peu } = o.userData, A = o.geometry?.attributes;
    if (P && !vus.has(P)) { vus.set(P, noms.pieces.push(o) - 1); brutes.push(o.geometry); plus.pieces.push(P.map(p => [...p.m.map(court), p.g ? forme(p.g) : -1, p.c ? table('teintes', p.c.flatMap(c => c ? c.map(court) : [])) : -1, (p.tri ? 1 : 0) + (p.c?.[1] ? 2 : 0) + (p.c?.[2] ? 4 : 0)])); A.aL?.array.fill(0); for (const p of P) { const a = p.m[0] * 3, b = a + p.n * 3; if (p.g) { A.position.array.fill(0, a, b); A.normal.array.fill(0, a, b); } if (p.c) A.color.array.fill(0, a, b); } }
    if (h) { noms.herbe.push(o); plus.herbe.push(h); const m = o.instanceMatrix.array; for (let i = 0; i < m.length; i++) if (i % 16 !== 13) m[i] = 0; o.instanceColor.array.fill(0); }
    if (o.userData.sol) { brutes.push(o.geometry); noms.sol.push(o); plus.sol.push(o.userData.sol.map(court)); A.position.array.forEach((v, i, a) => { if (i % 3 !== 1) a[i] = 0; }); A.normal.array.fill(0); A.uv.array.fill(0); if (o.userData.sol.length > 2) A.color.array.fill(0); }
    if (peu) { noms.peu.push(o); plus.peu.push(peu); }
  });
  // les feuilles : l'arbre ou la forme qu'elles couvrent suffit à les retrouver toutes
  groupe.traverse(o => { const L = o.userData.feuilles; if (!L) return; noms.feuilles.push(o); plus.feuilles.push(L.map(q => q.arbre ? { arbre: q.arbre, de: vus.get(q.de.pieces), boule: q.boule, cols: q.cols } : { forme: forme(tellequelle(q.geo, q.geo.recette)), p: q.p, s: q.s, n: q.n, t: q.t, cols: q.cols, graine: q.seed, off: q.off, tombe: q.tombe, neige: q.neige })); o.instanceMatrix.array.fill(0); o.instanceColor.array.fill(0); o.geometry.attributes.aN.array.fill(0); });
  return brutes;
}
// ce que le relevé nomme (outils/scene-test/vivant/relever.mjs) : d'abord la poupée et ses matières, puis un décor à la fois
const LIEUX = Object.keys(THEMES);
async function releve(lieu) {
  if (lieu) {
    stage.scene.remove(doll.root); stage.perso = null; stage.id = null; stage.scene.add(stage.key, stage.key.target, stage.fixe, stage.fixe.target, stage.rim, stage.rim.target, stage.hemi); stage.load(lieu);
    // la lumière qui vient du décor se reprend une fois tous les programmes prêts : la première fois, l'herbe et les ombres y manquent
    for (let k = 0; k < 60; k++) { await new Promise(r => setTimeout(r, 1000)); globalThis.TROUS = []; globalThis.SANS_OMBRE = 0; stage.fixe.shadow.needsUpdate = stage.rim.shadow.needsUpdate = true; stage.eclairer(); if (!TROUS.length && !SANS_OMBRE) break; console.log('théâtre', lieu, k, TROUS.length, SANS_OMBRE); }
    const c = stage.cur, noms = { temps: [], plus40: [], haut: [], vent: VENT, group: stage.group, soleil: stage.key }, plus = { h: c.h, image: stage.image, an: {} }, vus = new Set();
    stage.group.traverse(o => { const a = o.userData.an; if (a) { (noms[a[0]] ||= []).push(o); (plus.an[a[0]] ||= []).push(a.slice(1)); } for (const m of [o.material].flat()) if (m?.uniforms) for (const [n, u] of Object.entries(m.uniforms)) { if (vus.has(u)) continue; vus.add(u); if (n === 't') noms[o.renderOrder === 6 ? 'plus40' : 'temps'].push(u); if (n === 'h') noms.haut.push(u); } });
    if (c.algues) noms.temps.push(c.algues); const brutes = alleger(stage.group, noms, plus); return { scenes: { lieu: stage.scene }, noms, plus, brutes };
  }
  const Sc = new THREE.Scene(), noms = { tissu: {}, tissuDroit: {}, poil: [] }, r = byKey['haut:tshirt'], geo = itemParts(r, {})[0].geo, cheveu = buildHair('ras', 'sans'), gc = rig(cheveu.hair, 'hair');
  Sc.fog = stage.scene.fog; Sc.environment = stage.scene.environment; Sc.add(stage.key, stage.key.target, stage.fixe, stage.fixe.target, stage.rim, stage.rim.target, stage.hemi); Sc.add(doll.root); stage.perso = doll.root;
  const petit = (g, n = 12) => { const q = g.clone(); q.setIndex(new THREE.BufferAttribute(new Uint32Array(Array.from(g.index.array.slice(0, n * 3))), 1)); return q; }, pose = (g, m) => { const o = doll.add(petit(g), m); o.visible = false; return o; };
  const droit = o => { const m = fabric(o); pose(geo, m); return m; };
  for (const f in FABRICS) noms.tissu[f] = droit({ f, double: true }); for (const f of ['jersey', 'satin']) noms.tissuDroit[f] = droit({ f });
  noms.poil = pelage({ f: 'fourrure', double: true }, 11); noms.poilPeu = pelage({ f: 'fourrure', double: true }, 6); /* ceux des petits appareils */ [...noms.poil, ...noms.poilPeu].forEach(m => pose(geo, m));
  noms.cheveux = hairMat('#ffffff', '#ffffff'); pose(gc, noms.cheveux); noms.racine = doll.root; noms.tour = doll.turn; noms.os = doll.bones; noms.peau = doll.mSkin; noms.visage = doll.mHead; noms.corps = [doll.mesh.skin, doll.mesh.suit, doll.mesh.head]; noms.vent = VENT;
  for (const m of [...Object.values(doll.slots).flatMap(s => s.meshes), ...doll.hair, doll.poil].filter(Boolean)) doll.turn.remove(m);
  for (const m of noms.corps) m.geometry = petit(m.geometry);
  return { scenes: { scene: Sc }, cameras: { cam }, noms, textures: { motifs: PATTERNS.map(patternTex), visage: [doll.tex] }, plus: { motifs: PATTERNS, echelles: PATTERNS.map(n => fabric({ pat: n }).userData.U.uPS.value) } };
}
if (/[?&]test/.test(location.search)) window.jeu = { dbg: { lieux: LIEUX, unique: true, releve, stop() { arret = true; }, S, choisir, finish, get doll() { return doll; }, get stage() { return stage; }, get cam() { return cam; }, get R() { return R; }, get image() { return image; }, rendu: () => render(), vue(v) { // une tenue, un décor, un cadrage : pour regarder de près
    if (v.m && v.m !== S.m) { S.cur = null; choisir(v.m); } screen = 'test'; if (v.decor) { stage.load(v.decor); doll.root.position.y = stage.height; } if (!S.cur || v.vitrine) vitrine(v.decor || stage.id); if (v.look) doll.setLook({ ...doll.look, ...v.look });
    if (v.tenue) doll.setOutfit(Object.fromEntries(Object.entries(v.tenue).map(([c, x]) => { const i = typeof x === 'string' ? { id: x } : x; return [c, { ...defW(byKey[c + ':' + i.id]), ...i }]; }))); doll.pose = v.pose || 'douce'; doll.setMood(v.mood || 'calme'); doll.turn.rotation.y = v.ry || 0; rotV = 0; spinTo = null;
    [view.y, view.d] = view.ty !== undefined && v.cadre ? v.cadre : FOCUS[v.vue || 'tout']; view.ty = view.y; view.td = view.d; view.tilt = view.ttilt = v.tilt ?? .06; view.off = view.toff = view.offy = view.toffy = 0; view.fit = v.fit || 1; view.near = 1; for (let i = 0; i < 60; i++) doll.update(.05); }, vit: id => { stage.load(id); doll.root.position.y = stage.height; vitrine(id); },
  vignettes(m = 'h') {
    if (S.m !== m) choisir(m); setTheme('balroyal'); tdone.clear(); tq.length = 0; const L = [...new Set(['haut', 'bas', 'ensemble', 'chaussures', 'collants', 'collier', 'boucles', 'tete', 'lunettes', 'dos', 'mains'].flatMap(c => ofCat(c).map(i => i.key))), ...coiffures(m).map(k => 'hair:' + k), ...Object.keys(FRINGES).map(k => 'fringe:' + k), ...(m === 'h' ? Object.keys(BARBES).map(k => 'barbe:' + k) : [])], A = el('canvas'); A.width = AN * TS; A.height = Math.ceil(L.length / AN) * TS;
    L.forEach((key, i) => { const c = el('canvas'); c.width = c.height = TS; document.body.append(c); tq.push({ key, c }); thumbs(); c.remove(); A.getContext('2d').drawImage(tdone.get(m + key), i % AN * TS, (i / AN | 0) * TS); }); return { L, png: A.toDataURL('image/png') };
  } } };
boot();
