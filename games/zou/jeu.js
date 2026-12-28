// « Zou » : un avion en papier traverse une maison géante, un village et la mer. Il perd doucement de la hauteur ; l'air chaud et les anneaux prolongent le vol.
import { audio } from './son.js';
import { E, bouton } from './cadre.js';
import { THREE, U, V, PI, MER, rnd, borne, doux } from './formes.js';
import { creerScene } from './scene.js';
import { creerMonde, LIEUX, BORDS } from './monde.js';
import { creerAvion } from './avion.js';
import { nuees, anneaux, confettis, sillage, COULEURS } from './air.js';
import { creerMusique } from './musique.js';

/* ── Réglages du vol, faciles à retoucher ── */
const REG = { depart: 12, pese: 10, frein: [.0062, .0043, .0043], plane: -.082, monte: .52, pique: .66, roulis: .98, vire: 1.3, vmin: 5, vmax: 23, courant: 22, anneau: 1.9, coup: 2, vies: 3 }; // frein : maison, village, mer
const clamp = borne, nf = v => Math.round(v).toLocaleString('fr-FR'), lisse = (dt, v) => 1 - Math.exp(-dt * v);
const PLI = '<svg viewBox="0 0 32 24"><path d="M1.500 12 30.500 1.500 21 22.500 14.500 15.200z"/><path d="M30.500 1.500 14.500 15.200V22l3.600-3.700" fill="none"/></svg>';

