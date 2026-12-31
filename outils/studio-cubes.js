// Le studio des cubes : chaque héros est modelé par son propre jeu, puis photographié ici, tous de la même façon
// (même lumière chaude en haut à gauche, même fond : un aplat franc, un grand rond clair, une ombre douce).
import { brancherBruit } from '../commun/rendu/bruit.js';
import * as TROIS from 'three';

export const L = 780, H = 450; // la fenêtre du bloc, voir `dessus` dans portail/cubes-objets.js
const PI = Math.PI, FIN = 3; // FIN : on dessine trois fois trop grand, puis on réduit

/* ── Les poses ──
   Chaque recette renvoie { o : l'objet, az, el : d'où on le regarde (degrés), fond, rond : les deux couleurs }
   Facultatif : haut (part de la hauteur occupée), larg (part maximale de la largeur), coupe (part du héros visible, le bas sort du cadre),
   dx, dy (décalage), ombre (0 : aucune), focale, expo, R (le rendu a déjà servi) */
const cale = (f, n = 90, dt = 1 / 30) => { for (let i = 0; i < n; i++) f(dt, i * dt); }; // laisse l'animation du jeu prendre sa pose
const groupe = (T, ...l) => { const g = new T.Group(); g.add(...l); return g; };

const POSES = {
  async ouste(T) {
    const { Ronchon } = await import('../games/ouste/ronchons.js'), r = new Ronchon('bougonnet'); cale(dt => r.anime(dt, { humeur: 'grogne' }), 24);
    return { o: r.g, az: 12, el: 5, fond: '#f08a24', rond: '#ffe6b8', haut: .9, larg: .92 };
  },
  async chut(T, R) {
    const { creerChat } = await import('../games/chut/chat.js'), c = creerChat(0); c.cache(false); cale(dt => c.pose(dt, { v: 0, saut: -1, assis: 1, regard: .2, haut: .1, peur: .35 }));
    return { o: c.g, az: 14, el: 5, coupe: .68, fond: '#3a69c2', rond: '#cfe4ff', larg: .9, haut: .88, dx: .04 };
  },
  async miam(T) {
    const { Plat } = await import('../games/miam/plat.js'), m = new T.MeshPhysicalMaterial({ vertexColors: true, side: 2, roughness: .32, clearcoat: .75, clearcoatRoughness: .14 }), p = new Plat('pizza', '#e02b12', m);
    p.finiJoli(.8); p.remplis(0); p.remplis(1, .62);
    for (const [k, x, z, s] of [['tomate', -.5, -.35, 1.25], ['tomate', .45, .42, 1.25], ['olive', .1, -.62, 1.5], ['olive', -.62, .3, 1.5], ['olive', .68, -.2, 1.5], ['champignon', .3, -.12, 1.3], ['champignon', -.2, .6, 1.3], ['basilic', -.12, .08, 1.5], ['basilic', .5, -.55, 1.2]]) { const q = p.pose(k, x, z, x * 3 + z, s); q.userData.s = 0; }
    p.g.rotation.x = .1; return { o: p.g, az: 0, el: 58, fond: '#df5236', rond: '#ffdcc4', haut: .86 };
  },
  async zou(T) {
    const { creerAvion } = await import('../games/zou/avion.js'), a = creerAvion(['#f0509a', '#ffcfe4']); a.tick(0, .5, 0); a.g.rotation.set(.1, 0, .3);
    return { o: a.g, az: 52, el: 38, fond: '#1fa583', rond: '#a9ecd2', ombre: .35, larg: .84 };
  },
  async toctoc(T) {
    const { creerBete } = await import('../games/toctoc/betes.js'), b = creerBete('renard', false); b.geste = 'salue'; b.regard[0] = .1; cale((dt, t) => { b.S.clin = 9; b.pose(dt, t); }, 46);
    return { o: b.g, az: 10, el: 4, coupe: .84, fond: '#1f9d8b', rond: '#c4f5e8', haut: .92, larg: .9 };
  },
  async dodo(T, R) {
    const { preparer } = await import('../games/dodo/formes.js'); preparer(R, false); const { Bebe } = await import('../games/dodo/betes.js'), { creerObjet } = await import('../games/dodo/objets.js'), b = new Bebe('agneau', { detail: 40 }), d = creerObjet('doudou:lune');
    b.nettoyer(); b.vetir('lunes', '#6a4fb0'); b.humeur = 'content'; b.regard.set(.4, 1.6, 6); d.scale.setScalar(.62); d.position.set(.4, .98, .66); d.rotation.z = -.15; b.corps.add(d); cale(dt => { b.clin = 9; b.bras.forEach(o => { o.force = new T.Vector3(o.s * .34 + .16, .82, .66); }); b.tick(dt); }, 60);
    return { o: b.g, az: 14, el: 4, coupe: .8, fond: '#e8704f', rond: '#ffe0c4', haut: .93, larg: .92 };
  },
  async ouf(T) {
    const { creerBete } = await import('../games/ouf/betes.js'), b = creerBete('dalmatien', { tenue: 'pompier' }), c = creerBete('chat', { petit: true });
    b.hum = 'attend'; b.bras2 = 0; b.regard.set(-.2, 2.2, 1); b.clin = 9; cale(b.tick, 60); for (const q of b.bras) q.scale.y = 1.2; b.tete.scale.setScalar(1.14); c.hum = 'content'; c.bras2 = 0; cale(c.tick, 60); c.g.scale.setScalar(.6); c.g.position.set(0, 3.5, -.05); c.g.rotation.z = -.07;
    return { o: groupe(T, b.g, c.g), az: 14, el: 3, coupe: .72, fond: '#2f7fd0', rond: '#d3ecff', haut: .94, larg: .9 };
  },
  async clac(T) {
    const { Bete } = await import('../games/clac/joueurs.js'), { dos } = await import('../games/clac/dessins.js'), b = new Bete('souris', '#ff5f7a', false), g = groupe(T, b.g), f = new T.Shape(), w = .3, h = .34, r = .08;
    f.moveTo(-w + r, -h); f.lineTo(w - r, -h); f.quadraticCurveTo(w, -h, w, -h + r); f.lineTo(w, h - r); f.quadraticCurveTo(w, h, w - r, h); f.lineTo(-w + r, h); f.quadraticCurveTo(-w, h, -w, h - r); f.lineTo(-w, -h + r); f.quadraticCurveTo(-w, -h, -w + r, -h);
    const c = new T.ExtrudeGeometry(f, { depth: .03, bevelEnabled: false }), uv = c.attributes.uv, q = c.attributes.position; for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) / w / 2 + .5, q.getY(i) / h / 2 + .5); const m = [new T.MeshStandardMaterial({ map: dos(), roughness: .55 }), new T.MeshStandardMaterial({ color: '#f6e6cc' })];
    b.cl = 9; cale(dt => b.anime(dt, { mains: [[-.62, 1.5, .5], [.3, .5, .62]], calme: 1 }), 60); for (let i = 0; i < 3; i++) { const o = new T.Mesh(c, m), a = (i - 1) * .3; o.position.set(.34 + a * .66, .66 - Math.abs(a) * .1, .7 - i * .035); o.rotation.z = -a; o.scale.setScalar(.66); g.add(o); }
    return { o: g, az: 8, el: 4, coupe: .82, fond: '#5a62d8', rond: '#dcdcff', haut: .92, larg: .9 };
  },
  async bim(T) {
    const { Bete, Oiseau } = await import('../games/bim/betes.js'), b = new Bete('panda', 0), o = new Oiseau(0); cale(dt => o.anime(dt, {}), 60); o.ailes.forEach(w => { w.rotation.z = w.userData.s * 1.25; });
    cale(dt => b.anime(dt, { h: .16, pieds: [[-.36, -.16, .2, .2], [.36, -.16, .2, .2]], mains: [[-.42, 1.0, .1], [.42, 1.0, .1]], humeur: 'joie', calme: 1, tete: [0, 0, 0], vite: 22 }), 60); b.g.position.set(0, .98, -.02);
    return { o: groupe(T, o.g, b.g), az: 12, el: 4, fond: '#1a9fb4', rond: '#c9f4f6', haut: .93, larg: .9 };
  },
  async dring(T) {
    const { creerPeuple } = await import('../games/dring/peuple.js'), { CLIENTS } = await import('../games/dring/betes.js'), { modele } = await import('../games/dring/biens.js'), g = new T.Group(), p = creerPeuple(g, false, 0), i = CLIENTS.indexOf('koala'), cam = new T.PerspectiveCamera(); p.monter(i); cam.position.set(0, 1, 4); cam.updateMatrixWorld();
    const k = { espece: 'koala', x: 0, z: 0, cap: 0, va: 0, t: 1.2, chapeau: 8, tenue: 4, teinte: '#e8604c', geste: 'porte', joie: 1 }; cale((dt, t) => p.vivre([k], dt, t, cam), 60); let y = .5; for (const [b, h, r] of [['pain', .17, .2], ['fromage', .2, 0], ['tomate', .2, .1]]) { const m = modele(b); m.position.set(.0, y, .6); m.rotation.y = r; g.add(m); y += h; }
    return { o: g, az: 16, el: 4, coupe: .8, fond: '#2f9f7a', rond: '#c8f2da', haut: .94, larg: .9 };
  },
  async pfiou(T, R) {
    const { U, V } = await import('../games/pfiou/formes.js'), { creerBete } = await import('../games/pfiou/betes.js'), { creerLanterne } = await import('../games/pfiou/objets.js'); U.uEveil.value = 1; U.uSol.value.set('#ffe6c0'); U.uHaut.value.set('#cfd4ff'); U.uTerre.value.set('#c89a8a');
    const b = creerBete('souris', false), l = creerLanterne(); b.porteur = true; b.g.add(l.g); b.regard[0] = .1; cale((dt, t) => { b.S.clin = 9; b.pose(dt, t); }, 60); l.fl.u.uT.value = 1.2; l.fl.taille(1.3); l.g.position.copy(V(.1, -.5, 0)).applyMatrix4(b.B[3].matrixWorld); l.g.scale.setScalar(.92);
    return { o: b.g, az: -10, el: 4, fond: '#4a3fae', rond: '#ffdf9e', haut: .92, larg: .9 };
  },
  async boing(T, R) {
    const { U } = await import('../games/boing/formes.js'), { creerBoule } = await import('../games/boing/boules.js'), b = creerBoule('renard', false); if (U.uH) U.uH.value = R.domElement.height; b.joie = 1; cale((dt, t) => b.maj({ p: [0, 0, 0], v: [0, 0, 0], sol: true, rel: 0 }, dt, t, { regard: .1, fixe: true }), 44);
    return { o: b.g, az: -8, el: 4, fond: '#159a83', rond: '#fff0c4', haut: .93, larg: .9 };
  },
  async but(T) {
    const { creerBete } = await import('../games/but/betes.js'), { creerGardien } = await import('../games/but/gardiens.js'), { creerBallon } = await import('../games/but/ballon.js'), m = creerBete('pieuvre'), s = creerGardien('pieuvre', 0, 7).s, A = [[1, .5], [1.05, .98], [.86, 1.5], [.4, 1.78]]; s.x = 0;
    s.B.forEach((b, i) => { const k = A[i < 4 ? i : 7 - i]; b.x = k[0] * (i < 4 ? .86 : -.86); b.y = k[1]; }); cale((dt, t) => m.maj(s, dt, t, { b: { p: [.2, 1.1, 5] }, joie: 0 }), 60);
    const b = creerBallon(new T.Scene(), null, false); b.choisir('ballon'); b.couleur('#e8503a'); b.corps.removeFromParent(); b.corps.position.set(-.5, .3, 1.15); b.corps.scale.setScalar(1.15); return { o: groupe(T, m.g, b.corps), az: -6, el: 4, fond: '#4f9a2c', rond: '#e6f8c4', haut: .93, larg: .92 };
  },
  async oups(T) {
    const { creerBete } = await import('../games/oups/betes.js'), { creerPlateau3D, creerPlat } = await import('../games/oups/plats.js'), b = creerBete('pingouin', false, true), p = creerPlateau3D(), g = creerPlat('gateau'), m = creerPlat('melon');
    b.hum = 'surpris'; b.regard.set(-.4, 2.6, 1); cale(b.tick, 60); for (const x of [g, m]) x.halo.visible = false; for (const q of b.bras) q.scale.y = .92; b.tete.scale.setScalar(1.12); p.scale.set(3, 3, 3); p.position.set(0, 2.52, 0); p.rotation.z = -.12; g.position.set(-.28, .01, 0); g.scale.set(1.15, .62, 1.15); m.position.set(.4, .02, .05); m.scale.setScalar(1.35); p.add(g, m);
    return { o: groupe(T, b.g, p), az: 10, el: 3, coupe: .64, fond: '#e58432', rond: '#ffe6cd', haut: .93, larg: .9 };
  },
  async hop(T) {
    const { creerGerboise } = await import('../games/hop/perso.js'), F = await import('../games/hop/formes.js'), p = creerGerboise(), g = new T.Group(); p.monter(g);
    cale((dt, t) => p.anime(dt, t, { x: 0, y: 0, vx: 1, vy: 3, sol: false, dir: 1, face: .35, inv: 0 }), 60); p.E.clin = 2; p.anime(.03, 2, { x: 0, y: 0, vx: 1, vy: 3, sol: false, dir: 1, face: .35, inv: 0 }); p.g.traverse(o => { if (o.material?.color?.getHexString() === '8f2f4f') o.scale.set(.06, .045, .03); }); { const e = [.7, 1, -.15, .46, -.2]; const m = new T.Mesh(F.etoile(.62, .26), new T.MeshPhysicalMaterial({ color: '#ffc21f', roughness: .3, clearcoat: .8 })); m.castShadow = true; m.position.set(e[0], e[1], e[2]); m.scale.setScalar(e[3]); m.rotation.z = e[4]; g.add(m); }
    return { o: g, az: 0, el: 3, coupe: .8, fond: '#36a046', rond: '#d3f5c4', haut: .93 };
  },
  async vroum(T) {
    const { creerKart, PILOTES } = await import('../games/vroum/kart.js'), k = creerKart(PILOTES[0], 1); k.ecoule(1, .8, .1); for (const r of k.roues) if (r.avant) r.pivot.rotation.y = .35; k.tete.rotation.y = .1;
    return { o: k.g, az: 32, el: 13, fond: '#2f8fd6', rond: '#cdeeff', haut: .88 };
  },
  async gloups(T) {
    const { creerChenille, PALETTES } = await import('../games/gloups/chenille.js'), c = creerChenille(); c.peint(PALETTES[0]); c.tete.face('ok');
    const P = s => [-Math.sin(s * .75) * 1.15 * Math.min(1, s), -s * .62]; cale((dt, t) => c.maj(dt, 1.8 + t * .001, { P, L: 3.6, dist: .4, bosses: [], dec: [0, 0], cap: .35, vers: .1, bouche: .7 }), 30);
    return { o: c.g, az: 14, el: 14, fond: '#7fae1e', rond: '#f0f8b8', haut: .86 };
  },
  async badaboum(T) {
    const { fabriquer } = await import('../games/badaboum/objets.js'), v = fabriquer('vache'), g = fabriquer('gateau'); g.g.position.y = 1.68; g.g.scale.set(.6, .5, .6); v.tete.scale.setScalar(1.55);
    return { o: groupe(T, v.g, g.g), az: 24, el: 8, fond: '#c0793c', rond: '#ffecd0', haut: .92 };
  },
  async ding(T) {
    const F = await import('../games/ding/formes.js'), { creerAttractions } = await import('../games/ding/attractions.js'), A = creerAttractions(new T.Scene()), bat = A.bat[0].g;
    const peau = F.toile(1024, 512, (g, w, h) => { const b = (c, a, z) => { g.fillStyle = c; g.fillRect(0, h * a, w, h * (z - a)); }; b('#1d4fe0', 0, 1); b('#fffaf0', .41, .59); b('#ffc94a', .37, .41); b('#ffc94a', .59, .63); b('#fffaf0', 0, .13); b('#fffaf0', .87, 1); }), m = new T.Mesh(new T.SphereGeometry(1, 64, 48), new T.MeshPhysicalMaterial({ map: peau, roughness: .2, clearcoat: 1, clearcoatRoughness: .06 }));
    m.rotation.set(.75, .3, -.55); m.castShadow = true; m.position.y = .98; const plan = groupe(T, A.bat[0].g, A.bat[1].g); // la bille au-dessus des deux batteurs, comme on les voit en jouant
    A.bat.forEach(({ g }, i) => { const s = i ? 1 : -1; g.position.set(s * 2.05, 0, 0); g.rotation.set(0, i ? PI + .32 : -.32, 0); g.scale.setScalar(1.12); }); plan.rotation.x = 1.15; plan.position.set(0, -.12, .3);
    return { o: groupe(T, m, plan), az: 0, el: 4, fond: '#7c49cc', rond: '#ecdcff', haut: .86 };
  },
  async pop(T) {
    const { creerDecor } = await import('../games/pop/decor.js'), { creerBulles } = await import('../games/pop/bulles.js'), d = document.createElement('div'); d.style.cssText = 'width:300px;height:200px'; document.body.append(d);
    const D = await creerDecor(d), c = D.canard; c.removeFromParent(); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.visible = true; d.remove();
    const B = creerBulles(9); const A = .96, bulle = (x, y, z, ...q) => B.bulle(Math.cos(A) * x + Math.sin(A) * z, y, Math.cos(A) * z - Math.sin(A) * x, ...q); B.debut(); bulle(1.38, .62, .5, .98, 0, .2); bulle(-1.4, 1.08, .3, .8, 4, .5); B.fin(1); c.traverse(q => { if (q.material?.emissiveIntensity !== undefined) q.material.emissiveIntensity = .12; });
    return { o: groupe(T, c, B.m), boite: c, az: 55, el: 5, fond: '#dc4f88', rond: '#ffe0ec', haut: .84 };
  },
  async splatch(T, R) {
    const { Element, V, COUL } = await import('../games/splatch/formes.js'), { elephant } = await import('../games/splatch/objets.js'), { creerPeinture } = await import('../games/splatch/peinture.js'), P = creerPeinture(R), S = new T.Scene(), e = new Element('elephant'); elephant(e); e.finir(P, S); e.eveille = true; e.k = 1; for (const o of e.yeux) o.r *= 1.45; e.habille(); e.anim(1, .35, 0, null); S.updateMatrixWorld(true); P.preparer(S, e.meshes, 3, V(0, 1.2, 0));
    const C = COUL.map(c => new T.Color().setStyle(c, T.LinearSRGBColorSpace)), ray = new T.Raycaster(), tache = (x, y, i, r) => { ray.set(V(x, y, 6), V(0, 0, -1)); const h = ray.intersectObjects(e.meshes)[0]; if (h) P.tache(h.point, h.face.normal.clone().transformDirection(h.object.matrixWorld), r, C[i]); };
    for (const [x, y, i, r] of [[-.95, 1.75, 0, .42], [.95, 1.5, 4, .4], [.1, 2.35, 5, .34], [-.45, .5, 3, .32], [.5, .45, 1, .3], [.7, 2.1, 2, .22], [-.75, .95, 6, .3], [.75, 1.05, 0, .34], [-1.15, 1.35, 2, .25], [-.2, 1.95, 1, .17]]) tache(x, y, i, r); P.tick();
    return { o: e.g, az: 22, el: 8, fond: '#0f9fb0', rond: '#a4eef4', haut: .9 };
  },
  async plouf(T) {
    const { creerGrenouille } = await import('../games/plouf/perso.js'), g = creerGrenouille(false); g.face('ok'); g.poser({ n: 0 });
    return { o: g.g, az: 16, el: 4, fond: '#3f8f2c', rond: '#e9f9b0', haut: .86 };
  },
  async tofu(T) {
    const { creerTofu } = await import('../games/tofu/tofu.js'), { creerCuisinier } = await import('../games/tofu/cuisinier.js'), t = creerTofu(), k = creerCuisinier().arms[0].bl.parent; t.F.g.scale.setScalar(1.3); t.face('ok'); cale((dt, x) => t.vivre(dt, x * .1, { v: 0, choc: 0, regard: .5 }), 40);
    k.removeFromParent(); k.visible = true; k.position.set(1.22, 1.62, -.8); k.rotation.set(1.25, .0, .0); k.rotation.order = 'YXZ'; k.scale.setScalar(.66); k.rotation.set(PI / 2 - .35, -PI / 2, 0);
    return { o: groupe(T, t.g, k), az: 16, el: 8, fond: '#d2403f', rond: '#ffb5a1', haut: .88 };
  },
  async paf(T) {
    const { Joueur } = await import('../games/paf/perso.js'), j = new Joueur({ espece: 'panda', accent: '#ff9f1c', tenue: 'bandeau' }), b = (await import('./vignettes.js')).balle(); cale(dt => j.anime(dt, { vx: 0, vz: 0, arme: 0, coup: 0, joie: 0, pose: 1, regard: [0, 1.15, 3] }), 70); j.cl = 2; j.bouche.scale.set(1.1, 1, 1); j.tete.scale.multiplyScalar(1.15);
    b.scale.setScalar(.2); b.position.set(.68, 1.35, .15); return { o: groupe(T, j.g, b), az: -4, el: 3, coupe: .72, fond: '#465ed6', rond: '#dbe2ff', haut: .9 };
  },
  // patatras : son image vient du moteur Rust, « patatras habiller » dans outils/scene-test/patatras
  async tralala(T) {
    const { creerBete } = await import('../games/tralala/betes.js'), { creerMarimba } = await import('../games/tralala/marimba.js'), b = creerBete('roux', false), m = creerMarimba(7.7); m.tick(.016, 0, 0); b.g.scale.setScalar(2.5); b.g.position.set(0, 3.7, -2.2); b.rire(99);
    cale(dt => b.anime(dt, .5, .4, [{ x: -.95, y: -.1, z: 1.25, h: .75 }, { x: .95, y: -.1, z: 1.25, h: .35 }], false), 40);
    return { o: groupe(T, b.g, m.g), az: 0, el: 24, coupe: .84, fond: '#e0a21a', rond: '#fff3c4', larg: 1.1, haut: .92 };
  },
  async scritch(T) {
    const { creerCameleon } = await import('../games/scritch/cameleon.js'), c = creerCameleon(), V = (x, y, z) => new T.Vector3(x, y, z); c.pos = V(0, 0, 0); c.rot = new T.Quaternion(); c.colorer('#28b45f', true);
    cale(dt => c.vivre(dt, { vise: V(1.2, 1, 5), camPos: V(1.8, 1.4, 6), actif: true }), 70);
    return { o: c.mesh, az: 26, el: 12, fond: '#e58a12', rond: '#fff0bd', haut: .94, larg: .82 };
  },
  async cling(T) {
    const { creerBete } = await import('../games/cling/bete.js'), b = creerBete('ecureuil', false), m = new T.Mesh(new T.SphereGeometry(.36, 48, 36), new T.MeshPhysicalMaterial({ color: '#2f8fe8', roughness: .05, clearcoat: 1, emissive: '#0a4aa0', emissiveIntensity: .35 })), r = new T.Mesh(new T.TorusGeometry(.345, .035, 14, 60), new T.MeshPhysicalMaterial({ color: '#fff6dc', roughness: .1, clearcoat: 1 }));
    b.humeur('suit'); cale((dt, t) => b.vivre(dt, t, .5, 1.1), 40); m.position.set(-.86, .36, .5); r.position.copy(m.position); r.rotation.set(.9, .5, 0);
    return { o: groupe(T, b.g, m, r), az: 8, el: 7, fond: '#2480ae', rond: '#d6f3ff', haut: .94, larg: .84 };
  },
  async psst(T, R) {
    const { preparer } = await import('../games/psst/formes.js'); preparer(R, false); const { creerCoffre } = await import('../games/psst/objets.js'), c = creerCoffre(); c.remplir(5, true); cale((dt, t) => c.tick(dt, t, new T.Vector3(2, 3, 9)), 40);
    return { o: c.g, az: 20, el: 14, fond: '#6a45c4', rond: '#e9dcff', haut: .9, larg: .8, R: true };
  },
  async fonce(T) {
    const { creerCoureur } = await import('../games/fonce/coureurs.js'), S = new T.Scene(), c = creerCoureur(S, 'autruche'); c.G.removeFromParent(); c.pose(3);
    cale(dt => c.tick(dt, { x: 0, y: 0, vy: 3, v: 15, sol: false, gl: 0, vol: 0, melon: 0, mode: 'court', f: 0, dur: false, regard: 0, grace: 0, joie: true }), 40); c.G.rotation.y = PI; c.tete.scale.setScalar(1.35);
    return { o: groupe(T, c.G), az: 20, el: 4, coupe: .8, fond: '#e2557f', rond: '#ffe0ea', haut: .93, larg: .9 };
  },
  async froufrou() {
    const T = await import('../games/froufrou/vendor/three.min.js'), { Doll } = await import('../games/froufrou/js/doll.js'), { byKey } = await import('../games/froufrou/js/catalog.js'), d = new Doll('f'), O = {};
    d.setLook({ skin: '#f0bf9c', eyes: '#3f9a6b', lips: '#d9486a', hair: 'ondule', fringe: 'sans', hairColor: '#7e4a28', hairTip: '#c8945a', height: .5, girth: .25 });
    for (const [c, id, c1, c2] of [['ensemble', 'bal', '#2fb5e8', '#ffffff'], ['tete', 'couronne', '#ffc93a', '#ff5f9a']]) { const it = byKey[c + ':' + id]; if (!it) { console.warn('absent', c, id); continue; } O[c] = { id, c1, c2, pat: it.pat }; } d.setOutfit(O);
    d.pose = 'douce'; d.setMood('joie'); d.envie = null; cale(dt => { d.blink = 2; d.update(dt); }, 64, .05);
    return { T, o: d.root, az: 10, el: 3, coupe: .3, fond: '#d63c96', rond: '#ffe3f4', haut: .94, larg: 9 };
  },
};

