// « Padel » : un contre un, vitres, rebonds, point en or, premier à 2 jeux.
import * as THREE from 'three';
import { audio, midi, Sequencer, lire, ecrire } from './son.js';
import { Skater, portrait } from './perso.js';
import { E, bouton } from './cadre.js';

/* ── Réglages faciles à retoucher ── */
const GAMES = 2;                          // jeux à gagner pour remporter le match
// vit : course (m/s), faute : chances de rater, vise : précision vers les coins, tir : vitesse de balle, smash : envie de smasher,
// reac : temps de réaction (s), volee : joue avant le rebond, effet : balles qui tournent, place : position d'attente
const NIVEAUX = [
  { id: 'facile', nom: 'Facile', vit: 3.5, faute: .2, vise: .25, tir: .78, smash: .2, reac: .36, volee: false, effet: 0, place: -6.6 },
  { id: 'moyen', nom: 'Moyen', vit: 4.15, faute: .14, vise: .55, tir: .9, smash: .5, reac: .25, volee: false, effet: 0, place: -6.35 },
  { id: 'difficile', nom: 'Difficile', vit: 4.7, faute: .12, vise: .7, tir: .96, smash: .85, reac: .14, volee: true, effet: .35, place: -5.9 },
];
const NOMS = ['Femme', 'Homme'];
const MOI = [
  { femme: true, skin: 0xe2ac84, hair: 0x5a3420, coupe: 'queue', bandeau: 0xffffff, shirt: 0x5b2bd0, bande: 0xe4ff3a, pants: 0x20242f, shoe: 0xf4efe4, eye: 0x2f6fae },
  { skin: 0xd9a077, hair: 0x2b1d16, coupe: 'court', bandeau: 0xffffff, shirt: 0x5b2bd0, bande: 0xe4ff3a, pants: 0x20242f, shoe: 0xf4efe4, eye: 0x3d2a1c },
];
const RIVAL = [
  { femme: true, skin: 0xb97a4e, hair: 0x1d1412, coupe: 'queue', casquette: 0xffffff, shirt: 0xff6b35, bande: 0xffffff, pants: 0x12204a, shoe: 0xf4efe4, eye: 0x3d2a1c },
  { skin: 0xecb994, hair: 0x8a5a30, coupe: 'boucles', shirt: 0xff6b35, bande: 0xffffff, pants: 0x12204a, shoe: 0xf4efe4, eye: 0x4f8a5b },
];
const X = 5, Z = 10, G = 9.8, NET = .92, R = .075, WALL = 4, SIDE = 3; // terrain (demi-largeur, demi-longueur), hauteurs
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), damp = (dt, k) => 1 - Math.exp(-dt * k), pick = a => a[Math.random() * a.length | 0];
const PTS = ['0', '15', '30', '40'], cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/* ───────── Vol de la balle : le même calcul sert au jeu, au repère au sol et à l'adversaire ───────── */
function step(b, dt) { // renvoie l'évènement : 'sol', 'mur', 'filet', 'sortie'
  const { p, v } = b, z0 = p.z; v.y -= G * dt; v.x += (b.fx || 0) * dt; p.addScaledVector(v, dt); let ev = null;
  if (z0 * p.z <= 0 && z0 !== p.z && p.y < NET + R && Math.abs(p.x) < X) { p.z = Math.sign(z0 || -v.z) * .06; v.z *= -.12; v.x *= .3; v.y = Math.min(0, v.y); b.fx = 0; ev = 'filet'; }
  if (p.y < R && v.y < 0) { p.y = R; v.y *= -.74; v.x *= .86; v.z *= .86; b.fx = 0; ev = 'sol'; }
  if (Math.abs(p.x) > X - R) { if (p.y > (Math.abs(p.z) > 6 ? WALL : SIDE)) return 'sortie'; p.x = Math.sign(p.x) * (X - R); v.x *= -.78; b.fx = 0; ev = ev || 'mur'; }
  if (Math.abs(p.z) > Z - R) { if (p.y > WALL) return 'sortie'; p.z = Math.sign(p.z) * (Z - R); v.z *= -.76; ev = ev || 'mur'; } return ev;
}
// vitesse pour aller de p à (x, z) au premier rebond en T secondes ; T augmente si le filet gêne
function launch(p, x, z, T, clear = .32) { const v = V3(); for (let i = 0; i < 40; i++) { v.set((x - p.x) / T, (R - p.y + .5 * G * T * T) / T, (z - p.z) / T); const t = -p.z / v.z; if (t < 0 || p.y + v.y * t - .5 * G * t * t > NET + clear) break; T += .05; } return v; }

