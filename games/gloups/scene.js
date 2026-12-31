// Rendu, lumière, ambiances et caméra de « Gloups ». Le jardin lui-même est dans jardin.js.
import { auFond } from '../../commun/rendu/ciel.js';
import { THREE, PI, C, U, rnd, clamp, boule, mat, toile } from './formes.js';
import { creerJardin } from './jardin.js';
import '../../commun/rendu/lumieres.js';
export { THREE };

// une ambiance par métamorphose : ciel haut, horizon, soleil, lumière du ciel, lumière du sol, force du soleil, du ciel, des reflets, nuit
const AMB = [
  ['#2f8fe8', '#d6f0ff', '#fff0d2', '#d3ebff', '#9fce7c', 3.1, 1.25, .55, 0],
  ['#5a6fdc', '#ffc2a0', '#ffb070', '#ffd9cf', '#c99a7c', 3.3, 1.05, .5, .15],
  ['#10164f', '#4c50b4', '#a9baff', '#7f8cff', '#3a4790', 1.55, 1.25, .32, 1],
  ['#6a8ff0', '#ffd6ea', '#ffd9e6', '#f0dcff', '#a8c48c', 2.9, 1.25, .5, .1],
].map(a => a.map(v => typeof v === 'string' ? C(v) : v));

export async function creerScene(root, leger, W, H) {
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping; root.prepend(R.domElement);
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, .1, 420); S.fog = new THREE.Fog(0xffffff, 45, 190); const A = AMB[0].map(v => v.clone?.() ?? v); let but = 0;
  const uCiel = { haut: { value: A[0] }, bas: { value: A[1] }, nuit: U.nuit }, ciel = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uCiel, vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform vec3 haut, bas; uniform float nuit; varying vec3 v; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
    void main(){ float y = clamp(v.y, 0., 1.); vec3 c = mix(bas, haut, pow(smoothstep(0., .62, y), .75)); vec2 q = vec2(atan(v.x, v.z) * 46., v.y * 60.), i = floor(q); float r = h(i); c += nuit * step(.93, r) * smoothstep(.16, .02, length(fract(q) - .5)) * smoothstep(.04, .3, y); gl_FragColor = vec4(c, 1.); #include <colorspace_fragment>
    }`.replace(' #include', '\n#include') })); S.add(auFond(ciel));
  // reflets doux sur les fruits et les yeux
  { const s = new THREE.Scene(), d = new THREE.Mesh(boule(10, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 v; void main(){ vec3 c = mix(vec3(.28,.48,.2), vec3(.62,.82,1.05), smoothstep(-.12, .2, v.y)); c += vec3(7.,6.4,5.4) * smoothstep(.95, .985, dot(v, normalize(vec3(-.5,.75,.45)))); c += vec3(.8) * smoothstep(.55, .9, v.y); gl_FragColor = vec4(c, 1.); }' })); s.add(d); const p = new THREE.PMREMGenerator(R); S.environment = p.fromScene(s, .02).texture; p.dispose(); d.geometry.dispose(); d.material.dispose(); }
  const soleil = new THREE.DirectionalLight('#fff', 3), dome = new THREE.HemisphereLight('#fff', '#fff', 1); soleil.castShadow = true; soleil.shadow.mapSize.setScalar(leger ? 1536 : 2048); soleil.shadow.bias = -.0004; soleil.shadow.normalBias = .035; soleil.shadow.radius = 4; S.add(soleil, soleil.target, dome);
  let jardin; function jardiner(w, h) { W = w; H = h; if (jardin) { S.remove(jardin.g); jardin.jeter(); } jardin = creerJardin(W, H, leger); S.add(jardin.g); const c = soleil.shadow.camera, r = Math.hypot(W, H) / 2 + 3; Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: 5, far: 70 }); c.updateProjectionMatrix(); soleil.position.set(-13, 25, 11); }
  jardiner(W, H);

  /* ── Petites vies : pétales au vent, lucioles la nuit ── */
  const NP = leger ? 26 : 46, petales = new THREE.InstancedMesh(new THREE.CircleGeometry(.09, 7).scale(1, .65, 1), new THREE.MeshStandardMaterial({ color: '#ffc4dc', side: 2, roughness: .8 }), NP), PP = Array.from({ length: NP }, () => ({ x: rnd(-14, 14), y: rnd(.3, 6), z: rnd(-14, 12), a: rnd(0, 6), v: rnd(.6, 1.3) })); petales.frustumCulled = false; S.add(petales);
  const NL = 40, geoL = new THREE.BufferGeometry(), LU = Array.from({ length: NL }, () => ({ x: rnd(-15, 15), y: rnd(.8, 3), z: rnd(-14, 12), a: rnd(0, 6) })); geoL.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NL * 3), 3)); const lucioles = new THREE.Points(geoL, new THREE.PointsMaterial({ size: .5, map: toile(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.25, '#fff2a0'); g.addColorStop(1, '#ffd84000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); lucioles.frustumCulled = false; S.add(lucioles);

  /* ── Éclats : jus, confettis, terre ── */
  const NE = 260, eclats = new THREE.InstancedMesh(boule(1, 8, 6), mat({ roughness: .4 }), NE), E = Array.from({ length: NE }, () => ({ v: 0 })), O = new THREE.Object3D(); let ie = 0; eclats.castShadow = true; eclats.frustumCulled = false; eclats.setColorAt(0, C('#fff')); S.add(eclats);
  function gicler(x, y, z, n, coul, { f = 1, r = .07, haut = 1, plat = 1, vie = .8 } = {}) { for (let i = 0; i < n; i++) { const e = E[ie = (ie + 1) % NE], a = rnd(0, 2 * PI), v = rnd(.8, 2.6) * f; Object.assign(e, { x, y, z, vx: Math.sin(a) * v, vy: rnd(2, 4.6) * haut, vz: Math.cos(a) * v, r: r * rnd(.6, 1.3), v: vie * rnd(.7, 1.2), m: vie, plat, a: rnd(0, 6) }); eclats.setColorAt(ie, C(Array.isArray(coul) ? coul[i % coul.length] : coul)); } eclats.instanceColor.needsUpdate = true; }

  function taille() { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cache = null; } let cache = null; addEventListener('resize', taille); taille(); const dpr0 = R.getPixelRatio();
  // Vue du jeu : on cherche la plus petite distance qui montre tout le potager et son muret entre les marges (en pixels).
  const V = new THREE.Vector3(), sonde = new THREE.PerspectiveCamera();
  function vueJeu() {
    if (cache) return cache; const debout = cam.aspect < 1, w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight, p = debout ? 1.08 : 1.0, f = 34, m = debout ? { h: 118, b: 70, c: 4 } : { h: leger ? 30 : 48, b: leger ? 4 : 14, c: 14 }; let D = 26, tz = 0;
    sonde.fov = f; sonde.aspect = cam.aspect; sonde.near = .1; sonde.far = 400; sonde.updateProjectionMatrix(); const haut = 1 - 2 * m.h / h, bas = -1 + 2 * m.b / h, cote = 1 - 2 * m.c / w;
    for (let i = 0; i < 40; i++) { sonde.position.set(0, D * Math.sin(p), tz + D * Math.cos(p)); sonde.lookAt(0, 0, tz); sonde.updateMatrixWorld(); let x1 = 0, y0 = 9, y1 = -9; for (const s of [-1, 1]) for (const [z, y] of [[-H / 2 - .8, .6], [H / 2 + .8, .55], [H / 2 + .8, 0]]) { V.set(s * (W / 2 + .8), y, z).project(sonde); x1 = Math.max(x1, Math.abs(V.x)); y0 = Math.min(y0, V.y); y1 = Math.max(y1, V.y); }
      const k = Math.max(x1 / cote, (y1 - y0) / (haut - bas)); D *= 1 + (k - 1) * .7; tz -= ((y0 + y1) / 2 - (haut + bas) / 2) * D * .3; }
    return cache = { x: 0, y: D * Math.sin(p), z: tz + D * Math.cos(p), a: 0, b: 0, c: tz, f };
  }
  let q = null, sec = 0; const secoue = v => { sec = Math.max(sec, v); };
  function camera(but, dt, v = 4) { if (!q) q = { ...but }; const k = 1 - Math.exp(-dt * v); for (const n in but) q[n] += (but[n] - q[n]) * k; sec *= Math.exp(-dt * 7); cam.position.set(q.x + Math.sin(U.t.value * 61) * sec, q.y + Math.sin(U.t.value * 53) * sec, q.z); cam.lookAt(q.a, q.b, q.c); if (Math.abs(cam.fov - q.f) > .004) { cam.fov = q.f; cam.updateProjectionMatrix(); } }
  function ambiance(n, net) { but = n % AMB.length; if (net) AMB[but].forEach((v, i) => A[i].copy ? A[i].copy(v) : A[i] = v); }
  function tick(dt) {
    U.t.value += dt; const T = U.t.value, k = 1 - Math.exp(-dt * .9); AMB[but].forEach((v, i) => A[i].lerp ? A[i].lerp(v, k) : A[i] += (v - A[i]) * k); soleil.color.copy(A[2]); dome.color.copy(A[3]); dome.groundColor.copy(A[4]); soleil.intensity = A[5]; dome.intensity = A[6]; S.environmentIntensity = A[7]; U.nuit.value = A[8]; S.fog.color.copy(A[1]); jardin.lampes.emissiveIntensity = .1 + A[8] * 2; for (const l of jardin.lueurs) l.intensity = A[8] * 34;
    PP.forEach((p, i) => { p.x += dt * p.v * .9; p.y -= dt * .28 * p.v; p.a += dt * 2 * p.v; if (p.y < 0 || p.x > 16) { p.x = rnd(-17, 12); p.y = rnd(3, 7); } O.position.set(p.x, p.y, p.z + Math.sin(p.a) * .4); O.rotation.set(p.a, p.a * .7, 0); O.scale.setScalar(clamp((O.position.distanceTo(cam.position) - 5) / 3, 0, 1)); O.updateMatrix(); petales.setMatrixAt(i, O.matrix); }); petales.instanceMatrix.needsUpdate = true;
    lucioles.material.opacity = A[8] > .3 ? A[8] : 0; lucioles.visible = A[8] > .3; if (lucioles.visible) { LU.forEach((l, i) => geoL.attributes.position.setXYZ(i, l.x + Math.sin(T * .5 + l.a) * 1.2, l.y + Math.sin(T * .9 + l.a * 3) * .5, l.z + Math.cos(T * .4 + l.a * 2) * 1.2)); geoL.attributes.position.needsUpdate = true; }
    E.forEach((e, i) => { if (e.v > 0) { e.v -= dt; e.vy -= dt * 11 * (e.plat < 1 ? .45 : 1); e.x += e.vx * dt; e.y = Math.max(e.r * .5, e.y + e.vy * dt); e.z += e.vz * dt; e.a += dt * 8; if (e.y <= e.r * .5) { e.vx *= .8; e.vz *= .8; } } const s = e.v > 0 ? e.r * Math.min(1, e.v * 4) : 0; O.position.set(e.x || 0, e.y || -5, e.z || 0); O.rotation.set(e.a || 0, e.a || 0, 0); O.scale.set(s, s * (e.plat || 1), s); O.updateMatrix(); eclats.setMatrixAt(i, O.matrix); }); eclats.instanceMatrix.needsUpdate = true;
  }
  const releve = async () => { jardin.g.removeFromParent(); const J = [[17, 11], [11, 17]].map(([w, h]) => creerJardin(w, h, leger)); for (const j of J) S.add(j.g); return { scenes: { lieu: S }, cameras: { cam }, noms: { jardins: J.map(j => j.g), soleil, dome, petales, lucioles, eclats, ciel, lueurs: J.map(j => j.lueurs), mats: { lampes: J.map(j => j.lampes), lucioles: lucioles.material }, U: { t: U.t, nuit: U.nuit, haut: uCiel.haut, bas: uCiel.bas } } }; };
  return { releve, affiner(k) { R.setPixelRatio(dpr0 * k); taille(); }, R, S, cam, A, soleil, vueJeu, camera, ambiance, tick, gicler, secoue, jardiner, get jardin() { return jardin; }, coupe() { q = null; }, destroy() { removeEventListener('resize', taille); R.dispose(); R.domElement.remove(); } };
}
