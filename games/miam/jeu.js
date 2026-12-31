// « Miam » : des crêpes et des pizzas de plus en plus folles, à préparer avant que l'animal ait trop faim.
import { audio } from './son.js';
import { E, bouton } from './cadre.js';
import { THREE, PI, V, rnd, borne, doux, vers, tire, melange } from './formes.js';
import { creerCuisine, FOUR } from './cuisine.js';
import { Plat, R, creme } from './plat.js';
import { G as GARN, forme, CLES } from './garnitures.js';
import { creerBete, ESPECES } from './betes.js';
import { creerGestes } from './gestes.js';
import { recette } from './recettes.js';
import { creerMusique, B } from './musique.js';
import { creerFinesse } from '../../commun/rendu/finesse.js';
import { preparerMatieres } from '../../commun/rendu/preparer.js';

const COEURS = 3, nf = v => Math.round(v).toLocaleString('fr-FR');
const COEUR = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.5 2.5 12 2.5 8.3A5 5 0 0 1 12 6a5 5 0 0 1 9.500 2.3C21.500 12 19 15.500 12 21z"/><path class="b" d="M5.300 8.600a2.600 2.600 0 0 1 2.300-2.500"/></svg>', ETOILE = c => `<svg viewBox="0 0 24 24" class="${c}"><path d="M12 2l3 6.600 7.200.8-5.400 4.900 1.500 7.100L12 17.800l-6.300 3.600 1.500-7.100L1.800 9.400 9 8.600z"/></svg>`;
const MAIN = '<svg viewBox="0 0 48 56"><path d="M17 27V8a4.500 4.500 0 0 1 9 0v14l12.500 3.200c4 1 6 3.800 5.500 8L42.500 45c-.7 5-4 8-9 8H25c-4 0-6.500-1.500-8.700-4.600L6.500 34.500c-1.700-2.600-1-5 1-6.200 2-1.200 4.300-.7 6 1.200z" fill="#fff" stroke="#4a1530" stroke-width="3" stroke-linejoin="round"/></svg>';

