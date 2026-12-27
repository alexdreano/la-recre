// « Tralala » : les notes arrivent sur quatre pistes, on les joue en rythme. Un morceau au hasard à chaque partie, et on ne perd jamais.
import { audio, lire, ecrire } from './son.js';
import { E, bouton } from './cadre.js';
import { MORCEAUX, partition, temps, battement } from './morceaux.js';
import { Groupe } from './groupe.js';
import { THREE, creerScene, PISTES, X, LONG, TAILLE } from './scene.js';
import { Musicien } from './perso.js';

/* ── Réglages faciles à retoucher ── */
const APPROCHE = 1.75, LARGEUR = .17, PARFAIT = .065; // secondes de vol d'une note, tolérance, tolérance d'un « parfait »
const TOUCHES = [['KeyD', 'ArrowLeft'], ['KeyF', 'ArrowDown'], ['KeyJ', 'ArrowUp'], ['KeyK', 'ArrowRight']], NOMS = ['D', 'F', 'J', 'K'], VIT = (LONG - 4.2) / APPROCHE, ZF = LONG - 4.2;
const nf = v => Math.round(v).toLocaleString('fr-FR'), ETOILE = '<svg viewBox="0 0 24 24"><path d="M12 2.6l2.9 6 6.500.9-4.700 4.600 1.100 6.500L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.9z"/></svg>';

