// « But » : déroulement, gestes, caméra et tableau de bord. Le ballon est dans physique.js, les gardiens dans gardiens.js, la coupe et les défis dans defis.js.
import { THREE, V, U } from './formes.js';
import { E, bouton, tactile } from './cadre.js';
import { audio, lire, ecrire } from './son.js';
import { L, H, POINT, PAS, BALLES, SOLS, ballon, tir, pas, prevoir, passeSeaux, copie, borne, mel, alea } from './physique.js';
import { creerGardien, GARDIENS, NOMS, leurTir, creerGants, bougeGants, corpsGants } from './gardiens.js';
import { LIEUX, coupe, TOURS, verdict, defi, placeCible, corpsMur, reussi } from './defis.js';
import { creerScene } from './terrain.js';
import { creerCage } from './cage.js';
import { creerBallon } from './ballon.js';
import { creerBete, jeterBetes, releverBete } from './betes.js';
import { creerObjets } from './objets.js';
import { creerEffets } from './effets.js';
import { elan, etatTireur } from './tireurs.js';
import { creerMusique } from './musique.js';
import { volte } from '../../commun/rendu/camera.js';
import { creerFinesse } from '../../commun/rendu/finesse.js';
import { preparerMatieres } from '../../commun/rendu/preparer.js';

const nb = v => Math.round(v).toLocaleString('fr-FR'), tire = l => l[Math.random() * l.length | 0], graine = () => 1 + (Math.random() * 2e9 | 0), hyp = Math.hypot;
const BALLON = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#fff"/><path d="M16 9.500l6 4.400-2.300 7h-7.400l-2.300-7zM16 3v6M28 12l-6 2M23.500 26.500 19.700 21M8.500 26.500l3.800-5.500M4 12l6 2" fill="var(--ac,#ff5a4a)" stroke="var(--ac,#ff5a4a)" stroke-width="1.6" stroke-linejoin="round"/></svg>', FLAMME = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M17 2c1 6 8 9 8 17a9 9 0 0 1-18 0c0-4 2-6 4-9 0 3 1 4 2 5 1-5 0-9 4-13z" fill="#ff8a2a"/><path d="M16.500 14c.5 3.500 4 4.500 4 8.500a4.500 4.500 0 0 1-9 0c0-2.500 2-3.500 2.500-5 .5 1 1 1.500 1.500 2 .5-2 0-3.500 1-5.500z" fill="#ffe07a"/></svg>', GANT = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 27h14l1-9V8.500a2 2 0 0 0-4 0V6a2 2 0 0 0-4 0v-.500a2 2 0 0 0-4 0V8a2 2 0 0 0-4 0v8l-2-2a2.300 2.300 0 0 0-3.500 3z" fill="#3557e6" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.500 23.500h13" stroke="#fff" stroke-width="2.600"/></svg>';
const tete = nom => `<i class="tete" style="--i:${NOMS.indexOf(nom)}"></i>`;