export function start(root, { best = 0, garder, tactile, done }) {
  const ui = E('jeu miam', `<svg class="mi-defs" width="0" height="0"><linearGradient id="mi-or" x2="0" y2="1"><stop stop-color="#fff3a8"/><stop offset=".5" stop-color="#ffd23e"/><stop offset="1" stop-color="#ff9a2e"/></linearGradient><linearGradient id="mi-coe" x2="0" y2="1"><stop stop-color="#ff8aa0"/><stop offset="1" stop-color="#f02a58"/></linearGradient></svg><div class="mi-score"><b>0</b><span></span></div><div class="mi-vie"></div><div class="mi-bulle non"></div><div class="mi-jauge"><u></u><u></u><i></i></div><div class="mi-main">${MAIN}</div><div class="mi-touches"></div><div class="mi-pop"></div><div class="panneau"></div><div class="charge">Un instant…</div>`);
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), scoreEl = $('.mi-score b'), recEl = $('.mi-score span'), vieEl = $('.mi-vie'), bulle = $('.mi-bulle'), jaugeEl = $('.mi-jauge'), mainEl = $('.mi-main'), touchesEl = $('.mi-touches'), popEl = $('.mi-pop');
  let sc, gestes, st = 'load', raf = 0, last = 0, dead = false, over = false, T = 0, record = best, G = {}, matPlat, matCru, uBrule = { value: 0 }, choc = 0, cam = null; const held = new Set(), vis = {}, vus = {}, musique = creerMusique(), photos = {};
  const setSt = s => { st = s; ui.dataset.st = s; };
  const doigt = { bas: false, id: null, X: 0, Z: 0, X0: 0, Z0: 0, dX: 0, dZ: 0, vX: 0, vZ: 0, x: 0, y: 0, x0: 0, y0: 0, trajet: 0, long: 0, souris: false, apres: 0, bougeA: 0, geste: false };

  creerCuisine(root, tactile).then(s => { if (dead) return s.destroy(); sc = s;
    matCru = new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .32, clearcoat: .75, clearcoatRoughness: .14 }); matPlat = matCru.clone(); // les garnitures posées sur le plat cuisent avec lui
    matPlat.onBeforeCompile = q => { q.uniforms.uBrule = uBrule; q.fragmentShader = 'uniform float uBrule;\n' + q.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(1.),vec3(.93,.82,.70),min(uBrule,1.)),vec3(.03,.024,.028),smoothstep(1.15,1.7,uBrule));'); };
    x.support = sc.poele; gestes = creerGestes(x); cibleM = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 56).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false })); cibleM.renderOrder = 3; sc.S.add(cibleM);
    vitrine(); intro(); preparerMatieres(sc.R, sc.S, sc.cam); $('.charge').remove(); last = performance.now(); raf = requestAnimationFrame(loop); })
    .catch(e => { console.error(e); $('.charge').textContent = "Impossible d'afficher la 3D sur cet appareil."; });
  let cibleM;

  /* ── Ce que les gestes peuvent demander ── */
  let vueN = 'intro', jaugeV = null;
  const x = {
    get sc() { return sc; }, doigt, held, tactile, support: null, com: null, plat: null, bete: null, clavier: false, get n() { return G.n; },
    y: () => x.support.userData.h, vue: n => { vueN = n; }, agit: () => { G.inactif = 0; }, secousse: v => { choc = Math.max(choc, v); }, eclat: k => GARN[k].e, rate: () => Math.random() < (vis.rate ?? 0),
    jauge(v, a, b, loin) { if (v === null) { jaugeV = null; jaugeEl.classList.remove('oui'); return; } jaugeV = { v, loin }; const [u1, u2] = jaugeEl.children; u1.style.bottom = a[0] * 100 + '%'; u1.style.height = (a[1] - a[0]) * 100 + '%'; u2.style.bottom = b[0] * 100 + '%'; u2.style.height = (b[1] - b[0]) * 100 + '%'; jaugeEl.children[2].style.bottom = borne(v) * 100 + '%'; jaugeEl.classList.add('oui'); },
    cible(X, k = 0) { cibleM.material.opacity = X === null ? 0 : .25 + .6 * k; if (X !== null) { cibleM.position.set(X, x.support.userData.h + .14, 0); cibleM.scale.setScalar(1.25 + (1 - k) * .5); } },
    humeur(t) { G.hum = t; }, faute(n) { G.fautes += n; }, parfait(X) { G.bonus += 5; B.parfait(); sc.etincelles(X, x.y() + .3, 0, 20); sc.etincelles(X, x.y() + .3, 0, 8, '#ff9ec4'); },
    fini(d = .05) { if (G.suite === undefined) { G.suite = d; x.jauge(null); } },
    objet(k, p) { const m = new THREE.Mesh(forme(k), matCru); m.castShadow = true; m.position.copy(p); sc.S.add(m); G.volants.push(m); return m; },
    dresseBols(l) { const N = l.length, d = sc.cam.aspect < 1, e = d ? Math.min(.98, 3.75 / N) : 1.02; sc.bols.forEach((b, i) => { b.items.forEach(m => m.removeFromParent()); b.items = []; b.ferme = i >= N; b.la = i < N; if (i >= N) return; b.g.visible = true; b.g.position.set((i - (N - 1) / 2) * e, 0, d ? 2.2 : 2.12); b.but = d ? Math.min(1, e / .92) : 1.06; const F = forme(l[i]), r = F.boundingSphere.radius, k = Math.min(1, .34 / r); for (let j = 0; j < (r > .33 ? 1 : 3); j++) { const m = new THREE.Mesh(F, matCru); m.castShadow = true; const a = j * 2.1 + .4, q = r > .33 ? 0 : .14; m.position.set(Math.cos(a) * q, .22 + j * .055, Math.sin(a) * q); m.rotation.set(j ? .25 : .1, j * 2 + rnd(-.3, .3), 0); m.scale.setScalar(k * (r > .33 ? 1.12 : 1)); m.userData.y = m.position.y; b.g.add(m); b.items.push(m); } }); },
    rangeBols() { sc.bols.forEach(b => { b.ferme = true; }); },
    bolSous(d) { let q = -1, m = 1e9; const p = V(); sc.bols.forEach((b, i) => { if (b.ferme || !b.g.visible) return; p.set(b.g.position.x, .25, b.g.position.z).project(sc.cam); const e = Math.hypot((p.x + 1) / 2 * innerWidth - d.x, (1 - p.y) / 2 * innerHeight - d.y); if (e < m) { m = e; q = i; } }); return m < Math.max(58, Math.min(innerWidth, innerHeight) * .13) ? q : -1; },
    compte(k, n) { const e = bulle.querySelector(`[data-k=${k}]`); if (!e) return; e.lastChild.textContent = n || '✓'; e.classList.toggle('fait', !n); },
    assiette() { if (x.support === sc.assiette) return; x.support = sc.assiette; sc.assiette.position.set(0, .05, 0); },
    chapeau() { const v = x.plat, b = x.bete, u = v.u; if (b.chapeau) b.chapeau.jeter(); b.chapeau = v; b.tete.add(v.g); v.g.position.set(0, b.haut + .13, -.02); v.g.rotation.set(.12, .4, -.1); v.g.scale.setScalar(.92); u.uPli.value.set(-.36, .03, 1); b.hum = 'surpris'; x.humeur(1); B.voix(b.voix, 'surpris'); neuf(); x.plat.etale(x.com.type === 'pizza' ? .6 : 1); x.plat.u.uDessous.value = .6; x.plat.g.scale.setScalar(.001); },
    espace: b => b ? appuie(null) : relache(null), touche: c => action(c),
  };
  const actuel = () => G.pas !== undefined && G.ph === 'cuisine' ? gestes.L[x.com.pas[G.pas]?.[0]] : null;
  function neuf() { x.plat = new Plat(x.com.type, x.com.sauce || '#000', matPlat); sc.S.add(x.plat.g); x.plat.g.position.y = x.y(); }

  /* ── Vitrine : le beau plat de l'accueil ── */
  function vitrine() { menage(); x.com = { type: 'pizza', sauce: '#d3260c', liste: [], bols: [], pas: [] }; x.support = sc.planche; sc.poele.scale.setScalar(.001); sc.assiette.scale.setScalar(.001); sc.rechaud.visible = false; sc.planche.scale.setScalar(1); neuf(); garnis(x.plat, [['tomate', 5], ['olive', 5], ['basilic', 4], ['champignon', 3]], .92); x.plat.u.uFonte.value = 1; uBrule.value = .5; x.bete = creerBete(tire(['chat', 'renard', 'panda', 'lion']), tactile); x.bete.but = x.bete.y = -.15; sc.S.add(x.bete.g); }
  function garnis(p, l, cuit) { p.finiJoli(cuit); if (p.type === 'pizza') { p.remplis(0, .8); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46) * .78 * R; p.peins(1, Math.cos(a) * r, Math.sin(a) * r, .3, .5); } } else if (x.com.sauce) for (let i = 0; i < 60; i++) { const r = i / 60 * .74 * R, a = i * .42; p.peins(0, Math.cos(a) * r, Math.sin(a) * r, .24, .8); } const t = melange(l.flatMap(([k, n]) => Array(n).fill(k))); t.forEach((k, i) => { const [a, b] = p.place(i, t.length); p.pose(k, a, b, i * 1.7 + .4).userData.s = 0; }); }
  function menage() { x.plat?.jeter(); x.plat = null; x.bete?.chapeau?.jeter(); x.bete?.jeter(); x.bete = null; for (const m of G.volants || []) m.removeFromParent(); for (const b of G.partants || []) { b.chapeau?.jeter(); b.jeter(); } G.ancien?.jeter(); G.ancien = null; sc.videFils(); gestes?.range(); x.rangeBols(); x.jauge(null); x.cible(null); }

  /* ── Déroulement ── */
  function reset() { menage(); G = { n: 0, score: 0, vie: COEURS, serie: 0, servis: 0, fautes: 0, bonus: 0, volants: [], partants: [], menu: [], hum: 0, inactif: 0, ph: '', derniers: [] }; for (const k in vus) delete vus[k]; dessine(); }
  function dessine() { scoreEl.textContent = nf(G.score); vieEl.innerHTML = Array.from({ length: COEURS }, (_, i) => `<i${i < G.vie ? '' : ' class="non"'}>${COEUR}</i>`).join(''); recEl.textContent = record ? 'Record ' + nf(record) : ''; }
  function commande() {
    x.plat?.jeter(); x.plat = null; sc.videFils(); const c = x.com = recette(G.n); x.support = c.type === 'crepe' ? sc.poele : sc.planche; x.support.position.set(0, x.support.userData.h, 0); x.support.rotation.set(0, 0, 0); uBrule.value = 0; musique.rythme(G.n); G.w = null;
    // la photo du plat commandé, puis celles des garnitures
    const m = new Plat(c.type, c.sauce || '#000', matPlat); garnis(m, c.liste.map(q => [q.k, q.n]), .8); if (c.sucre) for (let i = 0; i < 40; i++) m.peins(3, rnd(-1, 1), rnd(-1, 1), .3, .2); if (c.creme) { const q = creme(); q.scale.set(1.1, .9, 1.1); q.position.y = .05; m.g.add(q); } const ph = sc.photo(m.g, 264, { r: 1.42, y: .05, incl: .98 }); m.jeter();
    bulle.innerHTML = `<svg class="mi-tps"><rect class="f" rx="33"/><rect class="v" rx="33" pathLength="100" stroke-dasharray="100 200"/></svg><div class="mi-gar${c.liste.length > 2 ? ' deux' : ''}">${c.liste.map(q => `<div data-k="${q.k}"><b>${q.n}</b></div>`).join('')}</div>`; bulle.querySelector('.mi-tps').after(ph); for (const q of c.liste) bulle.querySelector(`[data-k=${q.k}]`).prepend(copie(photos[q.k] ||= icone(q.k)));
    const el = melange(Object.keys(ESPECES).filter(k => !G.derniers.includes(k)))[0]; G.derniers = [...G.derniers, el].slice(-5); const b = x.bete = creerBete(el, tactile); sc.S.add(b.g); b.but = 0; b.saut = .8; Object.assign(G, { ph: 'arrive', t: 0, reste: c.temps, fautes: 0, bonus: 0, pas: undefined, suite: undefined, tic: 6 });
  }
  const icone = k => { const g = new THREE.Group(), m = new THREE.Mesh(forme(k), matCru), b = m.geometry.boundingSphere; m.position.copy(b.center).multiplyScalar(-1); g.add(m); m.rotation.y = 0; return sc.photo(g, 120, { r: b.radius * .98, incl: ['tomate', 'kiwi', 'banane', 'champignon', 'etoile', 'chaussette', 'donut', 'fleur', 'oeuf', 'piment', 'crevette', 'basilic', 'olive'].includes(k) ? 1.05 : .5 }); };
  const copie = c => { const d = document.createElement('canvas'); d.width = d.height = c.width; d.getContext('2d').drawImage(c, 0, 0); return d; };
  function etape(i) { G.pas = i; G.suite = undefined; G.tp = 0; G.np = 0; G.inactif = 0; const [k, v] = x.com.pas[i]; doigt.geste = false; if (!x.plat) neuf(); vueN = 'table'; gestes.L[k].init(v); vus[k] = (vus[k] || 0) + 1; touchesEl.innerHTML = gestes.L[k].touches.map(t => `<kbd>${t}</kbd>`).join(''); held.delete('S'); }
  function juge() { // le plat est devant l'animal
    const e = borne(3 - G.fautes, 0, 3), b = x.bete; G.ph = 'mange'; G.t = 0; G.etoiles = e; b.hum = 'attend'; G.croc = 0; const p = x.plat; gestes.range(); bulle.classList.add('non'); const u = p.u.uCuit.value; G.menu.push({ e, c: sc.photo(p.g, 172, { r: 1.45, y: .06, incl: .9 }) }); p.u.uCuit.value = u;
    if (e) { G.servis++; const pts = e * 10 + Math.round(10 * borne(G.reste / x.com.temps)) + G.bonus; G.serie = e === 3 ? G.serie + 1 : 0; const s = Math.min(4, Math.max(0, G.serie - 1)) * 5; G.score += pts + s; pop([0, 1, 2].map(i => ETOILE(i < e ? '' : 'non')).join('')); setTimeout(() => st === 'play' && pop(`+${pts + s}`), 750); if (G.serie && G.serie % 4 === 0 && G.vie < COEURS) G.vie++; } else { G.serie = 0; G.vie--; b.hum = 'beurk'; B.beurk(); pop([0, 1, 2].map(() => ETOILE('non')).join('')); } dessine();
  }
  function trop() { G.serie = 0; G.vie--; dessine(); G.ph = 'fache'; G.t = 0; const b = x.bete; b.hum = 'fache'; b.saut = .7; B.voix(b.voix, 'fache'); bulle.classList.add('non'); gestes.range(); x.rangeBols(); x.jauge(null); x.cible(null); for (const m of G.volants) m.removeFromParent(); G.volants = []; x.secousse(.15); pop(COEUR.replace('<svg', '<svg class="non"')); }
  function partir() { const b = x.bete; b.but = -3.6; G.partants.push(b); if (x.plat) { G.ancien?.jeter(); G.ancien = x.plat; x.plat = null; } if (G.vie <= 0) { G.ph = 'fin'; G.t = 0; return; } G.n++; G.ph = 'pause'; G.t = 0; }

  function update(dt) {
    G.t += dt; if (G.hum > 0 && (G.hum -= dt) <= 0) x.bete.hum = 'attend';
    if (G.ph === 'arrive') { if (G.t > .35 && bulle.classList.contains('non')) { bulle.classList.remove('non'); B.voix(x.bete.voix, 'salut'); } if (G.t > .75) { G.ph = 'cuisine'; etape(0); } }
    else if (G.ph === 'cuisine') { const g = actuel(), k = x.com.pas[G.pas][0]; G.tp += dt; G.np++; G.inactif += dt; if (k !== 'sert' || G.reste > 1) G.reste -= dt; const f = G.reste / x.com.temps; if (f < .25 && G.reste < G.tic) { G.tic = G.reste - .5; B.tic(); } if (!G.hum || G.hum <= 0) x.bete.hum = f < .25 ? 'presse' : 'attend';
      if (G.suite === undefined || G.suite > 0 && k === 'saute') g.maj(dt); if (G.suite !== undefined && (G.suite -= dt) <= 0) { if (G.pas + 1 >= x.com.pas.length) return juge(); etape(G.pas + 1); } if (G.reste <= 0 && G.ph === 'cuisine') trop(); }
    else if (G.ph === 'mange') { const p = x.plat, b = x.bete; vueN = 'table'; if (G.etoiles) { const k = borne((G.t - .3) / 1.05); p.u.uMange.value = k ? k : -1; if (p.creme) p.creme.scale.multiplyScalar(k > .5 ? .8 : 1); if (k > 0 && k < 1) { b.mach = .2; if (G.t > G.croc) { G.croc = G.t + .15; B.croque(); sc.gouttes(rnd(-.5, .5), .4, -2.4, 3, tire(['#ffce7a', x.com.sauce || '#ffb45e', '#fff0c8']), .7); } } if (k >= 1 && !G.aime) { G.aime = 1; b.hum = G.etoiles > 1 ? 'content' : 'attend'; b.saut = G.etoiles > 2 ? 1.1 : .5; B.voix(b.voix, 'content'); if (G.etoiles > 1) for (let i = 0; i < 12; i++) sc.etincelles(rnd(-1, 1), rnd(1.6, 2.8), -3.2, 2, tire(['#ff8ab8', '#ffd75a', '#8ff0e0'])); } if (G.t > 2.05) { G.aime = 0; partir(); } } else { if (G.t > .5) { p.g.position.y += dt * 7; p.g.position.x += dt * 9; p.g.rotation.z -= dt * 9; } if (G.t > 1.4) partir(); } }
    else if (G.ph === 'fache') { if (x.plat && G.t > .2) { x.plat.g.position.y -= dt * 2; x.plat.g.scale.multiplyScalar(1 - dt * 7); } if (G.t > 1.1) partir(); }
    else if (G.ph === 'pause') { if (G.t > .3) commande(); } else if (G.ph === 'fin' && G.t > .7) fin();
  }

  const P = V(), VUE = { p: V(), c: V(), f: 45 };
  function animate(dt) {
    T += dt; const jeu = st === 'play'; if (!jeu) vueN = st === 'intro' ? 'intro' : 'table';
    // supports qui apparaissent et s'effacent
    for (const s of [sc.poele, sc.planche, sc.assiette]) { const on = s === x.support && (st !== 'end'), k = vers(s.scale.x, on ? 1 : .001, on ? 14 : 18, dt); s.scale.setScalar(k); s.visible = k > .02; if (s === x.support && !(jeu && G.ph === 'cuisine' && ['saute', 'sert'].includes(x.com.pas[G.pas]?.[0])) && G.ph !== 'mange') s.position.set(0, s.userData.h, 0); } sc.rechaud.visible = sc.poele.visible; sc.rechaud.scale.setScalar(Math.max(.001, sc.poele.scale.x));
    for (const b of sc.bols) { const k = vers(b.g.scale.x, b.ferme ? .001 : b.but || 1, 13, dt); b.g.scale.setScalar(k); b.g.visible = k > .02; }
    if (x.plat) { x.plat.tick(dt); if (jeu && G.ph === 'cuisine' && !['saute', 'four', 'sert'].includes(x.com.pas[G.pas]?.[0])) x.plat.g.position.set(0, x.y(), 0); if (st === 'intro') { x.plat.g.position.y = x.y(); if (Math.random() < dt * 9) sc.vapeur(0, .35, .1, 1, 1.2); } uBrule.value = st === 'intro' ? .5 : x.plat.type === 'pizza' ? x.plat.u.uCuit.value : 0; sc.tickFils(dt, x.plat.u.uFonte.value); if (jeu && x.com.type === 'crepe' && x.support === sc.poele && Math.random() < dt * 22) B.gresille(1); }
    if (x.bete) { if (st === 'intro') { x.bete.regard.set(Math.sin(T * .6) * .8, .3, 0); x.bete.hum = T % 7 > 5 ? 'content' : 'attend'; } x.bete.tick(dt); } if (G.partants) for (const b of [...G.partants]) { b.tick(dt); if (b.y < -3.4) { b.chapeau?.jeter(); b.jeter(); G.partants.splice(G.partants.indexOf(b), 1); } } if (G.ancien) { const g = G.ancien.g; g.scale.multiplyScalar(1 - Math.min(.9, dt * 14)); if (g.scale.x < .02) { G.ancien.jeter(); G.ancien = null; } }
    gestes.tick(dt); sc.tick(dt); sc.reflet(x.bete, x.support ? 1 : 0);
    // caméra
    const v = sc.vue(vueN), c = sc.cam; if (!cam) { cam = { p: V(...v.p), c: V(...v.c), f: v.f }; } const q = vueN === 'haut' ? 7 : vueN === 'four' ? 6.5 : 5; cam.p.lerp(P.set(...v.p), 1 - Math.exp(-dt * q)); cam.c.lerp(P.set(...v.c), 1 - Math.exp(-dt * q)); cam.f = vers(cam.f, v.f, q, dt); choc = Math.max(0, choc - dt); c.position.copy(cam.p); c.position.x += Math.sin(T * .35) * .07 + Math.sin(T * 61) * choc * .22; c.position.y += Math.cos(T * 53) * choc * .22; c.lookAt(cam.c); if (Math.abs(c.fov - cam.f) > .01) { c.fov = cam.f; c.updateProjectionMatrix(); } c.updateMatrixWorld();
    if (jeu) guide();
  }
  const ecran = (X, Y, Z) => { P.set(X, Y, Z).project(sc.cam); return [(P.x + 1) / 2 * innerWidth, (1 - P.y) / 2 * innerHeight]; };
  // la jauge, la main qui montre le geste, le temps qui reste
  function guide() {
    if (jaugeV) { const [a, b] = jaugeV.loin ? ecran(FOUR.x + 1.5, .8, .3) : ecran(1.85, 1.0, .2); jaugeEl.style.transform = `translate(${Math.min(innerWidth - 32, a)}px,${b}px)`; }
    const g = actuel(), k = x.com?.pas[G.pas]?.[0], voir = g && G.suite === undefined && !doigt.bas && !held.size && G.tp > .45 && (G.inactif > (vus[k] < 3 ? .5 : 2.6)), m = voir ? g.main(G.inactif) : null; mainEl.classList.toggle('oui', !!m && (!x.clavier || tactile)); if (m) { const [a, b] = ecran(m[0], x.y() + .1 + m[1], m[2]); mainEl.style.transform = `translate(${a}px,${b}px)`; mainEl.classList.toggle('bas', !!m[3]); }
    touchesEl.classList.toggle('oui', !!g && (vus[k] < 3 || G.inactif > 2.5)); const n = touchesEl.children.length; [...touchesEl.children].forEach((e, i) => e.classList.toggle('on', n > 1 ? (T * 3 | 0) % n === i : T * 2 % 1 < .5));
    const r = bulle.querySelector('.v'); if (r && G.ph !== 'arrive') { const f = borne(G.reste / x.com.temps), w = Math.round(f * 1000) / 10; if (w !== G.w) { G.w = w; r.setAttribute('stroke-dasharray', `${w} 200`); r.style.stroke = f > .5 ? '#3fcf7a' : f > .25 ? '#ffb52e' : '#ff3d5a'; } } bulle.classList.toggle('vite', G.ph === 'cuisine' && G.reste / x.com.temps < .25); const s = bulle.querySelector('.mi-tps'); if (s && bulle.offsetWidth && s.ok !== bulle.offsetWidth) { s.ok = bulle.offsetWidth; const W = bulle.offsetWidth + 12, H = bulle.offsetHeight + 12; s.querySelectorAll('rect').forEach(e => { e.setAttribute('x', 3); e.setAttribute('y', 3); e.setAttribute('width', W - 6); e.setAttribute('height', H - 6); }); s.querySelector('.f').style.stroke = '#4a153033'; }
  }
  const pop = h => { const e = E('', h); popEl.replaceChildren(e); setTimeout(() => e.remove(), 1250); };

  /* ── Fiches ── */
  const boutons = (a, ...autres) => `<p class="go">${bouton('Space', a, 'Espace', 1)}${autres.join('')}</p>`, QUITTER = bouton('Escape', 'La Récré', 'Échap'), ENCORE = bouton('KeyR', 'Recommencer', 'R');
  function intro() { setSt('intro'); panel.replaceChildren(E('carte', `<h2>Miam</h2><p>Regarde la commande et cuisine vite !<br>La petite main te montre le geste.</p>${record ? `<p class="record">Ton record : ${nf(record)}</p>` : ''}${boutons('Jouer')}`)); }
  function begin() { audio.unlock(); reset(); held.clear(); doigt.bas = false; setSt('play'); panel.replaceChildren(); bulle.classList.add('non'); musique.arrete(); commande(); musique.marche(); }
  function pause() { if (st !== 'play') return; relache(null); setSt('pause'); held.clear(); doigt.bas = false; musique.arrete(); panel.replaceChildren(E('carte', `<h2>Pause</h2>${boutons('Reprendre', ENCORE, QUITTER)}`)); }
  function reprendre() { if (st !== 'pause') return; setSt('play'); panel.replaceChildren(); musique.marche(); last = performance.now(); }
  function fin() { const rec = G.score > record; record = Math.max(record, G.score); garder(Math.round(record)); setSt('end'); musique.arrete(); const c = E('carte', `<h2>${nf(G.score)}</h2><p class="record">${rec ? 'Nouveau record !' : `Ton record : ${nf(record)}`}</p><p>${G.servis} plat${G.servis > 1 ? 's' : ''} servi${G.servis > 1 ? 's' : ''}</p><div class="mi-menu"></div>${boutons('Rejouer', QUITTER)}`); c.querySelector('.mi-menu').append(...G.menu.slice(-(innerWidth < innerHeight ? 5 : innerHeight < 620 ? 6 : 10)).map(m => m.c)); panel.replaceChildren(c); audio.badge(); x.support = null; const b = x.bete = creerBete(tire(Object.keys(ESPECES)), tactile); sc.S.add(b.g); b.but = 0; b.saut = 1; b.hum = 'content'; b.regard.set(0, 1.4, 0); }
  function step(dt) { if (st === 'pause') return; if (st === 'play') update(dt); animate(dt); }
  const finesse = creerFinesse(k => sc.affiner(k));
  function loop(t) { raf = requestAnimationFrame(loop); const raw = Math.min(.04, Math.max(0, (t - last) / 1000)); last = t; step(raw); sc.R.render(sc.S, sc.cam);
    finesse.image(t, st !== 'load' && st !== 'pause'); }

  /* ── Doigt et souris : gestes directs ── */
  const rayon = new THREE.Raycaster(), plan = new THREE.Plane(V(0, 1, 0), 0), nd = new THREE.Vector2(), I = V();
  function situe(e) { doigt.x = e.clientX; doigt.y = e.clientY; nd.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); rayon.setFromCamera(nd, sc.cam); plan.constant = -(x.support.userData.h + .08); if (rayon.ray.intersectPlane(plan, I)) { doigt.X = borne(I.x, -9, 12); doigt.Z = borne(I.z, -9, 6); } }
  function appuie(d) { if (st !== 'play' || G.suite !== undefined) return; actuel()?.appui?.(d); } function relache(d) { if (st !== 'play') return; actuel()?.lache?.(d); } function action(c) { if (st !== 'play' || G.suite !== undefined) return; actuel()?.touche?.(c); }
  const pd = e => { if (st !== 'play' || e.target.closest('button,a') || (e.pointerType === 'mouse' && e.button)) return; if (doigt.bas && !e.isPrimary) return; if (doigt.bas) relache(doigt); try { ui.setPointerCapture(e.pointerId); } catch { } x.clavier = false; situe(e); Object.assign(doigt, { bas: true, id: e.pointerId, X0: doigt.X, Z0: doigt.Z, x0: e.clientX, y0: e.clientY, vX: 0, vZ: 0, dX: 0, dZ: 0, long: 0, trajet: 0, apres: performance.now(), tm: performance.now(), geste: false }); appuie(doigt); };
  const pm = e => { if (st !== 'play' || (doigt.bas && e.pointerId !== doigt.id)) return; const X = doigt.X, Z = doigt.Z, a = doigt.x, b = doigt.y; situe(e); doigt.souris = e.pointerType === 'mouse'; if (Math.hypot(doigt.x - a, doigt.y - b) > 1) doigt.bougeA = performance.now(); doigt.dX = doigt.X - X; doigt.dZ = doigt.Z - Z; doigt.trajet = Math.hypot(doigt.dX, doigt.dZ); const n = performance.now(), dt = Math.max(.004, (n - doigt.tm) / 1000), k = Math.min(1, dt * 22); doigt.tm = n; doigt.vX += (doigt.dX / dt - doigt.vX) * k; doigt.vZ += (doigt.dZ / dt - doigt.vZ) * k;
    if (!doigt.bas) return; const lx = doigt.x - doigt.x0, ly = doigt.y - doigt.y0; doigt.long = Math.max(doigt.long, Math.hypot(lx, ly)); const g = actuel(); if (!g || G.suite !== undefined) return; g.bouge?.(doigt); if (!doigt.geste && Math.hypot(lx, ly) > 44) { doigt.geste = true; g.glisse?.(Math.abs(lx) > Math.abs(ly) ? lx > 0 ? 'R' : 'L' : ly > 0 ? 'D' : 'U'); } };
  const pu = e => { if (!doigt.bas || e.pointerId !== doigt.id) return; doigt.bas = false; if (st !== 'play') return; if (performance.now() - doigt.tm > 90) doigt.vX = doigt.vZ = 0; const g = actuel(); g?.lache?.(doigt); if (g && G.suite === undefined && doigt.long < 14 && e.type === 'pointerup') g.tape?.(doigt); };
  ui.addEventListener('pointerdown', pd); ui.addEventListener('pointermove', pm); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) ui.addEventListener(n, pu);
  const perdu = () => { if (doigt.bas) { doigt.bas = false; relache(doigt); } held.clear(); }; addEventListener('blur', perdu);

  /* ── Clavier ── */
  const MAP = { ArrowLeft: 'L', KeyA: 'L', KeyQ: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', KeyZ: 'U', ArrowDown: 'D', KeyS: 'D' }, quitter = () => { if (over) return; over = true; garder(Math.round(Math.max(record, G.score || 0))); done({ score: Math.max(record, G.score || 0) }); };
  const kd = e => { const c = MAP[e.code];
    if (c) { e.preventDefault(); if (e.repeat) return; x.clavier = true; held.add(c); action(c); return; } if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; }
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (st === 'intro' || st === 'end') begin(); else if (st === 'pause') { audio.unlock(); reprendre(); } else if (st === 'play') { x.clavier = true; appuie(null); } }
    else if (e.code === 'KeyR' && st === 'pause') begin(); else if (e.code === 'KeyP') st === 'pause' ? reprendre() : pause(); else if (e.code === 'Escape') { if (st === 'play') pause(); else if (st !== 'load') quitter(); }
  }, ku = e => { const c = MAP[e.code]; if (c) held.delete(c); else if (e.code === 'Space' || e.code === 'Enter') relache(null); }; addEventListener('keydown', kd); addEventListener('keyup', ku);

  return {
    bilan: () => ({ score: G.score }), etat: () => st, pause, reprendre, sonNeuf() { musique.arrete(); if (st === 'play') musique.marche(); },
    destroy() { dead = true; cancelAnimationFrame(raf); musique.arrete(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', perdu); sc?.destroy(); ui.remove(); },
    // sim(secondes) joue tout seul ; vis.rate : proportion de gestes ratés exprès ; aller('garnit') s'arrête au début d'un geste
    dbg: { releve() { // pour la version Rust (outils/scene-test/vivant/relever.mjs)
        menage(); const r = sc.releve, D = r.D, betes = {}, crus = {}, cuits = {}, fours = {}, cache = o => { o.visible = false; sc.S.add(o); return o; }; for (const k in ESPECES) { const b = creerBete(k, tactile); b.tick(.016); cache(b.g); betes[k] = b.noeuds; fours[k] = b.four; } for (const k of CLES) { const f = forme(k), a = new THREE.Mesh(f, matCru), c = new THREE.Mesh(f, matPlat); a.castShadow = c.castShadow = c.receiveShadow = true; crus[k] = cache(a); cuits[k] = cache(c); }
        const p = new Plat('pizza', '#d3260c', matPlat); cache(p.g); const cr = cache(creme()); cr.scale.setScalar(1); sc.fil.count = sc.fil.instanceMatrix.count; cache(sc.fil); for (const o of [sc.poele, sc.planche, sc.assiette, sc.rechaud]) { o.visible = true; o.scale.setScalar(1); }
        return { scenes: { lieu: sc.S, photo: r.ps, paysage: D.peints.paysage[0], dalle: D.peints.dalle[0] }, cameras: { cam: sc.cam, photo: r.pc }, brutes: [p.geo, r.fum.geometry], cibles: [D.peints.paysage[1].texture, D.peints.dalle[1].texture], textures: { peints: [D.peints.paysage[1].texture, D.peints.dalle[1].texture] },
          noms: { betes, fours, crus, cuits, plat: { g: p.g, m: p.m }, creme: cr, fil: sc.fil, gou: r.gou, fum: r.fum, gaz: r.gaz, braise: r.braise, cible: cibleM, poele: sc.poele, planche: sc.planche, assiette: sc.assiette, rechaud: sc.rechaud, bols: sc.bols.map(b => ({ g: b.g, halo: b.halo })), outils: sc.outils, voiliers: D.voiliers, ballon: D.ballon, U: { uT: sc.uT, uH: r.uH, uBrule, uBp: D.uR.uBp, uBc: D.uR.uBc, uPose: D.uR.uPose } } }; },
      vis, held, begin, x, get G() { return G; }, get st() { return st; }, get sc() { return sc; }, get gestes() { return gestes; }, Plat, garnis, creerBete, matCru, pas: step, get matPlat() { return matPlat; }, stop() { cancelAnimationFrame(raf); }, go() { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
      sim(s, jusque, bot = true) { cancelAnimationFrame(raf); musique.arrete(); const cx = audio.ctx; audio.ctx = null; for (let i = 0; i < s * 60 && st === 'play'; i++) { held.clear(); const g = actuel(); if (jusque?.(G, x)) break; if (bot && g && G.suite === undefined && G.tp > .2) g.bot?.(G.tp, G.np); step(1 / 60); } held.clear(); audio.ctx = cx; sc.R.render(sc.S, sc.cam); return { st, ph: G.ph, geste: x.com?.pas[G.pas]?.[0], n: G.n, score: G.score, vie: G.vie, reste: +(G.reste || 0).toFixed(1), sur: +(x.com?.temps || 0).toFixed(1), fautes: G.fautes }; },
      aller(k, dt = 0) { let r = this.sim(60, (g, y) => g.ph === 'cuisine' && y.com.pas[g.pas][0] === k && g.tp > dt); return r; } },
  };
}