export function start(root, { best = 0, garder, tactile, done }) {
  const ui = E('jeu tralala', `<div class="tr-fil"><i></i></div><div class="tr-score"><b>0</b></div><div class="tr-serie"><b></b></div><div class="tr-pop"></div><div class="tr-touches">${tactile ? '' : NOMS.map((n, i) => `<kbd style="--c:${PISTES[i]}">${n}</kbd>`).join('')}</div><div class="panneau"></div><div class="charge">Un instant…</div>`); root.append(ui);
  const $ = s => ui.querySelector(s), panel = $('.panneau'), popEl = $('.tr-pop'), scEl = $('.tr-score b'), seEl = $('.tr-serie'), filEl = $('.tr-fil i'), kbd = [...$('.tr-touches').children];
  let sc, mus, grp = null, st = 'load', raf = 0, last = 0, dead = false, over = false, T = 0, record = best, m = null, sac = [], G = { N: [], t: 0 }, avg = .016, lent = 0, bat = -99, sco = 0; const tenu = [0, 0, 0, 0], vis = {}, setSt = s => { st = s; ui.dataset.st = s; };
  function tirer() { const f = new URLSearchParams(location.search).get('morceau'); if (f) return MORCEAUX.find(q => q.id === f) || MORCEAUX[0]; const av = m?.id || lire('tralala:dernier'); if (!sac.length) { sac = MORCEAUX.slice(); for (let i = sac.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[sac[i], sac[j]] = [sac[j], sac[i]]; } if (sac.at(-1).id === av) sac.reverse(); } const q = sac.pop(); ecrire('tralala:dernier', q.id); return q; }
  const musicien = () => { if (mus) sc.S.remove(mus.g); mus = new Musicien(); mus.g.scale.setScalar(5.2); mus.g.position.set(0, sc.estrade, sc.zMus); sc.S.add(mus.g); };
  setTimeout(() => { if (dead) return; try { sc = creerScene(root, tactile); m = tirer(); sc.ambiance(m.id, true); musicien(); intro(); $('.charge').remove(); last = performance.now(); raf = requestAnimationFrame(loop); } catch (e) { console.error(e); $('.charge').textContent = "Impossible d'afficher la 3D sur cet appareil."; } }, 30);

  /* ── Horloge : le morceau suit l'horloge du son ; si elle se fige, celle du système prend le relais ── */
  let lag = 0, vuA = -1, vuP = 0, avP = 0; const muet = () => performance.now() / 1000 - vuP > .25;
  const horloge = () => { const a = audio.now, p = performance.now() / 1000; if (a !== vuA) { vuA = a; vuP = p; } else if (muet()) lag += Math.min(.1, p - avP); avP = p; return a + lag; }, retard = () => Math.min(.25, audio.ctx?.outputLatency || 0);
  const instant = () => G.main ? G.t : G.va ? horloge() - G.t0 - retard() : G.gele;
  function lancerSon(de, av) { audio.unlock(); grp?.ouvrir(); G.t0 = horloge() + av - de; G.pas = m.T.findIndex(t => t >= de - .01); G.va = true; const q = m.T[4]; for (let i = 1; i <= Math.min(4, Math.round(av / q)); i++) audio.pluck(i === 1 ? 1568 : 1046, { vol: .22, at: av - i * q, bright: .8 }); }
  function geler() { G.gele = instant(); G.va = false; grp?.couper(.04); }

  function partir() {
    audio.unlock(); grp?.fermer(); if (st === 'end') { m = tirer(); sc.ambiance(m.id); musicien(); } for (const n of G.N) if (n.o) sc.rendre(n.o); audio.busy = true; grp = audio.ctx ? new Groupe(m) : null; const N = partition(m).map(n => ({ ...n })); G = { N, t: -3, gele: -3, pts: 0, serie: 0, max: 0, ok: 0, tot: N.length, i: 0, sec: -1, ener: 0 }; sco = 0; bat = -99; setSt('play'); panel.replaceChildren(); popEl.replaceChildren(); dire(m.nom, 'titre'); lancerSon(0, m.T[4] * 4 + .5);
  }
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Tralala</h2>${tactile ? '<p>Touche la couleur<br>quand la note arrive.</p>' : `<div class="cles">${NOMS.map((n, i) => `<kbd style="--c:${PISTES[i]}">${n}</kbd>`).join('')}</div>`}${record ? `<p class="record">Ton record : ${nf(record)}</p>` : ''}${boutons('Jouer')}`)); }
  function pause() { if (st !== 'play') return; geler(); setSt('pause'); lacher(); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); panel.replaceChildren(); lancerSon(G.gele, m.T[4] * 3); }
  function fin() {
    const p = G.ok / G.tot, n = p > .9 ? 3 : p > .65 ? 2 : 1, rec = G.pts > record && record > 0; record = Math.max(record, G.pts); garder(Math.round(record)); audio.busy = false; G.va = false; G.gele = G.t; setSt('end'); lacher(); sc.fete(1.4); mus.sauter(); audio.badge();
    panel.replaceChildren(E('carte', `<div class="et">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}" style="--d:${i * .22}s">${ETOILE}</i>`).join('')}</div><h2>${nf(G.pts)}</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${nf(record)}`}</p>${boutons('Rejouer', QUITTER)}`)); for (let i = 0; i < n; i++) audio.pluck([784, 988, 1318][i], { vol: .4, at: .3 + i * .22, bright: .8 });
  }

  /* ── Jeu ── */
  const mult = () => Math.min(4, 1 + Math.floor(G.serie / 10)); function dire(t, c = '') { popEl.replaceChildren(E('p ' + c, t)); }
  function serie() { const s = G.serie; if (s > 4) { seEl.firstChild.textContent = s; seEl.classList.add('on'); seEl.style.setProperty('--c', PISTES[(mult() + 3) % 4]); seEl.firstChild.getAnimations?.().forEach(a => a.cancel()); seEl.firstChild.animate([{ scale: 1.35 }, { scale: 1 }], { duration: 190, easing: 'cubic-bezier(.2,.8,.3,1)' }); } else seEl.classList.remove('on'); }
  function gagne(n, q) { n.fait = 1; n.tient = n.tenue > 0; G.ok++; G.serie++; G.max = Math.max(G.max, G.serie); G.pts += (q ? 70 : 100) * mult(); grp?.jouer(true); sc.touche(n.v, q, G.ener > .8); mus.gratter(n.v, !q); if (n.o) n.o.g.visible = false; serie(); if (G.serie % 25 === 0) { dire(`${G.serie} !`, 'gros'); sc.fete(.6); mus.sauter(); for (const [i, f] of [784, 988, 1175, 1568].entries()) audio.pluck(f, { vol: .2, at: i * .05, bright: .8 }); } }
  function rate(n) { n.fait = 1; n.perdu = true; G.serie = 0; grp?.jouer(false); serie(); }
  function appuyer(v) {
    tenu[v] = 1; kbd[v]?.classList.add('in'); sc?.appui(v, true); if (st !== 'play') return; const t = instant(); let b = null, d = LARGEUR; for (let i = G.i; i < G.N.length; i++) { const n = G.N[i], e = Math.abs(n.t - t); if (n.t > t + .3) break; if (!n.fait && n.v === v && e < d) { b = n; d = e; } } if (b) gagne(b, d < PARFAIT ? 0 : 1); else audio.noise({ dur: .03, vol: .05, type: 'bandpass', f: 900 });
  }
  function relacher(v) { tenu[v] = 0; kbd[v]?.classList.remove('in'); sc?.appui(v, false); for (const n of G.N) if (n.tient && n.v === v) { n.tient = false; if (n.t + n.tenue - G.t > .25) { grp?.jouer(false); n.perdu = true; } } }
  const lacher = () => { for (let v = 0; v < 4; v++) relacher(v); };

  function update(dt) {
    if (G.main) G.t += dt; else G.t = instant(); const t = G.t; if (G.va && grp) while (G.pas < m.pas && G.t0 + m.T[G.pas] < horloge() + .14) { const at = G.t0 + m.T[G.pas] - lag; if (at > audio.now - .03 && !muet()) grp.pas(G.pas, Math.max(at, audio.now)); G.pas++; }
    for (let i = G.i; i < G.N.length; i++) { const n = G.N[i]; if (n.t > t + .1) break; if (!n.fait && t - n.t > LARGEUR) rate(n); if (n.tient) { G.pts += dt * 120 * mult(); sc.tenir(n.v); if (t >= n.t + n.tenue) { n.tient = false; sc.onde(X(n.v), 0, PISTES[n.v], 2.2, .4); sc.confetti(X(n.v), .4, 0, '#fff1b8', 0, 7, -1); } } }
    while (G.i < G.N.length && G.N[G.i].fait && !G.N[G.i].tient && !G.N[G.i].o) G.i++;
    const b = m.B[Math.max(0, Math.floor(battement(m, t) / 4))]; if (b && t > 0 && b.k !== G.sec) { if (G.sec >= 0 && b.s.style === 'fete' && m.B[b.s.debut - 1]?.s.style !== 'fete') { sc.fete(.5); mus.sauter(); } G.sec = b.k; }
    G.ener += (Math.min(1, G.serie / 30) - G.ener) * (1 - Math.exp(-dt * 3)); if (t > m.duree + .4) return fin();
    sco += (G.pts - sco) * (1 - Math.exp(-dt * 12)); scEl.textContent = nf(sco); filEl.style.transform = `scaleX(${Math.max(0, Math.min(1, t / m.duree))})`;
  }
  // les notes à l'écran : elles jaillissent de l'estrade et glissent jusqu'aux cibles
  function notes(dt) {
    const t = G.t; for (let i = G.i; i < G.N.length; i++) {
      const n = G.N[i], d = n.t - t; if (d > APPROCHE) break; const finT = n.t + n.tenue - t; if ((n.fait && !n.perdu && !n.tient) || finT < -.35) { if (n.o) { sc.rendre(n.o); n.o = null; if (!n.fait) n.fait = 1; } continue; }
      const o = n.o ||= sc.note(n.v), u = 1 - d / APPROCHE, k = Math.min(1, u * 5), z = n.tient ? 0 : -d * VIT, r = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2, p = n.perdu ? Math.max(0, 1 - (t - n.t - (n.tenue ? 0 : LARGEUR)) * 5) : 1; o.g.visible = !n.tient && !(n.fait && !n.perdu); o.g.position.set(X(n.v), .04 + (1 - k) * .5, z); o.g.scale.setScalar(Math.max(.001, TAILLE * r * (n.perdu ? .8 * p + .001 : 1))); o.b.scale.setScalar(1 + .1 * Math.sin(T * 9 + i));
      if (n.tenue && p > 0) { const l = Math.max(.01, Math.min(ZF, finT * VIT) + Math.min(0, z)); const L = Math.min(ZF, finT * VIT) + z; o.t.visible = L > .05 && !(n.perdu && n.t < t - .3); o.t.position.set(X(n.v), .05, z); o.t.scale.set(.42 * TAILLE, 1, Math.max(.01, L)); const s = o.t.material.uniforms; s.l.value = Math.max(.01, L); s.on.value += ((n.tient ? 1 : 0) - s.on.value) * (1 - Math.exp(-dt * 14)); } else o.t.visible = false;
    }
  }
  function animer(dt) {
    T += dt; const jeu = st === 'play' || st === 'pause', bt = jeu ? battement(m, G.t) : T * 1.7, n = Math.floor(bt); if (n !== bat) { bat = n; if (!jeu || G.t > -.1) sc.temps(((n % 4) + 4) % 4 === 0); } const en = jeu ? G.ener : st === 'end' ? .9 : .5; if (jeu) notes(dt); else for (const q of G.N) if (q.o) { sc.rendre(q.o); q.o = null; }
    if (!jeu && Math.random() < dt * 3.2) mus.gratter(Math.random() * 4 | 0, false); mus.maj(dt, bt, en); const pas = jeu ? (m.T[Math.min(m.pas, Math.max(0, n * 4) + 4)] - m.T[Math.min(m.pas - 4, Math.max(0, n * 4))]) || m.T[4] : .5; sc.tick(dt, bt, jeu ? G.ener : .3, pas * VIT);
    const c = sc.cam, por = Math.max(0, 1.7 - c.aspect), debout = c.aspect < 1, b = debout ? st === 'intro' || st === 'end' ? { x: Math.sin(T * .25) * .4, y: 4.6, z: 2.5, a: 0, b: 2.6, c: -16.8, f: 56 } : { x: 0, y: tactile ? 8 : 7, z: tactile ? 11.6 : 9.5, a: 0, b: 1.6, c: -8, f: tactile ? 66 : 58 } : st === 'intro' ? { x: -2.1 + Math.sin(T * .25) * .4, y: 4.3, z: -3.6 + por * 4, a: -2.1, b: 5, c: -16.8, f: 48 } : st === 'end' ? { x: -2.2 + Math.sin(T * .3) * .5, y: 3.4, z: -4.2 + por * 4, a: -2.2, b: 5.2, c: -16.8, f: 48 } : { x: Math.sin(bt * Math.PI / 8) * .12, y: tactile ? 5 : 5.3, z: tactile ? 7.4 : 8.2, a: 0, b: tactile ? 1.75 : 1.5, c: -8, f: 52 }, q = c.u ||= { ...b }, k = 1 - Math.exp(-dt * 3.2); for (const i in b) q[i] += (b[i] - q[i]) * k; c.position.set(q.x, q.y, q.z); c.lookAt(q.a, q.b, q.c); const f = q.f - sc.U.uCoup.value * .35 * (jeu ? 1 : 0); if (Math.abs(c.fov - f) > .003) { c.fov = f; c.updateProjectionMatrix(); }
    if (kbd.length && jeu) for (let v = 0; v < 4; v++) { VP.set(X(v), 0, .95).project(c); kbd[v].style.left = (VP.x * 50 + 50) + '%'; kbd[v].style.top = (50 - VP.y * 50) + '%'; }
  }
  const VP = new THREE.Vector3();
  function step(dt) { if (st === 'pause') return; if (st === 'play') update(dt); animer(dt); }
  function loop(t) { raf = requestAnimationFrame(loop); const dt = Math.min(.05, Math.max(0, (t - last) / 1000)); last = t; step(dt); sc.rendu(); if (dt > .005 && dt < .05) { avg += (dt - avg) * .02; if (avg > .024 && ++lent > 90 && sc.R.getPixelRatio() > .8) { sc.R.setPixelRatio(Math.max(.75, sc.R.getPixelRatio() * .78)); sc.taille(); lent = 0; } } }

  const quitter = () => { if (over) return; over = true; grp?.fermer(); done({ score: Math.round(Math.max(record, G.pts || 0)) }); }, piste = c => TOUCHES.findIndex(q => q.includes(c));
  const kd = e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const c = e.code, v = piste(c); if (c === 'Space' || c.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return; if (v >= 0) return appuyer(v); if (c === 'Space' || c === 'Enter') { if (st === 'intro' || st === 'end') partir(); else if (st === 'pause') { audio.unlock(); reprendre(); } } else if (c === 'KeyR' && st === 'pause') partir(); else if (c === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (c === 'Escape') { if (st === 'play') pause(); else if (st !== 'load') quitter(); } }, ku = e => { const v = piste(e.code); if (v >= 0) relacher(v); }; addEventListener('keydown', kd); addEventListener('keyup', ku);
  return {
    bilan: () => ({ score: Math.round(G.pts), choix: m?.id }), etat: () => st, pause, reprendre, sonNeuf() { if (st !== 'play' && st !== 'pause') return; const t = instant(); grp = new Groupe(m); if (st === 'play') lancerSon(t, .3); },
    destroy() { dead = true; cancelAnimationFrame(raf); grp?.fermer(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); sc?.destroy(); },
    dbg: { vis, partir, appuyer, relacher, get G() { return G; }, get m() { return m; }, get sc() { return sc; }, get mus() { return mus; }, stop() { cancelAnimationFrame(raf); }, go() { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
      // avance sans le son ; jeu : part des notes jouées (0 à 1)
      sim(s, part = 1) { cancelAnimationFrame(raf); if (st === 'play') { G.main = true; grp?.couper(.01); grp = null; } for (let i = 0; i < s * 60 && st === 'play'; i++) { for (const n of G.N) if (n.t > G.t + .02) break; else if (!n.fait && (n.sort ??= Math.random()) < part) { appuyer(n.v); n.la = G.t + Math.max(.1, n.tenue + .02); } for (const n of G.N) if (n.la && G.t >= n.la) { n.la = 0; relacher(n.v); } step(1 / 60); } sc.rendu(); return { st, t: +G.t.toFixed(1), pts: Math.round(G.pts), ok: G.ok, tot: G.tot, max: G.max }; } } };
}
