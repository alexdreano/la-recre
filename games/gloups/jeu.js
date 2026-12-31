// « Gloups » : une chenille gourmande dans un potager. Les règles sont dans grille.js ; ici, l'affichage, le son et les commandes.
import { audio } from './son.js';
import { E, bouton } from './cadre.js';
import { creerPartie, GRAND, PETIT, REG, DIRS } from './grille.js';
import { THREE, creerScene } from './scene.js';
import { PI, C, clamp, pick, boule, verni } from './formes.js';
import { creerChenille, creerCocon, creerPapillon, PALETTES } from './chenille.js';
import { creerFruit, jeterFruit, creerObstacle, creerNectar, COUL } from './fruits.js';
import { creerMusique } from './musique.js';
import { creerFinesse } from '../../commun/rendu/finesse.js';
import { preparerMatieres } from '../../commun/rendu/preparer.js';

const nf = v => Math.round(v).toLocaleString('fr-FR'), lisse = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const PAP = '<svg viewBox="0 0 32 28" aria-hidden="true"><path d="M15 12C12 3 4 0 1.500 3 0 8 5 14 11 15 5 16 4 21 7 25c4 2 7-3 8-8zM17 12c3-9 11-12 13.500-9C32 8 27 14 21 15c6 1 7 6 4 10-4 2-7-3-8-8z"/><path class="c" d="M16 8v15"/></svg>';
const CHOC = { bord: 'Boing !', obstacle: 'Bonk !', queue: 'Aïe, ma queue !' }, MOT = { bord: "Le muret, lui, n'a pas bougé.", queue: "Une queue, ce n'est pas un fruit.", champignon: 'Le champignon était là avant.', caillou: 'Le caillou va très bien.', pot: 'Le pot de fleurs va très bien.', souche: "La souche n'a rien senti." };