function buildCourt(root) {
  const Rn = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); Rn.setPixelRatio(Math.min(devicePixelRatio, 2)); Rn.shadowMap.enabled = true; Rn.shadowMap.type = THREE.PCFSoftShadowMap; Rn.toneMapping = THREE.ACESFilmicToneMapping; Rn.toneMappingExposure = 1.12; root.prepend(Rn.domElement);
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(48, 1, .1, 400); S.background = cv(16, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#2f7fd6'); q.addColorStop(.55, '#8fcaf2'); q.addColorStop(1, '#e8f5fb'); g.fillStyle = q; g.fillRect(0, 0, w, h); }); S.fog = new THREE.Fog(0xcfe3ee, 50, 190);
  const sun = new THREE.DirectionalLight(0xfff0d0, 3.6); sun.position.set(-13, 21, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 60 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; S.add(sun, new THREE.HemisphereLight(0xcfe6ff, 0x9db88a, 1.7));
  const mk = (ge, m, x = 0, y = 0, z = 0, sh = true) => { const o = new THREE.Mesh(ge, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; S.add(o); return o; }, std = (color, roughness = .8, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
  const turf = cv(1024, 2048, (g, W, H) => { g.fillStyle = '#1f6fc4'; g.fillRect(0, 0, W, H); for (let i = 0; i < 26000; i++) { g.fillStyle = Math.random() < .5 ? '#ffffff10' : '#0a2a6018'; g.fillRect(rnd(0, W), rnd(0, H), 2, rnd(3, 9)); } for (let i = 0; i < 60; i++) { const x = rnd(0, W), y = rnd(0, H), r = rnd(50, 170), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, '#ffffff14'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } g.fillStyle = '#fff'; const k = H / 20; for (const z of [-7, 7]) g.fillRect(0, (10 + z) * k - 4, W, 9); g.fillRect(W / 2 - 4, 2.8 * k, 9, 14.4 * k); });
  const fl = mk(new THREE.PlaneGeometry(X * 2, Z * 2), new THREE.MeshStandardMaterial({ map: turf, roughness: .95 }), 0, 0, 0, false); fl.rotation.x = -Math.PI / 2; const gr = mk(new THREE.PlaneGeometry(300, 300), std(0x86bd74, .95), 0, -.05, 0, false); gr.rotation.x = -Math.PI / 2; const bd = mk(new THREE.PlaneGeometry(X * 2 + 3, Z * 2 + 3), std(0x2a3550, .9), 0, -.02, 0, false); bd.rotation.x = -Math.PI / 2;
  // filet, vitres, grillage
  const net = (f => { const t = cv(64, 64, f); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }), nt = net(g => { g.strokeStyle = '#10131f'; g.lineWidth = 7; g.strokeRect(0, 0, 64, 64); }); nt.repeat.set(90, 8); mk(new THREE.PlaneGeometry(X * 2, NET), new THREE.MeshStandardMaterial({ map: nt, alphaTest: .4, side: THREE.DoubleSide }), 0, NET / 2, 0); mk(new THREE.BoxGeometry(X * 2, .07, .035), std(0xffffff), 0, NET - .02, 0); for (const s of [-1, 1]) mk(new THREE.CylinderGeometry(.05, .05, 1.05, 12), std(0x20242f, .4), s * X, .52, 0);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xcfeeff, transparent: true, opacity: .15, roughness: .04, metalness: 0, side: THREE.DoubleSide, depthWrite: false }), post = std(0x1b2230, .4, { metalness: .5 }), gl = (w, h, x, y, z, ry) => { const m = mk(new THREE.PlaneGeometry(w, h), glass, x, y, z, false); m.receiveShadow = false; m.rotation.y = ry; return m; };
  const mt = net(g => { g.strokeStyle = '#2b3446'; g.lineWidth = 6; g.strokeRect(0, 0, 64, 64); }), mesh = (w, h, x, y, z, ry) => { const t = mt.clone(); t.repeat.set(w * 9, h * 9); const m = mk(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, alphaTest: .35, side: THREE.DoubleSide }), x, y, z, false); m.rotation.y = ry; m.receiveShadow = false; return m; }, near = [];
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { const a = gl(1.96, 3, -4 + i * 2, 1.5, s * Z, 0); if (s > 0) near.push(a); } const a = mesh(X * 2, 1, 0, 3.5, s * Z, 0); if (s > 0) a.visible = false; for (let i = 0; i <= 5; i++) { const o = mk(new THREE.BoxGeometry(.05, s > 0 ? 3 : 4, .05), post, -5 + i * 2, s > 0 ? 1.5 : 2, s * Z); if (s > 0 && i > 0 && i < 5) o.visible = false; } for (const u of [-1, 1]) { gl(4, 3, u * X, 1.5, s * 8, Math.PI / 2); mesh(4, 1, u * X, 3.5, s * 8, Math.PI / 2); mesh(5.2, 3, u * X, 1.5, s * 3.4, Math.PI / 2); for (const z of [1, 3.5, 6, 8]) mk(new THREE.BoxGeometry(.06, z > 5 ? 4 : 3, .06), post, u * X, z > 5 ? 2 : 1.5, s * z); } }
  // décor : un parc, des arbres et des collines
  const hill = (x, z, r, h, c) => { const m = mk(new THREE.SphereGeometry(r, 32, 16), std(c, 1), x, -2, z, false); m.scale.y = h / r; }; hill(-60, -120, 60, 20, 0x8fc08a); hill(20, -140, 80, 26, 0x7db38c); hill(90, -110, 50, 17, 0x9cc88f);
  const tr = std(0x7a5a44, 1), verts = [0x4f9a4c, 0x5fa953, 0x3f8a4d].map(c => std(c, .9)), arbres = [], pot = std(0xe9edf2, .8), touffe = new THREE.IcosahedronGeometry(1, 2);
  for (const [x, z, h] of [[-9.5, -13, 4.2], [9.8, -14, 4.8], [-11, 0, 4.4], [11.2, -4, 4], [-16, -19, 5.4], [16.5, -20, 5], [3, -21, 4.6], [-6, -24, 5.2], [24, -30, 6], [-25, -29, 6], [10, -30, 5.6], [-14, -36, 6]]) { mk(new THREE.CylinderGeometry(.14, .22, h, 9), tr, x, h / 2, z); const g = new THREE.Group(), v = verts[Math.abs(Math.round(x * 3)) % 3]; g.position.set(x, h, z); for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(touffe, v), a = i * 1.05; m.position.set(i ? Math.cos(a) * 1.05 : 0, i ? rnd(-.2, .7) : 1.1, i ? Math.sin(a) * 1.05 : 0); m.scale.setScalar(rnd(1, 1.35)); m.castShadow = true; g.add(m); } S.add(g); arbres.push(g); }
  for (const [x, z] of [[-7, -7], [-7, -2.5], [7, -8], [7.1, -4], [-7.2, 4], [7.2, 3.5]]) { mk(new THREE.BoxGeometry(.9, .55, .9), pot, x, .28, z); for (let i = 0; i < 5; i++) { const m = mk(touffe, verts[i % 3], x + rnd(-.22, .22), .85 + rnd(-.1, .25), z + rnd(-.22, .22)); m.scale.setScalar(rnd(.32, .46)); } }
  const bn = mk(new THREE.PlaneGeometry(9, .9), new THREE.MeshStandardMaterial({ map: cv(1800, 180, (g, w, h) => { g.fillStyle = '#5b2bd0'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = "italic 800 108px 'Barlow Condensed',Impact"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LA RÉCRÉ  ·  PADEL OPEN', w / 2, h / 2 + 6); }) }), 0, .5, -10.9, false); bn.receiveShadow = false;
  const size = () => { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; Rn.setSize(w, h); cam.aspect = w / h; cam.fov = clamp(48 * Math.max(1, 1.45 / cam.aspect), 48, 74); cam.updateProjectionMatrix(); }; size(); addEventListener('resize', size);
  return { R: Rn, S, cam, arbres, destroy() { removeEventListener('resize', size); S.traverse(o => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) { m.map?.dispose?.(); m.dispose?.(); } }); S.background?.dispose?.(); Rn.dispose(); Rn.forceContextLoss(); Rn.domElement.remove(); } };
}
function racket(c) { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: c, roughness: .35 }), k = new THREE.MeshStandardMaterial({ color: 0x15151f, roughness: .7 }); const h = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .036, 26), m); h.rotation.z = Math.PI / 2; h.scale.set(1.12, 1, 1); h.position.y = .3; const f = new THREE.Mesh(new THREE.TorusGeometry(.13, .02, 8, 28), k); f.rotation.y = Math.PI / 2; f.scale.y = 1.12; f.position.y = .3; const n = new THREE.Mesh(new THREE.CylinderGeometry(.018, .02, .2, 10), k); n.position.y = .07; g.add(h, f, n); for (let i = 0; i < 13; i++) { const o = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .04, 6), k); o.rotation.z = Math.PI / 2; const a = i * 2.4, r = .026 * Math.sqrt(i); o.position.set(0, .3 + Math.sin(a) * r, Math.cos(a) * r); g.add(o); } g.traverse(o => o.castShadow = true); return g; }

