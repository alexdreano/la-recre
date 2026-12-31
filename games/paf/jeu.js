// « Paf » : un contre un, vitres, rebonds, point en or, premier à 2 jeux.
import { audio, lire, ecrire } from './son.js';
import { THREE, U, FIN, toile, halo } from './formes.js';
import { buildCourt } from './terrain.js';
import { Joueur, tirage } from './perso.js';
import { regrouper } from './animaux.js';
import { creerMusique, bruits } from './musique.js';
import { E, bouton } from './cadre.js';
import { creerFinesse } from '../../commun/rendu/finesse.js';
import { preparerMatieres, traduireAvant } from '../../commun/rendu/preparer.js';

/* ── Réglages faciles à retoucher ── */
const GAMES = 2;                          // jeux à gagner pour remporter le match
// vit : course (m/s), faute : chances de rater, vise : précision vers les coins, tir : vitesse de balle, smash : envie de smasher,
// reac : temps de réaction (s), volee : joue avant le rebond, effet : balles qui tournent, place : position d'attente
const NIVEAUX = [
  { id: 'facile', nom: 'Facile', vit: 3.5, faute: .2, vise: .25, tir: .78, smash: .2, reac: .36, volee: false, effet: 0, place: -6.6 },
  { id: 'moyen', nom: 'Moyen', vit: 4.15, faute: .14, vise: .55, tir: .9, smash: .5, reac: .25, volee: false, effet: 0, place: -6.35 },
  { id: 'difficile', nom: 'Difficile', vit: 4.7, faute: .12, vise: .7, tir: .96, smash: .85, reac: .14, volee: true, effet: .35, place: -5.9 },
];
const X = 5, Z = 10, G = 9.8, NET = .92, R = .075, WALL = 4, SIDE = 3; // terrain (demi-largeur, demi-longueur), hauteurs
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), damp = (dt, k) => 1 - Math.exp(-dt * k), pick = a => a[Math.random() * a.length | 0];
const PTS = ['0', '15', '30', '40'];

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