/* ── La prise de vue ── */
const toile = (l, h) => { const c = document.createElement('canvas'); c.width = l; c.height = h; return c; };

function eclairage(T, R, S) { // une boîte à lumière maison : ciel clair, sol chaud, deux grandes fenêtres douces
  const e = new T.Scene(), b = (c, k, x, y, z, l, h) => { const m = new T.Mesh(new T.PlaneGeometry(l, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  e.background = new T.Color('#a59a94'); b('#fff4e2', 7, -5, 6, 5, 5, 4); b('#dfeaff', 3, 7, 3, 2, 3, 6); b('#ffffff', 2.4, 0, 9, 0, 9, 9); b('#ffd2a6', .9, 0, -7, 0, 14, 14);
  const p = new T.PMREMGenerator(R); S.environment = p.fromScene(e, .04).texture; S.environmentIntensity = .55; p.dispose();
}

export async function photo(jeu, reglage = {}) {
  let T = TROIS; const froufrou = jeu === 'froufrou'; if (froufrou) T = await import('../games/froufrou/vendor/three.min.js');
  const cv = toile(16, 16), R = new T.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(L * FIN, H * FIN, false); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NeutralToneMapping ?? T.NoToneMapping;
  if (!froufrou) { const s = await (await fetch(new URL(`../games/${jeu}/formes.js`, import.meta.url))).text(); if (/\bBN(_289)?\b/.test(s)) brancherBruit(R, s.includes('BN_289')); }
  const p = { haut: .86, larg: .86, coupe: 1, dx: 0, dy: 0, ombre: 1, focale: 22, expo: 1, ...await POSES[jeu](T, R), ...reglage }, S = new T.Scene(); S.add(p.o); R.toneMappingExposure = p.expo; eclairage(T, R, S);

  // caméra : loin et serrée, pour que le héros reste bien dessiné
  S.updateMatrixWorld(true); const bo = new T.Box3().setFromObject(p.boite || p.o), c = bo.getCenter(new T.Vector3()), r = bo.getSize(new T.Vector3()).length() / 2, a = p.az * PI / 180, el = p.el * PI / 180, d = r / Math.sin(p.focale * PI / 360) * 1.25, dir = new T.Vector3(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)), cam = new T.PerspectiveCamera(p.focale, L / H, d * .2, d * 3); cam.position.copy(c).addScaledVector(dir, d); cam.lookAt(c); cam.updateMatrixWorld();
  const vers = (x, y, z) => new T.Vector3(x, y, z).applyQuaternion(cam.quaternion).multiplyScalar(r * 4).add(c);
  const cle = new T.DirectionalLight('#fff0dc', 2.9), contre = new T.DirectionalLight('#fff6e8', 2.2); cle.position.copy(vers(-.62, .75, .72)); cle.target.position.copy(c); contre.position.copy(vers(.75, .5, -.8)); contre.target.position.copy(c); cle.castShadow = true; cle.shadow.mapSize.set(4096, 4096); Object.assign(cle.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: r, far: r * 8 }); cle.shadow.bias = -.0004; cle.shadow.normalBias = r * .008; cle.shadow.radius = 5;
  S.add(cle, cle.target, contre, contre.target, new T.HemisphereLight('#ffffff', '#ffdcc4', .95)); R.shadowMap.needsUpdate = true; if (froufrou) for (const l of [cle, contre]) l.layers.enableAll?.();

  // sur fond noir puis blanc : la différence donne une transparence exacte, même pour la fourrure et les bulles
  const n = L * FIN, m = H * FIN, tire = fond => { R.setClearColor(fond, 1); R.clear(); R.render(S, cam); const t = toile(n, m), x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(cv, 0, 0); return x.getImageData(0, 0, n, m); };
  const detoure = () => { tire(0); const A = tire(0x000000), B = tire(0xffffff); for (let i = 0; i < A.data.length; i += 4) { const k = 255 - Math.max(0, Math.min(255, ((B.data[i] - A.data[i]) + (B.data[i + 1] - A.data[i + 1]) + (B.data[i + 2] - A.data[i + 2])) / 3)); if (k > 2) for (let j = 0; j < 3; j++) A.data[i + j] = Math.min(255, A.data[i + j] * 255 / k); A.data[i + 3] = k <= 2 ? 0 : k; } return A; };
  const bords = D => { let x0 = n, y0 = m, x1 = 0, y1 = 0; for (let y = 0; y < m; y += 2) for (let x = 0; x < n; x += 2) if (D.data[(y * n + x) * 4 + 3] > 90) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x: x0, y: y0, l: x1 - x0, h: y1 - y0 }; };
  let D = detoure(); const b = bords(D), hv = b.h * p.coupe; let e = Math.min(p.haut * m / hv, p.larg * n / b.l);
  const cx = b.x + b.l / 2, haut = (m - hv * e) / 2, y0 = p.coupe < 1 ? m - hv * e : haut + m * .005; // le haut du héros dans l'image finale
  cam.setViewOffset(n, m, cx - n / 2 / e - p.dx * n / e, b.y - y0 / e - p.dy * m / e, n / e, m / e); D = detoure(); const f = bords(D), heros = toile(n, m); heros.getContext('2d').putImageData(D, 0, 0);

  /* Le tirage : aplat, rond, ombre, halo clair, héros */
  const t = toile(n, m), x = t.getContext('2d'), u = m / 100; x.fillStyle = p.fond; x.fillRect(0, 0, n, m);
  x.fillStyle = p.rond; x.beginPath(); x.arc(n / 2, m * .5, m * .455, 0, 7); x.fill();
  if (p.ombre && p.coupe === 1) { x.save(); x.globalAlpha = .34 * p.ombre; x.filter = `blur(${u * 2.2}px)`; x.fillStyle = '#4a1430'; x.beginPath(); x.ellipse(f.x + f.l / 2, Math.min(m * .955, f.y + f.h - u * (p.ombre < 1 ? -2 : 1.5)), f.l * .4, u * 4.2, 0, 0, 7); x.fill(); x.restore(); }
  const blanc = toile(n, m), w = blanc.getContext('2d'); w.drawImage(heros, 0, 0); w.globalCompositeOperation = 'source-in'; w.fillStyle = '#fffaf0'; w.fillRect(0, 0, n, m);
  for (let i = 0; i < 40; i++) { const q = i / 40 * 2 * PI; x.drawImage(blanc, Math.cos(q) * u * 1.7, Math.sin(q) * u * 1.7); } x.drawImage(heros, 0, 0);
  const s = toile(L, H), y = s.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(t, 0, 0, L, H); R.dispose(); R.forceContextLoss?.();
  // le héros seul, détouré, avec son liseré : pour l'écran de chargement (commun/attente.css). Cadré au plus juste ; en bas, un héros sans pieds est coupé net, il sortira d'un trou
  const z = Math.round(u * 1.7) + 2, seul = toile(f.l + z * 2, Math.min(f.h + z * 2, m - f.y + z)), v = seul.getContext('2d'); for (let i = 0; i < 40; i++) { const q = i / 40 * 2 * PI; v.drawImage(blanc, z - f.x + Math.cos(q) * u * 1.7, z - f.y + Math.sin(q) * u * 1.7); } v.drawImage(heros, z - f.x, z - f.y);
  const k = Math.min(1, 620 / Math.max(seul.width, seul.height)), petit = toile(Math.round(seul.width * k), Math.round(seul.height * k)), w2 = petit.getContext('2d'); w2.imageSmoothingQuality = 'high'; w2.drawImage(seul, 0, 0, petit.width, petit.height);
  return { png: s.toDataURL('image/png'), heros: petit.toDataURL('image/png'), cadre: [f.x / n, f.y / m, f.l / n, f.h / m].map(v => +v.toFixed(3)) };
}
