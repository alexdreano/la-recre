// La version en cubes : une vraie table de jeu posée par-dessus les pages du site. On touche un bloc pour voir sa fiche, on l'attrape pour le lancer ou l'empiler.
// Chaque page du site a sa façon de garnir la table (cubes-pages.js) ; on passe de l'une à l'autre sans rien recharger.
import { chercher } from './recherche.js';
import { idDe, trouver, garderMode, favoris } from './carnet.js';
import { trier, filtrer, nombre, TRIS, FILTRES, MOTEURS, moteur, choisirMoteur, chiffres as demander } from './tris.js';
import { tirer } from './tirage.js';
import { sombre, nomTheme } from './theme.js';
import { creerPages, NOMS } from './cubes-pages.js';
const H = document.documentElement, boite = document.createElement('div'), $ = s => boite.querySelector(s), corps = boite; let test = new URLSearchParams(location.search).has('test'), T = null;
const ICO = {
  accueil: '<path d="M4 15.500 16 5l12 10.500V26a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#e2553f"/><rect x="12.500" y="18" width="7" height="10" rx="1.500" fill="#fff4dc"/>',
  jeux: '<g stroke="#8a4a26" stroke-width="1.500"><rect x="4" y="17" width="11" height="10" rx="2.500" fill="#f3b562"/><rect x="17" y="17" width="11" height="10" rx="2.500" fill="#3f9fb0"/><rect x="10.500" y="5" width="11" height="10" rx="2.500" fill="#e87a9b"/></g>',
  concept: '<path d="M16 3a9 9 0 0 0-5 16.500V23h10v-3.500A9 9 0 0 0 16 3z" fill="#ffc24a"/><path d="M12 26h8M13.500 29h5" stroke="#8a4a26" stroke-width="2.600" stroke-linecap="round"/>',
  chiffres: '<rect x="4" y="17" width="7" height="11" rx="2.500" fill="#e87a9b"/><rect x="12.500" y="10" width="7" height="18" rx="2.500" fill="#f3b04a"/><rect x="21" y="4" width="7" height="24" rx="2.500" fill="#3f9fb0"/>',
  galerie: '<rect x="3.500" y="4" width="25" height="24" rx="3.500" fill="#f3b562" stroke="#8a4a26" stroke-width="1.500"/><rect x="7.500" y="8" width="17" height="16" rx="1.500" fill="#8fd3ee"/><path d="M11 15.500 11.500 10.500 15 13h2l3.500-2.500.5 5q.500 6-5 6t-5-6z" fill="#e2553f"/><circle cx="14" cy="16.500" r="1.100" fill="#3a1c12"/><circle cx="18" cy="16.500" r="1.100" fill="#3a1c12"/>',
  carnet: '<rect x="6" y="3" width="21" height="26" rx="3.500" fill="#2f9468"/><rect x="11" y="8" width="12" height="7" rx="2" fill="#fff4dc"/><path d="M4 9h5M4 16h5M4 23h5" stroke="#8a4a26" stroke-width="2.600" stroke-linecap="round"/>',
};
const svg = d => `<svg viewBox="0 0 32 32" aria-hidden="true">${d}</svg>`;
boite.id = 'cubes'; boite.dataset.st = 'load';
boite.innerHTML = `<canvas id="table" aria-hidden="true"></canvas><h1 class="titre"></h1>
<form class="barre" role="search"><input type="search" placeholder="Chercher un jeu…" aria-label="Chercher un jeu" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><select class="tri" aria-label="Trier">${Object.entries(TRIS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select><select class="voir" aria-label="Montrer">${Object.entries(FILTRES).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select><select class="moteur" aria-label="Moteur">${Object.entries(MOTEURS).map(([k, t]) => `<option value="${k}">${k ? t : 'Moteur'}</option>`).join('')}</select></form>
<nav class="onglets" aria-label="Menu">${Object.entries(NOMS).map(([k, t]) => `<a data-page="${k}">${svg(ICO[k])}<span>${t}</span></a>`).join('')}</nav>
<div class="bulle" aria-hidden="true"><b></b><span></span><small></small></div>
<div class="outils">
  <button type="button" class="o-simple" aria-label="Revenir au site simple">${svg('<rect x="4" y="5" width="24" height="22" rx="4" fill="#fff" stroke="#2f7f86" stroke-width="2.400"/><path d="M4 11h24" stroke="#2f7f86" stroke-width="2.400"/><path d="M9 17h14M9 22h8" stroke="#e2553f" stroke-width="2.600" stroke-linecap="round"/>')}<span>Site simple</span></button>
  <a class="o-aide" data-page="aide" aria-label="Aide">${svg('<circle cx="16" cy="16" r="12.500" fill="#2f9468"/><path d="M12 12.500q.5-4 4.300-4 4 0 4 3.600 0 2.300-2.400 3.600-1.800 1-1.800 3" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="16.100" cy="23" r="1.900" fill="#fff"/>')}</a>
  <button type="button" class="hasard" aria-label="Un jeu au hasard">${svg('<rect x="5" y="5" width="22" height="22" rx="6.500" fill="#e2553f"/><path d="M7 11q1-4 5-4h8" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/><g fill="#fff"><circle cx="11" cy="11.500" r="2.300"/><circle cx="21" cy="11.500" r="2.300"/><circle cx="16" cy="16" r="2.300"/><circle cx="11" cy="20.500" r="2.300"/><circle cx="21" cy="20.500" r="2.300"/></g>')}</button>
  <button type="button" class="ranger" aria-label="Tout ranger (R)">${svg('<path d="M7 28 9 17h14l2 11z" fill="#f3b562" stroke="#8a4a26" stroke-width="1.500" stroke-linejoin="round"/><path d="M12 28l.6-6M16 28v-6M20 28l-.6-6" stroke="#8a4a26" stroke-width="1.600" stroke-linecap="round"/><rect x="8" y="13" width="16" height="5" rx="2" fill="#3f9fb0"/><path d="M16 13V3" stroke="#c9713a" stroke-width="3.400" stroke-linecap="round"/>')}</button>
  <button type="button" class="lumiere theme" aria-label="Changer de thème">${svg('<g class="t-c"><circle cx="16" cy="16" r="6.500" fill="#ffb52e"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.800 6.800l2.800 2.800M22.400 22.400l2.800 2.800M25.200 6.800l-2.800 2.800M9.600 22.400l-2.800 2.800" stroke="#ff9a2e" stroke-width="3" stroke-linecap="round"/></g><path class="t-n" d="M21 4.500A12 12 0 1 0 28 21 10.500 10.500 0 0 1 21 4.500z" fill="#7d86ea"/><g class="t-s"><circle cx="16" cy="16" r="11" fill="#ffb52e"/><path d="M16 5a11 11 0 0 1 0 22z" fill="#5b62c9"/></g>')}</button>
  <button type="button" class="son" aria-label="Couper le son">${svg('<path d="M5 12.500v7h5l7 6v-19l-7 6z" fill="#2f7f86"/><path class="onde" d="M21 11.500q3.500 4.500 0 9M24.500 8q6 8 0 16" fill="none" stroke="#2f7f86" stroke-width="3" stroke-linecap="round"/><path class="croix" d="M22 12.500l7 7M29 12.500l-7 7" stroke="#e2553f" stroke-width="3.200" stroke-linecap="round"/>')}</button>
</div>
<nav class="liste" aria-label="Sur la table"></nav><dialog class="papier" aria-label="Page"><button type="button" class="fermer-p" aria-label="Fermer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><div class="texte"></div></dialog><div class="voile" aria-hidden="true"></div>`;

// ouvrir({ page, racine, P, fiche, chiffres }) : appelée par site.js, autant de fois que l'on passe aux cubes
export async function ouvrir(o) {
  H.dataset.mode = 'cubes'; if (T) { T.revenir(); return; }
  if (!boite.isConnected) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = o.racine + 'portail/cubes.css'; await Promise.race([new Promise(r => { l.onload = r; l.onerror = r; document.head.append(l); }), new Promise(r => setTimeout(r, 3000))]); document.body.append(boite); }
  try { T = await demarrer(o); } catch (e) { boite.remove(); throw e; }
}

