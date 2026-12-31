// « Psst » : le grenier aux énigmes. Cinq lueurs à délivrer par coffre ; chaque énigme est tirée au hasard.
import { audio, lire, ecrire } from './son.js';
import { E as div, bouton } from './cadre.js';
import { THREE, V, C, rnd, borne, doux, appr, lot, Effets, liberer, sansOmbre } from './formes.js';
import { creerScene } from './scene.js';
import { BOIS, lesSignes, unEclat } from './formes.js';
import { texSigne } from './jouets.js';
import { creerMains } from './mains.js';
import { creerCoffre, creerLueur, creerDormeur, DORMEURS, TEINTES } from './objets.js';
import { REGLES, NB, boite, graine } from './regles.js';
import { SCENES } from './enigmes.js';
import { creerBruits } from './bruits.js';
import { creerMusique } from './musique.js';
import { creerFinesse } from '../../commun/rendu/finesse.js';
import { preparerMatieres } from '../../commun/rendu/preparer.js';

const ETOILE = '<svg viewBox="0 0 24 24"><path d="M12 3l2.700 5.700 6.200.800-4.600 4.300 1.200 6.200L12 17l-5.500 3 1.200-6.200L3.100 9.500l6.200-.800z"/></svg>', AMP = '<svg viewBox="0 0 24 24"><path class="v" d="M12 3a6.500 6.500 0 0 0-3.800 11.800c.6.5.8 1.200.8 2.200h6c0-1 .2-1.700.8-2.200A6.500 6.500 0 0 0 12 3z"/><path d="M12 3a6.500 6.500 0 0 0-3.800 11.800c.6.500.8 1.200.8 2.200h6c0-1 .2-1.700.8-2.200A6.500 6.500 0 0 0 12 3zM10 20.500h4"/></svg>', REFAIRE = '<svg viewBox="0 0 24 24"><path d="M5 12a7.200 7.200 0 1 1 2.300 5.300M5 18v-5.500h5.500" transform="matrix(1 0 0 -1 0 24)"/></svg>', ROT = d => `<svg viewBox="0 0 24 24"><path d="M5 13a7 7 0 1 0 3-6.500M8.500 2.500L7.600 7l4.600.8"${d > 0 ? '' : ' transform="matrix(-1 0 0 1 24 0)"'}/></svg>`;
const MAIN = '<svg viewBox="0 0 48 56"><path d="M17 5.500c3 0 4.600 2.200 4.600 5v13.300l1.200-.1c.7-2.100 2.300-3 4.200-2.800 1.900.1 3.200 1.200 3.600 2.900 1-1 2.300-1.400 3.800-1.100 1.700.3 2.800 1.500 3.100 3.200 3.500-.9 5.900 1 5.900 4.600v7.200c0 8.300-5.200 13.800-13.300 13.800h-4c-5 0-8.300-2-11-6.100L6.900 33.200c-1.500-2.400-1-4.800 1-6.100 1.700-1.100 3.500-.7 5 .9V10.500c0-2.800 1.600-5 4.100-5z" fill="#fffaf0" stroke="#3a2350" stroke-width="2.600" stroke-linejoin="round"/></svg>';
const s1 = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`, TOTAL = Object.keys(REGLES).length, SURPRISES = 8, AIRS = ['grenier', 'veilleuse', 'pendule', 'grenier'];

export function start(root, { garder, tactile, done }) {
  const Q = new URLSearchParams(location.search), ui = div('jeu psst', `<div class="p-tab"><span class="capsule p-et">${TEINTES.map(c => `<i style="--c:${c}">${ETOILE}</i>`).join('')}</span></div><div class="capsule p-surp">${ETOILE}<span></span></div><div class="p-titre"></div><div class="p-psst">Psst…</div><button type="button" class="p-tourne g" aria-label="Tourner l'image à gauche">${ROT(1)}</button><button type="button" class="p-tourne d" aria-label="Tourner l'image à droite">${ROT(-1)}</button><div class="p-outils"><button type="button" class="refaire" aria-label="Recommencer l'énigme">${REFAIRE}</button><button type="button" class="ampoule" aria-label="Indice">${AMP}<b><i></i><i></i><i></i></b></button></div><div class="p-mot" role="status"></div><div class="p-main">${MAIN}</div><div class="iris p-iris"></div><div class="panneau"></div><div class="charge">Psst…</div>`);
  root.append(ui); const $ = s => ui.querySelector(s), panel = $('.panneau'), mot = $('.p-mot'), titre = $('.p-titre'), psst = $('.p-psst'), iris = $('.p-iris'), main = $('.p-main'), bInd = $('.ampoule'), bRef = $('.refaire'), etL = [...ui.querySelectorAll('.p-et i')], surp = $('.p-surp');
  let sc, st = 'load', raf = 0, last = 0, dead = false, T = 0, mains, effets, coffre, dormeur = null, groupe = null, v = null, R = null, E = null, P = null, idE = '', phase = '', pt = 0, dernierSon = false, niveau = 0, tranquille = 0, attendu = [], resolus = 0, nouveau = 0, visite = null, demo = null, lueurs = [], sourisT = 20, tapes = 0, sonAvant = null, finale = false; const vis = {}, mus = creerMusique(), son = creerBruits();
  const jouerSon = (n, ...a) => son.jouer(n, ...a), setSt = s => { st = s; ui.dataset.st = s; };

  /* ── Ce qu'on garde : les énigmes déjà résolues, le coffre en cours, les surprises ── */
  let G = {}; try { G = JSON.parse(lire('psst:carnet')) || {}; } catch { /* carnet illisible : on repart de zéro */ } G = { resolues: [], surprises: [], coffres: 0, sac: {}, ...G }; if (G.boite && (!Array.isArray(G.boite.L) || G.boite.L.some(k => !REGLES[k]) || G.boite.n >= NB)) delete G.boite;
  const sauver = () => { ecrire('psst:carnet', JSON.stringify(G)); garder(G.resolues.length); }, quel = () => G.coffres % 4, cielActuel = () => G.coffres < 4 ? [0, 1, 2].filter(i => i < G.coffres) : [0, 1, 2].filter(i => i !== quel());

  /* ── Interface ── */
  const etoiles = (n, neuf) => etL.forEach((e, i) => { e.className = i < n ? 'on' + (neuf && i === n - 1 ? ' neuf' : '') : i === n ? 'la' : ''; });
  let motT = 0; const dire = (t, d = 7) => { mot.textContent = t; mot.classList.toggle('vu', !!t); motT = t ? d : 0; }, rejouer = (e, c = 'vu') => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
  const surprise = nom => { if (G.surprises.includes(nom)) return; G.surprises.push(nom); sauver(); surp.lastElementChild.textContent = `Surprise ${G.surprises.length}/${SURPRISES}`; surp.classList.add('vu'); setTimeout(() => surp.classList.remove('vu'), 2600); jouerSon('etoile', 8); };
  const fiche = h => { panel.innerHTML = `<div class="carte">${h}</div>`; }, serie = n => `<div class="p-serie">${TEINTES.map((c, i) => `<i style="--c:${c}"${i < n ? ' class="on"' : ''}>${ETOILE}</i>`).join('')}</div>`;
  const record = () => G.resolues.length ? `<p class="record">${s1(G.resolues.length, 'énigme')} sur ${TOTAL}${G.coffres ? ` · ${s1(G.coffres, 'coffre')}` : ''}${G.surprises.length ? ` · ${s1(G.surprises.length, 'surprise')}` : ''}</p>` : '';

  /* ── Passer d'une scène à l'autre : un rond qui se ferme, puis s'ouvre ── */
  let ir = null; function transition(f) { if (ir) { ir.f = f; return; } if (vis.off) return f(); ir = { f, t: 0 }; iris.className = 'iris p-iris ferme'; }
  const vider = () => { mains.vider(); mains.conseil = null; v?.finir?.(); v = null; if (groupe) liberer(groupe); groupe = null; effets.vider(); lueurs = []; demo = null; main.classList.remove('vu'); if (dormeur) { liberer(dormeur.g); dormeur = null; } sc.soleil(); sc.vb.roul = 0; sc.vue.roul = 0; coffre.g.visible = false; ui.classList.remove('penche-la'); bInd.classList.remove('creux', 'appel'); dire(''); sc.vue.net = undefined; if (sonAvant !== null) { if (audio.mode !== sonAvant) audio.regler(sonAvant); sonAvant = null; } };
  const ajouter = (...o) => { groupe.add(...o); return o[0]; };

  /* ── Le coffre, entre deux énigmes ── */
  function montrerCoffre(n, vite) {
    vider(); groupe = lot(); sc.S.add(groupe); coffre.g.visible = true; coffre.g.position.set(0, .22, -.3); coffre.ouvert = 0; coffre.dort = false; coffre.regard(DORMEURS[quel()].oeil); coffre.remplir(n, true); sc.lumiere({}, vite); sc.cielDe(cielActuel(), 0, vite); phase = 'coffre'; pt = 0; mains.activer(false); ui.classList.add('interlude');
  }
  const cadreCoffre = (o, vite) => sc.cadrer({ L: 7.4, H: 6.2, inc: .36, y: 1.75, z: -.6, ...o }, vite);
  function intro() { sc.ambiance(quel()); mus.air(AIRS[quel()]); montrerCoffre(G.boite?.n || 0, true); decaler(true); setSt('intro'); phase = 'accueil';
    const n = G.boite?.n || 0; fiche(`<h2>Psst</h2><p>${n ? `Le coffre attend encore ${s1(NB - n, 'lueur')}.` : G.coffres ? 'Tiens, un autre coffre chuchote…' : 'Quelqu\'un chuchote dans ce coffre. Délivre cinq lueurs pour l\'ouvrir !'}</p>${n ? serie(n) : ''}${tactile ? '' : '<dl class="p-regle"><dt><kbd>Souris</kbd></dt><dd>attrape, tourne, touche</dd><dt><kbd>← ↑ ↓ →</kbd> <kbd>Espace</kbd></dt><dd>choisis, puis attrape ou touche</dd><dt><kbd>I</kbd></dt><dd>un indice</dd></dl>'}${record()}<div class="go">${bouton('Space', 'Jouer', 'Espace', true)}${bouton('Escape', 'La Récré', 'Échap')}</div>`); }
  const decaler = vite => { const d = innerWidth < innerHeight; cadreCoffre(d ? { L: 5.6, y: .1, H: 9 } : { x: -1.9, L: 9.4, H: 6.6 }, vite); };

  /* ── Une partie : un coffre, cinq énigmes ── */
  function begin(neuve) { audio.unlock(); if (neuve || !G.boite) G.boite = { L: Q.has('enigme') ? Array(NB).fill(Q.get('enigme')) : boite(G.sac), n: 0 }; sauver(); resolus = 0; nouveau = 0; finale = false; setSt('play'); panel.innerHTML = ''; etoiles(G.boite.n); jouerSon('psst'); suivante(); }
  const suivante = () => transition(() => charger(G.boite.L[G.boite.n]));
  function charger(id, param) {
    vider(); ui.classList.remove('interlude'); idE = id; R = REGLES[id]; const g = Q.has('graine') ? +Q.get('graine') : Math.random() * 1e9 | 0; P = param || (id === 'silence' ? { muet: !audio.mode } : R.tirer(graine(g))); E = R.debut(P); groupe = lot(); sc.S.add(groupe); niveau = 0; bulle(); tranquille = 0; tapes = 0; demo = null;
    const n = G.boite?.n || 0; ctx.lueur = null; ctx.E = E; ctx.P = P; ctx.R = R; ctx.teinte = n % 5; sc.lumiere({}, true); sc.cadrer({}, true); v = SCENES[id](ctx); mains.monter(v); for (const p of mains.P.values()) if (p.mode === 'pose' && v.lieu) { const l = mains.chez(p); p.o.position.set(l.x, l.y || 0, l.z); } if (v.vue) sc.cadrer(v.vue, true); if (v.lum) sc.lumiere(v.lum, true); if (id === 'silence') sonAvant = audio.mode; dernierSon = !!audio.mode; if (id === 'penche') ui.classList.add('penche-la');
    phase = 'entree'; pt = 0; attendu = []; titre.textContent = R.titre; rejouer(titre); mains.activer(true); let k = 0; for (const p of [...mains.P.values()].sort((a, b) => a.o.position.x - b.o.position.x)) if (!p.discret) attendu.push([1.1 + .11 * k++, () => { p.saut = 1; }]);
  }
  const ctx = {
    THREE, tactile, get sc() { return sc; }, get mains() { return mains; }, get effets() { return effets; }, son: jouerSon, get t() { return T; }, ajouter, prise: (...a) => mains.prise(...a), jouer: c => jouer(c), surprise,
    apres: (d, f) => attendu.push([pt + d, f]), dire, bInd, get phase() { return phase; }, lueurDe(x, y, z, e = 1, i = ctx.teinte) { const l = creerLueur(i); l.g.position.set(x, y, z); l.g.scale.setScalar(e); l.e = e; ajouter(l.g); lueurs.push(l); ctx.lueur ||= l; return l; }, gagner: () => gagner(), jour: j => sc.cielDe(cielActuel(), j * .92), get visite() { return mains.monde; },
  };

  /* ── Un geste : les règles décident, la scène réagit ── */
  const GRAVES = { nonOccupe: 'non', nonGros: 'non', nonVis: 'non', nonBute: 'pose', nonVide: 'survol' };
  const SONS = { pose: 'pose', tourne: 'tourne', net: 'net', molette: 'molette', colle: 'colle', glisse: 'glisse', pot: 'pot', papier: 'papier', entiere: 'entiere', serrure: 'serrure', pivote: 'pivote', axe: 'axe', bloc: 'bloc', planche: 'planche', heure: 'heure', loquet: 'loquet', lumiere: 'lumiere', seme: 'seme', siffle: 'siffle', visse: 'clic', clic: 'clic', verse: 'eau', remplit: 'eau', arrose: 'eau', haut: 'etoile', juste: 'net', trouve: 'confettis', allume: 'lumiere', goutte: 'goutte', vide: 'efface', marche: 'marche', trop: 'choc', pese: 'choc' };
  function jouer(c) {
    if ((phase !== 'jeu' && phase !== 'entree') || v.occupe?.()) return null; const e = R.jouer(E, c); tranquille = 0; bInd.classList.remove('appel'); if (demo) { demo = null; main.classList.remove('vu'); mains.conseil = null; } if (!e) return null; annoncer(e, c); return e;
  }
  function annoncer(e, c) {
    const non = e.e.startsWith('non'); if (v.ev?.(e, c) !== true) jouerSon(non ? GRAVES[e.e] || 'non' : SONS[e.e] || 'pose'); if (non && c) { const p = mains.P.get(c[1]); if (p) p.refus = .6; for (const l of lueurs) if (l.humeur === 'content') { l.humeur = 'rit'; attendu.push([pt + .9, () => { if (l.humeur === 'rit' && phase !== 'gagne') l.humeur = 'content'; }]); } if (!GRAVES[e.e]) attendu.push([pt + .35, () => jouerSon('rire')]); }
    if (!non && mot.classList.contains('vu') && niveau >= 1) motT = Math.min(motT, 1.2); if (R.fini(E) && !v.retarde?.(e)) gagner();
  }
  function gagner() { if (phase === 'gagne') return; phase = 'gagne'; pt = 0; attendu = []; mains.lacher(true); mains.activer(false); mains.conseil = null; demo = null; main.classList.remove('vu'); dire(''); for (const l of lueurs) l.humeur = 'rit'; ui.classList.add('interlude'); resolus++; if (!G.resolues.includes(idE)) { G.resolues.push(idE); nouveau++; } G.boite && (G.boite.n = Math.min(NB, G.boite.n + 1)); sauver(); jouerSon('serrure'); }

  /* ── Indices : une piste, puis l'explication, puis une main montre le geste ── */
  const bulle = () => bInd.querySelectorAll('i').forEach((e, i) => e.classList.toggle('on', i < niveau));
  function indice() {
    if (st !== 'play' || (phase !== 'jeu' && phase !== 'entree')) return; jouerSon('indice'); tranquille = 0; bInd.classList.remove('appel'); niveau = Math.min(3, niveau + 1); bulle(); const M = typeof R.mots === 'function' ? R.mots(E) : R.mots; if (niveau < 3) { dire(M[niveau - 1], 9); if (niveau === 2) { const c = R.conseil(E); if (mains.P.has(c[1])) { mains.conseil = [c[1]]; attendu.push([pt + 7, () => { if (!demo) mains.conseil = null; }]); } } return; } montrer();
  }
  function montrer() {
    const c = R.conseil(E); if (!c) return; if (c[0] === 'attend') { dire('Attends un peu…', 4); return; } dire('Comme ça !', 3); const p = mains.P.get(c[1]), dom = e => { const r = e.getBoundingClientRect(); return () => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); }; let de, a; if (c[0] === 'son') de = dom(document.querySelector('.son')); else if (c[0] === 'penche') de = dom($(c[2] > 0 ? '.p-tourne.d' : '.p-tourne.g')); else if (p) de = () => sc.ecran(mains.centre(p)); if (!de) return;
    if (c[0] === 'pose') { const b = c[2] === 'table' ? () => p.maison : typeof v.cibles[c[2]].p === 'function' ? v.cibles[c[2]].p : () => v.cibles[c[2]].p; a = () => sc.ecran(b()); mains.conseil = [c[1], c[2]]; } else if (p) mains.conseil = [c[1]]; if (c[0] === 'glisse' || c[0] === 'mene') { const q = v.point(c); a = () => sc.ecran(q); if (c[0] === 'mene') { const w = v.point(['mene', c[1], E.cle]); de = () => sc.ecran(w); } } if (c[0] === 'tourne') { const s = c[2]; a = u => { const o = de(), k = (u * 1.5 - .75) * s, r = p.droit ? 0 : 46; return p.droit === 'y' ? { x: o.x, y: o.y + (u * 60 - 30) * s } : { x: o.x + Math.sin(k) * r, y: o.y - Math.cos(k) * r }; }; }
    demo = { de, a, c, t: 0, tour: 0 }; main.classList.add('vu');
  }
  function animerMain(dt) { if (!demo) return; demo.t += dt; const D = 1.9, u = (demo.t % D) / D; if (demo.t > D * 3) { demo = null; main.classList.remove('vu'); mains.conseil = null; return; } const { de, a, c } = demo; let p; if (!a) { p = de(); p = { x: p.x, y: p.y + 26 * (1 - doux(.1, .4, u)) }; main.classList.toggle('bas', u > .4 && u < .6); } else if (c[0] === 'tourne') { p = a(doux(.15, .85, u)); main.classList.add('bas'); } else { const k = doux(.22, .78, u), q = de(), r = a(); p = { x: q.x + (r.x - q.x) * k, y: q.y + (r.y - q.y) * k - Math.sin(k * Math.PI) * 26 }; main.classList.toggle('bas', u > .12 && u < .84); } main.style.transform = `translate(${p.x}px,${p.y}px)`; }
  bInd.onclick = () => { bInd.blur(); if (!bInd.traine) indice(); bInd.traine = false; }; bRef.onclick = () => { bRef.blur(); refaire(); };
  const refaire = () => { if (st !== 'play' || phase === 'gagne' || phase === 'coffre' || !R) return; const n = niveau; jouerSon('efface'); if (sonAvant !== null && idE === 'silence') sonAvant = null; const p = P; transition(() => { charger(idE, idE === 'silence' ? null : p); niveau = n; bulle(); }); };
  for (const [s, d] of [['.g', -1], ['.d', 1]]) $('.p-tourne' + s).onclick = e => { e.currentTarget.blur(); jouer(['penche', 'page', d]); };
  // l'ampoule des indices est une vraie ampoule : dans une certaine énigme, on peut la prendre
  let ax = 0, ay = 0, aid = null; bInd.addEventListener('pointerdown', e => { if (!v?.dansLaPage?.()) return; aid = e.pointerId; ax = e.clientX; ay = e.clientY; }); addEventListener('pointermove', e => { if (aid !== e.pointerId || Math.hypot(e.clientX - ax, e.clientY - ay) < 9) return; aid = null; bInd.traine = true; setTimeout(() => { bInd.traine = false; }, 1500); const r = root.getBoundingClientRect(); mains.capturer(e.pointerId); mains.pt.x = e.clientX - r.left; mains.pt.y = e.clientY - r.top; mains.saisirDepuis('ampoule', mains.pt.x, mains.pt.y); jouerSon('prend'); }); addEventListener('pointerup', () => { aid = null; });

  /* ── Les petites surprises du grenier ── */
  const rayon = new THREE.Raycaster();
  function secret(x, y) {
    if (v?.saisie) return; rayon.setFromCamera(sc.vers(x, y), sc.cam); for (const l of lueurs) { const e = sc.ecran(l.g.getWorldPosition(V())); if (Math.hypot(e.x - x, e.y - y) < 44) { l.saute = 1; tapes++; jouerSon('rire'); if (tapes === 5) { l.tourne = 1; jouerSon('atchoum'); effets.gerbe(l.g.getWorldPosition(V()), 26, TEINTES, { force: 3 }); surprise('lueur'); } return; } }
    let b = null, m = 1e9; for (const s of sc.secrets) { if (s.o.visible === false) continue; const h = rayon.intersectObject(s.o, true)[0], e = sc.ecran(s.o.getWorldPosition(V())), d = Math.hypot(e.x - x, e.y - y), k = h ? h.distance * .1 : d < 24 ? 10 + d : 1e9; if (k < m) { m = k; b = s; } }
    const p = mains.sur(x, y, .1); if (!b) { effets.gerbe(p, 5, ['#ffe2a8'], { force: .8, haut: 1.4, taille: .1, duree: .6 }); son.jouer('bois', 260 + Math.random() * 60, .07); return; } const q = b.o.getWorldPosition(V());
    ({ plante() { b.vibre = 1; jouerSon('atchoum'); effets.gerbe(q.add(V(0, 1.4, .3)), 12, ['#7cc86a', '#ff9fc0', '#ffe2a8'], { force: 1.8 }); }, bougie() { b.o.userData.off = 1.6; jouerSon('souffle'); effets.gerbe(q, 6, ['#d8d0e8'], { force: .3, haut: 1.6, g: -1 }); }, globe() { b.vit = 14; jouerSon('tourne'); }, guirlande() { for (const a of sc.amp) a.userData.fete = 2.6; jouerSon('radio'); }, souris() { if (sc.souris.position.y > -.3) { jouerSon('sourit'); effets.signe('♥', '#ff8fa8', q.add(V(0, .9, .2))); sourisT = -.4; } else return; }, lampe() { b.vit = 1; jouerSon('ressort'); }, bonbons() { b.vibre = 1.2; jouerSon('confettis'); effets.gerbe(q.add(V(0, 1.2, .2)), 22, TEINTES, { force: 1.8, haut: 4, taille: .16, duree: 1.2 }); } })[b.nom]?.(); if (b.nom !== 'souris' || sourisT < 0) surprise(b.nom);
  }
  function vivreDecor(dt) {
    sourisT -= dt; const s = sc.souris, haut = sourisT < 0 && sourisT > -4.5; s.position.y += ((haut && phase !== 'gagne' ? .02 : -.75) - s.position.y) * appr(dt, haut ? 5 : 12); s.rotation.y = Math.sin(T * 2.3) * .35; if (sourisT < -4.5) sourisT = rnd(16, 34);
    for (const b of sc.secrets) { if (b.vibre > 0) { b.vibre -= dt; b.o.rotation.z = Math.sin(b.vibre * 26) * .06 * b.vibre; } if (b.vit > 0) { b.vit = Math.max(0, b.vit - dt * (b.nom === 'globe' ? 6 : .7)); if (b.nom === 'globe') b.o.rotation.y += b.vit * dt; else sc.tete.rotation.z = Math.sin(b.vit * 18) * .08 * b.vit; } }
  }

  /* ── Le temps qui passe ── */
  function pas(dt) {
    T += dt; pt += dt; if (ir && !ir.ouvre && (ir.t += dt) > .45) { const f = ir.f; ir = null; f(); iris.className = 'iris p-iris ouvre'; }
    if (motT > 0 && (motT -= dt) <= 0) dire(''); for (const a of [...attendu]) if (pt >= a[0]) { attendu.splice(attendu.indexOf(a), 1); a[1](); }
    const reg = mains.monde; coffre.tick(dt, T, phase === 'accueil' ? null : mains.pt.la ? mains.sur(mains.pt.x, mains.pt.y, 1) : null); vivreDecor(dt);
    if (phase === 'entree' && pt > .7) { phase = 'jeu'; }
    if (phase === 'jeu' || phase === 'entree') {
      if (idE === 'silence' && !!audio.mode !== dernierSon) { dernierSon = !!audio.mode; jouer(['son', 'page', dernierSon]); } const e = phase === 'jeu' && R.temps?.(E, dt); if (e) annoncer(e); else if (phase === 'jeu' && R.temps && R.fini(E)) gagner(); tranquille += dt; if (tranquille > 40) bInd.classList.add('appel'); if (tranquille > 13 && tranquille % 13 < dt && !mains.tenu && idE !== 'patience') { const L = [...mains.P.values()].filter(p => !p.discret && (!p.si || p.si())); if (L.length) L[Math.random() * L.length | 0].saut = 1; }
    }
    if (v) { for (const l of lueurs) { l.regarde = phase === 'gagne' ? sc.cam.position : reg; l.tick(dt, T); } v.maj?.(dt, T); mains.tick(dt); }
    if (phase === 'gagne') { const k = borne((pt - .1) / 1.1); v?.fin?.(k, dt); const l = ctx.lueur; if (l && pt > .95) { if (!l.vole) { l.vole = true; l.dep = l.g.getWorldPosition(V()); l.g.removeFromParent(); groupe.add(l.g); l.g.position.copy(l.dep); jouerSon('vole'); jouerSon('gagne'); effets.gerbe(l.dep, 18, [l.couleur, '#fff3d0'], { force: 2, haut: 3 }); } const u = borne((pt - .95) / 1.9), c = V(sc.vb.x, 0, sc.vb.z), dirc = sc.cam.position.clone().sub(c).normalize(), but = c.addScaledVector(dirc, 4.2 + u * u * 3).add(V(0, .2 + u * u * 3.2, 0)), w = 1 - u; l.g.position.lerpVectors(l.dep, but, doux(0, .75, u)).add(V(Math.sin(u * 9) * 1.1 * w * Math.min(1, u * 5), Math.sin(u * 7) * .5 * w, 0)); l.g.scale.setScalar((l.e || 1) * (1 + .5 * doux(0, .5, u)) * (1 - .4 * doux(.7, 1, u))); if (Math.random() < dt * 26) effets.gerbe(l.g.position.clone(), 1, [l.couleur], { force: .4, haut: .4, g: 1.5, taille: .22 }); } if (pt > 2.9) { phase = 'sort'; transition(retourCoffre); } }
    if (phase === 'coffre') avancerCoffre(dt); if (phase === 'finale') avancerFinale(dt); effets.tick(dt); animerMain(dt); mus.vivre(st, (v?.musique ?? 1) * (phase === 'finale' && !dormeur ? .5 : 1));
  }
  let arr = null; // la lueur qui arrive dans son étoile
  function retourCoffre() { const n = G.boite?.n || 1; montrerCoffre(n - 1, true); cadreCoffre(innerWidth < innerHeight ? { L: 5.8, H: 8.4, y: 1.3 } : {}, true); arr = creerLueur((n - 1) % 5); arr.vole = true; arr.humeur = 'rit'; groupe.add(arr.g); arr.g.position.set(-4, 5, 3); }
  function avancerCoffre(dt) {
    const n = G.boite?.n || 1; if (arr) { const u = borne((pt - .3) / 1.15), b = coffre.place(n - 1); arr.tick(dt, T); arr.g.position.set(-3.6, 4.6, 3.4).lerp(b, doux(0, 1, u)).add(V(0, Math.sin(u * Math.PI) * 1.1, Math.sin(u * Math.PI) * 1.2)); arr.g.scale.setScalar(1.1 * (1 - .75 * doux(.6, 1, u))); if (u >= 1) { effets.gerbe(b, 16, [arr.couleur, '#fff'], { force: 1.6, haut: 2 }); liberer(arr.g); arr = null; coffre.remplir(n); coffre.secoue = .7; etoiles(n, true); jouerSon('etoile', 4 + n); if (n >= NB) { phase = 'finale'; pt = 0; finale = false; coffre.secoue = 1.4; mus.air('lever'); return; } attendu.push([pt + .55, () => { const e = sc.ecran(coffre.g.position.clone().add(V(0, 2.9, 1.2))); psst.style.left = borne(e.x + 90, 90, innerWidth - 90) + 'px'; psst.style.top = Math.max(90, e.y) + 'px'; rejouer(psst); jouerSon('psst'); coffre.secoue = .35; }]); } } else if (pt > 3.3 && phase === 'coffre') { phase = 'sort'; suivante(); }
  }
  function avancerFinale(dt) {
    if (pt > .9 && !finale) { finale = true; jouerSon('coffre'); sc.lumiere({ cle: .55, hemi: .8 }); cadreCoffre(innerWidth < innerHeight ? { L: 6.2, H: 9.6, y: 2.3 } : { H: 7.6, y: 2.45, inc: .3 }); }
    if (!finale) return; coffre.ouvert = borne((pt - 1.1) / 1.2); if (pt > 1.7 && !dormeur) { dormeur = creerDormeur(quel()); groupe.add(dormeur.g); dormeur.f.humeur = 'dort'; effets.gerbe(V(0, 2.2, .3), 40, ['#ffe2a8', '#ffb8d8', '#b8d8ff'], { force: 3, haut: 5, taille: .24, duree: 1.6 }); }
    if (dormeur) { const u = borne((pt - 1.7) / 2.2), k = doux(0, 1, u); dormeur.g.position.set(0, 1.5 + k * 2.5, -.3 + k * 1.5); dormeur.g.scale.setScalar(.25 + .75 * k); dormeur.tick(dt, T, sc.cam.position); if (pt > 3.6 && dormeur.f.humeur === 'dort') { dormeur.f.humeur = 'content'; jouerSon('gagne'); } if (pt > 4.8 && dormeur.f.humeur === 'content') { dormeur.f.humeur = 'rit'; sc.cielDe([...cielActuel(), quel()], quel() === 3 ? 1 : 0); sc.lumiere(quel() === 3 ? { cle: 1.1, hemi: 1.5, env: 1.4 } : { cle: .9, hemi: 1.1 }); } if (Math.random() < dt * 9) effets.gerbe(dormeur.g.position.clone().add(V(rnd(-1.4, 1.4), rnd(-1, 1.2), .4)), 1, ['#fff3d0', '#ffd0e8'], { force: .3, haut: .8, g: 0, taille: .2, duree: 1.2 }); }
    if (pt > 7.2 && st === 'play') fin();
  }
  function fin() {
    const i = quel(), tout = i === 3; phase = 'end'; G.coffres++; delete G.boite; sauver(); setSt('end'); const d = innerWidth < innerHeight; cadreCoffre(d ? { L: 6.4, H: 11.5, y: .2 } : { x: -2.2, L: 10, H: 7.8, y: 2.4, inc: .3 }); phase = 'finale'; finale = true; pt = 7;
    fiche(`<h2 class="phrase">${['La lune dormait là\u00a0!', 'Une comète cachée\u00a0!', 'Un nuage tout doux\u00a0!', 'Le soleil se lève\u00a0!'][i]}</h2><p>${tout ? (G.coffres === 4 ? 'Le ciel est au complet. C\'est toi qui l\'as réveillé.' : 'Et voilà le matin, encore une fois.') : 'Le ciel l\'attendait. Mais… psst… un autre coffre chuchote.'}</p>${serie(5)}${record()}<div class="go">${bouton('Space', 'Rejouer', 'Espace', true)}${bouton('Escape', 'La Récré', 'Échap')}</div>`);
  }
  const encore = () => transition(() => { panel.innerHTML = ''; sc.ambiance(quel()); mus.air(AIRS[quel()]); begin(true); });

  /* ── Commandes ── */
  function pause() { if (st !== 'play') return; mains.lacher(true); setSt('pause'); fiche(`<h2>Pause</h2>${serie(G.boite?.n || 0)}<div class="go">${bouton('Space', 'Reprendre', 'Espace', true)}${bouton('KeyR', 'Recommencer', 'R')}${bouton('Escape', 'La Récré', 'Échap')}</div>`); }
  function reprendre() { if (st !== 'pause') return; panel.innerHTML = ''; setSt('play'); last = 0; }
  const partir = () => { if (sonAvant !== null && audio.mode !== sonAvant) audio.regler(sonAvant); sauver(); done({ score: G.resolues.length }); };
  const surTouche = e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const c = e.code; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c) || (c === 'Tab' && st === 'play')) e.preventDefault(); if (st === 'load') return;
    if (st === 'play') { if (c === 'Escape' && mains.tenu) { mains.lacher(true); return; } if (c === 'Escape' || c === 'KeyP') { if (!e.repeat) pause(); return; } if (e.repeat && !c.startsWith('Arrow')) return; if (c === 'KeyI' || c === 'KeyH') return indice(); if (c === 'KeyR') return refaire(); if (c === 'Enter' && mains.secondaire()) return; if (phase === 'jeu' || phase === 'entree') mains.touche(c, e.shiftKey); else if (c === 'Space' && phase === 'coffre' && pt > 1.8) pt = Math.max(pt, 3.3); return; }
    if (e.repeat) return; if (c === 'Escape') return partir(); if (st === 'intro' && c === 'Space') return begin(); if (st === 'pause') { if (c === 'Space' || c === 'KeyP') reprendre(); if (c === 'KeyR') { panel.innerHTML = ''; begin(true); } return; } if (st === 'end' && c === 'Space' && !ir) encore();
  };
  addEventListener('keydown', surTouche); const surTaille = () => { sc?.taille(); if (st === 'intro') decaler(true); }; addEventListener('resize', surTaille);

  let finesse = null; function boucle(now) { if (dead) return; raf = requestAnimationFrame(boucle); if (vis.off) return; const dt = last ? Math.min(.05, Math.max(0, (now - last) / 1000)) : .016; last = now; if (st !== 'pause') pas(dt); else mus.vivre(st); (finesse ||= creerFinesse(k => sc.affiner(k), { bas: sc.bas })).image(now, T > 4 && st !== 'pause'); sc.rendre(st === 'pause' ? 0 : dt, mains.pt.la ? mains.pt.px : 0, mains.pt.la ? mains.pt.py : 0); }
  Promise.race([document.fonts.load('900 60px Grandstander', 'Ps0123456789'), new Promise(r => setTimeout(r, 2500))]).catch(() => { }).then(() => { if (dead) return; sc = creerScene(root, tactile); effets = new Effets(sc.S); coffre = creerCoffre(); sc.S.add(coffre.g); mains = creerMains({ sc, cadre: root, tactile, jouer, son: jouerSon, main, secret, touche: () => { if (idE === 'patience' && (phase === 'jeu' || phase === 'entree')) jouer(['touche', 'rien']); } }); intro(); sc.rendre(.016); preparerMatieres(sc.R, sc.S, sc.cam); $('.charge').remove(); raf = requestAnimationFrame(boucle); if (Q.has('enigme') && Q.has('test')) begin(true); });

  return {
    etat: () => st, bilan: () => ({ score: resolus, gagne: st === 'end' }), pause, reprendre, sonNeuf() { }, destroy() { dead = true; cancelAnimationFrame(raf); mus.arreter(); removeEventListener('keydown', surTouche); removeEventListener('resize', surTaille); mains?.destroy(); sc?.R.dispose(); },
    dbg: { stop() { cancelAnimationFrame(raf); }, releve() { // pour la version Rust (outils/scene-test/vivant/relever.mjs) : le grenier, puis chaque énigme montée à part, cachée
        vider(); const r = sc.releve(), T0 = r.textures, en = {}, cache = g => { g.visible = false; sc.S.add(g); return g; }, vrai = ctx.lueurDe; ctx.releve = true; ctx.lueurDe = () => ({ g: lot(), o: lot(), f: {} });
        const choix = { ombre: { a: 9, b: 6, ang: 1 }, glace: { b: ['feu', 'vent', 'radio'], cote: 1 }, graine: { sacs: ['fleur', 'champi', 'haricot'], cote: 1 }, cameleon: { but: [1, 1, 0], ordre: [0, 1, 2] }, ampoule: { cote: 1, ordre: 0 } };
        for (const id in REGLES) { const R = REGLES[id]; let n = 5; do P = choix[id] || R.tirer(graine(n++)); while (id === 'toboggan' && !(P.vis.some(Boolean) && [[0], [1, 2], [3, 4, 5], [6, 7, 8, 9]].every(L => L.some(k => !P.vis[k])))); ctx.planches = []; mains.vider(); E = R.debut(P); groupe = cache(lot()); ctx.E = E; ctx.P = P; ctx.teinte = 0; const q = SCENES[id](ctx); q.finir?.(); en[id] = { racine: groupe, ...q.noms }; r.plus[id] = q.plus || {}; for (const k in q.textures) T0[id + '.' + k] = [q.textures[k]]; groupe = null; } ctx.lueurDe = vrai; mains.vider();
        const l = creerLueur(0); cache(l.g); const dor = [0, 1, 2, 3].map(i => { const d = creerDormeur(i); cache(d.g); return d.noms; }), SG = [['?', '#ffd23f'], ['?', '#ffd166'], ['?', '#8fdcff'], ['!', '#ffd166'], ['!', '#ff8f7a'], ['Brr', '#9fdcff'], ['↓', '#8fdcff'], ['↑', '#8fdcff'], ['Coin', '#ffd166'], ['Z', '#c8d8ff'], ['♥', '#ff8fa8'], ...['♪', '♫'].flatMap(n => TEINTES.map(c => [n, c])), ...TEINTES.map((_, i) => [texSigne(i), ''])], signes = lesSignes(SG), eclat = unEclat(); signes.forEach(cache); cache(eclat);
        const bois = new THREE.Scene(), plans = BOIS.map(b => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), b.m); m.frustumCulled = false; bois.add(m); return m; }), plan = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); BOIS.forEach((b, i) => { T0['bois' + i] = [b.t]; }); sc.ambiance(0); vider();
        return { ...r, scenes: { ...r.scenes, bois }, cameras: { ...r.cameras, plan }, cibles: BOIS.map(b => b.t), noms: { ...r.noms, ...en, coffre: coffre.noms, lueur: l.noms, dor, signes, eclat, ...mains.noms, plans } }; },
      vis, get sc() { return sc; }, get E() { return E; }, get R() { return R; }, get v() { return v; }, get mains() { return mains; }, get phase() { return phase; }, get coffre() { return coffre; }, G, ctx, charger: (id, P) => { if (st !== 'play') { setSt('play'); panel.innerHTML = ''; G.boite ||= { L: [id, id, id, id, id], n: 0 }; } ir = null; iris.className = 'iris p-iris'; charger(id, P); }, jouer, begin, gagner, indice, coup: () => R.conseil(E),
      // avance sans attendre ; auto : joue le bon geste toutes les « cadence » secondes
      sim(s, cadence = 0) { let a = cadence; const h = 1 / 60; for (let i = 0; i < s * 60; i++) { if (cadence && phase === 'jeu' && (a -= h) < 0) { a = cadence; const c = R.conseil(E); if (c && c[0] !== 'attend') { if (c[0] === 'son') document.querySelector('.son').click(); else jouer(c); } } pas(h); } sc.rendre(1 / 60); return { phase, id: idE, n: G.boite?.n, st }; }, rendre: (dt = .016) => sc.rendre(dt), boutCoffre(n) { montrerCoffre(n, true); cadreCoffre({}, true); } } };
}