export function start(root, { best = 0, garder, tactile, done }) {
  const ui = E('jeu zou', `<div class="z-score"><b>0</b><span></span></div><div class="z-vie"></div><div class="z-serie"></div><div class="z-pop"></div><div class="panneau"></div><div class="charge">Un instant…</div>`);
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), popEl = $('.z-pop'), scoreEl = $('.z-score b'), recEl = $('.z-score span'), vieEl = $('.z-vie'), serEl = $('.z-serie');
  let sc, monde, av, nu, ann, conf, sil, ombre, st = 'load', raf = 0, last = 0, dead = false, over = false, T = 0, record = best, avg = .016, lent = 0, G = {}; const held = new Set(), vis = {}, manche = { x: 0, y: 0 }, zic = creerMusique();
  const setSt = s => { st = s; ui.dataset.st = s; }, A = V(), B = V(), N = V(), D = V(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), EU = new THREE.Euler(0, 0, 0, 'YXZ'), O = new THREE.Object3D(), bouts = [V(), V()];

  const souffle = () => new Promise(r => setTimeout(r, 0));
  (async () => {
    await souffle(); sc = creerScene(root, tactile); monde = await creerMonde(sc, souffle); if (dead) return sc.destroy(); const { S } = sc;
    nu = nuees(tactile); ann = anneaux(); conf = confettis(); sil = sillage(); S.add(nu.g, ann, conf.m, sil.m);
    ombre = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { uA: { value: 0 } }, vertexShader: 'varying vec2 q; void main(){ q=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 q; uniform float uA; void main(){ gl_FragColor=vec4(.07,.09,.2,uA*smoothstep(1.,.25,length(q))); }' })); ombre.renderOrder = 2; S.add(ombre);
    neuf(); intro(); animate(.016); sc.R.compile(S, sc.cam); prechauffe(); $('.charge').remove(); last = performance.now(); raf = requestAnimationFrame(loop);
  })().catch(e => { console.error(e); const c = $('.charge'); if (c) c.textContent = "Impossible d'afficher la 3D sur cet appareil."; });
  // chaque décor est dessiné une fois avant de jouer : aucune saccade en arrivant dedans
  function prechauffe() { const S2 = new THREE.Scene(); for (const { g } of Object.values(monde.M)) { g.traverse(o => { o.frustumCulled = false; }); S2.add(g); } for (const c of monde.ici) for (const w of c.courants) sc.R.compile(w.m, sc.cam, sc.S); const t = new THREE.WebGLRenderTarget(8, 8); sc.R.setRenderTarget(t); sc.R.render(S2, sc.cam); sc.R.setRenderTarget(null); t.dispose(); for (const { g } of Object.values(monde.M)) { S2.remove(g); g.traverse(o => { if (o.isMesh && !o.material.transparent) o.frustumCulled = true; }); } }

  function neuf() {
    if (av) sc.S.remove(av.g); av = creerAvion(); sc.S.add(av.g); monde.neuf(); sc.heure(0, true); sil.vide();
    G = { t: 0, x: 0, y: 8.6, z: -5, v: REG.depart, yaw: 0, tang: .02, roul: 0, vr: 0, vt: 0, ex: 0, ey: 0, ez: 0, ix: 0, iy: 0, mode: 'vol', mt: 0, vie: REG.vies, bonus: 0, anneaux: 0, serie: 0, lieu: 0, etape: 0, tour: 0, abri: 0, frot: 0, charge: 0, dist: 0, cx: 0, cy: 0, secoue: 0 }; dessine();
  }
  const points = () => Math.floor(G.dist) + G.bonus;
  let ecrit = -1; function dessine() { ecrit = -1; vieEl.innerHTML = Array.from({ length: REG.vies }, (_, i) => `<i${i < G.vie ? '' : ' class="non"'}>${PLI}</i>`).join(''); recEl.textContent = record ? 'Record ' + nf(record) : ''; serEl.textContent = G.serie > 1 ? '×' + Math.min(5, G.serie) : ''; }
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Zou</h2><p>L'air chaud te fait remonter.<br>Les anneaux te donnent de l'élan.</p><dl class="cmd">${tactile ? '<dt>Glisse le doigt</dt><dd>tourner, monter, plonger</dd>' : '<dt><kbd>←</kbd><kbd>→</kbd></dt><dd>tourner</dd><dt><kbd>↑</kbd><kbd>↓</kbd></dt><dd>monter, plonger pour aller plus vite</dd>'}</dl>${record ? `<p class="record">Ton record : ${nf(record)}</p>` : ''}${boutons('Jouer')}`)); }
  function begin() { audio.unlock(); neuf(); held.clear(); manche.x = manche.y = 0; G.debut = T; setSt('play'); panel.replaceChildren(); zic.regle(0, 0); zic.lance(); zic.rafale(); }
  function pause() { if (st !== 'play') return; setSt('pause'); held.clear(); manche.x = manche.y = 0; zic.arrete(); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); panel.replaceChildren(); last = performance.now(); zic.lance(); }
  function fin() { const s = points(), rec = s > record; record = Math.max(record, s); garder(record); setSt('end'); zic.arrete(); panel.replaceChildren(E('carte', `<h2>${nf(s)}</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${nf(record)}`}</p><p>${nf(G.dist)} mètres, ${G.anneaux} anneau${G.anneaux > 1 ? 'x' : ''}</p>${boutons('Rejouer', QUITTER)}`)); audio.badge(); }
  const pop = (t, c = '') => { const e = E('p ' + c, t); popEl.replaceChildren(e); setTimeout(() => e.remove(), c ? 2200 : 1000); };

  /* ── Vol ── */
  const cap = v => v.set(Math.sin(G.yaw) * Math.cos(G.tang), Math.sin(G.tang), -Math.cos(G.yaw) * Math.cos(G.tang));
  function commandes(dt) { let x = (held.has('R') ? 1 : 0) - (held.has('L') ? 1 : 0), y = (held.has('U') ? 1 : 0) - (held.has('D') ? 1 : 0); const k = held.size ? 6.5 : 12, c = v => Math.sign(v) * Math.max(0, (Math.abs(v) - .1) / .9) ** 1.25; if (!x && !y) { x = c(manche.x); y = c(-manche.y); } G.ix += (x - G.ix) * lisse(dt, k); G.iy += (y - G.iy) * lisse(dt, k); }
  function voler(dt) {
    const { ix, iy } = G, loin = Math.sin(G.yaw), libre = (1 - Math.min(1, Math.abs(ix) * 1.6));
    // roulis : ressort amorti ; sans commande, l'avion se remet doucement dans l'axe
    const freine = ix * G.yaw > 0 ? 1 - doux(.62, 1.05, Math.abs(G.yaw)) : 1, rb = ix * REG.roulis * freine + clamp(-G.yaw * .95, -.42, .42) * libre; G.vr += ((rb - G.roul) * 46 - G.vr * 10.5) * dt; G.roul += G.vr * dt; G.yaw += Math.tan(clamp(G.roul, -1.1, 1.1)) * REG.vire * Math.sqrt(12 / Math.max(7, G.v)) * dt; G.yaw = clamp(G.yaw, -1.15, 1.15);
    // tangage : trop lent, l'avion ne porte plus et pique du nez
    const porte = doux(REG.vmin + .4, 9, G.v), tb = (iy > 0 ? iy * REG.monte * porte : iy * REG.pique) + REG.plane * (1 - Math.abs(iy)) - (1 - porte) * .42; G.vt += ((tb - G.tang) * 34 - G.vt * 9.5) * dt; G.tang += G.vt * dt;
    G.v += (-REG.pese * Math.sin(G.tang) - REG.frein[G.lieu] * (1 + Math.min(6, G.tour) * .17) * G.v * G.v - Math.abs(ix) * .4 - Math.max(0, G.v - 14.5) * (G.lieu ? .16 : .34)) * dt; G.v = clamp(G.v, 4, REG.vmax);
    // élan donné par l'air, qui s'éteint doucement
    let prise = 0; for (const c of monde.ici) for (const w of c.courants) { const t = (G.y - w.y) / w.h; if (t > -.12 && t < 1.05) { const u = clamp(t), d = Math.hypot(G.x - w.x - w.dx * u, G.z - w.z - w.dz * u), R = w.r * (.95 + .3 * u); if (d < R) { const f = (1 - doux(R * .55, R, d) * .6) * (1 - doux(.8, 1.05, t)); G.ey += REG.courant * f * dt; G.ex += w.dx / w.h * REG.courant * f * dt * .5; prise = Math.max(prise, f); w.prise = 1; if (!w.vu) { w.vu = true; zic.courant(); conf.jette(A.set(G.x, G.y - 1, G.z), 12, 4, ['#ffffff', '#bff5e2'], B.set(0, 9, -G.v * .8), .16, -2); } } } w.prise = Math.max(0, w.prise - dt * 1.2); w.m.material.uniforms.uPrise.value = w.prise; }
    G.prise = (G.prise || 0) + (prise - (G.prise || 0)) * lisse(dt, 6); G.v += prise * 1.5 * dt; const e = Math.exp(-dt * 1.15); G.ex *= e; G.ey = Math.min(13, G.ey * e);
    // tout près d'un anneau, l'air aide un peu à viser juste
    for (const c of monde.ici) for (const a of c.anneaux) { const dz = G.z - a.z; if (a.vu || dz < 0 || dz > 9) continue; const dx = a.x - G.x, dy = a.y - G.y, d = Math.hypot(dx, dy); if (d > .3 && d < a.r * 1.7) { G.x += dx / d * 1.1 * dt; G.y += dy / d * 1.1 * dt; } }
    // l'air file par les portes et entraîne l'avion vers l'ouverture : beaucoup au premier tour, moins ensuite
    if (!G.lieu) { const c = monde.lieu(G.z), dz = G.z - c.z1; if (dz > 0 && dz < 17) { monde.route(c.z1, A); const k = (G.tour ? .5 : 1) * doux(17, 9, dz), f = (d, m) => Math.sign(d) * Math.min(5, Math.max(0, Math.abs(d) - m) * 1.9) * k * dt; G.x += f(A.x - G.x, 1.8); G.y += f(A.y - G.y, 1.8); } }
    // le vent des bords ramène vers le large
    const bord = BORDS[G.lieu], dep = Math.abs(G.x) - bord; if (dep > 0) { G.ex -= Math.sign(G.x) * Math.min(1.6, dep / 9) * 34 * dt; if (dep > 2 && !G.bord) { G.bord = 1; zic.rafale(); } } else if (dep < -6) G.bord = 0;
    cap(D); G.x += (D.x * G.v + G.ex) * dt; G.y += (D.y * G.v + G.ey) * dt; G.z += D.z * G.v * dt; G.charge += (Math.abs(G.roul) * .6 + Math.max(0, G.vt) * .3 + G.prise * .7 - G.charge) * lisse(dt, 8);
  }
  const place = () => { EU.set(G.tang + G.ey * .016, -G.yaw, -G.roul); av.g.position.set(G.x, G.y, G.z); av.g.quaternion.setFromEuler(EU); };
  function contacts(dt) {
    if (G.abri > 0) { G.abri -= dt; return; } G.frot = Math.max(0, G.frot - dt * .8); EU.set(G.tang, -G.yaw, -G.roul); Q.setFromEuler(EU);
    for (const [px, py, pz, r] of av.points) {
      A.set(px, py, pz).applyQuaternion(Q); const x = G.x + A.x, y = G.y + A.y, z = G.z + A.z; if (monde.lieu(z).lieu && y < MER + .12) { zic.plouf(); G.plouf = 1; return heurte(N.set(0, 1, 0), 'eau'); }
      const d = monde.touche(x, y, z, r, N); if (d >= r) continue; cap(D); const face = D.dot(N); G.x += N.x * (r - d); G.y += N.y * (r - d); G.z += N.z * (r - d);
      if (face < -.62 || G.frot > .9 || G.v < 5.2) return heurte(N); if (face > -.02) { G.ey *= N.y < 0 ? .5 : 1; continue; }
      // on frôle : l'avion glisse le long de l'obstacle et perd un peu d'allure
      G.frot += .12 - face * .35; G.v *= 1 + face * .32; D.addScaledVector(N, -face * 1.25).normalize(); G.yaw = clamp(Math.atan2(D.x, -D.z), -1.15, 1.15); G.tang = Math.asin(clamp(D.y, -.95, .95)); G.vt = 0; G.vr += (px ? Math.sign(px) : N.x) * -face * 5; G.ex += N.x * 2.5; if (N.y < -.4) G.ey = Math.min(0, G.ey); if (T - (G.bruit || 0) > .12) { G.bruit = T; zic.frotte(-face); conf.jette(A.set(x, y, z), 3, 2.5, '#ffffff', B.set(N.x * 3, 1, -G.v * .5), .12); }
    }
  }
  function heurte(n, eau) { G.mode = 'choc'; G.mt = 0; G.serie = 0; G.vie--; G.secoue = 1; cap(D); const r = eau ? .12 : .42, f = D.dot(n); G.cx = (D.x - n.x * f * 1.6) * G.v * r; G.cy = eau ? 1.6 : (D.y - n.y * f * 1.6) * G.v * r + 2; G.cz = (D.z - n.z * f * 1.6) * G.v * r; G.ex = G.ey = 0; if (!eau) zic.choc(); conf.jette(A.set(G.x, G.y, G.z), eau ? 34 : 16, eau ? 5 : 4, eau ? ['#ffffff', '#bfeaf5', '#8fdcee'] : ['#ffffff', av.papier[1], av.papier[0]], B.set(0, eau ? 6 : 2, eau ? -4 : 2), eau ? .26 : .22, eau ? 13 : 5); dessine(); }
  function choc(dt) { // il tourbillonne et tombe comme une feuille
    G.mt += dt; if (G.plouf) { G.x += G.cx * dt; G.z += G.cz * dt; G.y += (MER + .1 + Math.sin(T * 3) * .06 - G.y) * lisse(dt, 5); G.roul += (.12 * Math.sin(T * 2) - G.roul) * lisse(dt, 4); G.tang += (.05 - G.tang) * lisse(dt, 5); G.cx *= 1 - dt * 2; G.cz *= 1 - dt * 2; }
    else { G.cy -= 11 * dt; const f = Math.exp(-dt * 1.4); G.cx *= f; G.cz *= f; G.cy = Math.max(-6, G.cy); G.x += G.cx * dt; G.y += G.cy * dt; G.z += G.cz * dt; G.pose ||= 0; if (!G.pose) { G.roul += dt * 9; G.tang += (.5 * Math.sin(G.mt * 9) - G.tang) * lisse(dt, 6); } const d = monde.touche(G.x, G.y, G.z, .42, N); if (d < .42) { G.x += N.x * (.42 - d); G.y += N.y * (.42 - d); G.z += N.z * (.42 - d); const v = G.cx * N.x + G.cy * N.y + G.cz * N.z; if (v < 0) { G.cx -= N.x * v * 1.3; G.cy -= N.y * v * 1.3; G.cz -= N.z * v * 1.3; } if (N.y > .5) { G.pose = 1; G.roul = Math.atan2(Math.sin(G.roul), Math.cos(G.roul)) * (1 - lisse(dt, 14)); G.tang *= 1 - lisse(dt, 14); } } if (G.y < MER + .1 && monde.lieu(G.z).lieu) { G.plouf = 1; zic.plouf(); } }
    if (G.vie <= 0) { if (G.mt > 1.5) fin(); } else if (G.mt > .95) { G.mode = 'souffle'; G.mt = 0; G.pose = 0; G.plouf = 0; G.x0 = G.x; G.y0 = G.y; G.z0 = G.z; G.r0 = Math.atan2(Math.sin(G.roul), Math.cos(G.roul)); G.t0 = G.tang; G.w0 = G.yaw; zic.rafale(); conf.jette(A.set(G.x, G.y - .5, G.z), 26, 5, ['#ffffff', '#bff5e2', '#9af0cf'], B.set(0, 7, 0), .2, -3); }
  }
  function souffler(dt) { // une rafale le ramasse et le remet sur la route
    const D0 = 1.55; G.mt += dt; const u = Math.min(1, G.mt / D0), e = u * u * (3 - 2 * u), z = G.z0 + 3 - e * 20, k = doux(0, .5, u); monde.route(z, A); monde.route(z - 1.5, B); G.x = G.x0 + (A.x - G.x0) * k; G.y = G.y0 + (A.y - G.y0) * k + Math.sin(k * PI) * .8; G.z = G.z0 + (z - G.z0) * k; const w = Math.atan2(B.x - A.x, 1.5), t = Math.atan2(B.y - A.y, 1.5); G.yaw = G.w0 + (w - G.w0) * k; G.tang = G.t0 + (t - G.t0) * k; G.roul = G.r0 * (1 - k) + Math.sin(u * PI) * .5; if (Math.random() < dt * 40) conf.jette(A.set(G.x, G.y, G.z), 1, 2, '#ffffff', B.set(0, 0, 2), .13, -1); if (u >= 1) { G.mode = 'vol'; G.v = 13; G.vr = G.vt = 0; G.abri = .25; G.ex = 0; G.ey = 1.5; G.ix = G.iy = 0; }
  }
  function passer(x0, y0, z0) { // anneaux franchis ou manqués
    for (const c of monde.ici) for (const a of c.anneaux) { if (a.vu || G.z > a.z || z0 < a.z) { if (!a.vu && G.z < a.z - 1.5) a.vu = 'non'; continue; } const u = (z0 - a.z) / Math.max(.001, z0 - G.z), d = Math.hypot(x0 + (G.x - x0) * u - a.x, y0 + (G.y - y0) * u - a.y); if (G.mode !== 'choc' && d < a.r + .55) { a.vu = 'oui'; G.anneaux++; G.serie++; G.bonus += 10 * Math.min(5, G.serie); G.v = Math.min(REG.vmax, G.v + REG.anneau); G.ey += REG.coup; zic.anneau(G.serie); conf.jette(A.set(a.x, a.y, a.z), 22, 6, [a.coul, '#ffffff', a.coul, av.papier[1]], B.set(0, 1, -G.v * .75), .24); dessine(); serEl.classList.remove('hop'); void serEl.offsetWidth; serEl.classList.add('hop'); } else { a.vu = 'non'; if (G.mode === 'vol') { G.serie = 0; dessine(); } } }
  }
  function update(dt) {
    G.t += dt; const { x, y, z } = G; if (G.mode === 'vol') { commandes(dt); voler(dt); contacts(dt); } else if (G.mode === 'choc') choc(dt); else souffler(dt); if (st !== 'play') return; passer(x, y, z); G.dist = Math.max(G.dist, -G.z - 5); monde.avancer(G.z);
    const c = monde.lieu(G.z); G.tour = c.tour; if (c.etape !== G.etape) { G.etape = c.etape; pop(LIEUX[c.lieu], 'gros'); zic.lieu(c.lieu); if (G.vie < REG.vies && (!c.tour || !c.lieu && c.tour !== 3 && c.tour < 5)) { G.vie++; dessine(); } } G.lieu = c.lieu; zic.regle(c.lieu, U.uNuit.value); sc.heure(c.h); zic.vent(G.mode === 'vol' ? G.v : 7, G.roul, G.prise || 0); const s = points(); if (s !== ecrit) { ecrit = s; scoreEl.textContent = nf(s); }
  }

  /* ── Image ── */
  const dirCam = V(0, 0, -1), camP = V(), but = V(), vise = V(), viseB = V(); let fov = 60, ini = false, tangue = 0;
  function animate(dt) {
    T += dt; const jeu = st !== 'intro' && st !== 'load', cam = sc.cam, debout = cam.aspect < 1;
    if (!jeu) { G.x = 1.6 + Math.sin(T * .5) * .5; G.y = 9 + Math.sin(T * .9) * .28; G.z = -15 + Math.sin(T * .37) * .5; G.yaw = -.5 + Math.sin(T * .5 + 1.2) * .16; G.roul = -.2 + Math.sin(T * .5 + .6) * .2; G.tang = .06 + Math.sin(T * .9 + 1) * .06; G.charge = .3; }
    place(); av.g.updateMatrixWorld(); av.tick(T, G.charge + Math.max(0, G.ey) * .02, clamp((G.v - 7) / 15)); av.bouts.forEach((b, i) => bouts[i].copy(b).applyMatrix4(av.g.matrixWorld)); sil.tick(dt, bouts, jeu && G.mode !== 'choc' ? clamp(Math.abs(G.roul) * .5 + (G.v - 13.5) * .05 + (G.prise || 0) * .5 + (G.mode === 'souffle' ? .6 : 0), 0, .75) : 0);
    // l'ombre juste dessous dit la hauteur
    const h = monde.dessous(G.x, G.y, G.z), e = G.y - h; ombre.position.set(G.x, h + .07, G.z); ombre.scale.set(.75 + e * .05, 1, .95 + e * .05); ombre.rotation.y = -G.yaw; ombre.material.uniforms.uA.value = (monde.lieu(G.z).lieu && h < MER + .5 ? .3 : .42) * clamp(1.15 - e / 26, .25, 1);
    // caméra : derrière l'avion, avec un léger retard
    if (jeu) {
      cap(D); if (G.mode !== 'vol') D.set(Math.sin(G.yaw) * .5, -.05, -1).normalize(); dirCam.lerp(D, lisse(dt, G.mode === 'vol' ? 4.2 : 2.5)).normalize(); const r = debout ? 7.4 : 6.2, v = clamp((G.v - 10) / 13); but.set(G.x - dirCam.x * r * .86, G.y - dirCam.y * r * .7 + (debout ? 2 : 1.65), G.z - dirCam.z * r - v * .7); if (T - (G.debut ?? -9) < 1.3) { const k = doux(0, 1.3, T - G.debut); camP.lerp(but, k * k * .5 + lisse(dt, 2)); } else { camP.x += (but.x - camP.x) * lisse(dt, 13); camP.y += (but.y - camP.y) * lisse(dt, 11); camP.z += (but.z - camP.z) * lisse(dt, G.mode === 'vol' ? 30 : 6); }
      for (let i = 0; i < 3; i++) { const d = monde.touche(camP.x, camP.y, camP.z, .55, N); if (d >= .55) break; camP.addScaledVector(N, Math.min(1.5, .55 - d)); } camP.y = Math.max(camP.y, monde.lieu(G.z).lieu ? MER + .7 : .7);
      viseB.set(G.x + dirCam.x * 9, G.y + dirCam.y * 9 + (debout ? .2 : .5), G.z + dirCam.z * 9); const f = (debout ? 74 : 60) + v * 9 + (G.prise || 0) * 3; fov += (f - fov) * lisse(dt, 3); tangue += (-G.roul * .14 * (G.mode === 'vol' ? 1 : 0) - tangue) * lisse(dt, 5); vise.lerp(viseB, T - (G.debut ?? -9) < 1.3 ? lisse(dt, 4) : lisse(dt, 18));
    } else { const a = Math.sin(T * .16) * .35; debout ? (camP.set(-1.4 + a, 9.4, -8.6), viseB.set(1.1, 7.2, -15), fov = 62) : (camP.set(-2.6 + a, 9.7, -9.4), viseB.set(-1.1, 8.1, -15.6), fov = 52); vise.copy(viseB); tangue = 0; }
    G.secoue = Math.max(0, (G.secoue || 0) - dt * 2.6); const s = G.secoue ** 2 * .22; cam.position.set(camP.x + Math.sin(T * 61) * s, camP.y + Math.sin(T * 73) * s, camP.z); cam.lookAt(vise); cam.rotateZ(tangue); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
    // anneaux : le prochain respire
    let n = 0, proche = null; for (const c of monde.ici) for (const a of c.anneaux) { if (n >= 70 || !jeu) break; a.i ??= G.num = (G.num ?? -1) + 1; if (!a.coul) a.coul = COULEURS[a.i % COULEURS.length]; if (!a.dir) { monde.route(a.z + 1, A); monde.route(a.z - 1, B); a.dir = B.sub(A).normalize().clone(); } if (a.vu) a.t += dt; if (a.vu === 'oui' && a.t > .45 || a.z > cam.position.z + 4) continue; if (!a.vu && !proche) proche = a; const p = a === proche ? 1 + .045 * Math.sin(T * 5) : 1, k = a.vu === 'oui' ? (1 + a.t * 2.2) * (1 - doux(.2, .45, a.t) * .98) : p; O.position.set(a.x, a.y, a.z); O.lookAt(a.x + a.dir.x, a.y + a.dir.y, a.z + a.dir.z); O.rotateZ(T * .35 + a.i); O.scale.setScalar(a.r * 1.08 * k); O.updateMatrix(); ann.setMatrixAt(n, O.matrix); ann.setColorAt(n, teinte(a.coul)); n++; } ann.count = n; ann.instanceMatrix.needsUpdate = true; if (ann.instanceColor) ann.instanceColor.needsUpdate = true;
    conf.tick(dt); const ici = monde.lieu(cam.position.z), ded = ici.lieu === 0 ? 1 : 0, bord = BORDS[monde.lieu(G.z).lieu]; nu.pous.uK.value += ((ded ? 1 : .35) - nu.pous.uK.value) * lisse(dt, 2); nu.trait.uDir.value.copy(dirCam); nu.trait.uK.value = jeu && G.mode === 'vol' ? clamp((G.v - 13) / 9) * .34 + (G.prise || 0) * .12 : 0; nu.raf.uBord.value = bord; nu.raf.uK.value += ((bord < 90 && !ded ? .8 : 0) - nu.raf.uK.value) * lisse(dt, 2); nu.raf.uX.value = G.x;
    monde.iles(cam.position.z, U); sc.tick(dt, av.g.position, ded, ici.lieu === 2 ? 0 : 1);
  }
  const teintes = {}, teinte = c => teintes[c] ||= new THREE.Color(c);
  function step(dt) { if (st === 'pause') return; if (st === 'play') update(dt); animate(dt); }
  function loop(t) { raf = requestAnimationFrame(loop); const raw = Math.min(.05, Math.max(0, (t - last) / 1000)); last = t; if (raw > .026) { step(raw / 2); step(raw / 2); } else step(raw); sc.R.render(sc.S, sc.cam);
    if (raw > .005 && raw < .05) { avg += (raw - avg) * .02; if (avg > .023 && ++lent > 80 && sc.R.getPixelRatio() > .8) { sc.R.setPixelRatio(Math.max(.75, sc.R.getPixelRatio() * .78)); lent = 0; } else if (avg < .02) lent = Math.max(0, lent - 1); } }

  const MAP = { ArrowLeft: 'L', KeyA: 'L', KeyQ: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', KeyZ: 'U', ArrowDown: 'D', KeyS: 'D' }, quitter = () => { if (over) return; over = true; done({ score: Math.max(record, st === 'pause' ? points() : 0) }); };
  const kd = e => {
    if (MAP[e.code]) { e.preventDefault(); if (st === 'play') held.add(MAP[e.code]); return; } if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } }
    else if (e.code === 'KeyR' && st === 'pause') begin(); else if (e.code === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (e.code === 'Escape') { if (st === 'play') pause(); else if (st !== 'load') quitter(); }
  }, ku = e => MAP[e.code] && held.delete(MAP[e.code]); addEventListener('keydown', kd); addEventListener('keyup', ku);
  // pilote de test : suit la route des anneaux
  const pilote = () => { const l = Math.max(6, G.v * .62); monde.route(G.z - l, A); G.ix = clamp((Math.atan2(A.x - G.x, l) - G.yaw) * 1.9 - G.vr * .06, -1, 1); const t = Math.atan2(A.y - G.y, l) - (G.ey / Math.max(8, G.v)); G.iy = clamp((t - REG.plane) / REG.monte, -1, 1); };
  return {
    bilan: () => ({ score: points() }), etat: () => st, pause, reprendre, sonNeuf() { zic.neuf(); },
    destroy() { dead = true; cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); zic.arrete(); sc?.destroy(); },
    dbg: { vis, held, manche, begin, step, REG, THREE, get G() { return G; }, get st() { return st; }, get sc() { return sc; }, get monde() { return monde; }, get av() { return av; }, camP, vise,
      stop() { cancelAnimationFrame(raf); }, go() { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }, rendre() { sc.R.render(sc.S, sc.cam); },
      // avance sans attendre ; vis.auto : le pilote de test conduit
      sim(s) { cancelAnimationFrame(raf); const cx = audio.ctx; audio.ctx = null; const cm = commandes; for (let i = 0; i < s * 60 && st === 'play'; i++) { if (vis.auto && G.mode === 'vol') { const l = G.ix, k = G.iy; pilote(); const f = lisse(1 / 60, 20); manche.x = manche.y = 0; vis.ix = (vis.ix || 0) + (G.ix - (vis.ix || 0)) * f; vis.iy = (vis.iy || 0) + (G.iy - (vis.iy || 0)) * f; G.ix = l; G.iy = k; const inv = v => Math.sign(v) * (Math.abs(v) ** .8 * .9 + .1); manche.x = inv(vis.ix); manche.y = -inv(vis.iy); } step(1 / 60); } audio.ctx = cx; sc.R.render(sc.S, sc.cam); return { st, t: +G.t.toFixed(1), x: +G.x.toFixed(1), y: +G.y.toFixed(1), z: +G.z.toFixed(1), v: +G.v.toFixed(1), score: points(), vie: G.vie, anneaux: G.anneaux, lieu: monde.lieu(G.z).nom }; } },
  };
}
