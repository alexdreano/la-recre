// « Dodo » : la caméra, les lumières et l'image. La lumière baisse à mesure que la nuit avance.
import { THREE, PI, C, V, rnd, borne, mel, doux, appr, LUNE, VENT, preparer, halo } from './formes.js';
import { creerImage } from './image.js';
import { creerChambre, AMBIANCES, X } from './chambre.js';
import '../../commun/rendu/lumieres.js';

export function creerScene(root, tactile) {
  const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); R.toneMapping = THREE.NeutralToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; root.prepend(R.domElement);
  let dpr = Math.min(devicePixelRatio || 1, tactile ? 1.6 : 2); preparer(R, tactile); const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1.5, 90), image = creerImage(R, tactile); S.background = C('#0c0a22'); S.add(cam);

  /* ── Lumières : leur nombre ne change jamais, elles suivent la caméra ── */
  const cle = new THREE.SpotLight('#fff', 1, 0, .6, .8, 0); cle.castShadow = true; { const sm = tactile ? 1024 : 2048; cle.shadow.mapSize.set(sm, sm); cle.shadow.radius = 6; cle.shadow.bias = -.0004; cle.shadow.normalBias = .035; cle.shadow.camera.near = 4; cle.shadow.camera.far = 26; }
  const hemi = new THREE.HemisphereLight('#fff', '#fff', 1), lune = new THREE.DirectionalLight('#8fb4ff', 1), face = new THREE.DirectionalLight('#fff', .5), L1 = new THREE.PointLight('#ffb36a', 0, 9, 1.5), L2 = new THREE.PointLight('#ffb36a', 0, 9, 1.5); S.add(cle, cle.target, hemi, lune, lune.target, face, face.target, L1, L2);
  const pm = new THREE.PMREMGenerator(R); let envRT = null; // des reflets doux : la lampe, la fenêtre, les murs
  function reflets(a) { const s = new THREE.Scene(), B = (c, k, l, h, p, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); }; B(a.mur, .8, 20, 12, 20, 0, 3, 0); B('#d89a70', 1, 20, .2, 20, 0, -2.8, 0); B('#ffe0bd', 1.2, 20, 7, .1, 0, 1, 9.8); for (const i of [-1, 1]) for (const j of [-1, 1]) B(a.lune, 3.2, 2, 2.4, .1, 1 + i * 1.2, 5 + j * 1.4, -9.7); B('#ffdca8', 11, 3.4, .1, 2.6, -6, 8.4, 5); B('#ffc890', 3, .1, 2, 4, 9.6, 3, 4); const n = pm.fromScene(s, .035); envRT?.dispose(); envRT = n; S.environment = n.texture; s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }

  // poussière dorée le soir, lucioles bleutées la nuit
  const NP = tactile ? 50 : 90, pp = new Float32Array(NP * 3); for (let i = 0; i < NP; i++) pp.set([rnd(-6, 6), rnd(.4, 6), rnd(-4.4, 3)], i * 3); const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pous = new THREE.Points(gp, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 1 }, h: { value: 600 }, c: { value: C('#ffcf90') } }, vertexShader: 'uniform float t,h; varying float a; void main(){ vec3 p=position; p.x+=sin(t*.21+position.y*3.)*.6; p.y=mod(p.y+t*.07,6.)+.3; p.z+=cos(t*.17+position.x*2.)*.4; vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=h*.09/-m.z; a=.3+.3*sin(t*.8+position.x*9.); }', fragmentShader: 'uniform float k; uniform vec3 c; varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c*smoothstep(.5,.0,d)*a*k,1.); }' })); pous.frustumCulled = false; S.add(pous);

  let A = AMBIANCES[0], ch = null; const niv = { cle: 1, hemi: 1, lune: 1, env: 1, face: 1, nuit: 0 }, but = { ...niv }, lamp = { v: 1 };
  const vue = { x: 0, y: 1.6, z: 0, L: 7, H: 5, inc: .12, cote: 0 }, vb = { ...vue }; let W = 1, Hh = 1, secousse = 0; const par = { x: 0, y: 0 }, cible = V(), pos = V(); let base = V(), dist = 10;
  const cadrer = (o, vite) => { const d = cam.aspect < 1; Object.assign(vb, { inc: .1, cote: 0, z: 0 }, o, d && o.debout); if (vite) Object.assign(vue, vb); };
  function taille() { W = root.clientWidth || innerWidth; Hh = root.clientHeight || innerHeight; R.setPixelRatio(dpr); R.setSize(W, Hh, false); cam.aspect = W / Hh; cam.updateProjectionMatrix(); image.taille(Math.round(W * dpr), Math.round(Hh * dpr)); pous.material.uniforms.h.value = Hh * dpr; }
  function placer() { const e = Math.max(vue.L / cam.aspect, vue.H), d = dist = e / 2 / Math.tan(cam.fov * PI / 360); cible.set(vue.x + par.x * .12, vue.y, vue.z); const a = vue.cote + par.x * .05, i = vue.inc + par.y * .02; cam.position.set(cible.x + Math.sin(a) * Math.cos(i) * d, cible.y + Math.sin(i) * d, cible.z + Math.cos(a) * Math.cos(i) * d); if (secousse > 0) cam.position.x += Math.sin(secousse * 60) * secousse * .08; cam.lookAt(cible); cam.updateMatrixWorld(); }
  let t = 0; const sc = {
    R, S, cam, vue, vb, niv, but, image, taille, cadrer, cle, lune, L1, L2, pous, get A() { return A; }, get ch() { return ch; }, get dist() { return dist; }, get W() { return W; }, get H() { return Hh; }, secouer(k = 1) { secousse = .4 * k; },
    // une chambre par soirée : son ambiance et un lit à la taille des bébés
    monter(i, nb) { ch?.jeter(); A = AMBIANCES[i]; ch = creerChambre(R, i, nb, tactile); S.add(ch.g); LUNE.value.set(A.lune); reflets(A); lune.color.set(A.lune); hemi.color.set(A.hemi); hemi.groundColor.set(A.sol); return ch; },
    lumiere(o = {}, vite) { Object.assign(but, { cle: 1, hemi: 1, lune: 1, env: 1, face: 1, nuit: 0 }, o); if (vite) Object.assign(niv, but); },
    alleger() { if (dpr <= 1) return false; dpr = Math.max(1, dpr - .3); taille(); return true; }, get dpr() { return dpr; }, set dpr(v) { dpr = v; taille(); },
    ecran(p) { pos.copy(p).project(cam); return { x: (pos.x + 1) / 2 * W, y: (1 - pos.y) / 2 * Hh, z: pos.z }; }, vers(x, y) { return { x: x / W * 2 - 1, y: 1 - y / Hh * 2 }; },
    rendre(dt, px = 0, py = 0) {
      t += dt; VENT.value = t; secousse = Math.max(0, secousse - dt); const kv = appr(dt, sc.lent ? 1.1 : 2.6), k2 = appr(dt, 3); for (const q in vue) vue[q] += (vb[q] - vue[q]) * kv; par.x += (px - par.x) * k2; par.y += (py - par.y) * k2; placer(); for (const q in niv) niv[q] += (but[q] - niv[q]) * appr(dt, 2.2);
      const x = vue.x; cle.position.set(x - 5.2, 8.6, 7.4); cle.target.position.set(x + .1, 1.1, 0); cle.color.set(A.cle); cle.intensity = 3.1 * niv.cle; lune.position.set(x + 4.5, 7.5, -8); lune.target.position.set(x, 1, 0); lune.intensity = 2.1 * niv.lune; face.position.set(x + 4, 3, 9); face.target.position.set(x, 1.4, 0); face.color.set(A.lune).lerp(cle.color, .5 * Math.min(1, niv.cle)); face.intensity = .42 * niv.face; hemi.intensity = 1.05 * niv.hemi; hemi.color.set(A.hemi).lerp(TC.set(A.lune), .75 * borne(1 - niv.cle)); S.environmentIntensity = .36 * niv.env;
      pous.position.x = x; pous.material.uniforms.t.value = t; pous.material.uniforms.k.value = .35 + .65 * Math.min(1, niv.cle); pous.material.uniforms.c.value.set('#ffcf90').lerp(TC.set(A.lune), 1 - Math.min(1, niv.cle)); ch?.tick(dt, t, sc);
      image.rendre(S, cam, dist, { net: 3.4, moyen: 8, loin: 40, flou: 2.3, eclat: .8, sat: 1.06, ombre: A.ombre, nuit: niv.nuit });
    }, reflets,
    destroy() { ch?.jeter(); image.destroy(); envRT?.dispose(); pm.dispose(); R.dispose(); R.domElement.remove(); },
  };
  taille(); return sc;
}
const TC = C('#fff'); export { X, halo };
