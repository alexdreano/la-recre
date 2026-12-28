// Le rendu et le temps qu'il fait : l'humeur des Ronchons, c'est la météo. uGai vaut 0 sous l'orage, 1 quand tout le monde a retrouvé le sourire.
import { brancherBruit } from '../../commun/rendu/bruit.js';
import { auFond } from '../../commun/rendu/ciel.js';
import { THREE, PI, C, V, U, FIN, BRUIT, rond, mel, oublier } from './formes.js';
import { creerImage } from './image.js';
U.uGai = { value: 0 };
// [quand ça râle, quand ça va mieux] ; chaque pays peut changer ces nombres et donne ses couleurs (TEMPS) et son ciel (CIEL)
const FORCE = { sol: [1.1, 3.4], ciel: [.95, .7], contre: [1.5, 1.1], face: [.55, .5], env: [.34, .5], eclat: [.75, .62], sat: [.92, 1.17], expo: [.9, 1.0], pres: [44, 62], loin: [190, 330] };
const ciel = q => `uniform float uGai; vec3 ciel(vec3 v){ float y=max(v.y,0.),a=max(dot(v,uAstre),0.); ${q} return c; }`;

export function creerMonde(root, leger, premier) {
  const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); brancherBruit(R, true); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.NeutralToneMapping; root.prepend(R.domElement);
  const S = new THREE.Scene(), img = creerImage(R, leger), lueur = rond(), cam = new THREE.PerspectiveCamera(32, 1, .4, 900); S.fog = new THREE.Fog('#fff', 60, 300);
  const hemi = new THREE.HemisphereLight(), sol = new THREE.DirectionalLight(), contre = new THREE.DirectionalLight(), face = new THREE.DirectionalLight(); sol.castShadow = true; sol.shadow.mapSize.setScalar(leger ? 1024 : 2048); sol.shadow.bias = -.0004; sol.shadow.normalBias = .03; sol.shadow.radius = leger ? 3 : 4.5; Object.assign(sol.shadow.camera, { left: -13, right: 13, top: 12, bottom: -12, near: 1, far: 70 }); S.add(hemi, sol, sol.target, contre, contre.target, face, face.target);
  U.uAstre.value.set(.55, .34, -1).normalize(); U.uTrans.value = 1;
  let lieu, P, g, voute, pays = null;
  // ouvre un pays : son ciel, sa lumière, son décor ; l'ancien est démonté
  function ouvrir(p) {
    if (pays === p) return; if (g) { S.remove(g); g.traverse(o => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) { if (m.map !== lueur) m.map?.dispose?.(); m.dispose?.(); } }); oublier(); S.environment?.dispose(); } pays = P = p; F = { ...FORCE, ...p.FORCE }; const CIEL = ciel(p.CIEL); U.uAstre.value.set(...(p.ASTRE || [.55, .34, -1])).normalize();
    g = new THREE.Group(); S.add(g); const mk = (geo, m, x = 0, y = 0, z = 0, ombre = true, par = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = ombre; o.receiveShadow = true; par.add(o); return o; };
    voute = mk(new THREE.SphereGeometry(600, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform float uT; uniform vec3 uHaut,uBas,uSol,uAstre; ${BRUIT}${CIEL}\nvoid main(){ gl_FragColor=vec4(ciel(normalize(d)),1.); ${FIN} }` }), 0, 0, 0, false); voute.receiveShadow = false; auFond(voute); voute.frustumCulled = false;
    { const v0 = U.uGai.value; U.uGai.value = 1; const es = new THREE.Scene(), s = new THREE.Mesh(new THREE.CircleGeometry(400, 32), new THREE.MeshBasicMaterial({ color: p.REFLET || '#8fb05a' })); s.rotation.x = -PI / 2; s.position.y = -3; es.add(voute.clone(), s); const pm = new THREE.PMREMGenerator(R), a = R.toneMapping; R.toneMapping = THREE.NoToneMapping; S.environment = pm.fromScene(es, .03, .1, 900).texture; R.toneMapping = a; pm.dispose(); U.uGai.value = v0; }
    // eau vive qui reflète le ciel du moment
    const eau = (geo, y, fonce, clair, o) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...U, a: { value: C(fonce) }, b: { value: C(clair) } }, vertexShader: 'varying vec3 vM; void main(){ vec4 q=modelMatrix*vec4(position,1.); vM=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }', fragmentShader: `varying vec3 vM; uniform float uT; uniform vec3 uHaut,uBas,uSol,uAstre,a,b; ${BRUIT}${CIEL}
    float on(vec2 p){ return bn(p*${o.f.toFixed(2)}+vec2(0.,-uT*.9))*.6+.4*bn(p*${(o.f * 2.7).toFixed(2)}+vec2(uT*.2,-uT*1.3)); }
    void main(){ vec3 v=normalize(vM-cameraPosition); vec2 p=vM.xz; float h=on(p); vec3 N=normalize(vec3(h-on(p+vec2(.12,0.)),${o.calme.toFixed(2)},h-on(p+vec2(0.,.12)))); vec3 r=reflect(v,N); r.y=abs(r.y); float fr=.1+.9*pow(1.-max(dot(-v,N),0.),3.); vec3 c=mix(a,b,.25+.6*h)*mix(.6,1.,uGai); c=mix(c,ciel(normalize(r)),clamp(fr,0.,.85)); ${o.plus || ''} c+=vec3(1.)*smoothstep(.70,.80,h)*${(o.ecume ?? .35).toFixed(2)}; gl_FragColor=vec4(c,1.); ${FIN} }` })); m.position.y = y; g.add(m); return m; };
    lieu = p.monter({ g, mk, eau, leger, lueur }); meteo(gai);
  }
  let W = 4, H = 4, q = 1, net = 20, gai = 0, tic = false, F = FORCE; const c1 = C(0), c2 = C(0), couleur = (o, k, t) => o.copy(c1.set(P.TEMPS[k][0])).lerp(c2.set(P.TEMPS[k][1]), t), f = (k, t) => mel(F[k][0], F[k][1], t), omb = C(0);
  function meteo(t) { gai = t; U.uGai.value = t; couleur(S.fog.color, 'brume', t); S.fog.near = f('pres', t); S.fog.far = f('loin', t); couleur(U.uHaut.value, 'haut', t); couleur(U.uBas.value, 'bas', t); couleur(U.uSol.value, 'sol', t).multiplyScalar(mel(.45, 1, t)); hemi.color.copy(U.uHaut.value); couleur(hemi.groundColor, 'terre', t); hemi.intensity = f('ciel', t); couleur(sol.color, 'sol', t); sol.intensity = f('sol', t); couleur(contre.color, 'contre', t); contre.intensity = f('contre', t); couleur(face.color, 'face', t); face.intensity = f('face', t); couleur(omb, 'ombre', t); S.environmentIntensity = f('env', t); R.toneMappingExposure = f('expo', t); }
  ouvrir(premier);
  const NUIT = { fond: C('#1a1c52'), haut: C('#4a50c8'), sol: C('#8f9cff') }; let nuit = 0; const nocturne = k => { nuit = k; if (k < .004) return; S.fog.color.lerp(NUIT.fond, k * .85); U.uHaut.value.lerp(NUIT.haut, k * .7); sol.color.lerp(NUIT.sol, k * .8); sol.intensity *= 1 - .72 * k; hemi.intensity *= 1 - .35 * k; face.intensity *= 1 - .5 * k; R.toneMappingExposure *= 1 - .42 * k; };
  const taille = () => { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight, r = Math.min(devicePixelRatio, leger ? 1.75 : 2, Math.sqrt((leger ? 1.15e6 : 2.3e6) / (w * h))) * q; W = w; H = h; R.setPixelRatio(r); R.setSize(w, h, false); img.taille(Math.floor(w * r), Math.floor(h * r)); }; taille(); addEventListener('resize', taille);
  const v1 = V(), u1 = V(), T = { c: V(), e: V(), d: 10, neuf: true };
  return {
    R, S, cam, lueur, ouvrir, meteo, nocturne, taille, get lieu() { return lieu; }, get pays() { return pays; }, get gai() { return gai; }, get w() { return W; }, get h() { return H; },
    // b = { c: point visé, el, az, l, h: ce qui doit tenir dans l'image, fov, haut, bas: marges pour l'interface, dx: décalage, vif }
    cadrer(b, dt = 9) {
      const aspect = W / H, fv = (b.fov || 32) * PI / 360, mh = b.haut || 0, mb = b.bas || 0, d = Math.max(b.h / 2 / Math.tan(fv) / (1 - mh - mb), b.l / 2 / Math.tan(fv) / aspect / (1 - Math.abs(b.dx || 0) * 1.6)), k = dt >= 9 || T.neuf ? 1 : 1 - Math.exp(-dt * (b.vif || 4)); T.neuf = false;
      v1.set(...b.c); u1.set(Math.sin(b.az || 0) * Math.cos(b.el), Math.sin(b.el), Math.cos(b.az || 0) * Math.cos(b.el)); T.c.lerp(v1, k); T.d += (d - T.d) * k; T.e.lerp(u1, k); cam.position.copy(T.c).addScaledVector(v1.copy(T.e).normalize(), T.d); const se = b.sec || 0; cam.position.x += (Math.random() - .5) * se; cam.position.y += (Math.random() - .5) * se; cam.lookAt(T.c);
      T.dx = (T.dx ?? (b.dx || 0)) + ((b.dx || 0) - (T.dx ?? 0)) * k; T.off = (T.off ?? 0) + ((mb - mh) / 2 - (T.off ?? 0)) * k; cam.fov = b.fov || 32; cam.aspect = aspect; cam.setViewOffset(1000 * aspect, 1000, -T.dx * 1000 * aspect, T.off * 1000, 1000 * aspect, 1000); cam.updateMatrixWorld();
    },
    ecran(x, y, z) { v1.set(x, y, z).project(cam); return [(v1.x + 1) / 2 * W, (1 - v1.y) / 2 * H, v1.z]; },
    centrer(x) { sol.target.position.set(x, 0, 0); sol.position.set(x - 7.5, 11.5, 8.5); contre.target.position.set(x, 0, 0); contre.position.set(x + 9, 8, -15); face.target.position.set(x, 0, 0); face.position.set(x - 6, 6, 16); },
    rendre(t, dt, x) { U.uT.value = t; U.uH.value = H * R.getPixelRatio(); const d = T.d + 8; net += (d - net) * (1 - Math.exp(-dt * 4)); if (dt > .3) net = d; voute.position.copy(cam.position); lieu.anime(t, x, gai); R.shadowMap.needsUpdate = !leger || (tic = !tic); img.rendre(S, [{ cam, y: 0, h: 1 }], net, { flou: 3.2, vite: 16, fond: 100, eclat: f('eclat', gai), sat: f('sat', gai), ombre: omb }); },
    // petit portrait rond d'un personnage : rend une image à poser dans une page
    portrait(o, [x, y, z], r, fond) { const n = 192, a = S.background, vu = S.children.filter(c => c.visible && !c.isLight), c = new THREE.PerspectiveCamera(24, 1, .1, 90), par = o.parent, [w, h, p] = [W, H, R.getPixelRatio()]; for (const k of vu) k.visible = false; S.add(o); o.visible = true; S.background = C(fond); const ga = gai, ne = net; meteo(1); c.position.set(x - r * 1.6, y + r * .4, z + r * 4.8); c.lookAt(x, y, z); c.updateMatrixWorld(); sol.target.position.set(x, y, z); sol.position.set(x - 4, y + 6, z + 8); R.setPixelRatio(1); R.setSize(n, n, false); img.taille(n, n); R.shadowMap.needsUpdate = true; img.rendre(S, [{ cam: c, y: 0, h: 1 }], 40, { eclat: .3, sat: 1.12 }); const k = document.createElement('canvas'); k.width = k.height = n; k.getContext('2d').drawImage(R.domElement, 0, 0); S.background = a; if (par) par.add(o); for (const q of vu) q.visible = true; net = ne; meteo(ga); W = w; H = h; R.setPixelRatio(p); R.setSize(w, h, false); img.taille(Math.floor(w * p), Math.floor(h * p)); return k.toDataURL('image/webp', .9); },
    affiner(k) { q = k; taille(); }, get finesse() { return q; },
    destroy() { removeEventListener('resize', taille); S.traverse(o => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) { m.map?.dispose?.(); m.dispose?.(); } }); oublier(); S.environment?.dispose(); img.destroy(); R.dispose(); R.forceContextLoss(); R.domElement.remove(); },
  };
}