export function start(scene, { best, garder, tactile: leger, done }) {
  const Q = new URLSearchParams(location.search), ui = E('jeu but', '<div class="charge">Le terrain se prépare…</div>'); ui.dataset.st = 'load'; scene.append(ui);
  const sc = creerScene(scene, leger), { S, cam } = sc, cage = creerCage(leger), ba = creerBallon(S, sc.lueur, leger), obj = creerObjets(S, leger), fx = creerEffets(S, leger), mus = creerMusique(); S.add(cage.g);
  const haut = E('bt-haut'), appel = E('bt-appel'), astuce = E('bt-astuce'), affiche = E('bt-affiche'), eclair = E('bt-eclair'), film = E('bt-film', '<span class="capsule">Ralenti</span>'), rideau = E('bt-rideau', `<span>${BALLON}</span>`), panneau = E('panneau'); ui.append(film, haut, appel, astuce, affiche, panneau, eclair, rideau);
  let st = 'load', ph = 'rien', tp = 0, T = 0, mode = 'coupe', C = null, F = null, D = null, G = null, bete = null, nomB = null, s2 = null, o2 = null, b = ballon(), record = best, coupes = +lire('but:coupes') || 0, demo = true, montre = { x: 0, y: 0, z: 10, cache: false }, joie = 0, res = null, lent = 1, lentT = 0, tour = 0, fini = false, gants = creerGants(), photo = null, cote = 1, choc = 0, garde = false, secoue = 0, dernierLieu = null, avant = [], perdu = false, suiteA = null;
  let depuis = 0; const setSt = v => { st = v; depuis = performance.now(); ui.dataset.st = v; }, setPh = v => { ph = v; tp = 0; ui.dataset.ph = v; }, vis = {};

  /* ── Bêtes : gardées d'une fois sur l'autre, trois au plus ── */
  const etable = new Map(); function prendre(nom) { if (bete) bete.g.visible = false; nomB = nom; if (!nom) { bete = null; return; } if (!etable.has(nom)) { if (etable.size > 2) { const [k, v] = [...etable].find(([k]) => k !== nom); v.jeter(); etable.delete(k); } const m = creerBete(nom, leger); S.add(m.g); etable.set(nom, m); } bete = etable.get(nom); bete.g.visible = true; bete.g.position.set(0, 0, 0); bete.g.rotation.set(0, 0, 0); for (const t of bete.trous || []) t.visible = true; }
  const gardien = (nom, n) => { prendre(nom); G = nom ? creerGardien(nom, n, graine()) : null; };

  /* ── Caméra : une place par moment, et des trajets souples ── */
  const cp = V(3, 1.6, 13), cl = V(0, 1, 0); let cf = 34, coupeCam = true, kv = 4.5, arc = 0;
  function place() {
    const a = cam.aspect, deb = a < 1, deg = v => Math.atan(v) * 360 / Math.PI, d = Math.sin(T * .23), e = Math.sin(T * .17 + 1);
    if (ph === 'ralenti') { const p = b.p, u = borne(1 - p[2] / 10); if (cote > 0) return [[Math.sign(photo.c[0] || 1) * -2.3, 1.15, -4.1], [p[0] * .75, p[1] * .6 + .4, p[2] * .6], deb ? 62 : 42]; const k = Math.sign(photo.c[0] || 1); return [[k * mel(3.6, 3.1, u), .5 + u * .35, mel(6.2, 3.3, u)], [p[0], p[1] * .8 + .2, p[2] - .5], deb ? 60 : 38]; }
    if (ph === 'trophee') return deb ? [[Math.sin(T * .3) * .8, 1.3, 13.6], [0, .1, 10], 46] : [[1.1 + Math.sin(T * .3) * .7, 1.05, 13.4], [-.85, .72, 10], 30];
    if (demo) return deb ? [[d * 1.6, 2.1 + e * .2, 16.6], [d * .2, -1.75, 0], Math.max(40, deg(.17 / a))] : [[1.5 + d * 1.4, 1.75 + e * .25, 14.4], [-2.15, 1.0, 0], 28];
    if (garde) { const x = gants.x * .1; return deb ? [[x * 1.4, 2.3, -13], [x * .5, .55, 4], Math.max(38, deg(.232 / a))] : [[x * 1.5, 1.95 + gants.y * .05, -11.5], [x * .6, 1.2, 3], Math.max(19, deg(.268 / a))]; }
    const vol = ph === 'vol' || ph === 'bilan', p = b.p, u = vol && p[2] < 9.8 ? borne(1 - Math.max(0, p[2]) / 10) : 0; return [[mel(0, p[0] * .12, u), mel(2.05, 1.8, u), mel(18.2, 15.4, u * .8)], [p[0] * .16 * u, mel(deb ? .9 : .8, 1.08, u), 0], deb ? Math.max(32, deg(.168 / a)) : 25.5];
  }
  let saut = false; function filme(dt) { const [p, l, f] = place(); if (volte(cp, cl, p, l)) coupeCam = true; const k = coupeCam ? 1 : 1 - Math.exp(-dt * kv); cp.lerp(V(...p), k); cl.lerp(V(...l), k); cf += (f - cf) * k; saut = coupeCam; coupeCam = false; arc *= Math.exp(-dt * 3.2); secoue *= Math.exp(-dt * 7); cam.position.copy(cp); cam.position.y += Math.max(0, arc) * 2.4 + Math.sin(T * 71) * secoue * .05; cam.position.x += Math.sin(T * 83) * secoue * .05; cam.lookAt(cl); if (Math.abs(cam.fov - cf) > .001) { cam.fov = cf; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); }

  /* ── Tableau de bord ── */
  const pts = (l, n, suite) => { const m = Math.max(n, l.length + (suite ? 1 : 0)), a = Math.max(0, m - n); return Array.from({ length: n }, (_, i) => { const v = l[i + a]; return `<i class="${v === undefined ? (i + a === l.length && suite ? 'ici' : '') : v ? 'oui' : 'non'}"></i>`; }).join(''); };
  function tableau() {
    if (demo) return haut.replaceChildren();
    if (mode === 'coupe') { const t = C.tours[C.i], n = Math.min(5, t.tirs), f = l => l.filter(Boolean).length; haut.innerHTML = `<div class="capsule bt-moi${garde ? '' : ' la'}">${BALLON}<b>${f(C.moi)}</b><span class="pts">${pts(C.moi, n, !garde && ph !== 'bilan')}</span></div><div class="capsule bt-eux${garde ? ' la' : ''}">${tete(t.gardien)}<b>${f(C.eux)}</b><span class="pts">${pts(C.eux, n, garde && ph !== 'bilan')}</span></div>`; }
    else haut.innerHTML = `<div class="capsule bt-vies" aria-label="${F.vies} essais">${[0, 1, 2].map(i => `<i class="${i < F.vies ? '' : 'vide'}">${BALLON}</i>`).join('')}</div><div class="capsule bt-score"><b>${nb(F.score)}</b></div>${F.mult > 1 ? `<div class="capsule bt-mult">${FLAMME}<b>×${String(F.mult).replace('.', ',')}</b></div>` : ''}`;
  }
  const dis = (mot, genre = '', plus = '') => { appel.replaceChildren(E('c ' + genre, `<span>${mot}</span>${plus ? `<small>${plus}</small>` : ''}`)); }, tait = () => appel.replaceChildren();
  let clefA = ''; const conseil = t => { if (t === clefA) return; clefA = t; astuce.replaceChildren(...(t ? [E('capsule', t)] : [])); };
  const vibre = v => { try { if (leger) navigator.vibrate?.(v); } catch { /* sans vibreur */ } };

  /* ── Changer de terrain derrière un rideau ── */
  let occupe = false; const attends = ms => vis.vite ? Promise.resolve() : new Promise(r => setTimeout(r, ms));
  async function rideauVers(lieu, nom, n, puis) {
    if (occupe) return; occupe = true; const change = lieu !== sc.nom; if (change) { rideau.classList.add('on'); await attends(430); }
    try { await sc.lieu(lieu); } catch (e) { console.error(e); }
    cage.style(lieu); cage.repos(); ba.couleur(sc.D.acc); obj.lieu(lieu); fx.vide(); gardien(nom, n); mus.air(lieu); coupeCam = change; puis(); filme(0); if (change) { dessine(0); await attends(60); dessine(0); rideau.classList.remove('on'); } occupe = false;
  }

  /* ── Avant un tir : le ballon revient au point ── */
  function poser(type = 'ballon') { b = ballon(type); ba.choisir(type); ba.oublier(); montre = { x: 0, y: 0, z: POINT, cache: false }; ba.g.scale.setScalar(1); }
  function monTour() { garde = false; sc.vers(false); cage.fond(1); obj.gants.visible = false; obj.bal.visible = false; res = null; joie = 0; if (bete) prendre(nomB); G?.neuf(); poser(D?.balle || 'ballon'); obj.poser(D); obj.vent(D?.vent || 0); fx.vent(D?.vent || 0); av.x = 0; av.y = 1; av.c = 0; av.f = -1; setPh('vise'); tableau(); tait(); arc = 0; kv = 4.5; conseil(aide()); }
  function leurTour() { garde = true; arc = 1; kv = 3.4; res = null; joie = 0; obj.poser(null); obj.vent(0); fx.vent(0); poser('ballon'); s2 = etatTireur(nomB); if (bete) { prendre(nomB); for (const t of bete.trous || []) t.visible = false; } const n = mode === 'coupe' ? C.tours[C.i].n + Math.max(0, C.eux.length - C.tours[C.i].tirs) * .4 : D.niv; o2 = leurTir(nomB, n, { g: graine() }); o2.n = n; gants = creerGants(); gants.y = gants.by = .72; obj.gants.visible = true; obj.bal.visible = false; setPh('elan'); tp = -.9; tableau(); tait(); conseil(leger ? 'Glisse tes gants devant le ballon' : 'Bouge tes gants : souris ou flèches'); setTimeout(() => { if (garde) { sc.vers(true); cage.fond(.14); } }, vis.vite ? 0 : 260); }
  let vuT = +lire('but:vu') || 0; const aide = () => D || vuT > 3 ? '' : geste(), geste = () => leger ? 'Pose ton doigt sur le ballon et trace ton tir' : 'Trace ton tir à la souris, ou flèches puis Espace';

  /* ── Coupe ── */
  function debutCoupe(garderTours) { mode = 'coupe'; demo = false; perdu = false; D = null; if (!garderTours || !C) { C = { tours: coupe(graine(), avant), i: 0 }; avant = C.tours.map(t => t.gardien); if (Q.get('gardien')) C.tours.forEach(t => t.gardien = Q.get('gardien')); if (Q.get('lieu')) C.tours.forEach(t => t.lieu = Q.get('lieu')); } setSt('play'); panneau.replaceChildren(); rencontre(); }
  function rencontre() { const t = C.tours[C.i]; C.moi = []; C.eux = []; garde = false; setPh('attente'); conseil(''); tait(); tableau(); rideauVers(t.lieu, t.gardien, t.n, () => { garde = false; sc.vers(false); cage.fond(1); obj.poser(null); obj.vent(0); fx.vent(0); obj.gants.visible = false; obj.bal.visible = false; obj.trophee(false); poser(); setPh('affiche'); joie = 0; tableau(); affiche.replaceChildren(E('fiche', `<div class="etapes">${C.tours.map((q, i) => `<span class="${i < C.i ? 'ok' : i === C.i ? 'ici' : ''}">${i < C.i ? '★' : ''}</span>`).join('')}</div><div class="duel">${tete(t.gardien)}<div><small>${t.nom}</small><strong>${GARDIENS[t.gardien]}</strong></div></div>`)); mus.appelle(); }); }

  /* ── Défis ── */
  function debutDefis() { mode = 'defis'; demo = false; perdu = false; F = { n: 0, vies: 3, score: 0, serie: 0, mult: 1, g: graine(), passes: 0 }; if (Q.get('defi')) F.n = +Q.get('defi'); setSt('play'); panneau.replaceChildren(); nouveauDefi(); }
  function nouveauDefi() { D = defi(F.n, F.g); if (Q.get('gardien') && D.gardien) D.gardien = Q.get('gardien'); if (Q.get('lieu')) D.lieu = Q.get('lieu'); setPh('attente'); tait(); conseil(''); rideauVers(D.lieu, D.gardien, D.niv, () => { obj.trophee(false); D.genre === 'garde' ? leurTour() : monTour(); dis(D.texte, 'petit', `Défi ${F.n + 1}`); if (D.genre !== 'garde') conseil(vuT > 3 ? '' : geste()); }); }

  /* ── Le tir ── */
  const av = { x: 0, y: 1, c: 0, f: -1, sens: 1, clavier: false }, tenues = new Set(); let trace = null;
  function tireMoi(cible, force, courbe) {
    if (ph !== 'vise') return; courbe = borne(courbe, -1.3, 1.3); force = borne(force, .08, 1.4); const c = [borne(cible[0], -4.6, 4.6), borne(cible[1] + Math.max(0, force - 1) * 1.7, .1, 4.4)]; photo = { c, force, courbe, G: G?.photo(), T, D: D && copie({ cibles: D.cibles, seaux: D.seaux, mur: D.mur }), type: b.type }; cote = Math.random() < .6 ? 1 : -1; lance(); vuT++; ecrire('but:vu', String(Math.min(9, vuT))); conseil(''); if (!demo) tait(); ba.trace.visible = ba.vise.visible = ba.anneau.visible = false; mus.tir(b.type, force); vibre(12); setPh('vol'); if (!demo) tableau();
  }
  function lance() { const { c, force, courbe, type } = photo; b = tir(type, c, force, courbe, 0); b.courbe = courbe; ba.oublier(); ba.tape(.5); fx.gerbe([0, 0, POINT], .5 + force * .7, sc.D.poudre, [0, .6]); }
  const plus = new THREE.Vector3(), rayon = new THREE.Raycaster(), plan = new THREE.Plane(); // un point de l'écran dans le plan z = z0
  const surPlan = (x, y, z0) => { rayon.setFromCamera({ x: x / ui.clientWidth * 2 - 1, y: 1 - y / ui.clientHeight * 2 }, cam); plan.set(V(0, 0, 1), -z0); return rayon.ray.intersectPlane(plan, plus) || plus.set(0, 1, z0); }, ecran = (x, y, z) => { const v = V(x, y, z).project(cam); return [(v.x + 1) / 2 * ui.clientWidth, (1 - v.y) / 2 * ui.clientHeight]; };
  // du geste au tir : où il finit (ou vers où il file), sa vitesse, et sa courbure
  function lisGeste(fin) {
    const g = trace.p, [bx, by] = ecran(0, .2, POINT), dx = bx - g[0][0], dy = by - g[0][1], a = g[0], z = g.at(-1); let vx = z[0] - a[0], vy = z[1] - a[1]; const lg = hyp(vx, vy), h = ui.clientHeight; if (lg < Math.max(16, h * .03) || vy > -h * .02) return null;
    const t0 = z[2] - 130; let i = g.length - 1; while (i > 0 && g[i][2] > t0) i--; let v = hyp(z[0] - g[i][0], z[1] - g[i][1]) / Math.max(12, z[2] - g[i][2]) * 1000; const vm = lg / Math.max(20, z[2] - a[2]) * 1000; v = Math.max(v * .75, vm) / (by - ecran(0, H, 0)[1]); const force = borne((v - 1) / 5.5, .1, 1.12); // vitesse en « trajets du ballon au but » par seconde
    const bas = by - ecran(0, .2, 0)[1], k = -vy / bas; if (k < 1.12) { const but = 1.05 + force * .62; const q = but / Math.max(k, .02); vx *= Math.min(q, 6); vy *= Math.min(q, 6); }
    const p = surPlan(bx + vx, by + vy, 0); let e = 0; for (const [x, y] of g) { const w = ((x - a[0]) * -(z[1] - a[1]) + (y - a[1]) * (z[0] - a[0])) / lg / lg; if (Math.abs(w) > Math.abs(e)) e = w; } e = -e; const c = Math.abs(e) < .025 ? 0 : borne((e - Math.sign(e) * .025) * 5.2, -1.2, 1.2); let y = p.y; if (y > H - .3 && y < H + 1.4) y = H - .3 + (y - H + .3) * .45; const x = Math.abs(p.x) > L - .25 && Math.abs(p.x) < L + 1 ? Math.sign(p.x) * (L - .25 + (Math.abs(p.x) - L + .25) * .5) : p.x;
    return { cible: [x, Math.max(.2, y)], force, courbe: c * (g.length > 3 ? 1 : 0), dx, dy };
  }
  const xy = e => { const r = ui.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e.timeStamp || performance.now()]; };
  let doigt = null, dG = null; ui.addEventListener('pointerdown', e => { if (st !== 'play' || e.target.closest('button,a')) return; audio.unlock(); if (['affiche', 'bilan', 'ralenti', 'trophee'].includes(ph)) return passe(); if (doigt !== null) return; doigt = e.pointerId; try { ui.setPointerCapture(e.pointerId); } catch { /* geste perdu */ } av.clavier = false; av.f = -1; if (ph === 'vise') trace = { p: [xy(e)] }; if (garde) guideGants(e, true); e.preventDefault(); });
  ui.addEventListener('pointermove', e => { if (st !== 'play') return; if (garde && (e.pointerType === 'mouse' || doigt === e.pointerId)) guideGants(e); if (!trace || e.pointerId !== doigt) return; const l = e.getCoalescedEvents?.() || []; for (const q of l.length ? l : [e]) { trace.p.push(xy(q)); } if (trace.p.length > 160) trace.p.splice(1, 1); });
  const leve = e => { if (e.pointerId !== doigt) return; doigt = null; if (trace && ph === 'vise' && e.type === 'pointerup') { trace.p.push([...xy(e).slice(0, 2), Math.min(e.timeStamp, trace.p.at(-1)[2] + 60)]); const g = lisGeste(true); if (g) tireMoi(g.cible, g.force, g.courbe); else if (trace.p.length > 1 || leger) conseil(leger ? 'Glisse ton doigt vers le but' : 'Garde le bouton appuyé et glisse vers le but'); } trace = null; ba.trace.visible = ba.vise.visible = false; };
  for (const n of ['pointerup', 'pointercancel']) ui.addEventListener(n, leve);
  function guideGants(e, neuf) { const [x, y] = xy(e), p = surPlan(x, y - (e.pointerType === 'mouse' ? 0 : ui.clientHeight * (cam.aspect < 1 ? .15 : .1)), .35), X = borne(p.x, -L, L), Y = borne(p.y, .2, H + .05); if (hyp(X - gants.x, Y - gants.y) > .95 && !gants.plonge) gants.plonge = .28; gants.bx = X; gants.by = Y; }

  /* ── Une image de jeu ── */
  const evs = []; let reste = 0;
  function calcule(dt, corps, extra) { reste += dt; let n = Math.min(60, Math.floor(reste / PAS)); reste -= n * PAS; if (reste > PAS) reste = 0; const M = { vent: [garde ? 0 : D?.vent || 0, 0], sol: SOLS[sc.nom], ev: evs }; while (n--) { T += PAS; extra(PAS); M.corps = corps(); pas(b, M); if (D?.seaux && !garde) passeSeaux(D.seaux, b, PAS, evs); if (D?.cibles && !garde) touchees(); if (b.p[2] < .6 && b.zp >= .6 && nomB === 'girafe' && !garde && G) { const x = b.p[0] - G.s.x; b.pont = b.p[1] < .75 && x > G.s.pied[0] && x < G.s.pied[1]; } b.zp = b.p[2]; } }
  function touchees() { for (const c of D.cibles) { if (c.touche) continue; const [x, y] = placeCible(c, T), d = hyp(b.p[0] - x, b.p[1] - y); if (b.p[2] < b.r + .02 && b.p[2] > -.35 && d < c.r + b.r * .55) { c.touche = 1; c.ou = [x, y]; c.d = d; evs.push({ t: 'cible', x, y, d, r: c.r }); } } }
  const ralentir = (k, t) => { lent = k; lentT = t; };
  function evenements(rejoue) {
    for (const e of evs) {
      if (e.t === 'sol' && e.f > .8) { fx.gerbe(b.p, Math.min(1, e.f * .14), sc.D.poudre); mus.sol(e.f, b.type, sc.nom); }
      if (e.t === 'poteau' || e.t === 'barre') { mus.poteau(e.f, e.t === 'barre', sc.nom); cage.tremble(borne(e.f / 9, .2, 1.2)); secoue = .8; ba.tape(.6); fx.eclat(b.p, ['#ffffff', '#ffe08a'], 12, .8); vibre(25); b.aPoteau = true; }
      if (e.t === 'arret' || e.t === 'mur') { mus.arret(e.f, garde ? 'gants' : e.t === 'mur' ? 'quille' : nomB); ba.tape(.7); fx.eclat(b.p, garde ? ['#a9b8ff', '#ffffff'] : ['#ffffff', '#fff0b0'], 10, .7); if (e.t === 'arret' && !garde) G.choque(e.id); if (e.t === 'mur') { const m = D?.mur?.find(q => Math.abs(q.x - b.p[0]) < .5); if (m) m.touche = 1; } secoue = Math.max(secoue, .35); vibre(18); }
      if (e.t === 'pris') { mus.pris(garde); if (!garde) G.choque(e.id); ba.tape(.5); vibre(30); }
      if (e.t === 'filet') { mus.filet(e.f); vibre(14); }
      if (e.t === 'seau') mus.seau(e.f); if (e.t === 'cible') { mus.cible(e.d < e.r * .4); fx.confettis([e.x, e.y, .1], 46, undefined, .8); fx.eclat([e.x, e.y, .1], ['#ffe08a', '#ffffff'], 16); ralentir(.35, .3); vibre(30); }
      if (e.t === 'but' && !garde && (!D || D.genre !== 'cibles' && D.genre !== 'seaux')) { fx.confettis([e.x, .3, -.6], demo ? 14 : 60); ralentir(.3, .5); }
    } if (!rejoue && !demo && !res) juge(); evs.length = 0;
  }

  /* ── Verdict d'un tir ── */
  function juge() {
    const p = b.p, v = b.v, dit = (ok, mot, bonus = 0) => { res = { ok, mot, bonus, t: 0 }; }; const beau = () => { const [x, y] = b.passe || [0, 0], B = []; if (Math.abs(x) > 1.85 && y > 1.45) B.push(['Pleine lucarne !', 50]); if (b.aPoteau) B.push(['Poteau rentrant !', 40]); if (b.pont) B.push(['Petit pont !', 60]); if (Math.abs(b.courbe) > .5) B.push(['Quel effet !', 30]); if (b.touche && !b.pont) B.push(['Ça passe !', 0]); return B; };
    if (garde) { if (b.but) dit(false, tire(['Ouille !', 'Raté !', 'Dedans…'])); else if (b.pris) dit(true, tire(['Bien attrapé !', 'Dans les gants !', 'Quel arrêt !'])); else if (b.touche && (v[2] > -1 || b.dehors)) dit(true, tire(['Arrêt !', 'Repoussé !', 'Bien joué !'])); else if (b.dehors) dit(true, 'À côté !'); else if (b.aPoteau && v[2] > 0) dit(true, 'Poteau !'); else if (b.t > 4) dit(true, 'Bien joué !'); }
    else if (D?.genre === 'cibles') { const c = D.cibles.find(c => c.touche); if (c) dit(true, c.d < c.r * .4 ? 'En plein cœur !' : 'Touché !', c.d < c.r * .4 ? 50 : 0); else if (b.but || b.dehors || b.pris || (b.touche || b.aPoteau) && v[2] > .5 || b.t > 3.6) dit(false, b.but ? 'But… mais à côté !' : 'Manqué !'); }
    else if (D?.genre === 'seaux') { const n = D.seaux.filter(q => q.tombe).length; if (n >= D.faut && b.t > .5) { b.att ??= b.t; if (b.t > b.att + .35) dit(true, n === D.seaux.length ? 'Tout par terre !' : 'Patatras !', n === D.seaux.length ? 50 : 0); } else if (b.t > 2.2 || b.dehors && b.t > 1.6 || b.pris || v[2] > .5 && b.t > 1.7) dit(false, n ? 'Presque !' : 'Manqué !'); }
    else if (b.but) { const B = beau(); dit(true, B[0]?.[0] || tire(['But !', 'But !', 'Et but !', 'Dedans !']), B.reduce((a, q) => a + q[1], 0)); }
    else if (b.pris) dit(false, nomB === 'pelican' ? 'Avalé !' : 'Arrêté !'); else if (b.dehors) dit(false, b.p[1] > H ? 'Au-dessus !' : 'À côté !'); else if (v[2] > -.4 && (b.touche || b.aPoteau || b.dernier) || b.t > 4.2) dit(false, b.touche ? 'Arrêté !' : b.dernier === 'mur' ? 'Dans le mur !' : b.aPoteau ? (b.cadre === 'barre' ? 'La barre !' : 'Poteau !') : 'Trop mou !');
    if (res) conclut();
  }
  function conclut() {
    let extra = ''; joie = garde ? (res.ok ? -1 : 1) : res.ok ? -1 : 1; if (mode === 'coupe') { (garde ? C.eux : C.moi).push(garde ? !res.ok : res.ok); } else { if (res.ok) { F.serie++; F.passes++; const g = Math.round((100 + res.bonus) * F.mult); F.score += g; extra = '+' + nb(g); F.mult = Math.min(5, 1 + Math.floor(F.serie / 3) * .5); if (D.genre === 'garde' && F.vies < 3) { F.vies++; extra += ' · un essai de plus'; } if (F.score > record) garder(F.score); } else { F.serie = 0; F.mult = 1; F.vies--; } F.n++; }
    dis(res.mot, res.ok ? 'bon' : 'non', extra); if (res.ok) { mus.but(res.bonus > 0 ? 2 : garde ? 0 : 1, F?.serie || 0); if (garde) fx.eclat([gants.x, gants.y, .5], ['#ffe08a', '#ffffff', '#ffb0a0'], 22); vibre([20, 40, 30]); } else mus.rate(); setPh('bilan'); tableau();
  }
  function passe() { if (ph === 'affiche') { affiche.replaceChildren(); setPh('attente'); monTour(); } else if (ph === 'bilan' && tp > .5) suite(true); else if (ph === 'ralenti') { film.classList.remove('on'); suite(true); } else if (ph === 'trophee' && tp > 1.5) finCoupe(true); }
  function suite(vite) {
    if (occupe) return; film.classList.remove('on'); if (!vite && ph === 'bilan' && res.ok && !garde && (res.bonus || mode === 'coupe' && verdict(C.moi, C.eux, C.tours[C.i].tirs) > 0) && !D?.seaux) return rejouer();
    if (mode === 'coupe') { const v = verdict(C.moi, C.eux, C.tours[C.i].tirs); if (v > 0) { C.i++; if (C.i > 3) return gagne(); avecMot('Gagné !', 'bon', () => rencontre()); return; } if (v < 0) return finCoupe(false); garde ? monTour() : leurTour(); }
    else if (F.vies <= 0) finDefis(); else nouveauDefi();
  }
  const avecMot = (mot, g, f) => { dis(mot, g, `${C.moi.filter(Boolean).length} – ${C.eux.filter(Boolean).length}`); mus.victoire(); setPh('attente'); fx.confettis([-2, .5, 2], 60); fx.confettis([2, .5, 2], 60); attends(1500).then(() => { if (st === 'play') f(); else suiteA = f; }); };
  function rejouer() { T = photo.T; if (G) G.remettre(photo.G); if (photo.D) Object.assign(D, copie(photo.D)); obj.poser(D); lance(); cage.repos(); coupeCam = true; kv = 9; joie = 0; tait(); setPh('ralenti'); film.classList.add('on'); reste = 0; }
  function gagne() { coupes++; ecrire('but:coupes', String(coupes)); garde = false; sc.vers(false); cage.fond(1); obj.gants.visible = false; obj.bal.visible = false; prendre(null); G = null; obj.poser(null); b.p = [0, -5, 0]; ba.maj(b, 0, cam, { montre: false }); obj.trophee(true, T); obj.tro.position.set(0, .06, 10); coupeCam = true; setPh('trophee'); tait(); haut.replaceChildren(); mus.air('coupe'); perdu = false; fini = true; }

  /* ── Fiches ── */
  const recs = () => `${record ? `<p class="record">Défis : ${nb(record)} points</p>` : ''}${coupes ? `<p class="record">${coupes} coupe${coupes > 1 ? 's' : ''} gagnée${coupes > 1 ? 's' : ''}</p>` : ''}`;
  function accueil() { setSt('intro'); demo = true; garde = false; D = null; tableau(); tait(); conseil(''); affiche.replaceChildren(); obj.trophee(false); const c = E('carte', `<h2>But</h2><p>Tire, brosse, marque. Puis enfile les gants !</p><dl>${leger ? '<dt>Tirer</dt><dd>trace le chemin du ballon</dd><dt>Garder</dt><dd>glisse tes gants</dd>' : '<dt>Souris</dt><dd>trace le chemin du ballon</dd><dt><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></dt><dd>viser, bouger les gants</dd><dt><kbd>Espace</kbd></dt><dd>doser le tir, plonger</dd>'}</dl>${recs()}<p class="go">${bouton('Space', 'La coupe', 'Espace', 1)}${bouton('KeyD', 'Les défis', 'D')}</p>`); panneau.replaceChildren(c); }
  function finCoupe(ok) { setSt('end'); film.classList.remove('on'); tait(); conseil(''); haut.replaceChildren(); perdu = !ok; fini = ok; const s = C.moi ? `${C.moi.filter(Boolean).length} – ${C.eux.filter(Boolean).length}` : ''; if (!ok) mus.defaite(); panneau.replaceChildren(E('carte', ok ? `<h2 class="phrase">La coupe est à toi !</h2>${coupes > 1 ? `<p class="record">${coupes} coupes gagnées</p>` : '<p class="record">Ta première coupe</p>'}<p class="go">${bouton('Space', 'Rejouer', 'Espace', 1)}${bouton('KeyD', 'Les défis', 'D')}${bouton('Escape', 'La Récré', 'Échap')}</p>` : `<h2 class="phrase">${C.tours[C.i].nom} perdu${C.i > 1 ? 'e' : ''}</h2><div class="res">${BALLON}<b>${s}</b>${tete(C.tours[C.i].gardien)}</div>${coupes ? `<p class="record">${coupes} coupe${coupes > 1 ? 's' : ''} gagnée${coupes > 1 ? 's' : ''}</p>` : ''}<p class="go">${bouton('Space', 'Revanche', 'Espace', 1)}${bouton('KeyR', 'Recommencer', 'R')}${bouton('KeyD', 'Les défis', 'D')}${bouton('Escape', 'La Récré', 'Échap')}</p>`)); }
  function finDefis() { setSt('end'); film.classList.remove('on'); tait(); conseil(''); haut.replaceChildren(); const neuf = F.score > record; if (neuf) record = F.score; garder(F.score); mus.defaite(neuf); if (neuf) { fx.confettis([-2, .5, 6], 80); fx.confettis([2, .5, 6], 80); } panneau.replaceChildren(E('carte', `<h2>${nb(F.score)}</h2><p>${F.passes} défi${F.passes > 1 ? 's' : ''} réussi${F.passes > 1 ? 's' : ''}</p><p class="record">${neuf ? 'Nouveau record !' : `Ton record : ${nb(record)}`}</p><p class="go">${bouton('Space', 'Rejouer', 'Espace', 1)}${bouton('KeyC', 'La coupe', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</p>`)); }
  function pause() { if (st !== 'play' || ph === 'rien') return; setSt('pause'); trace = null; doigt = null; tenues.clear(); av.f = -1; ba.trace.visible = ba.anneau.visible = false; mus.pause(true); panneau.replaceChildren(E('carte', `<h2>Pause</h2><p class="go">${bouton('Space', 'Reprendre', 'Espace', 1)}${bouton('KeyR', 'Recommencer', 'R')}${mode === 'coupe' ? bouton('KeyD', 'Les défis', 'D') : bouton('KeyC', 'La coupe', 'C')}${bouton('Escape', 'La Récré', 'Échap')}</p>`)); }
  function reprendre() { if (st !== 'pause') return; panneau.replaceChildren(); setSt('play'); mus.pause(false); const f = suiteA; suiteA = null; f?.(); }
  const partir = () => done({ score: mode === 'defis' && F ? F.score : 0 }), neuf = f => { mus.pause(false); suiteA = null; affiche.replaceChildren(); film.classList.remove('on'); obj.trophee(false); if (!bete && mode) prendre(null); f(); };

  /* ── Clavier ── */
  const FL = { ArrowLeft: 'g', ArrowRight: 'd', ArrowUp: 'h', ArrowDown: 'b' }, auClavier = e => {
    const k = e.code; if (FL[k] || k === 'Space') e.preventDefault(); if (e.repeat && k !== 'Escape' || occupe && st !== 'play') return;
    if (st === 'intro') { if (k === 'Space' || k === 'Enter') { audio.unlock(); neuf(() => debutCoupe()); } else if (k === 'KeyD') { audio.unlock(); neuf(debutDefis); } else if (k === 'Escape') partir(); return; }
    if (st === 'pause') { if (k === 'Space' || k === 'KeyP') reprendre(); else if (k === 'KeyR') neuf(mode === 'coupe' ? () => debutCoupe() : debutDefis); else if (k === 'KeyD') neuf(debutDefis); else if (k === 'KeyC') neuf(() => debutCoupe()); else if (k === 'Escape') partir(); return; }
    if (st === 'end') { if (performance.now() - depuis < 350 && !vis.vite) return; if (k === 'Space' || k === 'Enter') neuf(mode === 'coupe' ? () => debutCoupe(perdu) : debutDefis); else if (k === 'KeyR') neuf(mode === 'coupe' ? () => debutCoupe() : debutDefis); else if (k === 'KeyD') neuf(debutDefis); else if (k === 'KeyC') neuf(() => debutCoupe()); else if (k === 'Escape') partir(); return; }
    if (st !== 'play') return; if (k === 'Escape' || k === 'KeyP') return pause(); if (FL[k]) { tenues.add(FL[k]); av.clavier = true; }
    if (k === 'Space') { if (['affiche', 'bilan', 'ralenti', 'trophee'].includes(ph)) return passe(); av.clavier = true; if (ph === 'vise' && av.f < 0) { av.f = 0; av.c = 0; av.sens = 1; mus.dose(); } if (garde) gants.plonge = .34; }
  }, leveTouche = e => { if (FL[e.code]) tenues.delete(FL[e.code]); if (e.code === 'Space' && st === 'play' && ph === 'vise' && av.f >= 0) { const f = av.f; av.f = -1; tireMoi([av.x, av.y], Math.max(.12, f * 1.15), av.c); } };
  addEventListener('keydown', auClavier); addEventListener('keyup', leveTouche); addEventListener('blur', () => tenues.clear());
  const bez = V(), arcVise = () => { const P = [], a = V(0, .3, POINT), z = V(av.x, av.y, 0), m = Math.hypot(1, 0) * av.c * 2.1; for (let i = 0; i <= 14; i++) { const u = i / 14 * .97; bez.lerpVectors(a, z, u); bez.x += m * 4 * u * (1 - u) * .62; bez.y += .55 * 4 * u * (1 - u) * .5; P.push(bez.clone()); } return P; };
  function vise(dt) {
    const x = (tenues.has('d') ? 1 : 0) - (tenues.has('g') ? 1 : 0), y = (tenues.has('h') ? 1 : 0) - (tenues.has('b') ? 1 : 0); av.vx = mel(av.vx || 0, x, 1 - Math.exp(-dt * 14)); av.vy = mel(av.vy || 0, y, 1 - Math.exp(-dt * 14));
    if (trace) { const g = lisGeste(), P = trace.p, [bx, by] = ecran(0, .2, POINT), dx = bx - P[0][0], dy = by - P[0][1], pas = Math.max(1, Math.floor(P.length / 24)), W = []; for (let i = 0; i < P.length; i += pas) { rayon.setFromCamera({ x: (P[i][0] + dx) / ui.clientWidth * 2 - 1, y: 1 - (P[i][1] + dy) / ui.clientHeight * 2 }, cam); W.push(rayon.ray.at(6, V())); } ba.trace.scale.setScalar(1); if (W.length > 1 && W[0].distanceToSquared(W.at(-1)) > .0004) ba.tracer(W, cam); if (g) { ba.vise.visible = true; ba.vise.position.set(g.cible[0], g.cible[1], .1); ba.vise.material.uniforms.k.value = borne(g.force); } else ba.vise.visible = false; return; }
    if (!av.clavier) { ba.vise.visible = ba.trace.visible = ba.anneau.visible = false; return; }
    if (av.f < 0) { av.x = borne(av.x + av.vx * dt * 3.1, -L - .3, L + .3); av.y = borne(av.y + av.vy * dt * 2.3, .2, H + .3); av.c *= Math.exp(-dt * 8); } else { av.f += av.sens * dt * .95; if (av.f > 1) { av.f = 1; av.sens = -1; } if (av.f < .1 && av.sens < 0) av.sens = 1; av.c = borne(av.c + av.vx * dt * 1.9, -1.1, 1.1); }
    ba.vise.visible = true; ba.vise.position.set(av.x, av.y, .1); ba.vise.material.uniforms.k.value = Math.max(0, av.f); ba.anneau.visible = av.f >= 0; ba.anneau.material.uniforms.k.value = Math.max(0, av.f); ba.anneau.material.uniforms.co.value.set(av.f > .9 ? '#ff4a3a' : av.f > .5 ? '#7fe04a' : '#ffc23a'); ba.anneau.position.set(0, .13, POINT); if (av.f >= 0) ba.tracer(arcVise(), cam, .06); else ba.trace.visible = false;
  }

  function avance(dt0) {
    let dt = dt0; tp += dt0; if (lentT > 0) { lentT -= dt0; dt *= lent; } const c = G?.s, vol = () => [...(G ? G.corps() : []), ...(D?.mur ? corpsMur(D.mur, T, b.t) : [])], tick = q => G?.tick(q, b);
    if (ph === 'vise' || ph === 'affiche' || ph === 'attente' || ph === 'trophee' || ph === 'rien') { T += dt; if (!garde || ph !== 'attente') { let n = Math.max(1, Math.round(dt / .0084)); for (let i = 0; i < n; i++) G?.tick(dt / n, null); } }
    if (ph === 'vise') { if (!demo && !vis.robot) vise(dt0); if (demo && tp > 2.2 && st === 'intro') { const a = Math.random() * 2 - 1; tireMoi([a * 2.35, .25 + Math.random() * 1.7], .35 + Math.random() * .4, Math.random() * 1.6 - .8); } }
    if (ph === 'affiche' && tp > 2.6) passe();
    if (ph === 'vol') { calcule(dt, vol, tick); evenements(); if (demo && (b.t > 2.6 || b.but && b.t > 2)) monTourDemo(); }
    if (ph === 'ralenti') { const k = b.p[2] > 5 ? .75 : b.but ? .42 : .26; calcule(dt0 * k, vol, tick); evenements(true); if (b.but && (b.fin ??= tp) + 1.35 < tp || tp > 6) suite(true); }
    if (ph === 'elan') { T += dt; if (vis.robot) gants.bx = gants.by = 1; clavierGants(dt0); for (let i = 0; i < 4; i++) bougeGants(gants, dt / 4); const u = Math.max(0, tp / o2.elan); elan(nomB, bete, s2, Math.min(u, .999), T, o2, montre, obj.bal); if (tp > 0 && !o2.sif) { o2.sif = 1; mus.elan(nomB, o2.elan); } if (u >= 1) { b = tir('ballon', o2.cible, o2.force, o2.courbe, o2.depart || 0); b.courbe = o2.courbe; ba.tape(.5); fx.gerbe([o2.depart || 0, 0, POINT], .9, sc.D.poudre, [0, -.6]); mus.tir('ballon', o2.force); setPh('leurvol'); o2.u = 1; conseil(''); } }
    if (ph === 'leurvol' || garde && ph === 'bilan') { clavierGants(dt0); calcule(dt, () => corpsGants(gants, b), q => bougeGants(gants, q)); if (ph === 'leurvol') evenements(); else { const e2 = res; evenements(true); res = e2; } o2.u += dt / 1.2; elan(nomB, bete, s2, o2.u, T, o2, { x: 0 }, obj.bal); if (b.pris) { b.p[0] = gants.x; b.p[1] = gants.y; b.p[2] = mel(b.p[2], .47, .3); b.v = [0, 0, 0]; b.w = [0, 0, 0]; } }
    else if (ph === 'bilan') { calcule(dt, vol, tick); evenements(true); if (b.pris && G) suitGardien(); }
    if (ph === 'vol' || ph === 'ralenti') if (b.pris && G) suitGardien();
    if (nomB === 'herisson' && ph === 'bilan' && tp > .45 && G && !b.pris) { const s = G.s; s.vol = 1; s.boule = borne(1 - (tp - .45) * 5); s.rot += (Math.round(s.rot / 6.2832) * 6.2832 - s.rot) * Math.min(1, dt * 10); }
    if (ph === 'bilan' && st === 'play' && tp > (res.ok ? (res.bonus && !garde ? 1.25 : 1.6) : 1.5)) suite(false);
    if (ph === 'trophee') { if ((tp * 1.6 | 0) !== ((tp - dt0) * 1.6 | 0) && tp < 9) fx.confettis([Math.random() * 5 - 2.5, .3, 7 + Math.random() * 3], 34, undefined, 1.1); if (tp > 4.2 && st === 'play') finCoupe(true); }
    /* dessin des bêtes et du ballon */
    if (bete) { const bb = garde ? (ph === 'elan' ? null : { p: [-b.p[0] + 0, b.p[1], 10.8 - b.p[2]] }) : ph === 'vise' || ph === 'affiche' ? { p: [Math.sin(T * .5) * 2, .8, 12] } : b, s = garde ? s2 : G?.s; if (s) { if (garde && s.touche) s.touche = 0; bete.maj(s, dt || .001, T, { b: bb, joie: ph === 'bilan' || ph === 'attente' && garde ? joie : 0 }); } }
    obj.maj(dt, T, D, ph === 'vol' || ph === 'bilan' || ph === 'ralenti' ? b : null, ph === 'bilan' && !garde ? joie : 0); if (obj.gants.visible) obj.majGants(gants, dt0, b.pris && garde ? 1 : 0, garde && ph === 'bilan' && res?.ok ? 1 : 0); obj.trophee(ph === 'trophee' || fini && st === 'end' && mode === 'coupe', T);
    cage.anime(dt, T, ph === 'vise' || ph === 'elan' ? null : b); fx.maj(dt, cam); if (garde && ph === 'elan') { b.p = [montre.x, montre.y + b.r, montre.z]; }
    ba.maj(b, dt, cam, { montre: ph !== 'trophee' && !(st === 'end' && fini) && !(garde && ph === 'elan' && montre.cache) && !(b.pris === 'bec'), file: ph === 'vol' || ph === 'leurvol' || ph === 'ralenti' }); if (garde) ombreAnnonce();
  }
  // le ballon attrapé par une bête la suit
  function suitGardien() { const c = G.corps().find(c => c.id === b.pris); if (c) for (let i = 0; i < 3; i++) b.p[i] = mel(b.p[i], c.a[i], .2); }
  // quand on garde, un cercle annonce où le ballon va passer ; il s'efface à mesure que les tours avancent
  function ombreAnnonce() { const v = ph === 'leurvol' && !b.touche ? prevoir(b, .3, .8) : null, o = v ? borne(1.05 - o2.n * .13, 0, .9) : 0; ba.vise.visible = o > .05; if (o > .05) { ba.vise.position.set(borne(v.x, -L, L), borne(v.y, .2, H), .3); ba.vise.material.uniforms.k.value = .4; ba.vise.scale.setScalar(.8 + v.t * 1.4); } else ba.vise.scale.setScalar(1); }
  function clavierGants(dt) { const x = (tenues.has('g') ? 1 : 0) - (tenues.has('d') ? 1 : 0), y = (tenues.has('h') ? 1 : 0) - (tenues.has('b') ? 1 : 0); if (x || y) { const v = (gants.plonge > 0 ? 9 : 6) * dt; gants.bx = borne(gants.bx + x * v, -L, L); gants.by = borne(gants.by + y * v * .8, .2, H); } }
  const monTourDemo = () => { if (st !== 'intro' && st !== 'load') return; G?.neuf(); poser(); setPh('vise'); joie = 0; res = null; };

  /* ── Boucle ── */
  const finesse = creerFinesse(k => sc.affiner(k)); let der = 0, req = 0; function dessine(dt) { filme(dt); sc.anime(T + tour, dt, ph === 'trophee' ? 3.6 : garde ? cp.z * -1 + 13 : ph === 'ralenti' ? 9 : cp.distanceTo(V(0, 1, 0)) + 1.5, saut); sc.rendre(); }
  function boucle(t) { req = requestAnimationFrame(boucle); const brut = Math.max(0, (t - der) / 1000) || .016, dt = Math.min(.05, brut); der = t; if (vis.libre) return; if (st === 'pause') { tour += dt * .4; dessine(dt * .2); return; } if (!vis.fige) avance(dt); dessine(dt); finesse.image(t, !vis.fige && st !== 'load'); }
  const lieu0 = LIEUX.includes(Q.get('lieu')) ? Q.get('lieu') : tire(LIEUX), bete0 = NOMS.includes(Q.get('gardien')) ? Q.get('gardien') : tire(NOMS);
  const pret = (async () => { await sc.lieu(lieu0); cage.style(lieu0); ba.couleur(sc.D.acc); obj.lieu(lieu0); gardien(bete0, 1); mus.air(lieu0); poser(); setPh('vise'); avance(.016); sc.size(); dessine(0); preparerMatieres(sc.R, sc.S, sc.cam); ui.querySelector('.charge').remove(); accueil(); der = performance.now(); req = requestAnimationFrame(boucle); })().catch(e => { console.error(e); ui.querySelector('.charge').textContent = 'Le jeu n’a pas pu se lancer'; done.erreur; });

  /* ── Robot, pour les essais ── */
  let rb = 0; function robot(dt, a) { if (ph === 'vise' && tp > .5) { let c = [tire([-1, 1]) * (1.3 + Math.random() * .9), Math.random() * 1.5 + .3], k = Math.random() * 1.2 - .6; if (D?.cibles) { const q = D.cibles[0]; c = placeCible(q, T + .6); k = 0; } if (D?.seaux) { const q = tire(D.seaux.filter(q => !q.tombe)); c = [q.x, q.y + .2]; k = 0; } if (D?.mur && Math.abs(c[0]) < 2) k = Math.sign(c[0]) * .9; const e = (1 - a) * 1.4; tireMoi([c[0] + (Math.random() - .5) * e, c[1] + (Math.random() - .5) * e], .62, k); } if (ph === 'leurvol') { const v = prevoir(b, .35, a); if (v && b.t > .15) { gants.bx = v.x + (rb = rb || (Math.random() - .5) * (1 - a) * 2.4); gants.by = v.y; } } else rb = 0; }
  const attente = () => new Promise(r => setTimeout(r));
  return {
    etat: () => st, bilan: () => ({ choix: mode, score: mode === 'defis' && F ? F.score : undefined, gagne: mode === 'coupe' ? fini : undefined }), pause, reprendre, sonNeuf: () => mus.neuf(),
    destroy() { cancelAnimationFrame(req); removeEventListener('keydown', auClavier); removeEventListener('keyup', leveTouche); mus.destroy(); for (const m of etable.values()) m.jeter(); jeterBetes(); obj.destroy(); sc.destroy(); ui.remove(); },
    dbg: { lieux: LIEUX, async releve(lieu) { // pour la version Rust (outils/scene-test/vivant/relever.mjs) : ce qui est commun, puis un lieu à la fois
        await pret; cancelAnimationFrame(req); prendre(null); for (const m of etable.values()) m.jeter(); etable.clear(); obj.poser(null); const l = await sc.releve(lieu); if (lieu) return { scenes: { lieu: l.scene }, noms: { U, ...l.noms }, textures: { miroir: l.cibles }, cibles: l.cibles, plus: l.plus, serre: .003 };
        const k = { ballon: ba.releve(), fx: fx.releve(), cage: cage.releve(), objets: obj.releve() }, betes = {}, brutes = Object.values(k).flatMap(q => q.brutes); for (const n of NOMS) { const m = creerBete(n, leger), r = releverBete(m); S.add(m.g); betes[n] = r.noms; brutes.push(...r.brutes); }
        return { scenes: { lieu: S }, cameras: { cam }, noms: { U, ...l.noms, ballon: k.ballon.noms, fx: k.fx.noms, cage: k.cage.noms, objets: k.objets.noms, betes }, brutes, plus: { cage: k.cage.plus } }; },
      vis, sc, pret, ui, cage, ba, fx, obj, mus, ecran, tire: tireMoi, get ph() { return ph; }, get u() { return o2?.u || Math.max(0, tp / (o2?.elan || 1)); }, get D() { return D; }, get F() { return F; }, get C() { return C; }, get b() { return b; }, get G() { return G; }, get gants() { return gants; }, get bete() { return bete; }, set joie(v) { joie = v; }, get T() { return T; },
      // begin('coupe' ou 'defis', { tour, lieu, gardien, n }) ; sim(secondes, adresse de 0 à 1) avance sans attendre
      async begin(m = 'coupe', o = {}) { vis.vite = true; if (o.lieu) Q.set('lieu', o.lieu); if (o.gardien) Q.set('gardien', o.gardien); if (o.n != null) Q.set('defi', o.n); neuf(m === 'coupe' ? () => { debutCoupe(); } : debutDefis); while (occupe) await attente(); if (m === 'coupe' && o.tour) { C.i = o.tour; rencontre(); while (occupe) await attente(); } },
      garde() { affiche.replaceChildren(); leurTour(); },
      async sim(sec, a = .8, jusqua) { vis.vite = vis.robot = true; const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { if (st !== 'play') break; if (jusqua?.(ph, tp)) break; robot(1 / 60, a); avance(1 / 60); while (occupe) await attente(); if (i % 60 === 0) await attente(); } vis.robot = false; return { st, ph, score: F?.score, n: F?.n, vies: F?.vies, i: C?.i, moi: C?.moi?.length, eux: C?.eux?.length }; },
      go() { vis.fige = false; }, fige() { vis.fige = true; }, dessine: () => { coupeCam = true; dessine(.016); dessine(.016); }, avance },
  };
}
