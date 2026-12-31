// « Tralala » : les notes arrivent sur les quatre lames d'un grand marimba, on les joue en rythme. Un morceau au hasard à chaque partie, et on ne perd jamais.
import { audio, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { MORCEAUX, partition, battement, accordA } from './morceaux.js';
import { creerMusique } from './musique.js';
import { THREE, creerScene, PISTES, X, LONG, TAILLE } from './scene.js';
import { creerBete, ESPECES } from './betes.js';
import { creerGestes } from './gestes.js';
import { creerFinesse } from '../../commun/rendu/finesse.js';

/* ── Réglages faciles à retoucher ── */
const APPROCHE = 1.75, LARGEUR = .17, PARFAIT = .065; // secondes de vol d'une note, tolérance, tolérance d'un « parfait »
const TOUCHES = [['KeyD', 'ArrowLeft'], ['KeyF', 'ArrowDown'], ['KeyJ', 'ArrowUp'], ['KeyK', 'ArrowRight']], NOMS = ['D', 'F', 'J', 'K'], VIT = (LONG - 4.2) / APPROCHE, ZF = LONG - 4.2;
const nf = v => Math.round(v).toLocaleString('fr-FR'), P_ETOILE = 'M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.9z', ETOILE = `<svg viewBox="0 0 24 24"><path d="${P_ETOILE}"/></svg>`;
// icônes en relief du tableau de bord
const DEFS = '<svg class="tr-defs" width="0" height="0"><linearGradient id="tr-or" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff0a8"/><stop offset=".5" stop-color="#ffc93c"/><stop offset="1" stop-color="#f58a1f"/></linearGradient></svg>', I_POINTS = `<svg viewBox="0 0 24 24"><path d="${P_ETOILE}" fill="url(#tr-or)" stroke="#fff" stroke-width="1.700" stroke-linejoin="round"/></svg>`, I_NOTE = '<svg viewBox="0 0 24 24"><g stroke="#fff" stroke-width="1.600" stroke-linejoin="round" fill="var(--c)"><path d="M8.200 6.200 20 3.200v3.700L10.200 9.500v8h-2z"/><path d="M18 6h2v9.500h-2z" stroke="none"/><ellipse cx="7" cy="17.800" rx="3.500" ry="2.900"/><ellipse cx="16.800" cy="15.300" rx="3.500" ry="2.900"/></g></svg>';

export function start(root, { best = 0, garder, tactile, done }) {
  const ui = E('jeu tralala', `${DEFS}<div class="capsule tr-fil"><i></i></div><div class="capsule tr-score">${I_POINTS}<b>0</b></div><div class="capsule tr-serie">${I_NOTE}<b></b><em></em></div><div class="tr-pop"></div><div class="tr-touches">${tactile ? '' : NOMS.map((n, i) => `<kbd style="--c:${PISTES[i]}">${n}</kbd>`).join('')}</div><div class="panneau"></div><div class="charge">Un instant…</div>`); root.append(ui);
  const $ = s => ui.querySelector(s), panel = $('.panneau'), popEl = $('.tr-pop'), scEl = $('.tr-score b'), seEl = $('.tr-serie'), seB = $('.tr-serie b'), muEl = $('.tr-serie em'), filEl = $('.tr-fil i'), kbd = [...$('.tr-touches').children];
  const zik = creerMusique(); let sc, mus, ges, suivant = null, espece = '', attente = 0, st = 'load', raf = 0, last = 0, dead = false, over = false, T = 0, record = best, m = null, sac = [], G = { N: [], t: 0, ener: 0 }, bat = -99, sco = 0; const tenu = [0, 0, 0, 0], vis = {}, setSt = s => { st = s; ui.dataset.st = s; };
  function tirer() { const f = new URLSearchParams(location.search).get('morceau'); if (f) return MORCEAUX.find(q => q.id === f) || MORCEAUX[0]; const av = m?.id || lire('tralala:dernier'); if (!sac.length) { sac = MORCEAUX.slice(); for (let i = sac.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[sac[i], sac[j]] = [sac[j], sac[i]]; } if (sac.at(-1).id === av) sac.reverse(); } const q = sac.pop(); ecrire('tralala:dernier', q.id); return q; }
  // l'animal du jour, jamais deux fois le même de suite
  const musicien = () => { mus?.jeter(); const f = new URLSearchParams(location.search).get('animal'), L = Object.keys(ESPECES).filter(n => n !== (espece || lire('tralala:animal'))); espece = ESPECES[f] ? f : L[Math.random() * L.length | 0]; ecrire('tralala:animal', espece); mus = creerBete(espece, tactile); mus.g.scale.setScalar(2.12); mus.g.position.set(0, sc.estrade + 3.6, sc.zMus); sc.S.add(mus.g); ges = creerGestes(sc.marimba, mus); };
  setTimeout(() => { if (dead) return; try { sc = creerScene(root, tactile); m = tirer(); zik.charger(m.id); sc.ambiance(m.id, true); musicien(); intro(); $('.charge').remove(); last = performance.now(); raf = requestAnimationFrame(loop); } catch (e) { console.error(e); $('.charge').textContent = "Impossible d'afficher la 3D sur cet appareil."; } }, 30);

  /* ── Horloge : le morceau suit l'horloge du son ; si elle se fige, celle du système prend le relais ── */
  let lag = 0, vuA = -1, vuP = 0, avP = 0; const muet = () => performance.now() / 1000 - vuP > .25;
  const horloge = () => { const a = audio.now, p = performance.now() / 1000; if (a !== vuA) { vuA = a; vuP = p; } else if (muet()) lag += Math.min(.1, p - avP); avP = p; return a + lag; }, retard = () => Math.min(.25, audio.ctx?.outputLatency || 0);
  const instant = () => G.main ? G.t : G.va ? horloge() - G.t0 - retard() : G.gele;
  function lancerSon(de, av) { audio.unlock(); G.t0 = horloge() + av - de; G.va = true; const a = audio.now + av, q = m.T[4], n = Math.min(4, Math.round(av / q)); zik.lancer(m.id, de, a, 1, G.ener); if (audio.ctx) zik.compte(Array.from({ length: n }, (_, i) => a - (n - i) * q)); }
  function geler() { G.gele = instant(); G.va = false; if (audio.ctx) zik.couper(.04); }

  // on attend la musique (elle se charge pendant l'accueil) ; si le réseau ne répond pas, on joue sans l'orchestre
  function partir() {
    audio.unlock(); if (attente) return; const neuf = st === 'end' ? suivant : m; if (!zik.pret(neuf.id) && !vis.sec) { attente = 1; const b = panel.querySelector('.main'); if (b) b.textContent = 'Un instant…'; Promise.race([zik.charger(neuf.id), new Promise(r => setTimeout(r, 9000))]).then(() => { attente = 0; if (!dead && st !== 'play') debut(); }); return; } debut();
  }
  function debut() {
    if (st === 'end') { m = suivant; sc.ambiance(m.id); musicien(); } for (const n of G.N) if (n.o) sc.rendre(n.o); audio.busy = true; const N = partition(m).map(n => ({ ...n })); G = { N, t: -3, gele: -3, pts: 0, serie: 0, max: 0, ok: 0, tot: N.length, i: 0, sec: -1, ener: 0, vus: [] }; sco = 0; bat = -99; ges.morceau(m, N); zik.chauffer(N.flatMap(n => [n.n, ...(n.suite || []).map(q => q.n)])); setSt('play'); panel.replaceChildren(); popEl.replaceChildren(); dire(m.nom, 'titre'); lancerSon(0, m.T[4] * 4 + .5);
  }
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Tralala</h2>${tactile ? '<p>Touche la bonne lame<br>quand la note arrive.</p>' : `<p>Joue la bonne lame quand la note arrive.</p><div class="cles">${NOMS.map((n, i) => `<kbd style="--c:${PISTES[i]}">${n}</kbd>`).join('')}</div>`}${record ? `<p class="record">Ton record : ${nf(record)}</p>` : ''}${boutons('Jouer')}`)); }
  function pause() { if (st !== 'play') return; geler(); setSt('pause'); lacher(); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); panel.replaceChildren(); lancerSon(G.gele, m.T[4] * 3); }
  function fin() {
    const p = G.ok / G.tot, n = p > .9 ? 3 : p > .65 ? 2 : 1, rec = G.pts > record && record > 0; record = Math.max(record, G.pts); garder(Math.round(record)); audio.busy = false; G.va = false; G.gele = G.t; setSt('end'); lacher(); sc.fete(1.4); mus.sauter(); suivant = tirer(); zik.charger(suivant.id); const id = m.id, ac = accordA(m, m.pas - 1); if (audio.ctx) { setTimeout(() => { if (st === 'end' && !over && !dead) zik.lancer(id, 0, audio.now + .2, .5); }, 3600); }
    panel.replaceChildren(E('carte', `<div class="et">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}" style="--d:${i * .22}s">${ETOILE}</i>`).join('')}</div><h2>${nf(G.pts)}</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${nf(record)}`}</p>${boutons('Rejouer', QUITTER)}`)); for (let i = 0; i < n; i++) setTimeout(() => { if (st === 'end' && audio.ctx) zik.etoile(ac, i); }, 300 + i * 220);
  }

  /* ── Jeu ── */
  const mult = () => Math.min(4, 1 + Math.floor(G.serie / 10)); function dire(t, c = '') { popEl.replaceChildren(E('p ' + c, t)); }
  function serie() { const s = G.serie; if (s > 4) { seB.textContent = s; muEl.textContent = mult() > 1 ? `×${mult()}` : ''; seEl.classList.add('on'); seEl.style.setProperty('--c', PISTES[(mult() + 3) % 4]); seB.getAnimations?.().forEach(a => a.cancel()); seB.animate([{ scale: 1.35 }, { scale: 1 }], { duration: 190, easing: 'cubic-bezier(.2,.8,.3,1)' }); } else seEl.classList.remove('on'); }
  const pasA = t => { let a = 0, b = m.pas; while (b - a > 1) { const c = a + b >> 1; m.T[c] <= t ? a = c : b = c; } return a; }, grave = () => { const b = accordA(m, pasA(Math.max(0, G.t))).b; return 48 + (b > 6 ? b - 12 : b); }; // la basse de l'accord du moment
  function gagne(n, q) {
    n.fait = 1; n.tient = n.tenue > 0; G.ok++; G.serie++; G.max = Math.max(G.max, G.serie); G.pts += (q ? 70 : 100) * mult(); if (audio.ctx && !G.main) { zik.note(n.n, { vol: (q ? .82 : 1) * (n.deux ? .6 : 1), v: n.v }); for (const s of n.suite || []) zik.note(s.n, { vol: .7, v: n.v, t: zik.quand(s.t) }); }
    sc.touche(n.v, q, G.ener > .8); ges.joue(n, G.t); if (!q) mus.rire(.35); mus.chante(q ? .6 : 1); if (n.o) n.o.g.visible = false; serie(); if (G.serie % 25 === 0) { dire(`${G.serie} !`, 'gros'); sc.fete(.6); mus.sauter(); if (audio.ctx && !G.main) zik.monte(accordA(m, n.pas), 7, .3); }
  }
  function rate(n) { n.fait = 1; n.perdu = true; const s = G.serie; G.serie = 0; if (!n.deux && audio.ctx && !G.main) { if (G.t - (G.bouh ?? -9) > .5) { zik.rate(grave()); G.bouh = G.t; } } if (s > 2 || Math.random() < .4) mus.oups(); serie(); }
  function appuyer(v) {
    tenu[v] = 1; kbd[v]?.classList.add('in'); sc?.appui(v, true); if (st !== 'play') return; const t = instant(); let b = null, d = LARGEUR; for (let i = G.i; i < G.N.length; i++) { const n = G.N[i], e = Math.abs(n.t - t); if (n.t > t + .3) break; if (!n.fait && n.v === v && e < d) { b = n; d = e; } } if (b) gagne(b, d < PARFAIT ? 0 : 1); else if (audio.ctx) zik.vide(grave() + 12);
  }
  function relacher(v) { tenu[v] = 0; kbd[v]?.classList.remove('in'); sc?.appui(v, false); for (const n of G.N) if (n.tient && n.v === v) { n.tient = false; if (n.t + n.tenue - G.t > .25) n.perdu = true; } }
  const lacher = () => { for (let v = 0; v < 4; v++) relacher(v); };

  function update(dt) {
    // l'horloge du son avance par petits sauts : l'image la suit en douceur
    if (G.main) G.t += dt; else { const r = instant(), l = G.t + dt; G.t = Math.abs(l - r) > .05 ? r : l + (r - l) * .12; } const t = G.t;
    // la bande s'est décalée (son figé un moment, par exemple) : on la recale
    if (G.va && audio.ctx?.state === 'running' && !muet()) { const p = zik.position(), r = horloge() - G.t0; if (p !== null && r > 0 && r < m.duree && Math.abs(p - r) > .04) zik.lancer(m.id, r + .03, audio.now + .03, 1, G.ener); zik.eclat(Math.min(1, G.ener * 1.15)); }
    if (vis.auto) for (let i = G.i; i < G.N.length; i++) { const n = G.N[i]; if (n.t > instant() + .001) break; if (!n.fait && !n.vu) { n.vu = 1; appuyer(n.v); setTimeout(() => relacher(n.v), Math.max(70, n.tenue * 1000 + 30)); } }
    for (let i = G.i; i < G.N.length; i++) { const n = G.N[i]; if (n.t > t + .1) break; if (!n.fait && t - n.t > LARGEUR) rate(n); if (n.tient) { G.pts += dt * 120 * mult(); sc.tenir(n.v); rouler(n); if (t >= n.t + n.tenue) { n.tient = false; sc.onde(X(n.v), 0, PISTES[n.v], 1.15, .4, .36, n.v); sc.confetti(X(n.v), .4, 0, '#fff1b8', 0, 7, -1); } } }
    while (G.i < G.N.length && G.N[G.i].fait && !G.N[G.i].tient && !G.N[G.i].o) G.i++;
    const b = m.B[Math.max(0, Math.floor(battement(m, t) / 4))]; if (b && t > 0 && b.k !== G.sec) { if (G.sec >= 0 && b.s.style === 'fete' && m.B[b.s.debut - 1]?.s.style !== 'fete') { sc.fete(.5); mus.sauter(); } G.sec = b.k; }
    G.ener += (Math.min(1, G.serie / 30) - G.ener) * (1 - Math.exp(-dt * 3)); if (t > m.duree + .4) return fin();
    sco += (G.pts - sco) * (1 - Math.exp(-dt * 12)); scEl.textContent = nf(sco); filEl.style.setProperty('--reste', 100 - 100 * Math.max(0, Math.min(1, t / m.duree)) + '%');
  }
  // une note tenue : un roulement de maillets, calé sur les doubles croches, tant que l'enfant garde le doigt
  function rouler(n) { if (!audio.ctx || G.main || !G.va) return; n.rp ??= Math.max(n.pas + 1, pasA(G.t) + 1); while (m.T[n.rp] < G.t + .1 && m.T[n.rp] < n.t + n.tenue - .02) { const u = (m.T[n.rp] - n.t) / n.tenue; zik.note(n.n, { vol: .26 + .2 * Math.sin(u * Math.PI), t: zik.quand(m.T[n.rp]), v: n.v, doux: true }); n.rp++; } }
  // les notes à l'écran : elles jaillissent du marimba et glissent jusqu'aux cibles
  function notes(dt) {
    const t = G.t; for (let i = G.i; i < G.N.length; i++) {
      const n = G.N[i], d = n.t - t; if (d > APPROCHE) break; const finT = n.t + n.tenue - t; if ((n.fait && !n.perdu && !n.tient) || finT < -.35) { if (n.o) { sc.rendre(n.o); n.o = null; if (!n.fait) n.fait = 1; } continue; }
      const o = n.o ||= sc.note(n.v), u = 1 - d / APPROCHE, k = Math.min(1, u * 5), z = n.tient ? 0 : -d * VIT, r = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2, p = n.perdu ? Math.max(0, 1 - (t - n.t - (n.tenue ? 0 : LARGEUR)) * 5) : 1; o.g.visible = !n.tient && !(n.fait && !n.perdu); o.g.position.set(X(n.v), .22 + (1 - k) * 2.6 + .05 * Math.sin(T * 5 + i), z); o.g.rotation.set(.36 - (1 - k) * 1.2, 0, Math.sin(T * 2.4 + i * 1.7) * .06); o.g.scale.setScalar(Math.max(.001, TAILLE * r * (n.perdu ? .8 * p + .001 : 1))); 
      if (n.tenue && p > 0) { const l = Math.max(.01, Math.min(ZF, finT * VIT) + Math.min(0, z)); const L = Math.min(ZF, finT * VIT) + z; o.t.visible = L > .05 && !(n.perdu && n.t < t - .3); o.t.position.set(X(n.v), z > -.9 && z < .9 || n.tient ? .33 : .06, z); o.t.scale.set(.5 * TAILLE, 1, Math.max(.01, L)); const s = o.t.material.uniforms; s.l.value = Math.max(.01, L); s.on.value += ((n.tient ? 1 : 0) - s.on.value) * (1 - Math.exp(-dt * 14)); } else o.t.visible = false;
    }
  }
  function animer(dt) {
    T += dt; const jeu = st === 'play' || st === 'pause', bt = jeu ? battement(m, G.t) : T * 1.7, n = Math.floor(bt); if (n !== bat) { bat = n; if (!jeu || G.t > -.1) sc.temps(((n % 4) + 4) % 4 === 0); } const en = jeu ? G.ener : st === 'end' ? .9 : .5; if (jeu) notes(dt); else for (const q of G.N) if (q.o) { sc.rendre(q.o); q.o = null; }
    ges.tick(dt, jeu ? G.t : null, bt, en, jeu); const pas = jeu ? (m.T[Math.min(m.pas, Math.max(0, n * 4) + 4)] - m.T[Math.min(m.pas - 4, Math.max(0, n * 4))]) || m.T[4] : .5; sc.tick(dt, bt, jeu ? G.ener : st === 'end' ? .8 : .3, pas * VIT);
    const c = sc.cam, por = Math.max(0, 1.7 - c.aspect), debout = c.aspect < 1, b = debout ? st === 'intro' || st === 'end' ? { x: Math.sin(T * .25) * .4, y: 4.6, z: 2.5, a: 0, b: 2.6, c: -16.8, f: 56 } : { x: 0, y: tactile ? 8 : 7, z: tactile ? 11.6 : 9.5, a: 0, b: 2.7, c: -8, f: tactile ? 66 : 58 } : st === 'intro' ? { x: -2.1 + Math.sin(T * .25) * .4, y: 4.3, z: -3.6 + por * 4, a: -2.1, b: 5, c: -16.8, f: 48 } : st === 'end' ? { x: -2.2 + Math.sin(T * .3) * .5, y: 3.4, z: -4.2 + por * 4, a: -2.2, b: 5.2, c: -16.8, f: 48 } : { x: Math.sin(bt * Math.PI / 8) * .12, y: tactile ? 5 : 5.3, z: tactile ? 7.4 : 8.2, a: 0, b: tactile ? 1.75 : 1.5, c: -8, f: 52 }, q = c.u ||= { ...b }, k = 1 - Math.exp(-dt * 3.2); for (const i in b) q[i] += (b[i] - q[i]) * k; c.position.set(q.x, q.y, q.z); c.lookAt(q.a, q.b, q.c); const f = q.f - sc.U.uCoup.value * .35 * (jeu ? 1 : 0); if (Math.abs(c.fov - f) > .003) { c.fov = f; c.updateProjectionMatrix(); }
    if (kbd.length && jeu) for (let v = 0; v < 4; v++) { VP.set(X(v), 0, .95).project(c); kbd[v].style.left = (VP.x * 50 + 50) + '%'; kbd[v].style.top = (50 - VP.y * 50) + '%'; }
  }
  const VP = new THREE.Vector3();
  function step(dt) { if (st === 'pause') return; if (st === 'play') update(dt); animer(dt); }
  const finesse = creerFinesse(k => sc.affiner(k));
  function loop(t) { raf = requestAnimationFrame(loop); const dt = Math.min(.05, Math.max(0, (t - last) / 1000)); last = t; step(dt); sc.rendu(); finesse.image(t, st !== 'load' && st !== 'pause'); }

  const quitter = () => { if (over) return; over = true; zik.fermer(); done({ score: Math.round(Math.max(record, G.pts || 0)) }); }, piste = c => TOUCHES.findIndex(q => q.includes(c));
  const kd = e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const c = e.code, v = piste(c); if (c === 'Space' || c.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return; if (v >= 0) return appuyer(v); if (c === 'Space' || c === 'Enter') { if (st === 'intro' || st === 'end') partir(); else if (st === 'pause') { audio.unlock(); reprendre(); } } else if (c === 'KeyR' && st === 'pause') partir(); else if (c === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (c === 'Escape') { if (st === 'play') pause(); else if (st !== 'load') quitter(); } }, ku = e => { const v = piste(e.code); if (v >= 0) relacher(v); }; addEventListener('keydown', kd); addEventListener('keyup', ku);
  return {
    bilan: () => ({ score: Math.round(G.pts), choix: m?.id }), etat: () => st, pause, reprendre, sonNeuf() { if (st !== 'play' && st !== 'pause') return; const t = instant(); if (st === 'play') lancerSon(t, .3); },
    destroy() { dead = true; cancelAnimationFrame(raf); zik.fermer(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); sc?.destroy(); },
    dbg: { async releve() { // pour la version Rust : les six musiciens à la fois ; leur tête en boules, qu'on ne voit jamais, n'est pas gardée
        const r = await sc.releve(), betes = {}; mus.jeter(); for (const n in ESPECES) { const b = creerBete(n, tactile); b.g.scale.setScalar(2.12); b.g.position.set(0, sc.estrade + 3.6, sc.zMus); b.g.visible = false; const L = []; b.tete.traverse(o => { if (o.userData.bete?.vieux) L.push(o.userData.bete); }); for (const u of L) { u.vieux.removeFromParent(); u.vieux = null; } sc.S.add(b.g); betes[n] = { g: b.g, corps: b.corps, tete: b.tete, queue: b.queue, mains: b.mains.map(m => ({ bras: m.bras, main: m.main })) }; }
        return { ...r, noms: { ...r.noms, betes } }; },
      vis, begin: partir, partir, zik, instant, appuyer, relacher, get G() { return G; }, get m() { return m; }, get sc() { return sc; }, get mus() { return mus; }, stop() { cancelAnimationFrame(raf); }, go() { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
      // avance sans le son ; jeu : part des notes jouées (0 à 1)
      sim(s, part = 1) { cancelAnimationFrame(raf); if (st === 'play') { G.main = true; if (audio.ctx) zik.couper(.01); } for (let i = 0; i < s * 60 && st === 'play'; i++) { for (const n of G.N) if (n.t > G.t + .02) break; else if (!n.fait && (n.sort ??= Math.random()) < part) { appuyer(n.v); n.la = G.t + Math.max(.1, n.tenue + .02); } for (const n of G.N) if (n.la && G.t >= n.la) { n.la = 0; relacher(n.v); } step(1 / 60); } sc.rendu(); return { st, t: +G.t.toFixed(1), pts: Math.round(G.pts), ok: G.ok, tot: G.tot, max: G.max }; } } };
}
