// Le monde de « Clac » : le rendu, la lumière de chaque lieu et la caméra. Un lieu est monté à sa première visite, puis gardé.
import { brancherBruit } from '../../commun/rendu/bruit.js';
import { creerRendu, enRust } from '../../commun/rendu/peintre.js';
import { auFond } from '../../commun/rendu/ciel.js';
import { THREE, PI, C, V, U, FIN, BRUIT, greffe, matiere, peint, rnd, borne, mel, doux, rond, boule, oublier } from './formes.js';
import { creerImage } from './image.js';
import { LIEUX } from './lieux.js';

export function creerMonde(root, leger) {
  const R = creerRendu({ antialias: false, powerPreference: 'high-performance' }); brancherBruit(R, true); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.NeutralToneMapping; root.prepend(R.domElement);
  const S = new THREE.Scene(), img = creerImage(R, leger), lueur = rond(), cam = new THREE.PerspectiveCamera(32, 1, .5, 900); S.fog = new THREE.Fog('#fff', 60, 300);
  const hemi = new THREE.HemisphereLight('#fff', '#fff', 1), sol = new THREE.DirectionalLight('#fff', 3), contre = new THREE.DirectionalLight('#fff', 1), face = new THREE.DirectionalLight('#fff', 1); sol.castShadow = true; sol.shadow.mapSize.setScalar(leger ? 1024 : 2048); sol.shadow.bias = -.0004; sol.shadow.normalBias = .03; sol.shadow.radius = leger ? 3 : 4.5; S.add(hemi, sol, sol.target, contre, contre.target, face, face.target);
  const lieux = {}; let L = null, W = 4, H = 4, q = 1, net = 20;

  function monter(nom) {
    const D = LIEUX[nom], g = new THREE.Group(); g.visible = false; S.add(g); allumer(D);
    const mk = (geo, m, x = 0, y = 0, z = 0, ombre = true, par = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = ombre; o.receiveShadow = true; par.add(o); return o; };
    const ciel = mk(new THREE.SphereGeometry(600, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform float uT; uniform vec3 uHaut,uBas,uSol,uAstre; ${BRUIT}${D.ciel}\nvoid main(){ gl_FragColor=vec4(ciel(normalize(d)),1.); ${FIN} }` }), 0, 0, 0, false); ciel.receiveShadow = false; auFond(ciel); enRust(ciel.material, 'rien'); ciel.frustumCulled = false;
    // les reflets viennent du ciel du lieu
    let env = null; if (!R.rust) { const es = new THREE.Scene(), s = new THREE.Mesh(new THREE.CircleGeometry(400, 32), new THREE.MeshBasicMaterial({ color: D.terreEnv })); s.rotation.x = -PI / 2; s.position.y = -3; es.add(ciel.clone(), s); const pm = new THREE.PMREMGenerator(R), a = R.toneMapping; R.toneMapping = THREE.NoToneMapping; env = pm.fromScene(es, .03, .1, 900).texture; R.toneMapping = a; pm.dispose(); }
    const l = { nom, D, g, ciel, env, coins: {}, anims: [] }, o = outils(l, g); l.anime = D.monter?.(o); return l;
  }
  const outils = (l, g) => ({ S, g, R, leger, lueur, D: l.D, mk: (geo, m, x = 0, y = 0, z = 0, ombre = true, par = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = ombre; o.receiveShadow = true; par.add(o); return o; }, loin: o => o,
    // eau calme qui reflète le ciel du lieu
    eau: (geo, y, fonce, clair, o = {}) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...U, a: { value: C(fonce) }, b: { value: C(clair) } }, vertexShader: 'varying vec3 vM; void main(){ vec4 q=modelMatrix*vec4(position,1.); vM=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }', fragmentShader: `varying vec3 vM; uniform float uT; uniform vec3 uHaut,uBas,uSol,uAstre,a,b; ${BRUIT}${l.D.ciel}
      float on(vec2 p){ return bn(p*${(o.f || 1.2).toFixed(2)}+uT*.22)*.6+.4*bn(p*${((o.f || 1.2) * 2.7).toFixed(2)}-uT*.35); }
      void main(){ vec3 v=normalize(vM-cameraPosition); vec2 p=vM.xz; float h=on(p); float d=length(vM-cameraPosition); vec3 N=normalize(vec3(h-on(p+vec2(.12,0.)),${(o.calme || .5).toFixed(2)}+d*.006,h-on(p+vec2(0.,.12)))); vec3 r=reflect(v,N); r.y=abs(r.y); float fr=.1+.9*pow(1.-max(dot(-v,N),0.),3.); vec3 c=mix(a,b,.25+.6*h); c=mix(c,ciel(normalize(r)),clamp(fr,0.,.92)); c+=uSol*pow(max(dot(r,uAstre),0.),180.)*1.6; gl_FragColor=vec4(c,1.); ${FIN} }` })); enRust(m.material, 'eau', { r0: [o.f || 1.2, o.calme || .5, 0, 0], r1: C(fonce).toArray(), r2: C(clair).toArray(), r3: [0, 0, 0, 1] }); m.position.y = y; m.receiveShadow = false; g.add(m); return m; } });
  function allumer(D) {
    const F = S.userData; F.U = U; F.air = D.air; (F.plus ||= new Float32Array(256))[0] = D.air.ciel; F.plus[1] = 1;
    U.uHaut.value.set(D.haut); U.uBas.value.set(D.bas); U.uSol.value.set(D.sol[0]); U.uAstre.value.set(...D.astre).normalize(); U.uTrans.value = D.trans ?? 1; R.toneMappingExposure = D.expo ?? 1; S.fog.color.set(D.brume[0]); S.fog.near = D.brume[1]; S.fog.far = D.brume[2];
    hemi.color.set(D.haut); hemi.groundColor.set(D.terre); hemi.intensity = D.cielF; sol.color.set(D.sol[0]); sol.intensity = D.sol[1]; contre.color.set(D.contre[0]); contre.intensity = D.contre[1]; face.color.set(D.face[0]); face.intensity = D.face[1];
  }
  const size = () => { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight, r = Math.min(devicePixelRatio, leger ? 1.75 : 2, Math.sqrt((leger ? 1.15e6 : 3.6e6) / (w * h))) * q; W = w; H = h; R.setPixelRatio(r); R.setSize(w, h, false); img.taille(Math.floor(w * r), Math.floor(h * r)); }; size(); addEventListener('resize', size);
  const v1 = V(), u1 = V();
  return {
    R, S, cams: [cam], lueur, leger, U, eau: (l, ...a) => outils(l, l.g).eau(...a),
    // ce que le relevé doit retrouver par son nom : les quatre lieux, montés, et les lumières
    noms() { const r = {}; for (const n in LIEUX) { const l = this.aller(n); r[n] = { g: l.g, ...l.g.userData.noms, ...l.coin.g.userData.noms }; } return { lieux: r, hemi, sol, solVers: sol.target, contre, contreVers: contre.target, face, faceVers: face.target }; },
    get lieu() { return L; }, get w() { return W; }, get h() { return H; },
    // va dans un lieu ; coin : une partie du lieu montée à la demande
    aller(nom, coin) {
      const l = lieux[nom] ||= monter(nom); if (L && L !== l) L.g.visible = false; L = l; l.g.visible = true; allumer(l.D); S.environment = l.env; S.environmentIntensity = l.D.envF ?? .7; const cle = coin || 'place';
      if (!l.coins[cle]) { const g = new THREE.Group(); l.g.add(g); l.coins[cle] = { g, anime: l.D.coins[cle](outils(l, g)) }; } for (const k in l.coins) l.coins[k].g.visible = k === cle; l.coin = l.coins[cle]; return l;
    },
    // place la caméra : b = { c: point visé, el: hauteur en radians, az, l, h: ce qui doit tenir dans l'image, fov, haut, bas, dx: marges et décalage pour l'interface, sec: secousse }
    cadrer(b, dt = 9) {
      const T = cam.userData, aspect = W / H, f = (b.fov || 32) * PI / 360, mh = b.haut || 0, mb = b.bas || 0, d = Math.max(b.h / 2 / Math.tan(f) / (1 - mh - mb), b.l / 2 / Math.tan(f) / aspect / (1 - Math.abs(b.dx || 0) * 2)), k = dt >= 9 ? 1 : 1 - Math.exp(-dt * (b.vif || 4)); if (!T.c) { T.c = V(); T.d = d; T.e = V(); T.o = [0, 0]; }
      v1.set(...b.c); u1.set(Math.sin(b.az || 0) * Math.cos(b.el), Math.sin(b.el), Math.cos(b.az || 0) * Math.cos(b.el)); T.c.lerp(v1, k); T.d += (d - T.d) * k; T.e.lerp(u1, k); const se = b.sec || 0; cam.position.copy(T.c).addScaledVector(T.e, T.d); cam.lookAt(T.c); cam.position.x += Math.sin(performance.now() * .05) * se; cam.position.y += Math.cos(performance.now() * .061) * se;
      T.o[0] += ((b.dx || 0) - T.o[0]) * k; T.o[1] += ((mb - mh) / 2 - T.o[1]) * k; cam.fov = b.fov || 32; cam.aspect = aspect; cam.setViewOffset(1000 * aspect, 1000, -T.o[0] * 1000 * aspect, T.o[1] * 1000, 1000 * aspect, 1000); cam.updateMatrixWorld(); return T.d;
    },
    centrer(x, y, z, r = 9) { const D = L.D, [a, b, c] = D.sol[2]; sol.target.position.set(x, y, z); sol.position.set(x + a, y + b, z + c); contre.target.position.set(x, y, z); contre.position.set(x - a * .8, y + 8, z - 16); face.target.position.set(x, y, z); face.position.set(x + 5, y + 7, z + 16); const s = sol.shadow.camera; if (s.right !== r) { Object.assign(s, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 70 }); s.updateProjectionMatrix(); } },
    rendre(T, dt, dist) { const vues = [{ cam, y: 0, h: 1 }]; U.uT.value = T; U.uH.value = H * R.getPixelRatio(); net += (dist - net) * (1 - Math.exp(-dt * 4)); if (dt > .3) net = dist; L.ciel.position.copy(cam.position); L.anime?.(T, dt); L.coin?.anime?.(T, dt); R.shadowMap.needsUpdate = !leger || (this.tic = !this.tic); img.rendre(S, vues, net, L.D.image); },
    affiner(k) { q = k; size(); }, taille: size, get finesse() { return q; },
    destroy() { removeEventListener('resize', size); S.traverse(o => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) { m.map?.dispose?.(); m.dispose?.(); } }); oublier(); for (const k in lieux) lieux[k].env?.dispose(); img.destroy(); R.dispose(); R.forceContextLoss(); R.domElement.remove(); },
  };
}
