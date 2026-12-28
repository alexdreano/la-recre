// « Cling » : le panneau, la lumière à travers la fenêtre, la caméra, les objets et les billes à l'écran.
import { brancherBruit } from '../../commun/rendu/bruit.js';
import { THREE, PI, C, V, U, TB, peint, pose, fusion, bloc, boule, maille, borne, mou, mel, rond, LAQUE, BOIS, METAL, TISSU } from './formes.js';
import { bois, passe, BRUIT as B2 } from './bois.js';
import { AMB, monterLieu } from './lieux.js';
import { modele, reserve, tasse, cloche, FOND } from './modeles.js';
import { creerBille } from './billes.js';
import { creerBete, ESPECES } from './bete.js';
import { creerImage } from './image.js';
import { LARG, HAUT, R as RB } from './physique.js';
import { PIECES } from './pieces.js';
export { THREE, AMB };

export function creerScene(racine, leger) {
  const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); brancherBruit(R, true); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.NeutralToneMapping; racine.prepend(R.domElement); const img = creerImage(R, leger);
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 1, 260), T = leger ? 1024 : 2048;
  TB.uBois.value = bois(R, { px: 1024, py: 1024, dim: [5, 5], clair: '#fff6e8', moyen: '#ecd0ac', fonce: '#b07a4a', seed: 4 }); TB.uRel.value = bois(R, { px: 1024, py: 1024, dim: [5, 5], clair: '#fff', moyen: '#fff', fonce: '#fff', seed: 4, relief: true });

  /* ── Lumières ── */
  const masque = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false }), mm = new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: 0 }, mode: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: B2 + `
    varying vec2 v; uniform float t,mode;
    float car(vec2 p,vec2 c,vec2 d,float f){ vec2 q=abs(p-c)-d; return (1.-smoothstep(-f,f,q.x))*(1.-smoothstep(-f,f,q.y)); }
    void main(){ vec2 p=v-.5; float a=-.30; p=mat2(cos(a),-sin(a),sin(a),cos(a))*p; float w=0.; for(int i=0;i<4;i++) for(int j=0;j<3;j++) w=max(w,car(p,vec2((float(i)-1.5)*.235,(float(j)-1.)*.29),vec2(.106,.132),.016));
      vec2 q=p*9.+vec2(sin(t*.5+p.y*5.)*.2,cos(t*.37+p.x*4.)*.16); float br=smoothstep(.46,.62,fbm(q*.5+3.)+.30*(p.x*1.1+p.y*1.2)), f=fbm(q*1.6+vec2(sin(t*.9)*.12,0.)), feu=1.-br*smoothstep(.36,.56,f)*.66;
      float jour=.30+.70*w*feu, r=length(v-.5), nuit=.05+.95*pow(1.-smoothstep(.10,.5,r),1.2), sous=1.-.62*smoothstep(.40,.60,fbm(q*.75+vec2(sin(t*.4)*.1,0.)))*smoothstep(.62,.3,fbm(q*.3+9.));
      gl_FragColor=vec4(vec3(mode<.5?jour:mode<1.5?nuit:sous),1.); }` });
  const sol = new THREE.SpotLight('#fff', 1, 0, .55, .3, 0); sol.map = masque.texture; sol.castShadow = true; sol.shadow.mapSize.setScalar(T); sol.shadow.radius = leger ? 3 : 4; sol.shadow.bias = -.0005; sol.shadow.normalBias = .03; sol.shadow.camera.near = 8; sol.shadow.camera.far = 60; sol.target.position.set(0, 4.6, 0); S.add(sol, sol.target);
  const hemi = new THREE.HemisphereLight(), contre = new THREE.DirectionalLight('#9fb4ff', .5), bougie = new THREE.PointLight('#ffb870', 0, 16, 1.4); contre.position.set(14, 6, 8); bougie.position.set(0, 11.6, 2.6); S.add(hemi, contre, bougie);
  const pm = new THREE.PMREMGenerator(R); let envRT = null;
  function reflets(h) { const s = new THREE.Scene(), [mur, froid, vitre] = h.pieces, B = (c, k, w, hh, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); s.add(m); }; B(mur, .6, 20, 14, 20, 0, 3, 0); B(froid, .85, .2, 6, 9, 9.7, 3, 0); B('#7a4028', .5, 20, .2, 20, 0, -3.8, 0); for (const i of [-1, 1]) for (const j of [-1, 1]) B(vitre, h.nuit ? 7 : 12, h.nuit ? 1.6 : 2.6, h.nuit ? .1 : 2.9, h.nuit ? 1.6 : .1, -4 + i * 1.6, h.nuit ? 9 : 5.2 + j * 1.8, h.nuit ? 4 + j : 9.6); const n = pm.fromScene(s, .025); envRT?.dispose(); envRT = n; S.environment = n.texture; s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }

  /* ── Le panneau ── */
  const plateau = new THREE.Group(); S.add(plateau); const fond = new THREE.Mesh(new THREE.PlaneGeometry(LARG + .4, HAUT + .4), new THREE.MeshPhysicalMaterial({ roughness: 1, clearcoat: .12, clearcoatRoughness: .5 })); fond.position.set(0, HAUT / 2, FOND); fond.receiveShadow = true; plateau.add(fond);
  fond.material.bumpScale = 1.4; fond.material.onBeforeCompile = s => { s.vertexShader = 'varying vec2 vT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vT=position.xy;'); s.fragmentShader = 'varying vec2 vT;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n vec2 tr=fract(vT+.5)-.5; float dt=length(tr), aa=fwidth(vT.x); diffuseColor.rgb*=mix(1.,.40,smoothstep(.062+aa,.062-aa,dt)); diffuseColor.rgb*=1.+.16*smoothstep(.10+aa,.075,dt)*smoothstep(.062-aa,.062+aa,dt)*sign(-tr.y);'); };
  let cadreG = null, feutre = null; const tex = {};
  function panneau(A) {
    if (cadreG) { plateau.remove(cadreG); cadreG.traverse(o => o.geometry?.dispose()); } for (const k in tex) tex[k].dispose(); const o = { px: leger ? 1024 : 2048, py: leger ? 1024 : 2048, dim: [LARG, HAUT], lames: HAUT / 6, clair: A.bois[0], moyen: A.bois[1], fonce: A.bois[2], seed: 7 }; tex.a = bois(R, o); tex.b = bois(R, { ...o, px: 1024, py: 1024, relief: true }); fond.material.map = tex.a; fond.material.bumpMap = fond.material.roughnessMap = tex.b; fond.material.needsUpdate = true;
    cadreG = new THREE.Group(); const e = .56, p = 2.0, z = FOND + p / 2 - .16, L = [], W = LARG / 2; for (const [x, y, w, h] of [[0, HAUT + e / 2, LARG + 2 * e, e], [0, -e / 2, LARG + 2 * e, e], [-W - e / 2, HAUT / 2, e, HAUT + .02], [W + e / 2, HAUT / 2, e, HAUT + .02]]) L.push(peint(bloc(w, h, p, .13, 4).translate(x, y, z), A.cadre[0]), peint(bloc(w - .26, h - .26, .05, .02).translate(x, y, z + p / 2), A.cadre[1]));
    cadreG.add(maille(fusion(L), LAQUE)); cadreG.add(maille(fusion([[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => peint(boule(.17, 20).scale(1, 1, .5).translate(a * (W + e / 2), b * (HAUT / 2 + e / 2) + HAUT / 2, z + p / 2 + .02), '#ffd48a'))), METAL)); feutre = maille(peint(bloc(LARG, .06, 1.55, .02).translate(0, .0, FOND + .82), A.cadre[2]), TISSU, false); cadreG.add(feutre); plateau.add(cadreG);
  }

  /* ── Poussières, étincelles ── */
  const NP = 420, pp = new Float32Array(NP * 3), pc = new Float32Array(NP * 4), P = Array.from({ length: NP }, () => ({ v: 0 })), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('teinte', new THREE.BufferAttribute(pc, 4)); const ps = new Float32Array(NP); pg.setAttribute('t', new THREE.BufferAttribute(ps, 1)); let ip = 0;
  const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: U.uH }, vertexShader: 'attribute vec4 teinte; attribute float t; varying vec4 c; uniform float h; void main(){ c=teinte; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=t*h*2.35/-m.z; }', fragmentShader: 'varying vec4 c; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard; float a=c.a>1.?smoothstep(1.,.75,d):pow(1.-d,1.6)*c.a; gl_FragColor=vec4(c.rgb,min(a,1.)); }' })); pts.frustumCulled = false; pts.renderOrder = 8; S.add(pts);
  const part = (x, y, z, vx, vy, vie, c, t, o = {}) => { const p = P[ip = (ip + 1) % NP]; Object.assign(p, { x, y, z, vx, vy, vz: 0, v: vie, v0: vie, c: C(c), t, g: 0, f: 1, a: .9, ...o }); };
  const gerbe = (x, y, n, cs, f = 4, o = {}) => { for (let i = 0; i < n; i++) { const a = Math.random() * 2 * PI, q = f * (.35 + Math.random() * .8); part(x, y, .3 + Math.random() * .3, Math.cos(a) * q, Math.sin(a) * q + f * .3, .5 + Math.random() * .7, cs[i % cs.length], .07 + Math.random() * .1, { g: 7, f: 1.6, ...o }); } };
  const particules = dt => { for (let i = 0; i < NP; i++) { const p = P[i]; if (p.v > 0) { p.v -= dt; p.vy -= p.g * dt; const q = Math.exp(-p.f * dt); p.vx *= q; p.vy *= q; p.x += p.vx * dt; p.y += p.vy * dt; const k = borne(p.v / p.v0); pp.set([p.x, p.y, p.z], i * 3); pc.set([p.c.r, p.c.g, p.c.b, (p.plein ? 1.01 : p.a) * (p.plein ? 1 : Math.sin(PI * Math.min(1, k * 1.3 + .02) * .5))], i * 4); ps[i] = p.t * (p.plein ? Math.min(1, k * 3) : 1); } else ps[i] = 0; } for (const k of ['position', 'teinte', 't']) pg.attributes[k].needsUpdate = true; };

  /* ── Trace du passage ── */
  const NT = 1500, tg = new THREE.CircleGeometry(.062, 12), trace = new THREE.InstancedMesh(tg, new THREE.MeshBasicMaterial({ transparent: true, opacity: .85, depthWrite: false }), NT); trace.count = 0; trace.frustumCulled = false; trace.renderOrder = 6; trace.setColorAt(0, C('#fff')); S.add(trace); const Ot = new THREE.Object3D(); let traces = [];
  const croix = new THREE.Group(); { const g = bloc(.52, .13, .1, .05), a = maille(fusion([peint(g.clone().rotateZ(PI / 4), '#ff5d5d'), peint(g.clone().rotateZ(-PI / 4), '#ff5d5d')]), LAQUE); croix.add(a); croix.visible = false; S.add(croix); }
  function poserTrace(L, fin, faible = 1) { let n = 0; for (const l of L) for (let i = 0; i < l.pts.length && n < NT; i++) { const [x, y, z] = l.pts[i]; Ot.position.set(x, y, z + .34); Ot.scale.setScalar(i % 4 ? .8 : 1.35); Ot.updateMatrix(); trace.setMatrixAt(n, Ot.matrix); trace.setColorAt(n, C(l.c)); n++; } trace.count = n; trace.instanceMatrix.needsUpdate = true; if (trace.instanceColor) trace.instanceColor.needsUpdate = true; trace.material.opacity = .8 * faible; croix.visible = !!fin; if (fin) croix.position.set(fin.x, fin.y, .5); }

  /* ── Objets ── */
  const monde = new THREE.Group(); S.add(monde); let teinte = 0, A = AMB.chambre, lieu = '', lieuG = null, N = null, dep = null, but = null, clo = null, bete = null, fixes = [], L = [], essai = null; const billes = new Map(), vider = g => g.traverse(o => { o.geometry?.dispose(); });
  const placerModele = (m, p, a) => { m.g.position.set(p.x, p.y, 0); m.g.rotation.z = a; m.g.scale.x = p.m || 1; };
  const angle = p => PIECES[p.k].droit || p.k === 'moulin' ? 0 : (p.a || 0) * PI / 180;
  const creer = (p, i) => { const m = modele(p.k, { ...p, graine: i, teinte: A.teinte }); m.tout = new THREE.Group(); m.tout.add(m.g, ...m.parts); placerModele(m, p, angle(p)); monde.add(m.tout); m.p = p; return m; };
  const oter = m => { monde.remove(m.tout); vider(m.tout); };
  function ouvrir(niveau, espece) {
    N = niveau; if (N.lieu !== lieu) { if (lieuG) { S.remove(lieuG); vider(lieuG); } lieu = N.lieu; A = AMB[lieu]; U.uSol.value.set(A.soleil); U.uHaut.value.set(A.haut); U.uLampe.value = A.nuit ? 1 : lieu === 'cuisine' ? .85 : .2; U.uNuit.value = A.nuit || 0; U.uBrume.value.set('#cfe4f6'); lieuG = monterLieu(lieu, leger); S.add(lieuG); panneau(A); reflets(A); S.background = C(A.mur); sol.color.set(A.soleil); sol.intensity = A.force; sol.position.set(...A.dou); sol.angle = A.nuit ? .82 : .66; S.environmentIntensity = A.env; hemi.color.set(A.haut); hemi.groundColor.set(A.terre); hemi.intensity = A.hemi; contre.intensity = A.nuit ? .8 : .45; bougie.intensity = A.nuit ? 26 : 0; mm.uniforms.mode.value = A.mode; R.toneMappingExposure = A.expo; }
    for (const m of fixes) oter(m); for (const g of [dep, but, clo?.g, bete?.g]) if (g) { monde.remove(g); vider(g); } fixes = (N.fixes || []).map(creer);
    dep = reserve(); dep.reste = []; { for (let i = 0; i < 9; i++) { const b = creerBille(N.bille || 'verre', i + 1 + teinte), a = i * 2.4; b.scale.setScalar(.62); b.position.set(Math.cos(a) * .24, .83 + (i / 5 | 0) * .24, Math.sin(a) * .2); b.castShadow = false; dep.add(b); } } monde.add(dep); but = tasse(N.large || .7, ...A.tasse); monde.add(but); clo = null; if (N.cloche) { clo = cloche(); monde.add(clo.g); }
    const noms = Object.keys(ESPECES); bete = creerBete(espece || noms[Math.random() * noms.length | 0], leger); monde.add(bete.g); situer(); ombres();
  }
  function situer() { dep.position.set(N.depart[0], N.depart[1] - .02, 0); but.position.set(N.but[0], N.but[1], 0); if (clo) clo.g.position.set(N.cloche[0], N.cloche[1], 0); const l = N.large || .7, d = N.but[0] > 3.2 ? -1 : 1; bete.g.position.set(N.but[0] + d * .1, N.but[1] + .1, -.82); bete.x0 = bete.g.position.x; }
  let sale = 3; const ombres = () => { sale = 3; };
  // ajuste la liste des modèles à la liste des poses (les poses gardent leur identité)
  function objets(poses) { for (const m of [...L]) if (!poses.includes(m.p)) { L.splice(L.indexOf(m), 1); oter(m); } poses.forEach((p, i) => { let m = L.find(m => m.p === p); if (!m) { m = creer(p, i); L.push(m); m.neuf = 1; } placerModele(m, p, angle(p)); }); ombres(); }
  const oublier = p => { const i = L.findIndex(m => m.p === p); if (i >= 0) oter(L.splice(i, 1)[0]); };
  // relie l'essai (physique) aux modèles : parties mobiles, billes
  function suivre(e, poses) { essai = e; const lier = (m, q) => { m.corps = e.M.mobiles.filter(b => b.piece === q); m.fixe = e.M.fixes.find(b => b.piece === q); m.s = {}; }; fixes.forEach((m, i) => lier(m, e.fixes[i])); poses.forEach((p, i) => { const m = L.find(m => m.p === p); if (m) lier(m, e.poses[i]); }); for (const [b, q] of billes) { monde.remove(q); billes.delete(b); } synchro(); ombres(); }
  function synchro() { for (const m of [...fixes, ...L]) if (m.corps) m.corps.forEach((b, i) => { const q = m.parts[i]; if (q) { q.position.set(b.x, b.y, 0); q.rotation.z = b.a; q.scale.x = b.miroir; } });
    if (essai) for (const b of essai.M.billes) { let q = billes.get(b); if (!q) { q = creerBille(b.genre, b.attente ? 3 : (b.rang || 0) + teinte); billes.set(b, q); monde.add(q); } q.position.set(b.x, b.y, b.z); q.rotation.z = b.a; }
    if (essai && billes.size > essai.M.billes.length) for (const [b, q] of billes) if (!essai.M.billes.includes(b)) { monde.remove(q); billes.delete(b); } }

  /* ── Caméra : le panneau tient dans la place libre ; elle s'approche de la bille ── */
  let W = 1, H = 1, dpr = 1, base = 40; const rect = { x: 0, y: 0, w: 1, h: 1 }, vue = { x: 0, y: HAUT / 2, z: 1, cx: 0, cy: HAUT / 2, cz: 1 }, INC = .2, par = { x: 0, y: 0 };
  function taille(r) { W = racine.clientWidth || innerWidth; H = racine.clientHeight || innerHeight; Object.assign(rect, r); dpr = Math.min(devicePixelRatio || 1, leger ? 1.8 : 2, Math.sqrt((leger ? 1.5e6 : 3.3e6) / (W * H))) * qual; R.setPixelRatio(dpr); R.setSize(W, H, false); img.taille(Math.floor(W * dpr), Math.floor(H * dpr)); U.uH.value = H * dpr; cam.aspect = W / H; viser(rect); ombres(); }
  function viser(r) { Object.assign(rect, r); const t = 2 * Math.tan(cam.fov * PI / 360); base = Math.max((LARG + (W < H ? 1 : 1.5)) / (rect.w / H * t), (HAUT * Math.cos(INC) + 1.7) / (rect.h / H * t)); cadrer(); }
  let qual = 1; const px = V(); function cadrer() { const d = base / vue.z; const cx = rect.x + rect.w / 2 - W / 2, cy = rect.y + rect.h / 2 - H / 2; cam.setViewOffset(W, H, -cx, -cy, W, H); cam.position.set(vue.x + par.x * 1.1, vue.y + Math.sin(INC) * d + par.y * .5, Math.cos(INC) * d); cam.lookAt(vue.x, vue.y, 0); cam.updateMatrixWorld(); cam.near = Math.max(1, d - 24); cam.far = d + 190; cam.updateProjectionMatrix(); }
  const ray = new THREE.Raycaster(), plan = new THREE.Plane(V(0, 0, 1), 0);
  const versMonde = (x, y) => { ray.setFromCamera({ x: x / W * 2 - 1, y: 1 - y / H * 2 }, cam); return ray.ray.intersectPlane(plan, V()) || V(); }, versEcran = (x, y, z = 0) => { px.set(x, y, z).project(cam); return [(px.x + 1) / 2 * W, (1 - px.y) / 2 * H]; };

  /* ── Loupe ── */
  const lp = new THREE.WebGLRenderTarget(300, 300, { type: THREE.HalfFloatType, samples: 2 }), lc = new THREE.PerspectiveCamera(10, 1, 1, 200), lq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, uniforms: { t: { value: lp.texture }, r: { value: new THREE.Vector4() } }, vertexShader: 'varying vec2 v; uniform vec4 r; void main(){ v=uv; gl_Position=vec4(r.xy+position.xy*r.zw,0.,1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D t; void main(){ float d=length(v-.5)*2.; if(d>1.)discard; gl_FragColor=vec4(texture2D(t,v).rgb,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.),smoothstep(.93,.95,d)); gl_FragColor.a=smoothstep(1.,.98,d); }' })), ls = new THREE.Scene(); lq.frustumCulled = false; ls.add(lq); let loupe = null, objectif = null;

  let temps = 0, tachee = -1; // la tache de lumière ne change qu'avec le lieu
  function rendre(dt, bouge) {
    temps += dt; U.uT.value = temps; if (tachee !== mm.uniforms.mode.value) { tachee = mm.uniforms.mode.value; passe(R, mm, masque); } const k = mou(dt, 4.2); vue.x += (vue.cx - vue.x) * k; vue.y += (vue.cy - vue.y) * k; vue.z += (vue.cz - vue.z) * k; cadrer(); if (bouge) sale = Math.max(sale, 1);
    if (Math.random() < dt * 7 && lieu !== 'jardin') part(-9 + Math.random() * 18, Math.random() * 12, 1.5 + Math.random() * 3, .1 + Math.random() * .2, .05 - Math.random() * .16, 5, A.soleil, .035 + Math.random() * .04, { f: 0, a: .55 }); if (lieu === 'jardin' && Math.random() < dt * 1.6) part(-13 + Math.random() * 16, 12.5, 1.6 + Math.random() * 2, .5 + Math.random() * .7, -.7, 9, ['#ffc4d8', '#fff0f4', '#ff9ec0'][Math.random() * 3 | 0], .1 + Math.random() * .05, { f: 0, plein: 1 }); particules(dt);
    if (sale > 0) { R.shadowMap.needsUpdate = true; sale--; } img.rendre(S, cam, base / vue.z, { sat: A.sat, ombre: A.ombre, eclat: .42, net: 9, flou: 3.6, ...objectif });
    if (loupe) { const d = 40, t = loupe.t; lc.position.set(loupe.x, loupe.y + Math.sin(INC) * d, Math.cos(INC) * d); lc.lookAt(loupe.x, loupe.y, 0); lc.fov = 2 * Math.atan(t / 2 / d) * 180 / PI; lc.updateProjectionMatrix(); R.setRenderTarget(lp); R.render(S, lc); R.setRenderTarget(null); const e = loupe.e; lq.material.uniforms.r.value.set((loupe.X / W) * 2 - 1, 1 - loupe.Y / H * 2, 2 * e / W, 2 * e / H); const a = R.autoClear; R.autoClear = false; R.render(ls, cam); R.autoClear = a; }
  }
  // petites images des objets pour le plateau : chaque modèle, seul, dans la lumière du lieu
  const vignettes = {}; function vignette(k) {
    if (vignettes[k]) return vignettes[k]; const m = modele(k, { graine: 0 }), s = new THREE.Scene(), g = new THREE.Group(), l = new THREE.DirectionalLight('#fff0d8', 2.6), n = 200, rt = new THREE.WebGLRenderTarget(n, n, { samples: 4 }); g.add(m.g, ...m.parts); const P = PIECES[k]; if (k === 'bascule') m.parts[0].rotation.z = .26; if (k === 'aiguillage') { m.parts[0].position.y = -.3; m.parts[0].rotation.z = .5; } if (k === 'cuillere') { m.parts[0].position.set(.55, -.06, 0); m.parts[0].rotation.z = .14; } if (k === 'dominos') m.parts.forEach((q, i) => { q.position.x = -1.24 + i * .62; }); if (['rail', 'regle', 'tube', 'tapis', 'livre'].includes(k)) g.rotation.z = .42;
    g.traverse(o => { if (o.isMesh && o.material === BOIS && o.geometry.attributes.position.count) o.userData.b = 1; }); l.position.set(-3, 6, 7); s.add(g, l, new THREE.HemisphereLight('#fff', '#f0c8b0', 1.5)); s.environment = S.environment; s.environmentIntensity = .7; g.updateMatrixWorld(true); const b = new THREE.Box3(); g.traverse(o => { if (o.isMesh && o.visible) { o.geometry.computeBoundingBox(); const q = o.geometry.boundingBox.clone(); q.min.z = Math.max(q.min.z, -.5); b.union(q.applyMatrix4(o.matrixWorld)); } }); const c = b.getCenter(V()), t = b.getSize(V()), e = Math.max(t.x, t.y * 1.02) * 1.08, cc = new THREE.OrthographicCamera(-e / 2, e / 2, e / 2, -e / 2, .1, 60); cc.position.set(c.x - .6, c.y + 7, 20); cc.lookAt(c.x, c.y, 0); l.target.position.copy(c); s.add(l.target);
    const ca = R.getClearAlpha(), tm = R.toneMapping, sh = R.shadowMap.enabled; R.setClearColor(0, 0); R.setRenderTarget(rt); R.clear(); R.render(s, cc); const d = new Uint8Array(n * n * 4); R.readRenderTargetPixels(rt, 0, 0, n, n, d); R.setRenderTarget(null); const cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d'), im = x.createImageData(n, n), f = v => { v /= 255; return 255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055); }; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = ((n - 1 - j) * n + i) * 4, q = (j * n + i) * 4; for (let k = 0; k < 3; k++) im.data[q + k] = f(d[o + k]); im.data[q + 3] = d[o + 3]; } x.putImageData(im, 0, 0); rt.dispose(); vider(g); return vignettes[k] = cv.toDataURL();
  }
  return {
    R, S, cam, get A() { return A; }, get L() { return L; }, get fixes() { return fixes; }, get bete() { return bete; }, get clo() { return clo; }, billes, vue, par, rect, ouvrir, situer, objets, oublier, suivre, synchro, taille, viser, rendre, get dep() { return dep; }, get but() { return but; }, set teinte(v) { teinte = v; }, get teinte() { return teinte; }, versMonde, versEcran, vignette, ombres, gerbe, part, poserTrace, placerModele, angle, modeleDe: p => L.find(m => m.p === p), sol, monde, get base() { return base; },
    set objectif(v) { objectif = v; }, set loupe(v) { loupe = v; }, affiner(k) { qual = k; taille(rect); }, get lieu() { return lieu; },
    destroy() { img.destroy(); R.dispose(); R.domElement.remove(); },
  };
}
