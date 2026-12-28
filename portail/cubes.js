import { lireChiffres } from './donnees.js';
// Les cubes en bois : l'accueil est une vraie table de jeu. On touche un bloc pour jouer, on l'attrape pour le lancer ou l'empiler.
const $ = s => document.querySelector(s), corps = document.body, liste = $('#liste'), test = new URLSearchParams(location.search).has('test');
const projets = (await (await fetch('projets.json', { cache: 'no-cache' })).json()).filter(p => !p.bientot);
// La liste reste une vraie liste de liens : clavier, lecteur d'écran, et secours sans 3D
for (const p of projets) { const a = document.createElement('a'); a.href = p.lien; a.textContent = p.titre; a.title = p.texte || ''; a.style.setProperty('--c', p.couleur); liste.append(a); }
const simple = e => { console.warn('Affichage simple :', e); document.documentElement.classList.add('simple'); corps.dataset.st = 'simple'; [...liste.children].forEach((a, i) => { const m = new Image(); m.src = projets[i].image; m.alt = ''; a.prepend(m); }); };
try { await demarrer(); } catch (e) { simple(e); }

async function demarrer() {
  const THREE = await import('three'), { creerScene } = await import('./cubes-scene.js'), { creerObjets, BL, BH, BP } = await import('./cubes-objets.js'), { planche, passe, BRUIT } = await import('./cubes-bois.js'), { creerSons } = await import('./cubes-sons.js');
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = (x = 0, y = 0, z = 0, o = 'YXZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o)), HAUT = V(0, 1, 0);
  const canvas = $('#table'), tactile = matchMedia('(pointer: coarse)').matches, calme = matchMedia('(prefers-reduced-motion: reduce)').matches, borne = (v, a, b) => Math.max(a, Math.min(b, v)), au = a => a[Math.random() * a.length | 0], hasard = (a, b) => a + Math.random() * (b - a);
  await Promise.race([document.fonts.load('40px "Paytone One"', 'LARÉC'), new Promise(r => setTimeout(r, 2500))]).catch(() => { });
  const sc = creerScene(canvas, tactile), { S, cam, R } = sc, sons = creerSons(), hetre = planche(R, tactile ? 768 : 1024), F = creerObjets(R, hetre, tactile);

  // ——— Les objets ———
  const objets = [], blocs = projets.map(p => F.bloc(p));
  const lettres = [...'LARÉCRÉ'].map((c, i) => F.lettre(c, ['#dd4b3a', '#2f7fb5', '#2f9468', '#d2487f', '#e08a26', '#7a57c4', '#23909c'][i], [0, 2, 4, 5, 4, 7, 5][i]));
  const de = F.de(), snail = F.escargot(), toupie = F.toupie(), gomme = F.gomme(), crayons = ['#2f7fc9', '#e2503c', '#2f9e68'].map(F.crayon), billes = [['#3f8fe0', '#bfe8ff'], ['#e2487a', '#ffd9a0'], ['#35a876', '#e8ff9a'], ['#8a5bd0', '#ffb8e8'], ['#f09a2e', '#fff0b0']].map(([a, b], i) => F.bille(a, b, i === 0 ? .33 : .25));
  const gO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), douce = tacheDouce();
  function tacheDouce() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), im = x.createImageData(128, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const u = Math.abs(i / 63.5 - 1), v = Math.abs(j / 63.5 - 1), d = Math.hypot(Math.max(u - .5, 0), Math.max(v - .5, 0)) / .5, a = Math.max(0, 1 - d); im.data[(j * 128 + i) * 4 + 3] = 255 * a * a * (3 - 2 * a); } x.putImageData(im, 0, 0); return new THREE.CanvasTexture(c); }
  function ajoute(o) {
    Object.assign(o, { pos: o.mesh.position.clone(), rot: o.mesh.quaternion.clone(), pp: V(), pr: Q(), hp: V(), hr: Q(), dec: V(), dr: V(), ech: V(1, 1, 1), lev: 0, vit: V(), geste: null });
    o.ombre = new THREE.Mesh(gO, new THREE.MeshBasicMaterial({ map: douce, color: '#2a0a10', transparent: true, depthWrite: false, opacity: .55 })); o.ombre.renderOrder = 1; o.ombre.position.y = .012; S.add(o.ombre, o.mesh); o.mesh.traverse(m => { m.userData.o = o; }); objets.push(o); return o;
  }
  [...blocs, ...lettres, de, snail, toupie, gomme, ...crayons, ...billes].forEach(ajoute);
  // tache de lumière colorée derrière chaque bille, comme à travers du verre
  for (const b of billes) { b.lueur = new THREE.Mesh(gO, new THREE.MeshBasicMaterial({ map: douce, color: b.coul, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5 })); b.lueur.material.map = eclat(); b.lueur.renderOrder = 2; S.add(b.lueur); }
  function eclat() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#999'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

  // ——— Rangement : la grille choisit seule son nombre de colonnes ———
  let murs = [], ppu = 60, portrait = false, zone = { x: 0, z: 0 };
  function disposer() {
    const w = innerWidth, h = innerHeight, n = blocs.length, petit = Math.min(w, h) < 480; portrait = w < h * .9;
    let pz = BP + (petit ? .17 : .26); const px = BL + (petit ? .2 : .32), cote = portrait ? .12 : petit ? 1.75 : 2.55, haut = portrait ? 1.42 : 1.62, bas = portrait ? 2.15 : .12, bord = portrait ? .85 : 1.25;
    let m = null; for (let c = 2; c <= 8; c++) { const r = Math.ceil(n / c), L = c * px + 2 * cote + bord, H = r * pz + haut + bas + bord, e = Math.max(L / (w / h), H); if (!m || e < m.e) m = { c, r, L, H, e }; }
    const plus = Math.max(0, m.e - m.H), large = portrait ? Math.min(.34, plus * .62 / m.r) : 0; pz += large; const jeu = Math.max(0, plus - large * m.r); // la hauteur en trop aère les rangées
    const k = sc.cadrer(w, h, m.L, m.H); murs = k.murs; feuille.scale.set(k.X / dimT[0], 1, k.Z / dimT[1]); trait.uniforms.d.value.set(k.X, k.Z); { const g = (tactile ? 1500 : 2500) / Math.max(k.X, k.Z), a = Math.round(k.X * g), b = Math.round(k.Z * g); if (trace.width !== a || trace.height !== b) { trace.setSize(a, b); vider(); } } ppu = k.pxParUnite; zone = { px, pz };
    const z0 = -(m.r * pz + bas - haut) / 2 + pz / 2 + (portrait ? jeu * -.12 : .06); // centre vertical de la grille
    blocs.forEach((b, i) => { const l = Math.floor(i / m.c), nl = Math.min(m.c, n - l * m.c), x = (i % m.c - (nl - 1) / 2) * px; b.hp.set(x, BH / 2, z0 + l * pz); b.hr.copy(Q(0, hasard(-.045, .045), 0)); });
    const lx = 1.07, larg = 6 * lx + .42, zt = z0 - pz / 2 - (portrait ? .7 + jeu * .1 : .74), e = portrait ? Math.min(1, (m.L - bord - .1) / (larg + 1)) : 1;
    lettres.forEach((l, i) => { if (l.e !== e) { l.e = e; l.dim = [l.t * e, l.t * e, l.t * e]; if (l.col) { const c = l.t * e * .08, k = l.t * e / 2 - c; l.col.setHalfExtents({ x: k, y: k, z: k }); l.col.setRoundRadius(c); } } l.hp.set((i * lx + (i > 1 ? .42 : 0) - larg / 2) * e - (!portrait && w < 1000 ? 1 : 0), .475 * e, zt + (i % 2 ? .05 : -.05)); l.hr.copy(Q(0, hasard(-.11, .11), 0)); });
    const G = m.c * px / 2, D = m.e * (w / h) / 2 - .62, mg = (G + D) / 2, zb = z0 + (m.r - .5) * pz, R0 = .25;
    const met = (o, x, y, z, r) => { o.hp.set(x, y, z); o.hr.copy(r); }, cache = (o, v) => { o.absent = v; o.mesh.visible = o.ombre.visible = !v; if (o.lueur) o.lueur.visible = !v; };
    const hexa = Math.PI / 6; let presents;
    if (portrait) {
      const z = zb + .8 + jeu * .1; presents = [snail, de, billes[0], billes[1], crayons[0]];
      met(snail, -G + 1.05, .425, z + .22, Q(0, .3, 0)); met(de, -G + 2.75, .37, z - .5, Q(0, .4, 0)); met(billes[0], -G + 2.35, .33, z + .75, Q()); met(billes[1], -G + .5, R0, z - .72, Q(1)); met(crayons[0], G - 1.55, .135, z - .42, Q(0, .06, 0));
      if (m.c * m.r - n >= 1) { presents.push(toupie, billes[2]); const zl = z0 + (m.r - 1) * pz, xl = (n - (m.r - 1) * m.c) / 2 * px; met(toupie, xl + (G - xl) / 2 + .1, .41, zl, Q(0, .6, 1.36)); met(billes[2], -xl - (G - xl) / 2, R0, zl + .2, Q(2)); }
    } else {
      const s = petit ? .8 : 1; presents = [snail, de, toupie, crayons[1], ...billes.slice(0, petit ? 3 : 5)]; if (!petit) presents.push(gomme, crayons[0], crayons[2]);
      const H = m.r * pz / 2, zc = z0 + (m.r - 1) * pz / 2;
      met(snail, -mg, .425, zc - H * .62, Q(0, petit ? 1.2 : .5, 0)); met(crayons[0], -mg - .32, .135, zc + H * .18, Q(0, 1.32, 0)); met(crayons[1], -mg + .34, .135, zc + H * .3, Q(0, 1.72, 0)); met(gomme, -mg + .1, .16, zc + H * .95, Q(0, .35, 0));
      met(de, mg - .25 * s, .37, zc - H * .38, Q(0, .5, 0)); met(toupie, mg + .1, .41, zc + H * .12, Q(0, 2.2, 1.36)); met(billes[0], mg - .5 * s, .33, zc + H * .52, Q(.4)); met(billes[1], mg + .22 * s, R0, zc + H * .56, Q(1)); met(billes[2], mg - .1 * s, R0, zc + H * .76, Q(2)); met(billes[3], mg + .55 * s, R0, zc + H * .8, Q(3)); met(billes[4], mg - .62 * s, R0, zc + H * .88, Q(4)); met(crayons[2], mg + .62, .135, zc - H * .02, Q(0, 1.5, 0));
      if (!petit) { met(toupie, mg - .25, .41, zc + H * .14, Q(0, 2.2, 1.36)); } else { met(crayons[1], -mg, .135, zc + H * .42, Q(0, 1.66, 0)); met(billes[1], mg + .1, R0, zc + H * .84, Q(1)); met(billes[2], mg - .55, R0, zc + H * .95, Q(2)); }
    }
    // rien ne dépasse dans le rebord, quel que soit l'écran
    for (const o of presents) for (const b of o.type === 'crayon' ? [-1.42, 1.42] : [0]) { const p = V(b, 0, 0).applyQuaternion(o.hr).add(o.hp), q = sc.dedans(p.clone(), murs, o.type === 'crayon' ? .16 : o.type === 'escargot' ? .72 : Math.max(o.dim[0], o.dim[2]) / 2 + .04); o.hp.x += q.x - p.x; o.hp.z += q.z - p.z; }
    for (const o of objets) if (o.type !== 'bloc' && o.type !== 'lettre') cache(o, !presents.includes(o));
  }

  // ——— Le tracé des crayons, gardé sur la table ———
  const dimT = [20, 14], trace = new THREE.WebGLRenderTarget(tactile ? 1400 : 2400, tactile ? 980 : 1680, { depthBuffer: false }), feuille = new THREE.Mesh(new THREE.PlaneGeometry(...dimT).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: trace.texture, transparent: true, depthWrite: false, roughness: .8, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  feuille.position.y = .006; feuille.receiveShadow = true; S.add(feuille);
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
  let P = null, monde = null, file = null, parCol = new Map(), collMurs = [], reste = 0; const PAS = 1 / 60;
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
  const gesteDe = o => GESTES[o.p.lien.replace('/', '')] || GESTES.tralala;
  function dansotte(o, d = 1.1) { o.geste = { t: 0, d }; }

  // ——— Choisir, ouvrir ———
  // ——— Les chiffres : nombre de parties dans l'étiquette, étoile dorée sur le jeu du moment ; tout marche sans eux ———
  let C = null, vedette = null; const ASSEZ = 10, nf = n => n.toLocaleString('fr-FR'), idDe = p => p.lien.replace(/\/$/, ''), etoile = F.etoile();
  const compte = p => { const n = C?.jeux?.[idDe(p)]?.parties; return [p === vedette && 'Jeu du moment', n >= ASSEZ && `${nf(n)} parties`].filter(Boolean).join(' · '); };
  async function chiffrer() {
    try { C = await lireChiffres('/accueil'); } catch { return; }
    const s = p => C.semaine?.[idDe(p)]?.parties || 0, b = [...blocs].filter(b => b.p.type === 'jeu').sort((a, b) => s(b.p) - s(a.p))[0], v = b && s(b.p) >= ASSEZ ? b : null;
    vedette = v?.p || null; if (v) v.mesh.add(etoile); else etoile.removeFromParent(); R.shadowMap.needsUpdate = true;
  }
  chiffrer(); setInterval(() => { if (!document.hidden) chiffrer(); }, 300000);
  const bulle = $('#bulle'), voile = $('#voile'); let vise = null, ouvre = null, focus = null, bT = 0;
  function dire(t, x, p) { clearTimeout(bT); if (!t && !x) { bulle.classList.remove('la'); return; } bulle.firstElementChild.textContent = t || ''; bulle.lastElementChild.textContent = p ? compte(p) : ''; bulle.children[1].textContent = (x || '').replace(/ ([!?:;])/g, '\u00a0$1'); bulle.classList.add('la'); }
  function survoler(o) { if (vise === o) return; vise = o; canvas.style.cursor = o ? 'pointer' : 'default'; if (o?.type === 'bloc') { dire(o.p.titre, o.p.texte, o.p); sons.marimba(blocs.indexOf(o) % 8, .09, 0, o.pos.x / 9); } else dire(); }
  function ouvrir(o, onglet = false) {
    if (ouvre || retour) return; if (onglet) { open(o.p.lien, '_blank', 'noopener'); return; } lacher(); dire(); sons.vent(.4, .14); const n = blocs.indexOf(o) % 5; [n, n + 2, n + 4].forEach((k, i) => sons.marimba(k, .24, i * .075));
    if (o.body) o.body.setEnabled(false); gicle(o.pos.clone().setY(.05), 12); ouvre = { o, t: 0, a: o.pos.clone(), r: o.rot.clone(), va: 0 }; voile.style.setProperty('--c', o.p.couleur); fetch(o.p.lien, { priority: 'low' }).catch(() => { });
  }
  function refermer() { voile.classList.remove('la'); if (!ouvre) return; const o = ouvre.o; ouvre = null; if (o.body) o.body.setEnabled(true); o.pos.copy(o.hp); o.rot.copy(o.hr); if (o.body) pose(o); ranger(false); }
  addEventListener('pageshow', e => { if (e.persisted) refermer(); });
  let tirage = null;
  function auHasard() {
    if (tirage || ouvre || retour) return; const c = au(blocs), n = 9 + (Math.random() * 4 | 0), s = []; for (let i = 0; i < n; i++) s.push(au(blocs.filter(b => b !== s.at(-1)))); s[n - 1] = c; tirage = { s, i: 0, t: -.45 };
    if (de.body && !de.absent) { de.body.setLinvel({ x: hasard(-4, 4), y: 9, z: hasard(-3, 3) }, true); de.body.setAngvel({ x: hasard(-16, 16), y: hasard(-9, 9), z: hasard(-16, 16) }, true); }
    sons.glisse(300, 620, .22, .12);
  }

  // ——— Doigt et souris ———
  const ptr = { x: 0, y: 0, nx: 0, ny: 0, la: false, sol: V(0, 0, 0) }; let prise = null, geste = null;
  const viser = e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.nx = e.clientX / innerWidth * 2 - 1; ptr.ny = 1 - e.clientY / innerHeight * 2; ptr.la = true; ptr.sol.copy(sc.sur(ptr.nx, ptr.ny)); };
  function sous() { sc.ray.setFromCamera({ x: ptr.nx, y: ptr.ny }, cam); const h = sc.ray.intersectObjects(objets.filter(o => !o.absent).map(o => o.mesh), true).find(h => h.object.userData.o); return h ? { o: h.object.userData.o, p: h.point } : null; }
  // un doigt vise large : à défaut d'objet touché, le petit jouet le plus proche
  function sousLarge(touch) { const h = sous(); if (h && (h.o.type !== 'bloc' || !touch)) return h; const d = touch ? 26 / ppu : 8 / ppu; let m = h, dm = d; if (!h) for (const o of objets) if (!o.absent && o.type !== 'bloc') { const e = Math.hypot(o.pos.x - ptr.sol.x, o.pos.z - ptr.sol.z) - Math.min(o.dim[0], o.dim[2]) / 2; if (e < dm) { dm = e; m = { o, p: o.pos.clone() }; } } return m; }
  canvas.addEventListener('pointerdown', e => {
    sons.reveil(); if (prise || ouvre || e.button > 0) return; viser(e); try { canvas.setPointerCapture(e.pointerId); } catch { } activite = 0; const h = sousLarge(e.pointerType !== 'mouse');
    geste = { id: e.pointerId, h, x: e.clientX, y: e.clientY, t: performance.now(), bouge: false, onglet: e.metaKey || e.ctrlKey, touch: e.pointerType !== 'mouse' }; if (h) { h.o.appui = 1; if (h.o.type === 'bloc' && geste.touch) dire(h.o.p.titre, h.o.p.texte, h.o.p); }
  });
  canvas.addEventListener('pointermove', e => {
    if (geste && e.pointerId !== geste.id) return; viser(e); activite = 0;
    if (!geste) { if (e.pointerType === 'mouse') survoler(sousLarge(false)?.o || null); return; }
    if (!geste.bouge && Math.hypot(e.clientX - geste.x, e.clientY - geste.y) > (geste.touch ? 9 : 5)) { geste.bouge = true; if (geste.h && !retour && !tirage) saisir(geste.h); }
  });
  const fin = e => {
    if (!geste || e.pointerId !== geste.id) return; const g = geste; geste = null; if (g.h) g.h.o.appui = 0; if (g.touch) dire(); if (prise) { lacher(); return; }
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
      const c = sc.dedans(ptr.sol.clone(), murs, .15); let y = 0; for (const q of blocs) if (dessus(q, c)) y = Math.max(y, q.pos.y + BH / 2); const pt = prise.pt || (prise.pt = c.clone()), av = pt.clone(); pt.lerp(c.setY(y), 1 - Math.exp(-dt * 38)); const d = Math.hypot(pt.x - av.x, pt.z - av.z);
      const r = o.type === 'crayon' ? Q(0, -.55 + s(temps * 2) * .03, 0).multiply(Q(0, 0, -.9)).multiply(Q(0, Math.PI, 0)).multiply(Q(0, 0, 0)) : Q(0, .4, 0); // corps penché vers la droite, pointe en bas
      if (o.type === 'crayon') { r.copy(Q(0, .62, 0)).multiply(Q(0, 0, .92)).multiply(Q(0, Math.PI, 0)); r.multiply(Q(0, 0, 0)); }
      o.rot.slerp(r, 1 - Math.exp(-dt * 16)); o.pos.copy(pt).add(o.type === 'crayon' ? o.pointe.clone().applyQuaternion(o.rot).negate() : V(0, .17, 0)); if (o.type === 'gomme') o.dr.z = s(temps * 30) * Math.min(.1, d * 2);
      prise.v.lerp(pt.clone().sub(av).divideScalar(dt), .3); if (d > .002 && y < .1 && av.y < .1) { tracer(av, pt, o.type === 'crayon' ? .055 : .34, o.coul, o.type === 'gomme' ? .9 : 0); if (o.type === 'gomme' && Math.random() < d * 6) gicle(pt, 1, { c: '#f58fb0', t: .09, v: .8, haut: .8, d: .5 }); } sons.frotte(d > .002 ? d / dt * (y < .1 ? 1 : .4) : 0);
      b.setNextKinematicTranslation(o.pos); b.setNextKinematicRotation(o.rot); return;
    }
    // le reste pend au doigt : une force de rappel, donc tout ce qu'il rencontre est vraiment poussé
    let h = .75 + o.dim[1] / 2; const c = sc.sur(ptr.nx, ptr.ny, h); sc.dedans(c, murs, Math.min(o.dim[0], o.dim[2]) / 2 + .02); let pile = 0; for (const q of objets) if (q !== o && !q.absent && (q.type === 'bloc' || q.type === 'lettre') && Math.abs(q.pos.x - c.x) < (q.dim[0] + o.dim[0]) * .42 && Math.abs(q.pos.z - c.z) < (q.dim[2] + o.dim[2]) * .42) pile = Math.max(pile, q.pos.y + q.dim[1] / 2);
    h += pile; but.copy(sc.sur(ptr.nx, ptr.ny, h)); sc.dedans(but, murs, Math.min(o.dim[0], o.dim[2]) / 2 + .02); const p = b.translation(), v = but.sub(p).multiplyScalar(13).clampLength(0, 26); b.setLinvel(v, true); prise.v.copy(v);
    const q = new THREE.Quaternion().copy(b.rotation()), but2 = Q(borne(v.z * .035, -.5, .5), 0, borne(-v.x * .035, -.5, .5)).multiply(Q(0, prise.cap, 0)); if (prise.face < 0) but2.multiply(Q(Math.PI, 0, 0)); if (o.type === 'bille') return;
    const e = but2.multiply(q.invert()); if (e.w < 0) e.set(-e.x, -e.y, -e.z, -e.w); b.setAngvel({ x: e.x * 24, y: e.y * 24, z: e.z * 24 }, true);
  }
  const dessus = (q, p) => { const l = p.clone().sub(q.pos).applyQuaternion(q.rot.clone().invert()); return Math.abs(l.x) < BL / 2 && Math.abs(l.z) < BP / 2; };
  const pousser = (o, x, y, z, a = 0) => { if (!o.body || o.vol) return; o.body.wakeUp(); const v = o.body.linvel(); o.body.setLinvel({ x: v.x + x, y: v.y + y, z: v.z + z }, true); if (a) o.body.setAngvel({ x: hasard(-a, a), y: hasard(-a, a), z: hasard(-a, a) }, true); };

  let suite = '';
  function toucher(o, onglet) {
    const px = o.pos.x / 9;
    if (o.type === 'bloc') return ouvrir(o, onglet);
    if (o.type === 'lettre') { sons.marimba(o.note, .3, 0, px); pousser(o, 0, 8.6, 0); if (o.body) { o.body.setAngvel({ x: 0, y: 0, z: au([-1, 1]) * 9.6 }, true); } gicle(o.pos, 5, { c: o.coul, t: .1 }); suite = (suite + o.ch).slice(-7); if (suite === 'LARÉCRÉ') { suite = ''; fete(); } return; }
    if (o === de) return auHasard();
    if (o === snail) { sons.pouet(); snail.course = 1.5; snail.peur = 1; pousser(o, 0, 3.2, 0); return; }
    if (o === toupie) return lancerToupie();
    if (o.type === 'bille') { const a = Math.random() * 6.283; pousser(o, Math.cos(a) * 9, 1.5, Math.sin(a) * 9); sons.choc('verre', o.ton, .7, px); return; }
    if (o === gomme) { sons.glisse(180, 420, .16, .2); pousser(o, hasard(-1.5, 1.5), 9, hasard(-1.5, 1.5), 7); return; }
    if (o.type === 'crayon') { sons.choc('bois', 12, .5, px); const d = V(0, 0, 1).applyQuaternion(o.rot); pousser(o, d.x * 4, 3, d.z * 4); if (o.body) o.body.setAngvel({ x: 0, y: au([-9, 9]), z: 0 }, true); }
  }
  function toquer(p) { // un coup sur la table : tout ce qui est autour sursaute
    if (ouvre) return; sons.choc('bois', -9, .85, p.x / 9); anneau.position.set(p.x, .02, p.z); tA = 0; gicle(p, 9, { v: 2.4, haut: 1.4 });
    for (const o of objets) { if (o.absent) continue; const dx = o.pos.x - p.x, dz = o.pos.z - p.z, d = Math.hypot(dx, dz); if (d < 3) { const k = 1 - d / 3; if (o.type === 'bloc' || o.type === 'lettre') pousser(o, 0, 4.6 * k, 0, 0); else pousser(o, dx / (d + .2) * 3.4 * k, 5.4 * k, dz / (d + .2) * 3.4 * k); } }
    if (Math.hypot(snail.pos.x - p.x, snail.pos.z - p.z) < 3) snail.peur = 1;
  }
  function fete() { [0, 2, 4, 5, 7, 5, 7, 9, 10].forEach((n, i) => sons.marimba(n, .26, i * .09)); for (const l of lettres) { pousser(l, 0, 9, 0, 8); gicle(l.pos, 14, { c: CONF, conf: true, v: 4, haut: 8, t: .2, d: 1.5 }); } ola(); }
  function ola() { blocs.forEach(b => { setTimeout(() => { if (!ouvre) b.geste = { t: 0, d: .5, ola: true }; }, (b.pos.x + 7) * 55); }); }

  // ——— Toupie : elle se dresse, file en valsant, puis tombe pour de vrai ———
  let tp = null;
  function lancerToupie() { if (!toupie.body || toupie.vol) return; if (tp) { tp.w = Math.min(46, tp.w + 14); sons.glisse(320, 760, .3, .1); return; } toupie.body.setBodyType(P.RigidBodyType.KinematicPositionBased, true); tp = { t: 0, w: 40, a: 0, p: 0, x: toupie.pos.x, z: toupie.pos.z, y0: toupie.pos.y, r0: toupie.rot.clone(), cx: hasard(-1, 1), cz: hasard(-1, 1) }; sons.glisse(240, 760, .5, .12); }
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
  let temps = 0, activite = 0, dern = 0, prochain = 9, bougeait = 3; const tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler();
  function pas(dt) { // une image de physique
    for (const o of objets) { o.pp.copy(o.pos); o.pr.copy(o.rot); if (o.body && !o.absent) { const v = o.body.linvel(); o.av = Math.hypot(v.x, v.y, v.z); (o.vp ||= V()).copy(v); } }
    avancerVols(dt); if (monde) {
      if (prise) tenir(dt); if (tp) tourner(dt); monde.step(file);
      file.drainCollisionEvents((a, b, deb) => { if (!deb) return; const A = parCol.get(a), B = parCol.get(b), o = A || B; if (!o) return; const v = A && B ? A.vp.distanceTo(B.vp) : Math.max(Math.abs(o.vp.y), Math.hypot(o.vp.x, o.vp.z) * (o.pos.y > .1 && Math.abs(o.vp.y) < 1 ? .6 : 1)); if (v < .9) return; const f = borne((v - .6) / 13, .06, 1); const q = A && B && B.son === 'verre' ? B : o; sons.choc(q.son, q.ton + (A && B ? 2 : 0), f, o.pos.x / 9); if (v > 6 && o.pos.y < 1) gicle(o.pos.clone().setY(.05), 4, { v: 1.8, haut: 1.2 }); if (v > 8 && o.type === 'bloc' && snail.pos.distanceTo(o.pos) < 4) snail.peur = 1; });
      for (const o of objets) { if (o.absent || !o.body || o.vol || o === ouvre?.o) continue; const t = o.body.translation(); if (!(o === toupie && tp) && !(prise?.o === o && prise.outil)) { o.pos.copy(t); o.rot.copy(o.body.rotation()); } o.vit.copy(o.body.linvel()); if (prise?.outil && prise.o === o) o.vit.set(0, 0, 0);
        const g = sc.dedans(V(t.x, 0, t.z), murs, -.55); if (t.y < -2 || Math.hypot(g.x - t.x, g.z - t.z) > .01 && prise?.o !== o) { o.pos.set(o.hp.x * .8, 6, o.hp.z * .8); o.pp.copy(o.pos); pose(o); o.body.setLinvel({ x: 0, y: 0, z: 0 }, true); sons.glisse(700, 300, .4, .09); } }
    }
    if (geste && !geste.bouge && !geste.long && geste.h?.o.type === 'bloc' && performance.now() - geste.t > 480) { geste.long = true; const o = geste.h.o; if (o.body && !o.vol) { sons.glisse(260, 520, .25, .14); const sens = V(1, 0, 0).applyQuaternion(o.rot).multiplyScalar(4.05); o.body.setLinvel({ x: 0, y: 10, z: 0 }, true); o.body.setAngvel(sens, true); } } // appui long : le bloc se retourne et montre son dos
    vivre(dt);
  }
  function habiller(a, dt) { // place les dessins entre deux pas de physique, plus les décalages rigolos
    let bouge = false; for (const o of objets) {
      if (o.absent || o === ouvre?.o) continue; const m = o.mesh; m.position.lerpVectors(o.pp, o.pos, a); m.quaternion.slerpQuaternions(o.pr, o.rot, a); if (o.pp.distanceToSquared(o.pos) > 1e-9 || o.pr.angleTo(o.rot) > 1e-4) bouge = true;
      const vu = vise === o || focus === o || (geste?.h?.o === o && !prise); if (o.type === 'bloc') {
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
    temps += dt; activite += dt; reste = Math.min(reste + dt, PAS * 4); while (reste >= PAS) { pas(PAS); reste -= PAS; } let bouge = habiller(reste / PAS, dt) || !!ouvre;
    if (tirage) { tirage.t -= 0; tirage.t += dt; const d = .075 + (tirage.i / tirage.s.length) ** 2 * .2; if (tirage.t > d) { tirage.t = 0; const pr = tirage.s[tirage.i - 1]; if (pr) pr.clair = 0; const b = tirage.s[tirage.i++]; if (b) { b.clair = 1; b.geste = { t: 0, d: .22, ola: true }; sons.marimba(tirage.i % 10, .2, 0, b.pos.x / 9); if (tirage.i === tirage.s.length) { tirage.t = -.55; gicle(b.pos, 26, { c: CONF, conf: true, v: 3.5, haut: 7, t: .2, d: 1.3 }); } } else { tirage = null; pr.clair = 0; ouvrir(pr); } } bouge = true; }
    if (ouvre) { const u = ouvre, o = u.o, k = Math.min(1, (u.t += dt) / (calme ? .05 : .62)), e = 1 - (1 - k) ** 3, d = V(0, 0, -1).applyQuaternion(cam.quaternion), but = cam.position.clone().addScaledVector(d, 4.6); o.mesh.position.lerpVectors(u.a, but, e * .92); o.mesh.position.y += s(k * Math.PI) * 1.2; const f = cam.quaternion.clone().multiply(Q(Math.PI / 2, 0, 0)); o.mesh.quaternion.slerpQuaternions(u.r, f, Math.min(1, e * 1.15)).multiply(Q(0, 0, calme ? 0 : (1 - e) * -6.283)); o.mesh.scale.setScalar(1); o.ombre.material.opacity *= .8; if (k > .5 && !u.va) { u.va = 1; voile.classList.add('la'); setTimeout(() => { if (!test || !api.sansOuvrir) location.href = o.p.lien; else api.ouvert = o.p.lien; }, calme ? 60 : 400); } }
    if (tA < 1) { tA = Math.min(1, tA + dt * 2.4); anneau.scale.setScalar(.3 + tA * 2.6); anneau.material.opacity = (1 - tA) ** 1.5 * .55; }
    if (effacer > 0) { effacer -= dt * 1.4; tracer(V(-10, 0, 0), V(10, 0, 0), 30, null, .14); if (effacer <= 0) vider(); }
    for (let i = 0; i < NP; i++) { const q = part[i]; if (!q.s) { aS[i] = 0; continue; } q.t += dt; if (q.t > q.d) { q.s = 0; aS[i] = 0; continue; } q.v.y -= q.g * dt; const f = Math.exp(-dt * 2.4); q.v.x *= f; q.v.z *= f; aP[i * 3] += q.v.x * dt; aP[i * 3 + 1] = Math.max(.03, aP[i * 3 + 1] + q.v.y * dt); aP[i * 3 + 2] += q.v.z * dt; aS[i] = q.s * (1 - (q.t / q.d) ** 2); } gP.attributes.position.needsUpdate = gP.attributes.t.needsUpdate = true;
    if (activite > prochain && !calme && !ouvre && !prise && !retour) { prochain = activite + hasard(4, 8); Math.random() < .22 ? ola() : dansotte(au(blocs)); } // quand personne ne touche à rien, un bloc fait le malin
    if (activite < .1) prochain = 7;
    bougeait = bouge ? 3 : bougeait - 1; sc.rendre(dt, bougeait > 0, tactile ? 0 : ptr.nx, tactile ? 0 : ptr.ny); return bouge;
  }
  let lent = 0, nI = 0, enVie = true;
  function boucle(t) {
    requestAnimationFrame(boucle); if (document.hidden || api.off || !enVie) { dern = t; return; } const d = (t - dern) / 1000; if (tactile && bougeait < -20 && activite > 2 && d < .03) return; dern = t; const dt = Math.min(.05, d); image(dt); // au repos, un téléphone n'affiche qu'une image sur deux
    if (bougeait > 0 && d < .2) { nI++; lent += d; if (nI === 90) { if (lent / nI > .0215) sc.alleger(); nI = lent = 0; } }
  }

  // ——— Boutons, clavier, taille d'écran ———
  const HN = ['jour', 'soir', 'nuit'], h0 = new Date().getHours(); let hi = Math.max(0, HN.indexOf(new URLSearchParams(location.search).get('heure'))); if (!new URLSearchParams(location.search).has('heure')) hi = h0 >= 21 || h0 < 6 ? 2 : h0 >= 17 ? 1 : 0;
  const allumer = doux => { corps.dataset.heure = HN[hi]; sc.heure(HN[hi], doux); mP.uniforms.h.value = innerHeight * sc.dpr / 2 / Math.tan(cam.fov * Math.PI / 360); };
  $('#lumiere').onclick = () => { sons.reveil(); hi = (hi + 1) % 3; allumer(!calme); sons.marimba([7, 4, 0][hi], .24); sons.marimba([9, 5, 2][hi], .2, .12); };
  $('#ranger').onclick = () => { sons.reveil(); activite = 0; ranger(); }; $('#hasard').onclick = () => { sons.reveil(); activite = 0; auHasard(); };
  const bSon = $('#son'), mSon = () => { bSon.classList.toggle('muet', sons.muet); bSon.setAttribute('aria-label', sons.muet ? 'Remettre le son' : 'Couper le son'); }; bSon.onclick = () => { sons.basculer(); mSon(); if (!sons.muet) setTimeout(() => sons.marimba(4), 60); }; mSon();
  [...liste.children].forEach((a, i) => { a.onfocus = () => { focus = blocs[i]; dire(blocs[i].p.titre, blocs[i].p.texte, blocs[i].p); }; a.onblur = () => { focus = null; dire(); }; a.onclick = e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); ouvrir(blocs[i]); }; });
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; sons.reveil(); if (e.key === 'r' || e.key === 'R') ranger(); const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const i = focus ? blocs.indexOf(focus) : d > 0 ? -1 : 0; liste.children[(i + d + blocs.length) % blocs.length].focus({ preventScroll: true }); } });
  let tR = 0, taille = ''; function retailler() { const t = innerWidth + 'x' + innerHeight; if (t === taille) return; taille = t; lacher(); arreterToupie(); vols.clear(); retour = null; disposer(); if (monde) murer(); for (const o of objets) { o.vol = null; o.pos.copy(o.hp); o.rot.copy(o.hr); o.pp.copy(o.pos); o.pr.copy(o.rot); if (o.body) { o.body.setEnabled(!o.absent); o.body.setBodyType(P.RigidBodyType.Dynamic, false); pose(o); o.body.setLinvel({ x: 0, y: 0, z: 0 }, false); o.body.setAngvel({ x: 0, y: 0, z: 0 }, false); o.body.sleep(); } } allumer(false); bougeait = 3; }
  addEventListener('resize', () => { clearTimeout(tR); tR = setTimeout(retailler, 120); }); addEventListener('orientationchange', () => setTimeout(retailler, 300)); addEventListener('pagehide', () => { lacher(); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); enVie = false; simple('contexte perdu'); });

  // ——— Arrivée : tout tombe du ciel en cascade ———
  const api = { off: false, objets, blocs, lettres, snail, toupie, de, billes, crayons, gomme, sc, image, ranger, toucher, toquer, auHasard, fete, ptr, get prise() { return prise; }, get ouvre() { return ouvre; }, refermer, get monde() { return monde; }, get retour() { return retour; }, get tp() { return tp; }, sim(t, dt = 1 / 60) { for (let i = 0; i < t / dt; i++) image(dt); } };
  if (test) window.cubes = api;
  retailler(); R.compile(S, cam);
  if (!calme) { let i = 0; for (const o of [...lettres, ...blocs, ...objets.filter(o => o.type !== 'bloc' && o.type !== 'lettre')]) { if (o.absent) continue; o.pos.y = 9 + Math.random() * 2; o.rot.multiply(Q(hasard(-.6, .6), hasard(-.4, .4), hasard(-.6, .6))); o.pp.copy(o.pos); o.pr.copy(o.rot); voler(o, o.hp, o.hr, { duree: .62, dans: .1 + i++ * .026, rebond: true, fin: () => gicle(o.hp.clone().setY(.03), 2, { t: .1 }) }); } }
  corps.dataset.st = 'choix'; requestAnimationFrame(t => { dern = t; boucle(t); });
  brancher().catch(e => console.warn('Sans physique :', e));
  setTimeout(() => { if (!vise && !prise && !ouvre && !focus) { dire('', tactile ? 'Touche un cube pour jouer… ou lance-le !' : 'Clique sur un cube pour jouer… ou lance-le !'); bT = setTimeout(() => dire(), 5200); } }, 2600);
}