export function start(root, { best = 0, garder, tactile, done }) {
  const camp = c => `<div class="capsule ${c}"><span class="tete"></span><b>0</b><span class="jeux">${'<i></i>'.repeat(GAMES)}</span></div>`, ui = E('jeu padel', `<div class="pd-board">${camp('me')}${camp('foe')}</div><div class="pd-call"></div><div class="pd-tip"></div><div class="panneau"></div><div class="charge">On gonfle les balles…</div>`); root.append(ui);
  const $ = s => ui.querySelector(s), panel = $('.panneau'), callEl = $('.pd-call'), tipEl = $('.pd-tip'), keys = new Set();
  let sc, st = 'load', raf = 0, last = 0, dead = false, over = false, T = 0, foe = 0, F = NIVEAUX[0], me, him, ball, shadow, mark, trail, M = {}, B = null, zik = creerMusique(), record = best, lueur, tip = '';
  { const n = Number((lire('padel:choix') || '0').split(',').pop()); if (NIVEAUX[n]) foe = n; F = NIVEAUX[foe]; }
  const setSt = s => { st = s; ui.dataset.st = s; }, call = (t, c = '') => { callEl.replaceChildren(E('c ' + c, t)); }, setTip = t => { if (t !== tip) { tip = t; tipEl.innerHTML = t && `<span class="capsule">${t}</span>`; } };

  Promise.race([document.fonts.load("800 100px Grandstander"), new Promise(r => setTimeout(r, 1500))]).catch(() => { }).then(async () => { if (dead) return; try { sc = await buildCourt(root, tactile); if (dead) return sc.destroy(); zik.air(sc.nom); build(); tirer(true); await traduire(); if (dead) return sc.destroy(); finirTirage(); } catch (e) { console.error(e); $('.charge').textContent = "Impossible d'afficher la 3D sur cet appareil."; setTimeout(() => !dead && done({ error: true }), 2500); return; } preparerMatieres(sc.R, sc.S, sc.cam); $('.charge').remove(); choose(); last = performance.now(); raf = requestAnimationFrame(loop); });
  // les deux animaux sont tirés au hasard, toujours différents
  // avec le décor cuit, les pièces de chaque animal sont réunies en quelques dessins (animaux.js) ; si l'appareil n'y arrive pas, elles restent séparées
  let reunir = true; const animal = (side, o) => { const s = new Joueur(o, tactile); s.finesse(side > 0 ? 1 : .6); return s; };
  function joueur(side, o) { let s = animal(side, o); if (sc.cuit && reunir) try { regrouper(s); } catch (e) { console.warn('Paf : animaux en pièces séparées.', e); reunir = false; s.libere(); s = animal(side, o); } sc.S.add(s.g); return { s, g: s.g, side, p: V3(0, 0, side * 7), v: V3(), sw: 0, hit: 0, kind: '', ct: [0, 1, .6] }; }
  let finirTirage = null; // au chargement, les programmes se traduisent entre le tirage et les portraits
  function tirer(tot) { for (const o of [me, him]) if (o) o.s.libere(); const [a, b] = tirage(), venir = () => { me = joueur(1, a); him = joueur(-1, b); }, finir = () => { portraits(); if (sc.casse && reunir) { reunir = false; me.s.libere(); him.s.libere(); venir(); portraits(); } }; venir(); if (tot) finirTirage = finir; else finir(); }
  async function traduire() { const { S, c, rt } = studio(), L = [me, him].map(o => { S.add(o.g); const p = traduireAvant(sc.R, S, c, rt); sc.S.add(o.g); return p; }); await Promise.all([...L, sc.traduire()]); rt.dispose(); }
  // le portrait de chaque animal sert d'icône au tableau de score
  function studio(n = 4) { const S = new THREE.Scene(), l = new THREE.DirectionalLight('#fff4e4', 2.6); l.position.set(-1, 2, 3); S.add(l, new THREE.HemisphereLight('#ffffff', '#b9a6d8', 1.9)); return { S, c: new THREE.PerspectiveCamera(20, 1, .1, 20), rt: new THREE.WebGLRenderTarget(n, n, { samples: 4 }) }; }
  function portraits() {
    const n = 144, { S, c, rt } = studio(n), px = new Uint8Array(n * n * 4), om = sc.R.shadowMap.autoUpdate; sc.R.shadowMap.autoUpdate = false;
    for (const [o, q] of [[me, '.me'], [him, '.foe']]) { o.s.anime(.5, { vx: 0, vz: 0, arme: 0, coup: 0, joie: 0, pose: 1, regard: [0, 1.15, 3] }); S.add(o.g); S.background = new THREE.Color(o.s.accent).lerp(new THREE.Color('#ffffff'), .35); const y = o.s.tete.position.y + (o.s.e.o === 'longue' ? .12 : .04); c.position.set(-.5, y + .1, o.s.e.o === 'longue' ? 3.5 : 2.6); c.lookAt(0, y, 0); sc.R.setRenderTarget(rt); sc.R.clear(); sc.R.render(S, c); sc.R.readRenderTargetPixels(rt, 0, 0, n, n, px); const t = document.createElement('canvas'), g = t.getContext('2d'), im = g.createImageData(n, n); t.width = t.height = n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = ((n - 1 - j) * n + i) * 4, b = (j * n + i) * 4; for (let u = 0; u < 3; u++) im.data[b + u] = 255 * (px[a + u] / 255) ** (1 / 2.2); im.data[b + 3] = 255; } g.putImageData(im, 0, 0); $(q + ' .tete').replaceChildren(t); $(q).style.setProperty('--camp', o.s.accent); sc.S.add(o.g); }
    sc.R.setRenderTarget(null); sc.R.shadowMap.autoUpdate = om; rt.dispose();
  }
  function build() {
    // balle feutrée, avec sa couture ; elle luit un peu pour rester lisible partout
    const feutre = toile(256, 128, (g, w, h) => { g.fillStyle = '#e4f23a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.strokeStyle = Math.random() < .5 ? '#f8ffa0aa' : '#b7cc2288'; const x = rnd(0, w), y = rnd(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-4, 4), y + rnd(-4, 4)); g.stroke(); } }), mb = new THREE.MeshStandardMaterial({ map: feutre, roughness: .9, emissive: '#c8e000', emissiveIntensity: .42 });
    ball = new THREE.Group(); const boule = new THREE.Mesh(new THREE.SphereGeometry(R * 1.75, 28, 20), mb); boule.castShadow = true; const c = Array.from({ length: 80 }, (_, i) => { const t = i / 80 * 2 * Math.PI, a = .44; return V3(Math.cos(t) + a * Math.cos(3 * t), Math.sin(t) - a * Math.sin(3 * t), 2 * Math.sqrt(a) * Math.sin(2 * t)).normalize().multiplyScalar(R * 1.76); }), cou = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c, true), 120, .0075, 6, true), new THREE.MeshStandardMaterial({ color: '#fffef0', roughness: .8 })); ball.add(boule, cou); sc.S.add(ball);
    lueur = halo(sc.lueur, '#e9ff6a', .85, .34); sc.S.add(lueur);
    const sol = (t, f, u) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(t, t).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, uniforms: { uT: U.uT, ...u }, vertexShader: 'varying vec2 q; void main(){ q=(uv-.5)*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 q; uniform float uT; ${f} ${FIN} }` })); m.renderOrder = 4; sc.S.add(m); return m; };
    shadow = sol(.62, 'uniform float o; void main(){ gl_FragColor=vec4(.03,.02,.12,o*smoothstep(1.,.35,length(q)));', { o: { value: .6 } });
    // repère : un anneau se referme sur la cible, il devient vert au bon moment
    mark = sol(3.4, 'uniform float k,ok; void main(){ float r=length(q)*1.7,w=fwidth(r)*1.2; float a=smoothstep(.045+w,.045-w*.5,abs(r-.46))*.95; float e=.5+k*1.1; a=max(a,smoothstep(.028+w,.028-w*.5,abs(r-e))*(1.-k*.55)); a+=smoothstep(.46,.1,r)*(.12+ok*.3); vec3 c=mix(vec3(1.),vec3(.9,1.,.25),ok); gl_FragColor=vec4(c*(1.+ok*.5),min(a,1.)*.92);', { k: { value: 1 }, ok: { value: 0 } }); mark.position.y = .02; mark.visible = false;
    // sillage : un ruban de lumière qui s'affine
    const n = 16, g = new THREE.BufferGeometry(), a = new Float32Array(n * 2), ix = []; for (let i = 0; i < n; i++) { a[i * 2] = a[i * 2 + 1] = 1 - i / (n - 1); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 1)); g.setIndex(ix); trail = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute float a; varying float o; void main(){ o=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying float o; void main(){ gl_FragColor=vec4(mix(vec3(1.,.95,.55),vec3(.93,1.,.45),o),o*o*.62); ${FIN} }` })); trail.frustumCulled = false; trail.renderOrder = 5; sc.S.add(trail);
  }
  const cachee = () => { ball.visible = shadow.visible = lueur.visible = trail.visible = false; };

  /* ───────── Écrans ───────── */
  function choose() {
    if (st !== 'load') tirer(); setSt('choix'); setTip(''); callEl.replaceChildren(); mark.visible = false; B = null; M = {}; cachee(); cam0.p = null;
    const c = E('carte', `<h2>Paf</h2><div class="choix">${NIVEAUX.map(n => `<button type="button">${n.nom}</button>`).join('')}</div>
      <dl>${tactile ? '<dt>Joystick</dt><dd>courir et viser</dd><dt><kbd>Frapper</kbd></dt><dd>quand la balle arrive</dd>' : '<dt><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></dt><dd>courir et viser</dd><dt><kbd>Espace</kbd></dt><dd>frapper</dd><dt><kbd>F</kbd></dt><dd>lober</dd>'}</dl>${record ? `<p class="record">Ton record : ${record.toLocaleString('fr-FR')}</p>` : ''}<p class="go">${bouton('Space', 'Jouer', 'Espace', 1)}</p>`);
    c.querySelectorAll('.choix button').forEach((b, i) => { b.onclick = () => { b.blur(); audio.unlock(); bruits.clic(); regler(i); }; }); panel.replaceChildren(c); regler(foe);
  }
  function regler(i) { foe = i; F = NIVEAUX[i]; ecrire('padel:choix', String(i)); panel.querySelectorAll('.choix button').forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); }); }
  function begin() { audio.unlock(); if (st === 'end') tirer(); keys.clear(); M = { g: [0, 0], p: [0, 0], srv: 0, n: 0, lost: 0, rally: 0, longest: 0 }; panel.replaceChildren(); board(); setSt('play'); serve(); }
  function board() { ['.me', '.foe'].forEach((c, i) => { const e = $(c), b = e.querySelector('b'), t = PTS[M.p[i]]; if (b.textContent !== t) { b.textContent = t; b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); } e.querySelectorAll('.jeux i').forEach((j, k) => j.classList.toggle('on', k < M.g[i])); e.classList.toggle('srv', M.srv === i); }); }
  function serve() { const s = M.srv, o = s ? him : me, r = s ? me : him, right = M.n % 2 === 0 ? 1 : -1; M.rally = 0; M.wait = s ? 1.1 : 0; M.phase = 'service'; o.p.set(o.side * right * 1.6, 0, o.side * 8.2); r.p.set(-o.side * right * 1.7, 0, r.side * 7.6); r.v.set(0, 0, 0); o.v.set(0, 0, 0); him.go = null; B = { p: V3(), v: V3(), hold: o, last: s, n: 0, trail: [] }; me.buf = 0; if (M.p[0] === 3 && M.p[1] === 3) call('Point en or !', 'gold'); else callEl.replaceChildren(); setTip(s ? '' : tactile ? 'Place-toi, puis <kbd>Frapper</kbd> pour servir' : '<kbd>←</kbd><kbd>→</kbd> pour te placer, <kbd>Espace</kbd> pour servir'); board(); }
  function point(w, why) {
    if (M.phase === 'fini') return; M.phase = 'fini'; M.wait = 1.9; mark.visible = false; setTip(''); const mine = w === 0; M.longest = Math.max(M.longest, M.rally); if (!mine) M.lost++; M.p[w]++; let game = false; if (M.p[w] > 3) { M.g[w]++; M.p = [0, 0]; M.srv = 1 - M.srv; M.n = 0; game = true; } else M.n++; const end = M.g[w] >= GAMES; M.over = end;
    call(game ? (mine ? 'Jeu pour toi !' : 'Jeu pour ton rival') : why, mine ? 'good' : 'bad'); board(); me.joy = mine ? 1.7 : -1.7; him.joy = mine ? -1.7 : 1.7;
    game ? bruits.jeu(mine) : bruits.point(mine);
  }
  function finish() {
    const won = M.g[0] > M.g[1]; setSt('end'); const s = won ? Math.max(100, (foe + 1) * 1000 - M.lost * 50 + M.longest * 10) : M.g[0] * 200 + M.longest * 10, rec = s > record; record = Math.max(record, s); garder(record); callEl.replaceChildren(); won ? bruits.victoire() : bruits.defaite();
    B = null; cachee(); cam0.p = null; me.hit = him.hit = 0;
    panel.replaceChildren(E('carte', `<h2>${won ? 'Victoire' : 'Perdu'}</h2><div class="res"><span></span><b>${M.g[0]} – ${M.g[1]}</b><span></span></div><p>${s.toLocaleString('fr-FR')} points</p><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${record.toLocaleString('fr-FR')}`}</p><p class="go">${bouton('Space', 'Rejouer', 'Espace', 1)}${bouton('KeyC', 'Niveau', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</p>`));
    panel.querySelectorAll('.res span').forEach((e, i) => { const o = $((i ? '.foe' : '.me') + ' canvas'), t = document.createElement('canvas'); t.width = t.height = o.width; t.getContext('2d').drawImage(o, 0, 0); e.append(t); });
  }

  /* ───────── Coups ───────── */
  const reach = 1.55, hand = (o, k = .55) => V3(o.p.x + o.side * k * .6, .95, o.p.z - o.side * .35);
  function shoot(o, kind, tx, tz, spd = 1, err = 0) {
    const b = B, p = b.p; if (b.hold) { p.copy(hand(o)); b.hold = null; } o.kind = kind; o.hit = 1; o.hitSide = p.x > o.p.x ? 1 : -1; o.ct = local(o, p); tx = clamp(tx, -4.5, 4.5); tz = clamp(tz, 1.6, 9.2) * -o.side; let v; const d = Math.hypot(tx - p.x, tz - p.z);
    if (kind === 'lob') v = launch(p, tx, tz, 1.95, 2.2); else if (kind === 'smash') v = launch(p, tx, tz, clamp(d / (23 * spd), .3, .7), .1); else if (kind === 'service') v = launch(p, tx, tz, .95, .3); else v = launch(p, tx, tz, clamp(d / (14.2 * spd), .5, 1.25), .28);
    if (err) { if (err === 'filet') v.y = Math.min(v.y * .35, .8); else { v.multiplyScalar(1.33); v.y += 1.6; } } b.v.copy(v); b.fx = 0; b.last = o === me ? 0 : 1; b.n = 0; b.net = false; b.srv = kind === 'service'; b.smash = kind === 'smash'; M.rally++; M.phase = 'jeu'; him.go = null; him.d = false;
    bruits.frappe(kind, M.rally, o === me); sc.coup(p, kind === 'smash'); if (kind === 'smash') { M.shake = .28; call('Smash !', o === me ? 'good' : 'bad'); setTimeout(() => M.phase === 'jeu' && callEl.replaceChildren(), 500); }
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
  function move(o, dx, dz, dt, sp) { const k = damp(dt, 11); o.v.x += (dx * sp - o.v.x) * k; o.v.z += (dz * sp - o.v.z) * k; o.p.addScaledVector(o.v, dt); const vite = Math.hypot(o.v.x, o.v.z); o.pas = vite < .6 ? .4 : (o.pas || 0) + vite * dt; if (o.pas > .95) { o.pas = 0; bruits.pas(vite / 6, o === me); } o.p.x = clamp(o.p.x, -4.65, 4.65); o.p.z = o.side > 0 ? clamp(o.p.z, .75, 9.6) : clamp(o.p.z, -9.6, -.75); }

  function update(dt) {
    const b = B, dx = (keys.has('R') ? 1 : 0) - (keys.has('L') ? 1 : 0), dz = (keys.has('D') ? 1 : 0) - (keys.has('U') ? 1 : 0), l = Math.hypot(dx, dz) || 1;
    if (b.hold !== me) { let ax = dx / l, az = dz / l, sp = dx || dz ? 6 : 0; if (M.phase === 'jeu' && b.last === 1 && mark.visible) { const mx = mark.position.x - me.p.x, mz = mark.position.z + .3 - me.p.z, md = Math.hypot(mx, mz), ox = mx > 0 ? -.4 : .4; if (md < 1.7) { if (!sp && md > .5) { ax = (mx + ox) / md; az = mz / md; sp = 2.6; } } } move(me, ax, az, dt, sp); } else { /* au service, on se place dans son carré */ move(me, dx, 0, dt, 2.6); const c = M.n % 2 === 0 ? 1 : -1; me.p.x = c * clamp(me.p.x * c, .45, 4); }
    if (me.buf > 0) { me.buf -= dt; const pc = B.p, dd = Math.hypot(pc.x - me.p.x, pc.z - me.p.z); if (M.phase === 'jeu' && b.last === 1 && dd < reach && (dd < .95 || dd > (me.pd ?? 9) || me.buf < .1)) { if (meHit(me.bk)) me.buf = 0; } me.pd = dd; } else me.pd = 9;
    if (M.phase !== 'fini') ai(dt); else { move(him, 0, 0, dt, 0); if ((M.wait -= dt) <= 0) { if (M.over) return finish(); return serve(); } }
    if (b.hold) { const o = b.hold; b.p.copy(hand(o)); b.p.y = .55 + Math.abs(Math.sin(T * 5)) * .5; }
    else if (!b.gone) for (let i = 0; i < 2; i++) { const e = step(b, dt / 2), s = b.p.z > 0 ? 0 : 1, live = M.phase === 'jeu', other = 1 - b.last; if (e === 'sol') { bruits.sol(b.v.y); sc.choc('sol', b.p, b.v.y); if (live) { if (s === b.last) b.n ? point(b.last, 'Retour gagnant !') : point(other, b.net ? 'Filet !' : 'Faute !'); else if (++b.n === 2) point(b.last, b.smash ? 'Smash gagnant !' : 'Deux rebonds !'); } } if (e === 'mur') { const grille = b.p.y > SIDE; bruits.mur(grille, b.v.length()); sc.choc('mur', b.p); if (live) { if (s === b.last) { /* sa propre vitre est permise avant de passer le filet, pas le grillage */ if (b.n) point(b.last, 'Retour gagnant !'); else if (grille) point(other, 'Faute !'); } else if (b.n === 0) point(other, 'Dehors !'); } } if (e === 'filet') { b.net = true; bruits.filet(); sc.choc('filet', b.p); } if (e === 'sortie') { b.gone = true; if (live) b.n ? point(b.last, 'Par-dessus la vitre !') : point(other, 'Dehors !'); break; } }
    if (b.gone) { b.v.y -= G * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < R) { b.p.y = R; b.v.multiplyScalar(.5); b.v.y = Math.abs(b.v.y); } }
    if (mark.visible) { mark.u -= dt; const k = clamp(mark.u / 1.1, 0, 1); mark.material.uniforms.k.value = k; mark.material.uniforms.ok.value = mark.u < .22 ? 1 : 0; if (mark.u < -.35 || M.phase !== 'jeu') mark.visible = false; if (M.rally < 5 && M.g[0] + M.g[1] === 0) setTip(mark.visible ? `Va dans le cercle, puis <kbd>${tactile ? 'Frapper' : 'Espace'}</kbd> quand il se referme` : ''); }
  }
  /* ───────── Animation ───────── */
  // du monde au repère de l'animal, qui regarde toujours le filet
  const local = (o, p) => [-(p.x - o.p.x) * o.side, p.y, -(p.z - o.p.z) * o.side];
  function dress(o, dt) {
    o.hit = Math.max(0, o.hit - dt * 2.6); o.joy = (o.joy || 0) - Math.sign(o.joy || 0) * Math.min(Math.abs(o.joy || 0), dt); const sd = o.side, vitrine = st === 'choix' || st === 'end', tient = B?.hold === o;
    const near = B && !B.hold && B.last !== (o === me ? 0 : 1) && Math.hypot(B.p.x - o.p.x, B.p.z - o.p.z) < 4.6; o.sw += ((near ? 1 : 0) - o.sw) * damp(dt, 9);
    const c = B && !o.hit ? Math.sign(B.p.x - o.p.x) * sd : (o.hitSide || 1) * sd; if (!o.hit || !o.bs) o.bs = c; else o.bs = (o.hitSide || 1) * sd;
    o.g.position.set(o.p.x, 0, o.p.z); o.g.rotation.y = vitrine ? (o === me ? .12 : -.22) : sd > 0 ? Math.PI : 0; const cv = vitrine && [(sc.cam.position.x - o.p.x) * .8 + (o === me ? .3 : -.6) * Math.sin(T * .4 + sd), 1.3, sc.cam.position.z - o.p.z];
    o.s.anime(dt, { vx: -o.v.x * sd, vz: -o.v.z * sd, arme: o.sw, coup: o.hit, genre: o.kind, genre0: o === me && me.buf > 0 ? me.bk : '', droit: o.bs > 0, balle: B ? local(o, B.p) : null, frappe: o.ct, joie: o.joy, tient, pose: vitrine ? (o === me ? 1 : 2) : 0, regard: cv || null });
  }
  function balle(dt) {
    ball.visible = lueur.visible = true; ball.position.copy(B.p); lueur.position.copy(B.p); const v = B.v; if (!B.hold) { ball.rotation.x += v.z * dt * 2.2; ball.rotation.z -= v.x * dt * 2.2; }
    shadow.position.set(B.p.x, .016, B.p.z); shadow.scale.setScalar(1 + B.p.y * .2); shadow.material.uniforms.o.value = clamp(.72 - B.p.y * .07, .4, .72); shadow.visible = Math.abs(B.p.x) < 5 && Math.abs(B.p.z) < 10;
    B.trail.unshift(B.p.clone()); B.trail.length = Math.min(17, B.trail.length); const L = B.trail, p = trail.geometry.attributes.position, d = V3(), c = V3(), n = p.count / 2; trail.visible = !B.hold && L.length > 3; if (trail.visible) { for (let i = 0; i < n; i++) { const a = L[Math.min(i, L.length - 1)], b = L[Math.min(i + 1, L.length - 1)]; if (a.distanceToSquared(b) > 1e-6) d.copy(b).sub(a); c.copy(sc.cam.position).sub(a).cross(d).normalize().multiplyScalar(R * 1.35 * (1 - i / n)); p.setXYZ(i * 2, a.x + c.x, a.y + c.y, a.z + c.z); p.setXYZ(i * 2 + 1, a.x - c.x, a.y - c.y, a.z - c.z); } p.needsUpdate = true; }
  }
  function frame(raw) {
    if (st === 'pause') return; const dt = Math.min(.04, raw); T += dt; if (st === 'play') update(dt); const vitrine = st === 'choix' || st === 'end', large = sc.cam.aspect > 1;
    if (vitrine) { me.p.set(1.0, 0, 4.1); him.p.set(2.15, 0, 3.5); me.v.set(0, 0, 0); him.v.set(0, 0, 0); if (st === 'end') { const w = M.g[0] > M.g[1]; me.joy = w ? 1 : -1; him.joy = -me.joy; } else me.joy = him.joy = 0; } dress(me, dt); dress(him, dt); if (B) balle(dt);
    M.shake = (M.shake || 0) * Math.exp(-dt * 8); const c = sc.cam; let P, L, f; if (vitrine) { P = V3((large ? .35 : 1.56) + Math.sin(T * .25) * .25, 1.5, 8.4); L = V3(large ? .55 : 1.55, large ? .98 : .3, 0); f = large ? 33.5 : 53; } else { P = V3(me.p.x * .3, 5.7 + (B.p.y > 3 ? .3 : 0), 16.6 + Math.min(0, me.p.z - 7) * .2); L = V3(me.p.x * .18 + B.p.x * .08, 1.1, .4); f = 45; if (c.aspect > 1.8) { f = 49; L.y = .55; L.z = 1.4; } if (c.aspect < 1) { const x = mark.visible ? (me.p.x + mark.position.x) * .4 : me.p.x * .5; P.x = x; L.x = x * .92; P.y += .7; P.z += 1.9; } }
    f = vitrine ? f : clamp(f * Math.max(1, 1.45 / c.aspect), f, 74); if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); }
    cam0.p ? (cam0.p.lerp(P, damp(dt, 4)), cam0.l.lerp(L, damp(dt, 5))) : (cam0.p = P, cam0.l = L); c.position.copy(cam0.p).add(V3(rnd(-1, 1) * M.shake, rnd(-1, 1) * M.shake, 0)); c.lookAt(cam0.l); sc.anime(T, dt, vitrine ? 8 : 29);
  }
  const cam0 = {};
  const finesse = creerFinesse(k => sc.affiner(k));
  function loop(t) { raf = requestAnimationFrame(loop); const raw = Math.max(0, (t - last) / 1000); last = t; frame(raw); sc.rendre(); zik.vivre(st, sc.nom); finesse.image(t, st !== 'load' && st !== 'pause'); }
  function pause() { if (st !== 'play') return; setSt('pause'); keys.clear(); panel.replaceChildren(E('carte', `<h2>Pause</h2><p class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${bouton('KeyR', 'Recommencer', 'R')}${bouton('KeyC', 'Niveau', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</p>`)); }
  function resume() { setSt('play'); panel.replaceChildren(); last = performance.now(); }

  const MAP = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D', KeyA: 'L', KeyD: 'R', KeyW: 'U', KeyS: 'D' }, quit = r => { if (over) return; over = true; zik.arreter(); setSt('over'); done(r); };
  const swing = k => { if (B?.hold === me) return meHit('service'); me.bk = k; me.buf = .42; };
  const kd = e => {
    const c = e.code; if (c === 'Space' || c.startsWith('Arrow')) e.preventDefault(); if (e.repeat || st === 'load') return;
    if (st === 'play') { if (MAP[c]) keys.add(MAP[c]); else if (c === 'Space') swing(''); else if (c === 'KeyF' || c === 'KeyX') swing('lob'); else if (c === 'Escape' || c === 'KeyP') pause(); return; }
    if (st === 'choix') {
      const m = MAP[c]; if (m) { audio.unlock(); bruits.clic(); regler((foe + (m === 'D' || m === 'R' ? 1 : 2)) % 3); }
      else if (c === 'Space' || c === 'Enter') { audio.unlock(); bruits.ok(); begin(); } else if (c === 'Escape') quit({}); return;
    }
    if (c === 'Space' || c === 'Enter') { if (st === 'pause') resume(); else if (st === 'end') { bruits.ok(); begin(); } } else if (c === 'KeyR' && st === 'pause') { bruits.ok(); begin(); } else if (c === 'KeyC' && (st === 'pause' || st === 'end')) choose(); else if (c === 'Escape' && (st === 'pause' || st === 'end')) quit({});
  };
  const ku = e => keys.delete(MAP[e.code]), vis = {}; addEventListener('keydown', kd); addEventListener('keyup', ku);
  return {
    bilan: () => ({ score: M.g?.[0], gagne: M.g?.[0] > M.g?.[1], choix: F.nom }), etat: () => st, pause, reprendre: resume, sonNeuf() { }, // la musique se rebranche d'elle-même, voir musique.js
    destroy() { dead = true; cancelAnimationFrame(raf); zik.arreter(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); sc?.destroy(); },
    dbg: { vis, keys, swing, get sc() { return sc; }, pick(i) { regler(i); choose(); begin(); }, get M() { return M; }, get B() { return B; }, get me() { return me; }, get him() { return him; }, get mark() { return mark; }, get st() { return st; }, frame, go() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); }, sim(s, bot) { cancelAnimationFrame(raf); const cx = audio.ctx; audio.ctx = null; try { for (let i = 0; i < s * 60 && st === 'play'; i++) { if (bot?.() === true) break; frame(1 / 60); } } finally { audio.ctx = cx; } sc.rendre(); return { st, g: M.g.join('-'), p: M.p.join('-'), rally: M.rally, longest: M.longest, ph: M.phase }; } },
  };
}