export function start(root, { best = 0, garder, tactile, done }) {
  const ui = E('jeu gloups', `<div class="gl-voile"></div><div class="gl-score"><b>0</b><span></span></div><div class="gl-long"><b>4</b><span class="barre"><i></i></span>${PAP}</div><div class="gl-pops"></div><div class="panneau"></div><div class="charge">Un instant…</div>`);
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), pops = $('.gl-pops'), scoreEl = $('.gl-score b'), recEl = $('.gl-score span'), longEl = $('.gl-long b'), barre = $('.barre i'), jauge = $('.gl-long');
  let sc, st = 'load', raf = 0, last = 0, dead = false, over = false, record = best, T = 0, P, G, chen, pap, cocon, etoiles, vitrine; const vis = {};
  // V : ce qui n'existe qu'à l'écran
  let V = {}; const objets = new Map(), pal = () => { let p; do p = pick(PALETTES); while (p === V.pal); return p; };
  const setSt = s => { st = s; ui.dataset.st = s; }, musique = creerMusique(() => ({ mode: G?.mode, pas: P?.pas() ?? .2, tour: G?.tour ?? 0, joue: st === 'play' }));
  const X = x => x - (G.W - 1) / 2, Z = y => y - (G.H - 1) / 2, debout = () => sc.cam.aspect < 1;

  creerScene(root, tactile, ...((root.clientWidth || innerWidth) < (root.clientHeight || innerHeight) ? [PETIT, GRAND] : [GRAND, PETIT])).then(s => {
    if (dead) return s.destroy(); sc = s; chen = creerChenille(); pap = creerPapillon(); cocon = creerCocon(); sc.S.add(chen.g, pap.g, cocon);
    etoiles = new THREE.Group(); const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI + PI / 2, r = i % 2 ? .08 : .17; f.lineTo(Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.ExtrudeGeometry(f, { depth: .04, bevelSize: .015, bevelThickness: .015 }), m = verni({ color: '#ffd23e', emissive: '#ffa400', emissiveIntensity: .5 }); for (let i = 0; i < 5; i++) etoiles.add(new THREE.Mesh(g, m)); etoiles.visible = false; sc.S.add(etoiles);
    vitrine = new THREE.Group(); for (const [k, x, z, r] of [['fraise', -1.05, .75, .3], ['cerises', 1.15, .85, .2], ['pomme', 1.95, -.35, 0], ['poire', -1.9, -.5, .4]]) { const q = creerFruit(k); q.position.set(x, -.02, z); q.rotation.y = r; vitrine.add(q); } sc.S.add(vitrine);
    reset(); intro(); preparerMatieres(sc.R, sc.S, sc.cam); $('.charge').remove(); last = performance.now(); raf = requestAnimationFrame(loop);
  }).catch(e => { console.error(e); $('.charge').textContent = "Impossible d'afficher la 3D sur cet appareil."; });

  function reset() {
    for (const [o] of objets) enlever(o, true); P = creerPartie(...(debout() ? [PETIT, GRAND] : [GRAND, PETIT]), evenement); G = P.G; if (sc.jardin.W !== G.W) sc.jardiner(G.W, G.H);
    V = { pal: V.pal, dist: 0, bosses: [], dec: [0, 0], acide: 0, joie: 0, ko: 0, pique: 0, pousse: 1, attente: .75, fuite: 0, hoquet: 2 }; V.pal = pal(); chen.peint(V.pal); chen.g.visible = true; chen.tete.g.visible = true; chen.tete.face('ok'); pap.g.visible = cocon.visible = etoiles.visible = false; sc.ambiance(0, true); pops.replaceChildren(); dessine();
  }
  function dessine() {
    scoreEl.textContent = nf(G.score); recEl.textContent = record ? 'Record ' + nf(record) : ''; const vol = G.mode === 'papillon', n = G.corps.length + G.grandit; jauge.classList.toggle('vol', vol || G.mode === 'cocon'); longEl.textContent = vol || G.mode === 'ponte' ? '' : n;
    barre.style.width = 100 * (vol ? 1 - G.tm / REG.vol : G.mode === 'ponte' ? 0 : G.mode === 'cocon' ? 1 : clamp((n - 3) / (REG.but(G.tour) - 3), 0, 1)) + '%';
  }

  /* ── Fiches ── */
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Gloups</h2><p>Mange des fruits, grandis…<br>et deviens papillon !</p><dl>${tactile ? '<dt>Glisse le doigt</dt><dd>tourner</dd>' : '<dt><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></dt><dd>tourner</dd>'}</dl><ul class="gl-fruits"><li style="--c:#ffd23e">${ICO.etoile}+10, vite !</li><li style="--c:#8ea2ff">${ICO.myrtille}ralentit</li><li style="--c:#fff04a">${ICO.citron}raccourcit</li></ul>${record ? `<p class="record">Ton record : ${nf(record)}</p>` : ''}${boutons('Jouer')}`)); }
  function begin() { audio.unlock(); reset(); setSt('play'); panel.replaceChildren(); musique.jouer(); }
  function pause() { if (st !== 'play') return; setSt('pause'); musique.arreter(); G.file = []; panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); panel.replaceChildren(); musique.jouer(); V.attente = Math.max(V.attente, .25); last = performance.now(); }
  function fin() {
    const rec = G.score > record, m = G.mort; record = Math.max(record, G.score); garder(record); setSt('end'); const mot = MOT[m.c === 'obstacle' ? P.obstacle(m.x, m.y)?.k : m.c] ?? MOT.bord;
    panel.replaceChildren(E('carte', `<h2>${nf(G.score)}</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${nf(record)}`}</p><p>${mot}</p><p>${G.fruitsManges} fruit${G.fruitsManges > 1 ? 's' : ''}${G.metas ? `, ${G.metas} papillon${G.metas > 1 ? 's' : ''}` : ''}, longueur ${G.max}</p>${boutons('Rejouer', QUITTER)}`)); musique.fin(rec);
  }
  const VP = new THREE.Vector3(); function pop(t, x, z, c = '', y = 1.3) { VP.set(x, y, z).project(sc.cam); const e = E('p ' + c, t), w = ui.clientWidth, h = ui.clientHeight; e.style.left = clamp((VP.x + 1) / 2 * w, 70, w - 70) + 'px'; e.style.top = clamp((1 - VP.y) / 2 * h, 90, h - 40) + 'px'; pops.append(e); setTimeout(() => e.remove(), 1100); }

  /* ── Ce que racontent les règles ── */
  function evenement(nom, d) {
    if (!G) return; const h = G.corps[0] ?? [0, 0], hx = X(h[0]), hz = Z(h[1]);
    if (nom === 'virage') { musique.virage(); if (V.avant) { const q = chemin()(0); V.dec[0] += V.avant[0] - q[0]; V.dec[1] += V.avant[1] - q[1]; } }
    else if (nom === 'mange') {
      const f = d.f, k = f.k, c = COUL[k]; enlever(f, true); V.bosses.push({ s: -.1, c: C(c), f: k === 'etoile' ? 1.25 : 1 }); V.gloup = 1; sc.gicler(hx, .55, hz, 12, [c, c, '#ffffff'], { f: .9 }); musique.gloups();
      if (k === 'etoile') { V.joie = 1; musique.etoile(); sc.gicler(hx, .7, hz, 16, ['#ffd23e', '#fff', '#ff9a1f'], { f: 1.5, haut: 1.3 }); pop('+10', hx, hz, 'gros'); }
      else if (k === 'citron') { V.acide = 1; musique.acide(); pop(f.perdu ? 'Acide !' : '+3', hx, hz); } else if (k === 'myrtille') { musique.dodo(); pop('Tout doux…', hx, hz, 'doux'); } else pop('+1', hx, hz, 'petit'); dessine();
    }
    else if (nom === 'obstacle') musique.pousse(); else if (nom === 'dur') sc.gicler(X(d.x), .1, Z(d.y), 9, ['#7a4d36', '#8f5e42', '#6fbf4d'], { f: .6, haut: .7 });
    else if (nom === 'cocon') { V.bosses = []; musique.cocon(); cocon.position.set(hx, 0, hz); dessine(); }
    else if (nom === 'papillon') { V.vol = 0; sc.ambiance(G.tour); musique.papillon(); chen.g.visible = false; cocon.visible = false; pap.peint(V.pal); pap.g.visible = true; V.capP = PI / 2 - G.dir * PI / 2; const p = V.pal; sc.gicler(X(d.x), .9, Z(d.y), 70, ['#fff', p.a, p.pois, p.pompon, '#ffe6f5'], { f: 1.9, haut: 1.7, plat: .35, vie: 1.5, r: .085 }); pop('Papillon !', X(d.x), Z(d.y), 'gros'); dessine(); }
    else if (nom === 'nectarPris') { enlever(d, true); musique.nectar(); sc.gicler(X(d.x), 1.2, Z(d.y), 9, ['#ffd23e', '#fff', '#ff9ac8'], { f: .8, plat: .4 }); pop('+2', X(d.x), Z(d.y), 'petit', 1.8); dessine(); }
    else if (nom === 'naissance') { V.pal = pal(); chen.peint(V.pal); chen.g.visible = chen.tete.g.visible = true; V.pousse = 0; V.fuite = .001; V.avant = null; V.bosses = []; V.attente = .45; musique.naissance(); sc.gicler(X(d.x), .4, Z(d.y), 22, ['#fff', V.pal.a, V.pal.b], { f: 1, plat: .4 }); dessine(); }
    else if (nom === 'mort') { setSt('dying'); garder(G.score); musique.arreter(); musique.choc(d.c); V.ko = .001; sc.secoue(.12); chen.tete.face('ko'); if (d.c === 'queue') { const i = G.corps.findIndex(c => c[0] === d.x && c[1] === d.y); V.pique = Math.max(.5, i); } sc.gicler(X((h[0] + d.x) / 2), .6, Z((h[1] + d.y) / 2), 14, ['#fff', '#ffe08a'], { f: 1.2, plat: .5 }); pop(CHOC[d.c], hx, hz, 'gros'); }
  }

  /* ── Le chemin de la chenille : une courbe lissée qui passe par les cases ── */
  function chemin() {
    const d = DIRS[G.file[0] ?? G.dir], c = G.corps, pts = [[c[0][0] + d[0], c[0][1] + d[1]], ...c]; if (G.queue) pts.push(G.queue); const t0 = 2 - G.u, n = pts.length - 1, x0 = (G.W - 1) / 2, y0 = (G.H - 1) / 2;
    const L = t => { t = clamp(t, 0, n); const i = Math.min(n - 1, Math.floor(t)), f = t - i, a = pts[i], b = pts[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
    return s => { let x = 0, y = 0; for (const e of [-.42, -.21, 0, .21, .42]) { const p = L(t0 + s + e); x += p[0]; y += p[1]; } return [x / 5 - x0, y / 5 - y0]; };
  }
  const longueur = () => G.corps.length - 1 - (G.aGrandi && !G.queue ? 1 - G.u : 0);

  /* ── Fruits, obstacles et fleurs : un modèle par élément des règles ── */
  function enlever(o, net) { const m = objets.get(o); if (!m) return; objets.delete(o); if (net) { sc.S.remove(m); jeterFruit(m); } else partants.push({ m, t: 0 }); } const partants = [];
  function garnir(dt) {
    const present = new Set([...G.fruits, ...G.obst, ...G.nectars]); for (const [o] of [...objets]) if (!present.has(o)) enlever(o);
    for (const [l, cree] of [[G.fruits, o => creerFruit(o.k, o.special)], [G.obst, o => creerObstacle(o.k)], [G.nectars, creerNectar]]) for (const o of l) if (!objets.has(o)) { const m = cree(o); m.genre = l === G.fruits ? 'f' : l === G.obst ? 'o' : 'n'; m.a = Math.random() * 6; m.t = 0; objets.set(o, m); sc.S.add(m); m.scale.setScalar(.001); if (o.special) musique.bulle(); }
    for (const [o, m] of objets) {
      m.t += dt; m.position.set(X(o.x), 0, Z(o.y)); const ne = m.t < .45 ? 1 + 2.2 * (m.t / .45 - 1) ** 3 + 1.2 * (m.t / .45 - 1) ** 2 : 1;
      if (m.genre === 'f') { m.scale.setScalar(Math.max(.001, ne)); m.fruit.rotation.set(o.k === 'etoile' ? -.85 : o.k === 'pasteque' ? -.5 : 0, Math.sin(T * 1.3 + m.a) * .5, o.k === 'etoile' ? Math.sin(T * 3) * .3 : 0); m.fruit.position.y = .53 + Math.abs(Math.sin(T * 2.6 + m.a)) * (o.special ? .2 : .09); if (o.vie) { const r = 1 - o.t / o.vie; m.anneau.geometry.setDrawRange(0, Math.ceil(r * 40) * 6); m.anneau.scale.setScalar(1 + Math.sin(T * 5) * .05); if (r < .28) m.fruit.visible = Math.sin(T * 22) > -.35; } }
      else if (m.genre === 'o') { const u = o.dur ? 1 : 0; m.scale.setScalar(1); m.motte.scale.setScalar(clamp(m.t * 3, .01, 1) * (1 - .45 * (m.p ?? 0))); m.motte.position.x = o.dur ? 0 : Math.sin(T * 40) * .025; m.p = (m.p ?? 0); m.vp = (m.vp ?? 0) + ((u - m.p) * 190 - (m.vp ?? 0) * 13) * dt; m.p += m.vp * dt; const p = clamp(m.p, .001, 1.5); m.obj.scale.set(1.16 * (2 - p) * Math.min(1, p * 2), 1.16 * p, 1.16 * (2 - p) * Math.min(1, p * 2)); m.obj.visible = m.p > .03; if (o.bonk) { o.bonk = Math.max(0, o.bonk - dt * 1.5); m.obj.rotation.z = Math.sin(T * 26) * .22 * o.bonk; } }
      else { m.scale.setScalar(Math.max(.001, ne) * 1.25); m.position.y = 1.15 + Math.sin(T * 2.4 + m.a) * .13; m.rotation.set(.35, T * .8 + m.a, 0); }
    }
    for (const p of [...partants]) { p.t += dt; p.m.scale.multiplyScalar(Math.max(.001, 1 - dt * 12)); if (p.t > .3) { sc.S.remove(p.m); jeterFruit(p.m); partants.splice(partants.indexOf(p), 1); } }
  }

  function animate(dt) {
    T += dt; const fiche = st === 'intro', k = v => 1 - Math.exp(-dt * v); vitrine.visible = fiche; garnir(dt); for (const [, m] of objets) if (fiche) m.visible = false; else m.visible = true;
    const sys = chen.tete; let but;
    if (fiche) { // elle se dandine au milieu des fruits
      V.dist += dt * .5; const b = Math.max(0, Math.sin(T * 1.1)), P0 = s => [Math.sin(s * .85) * 1.15 + Math.sin(T * 1.4) * .06 * (1 - Math.min(1, s)), -s * .78 + .2]; sys.face(T % 6 > 4.4 ? 'joie' : 'ok'); chen.maj(dt, T, { P: P0, L: 5.4, dist: V.dist, bosses: V.bosses, dec: [0, 0], cap: Math.sin(T * .7) * .3 - .1, vers: .02, tz: Math.sin(T * 1.8) * .09, ry: Math.sin(T * .7 + 1) * .3, bouche: 0 }); if (T % 3 < dt) V.bosses.push({ s: -.2, c: C(pick(['#f4364c', '#ff9a5e', '#4a63e0'])), f: .8 });
      but = debout() ? { x: .5, y: 2.5, z: 9.5, a: 0, b: -.75, c: -1, f: 40 } : { x: -1.1, y: 2.05, z: 7.4, a: -1.75, b: 1.05, c: -1, f: 34 };
    } else {
      const Q = G.corps.length ? chemin() : null;
      if (Q) {
        const av = V.avant, q = Q(0); if (av && st === 'play') V.dist += Math.min(.4, Math.hypot(q[0] - av[0], q[1] - av[1])); V.avant = q; V.dec[0] *= 1 - k(20); V.dec[1] *= 1 - k(20); V.gloup = Math.max(0, (V.gloup || 0) - dt * 5); V.joie = Math.max(0, V.joie - dt * .9); V.acide = Math.max(0, V.acide - dt * 1.1); V.pousse = Math.min(1, V.pousse + dt * 2.2);
        let L = longueur() * lisse(V.pousse), bo = 0, ry = 0; const h = G.corps[0], d = DIRS[G.file[0] ?? G.dir]; let pres = 9, fp; for (const f of G.fruits) { const e = Math.hypot(X(f.x) - q[0], Z(f.y) - q[1]); if (e < pres) { pres = e; fp = f; } } if (fp) { const a = Math.atan2(X(fp.x) - q[0], Z(fp.y) - q[1]) - (chen.g.cap ?? 0), w = Math.atan2(Math.sin(a), Math.cos(a)); ry = clamp(w, -.55, .55); if (Math.abs(w) < .9) bo = clamp((2.3 - pres) / 1.2, 0, 1); }
        if (V.gloup) bo = 0; if (!V.ko) sys.face(V.acide > .1 ? 'acide' : V.joie > 0 ? 'joie' : G.lent > 0 ? 'dodo' : G.mode === 'chenille' && P.bloque(h[0] + d[0], h[1] + d[1]) ? 'peur' : 'ok'); let sx = 1 + V.gloup * .16 * Math.sin(V.gloup * PI), sy = 1;
        if (G.mode === 'cocon') { const u = G.tm; L *= 1 - lisse(u / 1.05); sys.face('joie'); const w = lisse((u - .75) / .5); cocon.visible = w > 0; const tr = u > 1.4 ? Math.sin(T * 34) * .07 * clamp((u - 1.4) / 1.1, 0, 1) : 0; cocon.scale.set(w * (1 + tr), w * (1 - tr * .7), w * (1 + tr)); cocon.rotation.set(tr, T * (3 - 2.6 * w), tr * 1.4); if (u < 1.2 && Math.random() < dt * 40) sc.gicler(cocon.position.x, .3, cocon.position.z, 1, '#ffffff', { f: .5, r: .04, plat: 2 }); chen.g.visible = u < 1.2; sx = 1 - .2 * w; }
        for (const b of [...V.bosses]) { b.s += dt * (6.5 + L * .28) * (G.lent ? .7 : 1); if (b.s > L + .5) { V.bosses.splice(V.bosses.indexOf(b), 1); const z = Q(L); sc.gicler(z[0], .3, z[1], 4, '#fff', { f: .4, r: .04 }); musique.bout(); } }
        if (V.ko) { V.ko += dt; if (V.ko > 1.2 && V.pique) V.pique = 0; if (G.mort.c === 'obstacle' && V.ko < .05) { const o = P.obstacle(G.mort.x, G.mort.y); if (o) o.bonk = 1; } if (st === 'end' && V.ko > V.hoquet + 2) { V.hoquet = V.ko; V.hic = 1; T > 0 && audio.tone({ f: 420, to: 900, type: 'triangle', dur: .07, vol: .07 }); } V.hic = Math.max(0, (V.hic || 0) - dt * 3.5); sy = 1 + Math.sin(V.hic * PI) * .22; }
        chen.maj(dt, T, { P: Q, L, dist: V.dist, bosses: V.bosses, dec: V.dec, bouche: bo, ry, sx, sy, sz: sx, acide: V.acide, ko: V.ko, pique: V.pique, vers: V.ko ? .45 : .3 });
        etoiles.visible = V.ko > .12; if (etoiles.visible) { const p = chen.tete.g.position; etoiles.position.set(p.x, p.y + .82, p.z); etoiles.children.forEach((e, i) => { const a = T * 3.4 + i / 5 * 2 * PI; e.position.set(Math.sin(a) * .66, Math.sin(a * 2 + i) * .07, Math.cos(a) * .66); e.rotation.y = -T * 4; e.scale.setScalar(lisse((V.ko - .12) * 5)); }); }
      }
      if (G.pap || V.fuite) { // le papillon ; après l'éclosion, il s'en va dans le ciel
        const p = G.pap, m = pap.g; if (p) { V.vol = Math.min(1, (V.vol || 0) + dt * 1.6); const y = G.mode === 'ponte' ? .9 : 1.45 + Math.sin(T * 4) * .16; m.position.set(X(p.x), .8 + (y - .8) * lisse(V.vol), Z(p.y)); if (Math.hypot(p.vx, p.vy) > 1) { const a = Math.atan2(p.vx, p.vy), e = Math.atan2(Math.sin(a - V.capP), Math.cos(a - V.capP)); V.capP += e * k(12); V.roul = (V.roul || 0) + (clamp(-e, -.6, .6) - (V.roul || 0)) * k(10); } m.rotation.set(-.12, V.capP, V.roul || 0, 'YXZ'); m.scale.setScalar(.25 + .75 * lisse(V.vol * 1.4)); }
        else { V.fuite += dt; m.position.y += dt * (2 + V.fuite * 7); m.position.x += dt * 2; m.position.z -= dt * 3; if (V.fuite > 2.2) { V.fuite = 0; m.visible = false; } } pap.maj(dt, T, G.mode === 'ponte' ? 1.3 : 1);
      }
      but = sc.vueJeu(); if (V.ko > .7 && st === 'end') { const p = chen.tete.g.position; but = debout() ? { x: p.x * .9, y: 6.6, z: p.z + 8.6, a: p.x, b: -1.7, c: p.z + .2, f: 40 } : { x: p.x - 1.2, y: 5, z: p.z + 7.6, a: p.x - 1.95, b: .5, c: p.z, f: 36 }; }
    }
    sc.camera(but, dt, st === 'end' ? 2.4 : 4.6); sc.tick(dt); ui.classList.toggle('lent', G.lent > 0 && st === 'play');
  }
  function step(dt) {
    if (debout() !== G.H > G.W) tourner(); if (st === 'pause') return sc.camera(sc.vueJeu(), dt); if (st === 'play') { if (V.attente > 0) V.attente -= dt; else { if (vis.auto) P.auto(); P.avance(dt); if (G.mode === 'papillon' || G.mode === 'ponte') dessine(); } }
    animate(dt); if (st === 'dying' && V.ko > 1.9) fin();
  }
  function tourner() { if (st === 'play') pause(); P.transpose(); sc.jardiner(G.W, G.H); V.avant = null; V.dec = [0, 0]; sc.coupe(); if (G.mode === 'cocon') cocon.position.set(X(G.corps[0][0]), 0, Z(G.corps[0][1])); animate(0); }
  const finesse = creerFinesse(k => sc.affiner(k));
  function loop(t) { raf = requestAnimationFrame(loop); const raw = Math.min(.05, Math.max(0, (t - last) / 1000)); last = t; step(raw); sc.R.render(sc.S, sc.cam);
    finesse.image(t, st !== 'load' && st !== 'pause'); }

  const MAP = { ArrowRight: 0, KeyD: 0, ArrowDown: 1, KeyS: 1, ArrowLeft: 2, KeyA: 2, ArrowUp: 3, KeyW: 3 }, quitter = () => { if (over) return; over = true; done({ score: Math.max(record, G.score) }); };
  const kd = e => {
    if (e.code in MAP) { e.preventDefault(); if (!e.repeat && st === 'play') P.tourne(MAP[e.code]); return; } if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } }
    else if (e.code === 'KeyR' && (st === 'pause' || st === 'end')) begin(); else if (e.code === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (e.code === 'Escape') { if (st === 'play') pause(); else if (['intro', 'pause', 'end'].includes(st)) quitter(); }
  }; addEventListener('keydown', kd);
  return {
    bilan: () => ({ score: G.score }), etat: () => st, pause, reprendre, sonNeuf() { musique.arreter(); if (st === 'play') musique.jouer(); },
    destroy() { dead = true; cancelAnimationFrame(raf); musique.arreter(); removeEventListener('keydown', kd); sc?.destroy(); },
    dbg: { async releve() { // pour la version Rust (outils/scene-test/vivant/relever.mjs)
        const r = await sc.releve(), { FRUITS } = await import('./grille.js'), F = {}, O = {}, tx = []; for (const k of [...FRUITS, 'citron', 'myrtille', 'etoile']) { const m = creerFruit(k, k === 'citron' || k === 'myrtille' || k === 'etoile'); F[k] = { g: m, fruit: m.fruit, anneau: m.anneau }; } for (const k of ['champignon', 'caillou', 'pot', 'souche']) { const m = creerObstacle(k); O[k] = { g: m, obj: m.obj, motte: m.motte }; }
        for (const [o, m] of objets) sc.S.remove(m); const nect = ['#ff7ab8', '#ff9a5c', '#9a7cff', '#5cc8ff', '#ffffff'].map(c => { const g = creerNectar(); g.children[0].material.color.set(c); return g; }); for (const p of PALETTES) { pap.peint(p); tx.push(pap.matA[0].map, pap.matA[1].map); } for (const n of [...Object.values(F), ...Object.values(O)].map(x => x.g).concat(nect)) { n.visible = false; sc.S.add(n); } chen.g.visible = true;
        return { ...r, textures: { ailes: tx }, noms: { ...r.noms, chen: { g: chen.g, tete: chen.tete.noeuds, tm: chen.tete.mats, lots: chen.lots, m: chen.mats }, pap: { g: pap.g, tete: pap.tete.noeuds, tm: pap.tete.mats, ailes: pap.ailes, matA: pap.matA, m: pap.mats }, cocon, etoiles, vitrine, F, O, nect } }; },
      vis, begin, evenement, get G() { return G; }, get P() { return P; }, get V() { return V; }, get st() { return st; }, get sc() { return sc; }, get chen() { return chen; }, stop() { cancelAnimationFrame(raf); }, go() { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
      sim(s, jusque) { cancelAnimationFrame(raf); const cx = audio.ctx; audio.ctx = null; for (let i = 0; i < s * 60 && ['play', 'dying'].includes(st) && !jusque?.(G); i++) step(1 / 60); audio.ctx = cx; sc.R.render(sc.S, sc.cam); return { st, t: +G.t.toFixed(1), mode: G.mode, score: G.score, long: G.corps.length, tour: G.tour, obst: G.obst.length, mort: G.mort?.c }; } },
  };
}
const ICO = {
  etoile: '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.600 7.200.8-5.400 4.800 1.500 7.100L12 17.700l-6.300 3.600 1.500-7.100L1.800 9.400 9 8.600z"/></svg>', myrtille: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="9"/><path d="M12 6l1.500 2.500 3-.5-1.500 2.500 1.500 2.500-3-.5L12 15l-1.500-2.500-3 .5L9 10.500 7.500 8l3 .5z" fill="#24307a"/></svg>', citron: '<svg viewBox="0 0 24 24"><path d="M2 17c0-2 1-2 1.500-4C5 7 11 3 17 4.500c2 .5 2.500-.8 4-.5 1.300 1.500-.2 2 .3 4C22 14 18 20 12 20.500c-2 .2-2.500 1.500-4.500 1.200C5.500 21.500 2 19 2 17z"/></svg>',
};