export function start(root, { best = 0, garder, tactile, done }) {
  const ui = E('jeu padel', `<div class="pd-board"><div class="me"><span>Toi</span><i></i><b>0</b></div><div class="foe"><span>Rival</span><i></i><b>0</b></div></div><div class="pd-call"></div><div class="pd-tip"></div><div class="pd-panel"></div><div class="pd-load">On gonfle les balles…</div>`); root.append(ui);
  const $ = s => ui.querySelector(s), panel = $('.pd-panel'), callEl = $('.pd-call'), tipEl = $('.pd-tip'), keys = new Set();
  let sc, st = 'load', raf = 0, last = 0, dead = false, over = false, T = 0, foe = 0, qui = [0, 1], ligne = 2, F, me, him, ball, shadow, mark, trail, M = {}, B = null, crowd = [], seq, record = best, avg = .016, slowN = 0, tip = '', figs = [], photos = [];
  { const c = (lire('padel:choix') || '').split(',').map(Number); if (c.length === 3 && c.every(n => n >= 0 && n <= 2)) { qui = [c[0] ? 1 : 0, c[1] ? 1 : 0]; foe = c[2]; } }
  const setSt = s => { st = s; ui.dataset.st = s; }, call = (t, c = '') => { callEl.replaceChildren(E('c ' + c, t)); }, setTip = t => { if (t !== tip) { tip = t; tipEl.innerHTML = t; } };

  Promise.race([document.fonts.load("italic 800 108px 'Barlow Condensed'"), new Promise(r => setTimeout(r, 1500))]).catch(() => { }).then(() => { if (dead) return; try { sc = buildCourt(root); build(); } catch (e) { console.error(e); $('.pd-load').textContent = "Impossible d'afficher la 3D sur cet appareil."; setTimeout(() => !dead && done({ error: true }), 2500); return; } $('.pd-load').remove(); choose(); last = performance.now(); raf = requestAnimationFrame(loop); });
  function player(fig, c, side) { const s = new Skater(fig), g = new THREE.Group(); g.add(s.g); s.g.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; sc.S.add(g); s.m.haB.add(racket(c)); return { s, g, side, p: V3(0, 0, side * 7), v: V3(), run: 0, sw: 0, hit: 0, kind: '', want: 0, tx: 0, tz: 0, face: 0 }; }
  function build() {
    figs = [MOI.map(f => player(f, 0xff5fa2, 1)), RIVAL.map(f => player(f, 0x2fe0c0, -1))]; choisir();
    photos = [MOI, RIVAL].map((l, i) => l.map(f => portrait(sc.R, f, 220, 260, { cadre: [0, 1.36, 0, 1.35], pose: { aB: V3(-.3, 1.02, -.2) }, extra: s => s.m.haB.add(racket(i ? 0x2fe0c0 : 0xff5fa2)) })));
    ball = new THREE.Mesh(new THREE.SphereGeometry(R * 1.75, 20, 14), new THREE.MeshStandardMaterial({ color: 0xe4ff3a, roughness: .7, emissive: 0x9fbf00, emissiveIntensity: .55 })); ball.castShadow = true; sc.S.add(ball); shadow = new THREE.Mesh(new THREE.CircleGeometry(.16, 20), new THREE.MeshBasicMaterial({ color: 0x06183a, transparent: true, opacity: .5, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; sc.S.add(shadow);
    mark = new THREE.Mesh(new THREE.RingGeometry(.4, .5, 40), new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: .9, depthWrite: false })); mark.rotation.x = -Math.PI / 2; mark.position.y = .02; mark.visible = false; sc.S.add(mark);
    trail = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(R * (1.5 - i * .085), 8, 6), new THREE.MeshBasicMaterial({ color: 0xf2ff8a, transparent: true, opacity: .34 - i * .023, depthWrite: false })); sc.S.add(m); return m; });
    [[-6.3, -6, 0xc94f3d, 0x2a1b16], [-6.4, 1.6, 0x4f8a5b, 0xb5793a], [6.35, -5.6, 0xe0a13a, 0x1a1416], [6.4, 0, 0x3a3f8a, 0x7a4a2a]].forEach(([x, z, c, h], i) => { const s = new Skater({ femme: i % 2 === 1, coupe: ['court', 'queue', 'boucles', 'longs'][i], shorts: i % 2 === 0, shirt: c, hair: h, skin: [0xe2ac84, 0x8a5a3c, 0xf0c19c, 0xc98a5e][i], pants: 0x2c3448 }); s.g.position.set(x, 0, z); s.g.rotation.y = x < 0 ? Math.PI : 0; sc.S.add(s.g); crowd.push(s); });
  }

  /* ───────── Écrans ───────── */
  // choix : trois lignes (toi, rival, niveau), au clavier, à la souris ou au doigt
  function choisir() { [me, him] = figs.map((l, i) => l[qui[i]]); figs.forEach((l, i) => l.forEach((o, k) => { o.g.visible = k === qui[i]; })); F = NIVEAUX[foe]; }
  function choose() {
    setSt('choix'); setTip(''); callEl.replaceChildren(); mark.visible = false; B = null; ball.visible = shadow.visible = false; for (const t of trail) t.visible = false;
    const D = tactile ? [['Joystick', 'courir et viser'], ['<kbd>Frapper</kbd>', 'smash si la balle est haute'], ['<kbd>Lob</kbd>', 'par-dessus']] : [['<kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd>', 'courir et viser'], ['<kbd>Espace</kbd>', 'frapper, ou smasher'], ['<kbd>F</kbd>', 'lob']];
    const c = E('carte pd-card', `<h2>Padel</h2><p>Premier à <b>${GAMES} jeux</b>.${record ? ` Record : ${record.toLocaleString('fr-FR')} points.` : ''}</p>
      <div class="choix">${['Toi', 'Ton rival'].map(t => `<fieldset><legend>${t}</legend><div class="qui">${NOMS.map(n => `<button type="button"><span>${n}</span></button>`).join('')}</div></fieldset>`).join('')}<fieldset><legend>Niveau</legend><div class="niv">${NIVEAUX.map((n, i) => `<button type="button"><i>${'<u></u>'.repeat(i + 1)}</i><span>${n.nom}</span></button>`).join('')}</div></fieldset></div>
      <dl>${D.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p class="go">${bouton('Space', 'Jouer', 'Espace', 1)}${bouton('Escape', 'Quitter', 'Échap')}</p>`);
    c.querySelectorAll('fieldset').forEach((f, l) => f.querySelectorAll('button').forEach((b, i) => { if (l < 2) b.prepend(photos[l][i]); b.onclick = () => { b.blur(); audio.unlock(); audio.select(); ligne = l; regler(i); }; }));
    panel.replaceChildren(c); regler(val()); me.p.set(1.6, 0, 6.5); him.p.set(-1, 0, -6);
  }
  const val = () => ligne < 2 ? qui[ligne] : foe;
  function regler(i) {
    if (ligne < 2) qui[ligne] = i; else foe = i; ecrire('padel:choix', [...qui, foe].join()); const p = [me.p.clone(), him.p.clone()]; choisir(); me.p.copy(p[0]); him.p.copy(p[1]);
    panel.querySelectorAll('fieldset').forEach((f, l) => { f.classList.toggle('actif', l === ligne && !tactile); f.querySelectorAll('button').forEach((b, k) => { const on = k === (l < 2 ? qui[l] : foe); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); });
  }
  function begin() { audio.unlock(); keys.clear(); M = { g: [0, 0], p: [0, 0], srv: 0, n: 0, lost: 0, rally: 0, longest: 0 }; panel.replaceChildren(); board(); setSt('play'); seq?.stop(); seq = music(); seq.start(); serve(); }
  function board() { ['.me', '.foe'].forEach((c, i) => { const e = $(c); e.querySelector('i').textContent = M.g[i]; e.querySelector('b').textContent = PTS[M.p[i]]; e.classList.toggle('srv', M.srv === i); }); }
  function serve() { const s = M.srv, o = s ? him : me, r = s ? me : him, right = M.n % 2 === 0 ? 1 : -1; M.rally = 0; M.wait = s ? 1.1 : 0; M.phase = 'service'; o.p.set(o.side * right * 1.6, 0, o.side * 8.2); r.p.set(-o.side * right * 1.7, 0, r.side * 7.6); r.v.set(0, 0, 0); o.v.set(0, 0, 0); him.go = null; B = { p: V3(), v: V3(), hold: o, last: s, n: 0, trail: [] }; me.buf = 0; if (M.p[0] === 3 && M.p[1] === 3) call('Point en or !', 'gold'); else callEl.replaceChildren(); setTip(s ? '' : tactile ? '<kbd>Frapper</kbd> pour servir' : '<kbd>Espace</kbd> pour servir'); board(); }
  function point(w, why) {
    if (M.phase === 'fini') return; M.phase = 'fini'; M.wait = 1.9; mark.visible = false; setTip(''); const mine = w === 0; M.longest = Math.max(M.longest, M.rally); if (!mine) M.lost++; M.p[w]++; let game = false; if (M.p[w] > 3) { M.g[w]++; M.p = [0, 0]; M.srv = 1 - M.srv; M.n = 0; game = true; } else M.n++; const end = M.g[w] >= GAMES; M.over = end;
    call(game ? (mine ? 'Jeu pour toi !' : 'Jeu pour ton rival') : why, mine ? 'good' : 'bad'); board(); for (const c of crowd) c.cheer = mine ? 1.8 : .7; me.joy = mine ? 1.7 : -1.7; him.joy = mine ? -1.7 : 1.7;
    audio.noise({ dur: mine ? 1.5 : .8, vol: mine ? .22 : .1, type: 'bandpass', f: 1300, q: .5, attack: .15 }); if (mine) { audio.tone({ f: 660, dur: .1, vol: .1, type: 'triangle' }); audio.tone({ f: 990, dur: .18, vol: .1, at: .1, type: 'triangle' }); } else audio.tone({ f: 220, to: 160, dur: .3, vol: .1, type: 'triangle' });
  }
  function finish() {
    const won = M.g[0] > M.g[1]; setSt('end'); seq?.stop(); const s = won ? Math.max(100, (foe + 1) * 1000 - M.lost * 50 + M.longest * 10) : M.g[0] * 200 + M.longest * 10, rec = s > record; record = Math.max(record, s); garder(record); callEl.replaceChildren(); won ? audio.badge() : audio.no();
    panel.replaceChildren(E('carte pd-card end', `<h2>${won ? 'Victoire !' : 'Perdu'}</h2><div class="res"><span>Toi</span><b>${M.g[0]} – ${M.g[1]}</b><span>Rival</span></div><p>Niveau ${F.nom.toLowerCase()}. Plus long échange : ${M.longest} coups.</p><p>Score : <b>${s.toLocaleString('fr-FR')}</b> points.${rec ? ' Record !' : ''}</p><p class="go">${bouton('Space', 'Revanche', 'Espace', 1)}${bouton('KeyC', 'Changer les réglages', 'C')}${bouton('Escape', 'Quitter', 'Échap')}</p>`));
  }

  /* ───────── Coups ───────── */
  const reach = 1.55, hand = (o, k = .55) => V3(o.p.x + o.side * k * .6, .95, o.p.z - o.side * .35);
  function shoot(o, kind, tx, tz, spd = 1, err = 0) {
    const b = B, p = b.p; if (b.hold) { p.copy(hand(o)); b.hold = null; } o.kind = kind; o.hit = 1; o.hitSide = p.x > o.p.x ? 1 : -1; tx = clamp(tx, -4.5, 4.5); tz = clamp(tz, 1.6, 9.2) * -o.side; let v; const d = Math.hypot(tx - p.x, tz - p.z);
    if (kind === 'lob') v = launch(p, tx, tz, 1.95, 2.2); else if (kind === 'smash') v = launch(p, tx, tz, clamp(d / (23 * spd), .3, .7), .1); else if (kind === 'service') v = launch(p, tx, tz, .95, .3); else v = launch(p, tx, tz, clamp(d / (14.2 * spd), .5, 1.25), .28);
    if (err) { if (err === 'filet') v.y = Math.min(v.y * .35, .8); else { v.multiplyScalar(1.33); v.y += 1.6; } } b.v.copy(v); b.fx = 0; b.last = o === me ? 0 : 1; b.n = 0; b.srv = kind === 'service'; b.smash = kind === 'smash'; M.rally++; M.phase = 'jeu'; him.go = null; him.d = false;
    const loud = kind === 'smash' ? 1 : .6; audio.noise({ dur: .05, vol: .55 * loud, type: 'bandpass', f: kind === 'smash' ? 1500 : 950, q: 1.4 }); audio.tone({ f: kind === 'smash' ? 330 : 240, to: 130, type: 'sine', dur: .09, vol: .55 * loud }); if (kind === 'smash') { M.shake = .28; call('Smash !', o === me ? 'good' : 'bad'); setTimeout(() => M.phase === 'jeu' && callEl.replaceChildren(), 500); }
    setTip(''); if (o === him) aimMark(); else mark.visible = false;
  }
  function meHit(kind) {
    if (B.hold === me) { const dx = (keys.has('R') ? 1 : 0) - (keys.has('L') ? 1 : 0), s = -Math.sign(me.p.x || 1); return shoot(me, 'service', s * (2.5 + dx * s * 1.7), 5.4); }
    if (B.last === 0 || (B.srv && B.n === 0)) return false; const h = V3(me.p.x, B.p.y, me.p.z), d = Math.hypot(B.p.x - h.x, B.p.z - h.z); if (d > reach || B.p.y > 2.75) return false;
    const dx = (keys.has('R') ? 1 : 0) - (keys.has('L') ? 1 : 0), up = keys.has('U'), dn = keys.has('D'), q = 1 - d / reach * .35; let k = kind, tx = dx ? dx * 3.9 : clamp(-him.p.x * .45, -2, 2), tz = up ? 8.6 : dn ? 3 : 7.2; if (k !== 'lob' && B.p.y > 1.65 && me.p.z < 7.5) { k = 'smash'; tz = dn ? 4 : 6.6; } if (k === 'lob') tz = 8.7; const j = (1 - q) * 1.6; shoot(me, k || 'drive', tx + rnd(-j, j), tz + rnd(-j, j) * .5, k === 'smash' ? 1 : .9 + q * .16); return true;
  }
  // point idéal pour frapper : on simule la balle, on garde les instants où elle est jouable
  function plays(side, volley) { const b = { p: B.p.clone(), v: B.v.clone(), fx: B.fx }, out = []; let n = B.n; for (let t = 0; t < 3.6; t += 1 / 60) { const e = step(b, 1 / 60), s = Math.sign(b.p.z); if (e === 'sortie') break; if (e === 'sol' && s === side && ++n > 1) break; if (s === side && b.p.y > .3 && b.p.y < 2.5 && (n === 1 || (volley && n === 0 && Math.abs(b.p.z) < 5))) out.push({ t, x: b.p.x, y: b.p.y, z: b.p.z, n }); } return out; }
  function aimMark() { const L = plays(1, false); if (!L.length) { mark.visible = false; return; } const c = L.map(q => ({ q, s: Math.abs(q.y - .95) * 1.2 + Math.max(0, Math.hypot(q.x - me.p.x, q.z - me.p.z) - reach * .6 - q.t * 5.6) * 3 + q.t * .25 })).sort((a, b) => a.s - b.s)[0].q; mark.position.set(c.x, .02, c.z); mark.visible = true; mark.u = c.t; mark.t0 = c.t; }

  function ai(dt) {
    const o = him, b = B; if (b.hold === o) { if ((M.wait -= dt) <= 0) shoot(o, 'service', -Math.sign(o.p.x || 1) * rnd(1.4, 3.8), rnd(4.6, 6), F.tir); return; }
    if (b.last === 0 && M.phase === 'jeu') {
      if (!o.go) { o.rt = (o.rt ?? F.reac) - dt; if (o.rt > 0) return move(o, 0, 0, dt, 0); o.rt = undefined; const L = plays(-1, F.volee && !b.srv); if (!L.length) { o.go = { x: o.p.x, z: o.p.z, t: 9 }; } else o.go = L.map(q => ({ ...q, s: Math.max(0, Math.hypot(q.x - o.p.x, q.z - o.p.z) - .7 - q.t * F.vit * .92) * 8 + Math.abs(q.y - (q.y > 1.7 && Math.abs(q.z) < 6 && Math.random() < F.smash ? 2.1 : 1)) + q.t * .12 })).sort((a, c) => a.s - c.s)[0]; o.go.t0 = 0; }
      const g = o.go; g.t0 += dt; const dx = g.x - o.p.x - (g.x > o.p.x ? .45 : -.45), dz = g.z - .35 - o.p.z, d = Math.hypot(dx, dz); move(o, d > .08 ? dx / d : 0, d > .08 ? dz / d : 0, dt, Math.min(F.vit, d * 7));
      if (g.t0 >= g.t && (!b.srv || b.n > 0)) { const dd = Math.hypot(b.p.x - o.p.x, b.p.z - o.p.z); if (dd < 1.5 && b.p.y < 2.75) aiHit(dd); else if (g.t0 > g.t + .1) o.go = { ...g, t: 9 }; }
    } else { const hx = clamp(b.p.x * .3, -1.6, 1.6), hz = F.place, dx = hx - o.p.x, dz = hz - o.p.z, d = Math.hypot(dx, dz); move(o, d > .1 ? dx / d : 0, d > .1 ? dz / d : 0, dt, Math.min(F.vit * .75, d * 4)); o.go = null; }
  }
  function aiHit(d) {
    const o = him, hard = clamp(d / 1.5, 0, 1) * .6 + clamp(B.v.length() / 16, 0, 1) * .6 + (B.smash ? .7 : 0), miss = Math.random() < F.faute * (.45 + hard), away = me.p.x > 0 ? -1 : 1; let k = 'drive', tx = Math.random() < F.vise ? away * rnd(2.3, 4) : rnd(-2.4, 2.4), tz = rnd(5.6, 8.6); if (B.p.y > 1.65 && Math.abs(o.p.z) < 7 && Math.random() < F.smash) { k = 'smash'; tz = rnd(5, 7); } else if (Math.random() < (me.p.z < 4 ? .5 : .12)) { k = 'lob'; tz = 8.6; }
    shoot(o, k, tx, tz, F.tir * rnd(.92, 1.05), miss ? (Math.random() < .55 ? 'filet' : 'long') : 0); if (k === 'drive' && !miss && Math.random() < F.effet) { const a = away * 5.5, t = Math.abs((B.v.z ? (Math.sign(-o.side) * tz - B.p.z) / B.v.z : .8)); B.fx = a; B.v.x -= a * t * .5; aimMark(); }
  }
  function move(o, dx, dz, dt, sp) { const k = damp(dt, 11); o.v.x += (dx * sp - o.v.x) * k; o.v.z += (dz * sp - o.v.z) * k; o.p.addScaledVector(o.v, dt); o.p.x = clamp(o.p.x, -4.65, 4.65); o.p.z = o.side > 0 ? clamp(o.p.z, .75, 9.6) : clamp(o.p.z, -9.6, -.75); }

  function update(dt) {
    const b = B, dx = (keys.has('R') ? 1 : 0) - (keys.has('L') ? 1 : 0), dz = (keys.has('D') ? 1 : 0) - (keys.has('U') ? 1 : 0), l = Math.hypot(dx, dz) || 1;
    if (b.hold !== me) { let ax = dx / l, az = dz / l, sp = dx || dz ? 6 : 0; if (M.phase === 'jeu' && b.last === 1 && mark.visible) { const mx = mark.position.x - me.p.x, mz = mark.position.z + .3 - me.p.z, md = Math.hypot(mx, mz), ox = mx > 0 ? -.4 : .4; if (md < 1.7) { if (!sp && md > .5) { ax = (mx + ox) / md; az = mz / md; sp = 2.6; } } } move(me, ax, az, dt, sp); } else me.v.set(0, 0, 0);
    if (me.buf > 0) { me.buf -= dt; const pc = B.p, dd = Math.hypot(pc.x - me.p.x, pc.z - me.p.z); if (M.phase === 'jeu' && b.last === 1 && dd < reach && (dd < .95 || dd > (me.pd ?? 9) || me.buf < .1)) { if (meHit(me.bk)) me.buf = 0; } me.pd = dd; } else me.pd = 9;
    if (M.phase !== 'fini') ai(dt); else { move(him, 0, 0, dt, 0); if ((M.wait -= dt) <= 0) { if (M.over) return finish(); return serve(); } }
    if (b.hold) { const o = b.hold; b.p.copy(hand(o)); b.p.y = .55 + Math.abs(Math.sin(T * 5)) * .5; }
    else if (!b.gone) for (let i = 0; i < 2; i++) { const e = step(b, dt / 2), s = b.p.z > 0 ? 0 : 1, live = M.phase === 'jeu', other = 1 - b.last; if (e === 'sol') { audio.tone({ f: 190, to: 110, type: 'sine', dur: .06, vol: .24 }); if (live) { if (s === b.last) point(other, b.net ? 'Filet !' : 'Faute !'); else if (++b.n === 2) point(b.last, b.smash ? 'Smash gagnant !' : 'Deux rebonds !'); } } if (e === 'mur') { audio.tone({ f: 520, to: 380, type: 'triangle', dur: .1, vol: .2, verb: true }); if (live) { if (s === b.last) { point(other, 'Faute !'); } else if (b.n === 0) point(other, 'Dehors !'); } } if (e === 'filet') { b.net = true; audio.noise({ dur: .12, vol: .22, type: 'lowpass', f: 700 }); } if (e === 'sortie') { b.gone = true; if (live) b.n ? point(b.last, 'Par-dessus la vitre !') : point(other, 'Dehors !'); break; } }
    if (b.gone) { b.v.y -= G * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < R) { b.p.y = R; b.v.multiplyScalar(.5); b.v.y = Math.abs(b.v.y); } }
    if (mark.visible) { mark.u -= dt; const k = clamp(mark.u / 1.1, 0, 1); mark.scale.setScalar(1 + k * 1.6); mark.material.color.setHex(mark.u < .22 ? 0x7dff8a : 0xffe14a); if (mark.u < -.35 || M.phase !== 'jeu') mark.visible = false; if (M.rally < 5 && M.g[0] + M.g[1] === 0) setTip(mark.visible ? `Va dans le cercle, puis <kbd>${tactile ? 'Frapper' : 'Espace'}</kbd> quand il se referme` : ''); }
  }
  /* ───────── Animation ───────── */
  function dress(o, dt) {
    o.hit = Math.max(0, o.hit - dt * 2.6); o.joy = (o.joy || 0) - Math.sign(o.joy || 0) * Math.min(Math.abs(o.joy || 0), dt); const sp = Math.hypot(o.v.x, o.v.z), sd = o.side; o.run += sp * dt * 2.5; const s = o.s, amp = clamp(sp / 4.5, 0, 1), a = o.run, lx = -o.v.z * sd, lz = o.v.x * sd; // repère local : -X vers le filet
    const near = B && !B.hold && B.last !== (o === me ? 0 : 1) && Math.hypot(B.p.x - o.p.x, B.p.z - o.p.z) < 4.6; o.sw += ((near ? 1 : 0) - o.sw) * damp(dt, 9); const bs = B && !o.hit ? Math.sign(B.p.x - o.p.x) * sd : (o.hitSide || 1) * sd, dirS = o.bs = o.hit ? o.bs || bs : bs;
    const un = sp > .2 ? sp : 1, fx = -(-lx) / un * -1, fz = lz / un, foot = (ph, z) => { const c = Math.cos(a + ph), u = Math.max(0, Math.sin(a + ph)); return V3(-(-o.v.z * sd * -1) * 0 + (o.v.z * sd / un) * c * .3 * amp, .012 + u * .2 * amp, z + (-o.v.x * sd / un) * c * .28 * amp); }, feet = { F: foot(0, .17), B: foot(Math.PI, -.17) };
    // main droite = B (raquette), côté -Z local ; coup droit si la balle est à droite
    let R0 = V3(-.32, 1.0, -.2), L0 = V3(-.34, 1.0, .06), tw = 0, hip = .82 - amp * .05; const fh = dirS > 0; if (o.sw > .05) { R0.lerp(fh ? V3(.28, 1.12, -.68) : V3(.0, 1.05, .5), o.sw); L0.lerp(fh ? V3(-.42, 1.05, .22) : V3(-.05, 1.05, .42), o.sw); tw = (fh ? -.75 : .8) * o.sw; hip -= .07 * o.sw; }
    if (o.hit) { const k = 1 - o.hit, e = Math.min(1, k * 2.6), hi = o.kind === 'smash'; R0 = hi ? V3(.15, 1.95, -.3).lerp(V3(-.62, .85, .05), e) : o.kind === 'lob' ? V3(-.1, .5, fh ? -.5 : .4).lerp(V3(-.4, 1.75, 0), e) : fh ? V3(.1, .95, -.68).lerp(V3(-.52, 1.32, .3), e) : V3(-.05, .95, .5).lerp(V3(-.5, 1.3, -.5), e); tw = (fh ? -.75 : .8) * (1 - e * 1.9); if (hi) hip = .88; }
    if (o.joy > 0 && !o.hit) { R0 = V3(-.12, 1.9 + Math.sin(T * 14) * .06, -.3); L0 = V3(-.12, 1.85, .3); hip = .84 + Math.abs(Math.sin(T * 8)) * .05; } if (o.joy < 0 && !o.hit) { R0 = V3(-.1, .62, -.26); L0 = V3(-.18, .7, .26); }
    s.pose(dt, { hip: hip + Math.sin(T * 3 + sd) * .008, aF: L0, aB: R0, twist: tw, look: -Math.PI / 2 + (B ? clamp(Math.atan2((B.p.x - o.p.x) * sd, Math.max(1, Math.abs(B.p.z - o.p.z))), -.9, .9) * -1 : 0), nod: o.joy < 0 ? .5 : .02, wind: sp * .5 }, feet, o.hit ? 30 : 15); o.g.position.set(o.p.x, o.joy > 0 ? Math.abs(Math.sin(T * 8)) * .14 : 0, o.p.z); s.g.rotation.x = 0; o.g.rotation.z = clamp(-o.v.x * .012, -.08, .08);
  }
  function frame(raw) {
    if (st === 'pause') return; const dt = Math.min(.04, raw); T += dt; if (st === 'play') update(dt); dress(me, dt); dress(him, dt); crowd.forEach((c, i) => { c.cheer = Math.max(0, (c.cheer || 0) - dt); const h = c.cheer > 0; c.g.position.y = h ? Math.abs(Math.sin(T * 9 + i)) * .1 : 0; c.pose(dt, { hip: .88, aF: h ? V3(-.1, 1.9, .3) : V3(-.26, 1.02, -.08), aB: h ? V3(-.1, 1.9, -.3) : V3(-.26, 1.06, .1), look: -Math.PI / 2 + clamp((B ? B.p.z - c.g.position.z : 0) * .12, -.8, .8) * (c.g.position.x < 0 ? 1 : -1), twist: 0 }, { F: V3(0, 0, .12), B: V3(0, 0, -.12) }, 8); });
    if (B) { ball.visible = shadow.visible = true; ball.position.copy(B.p); shadow.position.set(B.p.x, .015, B.p.z); shadow.scale.setScalar(1 + B.p.y * .22); shadow.visible = Math.abs(B.p.x) < 5 && Math.abs(B.p.z) < 10; B.trail.unshift(B.p.clone()); B.trail.length = Math.min(15, B.trail.length); trail.forEach((m, i) => { const q = B.trail[i + 1]; m.visible = !!q && !B.hold; if (q) m.position.copy(q); }); }
    M.shake = (M.shake || 0) * Math.exp(-dt * 8); const c = sc.cam; let P, L; if (st === 'choix' || st === 'end') { const w = st === 'end' && M.g[0] > M.g[1] ? me : him; P = V3(w.p.x + Math.sin(T * .3) * 2.6 + .6, 1.75, w.p.z - w.side * 5); L = V3(w.p.x, 1.05, w.p.z); if (st === 'choix') { P.set(8 * Math.sin(T * .12), 5.2, 14.6); L.set(0, .6, -1); } } else { P = V3(me.p.x * .32, 6.5 + (B.p.y > 3 ? .3 : 0), 16.4 + Math.min(0, me.p.z - 7) * .22); L = V3(me.p.x * .2 + B.p.x * .1, .2, .9); }
    cam0.p ? (cam0.p.lerp(P, damp(dt, 4)), cam0.l.lerp(L, damp(dt, 5))) : (cam0.p = P, cam0.l = L); c.position.copy(cam0.p).add(V3(rnd(-1, 1) * M.shake, rnd(-1, 1) * M.shake, 0)); c.lookAt(cam0.l); sc.arbres.forEach((p, i) => { p.rotation.z = Math.sin(T * .9 + i) * .035; });
  }
  const cam0 = {};
  function loop(t) { raf = requestAnimationFrame(loop); const raw = Math.max(0, (t - last) / 1000); last = t; frame(raw); sc.R.render(sc.S, sc.cam); if (raw > .005 && raw < .05) { avg += (raw - avg) * .02; if (avg > .023 && ++slowN > 80 && sc.R.getPixelRatio() > .8) { sc.R.setPixelRatio(Math.max(.75, sc.R.getPixelRatio() * .78)); slowN = 0; } } }
  function pause() { if (st !== 'play') return; setSt('pause'); seq?.stop(); keys.clear(); panel.replaceChildren(E('carte pd-card', `<h2>Pause</h2><p class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${bouton('KeyC', 'Changer les réglages', 'C')}${bouton('Escape', 'Quitter', 'Échap')}</p>`)); }
  function resume() { setSt('play'); panel.replaceChildren(); last = performance.now(); seq?.start(); }
  function music() { if (!audio.ctx) return { start() { }, stop() { } }; const bus = audio.bus(.6, audio.music), CH = [[48, 52, 55, 60], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]]; return new Sequencer(112, 4, (n, t) => { const s = n % 16, c = CH[(n >> 4) % 4]; if (s === 0 || s === 6 || s === 10) audio.tone({ f: midi(c[0] - 12), type: 'triangle', dur: .24, vol: .3, t, bus }); if ([2, 6, 10, 14].includes(s)) c.forEach((k, i) => audio.pluck(midi(k + 12), { vol: s % 8 ? .1 : .16, t: t + i * .004, bus, bright: .8, dur: .6, verb: false })); if (s === 4 || s === 12) { audio.noise({ dur: .05, vol: .16, type: 'bandpass', f: 1800, t, bus }); audio.noise({ dur: .07, vol: .12, type: 'bandpass', f: 1500, t: t + .018, bus }); } if (s % 2 === 0) audio.noise({ dur: .02, vol: .04, f: 8000, t, bus }); if ((n >> 6) % 2 && s % 2 === 0 && Math.random() < .55) audio.pluck(midi(pick([72, 74, 76, 79, 81, 84])), { vol: .22, t, bus, bright: .9, dur: .9 }); }); }

  const MAP = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D', KeyA: 'L', KeyD: 'R', KeyW: 'U', KeyS: 'D' }, quit = r => { if (over) return; over = true; seq?.stop(); setSt('over'); done(r); };
  const swing = k => { if (B?.hold === me) return meHit('service'); me.bk = k; me.buf = .42; };
  const kd = e => {
    const c = e.code; if (c === 'Space' || c.startsWith('Arrow')) e.preventDefault(); if (e.repeat || st === 'load') return;
    if (st === 'play') { if (MAP[c]) keys.add(MAP[c]); else if (c === 'Space') swing(''); else if (c === 'KeyF' || c === 'KeyX') swing('lob'); else if (c === 'Escape' || c === 'KeyP') pause(); return; }
    if (st === 'choix') {
      const m = MAP[c]; if (m) { audio.unlock(); audio.select(); if (m === 'U' || m === 'D') { ligne = (ligne + (m === 'D' ? 1 : 2)) % 3; regler(val()); } else { const n = ligne < 2 ? 2 : 3; regler((val() + (m === 'R' ? 1 : n - 1)) % n); } }
      else if (c === 'Space' || c === 'Enter') { audio.unlock(); audio.ok(); begin(); } else if (c === 'Escape') quit({}); return;
    }
    if (c === 'Space' || c === 'Enter') { if (st === 'pause') resume(); else if (st === 'end') { audio.ok(); begin(); } } else if (c === 'KeyC' && (st === 'pause' || st === 'end')) choose(); else if (c === 'Escape' && (st === 'pause' || st === 'end')) quit({});
  };
  const ku = e => keys.delete(MAP[e.code]), vis = () => !vis.off && pause(), hid = () => document.hidden && vis(); addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', vis); document.addEventListener('visibilitychange', hid);
  return {
    destroy() { dead = true; cancelAnimationFrame(raf); seq?.stop(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', vis); document.removeEventListener('visibilitychange', hid); sc?.destroy(); },
    dbg: { vis, keys, swing, get sc() { return sc; }, pick(i) { foe = i; choose(); begin(); seq?.stop(); }, get M() { return M; }, get B() { return B; }, get me() { return me; }, get him() { return him; }, get mark() { return mark; }, get st() { return st; }, sim(s, bot) { cancelAnimationFrame(raf); seq?.stop(); const cx = audio.ctx; audio.ctx = null; try { for (let i = 0; i < s * 60 && st === 'play'; i++) { if (bot?.() === true) break; frame(1 / 60); } } finally { audio.ctx = cx; } sc.R.render(sc.S, sc.cam); return { st, g: M.g.join('-'), p: M.p.join('-'), rally: M.rally, longest: M.longest, ph: M.phase }; } },
  };
}