async function demarrer({ page: chargee, racine, P: projets, fiche, chiffres }) {
  const THREE = await import('three'), { creerScene } = await import('./cubes-scene.js'), { creerObjets, BL, BH, BP } = await import('./cubes-objets.js'), { planche, passe, BRUIT } = await import('./cubes-bois.js'), { creerSons } = await import('./cubes-sons.js'), { creerPieces } = await import('./cubes-pieces.js');
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = (x = 0, y = 0, z = 0, o = 'YXZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o)), HAUT = V(0, 1, 0);
  const canvas = $('#table'), liste = $('.liste'), la = () => H.dataset.mode === 'cubes', tactile = matchMedia('(pointer: coarse)').matches, calme = matchMedia('(prefers-reduced-motion: reduce)').matches, borne = (v, a, b) => Math.max(a, Math.min(b, v)), au = a => a[Math.random() * a.length | 0], hasard = (a, b) => a + Math.random() * (b - a);
  await Promise.race([document.fonts.load('40px "Paytone One"', 'LARÉC'), new Promise(r => setTimeout(r, 2500))]).catch(() => { });
  const sc = creerScene(canvas, tactile), { S, cam, R } = sc, sons = creerSons(), hetre = planche(R, tactile ? 768 : 1024), F = creerObjets(R, hetre, tactile);

  let P = null, monde = null, file = null; const PAS = 1 / 60;
  const cache = (o, v) => { o.absent = v; o.mesh.visible = o.ombre.visible = !v; if (o.lueur) o.lueur.visible = !v; if (o.body) o.body.setEnabled(!v); };
  // ——— Les objets ———
  const objets = [], blocs = projets.map(p => { const b = F.bloc({ ...p, image: racine + p.image }); b.p = p; b.titre = p.titre; b.texte = p.texte; return b; }), K = creerPieces(hetre, tactile);
  const lettres = [...'LARÉCRÉ'].map((c, i) => F.lettre(c, ['#dd4b3a', '#2f7fb5', '#2f9468', '#d2487f', '#e08a26', '#7a57c4', '#23909c'][i], [0, 2, 4, 5, 4, 7, 5][i]));
  const de = F.de(), snail = F.escargot(), toupie = F.toupie(), gomme = F.gomme(), crayons = ['#2f7fc9', '#e2503c', '#2f9e68'].map(F.crayon), billes = [['#3f8fe0', '#bfe8ff'], ['#e2487a', '#ffd9a0'], ['#35a876', '#e8ff9a'], ['#8a5bd0', '#ffb8e8'], ['#f09a2e', '#fff0b0']].map(([a, b], i) => F.bille(a, b, i === 0 ? .33 : .25));
  const gO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), douce = tacheDouce();
  function tacheDouce() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), im = x.createImageData(128, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const u = Math.abs(i / 63.5 - 1), v = Math.abs(j / 63.5 - 1), d = Math.hypot(Math.max(u - .5, 0), Math.max(v - .5, 0)) / .5, a = Math.max(0, 1 - d); im.data[(j * 128 + i) * 4 + 3] = 255 * a * a * (3 - 2 * a); } x.putImageData(im, 0, 0); return new THREE.CanvasTexture(c); }
  function ajoute(o) {
    Object.assign(o, { pos: o.mesh.position.clone(), rot: o.mesh.quaternion.clone(), pp: V(), pr: Q(), hp: V(), hr: Q(), dec: V(), dr: V(), ech: V(1, 1, 1), lev: 0, vit: V(), geste: null });
    o.ombre = new THREE.Mesh(gO, new THREE.MeshBasicMaterial({ map: douce, color: '#2a0a10', transparent: true, depthWrite: false, opacity: .55 })); o.ombre.renderOrder = 1; o.ombre.position.y = .012; S.add(o.ombre, o.mesh); o.mesh.traverse(m => { m.userData.o = o; }); objets.push(o); cache(o, true); if (monde) creerCorps(o); return o;
  }
  [...blocs, ...lettres, de, snail, toupie, gomme, ...crayons, ...billes].forEach(ajoute);
  // tache de lumière colorée derrière chaque bille, comme à travers du verre
  for (const b of billes) { b.lueur = new THREE.Mesh(gO, new THREE.MeshBasicMaterial({ map: douce, color: b.coul, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5 })); b.lueur.material.map = eclat(); b.lueur.renderOrder = 2; b.lueur.visible = !b.absent; S.add(b.lueur); }
  function eclat() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#999'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

  // ——— Rangement : chaque page donne ses rangées, la table choisit la disposition qui remplit le mieux l'écran ———
  let murs = [], ppu = 60, portrait = false, page = chargee, eA = 0, actifs = [], mots = []; const et = { q: '', tri: 'choix', f: 'tous' };
  const pages = creerPages({ projets, blocs, lettres, K, ajoute, chiffres, et, BL, BP, BH, Q, chercher, trier, filtrer, dansotte: o => dansotte(o) });
  function cadrer(e, fin) {
    eA = e; const k = sc.cadrer(innerWidth, innerHeight, 0, e); murs = k.murs; ppu = k.pxParUnite; feuille.scale.set(k.X / dimT[0], 1, k.Z / dimT[1]); trait.uniforms.d.value.set(k.X, k.Z); if (!fin) return;
    const g = (tactile ? 1500 : 2500) / Math.max(k.X, k.Z), a = Math.round(k.X * g), b = Math.round(k.Z * g); if (trace.width !== a || trace.height !== b) { trace.setSize(a, b); vider(); }
  }
  function disposer() { // calcule où va chaque objet (hp, hr) et rend la hauteur de table à montrer
    const w = innerWidth, h = innerHeight, court = h < 480, petit = Math.min(w, h) < 480; portrait = w < h * .9;
    const hautPx = portrait ? (page === 'jeux' ? 184 : page === 'accueil' ? 66 : 70) : court ? (page === 'accueil' ? 58 : 60) : page === 'accueil' ? 22 : 84, basPx = portrait ? 82 : court ? 8 : 84, cote = portrait ? .12 : court ? 1.9 : 2.5, bord = portrait ? .95 : 1.25, pied = portrait ? 1.75 : 0;
    let m = null; for (const L of pages[page]({ portrait, court, petit })) { const larg = Math.max(...L.map(r => r.L.reduce((a, o) => a + (o.dim?.[0] ?? o.w ?? 0), 0) + (r.g ?? .3) * (r.L.length - 1))), haut = L.reduce((a, r) => a + r.d, 0), e = Math.max((larg + 2 * cote + bord) / (w / h), (haut + pied + bord * .8) / (1 - (hautPx + basPx) / h)); if (!m || e < m.e) m = { L, larg, haut, e }; }
    const u = h / m.e, libre = m.e - m.haut - pied - bord * .8 - (hautPx + basPx) / u, aere = Math.max(0, Math.min(portrait ? .6 : .2, libre * .7 / m.L.length)), total = m.haut + aere * m.L.length; let z = -total / 2 - pied / 2 + (hautPx - basPx) / 2 / u; const z0 = z;
    actifs = []; const presents = new Set(), ecrits = [];
    for (const r of m.L) {
      const n = r.L.length, g = r.g ?? .3, l = r.L.reduce((a, o) => a + (o.dim?.[0] ?? o.w ?? 0), 0) + g * (n - 1); let x = r.gauche ? -m.larg / 2 : -l / 2; const zc = z + r.d / 2 + aere / 2; z += r.d + aere;
      for (const o of r.L) { const lo = o.dim?.[0] ?? o.w ?? 0; if (o.mot) ecrits.push({ mot: o.mot, x: x + lo / 2, z: zc }); else if (o.dim) { const y = o.dim[1] / 2; o.hp.set(x + lo / 2, y, zc + (o.type === 'lettre' ? (lettres.indexOf(o) % 2 ? .05 : -.05) : 0)); o.hr.copy(o.pose ? o.pose() : Q(0, hasard(-.045, .045) * (o.type === 'lettre' ? 2.4 : 1), 0)); presents.add(o); if (o.type !== 'lettre' && o.type !== 'petit') actifs.push(o); } x += lo + g; }
    }
    // les jouets : sur les côtés, ou au bas de la table quand l'écran est debout
    cadrer(m.e, true); const G = m.larg / 2, D = m.e * (w / h) / 2 - .62, mg = (G + D) / 2, zc = (z0 + z) / 2, Hd = court ? m.e / 2 - 1.5 : Math.max(m.e * .3, Math.min(total / 2, 3.1)), R0 = .25, jou = []; const met = (o, x, y, z, r) => { o.hp.set(x, y, z); o.hr.copy(r); jou.push(o); };
    if (portrait) { const zb = z + .9 + Math.min(.6, libre * .12); met(snail, -D + 1.1, .425, zb + .1, Q(0, .3, 0)); met(de, -D + 2.75, .37, zb - .35, Q(0, .4, 0)); met(billes[0], -D + 2.5, .33, zb + .6, Q()); met(billes[1], -D + 3.3, R0, zb + .5, Q(1)); met(crayons[0], D - 1.5, .135, zb - .35, Q(0, .06, 0)); met(toupie, D - .75, .41, zb + .45, Q(0, 2.6, 1.36)); met(billes[2], D - 1.75, R0, zb + .45, Q(2)); }
    else if (court) { met(snail, mg, .425, zc - Hd * .3, Q(0, 2.2, 0)); met(de, mg - .35, .37, zc + Hd * .3, Q(0, .5, 0)); met(toupie, mg + .35, .41, zc + Hd * .72, Q(0, 2.2, 1.36)); met(billes[0], mg + .5, .33, zc + Hd * .25, Q(.4)); met(billes[1], mg - .5, R0, zc + Hd * .85, Q(1)); }
    else {
      met(snail, -mg, .425, zc - Hd * .62, Q(0, .5, 0)); met(crayons[0], -mg - .32, .135, zc + Hd * .14, Q(0, 1.32, 0)); met(crayons[1], -mg + .34, .135, zc + Hd * .26, Q(0, 1.72, 0)); met(gomme, -mg + .1, .16, zc + Hd * .93, Q(0, .35, 0));
      met(de, mg - .25, .37, zc - Hd * .38, Q(0, .5, 0)); met(toupie, mg - .25, .41, zc + Hd * .14, Q(0, 2.2, 1.36)); met(crayons[2], mg + .62, .135, zc - Hd * .02, Q(0, 1.5, 0)); met(billes[0], mg - .5, .33, zc + Hd * .52, Q(.4)); met(billes[1], mg + .22, R0, zc + Hd * .56, Q(1)); met(billes[2], mg - .1, R0, zc + Hd * .76, Q(2)); met(billes[3], mg + .55, R0, zc + Hd * .8, Q(3)); met(billes[4], mg - .62, R0, zc + Hd * .88, Q(4));
    }
    for (const o of jou) { presents.add(o); for (const b of o.type === 'crayon' ? [-1.42, 1.42] : [0]) { const p = V(b, 0, 0).applyQuaternion(o.hr).add(o.hp), q = sc.dedans(p.clone(), murs, o.type === 'crayon' ? .16 : o.type === 'escargot' ? .72 : Math.max(o.dim[0], o.dim[2]) / 2 + .04); o.hp.x += q.x - p.x; o.hp.z += q.z - p.z; } }
    for (const o of actifs) sc.dedans(o.hp, murs, 0); return { e: m.e, presents, ecrits };
  }
  // Pose la page sur la table. Les pièces de trop s'envolent, les nouvelles tombent du ciel, les autres changent de place.
  let cadrage = null;
  function garnir(anime) {
    lacher(); arreterToupie(); if (ouvre) rendreBloc(true); vols.clear(); retour = null; tirage = null; const e0 = eA, D = disposer(), av = new Set(objets.filter(o => !o.absent)); for (const o of objets) o.vol = null; mots.forEach(m => { S.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); });
    mots = D.ecrits.map(({ mot, x, z }) => { const m = K.inscription(mot); m.position.x = x; m.position.z = z; S.add(m); m.material.opacity = anime && !calme ? 0 : 1; return m; }); if (monde) murer(); lister();
    if (!anime || calme) { for (const o of objets) { cache(o, !D.presents.has(o)); o.pos.copy(o.hp); o.rot.copy(o.hr); o.pp.copy(o.pos); o.pr.copy(o.rot); if (o.body) { o.body.setBodyType(P.RigidBodyType.Dynamic, false); pose(o); o.body.setLinvel({ x: 0, y: 0, z: 0 }, false); o.body.setAngvel({ x: 0, y: 0, z: 0 }, false); o.body.sleep(); } } cadrage = null; allumer(false); bougeait = 3; return; }
    if (e0 && Math.abs(e0 - D.e) > .02) { cadrage = { a: e0, b: D.e, t: 0 }; cadrer(e0); } effacer = 1; sons.vent(.4, .1);
    let i = 0, j = 0; for (const o of objets) {
      const oui = D.presents.has(o); if (!oui && !av.has(o)) continue; o.geste = null;
      if (!oui) { const c = V(o.pos.x || .1, 0, o.pos.z).normalize(), l = 9 + D.e * .7; voler(o, V(c.x * l, 3, c.z * l), Q(hasard(-3, 3), hasard(-2, 2), hasard(-3, 3)), { duree: .5, dans: j++ * .008, arc: 1.5, fin: () => cache(o, true) }); }
      else if (!av.has(o)) { cache(o, false); o.pos.copy(o.hp).setY(10 + Math.random() * 2); o.rot.copy(o.hr).multiply(Q(hasard(-.6, .6), hasard(-.4, .4), hasard(-.6, .6))); o.pp.copy(o.pos); o.pr.copy(o.rot); if (o.body) pose(o); voler(o, o.hp, o.hr, { duree: .56, dans: .14 + (i++) * Math.min(.024, .62 / D.presents.size), rebond: true, fin: () => { if (o.type !== 'petit') gicle(o.hp.clone().setY(.03), 2, { t: .1 }); } }); }
      else voler(o, o.hp, o.hr, { duree: .6, dans: i++ * .012, arc: .8 + Math.random() });
    }
    retour = () => { };
  }

  // ——— Le tracé des crayons, gardé sur la table ———
  const dimT = [20, 14], trace = new THREE.WebGLRenderTarget(tactile ? 1400 : 2400, tactile ? 980 : 1680, { depthBuffer: false }), feuille = new THREE.Mesh(new THREE.PlaneGeometry(...dimT).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: trace.texture, transparent: true, depthWrite: false, roughness: .8, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  feuille.position.y = .009; feuille.receiveShadow = true; S.add(feuille);
  const trait = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { a: { value: new THREE.Vector2() }, b: { value: new THREE.Vector2() }, l: { value: .05 }, c: { value: new THREE.Color() }, g: { value: 0 }, d: { value: new THREE.Vector2(...dimT) } },
    vertexShader: 'uniform vec2 a,b,d; uniform float l; varying vec2 v; void main(){ vec2 n=min(a,b)-l*1.5,m=max(a,b)+l*1.5; v=mix(n,m,uv); gl_Position=vec4(v.x/d.x*2.,-v.y/d.y*2.,0.,1.); }',
    fragmentShader: BRUIT + 'uniform vec2 a,b; uniform float l,g; uniform vec3 c; varying vec2 v; void main(){ vec2 p=v-a,q=b-a; float h=clamp(dot(p,q)/max(dot(q,q),1e-6),0.,1.),e=length(p-q*h); float k=1.-smoothstep(l*.55,l,e); k*=g>.5?1.:smoothstep(.22,.7,n2(v*vec2(38.,85.))*.65+n2(v*150.)*.45)*.92; gl_FragColor=g>.5?vec4(0.,0.,0.,k*g):vec4(c*k,k); }' });
  const vider = () => { R.setRenderTarget(trace); R.setClearColor(0, 0); R.clear(); R.setRenderTarget(null); }; vider(); let effacer = 0;
  function tracer(a, b, l, c, g = 0) { const u = trait.uniforms; u.a.value.set(a.x, a.z); u.b.value.set(b.x, b.z); u.l.value = l; if (c) u.c.value.set(c); u.g.value = g; trait.blendSrc = g ? THREE.ZeroFactor : THREE.OneFactor; passe(R, trait, trace); }

  // ——— Poussière, confettis, ronds : un seul nuage de points ———
  const NP = 170, part = Array.from({ length: NP }, () => ({ v: V(), t: 0, d: 1 })), gP = new THREE.BufferGeometry(), aP = new Float32Array(NP * 3).fill(-99), aC = new Float32Array(NP * 3), aS = new Float32Array(NP); gP.setAttribute('position', new THREE.BufferAttribute(aP, 3)); gP.setAttribute('color', new THREE.BufferAttribute(aC, 3)); gP.setAttribute('t', new THREE.BufferAttribute(aS, 1));
  const mP = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 800 } }, vertexColors: true, vertexShader: 'attribute float t; varying vec3 c; varying float k; uniform float h; void main(){ c=color; k=t; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=abs(t)*h/-m.z; }', fragmentShader: 'varying vec3 c; varying float k; void main(){ vec2 p=gl_PointCoord-.5; float a=k>0.?1.-smoothstep(.1,.5,length(p)):(max(abs(p.x)*1.7,abs(p.y))<.42?1.:0.); gl_FragColor=vec4(c,a*(k>0.?.5:1.)); if(a<.02) discard; }' });
  const nuee = new THREE.Points(gP, mP); nuee.frustumCulled = false; nuee.renderOrder = 5; S.add(nuee); let iP = 0; const cT = new THREE.Color();
  function gicle(p, n, { c = '#f3d8b0', v = 3, haut = 2, t = .12, d = .6, conf = false } = {}) { if (calme) return; for (let i = 0; i < n; i++) { const k = iP++ % NP, q = part[k], a = Math.random() * 6.283, f = v * hasard(.4, 1); aP.set([p.x, Math.max(.05, p.y), p.z], k * 3); q.v.set(Math.cos(a) * f, haut * hasard(.4, 1.2), Math.sin(a) * f); q.t = 0; q.d = d * hasard(.7, 1.3); q.s = t * hasard(.6, 1.3) * (conf ? -1 : 1); q.g = conf ? 9 : 1.5; cT.set(Array.isArray(c) ? au(c) : c); aC.set([cT.r, cT.g, cT.b], k * 3); } gP.attributes.color.needsUpdate = true; }
  const anneau = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff0d0', transparent: true, depthWrite: false, opacity: 0 })); anneau.position.y = .02; S.add(anneau); let tA = 1;
  const CONF = ['#e2503c', '#ffc24a', '#2f8f98', '#e87a9b', '#7a57c4', '#fff4df'];

  // ——— Physique (Rapier) : chargée en arrière-plan, la table est déjà utilisable sans elle ———
  let parCol = new Map(), collMurs = [], reste = 0;
  const pose = o => { o.body.setTranslation(o.pos, true); o.body.setRotation(o.rot, true); };
  function creerCorps(o) {
    const d = P.RigidBodyDesc.dynamic().setTranslation(o.pos.x, o.pos.y, o.pos.z).setRotation(o.rot).setCcdEnabled(true).setAngularDamping(o.amA ?? .25).setLinearDamping(.08); o.body = monde.createRigidBody(d);
    const f = o.forme(P).setDensity(o.dens).setFriction(o.frot).setRestitution(o.reb).setActiveEvents(P.ActiveEvents.COLLISION_EVENTS); o.col = monde.createCollider(f, o.body); parCol.set(o.col.handle, o);
    if (o.absent) o.body.setEnabled(false); else o.body.sleep();
  }
  function murer() { for (const c of collMurs) monde.removeCollider(c, false); collMurs = murs.map(m => monde.createCollider(P.ColliderDesc.cuboid(m.l + 2, 1.5, m.n).setTranslation(m.p.x, 1.2, m.p.z).setRotation(m.q).setFriction(.3).setRestitution(.35))); }
  async function brancher() {
    const m = await import('rapier'); P = m.default?.World ? m.default : m; await P.init(); while (vols.size) await new Promise(r => setTimeout(r, 60));
    monde = new P.World({ x: 0, y: -26, z: 0 }); monde.timestep = PAS; monde.integrationParameters.numSolverIterations = 6; file = new P.EventQueue(true);
    monde.createCollider(P.ColliderDesc.cuboid(40, 1, 40).setTranslation(0, -1, 0).setFriction(.7).setRestitution(.2)); murer(); objets.forEach(creerCorps); corps.dataset.physique = '1';
  }

  // ——— Vols : poses animées (arrivée, rangement) ———
  const vols = new Set(); let retour = null;
  function voler(o, p, r, { duree = .7, dans = 0, arc = 1.6, fin, rebond = false } = {}) { o.vol = { a: o.pos.clone(), ra: o.rot.clone(), p: p.clone(), r: r.clone(), t: -dans, duree, arc, fin, rebond }; vols.add(o); if (o.body) o.body.setBodyType(P.RigidBodyType.KinematicPositionBased, true); }
  const saut = t => t < .62 ? (t / .62) ** 2 : 1 - .1 * Math.sin((t - .62) / .38 * Math.PI) * 1; // chute puis petit rebond
  function avancerVols(dt) {
    for (const o of vols) {
      const v = o.vol; v.t += dt; if (v.t < 0) continue; const k = Math.min(1, v.t / v.duree), e = v.rebond ? saut(k) : k * k * (3 - 2 * k);
      o.pos.lerpVectors(v.a, v.p, e); if (!v.rebond) o.pos.y += Math.sin(k * Math.PI) * v.arc; o.rot.slerpQuaternions(v.ra, v.r, v.rebond ? Math.min(1, k * 1.7) : e);
      if (v.rebond && !v.toc && k > .6) { v.toc = 1; sons.choc(o.son, o.ton, .45, o.pos.x / 9); }
      if (o.body) { o.body.setNextKinematicTranslation(o.pos); o.body.setNextKinematicRotation(o.rot); }
      if (k === 1) { vols.delete(o); o.vol = null; v.fin?.(); }
    }
    if (retour && !vols.size) { for (const o of objets) if (o.body && !o.absent) { o.body.setBodyType(P.RigidBodyType.Dynamic, true); pose(o); o.body.setLinvel({ x: 0, y: 0, z: 0 }, true); o.body.setAngvel({ x: 0, y: 0, z: 0 }, true); o.body.sleep(); } const f = retour; retour = null; f(); }
  }
  function ranger(fete = true) {
    if (ouvre || retour) return; lacher(); arreterToupie(); if (fete) { sons.vent(.5, .13); effacer = 1; }
    retour = () => { if (fete) [0, 2, 4, 5, 7].forEach((n, i) => sons.marimba(n, .2, i * .07)); };
    let i = 0; for (const o of objets) { if (o.absent) continue; o.geste = null; const loin = o.pos.distanceTo(o.hp) > .04 || o.rot.angleTo(o.hr) > .03; voler(o, o.hp, o.hr, loin ? { duree: calme ? .01 : .55 + Math.random() * .1, dans: calme ? 0 : i++ * .018, arc: 1.1 + Math.random() * 1.4, fin: () => { if (Math.random() < .4) sons.choc(o.son, o.ton, .3, o.pos.x / 9); gicle(o.hp.clone().setY(0), 2, { t: .1 }); } } : { duree: .01, arc: 0 }); }
  }

  // ——— Petites comédies : chaque jeu a la sienne (décalage visuel, la physique n'est pas dérangée) ———
  const s = Math.sin, GESTES = {
    chut: (t, o) => { o.dec.x = s(t * 3) * .07; o.dec.y = Math.abs(s(t * 6)) * .05; o.dr.z = s(t * 6) * .05; },
    miam: (t, o) => { const k = Math.abs(s(t * 9)); o.ech.set(1 + k * .05, 1 - k * .1, 1 + k * .05); o.dr.y = s(t * 4.5) * .04; },
    zou: (t, o) => { o.dec.y = .35 + s(t * 3) * .12; o.dr.z = s(t * 2.4) * .2; o.dr.x = s(t * 3.1) * .1; },
    hop: (t, o) => { const k = Math.abs(s(t * 6)); o.dec.y = k * .75; o.ech.set(1 + (1 - k) ** 4 * .08, 1 - (1 - k) ** 4 * .2, 1 + (1 - k) ** 4 * .08); },
    vroum: (t, o) => { o.dec.x = s(t * 60) * .014 + s(t * 5) * .1; o.dr.z = -s(t * 5 + 1) * .07; o.dec.y = .03; },
    gloups: (t, o) => { const k = s(t * 7); o.ech.set(1 + k * .07, 1, 1 - k * .05); o.dec.x = k * .06; },
    badaboum: (t, o) => { const k = Math.max(0, s(t * 5)); o.dec.y = k * .55; o.dr.z = s(t * 2.5) * .12 * k; },
    ding: (t, o) => { o.dr.y = s(t * 26) * .06 * Math.max(0, s(t * 4)); o.dec.y = .08; },
    pop: (t, o) => { const k = 1 + Math.max(0, s(t * 6)) * .1; o.ech.set(k, k, k); o.dec.y = (k - 1) * 2; },
    splatch: (t, o) => { const k = s(t * 8); o.ech.set(1 + k * .05, 1 - k * .12, 1 + k * .05); },
    plouf: (t, o) => { const k = Math.abs(s(t * 4)); o.dec.y = k * .55; o.dr.x = -s(t * 8) * .14; },
    froufrou: (t, o) => { o.dec.y = .3; o.dr.y = s(t * 3) * .35; o.dr.z = s(t * 6) * .05; },
    tofu: (t, o) => { o.dec.x = s(t * 34) * .022; o.dec.z = s(t * 41) * .012; o.ech.y = .94; },
    paf: (t, o) => { o.dec.x = Math.asin(s(t * 5)) * .09; o.dr.z = -s(t * 5) * .09; o.dec.y = .1; },
    patatras: (t, o) => { o.dr.z = s(t * 4) * .22; o.dec.y = .12 + Math.abs(s(t * 4)) * .15; },
    tralala: (t, o) => { o.dr.y = s(t * 5) * .09; o.dec.y = Math.abs(s(t * 5)) * .2; o.dr.z = s(t * 5) * .06; },
  };
  const gesteDe = o => (o.p && GESTES[idDe(o.p)]) || (o.type === 'plaque' ? GESTES.froufrou : GESTES.tralala);
  function dansotte(o, d = 1.1) { o.geste = { t: 0, d }; }

  // ——— Choisir, ouvrir ———
  // ——— Les chiffres : nombre de parties dans l'étiquette, étoile dorée sur le jeu du moment ; tout marche sans eux ———
  let vedette = null; const etoile = F.etoile(), coeurs = new Map();
  const compte = p => [p === vedette && 'Jeu du moment', favoris().has(idDe(p)) && 'Favori', nombre(chiffres(), p)].filter(Boolean).join(' · ');
  function decorer() { // l'étoile du jeu du moment et le cœur des favoris
    const C = chiffres(), s = p => C?.semaine?.[idDe(p)]?.parties || 0, b = [...blocs].sort((a, b) => s(b.p) - s(a.p))[0], v = b && s(b.p) >= 10 ? b : null, F = favoris(); vedette = v?.p || null; if (v) v.mesh.add(etoile); else etoile.removeFromParent();
    for (const b of blocs) { const oui = F.has(idDe(b.p)); if (oui && !coeurs.has(b)) { const c = K.coeur(...b.dim); b.mesh.add(c); coeurs.set(b, c); } else if (!oui && coeurs.has(b)) { coeurs.get(b).removeFromParent(); coeurs.delete(b); } } R.shadowMap.needsUpdate = true; bougeait = 3;
  }
  if (!chiffres()) demander().then(c => { if (!c) return; decorer(); if (page === 'accueil' || page === 'chiffres') attendre(() => garnir(true)); }); // déjà gardés : rien ne bouge
  const attendre = f => { const t = setInterval(() => { if (ouvre || prise || vols.size || fiche.ouverte) return; clearInterval(t); f(); }, 250); }; // on ne bouscule pas ce que le joueur est en train de faire
  addEventListener('favoris', () => { decorer(); if (la() && page === 'jeux' && (et.tri === 'choix' || et.f === 'favoris')) attendre(() => garnir(true)); });
  const bulle = $('.bulle'), voile = $('.voile'); let vise = null, ouvre = null, focus = null, bT = 0;
  function dire(t, x, p) { clearTimeout(bT); if (!t && !x) { bulle.classList.remove('la'); return; } bulle.firstElementChild.textContent = t || ''; bulle.lastElementChild.textContent = p ? compte(p) : ''; bulle.children[1].textContent = (x || '').replace(/ ([!?:;])/g, '\u00a0$1'); bulle.classList.add('la'); }
  const raconter = o => { if (o.type === 'bloc') dire(o.p.titre, o.p.texte, o.p); else if (o.titre && o.type !== 'plaque') dire(o.titre, o.texte); else if (o.type === 'plaque' && o.aide) dire('', o.aide); };
  function survoler(o) { if (vise === o) return; vise = o; canvas.style.cursor = o ? 'pointer' : 'default'; dire(); if (o && actifs.includes(o)) { raconter(o); sons.marimba(actifs.indexOf(o) % 8, .09, 0, o.pos.x / 9); } }
  // Un cube choisi vole jusqu'à la caméra pendant que sa fiche s'ouvre ; il retourne à sa place quand on la referme
  function ouvrir(o, onglet = false) {
    if (ouvre || fiche.ouverte) return; if (retour) { attendre(() => ouvrir(o)); return; } if (onglet) { open(racine + o.p.lien, '_blank', 'noopener'); return; } lacher(); dire(); sons.vent(.4, .14); const n = blocs.indexOf(o) % 5; [n, n + 2, n + 4].forEach((k, i) => sons.marimba(k, .24, i * .075));
    if (o.body) o.body.setEnabled(false); gicle(o.pos.clone().setY(.05), 12); ouvre = { o, t: 0, a: o.pos.clone(), r: o.rot.clone(), va: 0 }; voile.style.setProperty('--c', o.p.couleur);
  }
  function rendreBloc(sec) { if (!ouvre) return; const { o, a, r } = ouvre; ouvre = null; o.pos.copy(o.mesh.position); o.rot.copy(o.mesh.quaternion); o.pp.copy(o.pos); o.pr.copy(o.rot); if (o.body) { o.body.setEnabled(true); pose(o); } if (sec) return; voler(o, a, r, { duree: calme ? .01 : .5, arc: .2, fin: () => { if (o.body) { o.body.setBodyType(P.RigidBodyType.Dynamic, true); pose(o); o.body.setLinvel({ x: 0, y: 0, z: 0 }, true); o.body.setAngvel({ x: 0, y: 0, z: 0 }, true); } sons.choc('bois', 0, .5, o.pos.x / 9); gicle(o.pos.clone().setY(.04), 6); } }); }
  addEventListener('pageshow', e => { if (e.persisted) voile.classList.remove('la'); });
  let tirage = null;
  function auHasard() { // le dé saute, la lumière court de cube en cube et s'arrête sur le jeu tiré : tous participent, à chances égales
    if (tirage || ouvre || fiche.ouverte) return; const lancerDe = () => { if (de.body && !de.absent && !de.vol) { de.body.setLinvel({ x: hasard(-4, 4), y: 9, z: hasard(-3, 3) }, true); de.body.setAngvel({ x: hasard(-16, 16), y: hasard(-9, 9), z: hasard(-16, 16) }, true); } sons.glisse(300, 620, .22, .12); };
    if (page !== 'jeux' || et.q || et.f !== 'tous') { et.q = cQ.value = ''; et.f = $('.voir').value = 'tous'; if (page !== 'jeux') aller('jeux'); else garnir(true); attendre(auHasard); return; } if (retour) { attendre(auHasard); return; }
    const c = blocs.find(b => b.p === tirer(projets)), n = 15 + Math.random() * 5 | 0, s = []; for (let i = 0; i < n; i++) s.push(au(blocs.filter(b => b !== s.at(-1) && (i < n - 2 || b !== c)))); s[n - 1] = c; tirage = { s, i: 0, t: -.45 }; lancerDe();
  }
  // ——— Doigt et souris ———
  const ptr = { x: 0, y: 0, nx: 0, ny: 0, la: false, sol: V(0, 0, 0) }; let prise = null, geste = null;
  const viser = e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.nx = e.clientX / innerWidth * 2 - 1; ptr.ny = 1 - e.clientY / innerHeight * 2; ptr.la = true; ptr.sol.copy(sc.sur(ptr.nx, ptr.ny)); };
  function sous() { sc.ray.setFromCamera({ x: ptr.nx, y: ptr.ny }, cam); const h = sc.ray.intersectObjects(objets.filter(o => !o.absent).map(o => o.mesh), true).find(h => h.object.userData.o); return h ? { o: h.object.userData.o, p: h.point } : null; }
  // un doigt vise large : à défaut d'objet touché, le petit jouet le plus proche
  function sousLarge(touch) { const h = sous(); if (h && (!actifs.includes(h.o) || !touch)) return h; const d = touch ? 26 / ppu : 8 / ppu; let m = h, dm = d; if (!h) for (const o of objets) if (!o.absent && !actifs.includes(o)) { const e = Math.hypot(o.pos.x - ptr.sol.x, o.pos.z - ptr.sol.z) - Math.min(o.dim[0], o.dim[2]) / 2; if (e < dm) { dm = e; m = { o, p: o.pos.clone() }; } } return m; }
  canvas.addEventListener('pointerdown', e => {
    sons.reveil(); if (prise || ouvre || e.button > 0) return; viser(e); try { canvas.setPointerCapture(e.pointerId); } catch { } activite = 0; const h = sousLarge(e.pointerType !== 'mouse');
    geste = { id: e.pointerId, h, x: e.clientX, y: e.clientY, t: performance.now(), bouge: false, onglet: e.metaKey || e.ctrlKey, touch: e.pointerType !== 'mouse' }; if (h) { h.o.appui = 1; if (geste.touch && actifs.includes(h.o)) raconter(h.o); }
  });
  canvas.addEventListener('pointermove', e => {
    if (geste && e.pointerId !== geste.id) return; viser(e); activite = 0;
    if (!geste) { if (e.pointerType === 'mouse') survoler(sousLarge(false)?.o || null); return; }
    if (!geste.bouge && Math.hypot(e.clientX - geste.x, e.clientY - geste.y) > (geste.touch ? 9 : 5)) { geste.bouge = true; if (geste.h && !retour && !tirage) saisir(geste.h); }
  });
  const fin = e => {
    if (!geste || e.pointerId !== geste.id) return; const g = geste; geste = null; if (g.h) g.h.o.appui = 0; if (g.touch) { if (g.h?.o.type === 'jeton' && !g.bouge) bT = setTimeout(() => dire(), 4500); else dire(); } if (prise) { lacher(); return; }
    if (g.bouge || g.long || e.type === 'pointercancel' || retour) return; if (g.h) toucher(g.h.o, g.onglet); else toquer(ptr.sol.clone());
  };
  canvas.addEventListener('pointerup', fin); canvas.addEventListener('pointercancel', fin); canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !geste) { ptr.la = false; survoler(null); } }); canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('auxclick', e => { if (e.button !== 1) return; viser(e); const h = sous(); if (h?.o.type === 'bloc') ouvrir(h.o, true); });

  function saisir(h) {
    const o = h.o; if (!o.body || o.vol) return; if (o === toupie) arreterToupie(); survoler(null); canvas.style.cursor = 'grabbing'; o.geste = null; dire();
    prise = { o, loc: h.p.clone().sub(o.pos).applyQuaternion(o.rot.clone().invert()), cap: Math.atan2(-V(1, 0, 0).applyQuaternion(o.rot).z, V(1, 0, 0).applyQuaternion(o.rot).x), face: V(0, 1, 0).applyQuaternion(o.rot).y < -.3 ? -1 : 1, v: V(), av: null };
    o.body.wakeUp(); if (o.type === 'crayon' || o.type === 'gomme') { o.body.setBodyType(P.RigidBodyType.KinematicPositionBased, true); o.col.setSensor(true); prise.outil = true; } else { o.body.setGravityScale(0, true); o.body.setAngularDamping(4); }
    sons.choc(o.son, o.ton + 3, .3, o.pos.x / 9); if (o === snail) snail.peur = 1;
  }
  function lacher() {
    if (!prise) return; const { o } = prise, p = prise; prise = null; canvas.style.cursor = 'default'; sons.frotte(0); const v = p.v.clampLength(0, 17);
    if (p.outil) { o.body.setBodyType(P.RigidBodyType.Dynamic, true); o.col.setSensor(false); o.body.setLinvel({ x: v.x * .35, y: 1, z: v.z * .35 }, true); o.body.setAngvel({ x: 0, y: 0, z: 0 }, true); }
    else { o.body.setGravityScale(1, true); o.body.setAngularDamping(o.amA ?? .25); const l = o.body.linvel(); o.body.setLinvel({ x: borne(l.x, -17, 17), y: borne(l.y, -8, 6), z: borne(l.z, -17, 17) }, true); if (Math.hypot(l.x, l.z) > 7) { sons.vent(.25, .1); if (o !== snail) o.body.setAngvel({ x: l.z * .5, y: hasard(-3, 3), z: -l.x * .5 }, true); } }
  }
  function tenir(dt) {
    const { o } = prise, b = o.body, but = V();
    if (prise.outil) { // crayon ou gomme : la pointe suit le doigt et marque la table
      const c = sc.dedans(ptr.sol.clone(), murs, .15); let y = 0; for (const q of blocs) if (!q.absent && dessus(q, c)) y = Math.max(y, q.pos.y + BH / 2); const pt = prise.pt || (prise.pt = c.clone()), av = pt.clone(); pt.lerp(c.setY(y), 1 - Math.exp(-dt * 38)); const d = Math.hypot(pt.x - av.x, pt.z - av.z);
      const r = o.type === 'crayon' ? Q(0, -.55 + s(temps * 2) * .03, 0).multiply(Q(0, 0, -.9)).multiply(Q(0, Math.PI, 0)).multiply(Q(0, 0, 0)) : Q(0, .4, 0); // corps penché vers la droite, pointe en bas
      if (o.type === 'crayon') { r.copy(Q(0, .62, 0)).multiply(Q(0, 0, .92)).multiply(Q(0, Math.PI, 0)); r.multiply(Q(0, 0, 0)); }
      o.rot.slerp(r, 1 - Math.exp(-dt * 16)); o.pos.copy(pt).add(o.type === 'crayon' ? o.pointe.clone().applyQuaternion(o.rot).negate() : V(0, .17, 0)); if (o.type === 'gomme') o.dr.z = s(temps * 30) * Math.min(.1, d * 2);
      if (o.type === 'crayon' && y < .1 && (encre += d) > 42) trouver('artiste'); prise.v.lerp(pt.clone().sub(av).divideScalar(dt), .3); if (d > .002 && y < .1 && av.y < .1) { tracer(av, pt, o.type === 'crayon' ? .055 : .34, o.coul, o.type === 'gomme' ? .9 : 0); if (o.type === 'gomme' && Math.random() < d * 6) gicle(pt, 1, { c: '#f58fb0', t: .09, v: .8, haut: .8, d: .5 }); } sons.frotte(d > .002 ? d / dt * (y < .1 ? 1 : .4) : 0);
      b.setNextKinematicTranslation(o.pos); b.setNextKinematicRotation(o.rot); return;
    }
    // le reste pend au doigt : une force de rappel, donc tout ce qu'il rencontre est vraiment poussé
    let h = .75 + o.dim[1] / 2; const c = sc.sur(ptr.nx, ptr.ny, h); sc.dedans(c, murs, Math.min(o.dim[0], o.dim[2]) / 2 + .02); let pile = 0; for (const q of objets) if (q !== o && !q.absent && ['bloc', 'lettre', 'plaque', 'petit', 'jeton'].includes(q.type) && Math.abs(q.pos.x - c.x) < (q.dim[0] + o.dim[0]) * .42 && Math.abs(q.pos.z - c.z) < (q.dim[2] + o.dim[2]) * .42) pile = Math.max(pile, q.pos.y + q.dim[1] / 2);
    h += pile; but.copy(sc.sur(ptr.nx, ptr.ny, h)); sc.dedans(but, murs, Math.min(o.dim[0], o.dim[2]) / 2 + .02); const p = b.translation(), v = but.sub(p).multiplyScalar(13).clampLength(0, 26); b.setLinvel(v, true); prise.v.copy(v);
    const q = new THREE.Quaternion().copy(b.rotation()), but2 = Q(borne(v.z * .035, -.5, .5), 0, borne(-v.x * .035, -.5, .5)).multiply(Q(0, prise.cap, 0)); if (prise.face < 0) but2.multiply(Q(Math.PI, 0, 0)); if (o.type === 'bille') return;
    const e = but2.multiply(q.invert()); if (e.w < 0) e.set(-e.x, -e.y, -e.z, -e.w); b.setAngvel({ x: e.x * 24, y: e.y * 24, z: e.z * 24 }, true);
  }
  const dessus = (q, p) => { const l = p.clone().sub(q.pos).applyQuaternion(q.rot.clone().invert()); return Math.abs(l.x) < BL / 2 && Math.abs(l.z) < BP / 2; };
  const pousser = (o, x, y, z, a = 0) => { if (!o.body || o.vol) return; o.body.wakeUp(); const v = o.body.linvel(); o.body.setLinvel({ x: v.x + x, y: v.y + y, z: v.z + z }, true); if (a) o.body.setAngvel({ x: hasard(-a, a), y: hasard(-a, a), z: hasard(-a, a) }, true); };

  let suite = '', encre = 0, chat = 0, chatT = 0, coups = 0, coupT = 0, heures = 0; const dos = new Set();
  const retourner = o => { if (!o.body || o.vol) return; sons.glisse(260, 520, .25, .14); const sens = V(1, 0, 0).applyQuaternion(o.rot).multiplyScalar(4.05); o.body.setLinvel({ x: 0, y: 10, z: 0 }, true); o.body.setAngvel(sens, true); if (o.type === 'bloc' && dos.add(o).size >= 5) trouver('cachottier'); };
  function toucher(o, onglet) {
    const px = o.pos.x / 9;
    if (o.type === 'bloc') return ouvrir(o, onglet); if (o.type === 'plaque') return o.agir ? o.agir() : retourner(o);
    if (o.type === 'jeton') { sons.marimba(o.ton - 4, .26, 0, px); pousser(o, 0, 7, 0); if (o.body) o.body.setAngvel({ x: 0, y: 0, z: au([-1, 1]) * 11 }, true); raconter(o); return; }
    if (o.type === 'petit') { sons.marimba(Math.round((o.pos.x + 6) * 1.2), .2, 0, px); pousser(o, 0, 6, 0, 9); return; }
    if (o.type === 'lettre') { sons.marimba(o.note, .3, 0, px); pousser(o, 0, 8.6, 0); if (o.body) { o.body.setAngvel({ x: 0, y: 0, z: au([-1, 1]) * 9.6 }, true); } gicle(o.pos, 5, { c: o.coul, t: .1 }); suite = (suite + o.ch).slice(-7); if (suite === 'LARÉCRÉ') { suite = ''; fete(); trouver('fete'); } return; }
    if (o === de) return auHasard();
    if (o === snail) { sons.pouet(); snail.course = 1.5; snail.peur = 1; pousser(o, 0, 3.2, 0); if (temps - chatT > 6) chat = 0; chatT = temps; if (++chat === 5) { chat = 0; snail.course = 4.5; for (let i = 0; i < 6; i++) setTimeout(() => gicle(snail.pos, 12, { c: CONF, conf: true, v: 3, haut: 6, t: .2, d: 1.3 }), i * 220); trouver('course'); } return; }
    if (o === toupie) return lancerToupie();
    if (o.type === 'bille') { const a = Math.random() * 6.283; pousser(o, Math.cos(a) * 9, 1.5, Math.sin(a) * 9); sons.choc('verre', o.ton, .7, px); return; }
    if (o === gomme) { sons.glisse(180, 420, .16, .2); pousser(o, hasard(-1.5, 1.5), 9, hasard(-1.5, 1.5), 7); return; }
    if (o.type === 'crayon') { sons.choc('bois', 12, .5, px); const d = V(0, 0, 1).applyQuaternion(o.rot); pousser(o, d.x * 4, 3, d.z * 4); if (o.body) o.body.setAngvel({ x: 0, y: au([-9, 9]), z: 0 }, true); }
  }
  function toquer(p) { // un coup sur la table : tout ce qui est autour sursaute
    if (ouvre) return; if (temps - coupT > 1.2) coups = 0; coupT = temps; if (++coups === 8) { coups = 0; seisme(); return; } sons.choc('bois', -9, .85, p.x / 9); anneau.position.set(p.x, .02, p.z); tA = 0; gicle(p, 9, { v: 2.4, haut: 1.4 });
    for (const o of objets) { if (o.absent) continue; const dx = o.pos.x - p.x, dz = o.pos.z - p.z, d = Math.hypot(dx, dz); if (d < 3) { const k = 1 - d / 3; if (o.type === 'bloc' || o.type === 'lettre') pousser(o, 0, 4.6 * k, 0, 0); else pousser(o, dx / (d + .2) * 3.4 * k, 5.4 * k, dz / (d + .2) * 3.4 * k); } }
    if (Math.hypot(snail.pos.x - p.x, snail.pos.z - p.z) < 3) snail.peur = 1;
  }
  function seisme() { for (let i = 0; i < 6; i++) setTimeout(() => sons.choc('bois', -12 + i, 1), i * 70); for (const o of objets) if (!o.absent) pousser(o, hasard(-4, 4), hasard(6, 13), hasard(-4, 4), 9); snail.peur = 1; trouver('seisme'); }
  function fete() { [0, 2, 4, 5, 7, 5, 7, 9, 10].forEach((n, i) => sons.marimba(n, .26, i * .09)); for (const l of lettres) { pousser(l, 0, 9, 0, 8); gicle(l.pos, 14, { c: CONF, conf: true, v: 4, haut: 8, t: .2, d: 1.5 }); } ola(); }
  function ola() { blocs.forEach(b => { setTimeout(() => { if (!ouvre) b.geste = { t: 0, d: .5, ola: true }; }, (b.pos.x + 7) * 55); }); }

  // ——— Toupie : elle se dresse, file en valsant, puis tombe pour de vrai ———
  let tp = null;
  function lancerToupie() { if (!toupie.body || toupie.vol) return; if (tp) { if (tp.w > 40) trouver('toupie'); tp.w = Math.min(58, tp.w + 14); sons.glisse(320, 760, .3, .1); return; } toupie.body.setBodyType(P.RigidBodyType.KinematicPositionBased, true); tp = { t: 0, w: 40, a: 0, p: 0, x: toupie.pos.x, z: toupie.pos.z, y0: toupie.pos.y, r0: toupie.rot.clone(), cx: hasard(-1, 1), cz: hasard(-1, 1) }; sons.glisse(240, 760, .5, .12); }
  function arreterToupie() { if (!tp) return; const w = tp.w; tp = null; if (toupie.body) { toupie.body.setBodyType(P.RigidBodyType.Dynamic, true); toupie.body.setAngvel({ x: hasard(-2, 2), y: w * .5, z: hasard(-2, 2) }, true); } }
  function tourner(dt) {
    tp.t += dt; tp.w -= dt * (4.6 + tp.t * .5); tp.a += tp.w * dt; const k = Math.min(1, tp.t / .4), fa = borne(1 - tp.w / 17, 0, 1), inc = .07 + fa * fa * .62; tp.p += dt * (2.2 + fa * 6.5);
    const c = V(tp.x + Math.cos(tp.t * 1.5 + tp.cx * 3) * dt * 1.15, 0, tp.z + Math.sin(tp.t * 1.25 + tp.cz * 3) * dt * 1.15); sc.dedans(c, murs, .5); tp.x = c.x; tp.z = c.z;
    const r = Q(0, tp.p, 0).multiply(Q(0, 0, inc)).multiply(Q(0, tp.a - tp.p, 0)), b = V(0, .43, 0).applyQuaternion(r); toupie.rot.slerpQuaternions(tp.r0, r, k); toupie.pos.set(tp.x + b.x, tp.y0 + (b.y - tp.y0) * k + s(k * Math.PI) * .5, tp.z + b.z);
    toupie.body.setNextKinematicTranslation(toupie.pos); toupie.body.setNextKinematicRotation(toupie.rot); if (tp.w < 4) arreterToupie();
  }

  // ——— L'escargot : il cligne, regarde le doigt, détale quand on le touche ———
  Object.assign(snail, { course: 0, peur: 0, clin: 2, tour: 0, cap: 0, vx: 0, vz: 0, plan: hasard(5, 9), balade: 0 });
  function vivre(dt) {
    const o = snail; if (o.absent) return; const av = V(1, 0, 0).applyQuaternion(o.rot), debout = V(0, 1, 0).applyQuaternion(o.rot).y > .75; o.peur = Math.max(0, o.peur - dt * .8);
    if (o.body && !o.vol && prise?.o !== o && !ouvre) {
      const b = o.body, v = b.linvel(); let but = 0;
      if (o.course > 0) { o.course -= dt; but = 5.2; if (Math.random() < dt * 12) gicle(o.pos.clone().addScaledVector(av, -.9).setY(.06), 1, { v: .8, haut: .8 }); }
      else if ((o.plan -= dt) < 0) { o.plan = hasard(6, 13); if (activite > 3 && !calme) o.balade = 1.6; }
      if (o.balade > 0) { o.balade -= dt; but = Math.max(but, .42); }
      if (but && debout && o.pos.y < .6) {
        const dev = o.pos.clone().addScaledVector(av, 1.35), lib = sc.dedans(dev.clone(), murs, .3).distanceTo(dev) < .02, h = monde.castRay(new P.Ray({ x: o.pos.x + av.x * .95, y: .35, z: o.pos.z + av.z * .95 }, { x: av.x, y: 0, z: av.z }), but > 1 ? .5 : .4, true, undefined, undefined, undefined, b);
        if (but < 1 && (!lib || h)) { o.balade = 0; but = 0; } else { let w = s(temps * 2.1) * .5; if (!lib) w = 4.6 * (o.sens ||= au([-1, 1])); else o.sens = 0; b.setAngvel({ x: 0, y: w, z: 0 }, true); b.setLinvel({ x: av.x * but, y: v.y, z: av.z * but }, true); }
      } else if (!debout && o.pos.y < .9 && Math.hypot(v.x, v.y, v.z) < .3 && (o.renv = (o.renv || 0) + dt) > 1.3) { // sur le dos : petit coup de reins
        o.renv = 0; sons.pouet(); const ax = V(0, 1, 0).applyQuaternion(o.rot).cross(HAUT); if (ax.length() < .1) ax.copy(av); ax.normalize().multiplyScalar(7.2); b.setLinvel({ x: 0, y: 8.4, z: 0 }, true); b.setAngvel(ax, true);
      }
    }
    const vl = o.vit.dot(av); o.tour += vl * dt; for (const r of o.roues) r.rotation.z = -o.tour / .19; o.coq.rotation.y += dt * (.12 + vl * .75);
    o.clin -= dt; const cl = o.clin < .16 ? s(borne(o.clin / .16, 0, 1) * Math.PI) : 0; if (o.clin < 0) o.clin = Math.random() < .2 ? .22 : hasard(1.8, 5);
    const w = ptr.la || geste ? ptr.sol : V(s(temps * .4) * 5, 0, 5 + s(temps * .27) * 3), l = w.clone().setY(.2).sub(o.pos).applyQuaternion(o.rot.clone().invert());
    for (const y of o.yeux) { // ressort des yeux
      const ax = borne(-o.vit.dot(av) * .09, -.8, .8), az = borne(o.vit.dot(V(0, 0, 1).applyQuaternion(o.rot)) * .09, -.8, .8) + (o.vit.y * .02); y.vx += ((ax - y.x) * 210 - y.vx * 7) * dt; y.vz += ((az - y.z) * 190 - y.vz * 6.5) * dt; y.x = borne(y.x + y.vx * dt, -1, 1); y.z = borne(y.z + y.vz * dt, -1, 1); y.o.rotation.set(y.z + (y === o.yeux[0] ? -.12 : .12), 0, -y.x);
      const d = l.clone().setY(0).normalize(), pen = Math.min(.6, Math.hypot(l.x, l.z) * .2), oeil = cam.position.clone().sub(o.pos).normalize().applyQuaternion(o.rot.clone().invert()); y.ir.quaternion.setFromUnitVectors(V(0, 0, 1), oeil.addScaledVector(d, pen).normalize()); y.ir.scale.setScalar(1 - o.peur * .12); y.pau.rotation.z = 1.9 - cl * 1.75 + o.peur * .3; y.pau.visible = true; }
    o.tete.position.y = -.42 + .62 + s(temps * 2.2) * .012; o.ech.y = 1 + s(temps * 2.2) * .008;
  }

  // ——— La boucle ———
  let guet = 0, temps = 0, activite = 0, dern = 0, prochain = 9, bougeait = 3; const tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler();
  function pas(dt) { // une image de physique
    for (const o of objets) { o.pp.copy(o.pos); o.pr.copy(o.rot); if (o.body && !o.absent) { const v = o.body.linvel(); o.av = Math.hypot(v.x, v.y, v.z); (o.vp ||= V()).copy(v); } }
    avancerVols(dt); if (monde) {
      if (prise) tenir(dt); if (tp) tourner(dt); monde.step(file);
      file.drainCollisionEvents((a, b, deb) => { if (!deb) return; const A = parCol.get(a), B = parCol.get(b), o = A || B; if (!o) return; const v = A && B ? A.vp.distanceTo(B.vp) : Math.max(Math.abs(o.vp.y), Math.hypot(o.vp.x, o.vp.z) * (o.pos.y > .1 && Math.abs(o.vp.y) < 1 ? .6 : 1)); if (v < .9) return; const f = borne((v - .6) / 13, .06, 1); const q = A && B && B.son === 'verre' ? B : o; sons.choc(q.son, q.ton + (A && B ? 2 : 0), f, o.pos.x / 9); if (v > 6 && o.pos.y < 1) gicle(o.pos.clone().setY(.05), 4, { v: 1.8, haut: 1.2 }); if (v > 8 && o.type === 'bloc' && snail.pos.distanceTo(o.pos) < 4) snail.peur = 1; });
      for (const o of objets) { if (o.absent || !o.body || o.vol || o === ouvre?.o) continue; const t = o.body.translation(); if (!(o === toupie && tp) && !(prise?.o === o && prise.outil)) { o.pos.copy(t); o.rot.copy(o.body.rotation()); } o.vit.copy(o.body.linvel()); if (prise?.outil && prise.o === o) o.vit.set(0, 0, 0);
        const g = sc.dedans(V(t.x, 0, t.z), murs, -.55); if (t.y < -2 || Math.hypot(g.x - t.x, g.z - t.z) > .01 && prise?.o !== o) { o.pos.set(o.hp.x * .8, 6, o.hp.z * .8); o.pp.copy(o.pos); pose(o); o.body.setLinvel({ x: 0, y: 0, z: 0 }, true); sons.glisse(700, 300, .4, .09); } }
    }
    if (geste && !geste.bouge && !geste.long && ['bloc', 'plaque'].includes(geste.h?.o.type) && performance.now() - geste.t > 480) { geste.long = true; retourner(geste.h.o); } // appui long : le bloc se retourne et montre son dos
    if ((guet += dt) > .6) { guet = 0; if (monde && !prise && !vols.size && !ouvre && blocs.some(b => !b.absent && b.pos.y > BH * 3.3 && b.vit.length() < .15)) trouver('tour'); } // quatre cubes empilés
    vivre(dt);
  }
  function habiller(a, dt) { // place les dessins entre deux pas de physique, plus les décalages rigolos
    let bouge = false; for (const o of objets) {
      if (o.absent || o === ouvre?.o) continue; const m = o.mesh; m.position.lerpVectors(o.pp, o.pos, a); m.quaternion.slerpQuaternions(o.pr, o.rot, a); if (o.pp.distanceToSquared(o.pos) > 1e-9 || o.pr.angleTo(o.rot) > 1e-4) bouge = true;
      const vu = vise === o || focus === o || (geste?.h?.o === o && !prise); if (o.type === 'bloc' || o.type === 'plaque') {
        o.dec.multiplyScalar(Math.exp(-dt * 12)); o.dr.multiplyScalar(Math.exp(-dt * 12)); o.ech.lerp(V(1, 1, 1), 1 - Math.exp(-dt * 12)); const pose = o.rot.x ** 2 + o.rot.z ** 2 < .02 || o.rot.x ** 2 + o.rot.z ** 2 > .98;
        if (vu && !prise && pose && !calme) { o.tg = (o.tg || 0) + dt; gesteDe(o)(o.tg, o); bouge = true; } else o.tg = 0;
        if (o.geste) { o.geste.t += dt; const g = o.geste; if (g.ola) o.dec.y = s(Math.min(1, g.t / g.d) * Math.PI) * .7; else if (pose) gesteDe(o)(g.t, o); bouge = true; if (g.t > g.d) o.geste = null; }
        o.haut.emissiveIntensity += ((o.clair ? .5 : vu ? .24 : .1) - o.haut.emissiveIntensity) * Math.min(1, dt * 14);
      } else if (vu && o !== snail && !prise && !tp) { o.dec.y = Math.abs(s(temps * 7)) * .1; bouge = true; } else if (o.dec.y > .001) { o.dec.y *= Math.exp(-dt * 12); bouge = true; }
      const lv = (vu && !prise ? .07 : 0) - (o.appui && !prise ? .09 : 0); o.lev += (lv - o.lev) * Math.min(1, dt * 18); if (Math.abs(lv - o.lev) > .002) bouge = true;
      m.position.add(o.dec); m.position.y += Math.max(o.lev, -.05); m.scale.copy(o.ech).multiplyScalar(o.e || 1); if (o.dr.lengthSq() > 1e-6) m.quaternion.premultiply(tmpQ.setFromEuler(tmpE.set(o.dr.x, o.dr.y, o.dr.z)));
      const e = o.type === 'crayon' ? Math.atan2(-V(1, 0, 0).applyQuaternion(m.quaternion).z, V(1, 0, 0).applyQuaternion(m.quaternion).x) : tmpE.setFromQuaternion(m.quaternion, 'YXZ').y, b = Math.max(0, m.position.y - o.dim[1] / 2), k = 1 + b * .35; o.ombre.position.set(m.position.x + b * .3, .012, m.position.z + b * .2); o.ombre.rotation.y = e; o.ombre.scale.set(o.dim[0] * 1.32 * k, 1, o.dim[2] * 1.38 * k); o.ombre.material.opacity = .62 * Math.max(0, 1 - b / 1.3);
      if (o.lueur) { const l = sc.sol.position, d = V(-l.x, 0, -l.z).normalize(); o.lueur.position.set(m.position.x + d.x * o.r * 1.35, .016, m.position.z + d.z * o.r * 1.35); o.lueur.rotation.y = Math.atan2(-d.z, d.x); o.lueur.scale.set(o.r * 2.3, 1, o.r * 1.5); o.lueur.material.opacity = .55 * Math.max(0, 1 - b * 2); }
    } return bouge;
  }
  function image(dt) {
    temps += dt; activite += dt; if (cadrage) { const c = cadrage; c.t = Math.min(1, c.t + dt / .55); const k = c.t * c.t * (3 - 2 * c.t); cadrer(c.a + (c.b - c.a) * k, c.t === 1); mP.uniforms.h.value = innerHeight * sc.dpr / 2 / Math.tan(cam.fov * Math.PI / 360); if (c.t === 1) { cadrage = null; if (monde) murer(); } } for (const m of mots) if (m.material.opacity < 1) m.material.opacity = Math.min(1, m.material.opacity + dt * 1.6); reste = Math.min(reste + dt, PAS * 4); while (reste >= PAS) { pas(PAS); reste -= PAS; } let bouge = habiller(reste / PAS, dt) || !!ouvre;
    if (tirage) { tirage.t -= 0; tirage.t += dt; const d = .075 + (tirage.i / tirage.s.length) ** 2 * .2; if (tirage.t > d) { tirage.t = 0; const pr = tirage.s[tirage.i - 1]; if (pr) pr.clair = 0; const b = tirage.s[tirage.i++]; if (b) { b.clair = 1; b.geste = { t: 0, d: .22, ola: true }; sons.marimba(tirage.i % 10, .2, 0, b.pos.x / 9); if (tirage.i === tirage.s.length) { tirage.t = -.55; gicle(b.pos, 26, { c: CONF, conf: true, v: 3.5, haut: 7, t: .2, d: 1.3 }); } } else { tirage = null; pr.clair = 0; ouvrir(pr); if (ouvre) ouvre.sort = true; } } bouge = true; }
    if (ouvre) { const u = ouvre, o = u.o, k = Math.min(1, (u.t += dt) / (calme ? .05 : .62)), e = 1 - (1 - k) ** 3, d = V(0, 0, -1).applyQuaternion(cam.quaternion), but = cam.position.clone().addScaledVector(d, 4.6); o.mesh.position.lerpVectors(u.a, but, e * .92); o.mesh.position.y += s(k * Math.PI) * 1.2; const f = cam.quaternion.clone().multiply(Q(Math.PI / 2, 0, 0)); o.mesh.quaternion.slerpQuaternions(u.r, f, Math.min(1, e * 1.15)).multiply(Q(0, 0, calme ? 0 : (1 - e) * -6.283)); o.mesh.scale.setScalar(1); o.ombre.material.opacity *= .8; if (k > .42 && !u.va) { u.va = 1; fiche.ouvrir(o.p, { relancer: u.sort && auHasard, ferme: () => rendreBloc(), joue: () => voile.classList.add('la') }); } }
    if (tA < 1) { tA = Math.min(1, tA + dt * 2.4); anneau.scale.setScalar(.3 + tA * 2.6); anneau.material.opacity = (1 - tA) ** 1.5 * .55; }
    if (effacer > 0) { effacer -= dt * 1.4; tracer(V(-10, 0, 0), V(10, 0, 0), 30, null, .14); if (effacer <= 0) vider(); }
    for (let i = 0; i < NP; i++) { const q = part[i]; if (!q.s) { aS[i] = 0; continue; } q.t += dt; if (q.t > q.d) { q.s = 0; aS[i] = 0; continue; } q.v.y -= q.g * dt; const f = Math.exp(-dt * 2.4); q.v.x *= f; q.v.z *= f; aP[i * 3] += q.v.x * dt; aP[i * 3 + 1] = Math.max(.03, aP[i * 3 + 1] + q.v.y * dt); aP[i * 3 + 2] += q.v.z * dt; aS[i] = q.s * (1 - (q.t / q.d) ** 2); } gP.attributes.position.needsUpdate = gP.attributes.t.needsUpdate = true;
    if (activite > prochain && !calme && actifs.length && !ouvre && !prise && !retour) { prochain = activite + hasard(4, 8); Math.random() < .22 ? ola() : dansotte(au(actifs.filter(o => o.type !== 'jeton')) || snail); } // quand personne ne touche à rien, un bloc fait le malin
    if (activite < .1) prochain = 7;
    bougeait = bouge ? 3 : bougeait - 1; sc.rendre(dt, bougeait > 0, tactile ? 0 : ptr.nx, tactile ? 0 : ptr.ny); return bouge;
  }
  let lent = 0, nI = 0, enVie = true;
  function boucle(t) {
    requestAnimationFrame(boucle); if (document.hidden || api.off || !enVie || !la() || (fiche.ouverte && ouvre?.t > .7)) { dern = t; return; } const d = (t - dern) / 1000; if (tactile && bougeait < -20 && activite > 2 && d < .03) return; dern = t; const dt = Math.min(.05, d); image(dt); // au repos, un téléphone n'affiche qu'une image sur deux
    if (bougeait > 0 && d < .2) { nI++; lent += d; if (nI === 90) { if (lent / nI > .0215) sc.alleger(); nI = lent = 0; } }
  }

  // ——— Boutons, clavier, taille d'écran ———
  // La lumière suit le thème : nuit en sombre, jour en clair, et le couchant en fin d'après-midi. `?heure=soir` force un moment.
  const HF = ['jour', 'soir', 'nuit'].find(h => h === new URLSearchParams(location.search).get('heure')), moment = () => { const h = new Date().getHours(); return HF && !heures ? HF : sombre() ? 'nuit' : h >= 17 && h < 21 ? 'soir' : 'jour'; };
  const allumer = doux => { const m = moment(); corps.dataset.heure = m; sc.heure(m, doux); mP.uniforms.h.value = innerHeight * sc.dpr / 2 / Math.tan(cam.fov * Math.PI / 360); };
  $('.lumiere').onclick = () => { sons.reveil(); if (++heures === 3) trouver('nuit'); };
  addEventListener('theme', () => { allumer(!calme); if (!heures || !la()) return; const i = { jour: 0, soir: 1, nuit: 2 }[moment()]; sons.marimba([7, 4, 0][i], .24); sons.marimba([9, 5, 2][i], .2, .12); dire('Thème ' + nomTheme()); clearTimeout(bT); bT = setTimeout(() => dire(), 1600); });
  $('.ranger').onclick = () => { sons.reveil(); activite = 0; ranger(); }; $('.hasard').onclick = () => { sons.reveil(); activite = 0; auHasard(); };
  const bSon = $('.son'), mSon = () => { bSon.classList.toggle('muet', sons.muet); bSon.setAttribute('aria-label', sons.muet ? 'Remettre le son' : 'Couper le son'); }; bSon.onclick = () => { sons.basculer(); mSon(); if (!sons.muet) setTimeout(() => sons.marimba(4), 60); }; mSon();
  // La même table, au clavier et pour les lecteurs d'écran : une liste de liens, refaite à chaque page
  function lister() {
    liste.replaceChildren(...actifs.map(o => { const a = document.createElement(o.type === 'bloc' ? 'a' : 'button'); a.textContent = [o.titre, o.texte].filter(Boolean).join(' : '); if (o.type === 'bloc') a.href = racine + o.p.lien; else a.type = 'button'; a.onfocus = () => { focus = o; if (a.matches(':focus-visible')) raconter(o); }; a.onblur = () => { focus = null; dire(); }; a.onclick = e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); e.stopPropagation(); toucher(o); }; return a; }));
  }
  addEventListener('keydown', e => {
    if (!la() || fiche.ouverte || $('.papier').open || e.metaKey || e.ctrlKey || e.altKey) return; sons.reveil(); const champ = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName); if (champ) { if (e.key === 'Escape') e.target.blur(); return; }
    if (e.key === 'r' || e.key === 'R') ranger(); if (e.key === '/') { e.preventDefault(); if (page !== 'jeux') aller('jeux'); setTimeout(() => $('.barre input').focus(), 60); return; } const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d && actifs.length) { e.preventDefault(); const i = focus ? actifs.indexOf(focus) : d > 0 ? -1 : 0; liste.children[(i + d + actifs.length) % actifs.length].focus({ preventScroll: true, focusVisible: true }); }
  });

  // ——— Passer d'une page à l'autre ———
  const garde = () => { const a = new URLSearchParams(location.search), b = new URLSearchParams(); for (const k of ['serveur', 'test', 'heure']) if (a.has(k)) b.set(k, a.get(k)); return b.size ? '?' + b : ''; }, base = racine, adresse = p => base + (p === 'accueil' ? '' : p + '/') + garde();
  const pageDe = () => { const p = location.pathname.slice(base.length).split('/')[0].replace('index.html', ''); return p || 'accueil'; };
  function montrer(p, anime = true) {
    const pap = !NOMS[p]; if (pap) lireFeuille(p); else if ($('.papier').open) $('.papier').close(); const q = pap ? (NOMS[page] ? page : 'accueil') : p, change = q !== page || !eA; page = q; corps.dataset.page = page; document.title = (page === 'accueil' ? '' : NOMS[page] + ' · ') + 'La Récré'; $('.titre').textContent = page === 'accueil' ? 'La Récré' : NOMS[page];
    for (const a of corps.querySelectorAll('a[data-page]')) { a.href = adresse(a.dataset.page); a.dataset.page === page ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); } dire(); if (change) garnir(anime);
  }
  function aller(p) { if (ouvre || fiche.ouverte) return; if (p === pageDe()) { ranger(); return; } history.pushState({ cubes: p }, '', adresse(p)); [0, 2, 4].forEach((n, i) => sons.marimba(n + Object.keys(NOMS).indexOf(p), .18, i * .06)); montrer(p); }
  addEventListener('popstate', () => { if (la() && !new URLSearchParams(location.search).has('jeu')) setTimeout(() => montrer(pageDe()), 0); });
  corps.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.origin !== location.origin || !a.pathname.startsWith(base)) return; const p = a.pathname.slice(base.length).split('/')[0] || 'accueil'; if (!NOMS[p] && !['aide', 'vie-privee', 'installer'].includes(p)) return; e.preventDefault(); sons.reveil(); activite = 0; aller(p); });
  // Aide et vie privée : une feuille de papier posée sur la table, avec le texte de la vraie page
  const papier = $('.papier'); async function lireFeuille(p) { const t = $('.papier .texte'); try { const d = new DOMParser().parseFromString(await (await fetch(base + p + '/')).text(), 'text/html'), c = d.querySelector('.texte'); for (const a of c.querySelectorAll('a[href]')) a.href = new URL(a.getAttribute('href'), new URL(base + p + '/', location.href)).href; c.querySelector('#effacer')?.remove(); if (p === 'installer') (await import('./installer.js')).adapter(c); t.replaceChildren(...[...c.childNodes].map(n => document.importNode(n, true))); if (!papier.open) papier.showModal(); papier.scrollTop = 0; sons.vent(.3, .1); } catch { location.href = base + p + '/'; } }
  const plier = () => { if (NOMS[pageDe()]) papier.close(); else if (history.state?.cubes) history.back(); else { history.replaceState({ cubes: page }, '', adresse(page)); papier.close(); } }; $('.fermer-p').onclick = plier; papier.addEventListener('cancel', e => { e.preventDefault(); plier(); }); papier.addEventListener('click', e => { if (e.target === papier) plier(); });
  // La recherche et les tris déplacent vraiment les cubes
  const barre = $('.barre'), cQ = $('.barre input'); let tQ = 0; const relancer = (ms = 0) => { clearTimeout(tQ); tQ = setTimeout(() => { garnir(true); const n = actifs.length; if (!n) { dire('', et.q ? `Rien pour « ${et.q} ». Essaie « balle » ou « chat » !` : et.f === 'favoris' ? 'Aucun favori : touche le cœur d\'un jeu, dans sa fiche.' : et.f === 'pas' ? 'Tu as tout exploré !' : 'Rien d\'exploré pour l\'instant.'); bT = setTimeout(() => dire(), 5000); } }, ms); };
  cQ.oninput = () => { et.q = cQ.value.trim(); if (/^escargots?$/i.test(et.q)) { snail.course = 4; sons.pouet(); trouver('escargot'); } relancer(240); }; barre.onsubmit = e => { e.preventDefault(); cQ.blur(); if (actifs.length === 1) attendre(() => ouvrir(actifs[0])); }; $('.tri').onchange = e => { et.tri = e.target.value; e.target.blur(); pages.neuf = true; relancer(); }; $('.voir').onchange = e => { et.f = e.target.value; e.target.blur(); relancer(); }; $('.moteur').value = moteur(); $('.moteur').onchange = e => { choisirMoteur(e.target.value); e.target.blur(); relancer(); };
  // Revenir au site simple, à la même page
  function versSimple(retenir = true) { if (retenir) garderMode('simple'); lacher(); sons.taire?.(); const p = pageDe(), u = new URL(location.href); u.searchParams.delete('mode'); if (p === chargee) { history.replaceState(history.state, '', u); H.dataset.mode = 'simple'; } else location.href = u; }
  $('.o-simple').onclick = () => versSimple();
  let tR = 0, taille = ''; function retailler() { const t = innerWidth + 'x' + innerHeight; if (t === taille || !la()) return; if (document.activeElement === cQ && tactile) return; taille = t; garnir(false); } // le clavier du téléphone ne bouscule pas la table
  addEventListener('resize', () => { clearTimeout(tR); tR = setTimeout(retailler, 120); }); cQ.addEventListener('blur', () => setTimeout(retailler, 350)); addEventListener('orientationchange', () => setTimeout(retailler, 300)); addEventListener('pagehide', () => { lacher(); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); enVie = false; T = null; versSimple(false); boite.remove(); });

  // ——— Arrivée : tout tombe du ciel en cascade ———
  const api = { off: false, objets, blocs, lettres, snail, toupie, de, billes, crayons, gomme, sc, image, ranger, toucher, aller, get page() { return page; }, get actifs() { return actifs; }, get vols() { return vols; }, toquer, auHasard, fete, ptr, get prise() { return prise; }, get ouvre() { return ouvre; }, rendreBloc, get monde() { return monde; }, get retour() { return retour; }, get tp() { return tp; }, sim(t, dt = 1 / 60) { for (let i = 0; i < t / dt; i++) image(dt); } };
  if (test) window.cubes = api;
  taille = innerWidth + 'x' + innerHeight; eA = 0; decorer(); page = NOMS[chargee] ? chargee : 'accueil'; allumer(false);
  montrer(pageDe(), true); R.compile(S, cam);
  corps.dataset.st = 'choix'; requestAnimationFrame(t => { dern = t; boucle(t); });
  brancher().catch(e => console.warn('Sans physique :', e));
  setTimeout(() => { if (!vise && !prise && !ouvre && !focus && la() && !fiche.ouverte && page === 'accueil') { dire('', tactile ? 'Touche un cube pour le découvrir… ou lance-le !' : 'Clique sur un cube pour le découvrir… ou lance-le !'); bT = setTimeout(() => dire(), 5200); } }, 2600);
  return { revenir() { taille = innerWidth + 'x' + innerHeight; page = ''; eA = 0; montrer(pageDe(), true); } };
}
